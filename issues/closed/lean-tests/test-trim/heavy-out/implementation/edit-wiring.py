#!/usr/bin/env python3
"""edit-wiring.py — heavy-out package.json wiring edits, correct version.

Rules:
- For each script body, split on ' && ' into parts.
- A part that is a direct runner invocation (bun|node <file> ...) whose file
  is on the on-demand list is dropped.
- A bun test part: literal file args on the on-demand list are removed;
  directory args gain one exact-path --path-ignore-patterns per on-demand
  file under them. A part left with no positive file/dir args is dropped.
- No parts left: script body becomes true.
- sh -c / playwright runner scripts in TRUE_SCRIPTS become true.
- Serial scripts: emdash keeps only-catcher files; satellite -> true.
- framework:core-heavy -> true; its token leaves framework:verify:core and
  test:emdash-conversion:serial joins core as a direct member.
- Lane token lines (framework:verify:rest-*, framework:core-lane-*) are
  never edited.
"""
import json, re, os

ROOT = '/home/ivan/.akrogon/worktrees/framework/heavy-out'
IMPL = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation'
pj_path = ROOT + '/package.json'
pj = json.load(open(pj_path))
scripts = pj['scripts']
hl = json.load(open(IMPL + '/heavy-list.json'))

removed = set(e['path'] for e in hl['removed'])
deferred = set(e['path'] for e in hl['removed'] if e.get('deferred'))
ondemand = removed - deferred  # files this leaf wires out directly

TEST_RE = re.compile(r'(\.(test|spec)\.(ts|tsx|js|mjs|mts|cjs|jsx)|_test\.(ts|js|mts|mjs|cjs|jsx))$')

def test_files_under(dir_rel):
    base = os.path.join(ROOT, dir_rel)
    out = []
    if not os.path.isdir(base): return out
    for root, _dirs, fs in os.walk(base):
        for f in fs:
            p = os.path.join(root, f)
            if TEST_RE.search(f):
                out.append(os.path.relpath(p, ROOT))
    return sorted(out)

def is_runner_file_token(tok):
    return tok.endswith(('.ts', '.js', '.mjs', '.mts')) and not TEST_RE.search(tok)

changes = {}

def set_script(name, new, why):
    old = scripts.get(name)
    if old == new: return
    changes[name] = (old, new, why)
    scripts[name] = new

def process_body(body):
    """returns new body or 'true'."""
    parts = [p.strip() for p in body.split(' && ')]
    out_parts = []
    for part in parts:
        toks = part.split(' ')
        # direct runner invocation: bun|node <script> ...
        if toks and toks[0] in ('bun', 'node') and len(toks) > 1:
            target = toks[1].lstrip('./') if toks[1].startswith('./') else toks[1]
            target = target[2:] if target.startswith('./') else target
            if target in ondemand and is_runner_file_token(target):
                continue  # drop part
        if 'bun' in toks and 'test' in toks:
            # process bun test invocation args
            new_toks = []
            dir_args = []
            file_args = []
            other_toks = []
            for t in toks:
                if t.startswith('./') or t.startswith('.\\'):
                    rel = t[2:] if t.startswith('./') else t
                    if t.endswith('/') or os.path.isdir(os.path.join(ROOT, rel)):
                        dir_args.append((t, rel.rstrip('/')))
                    elif TEST_RE.search(rel):
                        file_args.append((t, rel))
                    else:
                        other_toks.append(t)
                else:
                    other_toks.append(t)
            kept_files = []
            for t, rel in file_args:
                if rel in ondemand or rel in removed:
                    continue  # drop literal heavy arg
                kept_files.append(t)
            ignores = []
            for t, rel in dir_args:
                for f in test_files_under(rel):
                    if f in ondemand:
                        flag = '--path-ignore-patterns=' + f
                        if flag not in ignores:
                            ignores.append(flag)
            has_positive = bool(kept_files) or bool(dir_args)
            if not has_positive:
                continue  # drop empty bun test part
            # reassemble: flags before first ./ arg
            result = []
            inserted = False
            for t in toks:
                is_file_arg = any(t == ft for ft, _ in file_args) and any(t == k for k in kept_files) is False and any(t == ft for ft, rl in file_args if rl in ondemand or rl in removed)
                if t in [ft for ft, rl in file_args if rl in ondemand or rl in removed]:
                    continue  # skip dropped file arg token
                if not inserted and (t.startswith('./') or t.startswith('.\\')):
                    result.extend(ignores)
                    inserted = True
                result.append(t)
            if not inserted:
                result.extend(ignores)
            out_parts.append(' '.join(result))
            continue
        out_parts.append(part)
    if not out_parts:
        return 'true'
    return ' && '.join(out_parts)

SKIP_SCRIPTS = {'framework:verify:rest-a','framework:verify:rest-b','framework:verify:rest-c','framework:verify:rest-d',
                'framework:core-lane-a','framework:core-lane-b','framework:core-lane-c'}

for name in sorted(scripts):
    if name in SKIP_SCRIPTS: continue
    body = scripts[name]
    if body == 'true': continue
    new = process_body(body)
    if new != body:
        set_script(name, new, 'heavy files excluded or runner parts dropped')

# --- serial scripts ---
emdash_kept = [
 '.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts',
 '.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts',
 '.claude/skills/dev-build-emdash/test/add-offer.test.ts',
 '.claude/skills/dev-build-emdash/test/export.test.ts',
 '.claude/skills/dev-build-emdash/test/first-boot.test.ts',
 '.claude/skills/dev-build-emdash/test/import.test.ts',
 '.claude/skills/dev-build-emdash/test/removal-persistence.test.ts',
 '.claude/skills/dev-build-emdash/test/static-parity.test.ts',
]
set_script('test:emdash-conversion:serial',
    'bun test --isolate --parallel=4 ' + ' '.join('./' + f for f in emdash_kept),
    'only-catchers stay; listed heavy files move on-demand')
set_script('test:satellite-network:serial', 'true', 'all serial files listed on-demand')

# --- heavy chain ---
set_script('framework:core-heavy', 'true', 'both serial scripts reduced; emdash serial becomes a direct core member')
core = scripts['framework:verify:core']
core2 = re.sub(r'\s*framework:core-heavy\b', '', core, count=1)
core2 = re.sub(r'(\bhooks:selftest\b)', r'\1 test:emdash-conversion:serial', core2, count=1)
set_script('framework:verify:core', core2, 'heavy chain token dropped; emdash serial direct member')

json.dump(pj, open(pj_path, 'w'), indent=2)
open(pj_path, 'a').write('\n')
print(f"changed scripts: {len(changes)}")
for name, (old, new, why) in sorted(changes.items()):
    print(f"- {name} [{why}]")
    print(f"    old: {old[:130]}")
    print(f"    new: {new[:130]}")
