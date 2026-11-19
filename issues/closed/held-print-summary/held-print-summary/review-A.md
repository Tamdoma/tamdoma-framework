# Review A: held-print-summary

- Base: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`
- Reviewed head: `1a69c2632` (test commit `f37dc8a73` + product `1a69c2632`)
- Evidence: `implementation/report.md`; verify receipt green on
  `1a69c2632` (`verify leaf 1a69c2632049164e9506c34a1020a3e0de1b0689:
  green`); planned-file run `check implement-held-print-proofs: 0`
  (48 pass, 0 fail) on that head. No red runs needing the known-red
  judgment; no `checks` failures.

## Judgment against plan and design

- D1–D13 all land as decided: `LiveHeldEntry` typed on
  `readLiveHeldFiles().entries`, `renderHeldPrint` pure beside it,
  re-exports through `hook-state.ts`, `takeCompletionNotices` keeps the
  lazy require and only appends on a real drain, `advance-phase` prints
  inside the `advanced` branch only, both checkpoint handlers switched,
  `held-files.ts` still on `.lines`.
- Group key is `(reason, step, skill)` exactly; `commit_key` correctly
  absent from group lines and present on singleton/missing lines.
- Missing entries never join a group (checked in the helper before
  keying); a deleted tracked file keeps no `missing_at` and stays inside
  its group, matching L2.
- `sharedFolder` computes the longest common directory-prefix segment;
  repo-root paths and disjoint dirs yield the bare `— N paths` form (P3).
- Reader line `full list: bun .claude/hooks/scripts/held-files.ts`
  appended iff a group collapsed (D7).
- `invoke-contract.md` sentence updated to the grouped form and names the
  reader's full list; `held-files.ts` header names it stays the full
  list. Doc scope matches D10–D11; no other docs needed (admin-project-status
  exclusion honored).
- Report runs the planned commands and names per-criterion tests; the
  green run post-dates the last test change. Red evidence recorded in
  plan.md: missing export red + four deliberate breaks (missing-in-group,
  singleton-grouped, unconditional reader line, fabricated folder), each
  reverted; post-break green `held-print-summary-tests-green3`.
- No model choice, no outside call, no env, no paid operations: the grant
  audit is empty by construction.
- Tests sit at the real boundary: hook subprocess spawns for the
  checkpoint points, `advance-phase.ts` subprocess for advance, in-process
  drain and helper calls for the render surface, real `bun` reader script
  spawn for criterion 5. No mocks of the unit under test. 318-path
  fixtures write real files and run the reader's real git calls.
- Seed helpers write `held_files` through `mutateHookStateStrict` with
  the real stored shape (`kind`, `commit_key`, `held_at`), so reads
  exercise the real prune path, not a stub.

## AREA.md check

No AREA.md in the diff; the leaf's changed behavior is documented in the
updated `invoke-contract.md` sentence, which now matches the code
(grouped form at the automatic points, full list at the reader). No other
doc page describes this output.

## Findings

None at the Fix bar. Minor, non-blocking observations:

- Group order follows sorted stored-path order; a missing entry listed
  before its would-be group prints before it. Cosmetic; no criterion or
  contract pins order and no parser consumes `held:` lines.
- The reader-command prefix `full list:` was a plan-resolved open
  wording (D7); B may prefer the drawing's exact phrasing check, which
  this also satisfies.

## Verdict

`nits`
