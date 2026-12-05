#!/usr/bin/env python3
"""
Deterministic Step-1 class-leaf audit for chart lean-tests (slot C).
Computes script-decided cut classes, risk-flag moves to Step 2, and seeded
10-file samples on main HEAD. Read-only on the repository.
"""

import json
import os
import random
import re
import subprocess
from collections import defaultdict

ROOT = "/home/ivan/Work/infra/tamdoma/framework"
SEED = 20261204

TEST_FILE_RE = re.compile(r"\.(test|spec)\.(ts|tsx|mts|js|mjs)$")
PROOF_RUNNER_RE = re.compile(r"(^|/)run-[^/]+-proof\.ts$")

STDLIB_AND_TEST_IMPORTS = {
    "bun:test", "bun", "fs", "fs/promises", "path", "os", "crypto",
    "url", "assert", "util", "js-yaml", "yaml",
}

CORE_WIRING_OR_SCHEMA = {
    ".claude/hooks/tests/verify-aliases.test.ts",
    ".claude/hooks/tests/validate-handoff-schema.test.ts",
    ".claude/hooks/tests/blueprint-resolution.test.ts",
}

MANUAL_LIVE_EXCLUSIONS = {
    ".claude/skills/_shared/libraries/hosting-ledger/live.test.ts",
    ".claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts",
    ".claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts",
    ".claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs",
    ".claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs",
    ".claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts",
    ".claude/skills/dev-build-astro/test/ga4-click-binding/e2e/binding.spec.ts",
}

# Explicit operator decision (kept-set 2a): Formspark proof runner and its unwired checks
# leave under the cut rule; removal-pins reads run-formspark-build-wiring-proof.ts and
# run-unit-outcome-proof.ts, so it must leave in the same Step-1 leaf.
STEP1_EXPLICIT_EXEMPT_FROM_RISK_MOVE = {
    ".claude/workflow/scripts/run-formspark-build-wiring-proof.ts",
    ".claude/workflow/scripts/lib/formspark-proof-cleanup.ts",
    ".claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts",
    ".claude/workflow/scripts/check-formspark-capture-cases.test.ts",
    ".claude/workflow/scripts/check-formspark-cleanup.test.ts",
    ".claude/workflow/scripts/check-formspark-command.test.ts",
    ".claude/workflow/scripts/check-formspark-fill.test.ts",
    ".claude/workflow/scripts/check-formspark-noform.test.ts",
    ".claude/hooks/tests/removal-pins.test.ts",
}

# Protected step-bench scripts/tests (lean-scoreboard Off route constraint)
STEP_BENCH_PROTECTED = {
    ".claude/workflow/scripts/session-trace-argv.test.ts",
}

RISK_PATTERNS = [
    ("login-access-auth", re.compile(r"\b(oauth|secret[-_]?env|credential|authorization|rbac|sanctions[-_]?register|principal|access[-_]?token|api[-_]?key|auth[-_]?header|login|dangerously[-_]skip[-_]permissions)\b", re.I)),
    ("money-spend", re.compile(r"\b(domain[-_]?purchase|purchase|billing|payment|invoice|spend[-_]?limit|price[-_]?cap)\b", re.I)),
    ("data-loss", re.compile(r"\b(decommission|rollback|destroy|recovery|crash[-_]?recovery|concurrent[-_]?ledger|backup|migration|discard)\b", re.I)),
    ("outside-contract", re.compile(r"\b(cloudflare|cf[-_]?transport|hosting[-_]?ledger|dataforseo|ahrefs|formspark|pagespeed|google[-_]?api|portal[-_]?export|webhook|doh[-_]?pinned|release[-_]?build|factory[-_]?update)\b", re.I)),
]


def strip_dot_slash(s: str) -> str:
    s = s.strip().strip('"').strip("'")
    if s.startswith("./"):
        s = s[2:]
    return s.rstrip("/")


def git_ls_files() -> list[str]:
    out = subprocess.check_output(["git", "-C", ROOT, "ls-files", "-z"]).decode("utf-8", errors="replace")
    return [f for f in out.split("\0") if f and not f.startswith("issues/")]


