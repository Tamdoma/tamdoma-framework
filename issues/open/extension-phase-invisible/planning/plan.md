# Planning Brief

Seed: `issues/open/extension-phase-invisible.md`
Issue root: `issues/open/extension-phase-invisible/`

## User Intent Snapshot

- Requested change: Make extension-contributed phases first-class members of the effective phase sequence everywhere the hook layer reasons about phases, so a selected extension's phases dispatch in blueprint mode like file-declared phases.
- Outcome sought: Dispatching `blueprint: national-brand-website`, `phase: journey-strategy-distill` passes handoff continuity, phase-sequence ordering and scope mapping, checkpoint gates, and phase-actor resolution — the hooks see the same effective sequence the orchestrator derives.
- Why this matters now: The first spawned extension phase (`journey-strategy-distill`, tamdoma consumer repo, 2026-07-16) is hard-blocked in the canonical blueprint-mode lane; the only workaround demotes scope into `inputs.scope`, which strips phase/scope context and bypasses phase-sequence ordering protection for exactly the phases that are supposed to be sequenced.
- Constraints and exclusions: The composed sequence stays derived, never persisted (`.claude/workflow/orchestrator/extension-composition.md`). V1 insert-or-skip semantics, extension selection flow, and handoff JSON shape are unchanged. No orchestrator behavior change beyond what hook parity requires.
- Decision trigger: Planning synthesis approved by the operator after both consultants' independent positions plus one rebuttal round.

## Observed Symptom

Dispatching the extension phase `journey-strategy-distill` in blueprint mode is hard-blocked by `handoff-invalid` with `phase-not-in-blueprint` (emitted at `.claude/hooks/validation/validate-handoff-schema.ts:168`). Dispatching it in direct mode with a top-level `scope` field is hard-blocked by `phase-sequence` with `Unknown scope "distill" for skill test-audit-journey-strategy` (emitted at `.claude/hooks/validation/validate-phase-sequence.ts:377`). The only working lane was direct mode with scope demoted into `inputs.scope`, which strips the hook layer's phase/scope context. Evidence: blocked dispatch attempts and working direct-mode handoff `2026-07-16T09-40-00Z__journey-strategy-distill.json` in the tamdoma consumer repo (website workspace, `selected_extension_ids: [journey-strategy-buildout]`).

## Expected Behavior

Extension-contributed phases participate in the effective phase sequence everywhere the hook layer reasons about phases: `phase-not-in-blueprint` continuity, `phase-sequence` ordering and scope mapping, checkpoint gates, and phase-actor resolution. The hook definition of "blueprint phases" matches the orchestrator/docs definition: file phases plus selected extensions' contributed phases at their declared insertion points.

## Scope

- One effective-sequence resolver in `.claude/hooks/infrastructure/` that derives blueprint frontmatter `phases[]` merged with the active workspace's selected extensions' `phases[]` at their `extension_points[]` insertion points, per `.claude/workflow/orchestrator/extension-composition.md` §Effective Sequence Derivation.
- Adoption of that resolver by `parseBlueprintPhases` production callers so continuity, sequencing, scope mapping, checkpoints, phase advancement, and phase-actor resolution all see the same sequence. Caller breadth: all production callers adopt in this issue (operator-locked; the static repo-wide scans without workspace context — `validate-producer-consumer-bindings.ts`, test-suite verifiers — are handled per the decision framing below).
- Parsing of top-level `extension_points:` from blueprint frontmatter (currently ignored by `phase-actor.ts`).
- Regression coverage in the hook test suite, including the `fixture-extension-proof` surfaces.
- Documentation updates reflecting the hook-side effective sequence, including retiring the stale "No hook ... or `.ts` change" Non-Goals seam in `extension-composition.md` (operator-locked).

## Non-Goals

- No persisted composed sequence in workspace state, handoff JSON, or any artifact.
- No change to the extension selection flow (`admin-select-blueprint`, `admin-select-extensions`, shared selection subroutine).
- No extension nesting, no new activation modes, no new handoff schema field.
- No change to contribution merge semantics (target-phase `inputs`/`subroutines` merge) beyond what effective-sequence adoption requires.
- No consumer-repo (tamdoma) changes inside this issue; the fix lands in framework hooks.

## Deliverables

- Effective-sequence resolver module (placement decided in planning) plus `extension_points` frontmatter parsing.
- Updated hook consumers: `validate-handoff-schema.ts`, `validate-phase-sequence.ts`, `enforcement/rules/phase-sequence.ts`, `enforcement/rules/checkpoint-gate.ts`, `posttool-core.ts`, `hook-state-checkpoint.ts`, `handoff-resolver.ts`, `validate-parallel-execution.ts`, `phase-actor.ts` internal callers (`getActivePhaseSkill`, `getCurrentPhaseActor`), and a decided treatment for `validate-producer-consumer-bindings.ts`.
- Hook regression tests covering extension-phase dispatch, ordering, scope mapping, checkpoint gating, and no-extension baseline invariance.
- Doc updates: `extension-composition.md` Non-Goals revision, `docs/extensions.md` v1 seam language, `reference-index.md` rows touched by the change.

