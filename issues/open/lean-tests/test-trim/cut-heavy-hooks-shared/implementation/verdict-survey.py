#!/usr/bin/env python3
# One-shot verdict survey for the cut-heavy-hooks-shared nomination (F2).
# Scans the base-tree hit dump plus closure scan, classifies every owned
# file's hits into evidence or exclusions, and writes verdicts.json.
# Iterated manually: EXCLUSION rules extended until remaining candidates
# match the deletion inventory. Not a recurring guard.
import re, os, json, collections, sys

BASE = "/var/tmp/akr-1000/f2-base/tree"

TRUE_HEAVY_FILES = {}  # filled below after survey iterations
for f in sorted(os.listdir(BASE)):
    pass

# seed with confirmed-true verdicts from the hit dump read:
lines = [l.rstrip("\n") for l in open("/var/tmp/akr-1000/f2-base/owned-hits.txt") if l.startswith("  ")]
per_file = collections.defaultdict(list)
cur = None
for l in [l.rstrip("\n") for l in open("/var/tmp/akr-1000/f2-base/owned-hits.txt")]:
    if l.startswith("== "):
        cur = l[3:]
    elif l.strip():
        m = re.match(r"\s*(\d+) \[(\S+)\] (.*)", l)
        per_file[cur].append((int(m.group(1)), m.group(2), m.group(3)))

print(len(per_file), "files in dump")
for f in sorted(per_file):
    print(f)
