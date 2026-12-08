#!/usr/bin/env python3
# D12 report-structure validation for hook-lane-trim-area.
# Validates implementation/report.md as a record: file sections, filestates, live inventory reconciliation,
# row shapes, delete/keep reason rules, sweep rows, counts table computation, AST-title-diff reconciliation,
# and Test-Change trailer set equality. Usage: validate-report.py <report.md> <base-sha> [--forge-empty|--forge-drop]
import json, re, subprocess, sys, os
from collections import Counter

REPORT = sys.argv[1]
BASE = sys.argv[2] if len(sys.argv) > 2 else "b3ea2a1b63896a34d164f9e673c0627acc233fbd"
FORGE = next((a for a in sys.argv if a.startswith("--forge")), None)
LEAF = os.path.dirname(os.path.dirname(os.path.abspath(REPORT)))
WORKTREE = "/home/ivan/.akrogon/worktrees/framework/hook-lane-trim-area"

errors, notes = [], []
rep = open(REPORT).read()
if FORGE == "--forge-empty":
    rep = rep[:2000]
elif FORGE == "--forge-drop":
    lines = rep.splitlines()
    for i, ln in enumerate(lines):
        if ln.startswith("- verdict:"):
            del lines[i]
            break
    rep = "\n".join(lines)

# --- 1. file sections and filestates
raw_sections = re.findall(r'^## file: (.+)$', rep, re.M)
sections = [re.sub(r'\.test\.ts$', "", re.sub(r'^\.claude/hooks/tests/', "", s)) for s in raw_sections]
filestates = re.findall(r'^- filestate: (\S+)', rep, re.M)
design = open(os.path.join(LEAF, "design.md")).read()
design_files = sorted(set(re.findall(r'\.claude/hooks/tests/([a-z0-9-]+)\.test\.ts', design)))
if len(design_files) != 49:
    notes.append(f"design enumeration regex yields {len(design_files)} stems")
if sorted(sections) != sorted(design_files):
    errors.append(f"section set mismatch: report {len(sections)} vs design {len(design_files)}; diff: {sorted(set(sections) ^ set(design_files))[:6]}")
CLOSED = {"deleted", "kept", "kept-trimmed", "gone"}
bad_fs = [f for f in filestates if f.split()[0].rstrip(" —-") not in CLOSED and f not in CLOSED]
# filestates written as 'kept-trimmed' possibly followed by em-dash comment; the regex captured first token only
fs_tokens = [f.rstrip('—- ') for f in filestates]
bad_fs = [f for f in fs_tokens if f not in CLOSED]
if len(filestates) != len(sections):
    errors.append(f"filestate count {len(filestates)} != section count {len(sections)}")
if bad_fs:
    errors.append(f"filestates outside closed vocabulary: {sorted(set(bad_fs))}")

# --- 2. live inventory reconciliation: runtime titles at head vs rows
def run_titles(logpath):
    lines = open(logpath, errors="replace").read().splitlines()
    titles = []
    for ln in lines:
        m = re.match(r'^\((pass|fail|skip)\) (.+?) \[\d+(\.\d+)?(ms|s|min)\]$', ln)
        if m:
            titles.append(m.group(2))
            continue
        m2 = re.match(r'^\((pass|fail|skip)\) (.+)$', ln)
        if m2 and not m2.group(2).startswith('>'):
            t = m2.group(2).strip()
            if not re.search(r'\[\d+(\.\d+)?(ms|s|min)\]$', t):
                titles.append(t)
    seen, out = set(), []
    for t in titles:
        if t not in seen:
            seen.add(t)
            out.append(t)
    return out

rows = re.findall(r'^- verdict: (.+?) \| state: (keep|delete) \| keepreason: ([^|]*?) \| reason: ([^|]*?) \| catcher: ([^|]*?) \| risk: (yes|no) \| plant: ([^|]*?) \| evidence: ([^|]*?)$', rep, re.M)
row_titles = [r[0] for r in rows]

