# Sub-brief 5: finalize/repair consumers + selection evidence freshness

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selection-active-set-u5

## 1. Goal

Finish the active-set switch for the remaining consumer docs and make selection freshness real: a changed selected artifact or asset voids review evidence pre-refine. Plan decisions D9 (finalize/repairs), D10, and the review-side residue of D8/D11.

## 2. Acceptance criteria

1. `variant-assembler.md` (finalize): the Step ~83 `Glob output_path/variant-*.html` census becomes "read the active set via `bun .claude/skills/_shared/scripts/active-set.ts --variants-dir <output_path>`" (or the declared-plan half when no selection exists — the doc states the reader is the source of truth and directory scans are not the set); validation rows iterate that set, and a `missing: true` entry is a validation failure naming the artifact, not a skip.
2. `rendered-variant-review.md` (already updated by wave-1 for active-set wording — verify and finish): repairs emit only for artifacts in the active set; a `missing_output: true` evidence JSON is judged `p1: fail` for that artifact; the single-artifact `not_applicable` rule is present (wave-1 added it — confirm, don't duplicate).
3. `check-review-evidence.ts` (round-1 path): after the existing staged-vs-summary files[] comparison, when the variants-dir holds a selection record (read via `readActiveSet`/`specPath('orchestrator','state.md')` resolution — match how review-variants.mjs resolves `--state`; add an optional `--state` flag with the same default), re-hash the selected artifact's live file plus `selectedArtifactDeps(...)` output and compare every hash to the union of the summary `files[]` for the selected artifact AND to `selected_artifact_hash` for the artifact itself; any drift exits `REVIEW_EVIDENCE_STALE` naming the path. When no selection exists the check is unchanged. Loop rounds (`round > 1`) unchanged.
4. A changed byte in the selected artifact or one of its local assets fails the check (fixture test: tamper an asset after "review", expect `REVIEW_EVIDENCE_STALE`).
5. `bun run test:lens-connector` (the connector fixture suite) stays green plus your new cases; `verify-connector-fixtures.ts` gains the tamper and clean cases. If the file is U6's — coordinate boundary: you own `check-review-evidence.ts` source and may ADD cases to `verify-connector-fixtures.ts` for the evidence check only; gallery/staging cases belong to U6 but edits to that file are shared — prefer a distinct describe block and accept possible cherry-pick conflict resolution by A.
6. `design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: document that `chosen_variant_path` on round 1 is resolved from the selection record (`selected_artifact_path` in workspace state) when present — the refine subroutine itself still receives the path; only the doc's input description changes. Do not touch `handoff-resolver.ts` (U6).

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/selection-active-set/plan.md` (D9, D10, D11)
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` (Step ~83 glob census)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (post-U3 wording — verify it already says active set / not_applicable)
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` (whole file) and `stage-publish-set.ts` (`localAssetRefs`)
- `.claude/skills/_shared/scripts/active-set.ts` (landed: `readActiveSet`, `selectedArtifactDeps`)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (landed: `--state` flag and default)
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — where evidence-gate cases live (~line 420-450)
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` — input description of `chosen_variant_path`
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

- `check-review-evidence.ts`: import `readActiveSet`/`selectedArtifactDeps` from `.claude/skills/_shared/scripts/active-set.ts` (`.ts` import under bun is fine — precedent `load-model.mjs` → `slot-planner.ts`). New `--state` flag defaulting to `specPath('orchestrator','state.md')`; when the read set has a selection, enforce freshness per criterion 3. Keep the existing staged-vs-summary logic untouched.
- `variant-assembler.md`, `rendered-variant-review.md`, `whole-skill-mockup-refine.md`: doc edits per criteria 1, 2, 6.
- `verify-connector-fixtures.ts`: add evidence-freshness cases (clean selection passes; tampered artifact and tampered asset both fail `REVIEW_EVIDENCE_STALE`).

Chunks that must land first: wave 1 (`active-set.ts`, review-variants `--state`, summary `not_applicable`) — all on your HEAD. Shared test resource: `verify-connector-fixtures.ts` shared with U6 (different describe block; conflict acceptable, A resolves). Owned paths: `check-review-evidence.ts`, the three subroutine docs, and your added cases in `verify-connector-fixtures.ts`.

## 5. Do-not, reasons and exceptions

- Do not change round `> 1` (refine-round) behavior — the refine-round review exemption is a locked decision (design S4).
- Do not hash anything beyond the selected artifact plus its local deps — gallery furniture and unselected variants are exempt by the existing contract.
- Do not restructure `check-review-evidence.ts` output shape; downstream Step 6 consumes the printed file list.
- Do not modify `stage-publish-set.ts` or `generate-gallery.ts` — U6 owns them.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: ~5 files, under 45 turns.

1. Read the listed files; run `bun run test:lens-connector` for a green baseline (find the package.json script name first; if it doesn't exist use `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` or its actual invocation).
2. Write the tamper/freshness fixture cases first; capture the current pass (evidence check unaware of selection) as before-proof.
3. Implement `check-review-evidence.ts` freshness; run cases green.
4. Doc edits for criteria 1, 2, 6 (verify what U3 already landed before rewriting).
5. Run `test_changed` (section 7); fix fallout within owned paths only.
6. One commit; `Test-Change:` trailers for modified existing test files.

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
bun run hooks:parity && bun run contracts:verify
```

Plus targeted: the connector fixture suite command you find, and `bun .claude/skills/dev-lens-connector/scripts/check-review-evidence.ts --help` smoke for usage text.

## 8. Done-when, evidence and report

All acceptance criteria pass, `test_changed` green, one commit. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
