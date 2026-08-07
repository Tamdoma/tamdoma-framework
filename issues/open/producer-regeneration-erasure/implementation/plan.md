# Implementation Brief: producer-regeneration-erasure

## Inherited Intent Snapshot

`Requested change`
Pending planning approval. Inherits from `planning/plan.md`.

`Execution outcome sought`
Pending planning approval.

`Why this implementation matters now`
Pending planning approval.

`Constraints and exclusions`
Inherited from `planning/plan.md` `## User Intent Snapshot`.

`Complexity posture`
Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

`Execution trigger`
Pending planning approval.

## Scope

Pending planning approval.

## Deliverables

Pending planning approval.

## Inputs Reviewed

- `issues/open/producer-regeneration-erasure/planning/plan.md`

## Findings

Pending implementation consultant positions.

## Judge Synthesis

Pending implementation synthesis.

## Decision

Pending implementation synthesis.

## Detailed Checklist

Pending implementation synthesis.

## Acceptance Criteria

Pending implementation synthesis.

## Frozen Fork Brief - implementation-round-2

Status: Frozen for rebuttal round 2. The three choices below remain real forks because they change halt behavior, artifact-validation policy, or the repository's automated verification surface. This brief takes no side.

### F1 - Prep precondition precedence

**Shared baseline:** The preservation read must run before `installReviewWrapper`, `wrangler.jsonc`, or deploy-config writes, so a malformed existing config cannot leave prep outputs partially replaced. The unresolved choice is which read-only validation runs first when both the artifact-authority inputs and the existing deploy config are invalid. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runPrep`, `assertArtifactAuthority`, `installReviewWrapper`)

- **Preservation-first claim:** Slot A's round-1 response says to "read and validate the projection first thing inside the `try`, before `assertArtifactAuthority`."
- **Existing-precondition-first claim:** Slot B's round-1 response says to "Preserve current precondition precedence: `assertArtifactAuthority` → preservation read/validation → pure config construction → `installReviewWrapper` → pre-write full-schema validation → both target writes."
- **Consequence:** Both orders satisfy the no-write guarantee. They differ in the halt an operator sees when both inputs are invalid: preservation-first prioritizes the artifact being regenerated; existing-precondition-first preserves prep's current eligibility-check precedence.
- **Round-2 question:** Which precedence should the execution contract require, and why is that ordering the safer policy rather than merely a preferred sequence?

### F2 - Missing owned-region policy

**Shared baseline:** A present owned region that fails its schema fragment must halt, while an absent optional region such as `review` is omitted from the preservation projection. The current schema root requires `builds`; the unresolved choice is whether absence of that required region in an existing artifact must halt. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` (`required`, `properties.builds`, `properties.review`)

- **Schema-derived-presence claim:** Slot B's independent position says, "The preservation reader must derive required-versus-optional presence from the parent schema. `builds` is root-required, while `review` and `go_live.config_sync_smoke` are optional."
- **Presence-only-validation claim:** Slot A's round-1 response says, "absent region → omit from the projection; present region that fails its own schema fragment → halt naming the region."
- **Consequence:** Schema-derived presence refuses an existing artifact with no `builds`; presence-only validation lets prep supply a fresh empty `builds` baseline. The former couples migration behavior to the current schema's `required` list; the latter can treat a structurally incomplete existing artifact as genuine emptiness.
- **Round-2 question:** Should required-region absence be a preservation halt, or should all absent regions be omitted regardless of current-schema requiredness?

### F3 - Deploy-suite registration

**Shared baseline:** The implementation must run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` directly and record a nonzero test count. The current `framework:verify:core` chain does not run that suite. `package.json` (`framework:verify:core`)

- **Register-or-record-gap claim:** Slot A's round-1 response says, "one `test:cf-workers-deploy` script chained into `framework:verify:core`, or an explicit recorded decision to accept the gap. Either is fine; silence is not."
- **Direct-gate-only claim:** Slot B's round-1 response says, "do not add `test:cf-workers-deploy` to `package.json` or `framework:verify:core` in this issue."
- **Consequence:** Registration makes the new regression suite part of the root automated gate but expands root verification scope and runtime. Direct-only verification keeps the approved repair narrower but leaves future execution dependent on a caller invoking the suite explicitly.
- **Round-2 question:** Should this issue register the deploy suite in `framework:verify:core`, or keep direct execution as the only required gate and record that boundary explicitly?

## Done Means

Pending implementation synthesis.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured first lookup surface; its deploy rows point to the skill but omit direct rows for the producer, config contract, and ownership-contract files.
- `.claude/docs/llm-context.md` - configured compact framework vocabulary for skills, phases, artifacts, and issue grounding.
- `.claude/docs/framework-overview.md` - configured framework overview for phase-to-skill deliverable flow and verification vocabulary.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live `runPrep` order and first-mutation boundary grounding F1.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` - live required/optional region shape grounding F2.
- `package.json` - live `framework:verify:core` command chain grounding F3.
- `issues/config.yaml` and `issues/.scripts/lifecycle.ts` - configured lifecycle surfaces used to derive grounding and the authoritative `I-draft` phase.

## Doc/Code Tensions

- **Index coverage is partial:** `.claude/docs/reference-index.md` has a row for `.claude/skills/dev-cf-workers-deploy/` and several peripheral deploy files, but no direct row for `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, or `data/project-deploy.schema.json`. Index maintenance remains outside this issue's scope.
- **Planning import correction:** planning D6 says deleting the module-local `writeYaml` leaves both `load` and `dump` imports in use. Live code uses `dump` only inside `writeYaml`, so implementation must remove `dump` and retain `load`.
- **Verification gap:** `package.json`'s `framework:verify:core` chain does not execute `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; F3 freezes whether this issue closes or explicitly accepts that gap.

## Addendum Log

- 2026-08-07: Scaffolded during portable seed import. Not yet populated; planning phase is `P-draft`.
- 2026-08-07: Slot B classified three observable implementation forks after both round-1 responses and froze them for symmetric round-2 rebuttal: prep precondition precedence (F1), missing owned-region policy (F2), and deploy-suite registration (F3).