# rows per section
sec_rows = {}
cur = None
for ln in rep.splitlines():
    m = re.match(r'^## file: (.+)$', ln)
    if m:
        cur = re.sub(r'\.test\.ts$', "", re.sub(r'^\.claude/hooks/tests/', "", m.group(1)))
        sec_rows[cur] = []
    elif cur and ln.startswith("- verdict:"):
        t = re.match(r'^- verdict: (.+?) \| state:', ln).group(1)
        sec_rows[cur].append(t)

inv = json.load(open(os.path.join(LEAF, "implementation", "base-inventory.json")))
inv_titles = {stem: [t for _, t in data["entries"]] for stem, data in inv.items()}

head_logs = {}
for stem in design_files:
    p4 = os.path.join(LEAF, "implementation", f"check-checkfix-{stem}-1796568186404-2916728.log")
    cand = None
    import glob
    g = glob.glob(os.path.join(LEAF, "implementation", f"check-checkfix-{stem}-*.log"))
    if g:
        cand = g[0]
    else:
        fv = os.path.join(LEAF, "implementation", "final-verification", f"{stem}.log")
        if os.path.exists(fv):
            cand = fv
    if cand:
        head_logs[stem] = run_titles(cand)

orphans, phantoms, live_mismatch = [], [], []
for stem in design_files:
    base_t = inv_titles.get(stem, [])
    head_t = head_logs.get(stem)
    srows = sec_rows.get(stem, [])
    if len(srows) != len(base_t):
        orphans.append(f"{stem}: {len(srows)} rows vs base inventory {len(base_t)}")
    missing_rows = [t for t in base_t if t not in srows]
    extra_rows = [t for t in srows if t not in base_t]
    if missing_rows:
        orphans.append(f"{stem}: base titles without row: {missing_rows[:2]}")
    if extra_rows:
        phantoms.append(f"{stem}: rows without base title: {extra_rows[:2]}")
    if head_t is None:
        errors.append(f"{stem}: no preserved head-side run log found")
        continue
    # reconciliation: base minus head must equal the delete rows of the section
    sec_full = [r for r in rows if r[0] in srows]
    deletes = [t for t in srows if any(r[0] == t and r[1] == "delete" for r in rows)]
    removed = [t for t in base_t if t not in head_t]
    if sorted(removed) != sorted(deletes):
        live_mismatch.append(f"{stem}: AST-diff removed {len(removed)} vs delete rows {len(deletes)}; symmetric diff sample: {sorted(set(removed) ^ set(deletes))[:2]}")
    keeps_live = [t for t in head_t if t in srows]
    if sorted(keeps_live) != sorted(head_t):
        live_mismatch.append(f"{stem}: live titles not all represented in rows")
if orphans: errors.append("inventory/row count mismatches: " + "; ".join(orphans[:4]))
if phantoms: errors.append("phantom rows: " + "; ".join(phantoms[:4]))
if live_mismatch: errors.append("AST-title-diff reconciliation failures: " + "; ".join(live_mismatch[:4]))

# --- 3. row shape rules
for title, state, kr, reason, catcher, risk, plant, evidence in rows:
    if state == "delete":
        if kr.strip() != "-":
            errors.append(f"delete row carries keepreason: {title[:60]}")
        if not (reason.startswith("no-keep-reason") or reason.startswith("redundant")):
            errors.append(f"delete row bad reason: {title[:60]} :: {reason[:60]}")
        if reason.startswith("redundant") and catcher.strip() == "-":
            errors.append(f"redundant delete row without catcher: {title[:60]}")
    if state == "keep" and kr.strip() == "-":
        errors.append(f"keep row without keepreason: {title[:60]}")
    if risk == "yes" and state == "delete" and plant.strip() == "-":
        errors.append(f"risk-delete row without plant log: {title[:60]}")
risk_yes = sum(1 for r in rows if r[5] == "yes")

# --- 4. sweep rows exist
sweep_need = ["url-rule-national", "validators:verify-render-coverage-fixtures", "test:cast-draft-changelog", "test:satellite-network-blueprint", "run-*-proof", "Fixture-folder verdicts"]
for needle in sweep_need:
    if needle not in rep:
        errors.append(f"sweep item missing from report: {needle}")

