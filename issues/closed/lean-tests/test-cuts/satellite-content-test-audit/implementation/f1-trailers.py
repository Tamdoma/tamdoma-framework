import re
V='/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/verdicts/ug.md'
DIR='.claude/skills/write-satellite-content/test/fixtures/bodies/review/'
readers={'raw Source: URL lines produce no raw-url finding':['sourced-credential','two-geo-review','two-geo-topn','two-geo-comparison','unsourced-number'],
         'topn_list and comparison produce no methodology-note finding':['topn-missing-methodology','comparison-missing-methodology']}
codes={}
for ln in open(V):
    m=re.match(r'^- verdict: (.+?) \| code: (\w+) \|',ln)
    if m and m.group(1) in readers: codes[m.group(1)]=m.group(2)
assert set(codes)==set(readers), codes
out=[]
for case,names in readers.items():
    for n in names:
        out.append(f'Test-Change: {DIR}{n}.body.md {codes[case]} — satellite-content-test-audit F1: orphaned fixture deleted; its only reader, review-page-contracts.test.ts case "{case}" ({codes[case]}, implementation/verdicts/ug.md), was removed by X2')
print('\n'.join(sorted(out)))
