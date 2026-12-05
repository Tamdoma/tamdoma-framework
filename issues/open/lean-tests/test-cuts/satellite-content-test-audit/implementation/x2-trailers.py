import re, glob, os
V='/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/verdicts'
T2=['batch-admission','batch-sentinel-instruction','category-total-credit','contact-no-reply','content-batch-contract','content-batch-negative','content-batch-schemas','dedupe-chrome','dilutor-opener-select','direction-gate','direction-instructions','expected-work','no-test-respawn','page-kind-brief-fields','prepare-briefs-live-plan','ranking-label-contract','review-page-contracts','update-units','writer-handoff-no-layout-key','proposal-boundary','recorded-cadence-chain']
order=['DUP','CAUGHT','TEXT','GONE','NOFAIL']
acc={}
for p in sorted(glob.glob(V+'/*.md')):
    cur=None
    for ln in open(p):
        m=re.match(r'^## file: (\S+) inventory:',ln)
        if m: cur=m.group(1); continue
        m=re.match(r'^- verdict: (.+?) \| code: (\w+) \|',ln)
        if m and cur and m.group(2)!='KEEP':
            a=acc.setdefault(cur,{'codes':{},'tables':set()})
            a['codes'][m.group(2)]=a['codes'].get(m.group(2),0)+1; a['tables'].add(os.path.basename(p))
def is_test(path):
    segs=path.split('/'); base=segs[-1]
    return any(s in ('test','tests','fixtures') for s in segs[:-1]) or re.search(r'\.(test|spec)\.',base) is not None
def line(path):
    a=acc[path]; cs=[c for c in order if c in a['codes']]
    n=sum(a['codes'].values())
    detail=', '.join(f"{a['codes'][c]} {c}" for c in cs)
    tables=' and '.join('implementation/verdicts/'+t for t in sorted(a['tables']))
    return f"Test-Change: {path} {'+'.join(cs)} — satellite-content-test-audit X2: {n} delete-verdict case{'s' if n>1 else ''} removed ({detail}) per {tables}, objection pass O1-O6 answered"
for name,tier in (('t2',T2),):
    with open(f'trailers-{name}.txt','w') as fh:
        for path in sorted(acc):
            b=os.path.basename(path).replace('.test.ts','')
            if b in tier and is_test(path): fh.write(line(path)+'\n')