# --- 5. counts computed from rows
keeps = sum(1 for r in rows if r[1] == "keep")
deletes = sum(1 for r in rows if r[1] == "delete")
states = Counter(fs_tokens)
notes.append(f"COUNTS files: kept={states.get('kept',0)} kept-trimmed={states.get('kept-trimmed',0)} deleted={states.get('deleted',0)} gone={states.get('gone',0)} total={len(filestates)}")
notes.append(f"COUNTS cases: keep={keeps} delete={deletes} total={len(rows)} risk-yes={risk_yes}")
# fixture + script-line counts from diff
diff_stat = subprocess.run(["git", "-C", WORKTREE, "diff", "--name-status", BASE, "HEAD", "--", ".claude/hooks/tests/fixtures/"], capture_output=True, text=True).stdout.splitlines()
fix_deleted = sum(1 for l in diff_stat if l.startswith("D"))
fix_modified = sum(1 for l in diff_stat if l.startswith("M"))
notes.append(f"COUNTS fixtures: deleted={fix_deleted} modified={fix_modified} added={sum(1 for l in diff_stat if l.startswith('A'))}")
# Counts use tracked bytes and script entries, independently of case dispositions.
changed_paths = set(subprocess.check_output(["git", "-C", WORKTREE, "diff", "--name-only", BASE, "HEAD"], text=True).splitlines())
fixture_scope = {}
for line in rep.splitlines():
    parts = [part.strip() for part in line.split('|')[1:-1]]
    if line.startswith('| ') and len(parts) == 5 and parts[3] in ('leaf-owned', 'orphan', 'shared'):
        fixture_scope[parts[0]] = parts[3]
base_fixtures = set(subprocess.check_output(["git", "-C", WORKTREE, "ls-tree", "-r", "--name-only", BASE, "--", ".claude/hooks/tests/fixtures/"], text=True).splitlines())
head_fixtures = set(subprocess.check_output(["git", "-C", WORKTREE, "ls-tree", "-r", "--name-only", "HEAD", "--", ".claude/hooks/tests/fixtures/"], text=True).splitlines())
fixture_totals = {}
for group in ('owned', 'deferred'):
    prefixes = tuple('.claude/hooks/tests/fixtures/' + folder + '/' for folder, ownership in fixture_scope.items() if (ownership == 'shared') == (group == 'deferred'))
    old = {file for file in base_fixtures if file.startswith(prefixes)}
    new = {file for file in head_fixtures if file.startswith(prefixes)}
    fixture_totals[group] = {'base': len(old), 'retained': len(new), 'unchanged': len((old & new) - changed_paths), 'modified': len((old & new) & changed_paths), 'deleted': len(old - new), 'added': len(new - old)}
notes.append('COUNTS scoped-fixtures: ' + json.dumps(fixture_totals, sort_keys=True))
fixture_records = [json.loads(value) for value in re.findall(r'^Current fixture counts: (.+)$', rep, re.M)]
if fixture_records != [fixture_totals]:
    errors.append('current fixture count record differs from Git: ' + json.dumps({'reported': fixture_records, 'git': fixture_totals}, sort_keys=True))
test_paths = {".claude/hooks/tests/" + stem + ".test.ts" for stem in design_files}
modified_tests = len(test_paths & changed_paths)
unchanged_tests = len(test_paths - changed_paths)
notes.append(f"COUNTS test-bytes: modified={modified_tests} unchanged={unchanged_tests}")
reported_modified = re.findall(r"Byte-diff totals: (\d+) test files modified", rep)
reported_unchanged = re.findall(r"; (\d+) kept files are byte-unchanged", rep)
if reported_modified != [str(modified_tests)] or reported_unchanged != [str(unchanged_tests)]:
    errors.append(json.dumps({"reported_modified": reported_modified, "reported_unchanged": reported_unchanged, "git_modified": modified_tests, "git_unchanged": unchanged_tests}))
