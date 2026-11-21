# Rebuttal: suite-cuts, slot B

Disagreements only, 2026-11-21. Commands ran today in `/home/ivan/Work/infra/tamdoma/framework`.

## Q1 history walk

- D1 The output-size figure is too low. "18 MiB today" is the abbreviated output (18,795,311 bytes). The updater compares full blob ids, so it needs `--no-abbrev`: 26,418,851 bytes for the fixture range, 8,034,234 for the real release range. Growth is about 3.1 KB per commit at about 200 first-parent commits a day. The fixture crosses `GIT_MAX_BUFFER` (64 MiB, `run-factory-update.ts:23`) in about 66 days. Consequence: streaming or path-limiting is a required part of the option, not a choice to leave open. Streaming is safer. On a markerless run `wanted` can approach the whole tree (21,644 paths), which is too many for arguments.
- D2 Tag. The 0.31 s and 0.1 s timings with a genesis `ls-tree` and `-m` are C's. Mine were 223 ms and 81 ms without `-m` on git 2.56.1, and the release range still printed 8 MB of changes. Consequence: on this git `--first-parent` alone diffs merges against the first parent. `-m` protects older consumer gits, so it stays explicit.
- D3 On C's question about the 13 s of installs: no. They are what the fixture proves, and 13 s is off the critical path once the walk is fixed.

## Q2 what a test may change

None.

## Q3 spread

- D4 Tag. "`--parallel=<N>` implies `--isolate` in bun 1.4.5" is C's claim alone. I showed only that the alias guard accepts `--parallel` and that two scripts use it. Consequence: that claim has one source.

## Q4 wiring checks to cheap

- D5 Tag. `blueprint-resolution.test.ts` is C's alone. I named `input-manifest-vocabulary` only, and my recount gives it 6 red merge runs on 11-17 to 11-21, not 7.

## Q5 regrowth guard

X1 stands. Three points the merged text does not carry:

- D6 Deleting the raised overrides is not part of the X1 choice. It applies under (a) as well. Consequence: record it as agreed work in the cut leaves, whichever option the operator takes.
- D7 A 3x bound sits inside observed load variance. Eight logs from one day show sb-hero-first-paint from 123 to 210 s. My fork notes record green merge runs at about four times normal on 10-27 (not re-checked today). Consequence: on such a day a 3x bound turns slow green runs red, and each red costs a full round, which the first lock counts.
- D8 C's whole-script `timeout -k 10s` kills the bun parent only. Full-suite-load-flakes (11-19) recorded browser children left behind after a timeout in `test:satellite-network`. Consequence: leftover children load the next lanes unless the kill targets the process group.

## Q6 leaves and proof

- D9 X2. C's loaded `cheap` + `core` before and after in the leaf is two full core runs in a worktree while the merge line runs. That is two suites at once, which the signposts place off route. Leaf scope ran `cheap` only in 421 of 421 leaf runs since 11-17. Outside load moved rest-d from 163 to 227 s on 10-26, so the result would not compare cleanly with the median.
- D10 Missing point from my notes (Q6 E2, P2). The recorded baseline is in-core. A cut leaf's implementer can only measure solo. Solo matches in-core for factory-update (553 against 533) but in-core ran about twice solo for other members (verify-core-waves, 10-26). Consequence: a browser-script leaf that removed nothing passes "below baseline" when a solo after-number meets the in-core table. Each cut leaf needs its own solo before-number, measured in its worktree before the change. The in-core table serves the rebalance leaf only.
- D11 Missing point from my notes (Q6 P4). C's ownership rule leaves shared keys unassigned. The audit split edits `framework:verify:core`. The wiring move edits `framework:verify:cheap`, `hooks:selftest` and, per C, `hooks:verify:core`. `--parallel` edits script keys that cut leaves also own (`test:satellite-network`). Consequence: leaves in the line conflict on single JSON lines, and each conflict costs a merge round. One leaf should own all shared-key edits, or the leaves need a blocked-by order.
