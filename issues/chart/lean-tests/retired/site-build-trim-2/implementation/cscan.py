import json, os, re, glob

jsonl = "/home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl"
cutoff = "2026-11-12"
files = [
".claude/skills/design-create-compositions/test/aggregation.test.ts",
".claude/skills/design-create-compositions/test/office-phone-set.test.ts",
".claude/skills/design-create-compositions/test/path-like-copy.test.ts",
".claude/skills/design-create-compositions/test/props-forms.test.ts",
".claude/skills/design-create-compositions/test/variant-component-lookup.test.ts",
".claude/skills/design-create-design-system/test/token-contrast-runner.test.ts",
".claude/skills/design-create-mockup/test/refine-freshness.test.ts",
".claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts",
".claude/skills/dev-build-astro/kit/pattern-page-url.test.ts",
".claude/skills/dev-build-astro/test/action-activation/e2e/actions.spec.ts",
".claude/skills/dev-build-astro/test/buffalo-pages.test.ts",
".claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts",
".claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs",
".claude/skills/dev-build-astro/test/committed-site-env.test.mjs",
]
root = os.getcwd()

red_logs = []
total_red = 0
with open(jsonl) as fh:
    for line in fh:
        try: row = json.loads(line)
        except Exception: continue
        if row.get("start","") < cutoff: continue
        for cmd in row.get("commands", []):
            if cmd.get("exit", 0) != 0:
                total_red += 1
                p = cmd.get("log","")
                if p and os.path.isfile(p):
                    red_logs.append((row["run"], cmd["name"], p))

print(f"red command rows since {cutoff}: {total_red}; logs surviving on disk: {len(red_logs)}")

# extract failing titles: bun test lines '(fail)' or 'fail:', playwright '✘' or 'failed'
titles = set()
title_sources = {}
fail_re = re.compile(r'\(fail\)\s+(.+?)(?:\s*\[\d|  \(|$)')
x_re = re.compile(r'^\s*(?:✘|×)\s+\d+\s+(.+)$')
for run, name, p in red_logs:
    try: txt = open(p, errors="replace").read()
    except Exception: continue
    for line in txt.splitlines():
        m = fail_re.search(line)
        if m:
            t = m.group(1).strip()
            titles.add(t); title_sources.setdefault(t, p)
        m2 = x_re.match(line)
        if m2:
            t = m2.group(1).strip()
            titles.add(t); title_sources.setdefault(t, p)

print(f"distinct failing titles extracted: {len(titles)}")

# match against the 14 files: a title is 'matched' if a substring of it appears in the file
matched = {}
unmatched = []
for t in sorted(titles):
    hit = None
    # try progressively shorter prefixes of the title
    needle = t[:80]
    for f in files:
        try: content = open(f, errors="replace").read()
        except Exception: continue
        # search full or truncated
        for cand in {t[:60], t[:40], t[:80]}:
            if cand and cand in content:
                hit = f; break
        if hit: break
    if hit:
        matched.setdefault(hit, []).append(t)
    else:
        unmatched.append(t)

print("\n=== MATCHED (file -> titles) ===")
for f, ts in sorted(matched.items()):
    print(f"{f}:")
    for t in ts: print(f"  - {t}")
print(f"\n=== UNMATCHED TITLES ({len(unmatched)}) ===")
for t in unmatched[:400]:
    print(f"  - {t}")
print(f"\nunmatched total: {len(unmatched)}")