def git_head() -> str:
    return subprocess.check_output(["git", "-C", ROOT, "rev-parse", "HEAD"]).decode().strip()


def read_text(rel: str) -> str:
    with open(os.path.join(ROOT, rel), "r", encoding="utf-8", errors="replace") as fh:
        return fh.read()


def expand_closure(scripts: dict[str, str], root_name: str) -> dict[str, str]:
    seen, out, q = set(), {}, [root_name]
    while q:
        n = q.pop(0)
        if n in seen or n not in scripts:
            continue
        seen.add(n)
        c = scripts[n]
        out[n] = c
        for tok in re.split(r"\s+", c):
            if tok in scripts and tok not in seen:
                q.append(tok)
    return out


def parse_bun_test_coverage(cmd: str) -> tuple[list[str], list[str]]:
    paths, ignores = [], []
    for seg in re.split(r"\s*&&\s*", cmd):
        m = re.search(r"(?:^|\s)bun\s+test\s+(.+)$", seg)
        if not m:
            continue
        for t in m.group(1).strip().split():
            if t.startswith("--path-ignore-patterns="):
                ignores.append(strip_dot_slash(t.split("=", 1)[1]))
            elif t.startswith("-"):
                continue
            else:
                paths.append(strip_dot_slash(t))
    return paths, ignores


def script_covered_files(cmd: str, real_tests_set: set[str]) -> set[str]:
    covered = set()
    paths, ignores = parse_bun_test_coverage(cmd)
    for f in real_tests_set:
        if any(f == p or f.startswith(p + "/") for p in paths):
            if not any(f == ig or f.startswith(ig + "/") for ig in ignores):
                covered.add(f)
    for m in re.finditer(r"playwright\s+test\s+([^\s]+)", cmd):
        p = strip_dot_slash(m.group(1))
        if p in real_tests_set:
            covered.add(p)
    for m in re.finditer(r"\b(?:node|bun)\s+([^\s]+/run\.js)", cmd):
        d = os.path.dirname(strip_dot_slash(m.group(1)))
        for f in real_tests_set:
            if f.startswith(d + "/") and os.path.basename(f) != "run-meta.test.mjs":
                covered.add(f)
    for m in re.finditer(r"\b(?:node|bun)\s+([^\s]+\.(?:test|spec)\.[a-z]+)", cmd):
        p = strip_dot_slash(m.group(1))
        if p in real_tests_set:
            covered.add(p)
    return covered


def get_imports(txt: str) -> list[str]:
    no_blk = re.sub(r"/\*[\s\S]*?\*/", "", txt)
    imps = []
    for m in re.finditer(r"(?:^|\n)\s*import\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['\"]([^'\"]+)['\"]", no_blk):
        imps.append(m.group(1))
    for m in re.finditer(r"\b(?:require|import)\s*\(\s*['\"]([^'\"]+)['\"]\s*\)", no_blk):
        imps.append(m.group(1))
    if re.search(r"\bimport\s*\([^)]+\)", no_blk):
        imps.append("<dynamic>")
    return imps


def has_spawn_or_dynamic_load(txt: str) -> bool:
    return bool(re.search(
        r"\b(spawnSync|spawn|execFileSync|execFile|execSync|exec|Bun\.spawn|Bun\.spawnSync|Bun\.\$|fork|createRequire)\s*\(",
        txt,
    ))


def reads_files(txt: str) -> bool:
    return bool(re.search(r"\b(readFileSync|readFile|readdirSync|existsSync|statSync|Bun\.file)\s*\(", txt))


def risk_flags_for(rel: str, txt: str) -> list[str]:
    if rel in STEP1_EXPLICIT_EXEMPT_FROM_RISK_MOVE:
        return []
    flags = []
    haystack = rel + "\n" + txt
    for label, rx in RISK_PATTERNS:
        if rx.search(haystack):
            flags.append(label)
    return flags


