# Merged notes: fork fixes (test-run-fixes)

Blind notes: the opening maps slots/map-B.md and slots/map-C.md answered these questions independently (2026-11-19); A's own view was formed from the same files before reading them.

## Q1 · #723: where does the fix for bare dot-directory `bun test` paths belong?

- 1a No framework leaf. The framework surfaces are closed by leaf `bun-test-path-args` (#669): `verify-aliases.test.ts` refuses bare dot-dir args in `package.json`, live `.claude/` lines carry `./`. The 2026-11-19 bare path was written by the akrogon implement seat into `implementation/brief-3.md` (plan.md used `./`). The remaining fix belongs in akrogon (`src/run-check.ts` `runCheck` refusing a bare dot-dir `bun test` arg is text with one right answer). (A,B,C)
- 1b No change anywhere: the single bare path now exits 1 with bun's own hint. Cost: the mixed case (bare dot-dir + bare scanned path) still exits 0 silently on bun 1.4.4. (B as defensible; C rejects)
- 1c Prose rule in akrogon brief-template. Rejected: about 5% slip rate while the lesson line is live (B F15). (B,C)
- Routing: filing an akrogon seed is an outward write to another repo with no needs-sheet row; A records it for the operator rather than filing under autopilot. (A)

## Q2 · #740: where does the fix sit?

Mechanism (A,B,C): `currentPhaseDoneLogPath` in `validate-phase-sequence.ts` skips a handoff whose mtime is earlier than `state.phase_entered_at`. The test's `blueprintState` stamps `Date.now()` and `completeDispatch(DATA)` writes the handoff with no spawn between; file mtimes come from the kernel coarse clock, which lags `Date.now()` by under one tick. Measured: A 1117/2000, C 442/500 immediate writes older than the stamp; B 1.2% on a looser loop; C reproduced #740 alone 1/45; B forced it with stamp `+2` (exact #740 output). The `block-ledger-write-failed` line is a side effect of any block in a non-git TEMP_ROOT. Not #705's mechanism.

- 2a Fix the fixture: back-date the test's phase stamp (`Date.now() - 1000`, the form 4 files already use). The wrong state, an entry time after the handoff on the file clock, is made by the fixture. Product writers of handoffs are the model (seconds later) and proof runner scripts under `.claude/workflow/scripts/run-*.ts`; no production path writes a handoff within a tick of phase entry. Cost: a new fixture can repeat the mistake. (A,B)
- 2b Fix the product compare: trust the hook-state dispatch record (`opened_at > phase_entered_at`, same clock), falling back to the mtime compare when no record exists. Removes the class for record-holding callers. Cost: a new hook-state read in the validator, two freshness paths, a fallback that keeps the race for recordless callers, and a redesign of a check that landed 2026-11-18 (`2ec4eb4fa`, walk-rewind U2) with no shown production failure. (C)
- 2c Tolerance or ceil on the mtime compare. Rejected by all: host-dependent tick, and a large slack opens a false-allow window for walk-rewind criterion 3. (A,B,C)
- 2d Compare against state.md's mtime. Rejected: breaks synthetic-timestamp cases in `validate-phase-sequence.test.ts` and rewrites that keep the stamp. (C)

## Q3 · #740: which fixtures does the fix cover, and how is it proven?

- 3a Every test file or fixture runner that relies on the DONE-log next-slot allowance with a `Date.now()` stamp, decided per file by a forced-order witness (force the handoff mtime just before the stamp; a file that goes red is exposed). B counted 18 stamp sites; C found only `foundation-split-acceptance.test.ts` and `validate-phase-sequence.test.ts` exercise the allowance, the latter with fixed synthetic stamps. (A,B,C)
- 3b `foundation-split-acceptance.test.ts` only. Cost: a sibling with the same exposure stays flaky. (none)
- 3c One shared harness helper for all 18 stamps. Rejected: refactor with no proven exposure. (B)
- Proof (A,B,C): red first by forcing the data handoff's mtime just under the stamp (as #740's run had it) so the base fails with #740's phase-sequence block; green after. Looping runs is not proof at a 1-5% base rate.

## Pitfalls

- Fixing by repetition: a loop passes 29/30 unfixed; only a forced witness proves it. Removed by the proof in Q3. (B,C)
- Back-dating breaks a test asserting a file is older than the stamp. The foundation-split stale case uses the stamp the real `advance` CLI writes, so it is unaffected; each sibling is checked by its own run. (B)
- Replacing TEMP_ROOT with `createScratchRepo` would write fixture skills into the real checkout's `.claude/` (it symlinks `.claude`). Ledger noise stays out of scope. (C)
- Retiring the LESSONS.md bun line from a framework leaf: nothing in framework stops the akrogon seat writing bare paths, so the line stays. (B,C)

## Where slots differ

- Q2: C picks 2b (product compare via dispatch record); A and B pick 2a.
- Q1: B calls 1b defensible; C rejects it.
