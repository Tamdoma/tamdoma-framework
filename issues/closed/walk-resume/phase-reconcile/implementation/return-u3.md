# Worker report U3 — Resume guidance docs

Status: DONE
Commit: `6bc843766` (`docs(phase-reconcile): point resume guidance at reconcile-phase`), detached HEAD on `efad79941`.

## Acceptance criteria

1. `startup.md` Resume Gate step 4: verify list gains `phase_entered_at` is present and finite. Done.
2. `startup.md` Resume Gate step 6: names `bun .claude/workflow/scripts/reconcile-phase.ts` as the repair for a stale index or a missing entry time. Done.
3. `invoke-contract.md` Step 8 (:182): the never-edit sentence gains "The checked writers are `advance-phase.ts`, `enter-blueprint.ts`, and `reconcile-phase.ts` in `.claude/workflow/scripts/`, the last for a stale index or a missing entry time." Done.

## Section 8 report

Changed files and reasons:
- `.claude/workflow/orchestrator/startup.md` — Resume Gate step 4 gains the `phase_entered_at` check; step 6 names `reconcile-phase.ts` as the repair for a stale or unentered tuple.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 8 names `reconcile-phase.ts` alongside `advance-phase.ts` and `enter-blueprint.ts` as the checked writers of the progression tuple.

Tests run: none. Prose only, no code or test edits. `git diff --stat`: 2 files, 3 insertions, 2 deletions.

Known limitations:
- `invoke-contract.md` cites the three writers as bare filenames plus the script directory rather than one full `bun ...` command per writer, to keep the line short. The runnable form `bun .claude/workflow/scripts/reconcile-phase.ts` appears in `startup.md`.
- Docs are pointers only. Nothing verifies that the wording stays in sync with `reconcile-phase.ts` behavior.
- Refusal behavior documented implicitly through the script's own usage; no renames case documented (out of scope per section 5, D2 refusal preserved).

Unverified criteria: none. Criterion 3 depends on U1's script existing, which it does at `efad79941`.

## Notes for A

- No `--at` flag or other option documented, per section 5.
- No new runbook section; no duplicated contract prose.
