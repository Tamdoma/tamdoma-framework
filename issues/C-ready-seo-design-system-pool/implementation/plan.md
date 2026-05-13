# Implementation Brief — SEO Design System Pool

> This brief is a scaffold pending planning-phase synthesis. The execution checklist below carries forward the planning brief's locked decisions; it will be re-stated as the canonical execution contract once `planning/plan.md` is synthesized and approved.

## Inherited Intent Snapshot

**Requested change.** Land the `pbn-design-system-pool` blueprint and its two new skills (`design-create-pbn-design-pool`, `test-audit-pbn-design-pool`) under the `seo` workspace, conforming to the existing pool filesystem convention and `POOL.md` manifest schema that `design-pick-from-pool` already consumes.

**Execution outcome sought.** A real `hvac` design-system pool can be generated end-to-end from a clean repo state with no out-of-framework glue, the picker can consume it without modification, and the `--extend` / refuse-overwrite / reroll / halt-and-resume semantics behave as specified.

**Why this implementation matters now.** The satellite-network blueprint is effectively shipped and hand-curated pools have proved the consumer contract. Automating the 15-20 (or, by current default, 5) `design-create-design-system` invocations per industry under a diversity invariant is the next composable primitive the framework owes its consumers.

**Constraints and exclusions.**
- Do not modify `design-create-design-system`. It is wrapped, never edited.
- Do not introduce an Astro theme-pack export. v1 ships tokens + POOL.md only.
- Do not introduce pool-side SVG slot bootstrapping. `design-bootstrap-image-slots` already owns slots at the per-site level.
- Do not create a new `design` workspace.
- Do not introduce dedicated `admin-pool-*` slash commands at v1.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror the `admin-bootstrap-operator-ds` composition pattern wherever applicable rather than inventing a parallel composition mechanism.

**Execution trigger.** Planning phase synthesizes both consultant positions plus rebuttal addendums into one merged plan; operator approves and renames the issue root to `I-draft-...`.

## Implementation Scope

To be carried forward from the planning brief's `## Detailed Checklist` once planning is synthesized. Pre-synthesis preview:

- New blueprint manifest at `.claude/workspaces/seo/blueprints/pbn-design-system-pool.md`.
- New skill `design-create-pbn-design-pool` with subroutines under `prep/`, `phases/`, `connectors/`, `validation/`, `finalize/`.
- New skill `test-audit-pbn-design-pool` with subroutines under `analysis/`.
- New schemas: `pool-config.schema.json`, `audit-report.schema.json`. Reuse the existing `pool-manifest-read.schema.json` as the POOL.md write target.
- Reference-index update in the same merge.

## Non-Goals

Pre-synthesis preview, carrying forward from `planning/plan.md`:

- Astro theme-pack export. Pool-side SVG slots. Image generation. Per-site layout. Cross-industry pool sharing. Multi-language tokens. `admin-pool-*` slash wrappers.

## Deliverables

To be carried forward from the planning brief's `## Deliverables` post-synthesis.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pre-synthesis preview, carrying forward from `planning/claude.md` and any updates from Codex / synthesis:

- Diversity-audit threshold calibration is genuine implementation work.
- Input-variation surface narrowness vs. `target_size` and `--extend`.
- `design-create-design-system` non-determinism interacting with the reroll loop.
- POOL.md mode-lock drift if the writer accidentally emits both YAML frontmatter and fenced JSON.
- Reference-index drift if not updated in the same merge.

## Ordered Execution Structure

To be carried forward from the planning brief's `## Detailed Checklist` post-synthesis, partitioned by workstream and ordered for execution.

## Review Addendum

Pending. Active addendum will be the repair checklist source-of-truth when `check-issue` returns findings.

## Regression Checklist

Pre-synthesis preview:

- Existing `design-pick-from-pool` test fixtures pass against pools authored by the new generator.
- `admin-bootstrap-operator-ds` flow unaffected.
- `design-create-design-system` unchanged.
- `framework:verify` and `bun run hooks:typecheck` green.

## Rollout Notes

Pending synthesis. The blueprint exposes no public broadcast surface; rollout is purely additive (new skills, new blueprint, new schemas).

## Done Means

To be finalized post-synthesis. Pre-synthesis preview:

- Two new skills land with green acceptance harnesses.
- New blueprint manifest validates against `blueprint.schema.yaml`.
- Reference-index updated in the same merge.
- A real `hvac` pool can be generated end-to-end with no out-of-framework glue.
- `D-merge-` rename applied uniformly across primary checkout and active worktree per the issue-state sync rule.

## Framework Anchors

Will be re-stated and expanded post-synthesis. Carry-forward from planning:

- `.claude/skills/design-pick-from-pool/`
- `.claude/skills/admin-bootstrap-operator-ds/`
- `.claude/skills/design-create-design-system/`
- `.claude/skills/design-bootstrap-image-slots/`
- `.claude/shared/section-catalogs/`
- `.claude/docs/reference-index.md`
- `.claude/docs/naming-convention.md`
- `.claude/workflow/skill-shape-contract.md`

## Doc/Code Tensions

Pending implementation-phase grounding pass. None observed during the planning-phase grounding pass beyond those already recorded in `planning/plan.md`'s `## Doc/Code Tensions`.

## Addendum Log

- `2026-05-12` Scaffold created during issue import. Will be re-stated as the canonical execution brief once planning is synthesized and the issue advances to `I-draft-`.
- `2026-05-12` Renamed blueprint to `pbn-design-system-pool` and skills to `design-create-pbn-design-pool` / `test-audit-pbn-design-pool` to match the satellite-network family's `pbn-` token.
