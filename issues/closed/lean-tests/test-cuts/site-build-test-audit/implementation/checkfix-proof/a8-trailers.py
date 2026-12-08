import subprocess, sys, re
base = sys.argv[1]
diff = subprocess.run(['git','diff','--name-status',base+'...HEAD'], capture_output=True, text=True).stdout
log = subprocess.run(['git','log','--format=%(trailers:key=Test-Change,valueonly,unfold)', base+'..HEAD'], capture_output=True, text=True).stdout
test_segments = {'test','tests','__tests__','e2e','spec','specs'}
fixture_segments = {'fixture','fixtures','__fixtures__','__snapshots__','testdata','golden','goldens'}
basenames = [re.compile(r'^.+\.test\..+$'), re.compile(r'^.+\.spec\..+$'), re.compile(r'^.+\.e2e\..+$'), re.compile(r'^.+_test\..+$')]
def fixture_file(parts):
    return any(s in fixture_segments for s in parts) or parts[-1].endswith('.snap')
def named(parts):
    return any(s in test_segments for s in parts) or any(r.match(parts[-1]) for r in basenames)
def is_test_path(p):
    parts = p.split('/')
    return named(parts) or fixture_file(parts)
changed = set()
for line in diff.splitlines():
    parts = line.split('\t')
    if len(parts) >= 2 and parts[0] in ('M','D','A','T'):
        if is_test_path(parts[1]): changed.add(parts[1])
    elif len(parts) >= 3 and parts[0].startswith('R'):
        if is_test_path(parts[2]): changed.add(parts[2])
trailers = set()
for line in log.splitlines():
    line = line.strip()
    if not line: continue
    trailers.add(line.split()[0])
print('changed:', len(changed), 'trailers:', len(trailers))
print('changed-without-trailer:', sorted(changed - trailers))
print('trailer-without-change:', sorted(trailers - changed))
if changed != trailers: sys.exit(1)
print('A8 exact set equality')
