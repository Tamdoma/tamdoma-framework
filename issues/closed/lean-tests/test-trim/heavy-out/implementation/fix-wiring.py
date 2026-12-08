#!/usr/bin/env python3
"""fix-wiring.py — clean up heavy-out wiring edits: dedupe ignore flags,
force the remaining runner scripts to true, drop stranded runner file args."""
import json, re, os

ROOT = '/home/ivan/.akrogon/worktrees/framework/heavy-out'
IMPL = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation'
pj_path = ROOT + '/package.json'
pj = json.load(open(pj_path))
scripts = pj['scripts']

changes = {}
def set_script(name, new, why):
    old = scripts.get(name)
    if old == new: return
    changes[name] = (old, new, why)
    scripts[name] = new

# 1. dedupe repeated --path-ignore-patterns in every script
for name in sorted(scripts):
    body = scripts[name]
    if '--path-ignore-patterns' not in body: continue
    seen = set()
    out = []
    for tok in body.split(' '):
        if tok.startswith('--path-ignore-patterns='):
            if tok in seen: continue
            seen.add(tok)
        out.append(tok)
    new = ' '.join(out)
    if new != body:
        set_script(name, new, 'duplicate ignore flags removed')

# 2. runner scripts whose file is on-demand -> true, whatever their shell shape
ondemand_runners = {
 'test:renderer-expectations': '.claude/skills/dev-render-satellite/test/record-expectations.ts',
 'test:renderer-sweep-gate': '.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts',
 'test:e2e:emdash-kit': '.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts',
 'test:sb-mpa-meta': '.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs',
}
for name, target in ondemand_runners.items():
    body = scripts.get(name, '')
    if body != 'true' and target in body:
        set_script(name, 'true', 'runner work all on-demand')

# 3. test:version-migration — lifecycle-events.test.mjs is light and stays;
#    verify it exists
assert os.path.exists(ROOT + '/.claude/skills/dev-build-astro/test/version-migration/lifecycle-events.test.mjs')

json.dump(pj, open(pj_path, 'w'), indent=2)
open(pj_path, 'a').write('\n')
print(f"changes: {len(changes)}")
for n,(o,v,w) in sorted(changes.items()):
    print(f"- {n} [{w}]")
