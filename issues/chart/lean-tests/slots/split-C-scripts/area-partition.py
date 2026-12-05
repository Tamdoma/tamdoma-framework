#!/usr/bin/env python3
"""
Deterministic Step-2 area partition and fixture/runner/flake ownership audit
for chart lean-tests (slot C). Runs on main HEAD, read-only.
Imports compute_classes() from class-audit.py so Step 1 and Step 2 are disjoint.
"""

import importlib.util
import json
import os
import re
import subprocess
from collections import Counter, defaultdict

ROOT = "/home/ivan/Work/infra/tamdoma/framework"
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# Load sibling class-audit.py dynamically (filename has hyphen)
spec = importlib.util.spec_from_file_location("class_audit", os.path.join(SCRIPT_DIR, "class-audit.py"))
class_audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(class_audit)

# Exact foundation spine files trimmed/built in foundation leaves
SPINE_SEO_BACKLINK = {
    ".claude/hooks/tests/ia-spine.test.ts",
    ".claude/hooks/tests/backlink-audit-spine.test.ts",
}

SPINE_VOICE_SITE = {
    ".claude/hooks/tests/client-voice-spine.test.ts",
    ".claude/hooks/tests/client-voice-spine-adaptations.test.ts",
    ".claude/hooks/tests/composition-spine.test.ts",
    ".claude/hooks/tests/finished-site-review.test.ts",
    ".claude/hooks/tests/media-intake-spine.test.ts",
    ".claude/hooks/tests/schema-spine.test.ts",
    ".claude/hooks/tests/csp-spine.test.ts",
    ".claude/hooks/tests/extract-template-family-spine.test.ts",
    ".claude/hooks/tests/family-membership-spine.test.ts",
}

# Wiring-leaf owned test file
WIRING_OWNED = {
    ".claude/hooks/tests/verify-aliases.test.ts",
}

# Renderer-gate leaf owned files (flaky 3a)
RENDERER_GATE_OWNED = {
    ".claude/skills/dev-render-satellite/test/site-address-binding.test.ts",
}

# Walk-control modules in .claude/hooks/ whose unit/replay tests wait for lean-walk-control (cut-rule 2a)
WALK_CONTROL_MODULES = (
    "hook-state", "walk-receipt", "step-commit", "step-baseline", "residue-triage",
    "phase-actor", "session-lease", "running-dispatches", "agent-ledger",
    "transcript-position", "recheck-completion", "reconcile-transcript-positions",
    "skill-completion", "posttool-skill", "posttool-taskstop-skill", "subagentstop-skill",
    "subagentstart-lifecycle", "lifecycle-posttool", "posttool-failure-skill",
    "pretool-skill", "pretool-agent", "pretool-handback", "declared-output-window",
    "validate-phase-sequence", "validate-state-transition", "validate-parallel-execution",
    "validate-progression-tuple", "validate-orchestrator-work", "validate-fork-scratch",
    "phase-sequence", "checkpoint-gate", "parallel-execution", "user-phase-gate",
    "advance-phase", "unit-outcome", "block-ledger", "admission-timing", "absent-child-proof",
    "exit-refusal", "halt-signal", "worker-scope",
)

# Protected non-walk-control files that must never be deleted (kept walk-control replays + step-bench)
PROTECTED_WALK_CONTROL_REPLAYS = {
    ".claude/hooks/tests/unit-outcome-spine.test.ts",
}

# N1-pending blueprint test prefixes (cut-rule 2a: wait for N1 marks)
# Note: dev-build-emdash is explicitly NOT excluded here because operator Round 3 (flaky 2)
# ordered emdash checked test-by-test now and kept in verify.
N1_PENDING_PREFIXES = (
    ".claude/skills/dev-create-pitch/",
    ".claude/skills/test-audit-live-site/",
    ".claude/skills/test-audit-journey-strategy/",
    ".claude/skills/write-data-led-pr-campaign/",
    ".claude/skills/arch-design-landing-wireframe/",
)
N1_PENDING_HOOK_PATTERNS = re.compile(
    r"(^|/)(pitch-|live-site-audit|journey-|data-led-pr|landing-writer|advertising-landing)", re.I
)