def resolve_import_exists(base_dir: str, rel_imp: str, tracked_set: set[str]) -> bool:
    norm = os.path.normpath(os.path.join(base_dir, rel_imp))
    cands = [norm, norm + ".ts", norm + ".tsx", norm + ".js", norm + ".mjs", norm + ".cjs", norm + "/index.ts", norm + "/index.js"]
    if norm.endswith(".js"):
        stem = norm[:-3]
        cands.extend([stem + ".ts", stem + ".tsx"])
    elif norm.endswith(".mjs"):
        stem = norm[:-4]
        cands.extend([stem + ".mts", stem + ".ts"])
    return any(c in tracked_set or os.path.exists(os.path.join(ROOT, c)) for c in cands)


def is_live_shared_sibling_unit_test(rel: str, tracked_set: set[str]) -> bool:
    """Narrowing rule: unwired unit tests inside _shared/ whose sibling production .ts/.js exists
    move to Step 2 so Step 2 decides wire-or-delete rather than blind orphan deletion."""
    if not rel.startswith(".claude/skills/_shared/"):
        return False
    if os.path.basename(rel) == "collect-all.test.ts":
        return False
    base = re.sub(r"\.test\.(ts|js|mjs)$", "", rel)
    parent = os.path.dirname(rel)
    cands = [
        base + ".ts", base + ".js", base + ".mjs",
        os.path.join(parent, "index.ts"), os.path.join(parent, "index.js"),
        os.path.join(parent, "check-site-design.ts"),
    ]
    return any(c in tracked_set for c in cands)


