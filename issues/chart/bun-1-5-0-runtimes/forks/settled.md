# Settled: approve Bun 1.5.0

## Question

How do the frozen renderers come to admit Bun 1.5.0?

## Findings

- `record-expectations.ts` adds a Bun version to `runtimes.json` only after every recorded render reproduces byte for byte. Bun 1.4.5 was approved this way (issues/chart/bun-1-4-5-runtimes). Commit 7b4c9c48ab later cut the command that runs the whole sweep.
- On main, the recovered sweep reproduces 18 of 52 renderers on both 1.5.0 and 1.4.5. The other 34 miss on both, with identical hashes, because the fixture inputs moved after the sweep was cut. That is not a Bun difference.

## Charting proofs

- 2026-12-24, scratch clone at 4445285885 (parent of 7b4c9c48ab), unmodified `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`, node_modules of main, same bun.lock. Bun 1.5.0: exit 0, 57 PASS lines, 0 fail (52 renderers, current source against 1.19.0, and two lines for each of the two scenarios). Bun 1.4.5: same. It wrote 1.5.0 into all 52 `runtimes.json` files. `git diff 4445285885 651bbe02ac -- renderers` is empty, so the approved bundles are main's bundles. Run straight from A's shell. Limits: covers the fixture sites, not every client site.

## Taken

Operator, 2026-12-24: "approve 1.5 and make it work". A's picks, not operator words: take the 52 `runtimes.json` files the sweep wrote, with no hand edit. Fix the two test helpers with a timer. Do not bring the sweep command back, because an earlier decision cut it.