# Step-2 area leaf routing rules (disjoint folder partition for all remaining tests)
AREA_PREFIXES = [
    ("audit-emdash-suite", (
        ".claude/skills/dev-build-emdash/",
        ".claude/skills/admin-emdash-fleet/",
        ".claude/skills/dev-build-astro/test/emdash-kit/",
    )),
    ("audit-cloudflare-deploy-suite", (
        ".claude/skills/dev-cf-workers-deploy/",
        ".claude/skills/dev-cf-pages-deploy/",
        ".claude/skills/dev-cf-domain-purchase/",
    )),
    ("audit-satellite-suite", (
        ".claude/workspaces/seo/satellite-network/",
        ".claude/skills/write-satellite-",
        ".claude/skills/arch-plan-satellite-network/",
        ".claude/skills/arch-differentiate-satellite-anatomy/",
        ".claude/skills/design-satellite-homepage/",
        ".claude/skills/dev-render-satellite/",
        ".claude/skills/test-audit-satellite-network/",
        ".claude/skills/cast-satellite-status-report/",
        ".claude/skills/write-network-link-plan/",
    )),
    ("audit-astro-design-suite", (
        ".claude/skills/dev-build-astro/",
        ".claude/skills/dev-build-redirects/",
        ".claude/skills/design-",
        ".claude/skills/test-verify/",
        ".claude/skills/test-audit-design-impeccable/",
        ".claude/skills/dev-lens-connector/",
        ".claude/skills/arch-create-wireframe/",
        ".claude/skills/arch-create-ia/",
        ".claude/skills/write-content/",
        ".claude/skills/write-review-copy/",
        ".claude/skills/write-research-voc/",
        ".claude/skills/write-client-voice/",
    )),
    ("audit-shared-integrations-suite", (
        "integrations/",
        "shared/",
        ".claude/skills/_shared/",
        ".claude/skills/admin-factory-update/",
        ".claude/skills/admin-client-handover/",
        ".claude/skills/admin-",
        ".claude/skills/test-audit-backlink-portfolio/",
        ".claude/skills/test-audit-technical-seo/",
        ".claude/skills/arch-create-analytics-config/",
        ".claude/skills/cast-",
        ".claude/skills/meta-",
        ".claude/skills/test-audit-deliverable/",
        ".claude/skills/test-check-batch/",
        ".claude/workflow/",
        ".claude/scoreboard/",
        ".claude/workspaces/",
        ".claude/skills/",
    )),
]

# Non-walk-control hooks tests go to `audit-hooks-non-walk-tests`
HOOK_RESCUED_NON_WALK_OVERRIDE = {
    # unit-verdict-blocks (8x rescued), fixture-weave-recorder-repair (2x), git-ops (1x)
    # must be audited/fixed in hooks audit leaf under flaky 1a even if unit-verdict-blocks touches unit outcomes.
    ".claude/hooks/tests/unit-verdict-blocks.test.ts",
    ".claude/hooks/tests/fixture-weave-recorder-repair.test.ts",
    ".claude/hooks/tests/git-ops.test.ts",
}


def is_walk_control_hook_test(rel: str, txt: str) -> bool:
    if not rel.startswith(".claude/hooks/tests/"):
        return False
    if rel in HOOK_RESCUED_NON_WALK_OVERRIDE:
        return False
    if rel in PROTECTED_WALK_CONTROL_REPLAYS:
        return True
    # Check if top-level relative imports import a walk-control hook module
    imps = class_audit.get_imports(txt)
    for imp in imps:
        if not imp.startswith("."):
            continue
        if any(mod in imp for mod in WALK_CONTROL_MODULES):
            return True
    # Also check filename for pure walk-control state/replay tests
    bn = os.path.basename(rel)
    if any(k in bn for k in (
        "phase-advance", "hook-state", "checkpoint", "subagent-stop", "subagentstop",
        "step-commit", "step-baseline", "session-lease", "agent-ledger", "walk-gates",
        "walk-receipt", "admission-", "batch-scratch", "dispatch-outcome", "unit-outcome",
        "residue-", "lost-receipt", "crashed-child", "recheck-completion", "phase-close",
        "taskstop", "handback", "fork-terminal", "denied-dispatch", "block-ledger",
    )):
        return True
    return False