def compute_classes() -> dict:
    head = git_head()
    tracked = git_ls_files()
    tracked_set = set(tracked)
    pkg = json.load(open(os.path.join(ROOT, "package.json")))
    scripts: dict[str, str] = pkg["scripts"]
    closure = expand_closure(scripts, "framework:verify")

    all_tests = sorted(f for f in tracked if TEST_FILE_RE.search(f))
    real_tests = [
        f for f in all_tests
        if "/fixtures/" not in f and "/projects/" not in f and "/fixture-extension-proof/" not in f
    ]
    real_tests_set = set(real_tests)
    texts = {f: read_text(f) for f in real_tests}

    file_scripts: dict[str, list[str]] = defaultdict(list)
    for name, cmd in sorted(closure.items()):
        if name.startswith("framework:verify") or name.startswith("framework:core-lane"):
            continue
        for f in script_covered_files(cmd, real_tests_set):
            file_scripts[f].append(name)

    # Pre-scan non-test production code files for references to .spec./.test. basenames
    # (prevents classifying production specs like dev-build-emdash/scripts/freeze-check.spec.ts as unwired tests)
    prod_code_files = [
        f for f in tracked
        if f.endswith((".ts", ".tsx", ".js", ".mjs", ".cjs"))
        and not TEST_FILE_RE.search(f)
        and "/tests/" not in f and "/test/" not in f and "/fixtures/" not in f
    ]
    prod_texts = {f: read_text(f) for f in prod_code_files}

    def prod_callers(rel: str) -> list[str]:
        bn = os.path.basename(rel)
        return [pf for pf, ptxt in prod_texts.items() if bn in ptxt]

    assigned: set[str] = set()
    classes: dict[str, list[dict]] = {}

    # Class 1: one-off run-*-proof.ts runners + tests/helpers directly coupled to them
    proof_runners = sorted(f for f in tracked if PROOF_RUNNER_RE.search(f))
    proof_stems = {os.path.splitext(os.path.basename(p))[0] for p in proof_runners}
    proof_importers = [
        f for f in real_tests
        if any(any(stem in imp for stem in proof_stems) for imp in get_imports(texts[f]))
    ]
    # Add kept-set 2a Formspark proof helper & check-formspark-cleanup.test.ts
    formspark_extra = [
        ".claude/workflow/scripts/lib/formspark-proof-cleanup.ts",
        ".claude/workflow/scripts/check-formspark-cleanup.test.ts",
    ]
    c_proofs = sorted(set(proof_runners) | set(proof_importers) | {p for p in formspark_extra if p in tracked_set})
    classes["one-off-proof-runners"] = []
    # Couple runner and its importing tests: if any importing test is risk-flagged,
    # move the runner to Step 2 with it so Step 1 never leaves a broken import.
    proof_items = {}
    for f in c_proofs:
        txt = read_text(f)
        proof_items[f] = {
            "path": f,
            "loc": len(txt.splitlines()),
            "risk_flags": risk_flags_for(f, txt),
            "note": "kept-set-2a" if f in STEP1_EXPLICIT_EXEMPT_FROM_RISK_MOVE else ("runner" if f in proof_runners else "imports-runner"),
        }
    for f in proof_importers:
        if proof_items[f]["risk_flags"]:
            imps = get_imports(texts[f])
            for pr in proof_runners:
                stem = os.path.splitext(os.path.basename(pr))[0]
                if any(stem in imp for imp in imps) and not proof_items[pr]["risk_flags"]:
                    proof_items[pr]["risk_flags"] = ["coupled-with-risk-flagged-importer"]
    for f in c_proofs:
        classes["one-off-proof-runners"].append(proof_items[f])
        assigned.add(f)

    # Class 2: tests of already-deleted parts (broken top-level import outside template strings, or explicit deleted-feature pin)
    c_deleted = []
    for f in real_tests:
        if f in assigned:
            continue
        bn = os.path.basename(f)
        if bn in ("removal-pins.test.ts", "framing-route-removal.test.ts"):
            c_deleted.append((f, "pins-deleted-feature"))
            continue
        # Strip backtick template literals first so embedded fixture Astro/TS snippets are never read as top-level imports
        no_tpl = re.sub(r"`[\s\S]*?`", "''", texts[f])
        header_lines = []
        in_block_comment = False
        for ln in no_tpl.splitlines():
            s = ln.strip()
            if in_block_comment:
                if "*/" in s:
                    in_block_comment = False
                continue
            if s.startswith("/*"):
                if "*/" not in s:
                    in_block_comment = True
                continue
            if not s or s.startswith("//") or s.startswith("#!") or s.startswith("import ") or s.startswith("} from ") or s.startswith("from "):
                header_lines.append(ln)
            elif len(header_lines) > 0 and ("'" in s or '"' in s) and "from" in s:
                header_lines.append(ln)
            else:
                break
        header = "\n".join(header_lines)
        base_dir = os.path.dirname(f)
        for m in re.finditer(r"import\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['\"](\.\.?/[^'\"$]+)['\"]", header):
            rel_imp = m.group(1)
            if not resolve_import_exists(base_dir, rel_imp, tracked_set):
                c_deleted.append((f, f"missing-import:{rel_imp}"))
                break
    classes["deleted-part-tests"] = []
    for f, why in sorted(c_deleted):
        txt = texts[f]
        classes["deleted-part-tests"].append({
            "path": f,
            "loc": len(txt.splitlines()),
            "risk_flags": risk_flags_for(f, txt),
            "note": why,
        })
        assigned.add(f)

    # Class 3: unwired tests (no script in framework:verify reaches them; excludes manual live smokes,
    # production-referenced specs like freeze-check.spec.ts, step-bench protected tests, and live _shared unit tests)
    c_unwired = []
    for f in real_tests:
        if f in assigned or f in file_scripts or f in MANUAL_LIVE_EXCLUSIONS or f in STEP_BENCH_PROTECTED:
            continue
        pcall = prod_callers(f)
        if pcall:
            # Referenced by non-test production code (e.g. freeze-check.spec.ts, mockup-bundle.spec.mjs): NOT an orphan
            continue
        txt = texts[f]
        rf = risk_flags_for(f, txt)
        if not rf and is_live_shared_sibling_unit_test(f, tracked_set):
            rf = ["live-shared-module-unwired"]
        # Check if any verified non-deleted test references this filename
        bn = os.path.basename(f)
        vcall = [vf for vf in file_scripts if vf != f and vf not in assigned and bn in texts[vf]]
        if not rf and vcall:
            rf = ["referenced-by-verified-test"]
        c_unwired.append({
            "path": f,
            "loc": len(txt.splitlines()),
            "risk_flags": rf,
            "note": "not-in-verify",
        })
        assigned.add(f)
    classes["unwired-tests"] = c_unwired

    # Class 4: wording and source-shape pins (reads repo files, stdlib/yaml-only imports, zero relative/dynamic imports, zero spawns/createRequire)
    c_pins = []
    for f in real_tests:
        if f in assigned or f in CORE_WIRING_OR_SCHEMA:
            continue
        txt = texts[f]
        imps = get_imports(txt)
        if any(i.startswith(".") or i == "<dynamic>" for i in imps):
            continue
        if any(not i.startswith("node:") and i not in STDLIB_AND_TEST_IMPORTS for i in imps):
            continue
        if has_spawn_or_dynamic_load(txt):
            continue
        if not reads_files(txt):
            continue
        c_pins.append({
            "path": f,
            "loc": len(txt.splitlines()),
            "risk_flags": risk_flags_for(f, txt),
            "note": "zero-prod-import-zero-spawn",
        })
        assigned.add(f)
    classes["wording-and-source-shape-pins"] = c_pins

    # Class 5: --self-test scripts in framework:verify already spawned with --self-test by a verified bun test
    c_selftests = []
    for name, cmd in sorted(closure.items()):
        if "--self-test" not in cmd:
            continue
        m = re.search(r"(\.claude/[^\s]+\.(?:ts|js|mjs))", cmd)
        if not m:
            continue
        target = m.group(1)
        bn = os.path.basename(target)
        dup_by = [
            f for f in real_tests
            if f in file_scripts and bn in texts[f] and "--self-test" in texts[f] and has_spawn_or_dynamic_load(texts[f])
        ]
        if dup_by:
            c_selftests.append({
                "path": f"package.json#scripts.{name} -> {target}",
                "loc": 1,
                "risk_flags": [],
                "note": "spawns --self-test in " + ", ".join(dup_by),
            })
    classes["duplicate-selftests"] = c_selftests

    # Class 6: double runs (tracked test file covered by >= 2 scripts in framework:verify)
    c_doubles = []
    for f, sc in sorted(file_scripts.items()):
        if len(sc) > 1:
            c_doubles.append({
                "path": f,
                "loc": len(texts[f].splitlines()),
                "risk_flags": [],
                "note": "reached by " + ", ".join(sc),
            })
    classes["double-runs"] = c_doubles

    return {
        "head": head,
        "seed": SEED,
        "real_tests": real_tests,
        "texts": texts,
        "classes": classes,
        "file_scripts": file_scripts,
        "closure": closure,
    }


