# Position

This leaf should make the report path contract machine-checkable at the handoff boundary, not just textually aligned after the fact. The design-time authority should be the selected subroutine's `outputs_written[]`; the runtime handoff should prove that its `outputs.deliverable_path` or `outputs.deliverable_dir` satisfies that authority; downstream subroutines should refer to the upstream handoff output instead of restating an independently typed artifact path. The existing validator already owns `handoff-v1` structural checks and already has access to `handoff.outputs`, canonicalized `handoff.subroutines`, subroutine file resolution, and subroutine frontmatter loading, so the parity check belongs there rather than in a new hook. `.claude/hooks/validation/validate-handoff-schema.ts`

For the report-home fork, I recommend keeping the Journey Strategy client report as a single file at `<run_path>/report.md`. `report/build-report` currently declares one file-shaped `outputs_written[]` path ending in `<client-slug>/report.md`, while `handoff-v1` says `deliverable_path` is the single-file output field and `deliverable_dir` is the multi-file or batch output field. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/workflow/orchestrator/handoff-schema.md`

The completed run's `report/report.md` layout should be grandfathered as historical evidence, not promoted into the canonical contract for this single-file report. Leaf 04 can still use directory-shaped homes for genuinely multi-artifact curve deliverables, because `handoff-v1` already has `deliverable_dir` for multi-file outputs. `.claude/workflow/orchestrator/handoff-schema.md`

The lowest-complexity implementation should also make the report and promote phases machine-addressable by adding explicit `subroutines:` to those blueprint rows, while preserving `scope` for existing skill semantics. The Journey Strategy skill already supports explicit `handoff.subroutines` exactly as supplied and otherwise falls back to scope dispatch, and the blueprint currently uses `scope: report` and `scope: promote` without explicit target rows. `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

That means the validator can start from an existing, stable runtime surface: when a handoff carries `subroutines: ["report/build-report"]`, resolve that subroutine file, parse `outputs_written[]`, normalize placeholders from known handoff inputs, and compare the resolved expected output with the handoff's declared output. `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`

# Recommended Direction

1. Choose root `report.md` for this leaf's report path contract.

   - Keep `report/build-report`'s design-time output as `.spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/report.md`.
   - Tighten its procedure and verification wording so they name the same root-file path shape, not a vague "under run_path" phrase that can be read as either a file or directory target.
   - Require the report-build handoff to use `outputs.deliverable_path: .spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/report.md`.
   - Do not move the already approved run artifacts.

2. Make selected subroutines explicit at the blueprint boundary for the affected phases.

   - Add `subroutines: ["report/build-report"]` to the `report-build` phase.
   - Add `subroutines: ["finalize/promote-deliverable"]` to the `promote` phase.
   - Preserve `scope: report` and `scope: promote`; the skill still reads scope as part of its current handoff contract.
   - Let existing blueprint-continuity validation require those selected targets to be carried into the handoff.

3. Add a narrow output-parity helper inside `validate-handoff-schema.ts`.

   - Run the check after `canonicalSubroutines` is available and before the final result is returned.
   - For each selected subroutine, parse frontmatter using the same frontmatter utilities already used by hook tests and subroutine registry code.
   - Read `outputs_written[]` from the selected subroutine frontmatter.
   - Substitute only placeholders backed by already parsed handoff fields, starting with `<client-slug>` from `inputs.client_slug`; do not invent a general template language.
   - Normalize path separators and optional leading slash conventions the same way output path validation already does.
   - For `deliverable_path`, require an exact match against one resolved file-shaped `outputs_written[].path`.
   - For `deliverable_dir`, require either an exact match against a directory-shaped `outputs_written[].path` or a common parent directory that contains every resolved file-shaped output for that selected target.
   - Emit a structured error that names the selected subroutine, the handoff output field/value, and the resolved `outputs_written[]` candidate paths.

4. Rewrite the downstream promote leaf in contract terms.

   - Keep its responsibility as approval and promotion declaration.
   - Replace "Confirm `report.md` exists under `run_path`" and `HALT: REPORT_MISSING: [run_path]/report.md` with language that validates the approved report at the report-build handoff's declared `deliverable_path`.
   - Keep `run_path` validation for the approved audit root, because promote still declares the shared-owned Journey Strategy deliverable root.

