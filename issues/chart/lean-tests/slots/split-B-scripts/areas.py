#!/usr/bin/env python3
"""Area partition for the step 2 audit leaves. Read-only. Usage: python3 areas.py table.json history.json classes.json > areas.json (table on stderr)"""
import json, os, re, subprocess, sys, collections
T = json.load(open(sys.argv[1])); H = json.load(open(sys.argv[2])); C = json.load(open(sys.argv[3])); os.chdir(T['root'])
R = T['rows']
cls = set()
for k in ('P1', 'P2', 'P3'): cls |= set(C['classes'][k]['members'])
# My reading of walk control (signposts 6a: hook state, completion judging, phase advance). The lean-walk-control chart owns the true list.
WALK = re.compile(r'hooks/infrastructure/(hook-state[\w-]*|phase-actor|walk-receipt|step-commit|step-baseline|running-dispatches|phase-precondition|transcript-position)\.ts$|hooks/validation/(validate-orchestrator-work|validate-phase-sequence|validate-state-transition|validate-progression-tuple)\.ts$|workflow/scripts/(advance-phase|recheck-completion|record-step)[\w-]*\.ts$|hooks/(pretool|posttool|userprompt)/|hooks/index\.ts$')
N1 = re.compile(r'skills/(test-audit-live-site|dev-create-pitch|write-draft-pitch-copy|test-audit-journey-strategy)/|workspaces/pitch/')  # C's reading: live-site-audit, pitch, journey-strategy
SAT = re.compile(r'satellite|arch-discover-providers|arch-define-entity|write-network-link-plan|arch-differentiate')
DEPLOY = re.compile(r'skills/(dev-cf-|admin-factory-update|admin-client-handover|dev-index-urls|dev-lens-connector)|^integrations/')
ASTRO = re.compile(r'skills/(dev-build-astro|dev-build-redirects|design-|arch-create-(analytics|wireframe|ia)|write-content|write-review-copy|write-research-voc|test-audit-design-impeccable|test-verify|arch-research|arch-extract)')
def leaf(r):
    p = r['path']
    if p in cls: return 'class-leaf'
    if re.search(r'spine', os.path.basename(p)) or p.endswith('dev-build-astro/test/thin-build.test.ts'): return 'spines'
    if N1.search(p): return 'wait-n1'
    if 'emdash' in p.lower(): return 'audit-emdash'
    if p.startswith('.claude/hooks/tests/'):
        if any(WALK.search(c) for c in r['rel_code']) or r.get('walk_text') or 'unit-outcome' in p or 'walk' in os.path.basename(p): return 'wait-walk-control'
        tgt = collections.Counter()
        for c in r['rel_code']:
            if c.startswith('.claude/hooks/') and '/tests/' not in c: tgt['hooks'] += 1
            elif c.startswith('.claude/workflow/'): tgt['workflow'] += 1
            elif c.startswith('.claude/skills/') or c.startswith('.claude/workspaces/'): tgt['skills'] += 1
        top = tgt.most_common(1)[0][0] if tgt else 'none'
        return {'hooks': 'audit-hooks-guards', 'workflow': 'audit-shared-workflow', 'skills': 'audit-hooks-skill-lanes', 'none': 'audit-hooks-cli'}[top]
    if p.startswith('.claude/workspaces/seo/satellite-network/'): return 'audit-satellite-chain'
    if re.search(r'skills/(dev-render-satellite|design-satellite-homepage|test-audit-satellite-network)/|_shared/.*(site-design|page-measure|homepage-design|satellite-site-capture|satellite-review)', p): return 'audit-satellite-render'
    if SAT.search(p): return 'audit-satellite-plan-content'
    if DEPLOY.search(p): return 'audit-deploy-integrations'
    if ASTRO.search(p): return 'audit-site-build'
    return 'audit-shared-workflow'
resc, catch = H['rescued'], H['catchers']
red = set(resc) | set(catch) | set(H['red_only'])
churn = collections.Counter(subprocess.run(['git', 'log', '--since=2026-11-04 00:00', '--until=2026-12-04 00:00', '--diff-filter=M', '--name-only', '--format=tformat:'], capture_output=True, text=True).stdout.split())
agg = collections.defaultdict(lambda: collections.Counter())
members = collections.defaultdict(list)
for r in R:
    l = leaf(r); a = agg[l]; members[l].append(r['path'])
    a['files'] += 1; a['lines'] += r['lines']; a['cases'] += r['cases']
    a['rescued_files'] += r['path'] in resc; a['rescue_events'] += resc.get(r['path'], 0); a['catchers'] += r['path'] in catch
    a['wave1'] += (churn[r['path']] >= 5 and r['path'] not in red); a['wave1_lines'] += r['lines'] * (churn[r['path']] >= 5 and r['path'] not in red)
    a['emdash'] += r['emdash']; a['skip_todo'] += r['skip_todo']; a['unrun'] += (not r['scripts'])
# custom runner commands per leaf: non-`bun test` commands in the verify closure, placed by the path of the script they run
scripts = json.load(open('package.json'))['scripts']
runners = collections.defaultdict(list)
for s in T['verify_scripts']:
    for c in re.split(r'\s*&&\s*', scripts[s]):
        c = c.strip()
        if c.startswith('bun run ') or re.search(r'\bbun test\b', c) or c.startswith('tsc') or c.startswith('biome'): continue
        m = re.search(r'(\.?/?\.claude/[\w./-]+|integrations/[\w./-]+)', c)
        path = os.path.normpath(m.group(1)) if m else ''
        fake = {'path': path, 'rel_code': []}
        if 'emdash' in c: l = 'audit-emdash'
        elif path.startswith('.claude/hooks/'): l = 'audit-hooks-guards'
        elif path.startswith('.claude/workflow/'): l = 'audit-shared-workflow'
        else:
            l = leaf(fake) if path else 'collapse'
        runners[l].append(s)
for l in runners: agg[l]['custom_runner_scripts'] = len(runners[l])
print(f"{'leaf':28}{'files':>6}{'lines':>8}{'cases':>7}{'resc.f':>7}{'resc.ev':>8}{'catch':>6}{'emdash':>7}{'skip':>5}{'unrun':>6}{'runners':>8}{'wave1':>6}{'w1lines':>8}", file=sys.stderr)
for l in sorted(agg):
    a = agg[l]; print(f"{l:28}{a['files']:>6}{a['lines']:>8}{a['cases']:>7}{a['rescued_files']:>7}{a['rescue_events']:>8}{a['catchers']:>6}{a['emdash']:>7}{a['skip_todo']:>5}{a['unrun']:>6}{a['custom_runner_scripts']:>8}{a['wave1']:>6}{a['wave1_lines']:>8}", file=sys.stderr)
json.dump({'head': T['head'], 'agg': {k: dict(v) for k, v in agg.items()}, 'members': members, 'runners': runners}, sys.stdout, indent=1)
