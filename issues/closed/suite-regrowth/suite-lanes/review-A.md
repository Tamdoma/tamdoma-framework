# Review A: suite-lanes

Initial check.review, slot A, 2026-11-22. Reviewed head `1db4c3a86b` on base `e928553897`. Diff: two commits, `package.json` + `verify-aliases.test.ts` pin case only.

## Evidence checked

- `git diff e928553897..HEAD --stat`: package.json (+13/−11), verify-aliases.test.ts (+28). Upstream `0e1b6a481b..e928553897` touches neither file, so the rebase carried no hidden interaction.
- Lane arithmetic independently recomputed against the leaf's `Done in` table from merge run `fb4aa0b6` log: rest-a 437.97s, rest-b 437.96s, rest-c 437.96s, rest-d 437.96s — report's "new longest 437.96s < before 541.65s" holds (rest-a's 437.97 is rounding, immaterial).
- Criterion-2 flagged runs all green and strictly faster (six kept flags, run-check logs in `implementation/`); cf-workers-deploy baseline red→green retry correctly recorded `inconsistent` (the red was on the unflagged serial body, pre-flag, so criterion 5 does not fire).
- The new pin case ran and passed inside both cheap runs (`verify-aliases > audit-satellite-network halves and sb-hero-first-paint are direct core members`, cheap-final log line 1202); it was red at plan as recorded.
- Alias body `bun run --sequential --no-exit-on-error …` satisfies `isCompositionAlias`; `missingNames` exempts it because its effective steps (`:fixtures`, `:unit`) are reached. Exactly-once, disjoint-lane, namespace (no new `framework:verify*` keys) and `test:cf-domain-purchase` precedent all hold; `missingNames`/`orphaned`/`unwired`/`findAliasConflicts` all green inside cheap.
- `test:emdash-kit` before `test:e2e:emdash-kit` in rest-a ✓; `test:variant-parity` not in rest-b ✓; `test:sb-hero-first-paint` absent from all rest lanes and direct in core ✓.
- `test:audit-satellite-network:integration` and the `run-fixtures.ts` step unchanged; no caller of the old `A && B` audit body exists outside package.json.
- `akrogon verify` green on head; `checks` (cheap) green twice.
- Docs: no AREA.md touched; the only references to the edited keys are `docs/reference-index.md` naming `package.json` generically and one learnings history file — no documented behavior changed.

## Fixes

None.

## Nits

- N1: `test:emdash-kit --parallel=3` workers race `freePort()` (bind 0, close, reuse) in `local-dev.test.ts`/`local-dev-replace.test.ts`/`local-dev-deadline.test.ts`: a port grabbed between close and reuse flakes the file. Reproduction: none observed — solo flagged run green at 98.68s; the merge run's core lane parallelism adds contention but criterion 5 owns any merge-only red. Would promote to a Fix if the merge run or a later solo run shows an `EADDRINUSE`/listen-collision failure traceable to parallel workers.
- N2: `--parallel` gains proven solo only; a flagged script slower under real merge-lane load is invisible to criterion 2 by design (signposts forbid the loaded worktree run). The leaf's merge run is the confirming observation per plan.md D1; this is a design-held limitation (C's standing dissent), not a leaf defect.

## Verdict

`nits` — no Fixes; both Nits deferred with promotion evidence named.
