#!/usr/bin/env python3
# emit-rows.py — append verdict rows for one file to implementation/report.md.
# Usage: emit-rows.py <stem> <filestate> <verdicts-json-file>
# verdicts-json: {title: ["keep"|"delete", keepreason, reason, catcher, risk, plant]}
# Titles must cover the exact base inventory of the file.
import json, os, sys
W = os.path.join(os.environ.get("TMPDIR", "/tmp"), "hlt-work")
RPT = "/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/hook-lane-trim-area/implementation/report.md"
stem, filestate, vj = sys.argv[1], sys.argv[2], sys.argv[3]
inv = json.load(open(os.path.join(W, "base-inventory.json")))
verdicts = json.load(open(vj))
lines = [f"## file: .claude/hooks/tests/{stem}.test.ts", f"- filestate: {filestate}"]
seen = set()
missing = []
for t in inv[stem]["titles"]:
    key = t if t in verdicts else None
    if key is None:
        cands = [k for k in verdicts if k in t or t in k]
        if len(cands) == 1: key = cands[0]
    if key is None:
        missing.append(t)
        continue
    st, kr, reason, catcher, risk, plant = verdicts[key]
    lines.append(f"- verdict: {t} | state: {st} | keepreason: {kr} | reason: {reason} | catcher: {catcher} | risk: {risk} | plant: {plant} | evidence: -")
    seen.add(key)
extra = set(verdicts) - seen
if missing or extra:
    print("MISSING:", json.dumps(missing[:5], indent=1))
    print("EXTRA:", json.dumps(list(extra)[:5], indent=1))
    sys.exit(1)
open(RPT, "a").write("\n" + "\n".join(lines) + "\n")
print(f"{stem}: {len(inv[stem]['titles'])} rows appended")