5. Bound the catalog sweep to the relevant skill, with one sibling comparison.

   - Sweep `.claude/skills/test-audit-journey-strategy/subroutines/` for downstream HALT or verification prose that retypes another phase's output path.
   - Use the backlink promote subroutine only as a comparison pattern, because it derives its promotion target from `manifest_path` and an explicit nine-artifact allowlist rather than retyping a previous phase's report path.
   - Do not rewrite sibling skills in this leaf unless the exact same downstream-literal defect blocks this report contract.

# Risks

1. Over-generalizing placeholder resolution would turn a report-path fix into a template-engine project. The check should support the concrete placeholders already needed here, then fail loudly with an explicit unsupported-placeholder error if a selected subroutine declares a path the helper cannot resolve.

2. Enforcing parity for scope-dispatched handoffs without an explicit `subroutines` array is risky because the current generic registry only canonicalizes the plural handoff field; the Journey Strategy scope map lives in the skill prose. The safer planning path is to make the affected blueprint phases carry explicit selected targets, then let the existing handoff-subroutine machinery do the work.

3. Choosing a directory-shaped report home would make this issue conform to one accidental run layout but fight the current single-file handoff contract. A future HTML render or curve artifact bundle can use `deliverable_dir`; the client report itself should not become multi-file by implication.

4. The promote leaf still needs a runtime way to know the report-build handoff's declared output. If the current execution log or handoff chain does not expose that value to promote, implementation should add the smallest explicit input or handoff reference needed for promote to validate the upstream declaration; it should not search the run directory for plausible report files.

5. Blueprint rows with newly explicit `subroutines:` may affect existing handoff fixtures that expected omitted subroutine targets. That is acceptable only for the touched Journey Strategy report/promote phases, and it needs a focused regression test.

# Simpler Alternative

The simpler alternative is to edit only `build-report.md` and `promote-deliverable.md` so both say `<run_path>/report.md`, then add no validator change. I do not recommend that as the final plan because it fixes the current prose drift but leaves the same class of defect possible in the next hand-authored handoff.

A viable reduced version, if implementation time is tight, is:

1. Choose root `report.md`.
2. Add explicit `subroutines:` to the report/promote blueprint rows.
3. Add parity enforcement only for explicit selected subroutine targets.
4. Defer scope-dispatch fallback support to a later issue.

That reduced version still catches this defect at dispatch and avoids inventing a broader path-resolution layer.

# Checklist

## Planning Decisions To Lock

- [ ] Decide `report.md` at run root as the canonical report home for this leaf.
- [ ] State that the prior `report/report.md` run layout is grandfathered historical evidence, not the new canonical path.
- [ ] State that directory-shaped homes remain valid for multi-artifact phases such as the future diffusion-curve work.
- [ ] Require explicit selected subroutine targets for `report-build` and `promote` in the Journey Strategy blueprint rows touched by this leaf.
- [ ] Limit validator parity to selected subroutines that can be resolved from machine-readable handoff or blueprint state.

## Implementation Surfaces

- [ ] `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`: add explicit `subroutines:` for `report-build` and `promote`, preserving existing `scope`.
- [ ] `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`: align procedure and verification wording to root `report.md`.
- [ ] `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md`: replace independently typed `REPORT_MISSING: [run_path]/report.md` wording with report-build handoff output validation.
- [ ] `.claude/hooks/validation/validate-handoff-schema.ts`: add the selected-subroutine output parity check.
- [ ] `.claude/hooks/infrastructure/subroutine-registry.ts`: reuse existing resolution where possible; add only a small output-frontmatter reader if keeping it out of the validator reduces duplication.
- [ ] `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`: extend the existing outputs-written fixture coverage with parity pass/fail cases.

## Validator Behavior

- [ ] Pass when `report/build-report` declares `<client-slug>/report.md` and the handoff declares the same resolved `deliverable_path`.
- [ ] Fail when `report/build-report` declares `<client-slug>/report.md` and the handoff declares `deliverable_dir: .../<client-slug>/report/`.
- [ ] Fail when both `deliverable_path` and `deliverable_dir` are present, preserving the existing XOR rule.
- [ ] Pass for a directory-shaped selected subroutine output only when `deliverable_dir` matches or contains all declared file outputs.
- [ ] Error messages name the selected subroutine, the declared handoff output field, the declared value, and the resolved `outputs_written[]` values.
- [ ] Unsupported placeholders fail with a named error; they do not silently skip parity.