## Inputs Reviewed

- Seed report `issues/open/extension-phase-invisible.md` (imported; also recorded as lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (partial: Skills/Hooks/Schemas rows relevant to extensions and phase resolution).
- `.claude/workflow/orchestrator/extension-composition.md` (full).
- `.claude/hooks/infrastructure/phase-actor.ts` (full).
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity`).
- Live grep of `parseBlueprintPhases` callers and `selected_extension_ids` consumers across `.claude/`.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` (full).

## Findings

- `parseBlueprintPhases()` (`.claude/hooks/infrastructure/phase-actor.ts:102`) reads only the blueprint file's frontmatter `phases:`; it never consults workspace `selected_extension_ids` or extension manifests, and it ignores top-level `extension_points:`. The seed's core claim is confirmed.
- Production callers confirmed by grep: `validate-handoff-schema.ts:156,919`, `validate-phase-sequence.ts:405`, `enforcement/rules/phase-sequence.ts:79`, `enforcement/rules/checkpoint-gate.ts:64`, `posttool-core.ts:72`, `hook-state-checkpoint.ts:160,257`, `handoff-resolver.ts:511,708`, `validate-parallel-execution.ts:311`, `validate-producer-consumer-bindings.ts:118` — the seed's consumer list undercounts by three (`handoff-resolver`, `validate-parallel-execution`, `validate-producer-consumer-bindings`).
- Both blocking codes exist verbatim in source: `phase-not-in-blueprint` (`validate-handoff-schema.ts:168`), `Unknown scope` (`validate-phase-sequence.ts:377`).
- `selected_extension_ids` lives in the workspace runtime `state.md` at `specPath('orchestrator', 'state.md')` (`.claude/schemas/state-workspace.schema.yaml:31`; `.claude/workflow/orchestrator/startup.md:27`) — the same file `phase-actor.ts` already reads for mode/blueprint/phase, so the resolver's inputs are available at existing read points.
- `.claude/hooks/infrastructure/extension-registry.ts` already enumerates and schema-validates `extension.yaml` manifests — an existing primitive a resolver should reuse rather than re-parse manifests ad hoc.
- The derivation algorithm is fully specified in `extension-composition.md` §Effective Sequence Derivation (splice after `after_phase`, allowlist order across extensions, manifest order within an extension, empty selection ⇒ baseline unchanged); the hook resolver must implement that spec, not invent one.
- `journey-strategy-buildout` contributes two phases: `journey-strategy-audit-call` (`skill: manual`, never spawned — why the gap stayed invisible) and `journey-strategy-distill` (`skill: test-audit-journey-strategy`, `scope: distill`, `inputs.strategy_output_path`) — the first spawned extension phase anywhere.
- `getActivePhaseSkill()`/`getCurrentPhaseActor()` index `state.md`'s `current_phase_index` into the file-only phases array and fail closed on phase-name mismatch (`phase-actor.ts:263-331,349-401`); index-base semantics are a first-order design fork once the sequence can grow.
- Hooks run in consumer repos against the framework's `.claude/` tree; the tamdoma evidence is a consumer-repo manifestation of this framework defect.

## Decision Framing

- Fork: resolver placement — extend `phase-actor.ts` (e.g. `parseEffectivePhases(blueprintName)`) versus a new sibling infrastructure module composing `parseBlueprintPhases` + `extension-registry`. Known constraint: reuse `extension-registry.ts` and existing frontmatter utilities; honor derive-only (no persistence); respect hot-path caching patterns (`phaseSkillCache` precedent).
- Fork: `current_phase_index` semantics — operator-locked direction: the index refers to the effective sequence (the composed walk the orchestrator actually drives); consultants must verify what the orchestrator writes today for inserted phases and define mismatch/fail-closed behavior for workspaces mid-walk when selections change after the attach point has passed.
- Fork: static scans without workspace context — `validate-producer-consumer-bindings.ts` (and repo-verify tests) run without an active workspace; decide between file-only phases (status quo) or a "all selectable extensions" superset view for static binding checks.
- Fork: fail-open versus fail-closed when an extension manifest referenced by `selected_extension_ids` is missing or invalid at hook time.
- Settled (operator-locked): all production `parseBlueprintPhases` callers adopt the effective sequence in this issue; acceptance is proven by framework fixture tests plus `bun run hooks:verify` and typecheck; docs are updated in this issue.

## Detailed Checklist

- [ ] Workstream: effective-sequence resolver
  - [ ] Parse top-level `extension_points:` (`after_phase`, `extension_ids`) from blueprint frontmatter.
  - [ ] Read `selected_extension_ids` from the workspace runtime `state.md` the hooks already consume.
  - [ ] Resolve selected ids through `extension-registry.ts`; define missing/invalid-manifest behavior per the decided fork.
  - [ ] Splice extension `phases[]` per `extension-composition.md` §Effective Sequence Derivation (allowlist order across, manifest order within, empty selection ⇒ baseline).
  - [ ] Return `ParsedPhase[]` so `computePhaseSlots`/`getSlotForPhaseIndex` and all consumers work unchanged.
  - [ ] Keep derivation pure/derive-only; no writes to state, handoffs, or artifacts.
- [ ] Workstream: consumer adoption (all production callers)
  - [ ] `validate-handoff-schema.ts` (`validateBlueprintContinuity`, `phaseOrder` at :919)
  - [ ] `validate-phase-sequence.ts` (scope→phase mapping at :405)
  - [ ] `enforcement/rules/phase-sequence.ts` (:79)
  - [ ] `enforcement/rules/checkpoint-gate.ts` (:64)
  - [ ] `posttool-core.ts` (:72)
  - [ ] `hook-state-checkpoint.ts` (:160, :257 — phase advancement)
  - [ ] `handoff-resolver.ts` (:511, :708)
  - [ ] `validate-parallel-execution.ts` (:311)
  - [ ] `phase-actor.ts` internal callers (`getActivePhaseSkill`, `getCurrentPhaseActor`) including `current_phase_index` semantics per the locked fork.
  - [ ] `validate-producer-consumer-bindings.ts` per the decided static-scan fork.
- [ ] Workstream: regression coverage
  - [ ] New/extended hook tests: extension phase dispatchable in blueprint mode (continuity passes), scope mapping resolves, checkpoint gate fires for `checkpoint: true` inserted phases, phase advancement traverses inserted phases.
  - [ ] Baseline invariance: empty/absent `selected_extension_ids` yields byte-identical behavior to today across all consumers.
  - [ ] `fixture-extension-proof` extension/blueprint fixtures exercised end to end.
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Workstream: documentation
  - [ ] Revise `extension-composition.md` Non-Goals (hook seam is closing) without weakening the derive-only rule.
  - [ ] Update `docs/extensions.md` v1 seam language if it repeats the hook-blindness seam.
  - [ ] Update `reference-index.md` rows for touched hook files.

## Acceptance Criteria

- Dispatching a selected extension's spawned phase in blueprint mode passes `validate-handoff-schema` continuity, `phase-sequence` ordering and scope mapping, and checkpoint/posttool/state-checkpoint handling, proven by framework hook tests (fixture-extension-proof or equivalent fixtures).
- A blueprint walk with no selected extensions behaves exactly as before across every adopted consumer (regression tests assert the baseline).
- The composed sequence is never persisted; resolver output is derived per call.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- Docs no longer claim hooks see only file phases; `extension-composition.md` Non-Goals reflects the new reality.

## Done Means

A consumer repo that selects a phase-contributing extension can dispatch that extension's spawned phases through the canonical blueprint-mode lane, with the hook layer enforcing the same effective sequence the orchestrator derives, and no behavior change for extension-free walks.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; extension/hook rows located the owning modules (partial read: Skills/Hooks/Schemas rows relevant to this issue; bulk of skill rows omitted as irrelevant).
- `.claude/workflow/orchestrator/extension-composition.md` - authoritative effective-sequence derivation, derive-only constraint, and the v1 "no hook change" Non-Goals seam this issue closes.
- `.claude/hooks/infrastructure/phase-actor.ts` - `parseBlueprintPhases` contract, `ParsedPhase` shape, `current_phase_index` consumption, caching precedent.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validateBlueprintContinuity` and the `phase-not-in-blueprint` block.
- `.claude/hooks/validation/validate-phase-sequence.ts` - `Unknown scope` block (grep-confirmed at :377).
- `.claude/extensions/journey-strategy-buildout/extension.yaml` - the live manifest whose phases are un-dispatchable.
- `.claude/schemas/state-workspace.schema.yaml` - `selected_extension_ids` field home (grep-confirmed at :31).
- `.claude/workflow/orchestrator/startup.md` - workspace-state recovery of selection fields (grep-confirmed at :27).

## Doc/Code Tensions

- `extension-composition.md` §Non-Goals declares "No hook, verify script, schema, or `.ts` change" while §Effective Sequence Derivation defines the sequence hooks are now required to enforce — the hook blindness is a documented v1 seam, and this issue's fix makes that Non-Goals line stale; it must be revised in the same change.
- The seed's consumer list (`validate-handoff-schema`, `validate-phase-sequence`, `enforcement/rules/phase-sequence`, `checkpoint-gate`, `posttool-core`, `hook-state-checkpoint`) undercounts live production callers: `handoff-resolver.ts:511,708`, `validate-parallel-execution.ts:311`, and `validate-producer-consumer-bindings.ts:118` also call `parseBlueprintPhases`.
- The seed frames the repair around "`parseBlueprintPhases` callers"; live code shows `phase-actor.ts` itself is also a consumer of the file-only view through `getActivePhaseSkill`/`getCurrentPhaseActor`, so phase-actor resolution is both the resolver home candidate and an adoption target.

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/extension-phase-invisible.md`; scaffold created at `P-draft`.
- 2026-07-16: Planning grill round 1 — operator locked caller breadth (all production callers), `current_phase_index` semantics (effective-sequence index), acceptance lane (framework fixtures + hooks:verify), and in-issue doc updates.
