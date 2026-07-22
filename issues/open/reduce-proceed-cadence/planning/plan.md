# Planning Brief

Seed: `issues/open/reduce-proceed-cadence.md`

## User Intent Snapshot

Requested change: Demand a typed `PROCEED` only at operator-meaningful ("big") blueprint phase boundaries; admit every other trusted spawn inside an authorized blueprint execution without confirmation.
Outcome sought: A full blueprint execution asks for `PROCEED` a handful of times at major phase changes, never at subphases or incidental spawns.
Why this matters now: The current cadence trains the operator to type `PROCEED` reflexively, which erodes the value of the confirmations that matter.
Constraints and exclusions: The confirmation mechanism itself (typed PROCEED, intent gates, anti-replay) is out of scope; the spawn-admission atomicity fixes are owned by `spawn-admission-atomicity` and must land first.
Decision trigger: The operator settled the four planning forks in the grill pass (2026-07-22): big boundary = top-level phases only; `phase-unresolved` stays fail-closed with resolution fixed instead; `default`-tier spawns admit within an active authorized execution; operator-action manual checkpoints are always kept. Planning now decides the concrete mechanics of applying these locked policies.

## Observed Symptom

During blueprint executions the operator is prompted for `PROCEED` more often than at major phase boundaries. The spawn-admission tier model (`classifySpawnAuthorization` in `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`) already admits checkpoint-free resolved phases without confirmation (`blueprint-continuation` tier), so the excess PROCEED demand comes from the remaining hard-gate sources: checkpoint-flagged phases that are not "big" phase changes, phase targets the resolver cannot match (`phase-unresolved`), and spawns with no blueprint context at all (`default` tier).

Import-time grounding confirmed the checkpoint-density half of this attribution against live blueprints: the three website blueprints (`ecommerce-website`, `local-business-website`, `national-brand-website`) each carry 18 `checkpoint: true` phases out of 36; `advertising-landing-page` carries 14 of 28, including subphases 2a Copy Prep, 2b Copy Execution, 3a Design System, 3b Mockups, 3b-r Lens Client Review, 3b-f Mockups Refine, and 3c Design Components; `data-led-pr-campaign` carries 6, `journey-strategy-audit` 6, `client-pitch-presentation` 4. Only `satellite-network` (1 of 18) approximates the desired cadence today.

## Expected Behavior

- A typed `PROCEED` is demanded only at operator-meaningful blueprint phase boundaries ("big" phase changes), never at subphases.
- Spawns inside an authorized blueprint execution that are not big phase boundaries are admitted without confirmation.
- The mapping from "big phase change" to checkpoint demand is explicit and auditable in blueprint/phase definitions, not an emergent side effect of resolution failures.

## Violated Intent

The confirmation gate exists to put the operator in control of consequential transitions. Prompting at subphases and on resolution fallbacks inverts that: it trains the operator to type `PROCEED` reflexively, which erodes the value of the confirmations that matter.

## Scope

