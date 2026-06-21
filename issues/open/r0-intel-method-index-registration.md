# Seeded Issue

## User Intent Snapshot

**Requested change:** Register the seven `r0-intel-method/` component library docs in the reference index so `.claude/docs/reference-index.md` matches the live `.claude/skills/_shared/libraries/r0-intel-method/` tree.

**Outcome sought:** `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` returns zero drift rows for `r0-intel-method/`.

**Why this matters now:** The `strategy-7r-audit` integration-QA gate (`11s-integration-qa`) is held not-merge-ready on exactly this open drift. Its owning leaf `04p-intel-method` authored these files (commit `79f26710`) but is already at terminal `D-merge`, which the lifecycle makes non-reopenable (`allowedTransitions['D-merge'] = []`). This standalone corrective issue is the operator-approved route to fix the registration in its own domain without violating the `D-merge` invariant.

**Constraints and exclusions:** Touch only the reference index registration for these seven docs. Do not edit the library docs themselves, the integration-QA leaf, or any merged `strategy-7r-audit` leaf. Verification-only leaves do not patch; this corrective issue is the patch owner.

**Decision trigger:** Re-run the drift audit; zero `r0-intel-method/` rows means done.

## Observed Symptom

The drift audit over the configured `indexed_scopes` reports seven `added` rows, each `inline-repair-eligible` with `unscriptable_reasons: []`, for the per-stage R0 intelligence-method component docs:

- `.claude/skills/_shared/libraries/r0-intel-method/brief-intake.md`
- `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`
- `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`
- `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`
- `.claude/skills/_shared/libraries/r0-intel-method/recon.md`
- `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`
- `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`

Each file exists on disk but has no own row in `.claude/docs/reference-index.md`. The parent `r0-intel-method/INDEX.md` row enumerates them in its Related Docs column, but that does not satisfy the audit's covering-row check (an `INDEX.md` row is not a trailing-slash directory row).

## Expected Behavior

`.claude/docs/reference-index.md` carries one row per substantive library component — the established convention already used for `7r-journey-canon.md`, `audience-concept-substrate.md`, and `ocean/ocean.md`. After the fix, each of the seven `r0-intel-method/` component docs has its own reference-index row (or, if preferred, a single covering `r0-intel-method/` directory row that the audit accepts), and `audit-reference-index-drift.ts <base> <head>` reports zero rows for that path.

## Scope

- Add the seven missing rows to `.claude/docs/reference-index.md` following the existing row format and the `r0-intel-method/INDEX.md` sibling-precedent row, or add one accepted covering directory row.
- Re-run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over `indexed_scopes` and confirm zero `r0-intel-method/` rows.
- Re-run `bun run framework:verify` to confirm no framework gate regressed.

## Routed From

`strategy-7r-audit` → `11s-integration-qa`, Workstream A2 (live reference-index drift audit). The integration-QA leaf records and routes defects; it does not patch (verification-only, Risk 5). Once this issue lands the rows and A2 re-runs clean, re-run check-issue on `11s-integration-qa` to lift its hold.
