# Report: apply-change-skeleton-in-context

Base `43177cfb599ca57200686f7a0b44ea5b3d7c638e`. Head `b0bee96c1925f82cbe6cb97e9324dc1a8d2afcb8`.

## Refreshes

- Implement start: the branch was already on `origin/main` (base `df1f35929`, head `511349c9d`). No move.
- Implement end: base `df1f3592912afa851a226ebcbd7a7741c7eccc36` → `43177cfb599ca57200686f7a0b44ea5b3d7c638e`, and head `ae316879e85602f6f3480166d9ef74ecc599eaf8` → `b0bee96c1925f82cbe6cb97e9324dc1a8d2afcb8`. Main changed only the motion-vocabulary library (3 files), so there was no conflict.

## Changed files and reasons

- `.claude/skills/_shared/scripts/context-build.ts` (U1, D1-D5). Inside the subroutine loop, a selected file whose text names `_shared/subroutines/targeted/apply-change.md` gets the shared file as `## Shared subroutine: targeted/apply-change` through the existing `section()` helper. It goes right after the wrapper and appears once.
- `.claude/workflow/skill-shape-contract.md:54` (U1, D7). One sentence documents the injection.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` (U2, D6). Step 4 now says a no-change run edits nothing, continues to Steps 5 and 6, writes the log with an empty `## Affected Files` section and returns the parent's reply format. Step 5 now says an empty list is valid and `AFFECTED_FILES_UNAVAILABLE` applies only when the list cannot be determined.

Commits: `511349c9d` (tests, planning) → rebased as part of `b0bee96c1`'s history, with feat context-build and fix skeleton on top. No Co-Authored-By lines.

## Workers

- U1 (brief-1.md): commit `0ee2aa075`, picked as `7137644aa` before the rebase. Worker runs: `check u1-routes: 0 .../check-u1-routes-1795102178807-3217655.log` and `check u1-typecheck: 0 .../check-u1-typecheck-1795102186531-3218679.log`.
- U2 (brief-2.md): commit `b73046f37`, picked as `ae316879e` before the rebase. Worker run: `check u2-routes: 1 .../check-u2-routes-1795102179462-3217969.log`. That run had 19 pass and 11 fail, which were only the expected wrapper cases waiting on U1.
- After each pick: `check pick-u1: 0 .../check-pick-u1-1795102202372-3224871.log` and `check pick-u2: 0 .../check-pick-u2-1795102205361-3230873.log`. Both worker worktrees were removed.

## Proofs

All proofs ran on head `b0bee96c1`.

| Criterion | Command | Result |
|---|---|---|
| 1, 2 | `akrogon run-check --name final-criteria-rebased -- bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts` | `check final-criteria-rebased: 0 implementation/check-final-criteria-rebased-1795102237603-3262557.log` (30 pass) |
| 1 deliberate break, 2 key violation | planning-time temporary edits | red logs cited in plan.md (`check-red-missing-injection-*`, `check-red-injected-twice-*`, `check-red-before-wrapper-*`, `check-red-key-on-id-*`) |
| 3 | review of the skeleton diff against D6 | wording pasted below |

Other runs:
- Typecheck: `check final-typecheck-rebased: 0 implementation/check-final-typecheck-rebased-1795102252948-3266574.log`.
- Render consumers (inject-context, context-delivery, context-delivery-recordings, context-pages): `check consumers-rebased: 0 implementation/check-consumers-rebased-1795102257353-3287472.log`.
- `akrogon verify`: `verify cheap: 0 implementation/check-cheap-1795102300717-3297726.log` and `verify leaf b0bee96c1925f82cbe6cb97e9324dc1a8d2afcb8: green`. No `checks` are configured, so verify ran only the cheap set.

Criterion 3 wording:
- Step 4: "If the objective needs no change, edit nothing and continue to Step 5 and Step 6. The run writes the log with an empty `## Affected Files` section and returns the parent skill's reply format."
- Step 5: "Collect every modified artifact path as `affected_files`. An empty list is a valid result. Return `HALT: AFFECTED_FILES_UNAVAILABLE` only when the modified path list cannot be determined."

## Known limitations

- Whether workers now write their log, including on no-change runs, is model behavior that this leaf does not prove.
- The recordings under `.claude/hooks/tests/fixtures/apply-change-routes/recordings/` are now stale for model behavior. Leaf apply-change-rerecord re-records them.

## Unverified criteria

- None mechanical. Criterion 3 is prose for reviewer B to read.