- Checkpoint flag placement across all live blueprint definitions under `.claude/workspaces/*/blueprints/*.md` (13 blueprints; density enumerated above).
- `classifySpawnAuthorization` tier mapping in `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — specifically how `phase-unresolved` and `default` translate into PROCEED demand during blueprint executions.
- Phase-target resolution (`resolveCanonicalPhaseTarget` in `.claude/hooks/validation/validate-phase-sequence.ts`) — how often legitimate blueprint sub-work lands in `unresolved` and therefore hard-gates.
- Hook test suite coverage for the resulting checkpoint placement and tier policy.

## Non-Goals

- No change to the confirmation mechanism: typed PROCEED semantics, intent gate issuance/consumption, anti-replay, alias handling.
- No change to the utility allowlist (`SPAWN_UTILITY_ALLOWLIST`).
- No rework of the spawn-admission atomicity fixes (unconfirmable gate, stranded ledger) — owned by `spawn-admission-atomicity`.

## Deliverables

- Audited checkpoint placement across blueprint definitions, restricted to major phase boundaries, with the placement rationale recorded where blueprint prose documents checkpoints.
- Decided and implemented admission policy for `phase-unresolved` and `default`-tier spawns occurring inside an already-authorized blueprint execution.
- Hook test suite coverage proving the new cadence: a full-blueprint walk demands PROCEED only at the declared major boundaries.

## Inputs Reviewed

- Seed report `issues/open/reduce-proceed-cadence.md` (imported; recorded as `seed_path` in `state.yaml`).
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — full tier classifier and admission pipeline.
- `.claude/hooks/validation/validate-phase-sequence.ts` — full canonical phase-target resolver and its `unresolved` reason vocabulary.
- `.claude/hooks/infrastructure/phase-actor.ts` (checkpoint parse and actor inference sections).
- Live checkpoint-flag census across `.claude/workspaces/*/blueprints/*.md`.
- `.claude/docs/reference-index.md` (Skills and Workflow/Hooks rows relevant to spawn gating and blueprints; partial read).

## Findings

- `classifySpawnAuthorization` (spawn-gate.ts:46-69) is a pure tier classifier: `resolved + checkpoint` → hard-gate `checkpoint`; `resolved` without checkpoint → `blueprint-continuation` (free); `unresolved` → hard-gate `phase-unresolved`; then duplicate-handoff, authorized-delta, session-grant, utility-allowlist; everything else → hard-gate `default`.
- Every hard-gate that is not admitted by a spawn override or a previously confirmed gate issues a fresh intent gate demanding typed PROCEED (spawn-gate.ts:216-243).
- `resolveCanonicalPhaseTarget` has nine distinct `unresolved` reasons (validate-phase-sequence.ts:119); several (`ambiguous-skill`, `unknown-scope`, `phase-skill-mismatch`) can fire on legitimate blueprint sub-work whose handoff lacks a discriminator.
- Checkpoint flags also drive the phase-actor model: `skill: manual` + `checkpoint: true` infers actor `user` (phase-actor.ts:146). Removing `checkpoint: true` from a manual phase changes who performs it, not just whether PROCEED is demanded — the audit must distinguish gate-only checkpoints from actor-bearing checkpoints.
- The `authorized-delta` and `session-grant` tiers already model "trusted because the surrounding execution is trusted"; a policy for in-execution `phase-unresolved`/`default` spawns can potentially reuse these primitives rather than adding a parallel path.

## Recommended Direction

1. Audit live blueprint phase definitions for checkpoint placement; restrict checkpoint flags to major phase boundaries.
2. Decide and implement the policy for `phase-unresolved` and `default`-tier spawns occurring inside an already-authorized blueprint execution, so they do not each demand a fresh PROCEED.
3. Keep the hard-gate mechanism, typed-PROCEED semantics, and utility allowlist unchanged — this issue moves where gates fire, not how they work.

## Decision Framing

Operator-locked decisions (grill pass, 2026-07-22) — settled, not to be re-opened by consultant passes:

- Big boundary definition: top-level numbered phases only. A checkpoint fires only when crossing a numbered top-level phase; subphases within a phase never checkpoint. This is the audit rule and the acceptance-test assertion.
- `phase-unresolved` policy: keep the fail-closed hard-gate unchanged. Instead, fix resolution so legitimate blueprint sub-work stops landing in `unresolved` (discriminator defaults and resolver-input improvements).
- `default`-tier policy: while a blueprint execution is authorized and active, contextless Tamdoma-skill spawns are admitted with a logged notice; outside any active execution, `default` still hard-gates.
- Operator-action checkpoints: any `skill: manual` + `checkpoint: true` phase where the operator must act or approve (client review, deploy, billing boundaries) keeps its checkpoint regardless of position. The audit demotes only pure confirmation gates on skill phases.

Remaining forks for the consultant passes:

- How "active authorized execution" is detected for the `default`-tier admit: which existing runtime signal (authorized-handoff ledger, session grant, workspace `workflow_state`) carries it, and whether a new tier name or an existing one labels the admission.
- Which resolver-input improvements close the legitimate `unresolved` cases (`ambiguous-skill`, `unknown-scope`, `phase-skill-mismatch`) without loosening the resolver itself.

## Detailed Checklist

- [ ] Workstream A — checkpoint placement audit
  - [ ] Enumerate every `checkpoint: true` phase across the 13 blueprints with its phase name, position, and whether it is actor-bearing (`skill: manual`).
  - [ ] Classify each against the locked rule: keep top-level phase-boundary checkpoints and all operator-action manual checkpoints; demote pure confirmation gates on subphase skill phases. Produce keep/demote lists per blueprint.
  - [ ] Apply demotions to blueprint frontmatter; update in-file phase-map prose (e.g. `[checkpoint]` markers in advertising-landing-page.md:203-265) to match.
  - [ ] Preserve actor semantics: no `skill: manual` phase silently changes actor from `user` to `system`.
  - [ ] Preserve checkpoint-dependent contracts named in blueprint prose (e.g. `checkpoint-ambiguous` re-run discriminators, Lens review checkpoint contract).
- [ ] Workstream B — in-execution tier policy
  - [ ] Leave the `phase-unresolved` hard-gate unchanged; instead close the legitimate `unresolved` cases (`ambiguous-skill`, `unknown-scope`, `phase-skill-mismatch`) via resolution-input fixes so real sub-work resolves.
  - [ ] Implement the `default`-tier in-execution admit: contextless Tamdoma-skill spawns admitted with a logged notice while an authorized execution is active, hard-gated otherwise.
  - [ ] Keep the classifier pure and the tier vocabulary stable unless the policy requires a new tier; if a new tier is added, thread it through admission, notices, and logging.
- [ ] Workstream C — verification
  - [ ] Add or extend hook tests proving a full blueprint walk demands PROCEED only at declared major boundaries.
  - [ ] Add tier-policy tests for in-execution `phase-unresolved` and `default` spawns (admitted or gated per decision).
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` clean.
- [ ] Preservation constraints
  - [ ] Typed PROCEED, intent gates, anti-replay, and `SPAWN_UTILITY_ALLOWLIST` byte-untouched in behavior.
  - [ ] `spawn-admission-atomicity` fixes land first; this issue's changes ride the repaired ledger.

## Acceptance Criteria

- A full blueprint execution demands typed `PROCEED` only at top-level phase boundaries and at retained operator-action manual checkpoints.
- Subphase skill spawns within an authorized execution are admitted without confirmation; contextless (`default`-tier) spawns during an active execution admit with a logged notice.
- `phase-unresolved` spawns still hard-gate; the previously legitimate unresolved cases now resolve instead of gating.
- Checkpoint placement is explicit in blueprint definitions and covered by the hook test suite.

## Constraints And Exclusions

- The spawn-admission atomicity fixes (unconfirmable gate, stranded ledger) are owned by `spawn-admission-atomicity` and excluded here; this issue depends on those landing first so cadence changes ride an honest ledger.
- The confirmation mechanism itself (typed PROCEED, intent gates, anti-replay) is out of scope.

## Done Means

A blueprint execution from first phase to last asks the operator to type `PROCEED` only at its declared major boundaries, and the hook test suite proves it.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - live tier classifier and admission pipeline this issue re-shapes.
- `.claude/hooks/validation/validate-phase-sequence.ts` - live phase-target resolver whose `unresolved` outcomes feed the hard gate.
- `.claude/hooks/infrastructure/phase-actor.ts` - checkpoint flag parse and actor inference coupled to checkpoint placement.
- `.claude/workspaces/*/blueprints/*.md` - live checkpoint-flag census (13 blueprints).
- `.claude/docs/reference-index.md` - lookup surface for blueprint and hook rows (partial read).

## Doc/Code Tensions

- Seed anchor `classifySpawnAuthorization` re-resolved against spawn-gate.ts: confirmed — tiers and hard-gate reasons match the seed's description exactly.
- Seed anchor `resolveCanonicalPhaseTarget` re-resolved against validate-phase-sequence.ts: confirmed — `unresolved` outcomes hard-gate via the spawn gate as the seed asserts.
- Seed's "not yet grounded" checkpoint-placement caveat is now resolved: the live census (see Observed Symptom) substantiates the excess-checkpoint attribution.
- Tension the seed missed: checkpoint flags carry actor semantics (`phase-actor.ts` infers `user` for `skill: manual` + `checkpoint: true`), so checkpoint demotion is not purely a cadence edit. Recorded as a Decision Framing fork.
- Planning-position grounding found that `handoff-schema.md` requires `scope` on duplicate-skill blueprint handoffs, while `handoff-resolver.ts` accepts `--scope` but does not copy it to `draft_handoff.scope`; this is a concrete producer-side cause of avoidable target ambiguity.
- The scope phrase "13 live blueprints" conflates 13 markdown files with 11 production blueprint manifests: `_template.md` is an authoring template and `fixture-extension-proof.md` says it is test-only and never selected. Audit all 13 files for source consistency, but measure runtime cadence against the 11 production manifests.
- Rebuttal-pass grounding: blueprint `subroutines` entries are `partition/name` paths (e.g. `targeted/apply-change` in technical-seo-fix.md), not skill names — any resolver fix keyed on subroutine-declared skills is unfounded; legitimate subroutine spawns carry the parent phase's skill.
- Rebuttal-pass grounding: `workflow_state` is parsed into `StateFrontmatter` (validate-phase-sequence.ts) but never consulted during phase-target resolution, so an `outside-blueprint` result alone cannot distinguish a live execution from a `completed`/`failed`/`awaiting_operator_resume` one; any in-execution admission must add its own posture predicate.

## Addendum Log

- 2026-07-22: Imported from seed `issues/open/reduce-proceed-cadence.md`; live checkpoint census and anchor re-resolution performed at import time.
- 2026-07-22: Planning grill round 1 — operator locked big-boundary rule, unresolved fail-closed posture, default-tier in-execution admit, and manual-checkpoint retention.
- 2026-07-22: Codex planning grounding recorded the resolver scope-carriage defect and clarified production-blueprint versus template/fixture census terminology.
