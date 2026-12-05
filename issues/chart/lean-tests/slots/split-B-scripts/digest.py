#!/usr/bin/env python3
"""Print a short digest of each sampled file so a reader can check the label. Usage: python3 digest.py classes.json P1"""
import json, re, sys, os
C = json.load(open(sys.argv[1])); cls = sys.argv[2]
os.chdir(os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), '../../../../..'))
for p in C['classes'][cls]['sample']:
    t = open(p, errors='replace').read(); L = t.split('\n')
    print('=' * 8, p, len(L), 'lines')
    for l in L:
        s = l.strip()
        if re.match(r'(import |const .*require\()', s): print('  I', s[:150])
    for l in L:
        s = l.strip()
        if re.match(r'(test|it|describe)(\.\w+)*\(', s): print('  T', s[:170])
    n = 0
    for l in L:
        s = l.strip()
        if re.search(r'readFileSync|Bun\.file|readdirSync|existsSync|spawn|import\(', s) and n < 6: print('  R', s[:170]); n += 1
    n = 0
    for l in L:
        s = l.strip()
        if 'expect(' in s and n < 5: print('  E', s[:170]); n += 1
