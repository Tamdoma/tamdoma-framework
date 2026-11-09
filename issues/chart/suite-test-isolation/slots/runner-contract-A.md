# Fork notes A: runner-contract

Written before reading runner-contract-B.md.

## Q1

- Pick 1a. Reason: pool-parity breaks its own helper's contract (`createTempProjectRoot` returns `cleanup()` that restores both env vars; pool-parity never calls it), so it is a real defect independent of the runner flag. Two lines remove the producer of all 10 reported failures (pair proofs: 21/0 and 29/0 after the edit). Signposts 2a and 5a: smallest change, at the source. Cost: one small leaf and a merge run.
- 1b rejected: leaves a known defective fixture; the next ad hoc plain run (lesson 2026-09-26 shows seats do this) re-files the same report. Signpost 2a asks for a change that removes the failure; no code removes nothing.
- 1c rejected: 236 helper users, no bound, regresses on every new test; a meta-guard to keep it would be 5b.
- Evidence: better-than-training · inspected `pool-parity.test.ts` afterAll and `stage()`, `temp-project-root.ts` `cleanup`, `repo-paths/index.ts` `detectRepoRoot` cache, 2026-11-08 · producer found. Measured · pair runs before/after in scratch worktrees, 2026-11-08 · red before, green after. Measured · bunfig `[test] isolate` ignored on bun 1.4.4 · no config default possible.
- Pitfalls: env restore without cache reset keeps the stale root (the fix does both, order: cleanup then reset); a criterion claiming whole plain-suite green would rest on unrelated fails (criteria name only the reported 10); test edits may need checksum regeneration (check whether `checksums.json` covers skill tests).
- Unasked question: should the done-criterion use the full four-dir plain command or the two pairs? Pairs are the cheapest sufficient proof; the four-dir command carries unrelated browser fails.

## Q2

- Pick 2a. Reason: the resolver is already repo-root anchored; the root was wrong, not the resolver. Fixing the producer removes the ENOENT.
- 2b rejected: hides one symptom while blueprint lookup still uses the leaked root; changes the `CLAUDE_PATH` ownership contract.
- Evidence: better-than-training · `operator-invariants.ts` `schemaPath`/`loadSchema` via `resolveRepoPathField` · already anchored.
- Pitfall: #578's reporter expectation is met by the producer fix; record the correction in the close text.
