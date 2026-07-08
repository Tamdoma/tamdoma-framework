# Position

Codex's implementation position is that this should be implemented as a narrow contract-alignment patch, not as a new output-resolution subsystem. The implementation brief is still scaffold text, so this position should feed implementation synthesis before execution rather than serve as `I-ready` approval.

The safest sequence is: align the author-facing contract surfaces first, then extract the existing path-template primitives, then add the strict validator wrapper, then update tests and run the bounded catalog sweep. `build-report.md` already declares a single report file in `outputs_written[]` and tells the producer to write `report.md` under `run_path`, so the canonical report output should remain one file at the run root after placeholder normalization. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

The promote leaf should stop retyping the report filename as its own contract. It currently declares the approved run directory as shared-owned output while also checking `[run_path]/report.md`, which is exactly the duplicated downstream literal this issue is removing. `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md`

# Recommended Direction

Implement in four small passes.

1. Update markdown contracts before validator behavior:
   - Normalize journey-strategy subroutine `outputs_written[]` placeholders from `<client-slug>` to `[client_slug]`.
   - Keep `report/build-report` as the single-file producer and make its body/verification say the same root `report.md` contract as its frontmatter.
   - Rewrite `finalize/promote-deliverable` so the report existence check is described as "the report path declared by the report-build handoff" rather than `[run_path]/report.md`, while preserving the shared-owned run-root declaration.
   - Add `subroutines: ["report/build-report"]` and `subroutines: ["finalize/promote-deliverable"]` to the blueprint report-build/promote phase rows, preserving `scope:` because explicit blueprint subroutines must carry verbatim into the handoff when present. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/workflow/skill-shape-contract.md`

2. Move reusable primitives into `subroutine-registry.ts` with validation-safe exports:
   - Reuse the existing frontmatter read and `[key]` substitution logic, because `shared-promotion.ts` already has `substituteTemplateSegments` and `loadSubroutineOutputsWritten`. `.claude/hooks/infrastructure/shared-promotion.ts`
   - Do not move promotion fallback semantics into validation. `matchSubroutineOwnership` falls back to a sole owned entry or single distinct ownership when no path match occurs; that is acceptable for promotion ownership inference and wrong for blocking path parity. `.claude/hooks/infrastructure/shared-promotion.ts`
   - Keep `shared-promotion.ts` behavior identical after re-importing the extracted helpers; any stricter behavior belongs in the validator-facing wrapper, not in the promotion path.

3. Add parity validation inside `validate-handoff-schema.ts`:
   - Run after `getCanonicalSubroutines`, `validateSubroutineEntries`, `validateBlueprintContinuity`, and the existing output shape checks, because the validator already checks selected target shape, duplicate entries, file existence, blueprint continuity, `outputs.log_path`, and `deliverable_path`/`deliverable_dir` rules. `.claude/hooks/validation/validate-handoff-schema.ts`
   - Apply only when `handoff.subroutines` is non-empty. Omitted targets still delegate planning to `SKILL.md`, so there is no selected manifest authority to compare. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workflow/skill-shape-contract.md`
   - Compare the handoff's primary output against the union of all selected subroutines' substituted `outputs_written[]` paths. `deliverable_path` remains the single-file field and `deliverable_dir` remains the multi-file/batch field. `.claude/workflow/orchestrator/handoff-schema.md`
   - Fail on unresolved placeholders after substitution and on normalized path mismatch. Pass through only when a resolvable selected subroutine declares no `outputs_written[]`.

4. Put tests where the existing contracts already live:
   - Extend `test-handoff-schema-subroutine-contracts.ts` for compliant pass, drifted subdirectory fail, directory-shaped authority pass, unresolved placeholder fail, and multi-entry union behavior; that file already tests plural subroutine validation and `outputs_written` parsing. `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`
   - Keep `test-shared-promotion-automation.ts` green to prove helper extraction did not change shared promotion ownership behavior. `.claude/hooks/tests/test-shared-promotion-automation.ts`
   - Run `test-validate-handoff-schema-invariants.ts` because the issue changes the main handoff validator without changing schema version or hook ownership. `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`

# Risks

The main implementation risk is accidentally giving the validator promotion semantics. The validator must be stricter than `matchSubroutineOwnership`: no sole-entry fallback, no parse-failure-as-empty-contract behavior, and no silent acceptance of unresolved `[key]` placeholders. `.claude/hooks/infrastructure/shared-promotion.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`