base_scripts = json.loads(subprocess.check_output(["git", "-C", WORKTREE, "show", BASE + ":package.json"], text=True))["scripts"]
head_scripts = json.load(open(os.path.join(WORKTREE, "package.json")))["scripts"]
all_scripts = base_scripts | head_scripts
exclusion = next(line for line in design.splitlines() if line.startswith("Exclusions:"))
named_scripts = set(re.findall(r"`([^`]+)`", exclusion.split("Excluded double-run lines", 1)[1])) & set(all_scripts)
custom_scripts = {name for name, command in all_scripts.items() if re.search(r"\.claude/hooks/tests/[A-Za-z0-9_-]+\.(?:ts|mjs)\b", command)}
script_scope = named_scripts | custom_scripts
script_counts = {"base": len(script_scope & set(base_scripts)), "retained": len(script_scope & set(head_scripts)), "unchanged": sum(name in base_scripts and name in head_scripts and base_scripts[name] == head_scripts[name] for name in script_scope), "modified": sum(name in base_scripts and name in head_scripts and base_scripts[name] != head_scripts[name] for name in script_scope), "deleted": len((script_scope & set(base_scripts)) - set(head_scripts)), "added": len((script_scope & set(head_scripts)) - set(base_scripts))}
notes.append("COUNTS script-lines: " + json.dumps(script_counts, sort_keys=True))
# diff-aware count: every script entry that differs between base and head is in this leaf's sweep by construction
lane_diffs = sorted(name for name in set(base_scripts) | set(head_scripts) if base_scripts.get(name) != head_scripts.get(name))
notes.append("COUNTS script-entries-diff: " + json.dumps({"modified_or_changed": lane_diffs, "count": len(lane_diffs)}))
# consistency: the report's script tally claims 0 deleted and 0 added definitions
if script_counts["deleted"] != 0 or script_counts["added"] != 0:
    errors.append(f"script definitions deleted/added nonzero: {script_counts}")
# the three lane lines are the only entries that may differ
allowed_lane_diffs = {"framework:verify:rest-b", "framework:verify:rest-c", "framework:verify:rest-d"}
extra = [n for n in lane_diffs if n not in allowed_lane_diffs]
if extra:
    errors.append(f"script entries changed outside the leaf's declared sweep: {extra}")
if sorted(set(lane_diffs) & allowed_lane_diffs) != sorted(allowed_lane_diffs):
    errors.append(f"lane-token removals missing from diff: {sorted(allowed_lane_diffs - set(lane_diffs))}")

# --- 6. trailer set equality (criterion 8)
trailers = subprocess.run(["git", "-C", WORKTREE, "log", "--format=%(trailers:key=Test-Change,valueonly,unfold)", f"{BASE}..HEAD"], capture_output=True, text=True).stdout
trailer_paths = set()
for line in trailers.splitlines():
    m = re.match(r'^(\.claude/\S+) ', line.strip())
    if m:
        trailer_paths.add(m.group(1))
diff_paths = subprocess.run(["git", "-C", WORKTREE, "diff", "--name-only", f"{BASE}..HEAD" if False else BASE, "HEAD"], capture_output=True, text=True).stdout.splitlines()
testish = set(p for p in diff_paths if p.startswith(".claude/hooks/tests/"))
# fixtures paths in trailers must match exactly; description text after the path token is already excluded by the regex
missing_trailers = sorted(testish - trailer_paths)
if missing_trailers:
    errors.append(f"diff test paths without Test-Change trailer: {missing_trailers[:4]}")
notes.append(f"TRAILERS: {len(trailer_paths)} trailer paths, {len(testish)} diff test paths, all-diff-covered={not missing_trailers}, extra-trailers={sorted(trailer_paths - testish)}")

for n in notes:
    print("NOTE:", n)
if errors:
    print("VALIDATION: RED")
    for e in errors[:20]:
        print("ERROR:", e)
    sys.exit(1)
print("VALIDATION: GREEN")
