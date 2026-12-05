# lane-shape, slot B (2026-12-05)

Measured today. Lands are the 398 merged attempts since 11-14.

## Fork facts checked

- F1. Confirmed: 15 parallel core members, four selftest ignores.
- F2. `test:satellite-network` is an entry of the sequential `framework:core-lane-b`, not a core member.
- F3. `run-verify-stages.ts` `lanePlanFor` expands one level, only under `TAMDOMA_VERIFY_JOBS`. A `--sequential` script inside core is one child.
- F4. `rerun-named-failures.ts` `covers` matches folder prefixes read from the script body. A lane built from a computed file list has no owner there.

## Q1 pick: (a) without the hooks split

- Reason: collapse criteria 1 and 4 fix "one serial group". By folder alone, a land touches `dev-build-emdash` in 26 of 398, `satellite-network` in 42, `dev-build-astro` in 104, any of the three in 153. One group re-runs on 38% before shared inputs, emdash alone on 7%.
- Cost: two fresh contracts and a rewritten blocker list (32 entries).
- Rejected (b): V3 would rewrite the wiring check, rerun cases and scripts again.
- Rejected (c): lane-split criterion 1 says "one serial lane" across both folders, and its design names the removed shadow trial.

## Q2 pick: no leaf owns the hooks split now

- Script rule: a hook test is a reader when its import closure leaves `.claude/hooks/`, or a closure file names `.claude/skills`, `workflow`, `workspaces`, `package.json` or `git ls-files`.
- Result: 27 of 408 files are pure, 5 s of 377 s recorded file time. The split buys about 1%.
- Per file the range is wide: 82% of selftest time skips per land with the import closure as inputs, 11% if the 323 files naming those paths never skip.
- So V3's ledger first logs a per-file would-skip for `hooks:selftest`. A split is charted from that data, after the two hook trim-area leaves (148 files) cut the lane.
- Rejected: lane-split leaf (moves 400 files for 5 s), collapse leaf (runs last), trim-area leaves (they delete tests).

## Pitfalls

- P1. Area serial lanes that never overlap must be entries of one `--sequential` script. That script is one core member, so one V3 key (lane-cache Taken 1). Remover: it keeps the shape `lanePlanFor` parses, and V3 keys its entries.
- P2. Serial emdash can raise wall time (`--parallel=4` today), yet lane-split criterion 2 demands "lower". Remover: pass on the per-lane record, before and after.
- P3. An area that is not folder-shaped cannot be a root (F4). Remover: a lane is a list of `./` folder prefixes.
- P4. Custom runners "as one list" is one key that never skips. `rest-a..d` bundle 28 to 34 scripts each today. Remover: runners join their area's lane.

## Done-criteria changes

New lane-split leaf:
- D1. Add: one serial lane per folder, each a named script, chained in one `--sequential` script (P1).
- D2. Change criterion 2 per P2.
- D3. Drop the shadow selector reference.

New collapse leaf:
- D4. Criterion 1: "root, serial list or on-demand list" becomes "exactly one area lane or the on-demand list".
- D5. Replace "a few folder roots" and "one serial group" with area lanes (P3) and the chain (D1).
- D6. Add: each custom runner sits in an area lane (P4).
- D7. Add: no lane uses a computed file list (F4).
- D8. Criterion 3 keeps `hooks:selftest` whole.

## Missing questions

- M1. Does V3 key the entries of a sequential member? Without it (a) gains nothing for heavy areas.
- M2. Which areas get a lane? Trim areas are file lists, not folders.

Limits: closure and naming rules are regex estimates. 120 of 408 files have no recorded time.