def route_area(rel: str, txt: str, step1_deletes: set[str]) -> str:
    if rel in step1_deletes:
        return "SCRIPT-CLASSES:remove-script-decided-tests"
    if rel in SPINE_SEO_BACKLINK:
        return "FOUNDATION:trim-seo-and-backlink-spines"
    if rel in SPINE_VOICE_SITE:
        return "FOUNDATION:trim-voice-and-site-spines"
    if rel in WIRING_OWNED:
        return "COLLAPSE:collapse-verify-to-roots"
    if rel in RENDERER_GATE_OWNED:
        return "FOUNDATION:unlock-aliases-and-gate-renderers"
    if rel in class_audit.MANUAL_LIVE_EXCLUSIONS:
        return "EXCLUSION:manual-live-smokes"
    if rel in class_audit.STEP_BENCH_PROTECTED:
        return "EXCLUSION:step-bench-protected"
    if rel.startswith(N1_PENDING_PREFIXES) or (rel.startswith(".claude/hooks/tests/") and N1_PENDING_HOOK_PATTERNS.search(rel)):
        return "EXCLUSION:n1-pending-blueprints"
    if is_walk_control_hook_test(rel, txt):
        return "EXCLUSION:walk-control-waits"
    if rel.startswith(".claude/hooks/tests/"):
        return "AREA-AUDIT:audit-hooks-domain-suite"
    for area, prefixes in AREA_PREFIXES:
        if rel.startswith(prefixes):
            return f"AREA-AUDIT:{area}"
    return "UNASSIGNED"


def route_script_path(path: str, name: str) -> str:
    if name == "test:renderer-expectations":
        return "FOUNDATION:unlock-aliases-and-gate-renderers"
    if name == "test:script-execution-gate":
        return "SCRIPT-CLASSES:remove-script-decided-tests"
    if name in ("hooks:typecheck", "skills:typecheck", "fingerprint:typecheck", "lint", "contracts:verify",
                "skills:scan", "sections:scan", "hooks:verify-libraries", "hooks:verify-mojibake",
                "validators:verify-secret-env", "validators:verify-secret-env-index", "test:stop-census"):
        return "KEPT-OBJECTIVE-CHEAP"
    if path.startswith(N1_PENDING_PREFIXES):
        return "EXCLUSION:n1-pending-blueprints"
    for area, prefixes in AREA_PREFIXES:
        if path.startswith(prefixes):
            return f"AREA-AUDIT:{area}"
    if path.startswith(".claude/hooks/"):
        return "AREA-AUDIT:audit-hooks-domain-suite"
    return "AREA-AUDIT:audit-shared-integrations-suite"


