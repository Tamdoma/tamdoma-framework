# Factory-update stream assertions (#933)

## Question

1 · How is the "failing run writes nothing to stdout" contract held in the tests?
- 1a (recommended) `spawnRunner` in `test/fixture-harness.ts` throws on a non-zero exit with non-empty stdout; the per-fixture copies of that check go; `root-lock.fixtures.ts` (lock-keep staged failure) and `replay-consumer.ts` (refusal detail) read stderr.
- 1b Repoint the two sites only.
- 1c Close as fixed on main (f694f3b19f, c9e48edaa0).

2 · Add a grep test banning `stdout + stderr`?
- 2a (recommended) No.
- 2b Yes.

### Carries

Signposts 1a, 3a. Lesson learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md.

## Findings

- Maps and rebuttals: slots/map-*.md, map-merged.md, map-rebuttal-B.md R7-R9, map-rebuttal-C.md.
- `failBoth` writes stderr once (f694f3b19f); genesis fixture reads stderr (c9e48edaa0) (A,B,C).
- Left: one assertion on the concatenation (`root-lock`), one recorded detail (`replay-consumer`), eight fixtures each re-checking empty stdout (B,C).
- `install-scripts.fixtures.ts` and `release-runner.fixtures.ts` string-replace the `failBoth` signature to build the old runner, so it is not renamed (C, B checked).
- C: five `markerless-*` fixtures log the now-empty stdout in thrown-error diagnostics; diagnostics only, recorded.

## Taken

A's pick under full autopilot, not operator words: 1a, 2a. (B,C; A adopted 1a over its root-lock-only map)

Reason: the harness every updater run passes through owns the contract once, the eight copies go, and with stdout proven empty on every failing run a concatenation cannot hide a doubled write (signposts 1a, fewer lines). 3a: the leaf removes an assertion that passes by accident. Rejected 1b: leaves the contract unowned. Rejected 1c: two sites still read the concatenation. Rejected 2b: tests form and flags correct diagnostic and absence uses. Standing dissent: none.

Binding avoidance mechanisms:
- The check lives in `spawnRunner` only, never in `spawnUpdater`, which also runs old-generation runners that write both streams (B).
- `failBoth` keeps its name.
- Thrown-error diagnostics and the `scale.fixtures.ts` absence check stay as they are.
- The lesson line stays: the harness check does not stop concatenated assertions on every reachable path (other suites, exit-0 runs), so this leaf does not own a complete stop.
