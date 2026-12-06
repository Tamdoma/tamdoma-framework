#!/usr/bin/env python3
# Extract runtime case inventory of a test file from bun test output.
# Usage: extract-titles.py <logpath> -> prints joined titles one per line (pass and skip both count as cases)
import re, sys
lines = open(sys.argv[1], errors='replace').read().splitlines()
titles = []
buf = None
for ln in lines:
    m = re.match(r'^\((pass|fail|skip)\) (.+?) \[\d+(\.\d+)?(ms|s|min)\]$', ln)
    if m:
        titles.append(m.group(2))
        continue
    m2 = re.match(r'^\((pass|fail|skip)\) (.+)$', ln)
    if m2 and not m2.group(2).startswith('>'):
        titles.append(m2.group(2).strip())
seen = set()
out = []
for t in titles:
    if t not in seen:
        seen.add(t)
        out.append(t)
for t in out:
    print(t)
