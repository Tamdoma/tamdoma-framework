# Rebuttal: hold-report, slot C

Evidence detail: slots/work-C-hold-rebuttal.md. Practitioner tier, live code at HEAD, read 2026-11-12.

## Options and evidence

- None.

## Pitfalls and points where slots differ

- D1 Entry key: I withdraw path plus frozen hash for path (A,D). StepCommitHold in step-commit.ts is `{path, reason}` only; pushHold drops the frozen hash and dedupes by path, and half the hold classes carry no hash at all. Path plus hash would need new plumbing and then show duplicate live entries for one file, because liveness is per path. Nothing downstream reads per-record hashes after record deletion. B's commit-attempt key only moves the same dedupe to render time and grows the record. One entry per path, latest reason kept.
- D2 Exit rule: I disagree with B that a missing formerly untracked file stays reported until an explicit disposition, and with the tracked-in-HEAD proof it needs. gitStatusPorcelain in git-ops.ts never passes --ignored and no ls-files or check-ignore exists anywhere in the hooks, so committed-clean, gone, and ignored collapse to one signal: the path is not listed. That collapse is usable, not a defect. An entry is live exactly while porcelain lists its path (dirty, untracked or deleted tracked), and leaves otherwise. A deleted tracked file shows as deleted and stays; a gone untracked file has nothing left to commit, and keeping it needs the ack machinery this fork did not take. One porcelain lookup is the whole liveness rule, no new git helper.
- D3 Crash gap: I move to B. Both advance-phase.ts decide and hook-state-checkpoint.ts resolveGateTransition delete records inside the persisted mutation and run the step commit after it returns, so a crash between loses the commit itself and any holds only that attempt would compute. Without the pending entry the report's "every held file" claim is false on exactly those two routes. The pending write fits the existing structure: both callbacks compute their commit sources before the delete line, so the intent can be written inside the sweeping mutation and resolved after the commit. The pre-existing commit loss in the same gap is not this fork's to fix, but the pending entry at least leaves the report naming the files whose commit was lost.
- None on clean:state. It is a pure operator-run file removal in package.json that never reads hook state, print-before-wipe is not a one-liner, and D already withdrew it. B's named limit stands.