def main() -> None:
    ca = class_audit.compute_classes()
    step1_deletes = set()
    for cname in ("one-off-proof-runners", "deleted-part-tests", "unwired-tests", "wording-and-source-shape-pins"):
        for item in ca["classes"][cname]:
            if not item["risk_flags"]:
                step1_deletes.add(item["path"])

    # Check if check-unit-outcome-proof.test.ts actually imports run-unit-outcome-proof.ts
    cuo = class_audit.read_text(".claude/workflow/scripts/check-unit-outcome-proof.test.ts")
    cuo_imps = [i for i in class_audit.get_imports(cuo) if "run-unit-outcome-proof" in i]
    print(f"CHECK: check-unit-outcome-proof.test.ts imports run-unit-outcome-proof? {cuo_imps}")

    buckets: dict[str, list[tuple[str, int]]] = defaultdict(list)
    for f in ca["real_tests"]:
        txt = ca["texts"][f]
        b = route_area(f, txt, step1_deletes)
        buckets[b].append((f, len(txt.splitlines())))

    print(f"\nHEAD: {ca['head']}")
    print(f"TOTAL REAL TRACKED TEST FILES: {len(ca['real_tests'])} ({sum(len(t.splitlines()) for t in ca['texts'].values())} LOC)\n")

    print("=== TEST FILE PARTITION (100% DISJOINT COVERAGE) ===")
    total_f, total_loc = 0, 0
    for b in sorted(buckets.keys()):
        items = buckets[b]
        loc = sum(l for _, l in items)
        total_f += len(items)
        total_loc += loc
        print(f"  {b:45s}: {len(items):4d} files | {loc:7d} LOC")
    print(f"  {'TOTAL':45s}: {total_f:4d} files | {total_loc:7d} LOC\n")

    # Map all non-bun-test leaf commands inside framework:verify closure (custom runners + static)
    closure = ca["closure"]
    custom_by_owner: dict[str, list[str]] = defaultdict(list)
    for name, cmd in sorted(closure.items()):
        if name.startswith("framework:verify") or name.startswith("framework:core-lane"):
            continue
        if "bun test" in cmd:
            continue
        if re.match(r"^bun run\s+", cmd):
            continue  # sub-aggregator
        m = re.search(r"((?:\.claude|integrations|shared)/[^\s'\"]+\.(?:ts|js|mjs|py))", cmd)
        p = m.group(1) if m else ""
        owner = route_script_path(p, name)
        custom_by_owner[owner].append(name)

    print("=== NON-bun-test VERIFY COMMANDS BY OWNER (wiring 2a) ===")
    tot_cmd = 0
    for owner in sorted(custom_by_owner.keys()):
        lst = custom_by_owner[owner]
        tot_cmd += len(lst)
        print(f"  {owner:45s}: {len(lst):3d} commands (e.g. {', '.join(lst[:4])})")
    print(f"  {'TOTAL':45s}: {tot_cmd:3d} commands\n")

    # Map all rescued flaky events since 2026-11-12 to owning leaf
    vr_path = os.path.join(ROOT, "issues/verify-runs.jsonl")
    rescued_titles = Counter()
    for ln in open(vr_path):
        obj = json.loads(ln)
        if obj.get("start", "") < "2026-11-12":
            continue
        for cmd in obj.get("commands", []):
            r = cmd.get("rerun")
            if r and cmd.get("exit") == 0 and r.get("exit") != 0:
                for name in r.get("failures", []):
                    rescued_titles[name] += 1

    rescued_by_owner = Counter()
    rescued_files_by_owner: dict[str, list[str]] = defaultdict(list)
    for name, cnt in rescued_titles.most_common():
        if name.startswith("(unnamed) ") or name.startswith("(script) "):
            sc = name.split(" ", 1)[1]
            if "emdash" in sc:
                owner = "AREA-AUDIT:audit-emdash-suite"
            elif "satellite" in sc:
                owner = "AREA-AUDIT:audit-satellite-suite"
            else:
                owner = "AREA-AUDIT:audit-shared-integrations-suite"
            rescued_by_owner[owner] += cnt
            rescued_files_by_owner[owner].append(f"{name} ({cnt}x)")
            continue
        leaf = name.split(" > ")[-1]
        if leaf == "(unnamed)":
            leaf = name.split(" > ")[0]
        owners = [f for f in ca["real_tests"] if leaf in ca["texts"][f]]
        if owners:
            f = owners[0]
            owner = route_area(f, ca["texts"][f], step1_deletes)
            rescued_by_owner[owner] += cnt
            rescued_files_by_owner[owner].append(f"{os.path.basename(f)} ({cnt}x)")
        else:
            owner = "AREA-AUDIT:audit-satellite-suite" if "satellite" in name else "UNMAPPED"
            rescued_by_owner[owner] += cnt
            rescued_files_by_owner[owner].append(f"{name[:45]} ({cnt}x)")

    print("=== RESCUED FLAKY EVENTS SINCE 2026-11-12 BY OWNER (flaky 1a) ===")
    for owner, cnt in rescued_by_owner.most_common():
        # dedupe file names
        uniq = list(dict.fromkeys(rescued_files_by_owner[owner]))
        print(f"  {owner:45s}: {cnt:3d} events | {', '.join(uniq[:6])}" + (f" (+{len(uniq)-6} more)" if len(uniq) > 6 else ""))
    print(f"  TOTAL RESCUED EVENTS: {sum(rescued_by_owner.values())}\n")

    # Fixture size ownership (tracked files under test-data folders, excl renderers/ and issues/)
    tracked = class_audit.git_ls_files()
    fix_by_owner = defaultdict(lambda: [0, 0])
    over_512k_by_owner = defaultdict(list)
    for f in tracked:
        if "/renderers/" in f:
            continue
        parts = f.split("/")
        is_test_data = (
            any(x in ("fixtures", "fixture", "recordings", "snapshots", "recorded") for x in parts)
            or (any(x in ("test", "tests") for x in parts) and not f.endswith((".ts", ".tsx", ".js", ".mjs", ".cjs")))
        )
        if not is_test_data:
            continue
        sz = os.path.getsize(os.path.join(ROOT, f))
        if f.startswith(".claude/hooks/tests/fixtures/ia-spine/") or f.startswith(".claude/hooks/tests/fixtures/backlink-audit-spine/"):
            owner = "FOUNDATION:trim-seo-and-backlink-spines"
        elif f.startswith((
            ".claude/hooks/tests/fixtures/client-voice-spine/",
            ".claude/hooks/tests/fixtures/composition-spine/",
            ".claude/hooks/tests/fixtures/finished-site-review/",
            ".claude/hooks/tests/fixtures/mockup-video/",
            ".claude/hooks/tests/fixtures/mockup-bundle/",
            ".claude/hooks/tests/fixtures/schema-spine/",
            ".claude/hooks/tests/fixtures/csp-spine/",
            ".claude/hooks/tests/fixtures/unit-outcome/",
        )):
            owner = "FOUNDATION:trim-voice-and-site-spines"
        elif f.startswith((".claude/skills/test-audit-technical-seo/kit/fixtures/", ".claude/hooks/tests/fixtures/technical-seo-crawl/")):
            owner = "FOUNDATION:add-technical-seo-spine"
        elif f.startswith(N1_PENDING_PREFIXES):
            owner = "EXCLUSION:n1-pending-blueprints"
        elif f.startswith((".claude/skills/dev-build-emdash/", ".claude/skills/admin-emdash-fleet/", ".claude/skills/dev-build-astro/test/emdash-kit/")):
            owner = "AREA-AUDIT:audit-emdash-suite"
        elif f.startswith((".claude/skills/dev-cf-workers-deploy/", ".claude/skills/dev-cf-pages-deploy/", ".claude/skills/dev-cf-domain-purchase/")):
            owner = "AREA-AUDIT:audit-cloudflare-deploy-suite"
        elif f.startswith((
            ".claude/workspaces/seo/satellite-network/", ".claude/skills/write-satellite-",
            ".claude/skills/arch-plan-satellite-network/", ".claude/skills/arch-differentiate-satellite-anatomy/",
            ".claude/skills/design-satellite-homepage/", ".claude/skills/dev-render-satellite/",
            ".claude/skills/test-audit-satellite-network/", ".claude/skills/cast-satellite-status-report/",
            ".claude/skills/write-network-link-plan/",
        )):
            owner = "AREA-AUDIT:audit-satellite-suite"
        elif f.startswith((
            ".claude/skills/dev-build-astro/", ".claude/skills/dev-build-redirects/", ".claude/skills/design-",
            ".claude/skills/test-verify/", ".claude/skills/test-audit-design-impeccable/",
            ".claude/skills/dev-lens-connector/", ".claude/skills/arch-create-wireframe/",
        )):
            owner = "AREA-AUDIT:audit-astro-design-suite"
        elif f.startswith(".claude/hooks/tests/fixtures/"):
            owner = "AREA-AUDIT:audit-hooks-domain-suite"
        else:
            owner = "AREA-AUDIT:audit-shared-integrations-suite"
        fix_by_owner[owner][0] += 1
        fix_by_owner[owner][1] += sz
        if sz > 512 * 1024:
            over_512k_by_owner[owner].append((sz, f))

    print("=== TRACKED TEST-DATA FIXTURES BY OWNER (fixtures 2a) ===")
    tot_fc, tot_fb, tot_ov = 0, 0, 0
    for owner, (cnt, b) in sorted(fix_by_owner.items(), key=lambda x: -x[1][1]):
        ov = len(over_512k_by_owner[owner])
        tot_fc += cnt; tot_fb += b; tot_ov += ov
        print(f"  {owner:45s}: {b/(1024*1024):6.2f} MB ({cnt:5d} files, {ov:3d} > 512KB)")
    print(f"  {'TOTAL':45s}: {tot_fb/(1024*1024):6.2f} MB ({tot_fc:5d} files, {tot_ov:3d} > 512KB)")


if __name__ == "__main__":
    main()