## Regression Coverage

- [ ] Run `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
- [ ] Run `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts`.
- [ ] Run `bun .claude/hooks/tests/test-phase-actor.ts` or the focused blueprint parser test that covers added `subroutines:` rows.
- [ ] Run `bun run contracts:verify` if the blueprint Phase Contracts or phase rows change.
- [ ] Run `bun run hooks:typecheck` after TypeScript edits.

## Preservation Constraints

- [ ] Do not move or rewrite completed run artifacts.
- [ ] Do not add a new hook.
- [ ] Do not introduce a new schema version.
- [ ] Do not add a general path-resolution layer.
- [ ] Do not change report content, report-coverage verification semantics, manual report review, or shared-promotion infrastructure behavior.

## Rebuttal Addendum

This addendum responds to Claude's independent planning sections only.

Claude is right to sharpen the implementation shape around the existing promotion helper. The live `shared-promotion.ts` surface already has three pieces this issue needs: `loadSubroutineOutputsWritten` reads `outputs_written[]`, `substituteTemplateSegments` resolves square-bracket handoff-input placeholders, and `matchSubroutineOwnership` implements the normalized exact-or-prefix comparison. The final plan should reuse or extract those primitives instead of creating a second comparator with slightly different semantics. `.claude/hooks/infrastructure/shared-promotion.ts`

That endorsement has one important boundary: promotion ownership resolution is best-effort, while handoff validation must be strict. The current ownership matcher falls back to the sole declared ownership when a single `outputs_written[]` entry exists even if the path did not match; that behavior is useful for promotion defaults but would be wrong for a blocking parity check. The validator should reuse the parser, substitution, normalization, and comparison pieces, but the validation wrapper must fail on unresolved placeholders and fail on demonstrable path mismatch rather than inheriting ownership fallback behavior. `.claude/hooks/infrastructure/shared-promotion.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`

Claude is also right about the placeholder tension. The report and promote frontmatter use `<client-slug>`, while the existing substituter only recognizes `[key]` segments from handoff inputs. Instead of teaching this leaf a second angle-bracket dialect, implementation should normalize the Journey Strategy frontmatter to `[client_slug]` and keep one template mechanism. That corrects my independent position's placeholder wording: the plan should not special-case `<client-slug>` in the new validator. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md`; `.claude/hooks/infrastructure/shared-promotion.ts`

Where I still disagree is the report-home decision. Claude recommends making `report/` the canonical home because the completed run landed at `report/report.md`, because an HTML sibling may exist later, and because leaf 04 will produce multi-artifact curve deliverables. I still recommend root `<run_path>/report.md` for this leaf. The live producer subroutine declares one report file, exposes one `report_path` output, and tells the agent to write `report.md` under `run_path`; `handoff-v1` names `deliverable_path` as the single-file field and reserves `deliverable_dir` for multi-file or batch output. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/workflow/orchestrator/handoff-schema.md`

The completed run should remain evidence of the defect, not the design authority for the new contract. The planning brief explicitly excludes retroactive artifact moves and treats the old `report/report.md` layout as grandfathered. If we canonize `report/` now, we are not merely aligning a path; we are changing the report phase from a single-file producer into a directory-shaped producer based on a future sibling asset and a separate future curve phase. Leaf 04 can and should use `deliverable_dir` when it actually produces multi-artifact deliverables; that does not require turning this report's `report_path` into a directory contract. `.claude/workflow/orchestrator/handoff-schema.md`

Claude's directory argument also conflates two different directories. `finalize/promote-deliverable` declares the approved Journey Strategy audit root as shared-owned; that root can remain a directory while `report/build-report` still declares the report file inside it as a `deliverable_path`. The promote leaf should validate the report at the report-build handoff's declared file path, then promote the approved run root as the shared-owned pack. `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md`; `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

