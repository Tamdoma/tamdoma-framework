# Test-Change trailer generator — reads verdict tables, emits one line per deleted/edited test file.
# usage: python3 trailer-gen.py <verdict-table.md> [<table2.md> ...]
import re, sys
rows = {}
for path in sys.argv[1:]:
    cur = None
    for ln in open(path):
        m = re.match(r'^## file: (\S+) inventory:', ln)
        if m: cur = m.group(1); continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: (.+?)(\||$)', ln)
        if m and cur:
            code = m.group(2)
            reversed_row = '| reversed-by:' in ln
            if code in ('DUP','CAUGHT','TEXT','GONE','NOFAIL') and not reversed_row:
                rows.setdefault(cur, []).append((code, m.group(3)[:60]))
for f in sorted(rows):
    codes = sorted({c for c, _ in rows[f]})
    print(f"Test-Change: {f} {'+'.join(codes)} — emdash-test-audit case audit verdicts, {len(rows[f])} cases removed or file deleted")