The second risk is treating the current scaffolded `implementation/plan.md` as executable. It still says "Pending planning approval" across the execution sections, while lifecycle state is already `I-draft`; synthesis needs to rewrite it into an execution brief before implementation can move to `I-ready`.

The third risk is over-editing the Journey Strategy catalog sweep. The implementation should convert only downstream literals that re-declare upstream outputs in the scoped subroutine catalog, and record backlink finalize-pair observations without fixing that other skill in this leaf.

# Simpler Alternative

A tempting smaller patch would only change `build-report.md`, `promote-deliverable.md`, and the blueprint rows, leaving the validator untouched. That is insufficient because it leaves the root defect alive: a future handoff could still declare `deliverable_path` or `deliverable_dir` that disagrees with the selected subroutine's `outputs_written[]`, and the current validator would still accept it. `.claude/hooks/validation/validate-handoff-schema.ts`

The smallest acceptable alternative is to skip broad catalog cleanup if time runs tight, but not to skip the validator parity test. The acceptance criterion is dispatch-time rejection of drift, not just tidier prose.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis before execution; do not mark this leaf `I-ready` from consultant position alone.
- [ ] Normalize Journey Strategy report/promote placeholders to `[client_slug]`.
- [ ] Keep report output canonical as root `report.md`; do not ratify the completed run's `report/report.md` drift except as the named promote-side grandfather exception.
- [ ] Add explicit blueprint `subroutines:` rows for report-build and promote, preserving `scope:`.
- [ ] Extract path-template/frontmatter primitives into `subroutine-registry.ts` without changing shared-promotion behavior.
- [ ] Add strict output parity validation to `validate-handoff-schema.ts` for explicit selected targets only.
- [ ] Add focused hook tests for pass, mismatch, directory authority, unresolved placeholder, and multi-entry union.
- [ ] Run the hook/contract verification listed by the planning brief after code edits.

## Rebuttal Addendum

Claude's implementation position is directionally correct and adds two concrete details Codex should adopt during synthesis.

First, the extraction-first sequence is safe. `shared-promotion.ts` already imports from `subroutine-registry.ts`, and the registry already owns subroutine path resolution plus frontmatter input loading, so moving `loadSubroutineOutputsWritten` and `substituteTemplateSegments` into the registry follows the existing dependency direction instead of creating a new one. `.claude/hooks/infrastructure/shared-promotion.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`

Second, Claude's `report_path` proposal is the smallest explicit promote-side input if the existing handoff chain does not expose the report-build output directly. It fits the planning decision better than deriving the report path from `run_path`: the promote leaf should validate the report at the producer handoff's declared `deliverable_path`, and the existing manifest machinery already understands deliverable-sourced path inputs. `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/workflow/orchestrator/handoff-schema.md`

The main correction is to make the file-vs-directory comparison explicit in the validator helper. Claude is right that trailing slash must be detected before normalization for directory-shaped `outputs_written[]` entries, but a helper named like a generic equal-or-prefix predicate is too easy to reuse incorrectly. The implementation should either pass declared shape into the comparison or expose separate file and directory comparison helpers: file-shaped authority requires normalized equality; directory-shaped authority permits equality or containment. That keeps the synthesized decision intact: `deliverable_dir` must not satisfy a file-only report authority just because it shares a prefix. `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/hooks/infrastructure/shared-promotion.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`

I also agree with Claude's registered-skill gate for parity validation. Existing tests intentionally allow fake skills to pass plural-subroutine structure without a manifest, while known skills already fail missing selected subroutine files through `validateSubroutineEntries`; parity should not create a second, noisier error lane for the same unresolved target. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`

So the synthesis should merge Claude's sharper execution order and `report_path` input with Codex's stricter boundary: extracted helpers live in the registry, promotion fallbacks stay promotion-only, parity is explicit-target-only, unresolved placeholders are hard errors, and file authorities never get prefix semantics.

## Addendum Log

- 2026-07-07 - Scaffold created during series materialization.
- 2026-07-08 - Codex independent implementation position written from the synthesized planning decision and live framework contract surfaces; implementation brief remains to be synthesized before execution readiness.
- 2026-07-08 - Codex rebuttal addendum written after reading Claude's independent implementation position; accepted extraction-first ordering and `report_path` promote input while tightening file-vs-directory parity semantics.