Claude's multi-subroutine point is useful for tests, but it should not widen this leaf into broad scope-dispatch parity. The validator already canonicalizes explicit plural `handoff.subroutines`, and the skill-shape contract says blueprint `subroutines:` are exact selected targets carried into the spawned handoff. The planning plan should keep the enforcement lane explicit-target-only for this leaf, add explicit blueprint targets for `report-build` and `promote`, and leave scope-dispatch inference out of scope. `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/workflow/skill-shape-contract.md`; `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

Net: adopt Claude's reuse/extraction and placeholder-normalization corrections; keep the explicit blueprint `subroutines:` requirement from my independent position; keep the canonical report home as root `report.md`; and make the eventual synthesis decide that one report-home fork explicitly rather than letting the historical run layout silently settle it.

### Rebuttal Of Claude's Rebuttal

This second addendum responds to Claude's rebuttal addendum because the operator explicitly requested a deeper debate.

Claude's rebuttal correctly says my independent position understated the live helper reuse, but that objection is already absorbed by my first rebuttal. The actionable synthesis point is no longer "Codex wants a fresh comparator"; it is "reuse the existing parser, substitution, normalization, and exact-or-prefix comparison pieces, but wrap them in validation semantics rather than promotion semantics." Promotion's `matchSubroutineOwnership` deliberately falls back to a sole declared ownership when no path match succeeds, while a dispatch validator must reject a selected target whose substituted `outputs_written[]` demonstrably disagrees with `outputs.deliverable_path` or `outputs.deliverable_dir`. `.claude/hooks/infrastructure/shared-promotion.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`

That distinction also weakens Claude's "pass through when the target file is not resolvable" risk framing. For explicitly selected subroutines, the validator already checks id shape, duplicate entries, file existence for registered skills, and blueprint-to-handoff continuity before later manifest loading. A parity check in this leaf should inherit that strict selected-target posture: no `outputs_written[]` can mean "no declared output contract to compare," but an explicit target that cannot be resolved is already an error lane, not a reason to skip the new check. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/workflow/skill-shape-contract.md`

I still reject Claude's report-directory conclusion. The live report subroutine declares one written report file and one `report_path` output, and the handoff schema gives that shape a direct field: `outputs.deliverable_path` for single-file outputs. The promote subroutine's directory contract is a different object: it declares the approved Journey Strategy audit root as shared-owned for promotion, not that the report-build producer's own output should become a directory. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md`

Claude's strongest directory argument is operational: the completed run landed at `report/report.md`, so choosing a root file creates a grandfathered exception. I think that treats evidence of a defect as if it were a migration cost. This issue explicitly exists because agents used judgment to bridge contradictory contracts; the fix should align future contracts to the intended producer shape, not canonize the accidental resolution because it is already on disk. New dispatch validation would govern new handoffs only; the already-approved run remains historical evidence and should not be revalidated by this leaf.

The HTML-sibling and leaf-04 arguments are also premature for this leaf. `handoff-v1` already supports directory-shaped outputs through `deliverable_dir`, so future multi-artifact phases have a first-class path without changing today's report contract. Turning `report_path` into a directory home now would couple a single-file report producer to hypothetical sibling assets and a separate future curve phase, which is exactly the kind of scope expansion this issue's "one authority" rule is meant to avoid. `.claude/workflow/orchestrator/handoff-schema.md`

Net after the second round: Claude's helper-reuse and `[client_slug]` normalization points should be adopted; Claude's explicit-blueprint-target concession should be adopted; Claude's promote-runtime-input question should stay in the synthesis checklist; but the canonical report home should still be root `report.md`, with the shared-owned promote root kept separate from the report-build file output.

## Addendum Log

- 2026-07-07 - Scaffold created during series materialization.
- 2026-07-08 - Codex independent planning position written from `planning/plan.md` and grounded live code surfaces.
- 2026-07-08 - Codex planning rebuttal addendum written against Claude's independent position; accepted shared-promotion helper reuse and `[client_slug]` placeholder normalization, maintained root `report.md` as the recommended canonical report home.
- 2026-07-08 - Codex rebuttal-of-rebuttal addendum written after the operator explicitly requested deeper debate; reaffirmed strict validation semantics, explicit target enforcement, and root `report.md` while preserving accepted helper reuse and placeholder normalization.
