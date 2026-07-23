# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Pending planning synthesis — route all frontmatter parsing through the sanctioned utility, enforce the convention with a gate, and make parse failures on existing surfaces observable.
- Execution outcome sought: Pending planning approval.
- Why this implementation matters now: Pending planning approval.
- Constraints and exclusions: Inherit from `planning/plan.md` non-goals.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved and implementation synthesis approved (`I-ready`).

## Implementation Scope

To be written from the approved planning synthesis.

## Non-Goals

Inherited from `planning/plan.md`.

## Deliverables

To be written from the approved planning synthesis.

## Risks

To be written from the approved planning synthesis.

## Ordered Execution Structure

To be written from the approved planning synthesis.

## Review Addendum

Pending.

## Regression Checklist

To be written from the approved planning synthesis.

## Rollout Notes

To be written from the approved planning synthesis.

## Done Means

To be written from the approved planning synthesis.

## Grounding Anchors

- `.claude/docs/reference-index.md` - Hooks/Schemas index slice and relevant selftest, schema, and `.gitattributes` rows.
- `.claude/docs/llm-context.md` - framework vocabulary for state surfaces and operator-authored invariants.
- `.claude/docs/framework-overview.md` - hook verification and issue-worktree vocabulary.
- `.claude/workflow/orchestrator/handoff-schema.md` - normative operator-invariant declaration format.
- `.claude/schemas/operator-invariant.schema.yaml` - closed invariant frontmatter schema.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` - current newline normalization and typed extraction contract.
- `.claude/hooks/infrastructure/hook-logger.ts` and `.claude/hooks/index.ts` - direct and aggregated warning lanes.
- `.claude/hooks/infrastructure/validation-profile.ts` and `.claude/hooks/infrastructure/paths.ts` - cached configuration/state readers with local fence parsing.
- `.claude/hooks/infrastructure/phase-actor.ts` and `.claude/hooks/posttool/posttool-agent.ts` - typed state snapshot and redundant posttool state parsing.
- `.claude/hooks/infrastructure/operator-invariants.ts` - invariant frontmatter parser and schema validation path.
- `.claude/hooks/validation/validate-tool-budget.ts` and `.claude/hooks/validation/skill-naming.ts` - skill-authored lexical field readers.
- `.claude/hooks/validation/validate-phase-sequence.ts` and `.claude/hooks/validation/validate-state-transition.ts` - typed YAML readers that still own local fence declarations.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/ensure-spec-exists.ts`, and `.claude/hooks/validation/validate-paragraph-rhythm.ts` - rewrite, migration, and removal-shaped consumers.
- `.claude/hooks/tests/test-effective-phase-closure.ts` and `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` - closure-gate and exact registration precedents.
- `.claude/hooks/tests/test-migrate-mode-source.ts`, `.claude/hooks/tests/test-paragraph-rhythm.ts`, `.claude/hooks/tests/test-workspace-paths.ts`, and `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` - existing consumer-owned regression homes.
- `package.json` - `hooks:selftest` registration and `hooks:verify` chain.
- `.claude/workflow/.spec-template/config.md` and `.gitattributes` - live CRLF template bytes and current line-ending pin coverage.
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` - parsed grounding and lifecycle configuration.

## Doc/Code Tensions

- The planning synthesis groups `operator-invariants.ts:parseFrontmatter` with "framework-written state surfaces," but the configured vocabulary and live contract define `INV-N.md` as operator-authored markdown frontmatter. Implementation should therefore preserve the declared frontmatter contract, not the parser's accidental bare-YAML fallback; add a focused missing-fence regression that retains the existing `INV_INVALID_DECLARATION` failure family. (`.claude/docs/llm-context.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/schemas/operator-invariant.schema.yaml`; `.claude/hooks/infrastructure/operator-invariants.ts`)

## Addendum Log

- 2026-07-23: Scaffolded at import; awaits planning approval.
