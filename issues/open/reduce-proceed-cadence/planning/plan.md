# Planning Brief

Seed: `issues/open/reduce-proceed-cadence.md`
Status: Synthesized — awaiting approval to begin implementation planning.

## User Intent Snapshot

Requested change: Demand a typed `PROCEED` only at operator-meaningful ("big") blueprint phase boundaries; admit every other trusted spawn inside an authorized blueprint execution without confirmation.
Outcome sought: A full blueprint execution asks for `PROCEED` a handful of times at major phase changes, never at subphases or incidental spawns.
Why this matters now: The current cadence trains the operator to type `PROCEED` reflexively, which erodes the value of the confirmations that matter.
Constraints and exclusions: The confirmation mechanism itself (typed PROCEED, intent gates, anti-replay) is out of scope; the spawn-admission atomicity fixes are owned by `spawn-admission-atomicity` and must land first.
Decision trigger: The operator settled the four planning forks in the grill pass (2026-07-22): big boundary = top-level phases only; `phase-unresolved` stays fail-closed with resolution fixed instead; `default`-tier spawns admit within an active authorized execution; operator-action manual checkpoints are always kept. Both consultant rounds are complete; this synthesis records the merged mechanics.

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

- Checkpoint flag placement across all live blueprint definitions under `.claude/workspaces/*/blueprints/*.md` — 13 markdown files audited for source consistency; runtime cadence measured against the 11 production manifests (`_template.md` is an authoring template; `fixture-extension-proof.md` is test-only).
- `classifySpawnAuthorization` tier mapping in `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — one new named admission tier for contextless spawns inside a live blueprint execution.
- Blueprint handoff drafting in `.claude/hooks/infrastructure/handoff-resolver.ts` — canonical phase-identity derivation so legitimate blueprint sub-work stops landing in `unresolved`.
- The canonical workspace snapshot in `.claude/hooks/infrastructure/phase-actor.ts` — extended to carry `workflow_state` for the liveness predicate.
- Hook test suite coverage for the resulting checkpoint placement and tier policy.

## Non-Goals

- No change to the confirmation mechanism: typed PROCEED semantics, intent gate issuance/consumption, anti-replay, alias handling.
- No change to the utility allowlist (`SPAWN_UTILITY_ALLOWLIST`).
- No change to the runtime phase-target resolver's matching semantics: every `CanonicalPhaseTargetResolution.kind === 'unresolved'` outcome keeps hard-gating; no subroutine-based or other tolerance is added to `resolveNamedPhase`/`resolveScopedPhase`/`resolveSkillPhase`.
- No rework of the spawn-admission atomicity fixes (unconfirmable gate, stranded ledger) — owned by `spawn-admission-atomicity`.

## Deliverables

- Sparse, explicit checkpoint placement across the 11 production blueprint manifests, restricted to top-level phase boundaries plus retained operator-action manual checkpoints, with prose/diagram `[checkpoint]` markers synchronized to frontmatter.
- Producer-side handoff identity repair: blueprint-mode drafting derives omitted `phase` and `scope` from the canonical effective snapshot, validates explicit values, and fails on contradictions.
- One new named admission tier (`active-blueprint-context`) admitting contextless Tamdoma-skill spawns during a live blueprint execution with a logged notice, gated on an explicit workflow-posture predicate.
- Hook test suite coverage proving the new cadence: a full-blueprint walk demands PROCEED only at the declared major boundaries.

## Inputs Reviewed

- Seed report `issues/open/reduce-proceed-cadence.md` (imported; recorded as `seed_path` in `state.yaml`).
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — full tier classifier and admission pipeline.
- `.claude/hooks/validation/validate-phase-sequence.ts` — full canonical phase-target resolver and its `unresolved` reason vocabulary.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — blueprint-mode drafting context and draft handoff construction.
- `.claude/hooks/infrastructure/phase-actor.ts` — checkpoint parse, actor inference, and the effective-snapshot reader.
- `.claude/schemas/state-workspace.schema.yaml` and `.claude/workflow/state-machine.json` — `workflow_state` vocabulary and transition semantics.
- `.claude/schemas/blueprint.schema.yaml` and `.claude/workflow/orchestrator/handoff-schema.md` — checkpoint and subroutine field contracts.
- Live checkpoint-flag census across `.claude/workspaces/*/blueprints/*.md`.
- Both consultant positions and both rebuttal addendums (`planning/claude.md`, `planning/codex.md`).

## Findings

- `classifySpawnAuthorization` (spawn-gate.ts) is a pure tier classifier: `resolved + checkpoint` → hard-gate `checkpoint`; `resolved` without checkpoint → `blueprint-continuation` (free); `unresolved` → hard-gate `phase-unresolved`; then duplicate-handoff, authorized-delta, session-grant, utility-allowlist; everything else → hard-gate `default`. Precedence is already correct for the locked policy.
- A contextless Tamdoma-skill spawn during an active blueprint resolves as `kind: 'outside-blueprint'`; with no execution it resolves as `kind: 'direct'`. Both currently fall to the `default` hard-gate, so the resolution split carries most of the locked admit/gate distinction — but not liveness: `resolvePhaseTargetFromState` never consults `workflow_state`, so `outside-blueprint` can also be produced while state is `completed`, `failed`, or `awaiting_operator_resume`.
- The state machine defines `blocked` as "Work blocked, needs resolution", reachable only from mid-execution states and transitioning back into execution; the operator-parked posture is the separate `awaiting_operator_resume` state ("parked at operator-initiated compact boundary; awaiting documented dispatch cue").
- `WorkspaceStateSnapshot` now carries the schema's typed `workflow_state` as `workflowState`; the target-context carrier exposes that posture from the same canonical state read used for phase resolution.
- `createDraftHandoff` now writes resolved `phase` and `scope`, while `resolveDraftIdentity` derives omitted identity from the active phase and validates explicit identity against the explicitly named effective phase. That distinction preserves the four blueprints' legal `mockups-refine` → explicit `lens-client-review` Lens dispatch instead of treating every non-active explicit phase as a contradiction.
- Blueprint `subroutines` entries are `<partition>/<name>` method identifiers executed inside the phase's assigned skill (e.g. `skill: dev-build-astro` with `targeted/apply-change`), not skill names; legitimate subroutine handoffs carry the parent phase's skill, so `phase-skill-mismatch` fires only on genuine authoring errors.
- Checkpoint flags also drive the phase-actor model: `skill: manual` + `checkpoint: true` infers actor `user` (phase-actor.ts). Demoting such a phase changes who performs it, not just whether PROCEED is demanded — the audit must distinguish gate-only checkpoints from actor-bearing checkpoints.
- Neither the authorized-handoff ledger count (hook-state lifetime, no blueprint identity; honesty owned by `spawn-admission-atomicity`) nor the session grant (explicit operator override) is an execution-liveness signal.
- The existing spawn-gate test suite (`.claude/hooks/tests/test-spawn-gate-rule.ts`) already covers checkpoint dominance, unresolved dominance, direct-mode defaults, resolution semantics, provenance recording, and duplicate rejection; new coverage extends these fixtures rather than adding a second harness.

## Judge Synthesis

Both consultants converged through the rebuttal round on one architecture; the synthesis adopts it with each fork resolved on live evidence, not authorship:

- **Checkpoint declaration (agreed):** reuse the existing `checkpoint` frontmatter flag as the major-boundary declaration; no parallel field. Cadence acceptance targets the 11 production manifests; all 13 files stay in the source-consistency audit.
- **Liveness predicate (Codex, adopted by Claude in rebuttal):** `outside-blueprint` resolution alone is not proof of a live execution. The new tier requires the canonical snapshot to show `mode: blueprint`, a selected blueprint, and `workflow_state` in the active set. Claude's original "start without it" position is rejected: the boundary is decided in planning, not discovered by acceptance tests.
- **`blocked` inclusion (Codex, contested by Claude, resolved for Codex on state-machine evidence):** `blocked` is a mid-execution impediment state that transitions back into execution; unblocking work plausibly needs skill spawns. The operator-parked concern Claude raised is fully carried by excluding `awaiting_operator_resume`. Active set: `ready | phase_active | phase_review | blocked`. Rejected set: `not_started | initializing | failed | completed | awaiting_operator_resume`.
- **Resolver posture (agreed after Claude's withdrawal):** runtime matching semantics stay untouched and fail-closed. The implementation added a target-context carrier around the existing resolution result so workflow posture comes from the same state read; `resolveNamedPhase`/`resolveScopedPhase`/`resolveSkillPhase` and every `unresolved` outcome remain unchanged. Claude's subroutine-tolerance proposal dissolved on grounding — `subroutines` entries are method paths, not skill names — and Codex independently rejected it on the same evidence.
- **Producer-side identity repair (Codex, adopted by Claude in rebuttal, with Claude's degrade rule merged in):** blueprint-mode drafting derives omitted `phase` from the canonical effective snapshot and carries the phase's declared `scope` into the draft; explicit caller values are validated and contradictions fail drafting with blueprint/phase/skill/scope named in the error; values are never silently rewritten. Claude's merged refinement: when the snapshot is unreadable or absent and identity was omitted, drafting degrades to today's behavior (emit without derived identity) and lets the runtime resolver's fail-closed branches judge the spawn — derivation failure must not gate earlier or harder than the status quo.
- **Tier shape (agreed):** one new non-hard tier named `active-blueprint-context`, classified from the resolution result plus a pre-derived liveness input so the classifier stays pure; admission rides the existing `admitContinuation` path, which records the tier as ledger `source` and emits the `spawn-authorized` notice — the locked "logged notice" for free. Threading: add the tier to `SpawnAuthorizationTier` and `SpawnAuthorizationSource`. Precedence unchanged: checkpoint and unresolved outcomes stay above the new tier; duplicate handoff IDs still block first; `direct`-kind targets keep hard-gating `default`.
- **Verification (Codex's stricter framing adopted):** beyond tier-unit tests, an exact expected-checkpoint-set assertion per production blueprint, parsed from frontmatter. The maintenance cost on blueprint change is intentional: adding a checkpoint should force an explicit major-boundary review.

## Decision

Implement three workstreams, in this dependency order relative to `spawn-admission-atomicity` (which must land first):

1. **Workstream A — checkpoint audit and demotion.** Parse frontmatter across all 13 blueprint files; build per-manifest keep/demote sets from the locked rule (top-level boundaries + operator-action manual checkpoints kept; subphase confirmation gates demoted). Demotion edits only the `checkpoint:` flag, never `skill:`; every changed `skill: manual` phase is re-checked through `resolvePhaseActor` so no actor silently flips `user` → `system`. Prose and diagram `[checkpoint]` markers are synchronized with frontmatter in the same edit.
2. **Workstream B — spawn admission and handoff identity.** (a) Extend `WorkspaceStateSnapshot` to carry `workflow_state`. (b) Add the `active-blueprint-context` tier: contextless Tamdoma handoff + `outside-blueprint` resolution + posture in `ready | phase_active | phase_review | blocked`; admitted via `admitContinuation` with ledger record and structured notice; all other postures, Direct mode, malformed state, blueprint mismatch, and every `unresolved` target keep their current hard-gate behavior. (c) Repair drafting: derive omitted `phase`/`scope` from the effective snapshot, write `draft_handoff.scope`, fail on explicit contradictions, degrade to today's behavior when the snapshot is unavailable and identity was omitted.
3. **Workstream C — verification.** Extend the existing spawn-gate and resolver test fixtures; add the parsed-frontmatter exact-checkpoint-set walk over the 11 production manifests; `bun run hooks:typecheck` and `bun run hooks:verify` clean.

## Detailed Checklist

- [ ] Workstream A — checkpoint placement audit
  - [ ] Enumerate every `checkpoint: true` phase across the 13 blueprint files (parsed frontmatter, not grep) with phase name, position, and actor-bearing status (`skill: manual`).
  - [ ] Classify each against the locked rule: keep top-level phase-boundary checkpoints and all operator-action manual checkpoints; demote pure confirmation gates on subphase skill phases. Produce keep/demote lists per production manifest; record source-consistency results for `_template.md` and `fixture-extension-proof.md`.
  - [ ] Apply demotions to blueprint frontmatter, editing only the `checkpoint:` flag; update in-file phase-map prose and diagrams (e.g. `[checkpoint]` markers in advertising-landing-page.md) to match in the same edit.
  - [ ] Verify actor resolution through `resolvePhaseActor` for every changed phase: no `skill: manual` phase silently changes actor from `user` to `system`.
  - [ ] Preserve checkpoint-dependent contracts named in blueprint prose (e.g. `checkpoint-ambiguous` re-run discriminators, Lens review checkpoint contract).
- [ ] Workstream B — spawn admission and handoff identity
  - [ ] Extend `WorkspaceStateSnapshot` (phase-actor.ts) to carry `workflow_state` from the canonical state file.
  - [ ] Add `active-blueprint-context` to `SpawnAuthorizationTier` and `SpawnAuthorizationSource`; classifier branch fires only for contextless Tamdoma handoff + `outside-blueprint` resolution + posture in `ready | phase_active | phase_review | blocked`.
  - [ ] Reject the tier for `not_started | initializing | failed | completed | awaiting_operator_resume`, Direct mode, malformed/unreadable state, blueprint mismatch, and every `unresolved` target — all keep current hard-gate behavior.
  - [ ] Route admission through `admitContinuation` so the ledger `source` and `spawn-authorized` notice carry the new tier; no parallel admission path.
  - [ ] Keep classifier precedence unchanged: checkpoint > unresolved > duplicate-handoff > continuation tiers; `direct`-kind targets still hard-gate `default`.
  - [ ] Drafting repair in handoff-resolver.ts: derive omitted `phase` from the effective snapshot; carry the derived phase's declared `scope` into `draft_handoff.scope`; validate explicit caller values; fail drafting with blueprint/phase/skill/scope named when they contradict the canonical phase; never silently rewrite explicit values.
  - [ ] Degrade rule: when the snapshot is unreadable/absent and identity was omitted, emit the draft as today and let runtime resolution judge it.
  - [ ] Grep for `SpawnAuthorizationSource` consumers before landing; confirm no downstream source-filtering breaks when demoted-checkpoint spawns shift to continuation-tier sources.
- [ ] Workstream C — verification
  - [ ] Extend spawn-gate fixtures: new-tier admission during each active posture; rejection for each inactive posture; notice/provenance content; checkpoint and unresolved precedence over the new tier; duplicate-ID rejection; `direct`-kind default hard-gate.
  - [ ] Extend resolver/drafting tests: omitted phase derivation, duplicate-skill scope carriage, explicit-conflict rejection, degrade-on-unreadable-snapshot, effective extension phases.
  - [ ] Add the parsed-frontmatter cadence walk: for each of the 11 production manifests, assert the exact expected checkpoint-name set.
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` clean.
- [ ] Preservation constraints
  - [ ] Typed PROCEED, intent gates, anti-replay, and `SPAWN_UTILITY_ALLOWLIST` untouched in behavior.
  - [ ] Runtime resolver matching semantics untouched; all nine `unresolved` reasons still hard-gate.
  - [ ] `spawn-admission-atomicity` fixes land first; this issue's changes ride the repaired ledger.

## Acceptance Criteria

- A full blueprint execution demands typed `PROCEED` only at top-level phase boundaries and at retained operator-action manual checkpoints; the parsed-frontmatter walk proves the exact checkpoint set per production manifest.
- Subphase skill spawns within an authorized execution are admitted without confirmation; contextless Tamdoma-skill spawns during a live execution (posture in the active set) admit via `active-blueprint-context` with a ledger record and logged notice.
- Contextless spawns with state in `not_started | initializing | failed | completed | awaiting_operator_resume`, in Direct mode, or with no state still hard-gate `default`.
- `phase-unresolved` spawns still hard-gate; blueprint-mode drafting now emits canonical `phase` and `scope` so legitimate sub-work resolves instead of gating; explicit identity contradictions fail at drafting with a named error.
- Checkpoint placement is explicit in blueprint frontmatter and covered by the hook test suite.

## Constraints And Exclusions

- The spawn-admission atomicity fixes (unconfirmable gate, stranded ledger) are owned by `spawn-admission-atomicity` and excluded here; this issue depends on those landing first so cadence changes ride an honest ledger.
- The confirmation mechanism itself (typed PROCEED, intent gates, anti-replay) is out of scope.

## Done Means

A blueprint execution from first phase to last asks the operator to type `PROCEED` only at its declared major boundaries, and the hook test suite proves it.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - live tier classifier and admission pipeline this issue re-shapes.
- `.claude/hooks/validation/validate-phase-sequence.ts` - live phase-target resolver whose matching semantics stay unchanged while its target-context carrier returns workflow posture from the same state read.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - blueprint-mode drafting surface that now distinguishes active-phase derivation from explicit effective-phase validation and carries resolved scope.
- `.claude/hooks/infrastructure/phase-actor.ts` - checkpoint parse, actor inference, and the `WorkspaceStateSnapshot` carrier now extended with typed `workflowState`.
- `.claude/schemas/state-workspace.schema.yaml` and `.claude/workflow/state-machine.json` - `workflow_state` vocabulary and transition semantics grounding the active-posture set.
- `.claude/schemas/blueprint.schema.yaml` and `.claude/workflow/orchestrator/handoff-schema.md` - checkpoint and subroutine field contracts.
- `.claude/workspaces/*/blueprints/*.md` - live checkpoint-flag census (13 files; 11 production manifests).
- `.claude/hooks/tests/test-spawn-gate-rule.ts` - existing fixture harness the verification workstream extends.
- `.claude/docs/reference-index.md` - lookup surface for blueprint and hook rows (partial read).

## Doc/Code Tensions

- Seed anchor `classifySpawnAuthorization` re-resolved against spawn-gate.ts: confirmed — tiers and hard-gate reasons match the seed's description exactly.
- Seed anchor `resolveCanonicalPhaseTarget` re-resolved against validate-phase-sequence.ts: confirmed — `unresolved` outcomes hard-gate via the spawn gate as the seed asserts.
- Seed's "not yet grounded" checkpoint-placement caveat is now resolved: the live census (see Observed Symptom) substantiates the excess-checkpoint attribution.
- Checkpoint flags carry actor semantics (`phase-actor.ts` infers `user` for `skill: manual` + `checkpoint: true`), so checkpoint demotion is not purely a cadence edit; Workstream A carries the actor-preservation rule.
- Resolved: `handoff-schema.md` requires `scope` on duplicate-skill blueprint handoffs, and `handoff-resolver.ts` now copies validated or derived scope to `draft_handoff.scope`.
- The scope phrase "13 live blueprints" conflates 13 markdown files with 11 production blueprint manifests: `_template.md` is an authoring template and `fixture-extension-proof.md` says it is test-only and never selected. Audit all 13 files for source consistency; measure runtime cadence against the 11 production manifests.
- Blueprint `subroutines` entries are `partition/name` method identifiers, not skill names (schema, handoff contract, and live technical-seo-fix.md agree) — any resolver fix keyed on subroutine-declared skills is unfounded; legitimate subroutine spawns carry the parent phase's skill.
- Resolved: `workflow_state` now enters both the typed `WorkspaceStateSnapshot.workflowState` boundary and the single-read canonical target context used by spawn admission; runtime phase matching remains unchanged.
- Resolved: all four live website/landing-page blueprints declare the `mockups-refine` checkpoint may issue an explicit earlier-phase `lens-client-review` / `dev-lens-connector` dispatch. Drafting therefore validates explicit phase, skill, and scope against that named effective phase, while omitted identity alone derives from the active phase.
- Reference-index spot-check: rows for `handoff-resolver.ts`, `validate-phase-sequence.ts`, `phase-actor.ts`, and the four Lens-loop blueprints still describe the live surfaces accurately; no indexed-file row drift was observed.

## Addendum Log

- 2026-07-22: Imported from seed `issues/open/reduce-proceed-cadence.md`; live checkpoint census and anchor re-resolution performed at import time.
- 2026-07-22: Planning grill round 1 — operator locked big-boundary rule, unresolved fail-closed posture, default-tier in-execution admit, and manual-checkpoint retention.
- 2026-07-22: Codex planning grounding recorded the resolver scope-carriage defect and clarified production-blueprint versus template/fixture census terminology.
- 2026-07-22: Claude rebuttal-pass grounding recorded the subroutines path-form and workflow_state non-use findings.
- 2026-07-22: Planning synthesis — merged both consultant positions and rebuttals into the three-workstream decision; `blocked`-posture and drafting-degrade forks resolved on state-machine and resolver evidence.
- 2026-07-23: Implementation repair grounding refresh recorded the single-read target-context carrier, scope carriage, and legal explicit earlier-phase Lens dispatch semantics; relevant reference-index rows were reconfirmed.
