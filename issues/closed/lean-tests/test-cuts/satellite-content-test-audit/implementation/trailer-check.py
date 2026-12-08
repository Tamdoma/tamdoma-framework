import subprocess, re
BASE='4445b4bcc47df2290d6b272ee114ac7881db6fc8'
SEG={'test','tests','__tests__','fixture','fixtures','__fixtures__','__snapshots__','e2e','spec','specs','testdata','golden','goldens'}
RX=[r'^.+\.test\..+$',r'^.+\.spec\..+$',r'^.+\.e2e\..+$',r'^.+_test\..+$']
def is_test(p):
    parts=p.split('/'); n=parts[-1]
    return any(s in SEG for s in parts) or n.endswith('.snap') or any(re.match(r,n) for r in RX)
g=lambda *a: subprocess.run(['git',*a],capture_output=True,text=True,check=True).stdout
trail=set(l.split(' ')[0] for l in g('log','--format=%(trailers:key=Test-Change,valueonly,unfold)',f'{BASE}..HEAD').splitlines() if l.strip())
touched=set()
for l in g('diff','--name-status',f'{BASE}...HEAD').splitlines():
    f=l.split('\t'); 
    for p in f[1:]:
        if is_test(p): touched.add(p)
print('trailer paths',len(trail),'touched test paths',len(touched))
print('missing trailer:',sorted(touched-trail)); print('extra trailer:',sorted(trail-touched))
print('EQUAL' if trail==touched else 'MISMATCH'); raise SystemExit(0 if trail==touched else 1)
