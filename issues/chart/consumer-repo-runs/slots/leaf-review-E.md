# Leaf review E: consumer-repo-runs

Checked 2026-11-18 against HEAD and both draft leaf folders.

## verify-history-free

No defect.

## pages-wrangler-home

- D1 Criterion 6 names a configured check as the criterion: "`bun run framework:verify:cheap` passes with the tool folder installed." That command is already `checks.cheap` with `merge_covers: [cheap]` in `issues/config.yaml:8-12`, so the merge run executes it whether or not the leaf lists it, and it passes at HEAD without the leaf, so it cannot go red first for this change. The property it proxies is scanner and lint behavior over the new folder (design 1a). Smallest fix: delete criterion 6, or restate it as that property (lint and `skills:scan` pass over a tree with `.claude/tools/pages-wrangler/node_modules` installed).
- D2 A consumer of the changed resolution is not owned or named: `.claude/skills/AREA.md:16` states `wrangler-bin.ts` is "the single wrangler resolution: `<root>/node_modules/.bin/wrangler`", which the leaf makes false for the pages lane. Design Owned corrects only the `wrangler-bin.ts` header sentence, and Consumers of changed state does not list `AREA.md`. Smallest fix: add `.claude/skills/AREA.md` to Owned with the same one-line correction.