def main() -> None:
    res = compute_classes()
    rng = random.Random(res["seed"])
    print(f"HEAD: {res['head']}")
    print(f"SEED: {res['seed']}")
    print(f"TOTAL TRACKED REAL TESTS: {len(res['real_tests'])} ({sum(len(t.splitlines()) for t in res['texts'].values())} LOC)\n")

    tot_del_files, tot_del_loc, tot_moved = 0, 0, 0
    for cname, items in res["classes"].items():
        net = [x for x in items if not x["risk_flags"]]
        moved = [x for x in items if x["risk_flags"]]
        net_loc = sum(x["loc"] for x in net)
        moved_loc = sum(x["loc"] for x in moved)
        if cname not in ("duplicate-selftests", "double-runs"):
            tot_del_files += len(net)
            tot_del_loc += net_loc
            tot_moved += len(moved)
        print(f"=== CLASS: {cname} ===")
        print(f"  matched={len(items)} | step1_action={len(net)} ({net_loc} LOC) | moved_to_step2={len(moved)} ({moved_loc} LOC)")
        if moved:
            print("  MOVED TO STEP 2:")
            for x in moved:
                print(f"    - {x['path']} ({x['loc']}L) flags={x['risk_flags']}")
        sample = list(net)
        if len(sample) > 10:
            sample = sorted(rng.sample(sample, 10), key=lambda x: x["path"])
        print(f"  SEEDED SAMPLE ({len(sample)} of {len(net)}):")
        for x in sample:
            print(f"    * {x['path']} ({x['loc']}L) [{x['note']}]")
        print()

    print(f"SUMMARY: Step-1 file deletions (Classes 1-4) = {tot_del_files} files ({tot_del_loc} LOC); moved to Step 2 = {tot_moved} files.")
    print(f"         Step-1 script-line deduplications (Classes 5-6) = {len(res['classes']['duplicate-selftests'])} self-test + {len(res['classes']['double-runs'])} double-run invocations.")


if __name__ == "__main__":
    main()
