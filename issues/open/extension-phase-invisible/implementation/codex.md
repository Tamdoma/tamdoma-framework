# Position

Implement the planning decision as one typed phase-resolution pipeline, then migrate consumers in dependency order. The smallest safe patch is not a pair of validator exceptions: the same ordered array drives spawn authorization, checkpoint placement, posttool progression, handoff defaults, actor ownership, and static routing checks, so those surfaces must share one composition result. `.claude/hooks/infrastructure/phase-actor.ts` is the correct owner because it already owns `ParsedPhase`, file-only blueprint parsing, slot computation, actor lookup, workspace-state reads, and the only phase-dependent cache. (`.claude/hooks/infrastructure/phase-actor.ts`)

The implementation should introduce three deliberately separate layers inside that file:

1. A boundary parser that reads one blueprint frontmatter document into typed baseline phases plus typed `extension_points`, and one workspace-state frontmatter snapshot into `mode`, `blueprint`, `phase`, `current_phase_index`, and ordered `selected_extension_ids`. YAML parsing belongs at these boundaries; the composer must not re-read files or reinterpret raw YAML. The current baseline phase normalization should be factored into one small function and reused for `ExtensionPhase` values so extension phases receive exactly the same lowercasing, actor filtering, optional-array handling, `inputs`, `browser_packs`, and `invokes_blueprint` treatment as file phases. (`.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/infrastructure/frontmatter-utils.ts`; `.claude/hooks/infrastructure/extension-registry.ts`)
2. One pure composer that receives baseline phases, attach points, an ordered selected-id list, and the validated extension registry result. It validates every selected id against the blueprint allowlists and the registry before splicing, then inserts in attach-point allowlist order and manifest phase order. Empty selection returns the already-parsed baseline array without a second code path. This is the executable form of the documented seven-step derivation and must remain derive-only. (`.claude/workflow/orchestrator/extension-composition.md#Effective Sequence Derivation`)
3. Two adapters over that composer: the runtime `parseEffectivePhases` adapter takes the same parsed state snapshot used for phase/index decisions, while the all-selectable adapter derives its ordered id list from the blueprint attach-point allowlists and never reads workspace state. The adapters may differ only in selected-id derivation. (`.claude/workflow/orchestrator/extension-composition.md#Effective Sequence Derivation`; `.claude/schemas/state-workspace.schema.yaml#selected_extension_ids`)

Use an explicit discriminated result instead of exceptions or nullable overloading. A concrete shape should distinguish `resolved` (phases plus the ordered selection fingerprint), `unavailable` (the existing legitimate no-context cases such as absent state, non-blueprint mode, or unreadable blueprint), and `invalid-selection` (stable failure code, blueprint, selected id, and matching registry findings). A non-empty selection is invalid when an id is not offered by the active blueprint, has no registry definition, or is omitted from `extensions` because its definition produced findings. `readExtensionRegistry()` already exposes valid definitions and structured findings separately, so no second manifest loader is needed. (`.claude/hooks/infrastructure/extension-registry.ts#readExtensionRegistry`; `.claude/hooks/infrastructure/phase-actor.ts#getCurrentPhaseActor`)

Do not add a general effective-sequence cache. Resolve once inside each decision and pass the resolved array downward. The existing two-second `phaseSkillCache` is different: once actor lookup depends on extension selection, its key must include the ordered selected-id fingerprint from the same state snapshot as blueprint and index. (`.claude/hooks/infrastructure/phase-actor.ts#phaseSkillCache`)

# Recommended Direction

## 1. Land the resolver and its pure tests first

Keep `parseBlueprintPhases()` exported and file-only. Extract only the phase-item normalization needed to share semantics with extension phases; do not change its observable null/baseline behavior. Add typed `ParsedExtensionPoint`, workspace snapshot, failure, and resolution unions beside the existing phase types. Parse `extension_points` from the same frontmatter object as `phases`, because the current reader discards it. (`.claude/hooks/infrastructure/phase-actor.ts#parseBlueprintPhases`; `.claude/schemas/blueprint.schema.yaml#extension_points`)

The composer should validate before it splices. Validation order should be deterministic: walk selected ids in state order for failure reporting, confirm each is offered somewhere in this blueprint, then resolve it through the registry; composition order still comes from each attach point's authored allowlist, not from selection order. This keeps diagnostics stable without changing the documented insertion order. (`.claude/workflow/orchestrator/extension-composition.md#Multi-Extension Ordering`; `.claude/hooks/infrastructure/extension-registry.ts#ExtensionRegistryResult`)

Enhance the existing `fixture-extension-proof` definition instead of creating another fixture family. Its inserted phases currently prove subroutines but do not carry an inserted `scope`, inserted `inputs`, or a checkpoint; add those proof fields only as needed for the runtime tests. (`.claude/extensions/fixture-extension-proof/extension.yaml`; `.claude/workspaces/global/blueprints/fixture-extension-proof.md`)

## 2. Migrate blocking pretool validators

- `validate-handoff-schema.ts`: resolve once for blueprint continuity and active invariant phase order. Map `invalid-selection` to an error entry containing the stable code and structured context; preserve the existing return behavior only for `unavailable`. This directly repairs `phase-not-in-blueprint`. (`.claude/hooks/validation/validate-handoff-schema.ts#validateBlueprintContinuity`; `.claude/hooks/validation/validate-handoff-schema.ts#validateOperatorInvariantPropagation`)
- `validate-phase-sequence.ts`: replace both its raw `blueprint.phases` array and later `parseBlueprintPhases` call with one effective array. Use that same array for name/skill/scope lookup, current-index agreement, slot math, skipped-phase reporting, and revision/reset logic. An invalid selection returns a blocking `PhaseValidationResult`; it must not reuse the current success-shaped “Could not load blueprint phases” exits. (`.claude/hooks/validation/validate-phase-sequence.ts#validatePhaseSequence`)
- `enforcement/rules/phase-sequence.ts`: use the effective result in the `Skill` lane and push a normal `phase-sequence` block for invalid selection. The `Task` lane already delegates to `validatePhaseSequence`, so do not duplicate composition there. (`.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts#rule.run`)
- `enforcement/rules/checkpoint-gate.ts`: resolve before entering the existing warning catch, or handle the invalid variant before that catch. Only unrelated operational failures may retain the current warning behavior; invalid composition must call `pushBlock`. (`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts#rule.run`)

## 3. Make actor ownership fail closed without breaking legitimate null semantics

`getCurrentPhaseActor()` and `getActivePhaseSkill()` currently collapse all errors into `null`, while their callers interpret null as permission to continue. Change these APIs to return a discriminated resolution whose unavailable branch preserves the existing fail-open cases and whose invalid-selection branch is explicit. Then update the production callers: `user-phase-gate.ts` must block spawns on invalid selection, and both actor checks in `validate-orchestrator-work.ts` must block the relevant write instead of treating composition failure as a non-user phase. Do not use a thrown exception because the current broad catches would turn it back into null. (`.claude/hooks/infrastructure/phase-actor.ts#getActivePhaseSkill`; `.claude/hooks/infrastructure/phase-actor.ts#getCurrentPhaseActor`; `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts#rule.run`; `.claude/hooks/validation/validate-orchestrator-work.ts#isOrchestratorAllowedPath`)

This is adoption closure, not an expansion of policy: those callers already depend on actor resolution, and an extension-aware actor API is incomplete if its failure variant is ignored.

## 4. Make checkpoint approval transactional around the derived sequence

Refactor phase advancement around an internal operation that accepts a parsed workspace snapshot and an already-resolved phase array. The public non-checkpoint `advancePhase()` can read/resolve once and delegate; checkpoint approval must reuse its one pre-mutation resolution rather than call a helper that re-reads state. (`.claude/hooks/infrastructure/hook-state-checkpoint.ts#advancePhase`)

For `resolveCheckpointGate({ action: 'approve' })`, perform this exact order:

1. Read the workspace state once and resolve the effective array.
2. Reject `invalid-selection` without changing `gate.status`, `resolvedAt`, hook state, `pending_checkpoint`, workspace phase, or Git signals.
3. Verify `gate.blueprint`, `gate.phaseIndex`, and `gate.phase` agree with the resolved array and active state.
4. Determine final-phase status and advance workspace state from that same array.
5. Mark/clear the checkpoint gate and synchronize `pending_checkpoint`.
6. Emit commit/merge Git signals in the existing non-fatal Git-only catch.

The current implementation sets resolution fields, deletes the gate, and clears `pending_checkpoint` before parsing phases and advancing, so merely swapping parsers would preserve a partial-unlock bug. (`.claude/hooks/infrastructure/hook-state-checkpoint.ts#resolveCheckpointGate`)

Return a typed checkpoint-resolution result and update `userprompt-controls.ts` to emit “checkpoint approved” context only for the resolved variant. Otherwise an invalid selection would be correctly retained in state but falsely reported to the operator as approved. (`.claude/hooks/userprompt/userprompt-controls.ts#main`; `.claude/hooks/infrastructure/hook-state-checkpoint.ts#resolveCheckpointGate`)

## 5. Migrate posttool, drafting, parallel, and static consumers

- `posttool-core.ts`: make `loadBlueprintPhases` carry the effective resolution. Invalid selection must emit a structured block and produce a blocked verification/progression disposition before checkpoint creation, advancement, or final merge detection. `posttool-task.ts` currently wraps progression in a warning catch, so the invalid variant must be handled as data before that catch can demote it. (`.claude/hooks/posttool/posttool-core.ts#loadBlueprintPhases`; `.claude/hooks/posttool/posttool-task.ts#main`)
- `handoff-resolver.ts`: use the effective array both for invariant `phaseOrder` and inserted-phase `inputs`. Resolve the short/qualified blueprint name once before composition. Invalid selection should produce an explicit unresolved resolver report/diagnostic rather than the current empty-array fallback. (`.claude/hooks/infrastructure/handoff-resolver.ts#draft`; `.claude/hooks/infrastructure/handoff-resolver.ts#loadBlueprintPhaseInputs`)
- `validate-parallel-execution.ts`: pass its memoized state reader's single snapshot into the runtime resolver and return a blocking parallel diagnostic for invalid selection. Do not let the outer catch convert it to `[]`. (`.claude/hooks/validation/validate-parallel-execution.ts#inferPhaseDefaultSubroutines`; `.claude/hooks/validation/validate-parallel-execution.ts#memoizedOrchestratorStateReader`)
- `validate-producer-consumer-bindings.ts`: call the all-selectable adapter for each `LIVE_BLUEPRINTS` entry. Carry composition failures separately from producer-binding violations so the live scan can assert both collections are empty without inventing producer fields for a blueprint-level error. (`.claude/hooks/validation/validate-producer-consumer-bindings.ts#liveRoutingInputsFor`; `.claude/hooks/validation/validate-producer-consumer-bindings.ts#scanLiveProducerConsumerBindings`)

## 6. Verify behavior, then align docs and index

Add resolver-focused cases to `test-phase-actor.ts`; state mutation and “gate retained on failure” cases to `test-phase-advancement.ts`; extension continuity to `test-handoff-schema-subroutine-contracts.ts`; direct scope and ordering cases to `test-parallel-with-phase-flow.ts` or a focused phase-sequence test; inserted inputs to `test-handoff-resolver.ts`; all-selectable routing to `test-producer-consumer-bindings.ts`; and explicit invalid-selection blocks at the rule/posttool seams. These are existing owner tests and the existing fixture family, so a new broad integration harness is unnecessary. (`package.json#hooks:selftest`; `.claude/hooks/tests/test-phase-actor.ts`; `.claude/hooks/tests/test-phase-advancement.ts`; `.claude/hooks/tests/test-producer-consumer-bindings.ts`)

Run the narrow changed tests during each migration wave, then `bun run hooks:typecheck` and `bun run hooks:verify`. Only after behavior is green, revise the extension composition Non-Goals line, extension seam description, startup Resume Gate, and reference-index rows so the docs describe the implemented contract rather than an intended one. (`package.json#hooks:typecheck`; `package.json#hooks:verify`; `.claude/workflow/orchestrator/extension-composition.md#Non-Goals`; `.claude/workflow/orchestrator/startup.md#Resume Gate`)

# Risks

- The highest correctness risk is resolving phases twice from different state reads. A legal pre-attach selection edit can change indices between reads; requiring a snapshot parameter and passing the resolved array down prevents that race without a new cache. (`.claude/skills/admin-select-extensions/SKILL.md`; `.claude/hooks/validation/validate-parallel-execution.ts#memoizedOrchestratorStateReader`)
- The highest safety risk is partial checkpoint approval. Effective resolution and gate/index validation must occur before any state mutation, and tests must assert byte-stable gate/workspace state on failure. (`.claude/hooks/infrastructure/hook-state-checkpoint.ts#resolveCheckpointGate`)
- A result union is only useful if every caller exhaustively handles it. TypeScript exhaustiveness helpers should be local and typed; no `default` branch may translate `invalid-selection` into null, an empty array, warning-only output, or baseline phases.
- The all-selectable scan must preserve authored allowlist order and dedupe ids by first occurrence. Sorting ids or using workspace selection would make static verification disagree with runtime composition. (`.claude/workflow/orchestrator/extension-composition.md#Multi-Extension Ordering`; `.claude/hooks/validation/validate-producer-consumer-bindings.ts#LIVE_BLUEPRINTS`)
- Enhancing `fixture-extension-proof` can affect existing extension verification expectations. Keep its names and existing contribution semantics stable; add only fields needed to exercise scope, checkpoint, and phase inputs. (`.claude/hooks/tests/test-extension-verify-gates.ts#mergeConflictFindings`; `.claude/extensions/fixture-extension-proof/extension.yaml`)

## Doc/Code Tensions

- `extension-composition.md` still says v1 makes no hook, verify-script, or TypeScript changes, while its effective-sequence algorithm is now the contract this issue must implement in hooks. The planning brief already requires revising that Non-Goals line. (`.claude/workflow/orchestrator/extension-composition.md#Non-Goals`)
- The startup Resume Gate validates `phase` only against file-declared `blueprint.phases`, which would still reject a selected inserted phase after the hook implementation. (`.claude/workflow/orchestrator/startup.md#Resume Gate`)
- The reference index has rows for the extension registry, checkpoint state, parallel validator, and producer-consumer validator, but no owning row for `phase-actor.ts` or the main handoff/phase-sequence/posttool consumers this issue changes. Add precise rows for the touched contract owners rather than a generic hooks-directory row. (`.claude/docs/reference-index.md#Hooks`)

# Simpler Alternative

The superficially simpler patch is to special-case extension phases in `validate-handoff-schema.ts` and `validate-phase-sequence.ts`. Reject it. That would clear the two reported errors while leaving checkpoint gates, actor ownership, posttool advancement, handoff input loading, parallel defaults, and static routing on a different phase array. The smallest coherent alternative is the recommended one shared composer plus consumer migration; complexity should be controlled by reusing existing parsers, registry output, rule diagnostics, and owner tests, not by accepting split runtime truth. (`.claude/hooks/validation/validate-handoff-schema.ts#validateBlueprintContinuity`; `.claude/hooks/validation/validate-phase-sequence.ts#validatePhaseSequence`; `.claude/hooks/infrastructure/hook-state-checkpoint.ts#advancePhase`)

# Checklist

- [ ] In `.claude/hooks/infrastructure/phase-actor.ts`, factor one phase normalizer, parse attach points, add typed workspace snapshot and effective-resolution unions, implement one pure composer, and expose runtime/all-selectable adapters while retaining file-only `parseBlueprintPhases`.
- [ ] Validate selected ids before composition; report stable invalid-selection codes with blueprint, id, and matching registry findings.
- [ ] Keep empty selection byte-equivalent to baseline parsing; add selection fingerprint only to the existing actor cache key; add no new cache.
- [ ] Update `getCurrentPhaseActor` and `getActivePhaseSkill` plus `user-phase-gate.ts` and `validate-orchestrator-work.ts` so invalid selection blocks and legitimate unavailable context preserves current behavior.
- [ ] Migrate `validate-handoff-schema.ts` and `validate-phase-sequence.ts`; remove the latter's split raw/parsed phase views.
- [ ] Migrate `phase-sequence.ts` and `checkpoint-gate.ts`; ensure invalid selection reaches `pushBlock`, never the warning catch.
- [ ] Refactor `advancePhase` around a pre-resolved snapshot/array and reorder checkpoint approval to resolve, validate, advance, clear, then emit Git signals.
- [ ] Update `userprompt-controls.ts` so approval success output is conditional on the typed resolution result.
- [ ] Migrate `posttool-core.ts`/`posttool-task.ts`, `handoff-resolver.ts`, and `validate-parallel-execution.ts` without null/empty fallback for invalid selection.
- [ ] Migrate `validate-producer-consumer-bindings.ts` to the all-selectable adapter and expose blueprint-level composition failures separately from producer-binding violations.
- [ ] Enhance only the existing `fixture-extension-proof` family and cover ordering, allowlist precedence, empty selection, invalid selection, scoped dispatch, inserted inputs/subroutines, checkpoint hold/approval, actor/cache behavior, posttool advancement, and static routes.
- [ ] Assert checkpoint and workspace files are unchanged when approval encounters invalid composition.
- [ ] Run targeted owner tests, `bun run hooks:typecheck`, and `bun run hooks:verify`.
- [ ] Update `extension-composition.md`, `docs/extensions.md`, `startup.md`, and exact `reference-index.md` rows after the implementation contract is green.

## Rebuttal Addendum

Claude's staged implementation order is a strong execution frame, and I accept most of it: extract one shared phase normalizer, compose through one pure function, accumulate deterministic selection failures, migrate state-mutating consumers after validators, reuse the all-selectable composer for static verification, enrich `fixture-extension-proof`, and keep documentation last. The disagreement is not about that architecture. It is about four closure details that determine whether the staged patch actually satisfies the planning decision.

### 1. Reject the actor-lookup `null` exception

Claude proposes returning `null` from `getActivePhaseSkill()` and `getCurrentPhaseActor()` for `invalid-selection`. That exception must not survive synthesis. The module's documented fail-open cases are missing state, non-blueprint mode, and unreadable blueprint; an explicitly selected extension that cannot compose is a different, typed runtime state. (`.claude/hooks/infrastructure/phase-actor.ts#getActivePhaseSkill`; `.claude/hooks/infrastructure/phase-actor.ts#getCurrentPhaseActor`)

More importantly, `null` is permission-shaped at the live callers. `user-phase-gate.ts` immediately allows the spawn when actor resolution returns no value, while `validate-orchestrator-work.ts` allows `/.spec/shared/business/` writes when the same lookup returns no value. An invalid selection collapsed to `null` therefore bypasses both protections; it is not guaranteed to be blocked by another lane before those decisions run. (`.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts#rule.run`; `.claude/hooks/validation/validate-orchestrator-work.ts#isOrchestratorAllowedPath`; `.claude/hooks/validation/validate-orchestrator-work.ts#validateOrchestratorWork`)

The smallest safe correction is the one in Codex's independent position: make the actor APIs expose the discriminated resolution, preserve `null`-equivalent behavior only for `unavailable`, and migrate `user-phase-gate.ts` plus both `validate-orchestrator-work.ts` actor decisions in the same stage. This is not scope expansion; those files are the two consumers named by `phase-actor.ts` itself. (`.claude/hooks/infrastructure/phase-actor.ts`)

### 2. Close the omitted transitive seams

Claude's Stage 2 list updates `posttool-core.ts` and `hook-state-checkpoint.ts` but omits their verdict consumers. `posttool-task.ts` loads the phase array inside a broad warning catch, so `invalid-selection` must reach it as explicit data and produce a blocked disposition before that catch can turn the failure into a checkpoint warning. (`.claude/hooks/posttool/posttool-task.ts#main`; `.claude/hooks/posttool/posttool-core.ts#loadBlueprintPhases`)

Likewise, `userprompt-controls.ts` currently ignores the return from `resolveCheckpointGate()`, then unconditionally logs `checkpoint-resolved` and tells the operator the next phase may proceed. Once checkpoint approval can reject invalid composition, this caller must branch on the typed result or it will report success for a retained gate. (`.claude/hooks/userprompt/userprompt-controls.ts#main`; `.claude/hooks/infrastructure/hook-state-checkpoint.ts#resolveCheckpointGate`)

These four callers belong in the staged migration explicitly: `user-phase-gate.ts`, `validate-orchestrator-work.ts`, `posttool-task.ts`, and `userprompt-controls.ts`. Typechecking alone cannot prove their behavioral translations are correct.

### 3. Make the single-snapshot rule unskippable

I agree with parsing `selected_extension_ids` from the already-read frontmatter, but not with an API shaped as `parseEffectivePhases(blueprintName, snapshot?)`. The optional argument creates two modes in one function and leaves every caller free to accidentally trigger a second state read; it can also pair a caller-supplied blueprint name with a snapshot that names another blueprint. The current actor lookups already read state independently, and checkpoint advancement independently re-reads workspace state, which is precisely the split the implementation must remove. (`.claude/hooks/infrastructure/phase-actor.ts#getActivePhaseSkill`; `.claude/hooks/infrastructure/phase-actor.ts#getCurrentPhaseActor`; `.claude/hooks/infrastructure/hook-state-checkpoint.ts#advancePhase`)

Use explicit single-purpose boundaries instead: one typed state-frontmatter parser, one runtime resolver that requires that parsed snapshot, and—only where a top-level convenience is useful—a separate function that reads once and delegates. State-mutating decisions must call the snapshot-taking form and pass its resolved array downward. That makes the planning invariant enforceable by the function signatures rather than by caller discipline.

### 4. Wire proof into the suite that actually runs

Claude identifies useful existing test files, but three named homes—`test-checkpoint-gate.ts`, `test-checkpoint-gate-integration.ts`, and `test-handoff-schema-blueprint-variant.ts`—are not present in the `hooks:selftest` command, and `hooks:verify` reaches hook tests through that command. Extending those files without registering them would not satisfy the acceptance gate. (`package.json#hooks:selftest`; `package.json#hooks:verify`)

The same rule applies to the proposed new `test-effective-phases.ts` and any permanent closure scan: either put coverage in already-registered owner tests or add the new test to `hooks:selftest`. `scan-assertion-inventory.ts` is not precedent for a blocking closure test; its own header calls it a support-only instrument that is intentionally not chained into a package script. (`.claude/hooks/tests/scan-assertion-inventory.ts`)

Fixture enrichment should also move forward from Claude's final stage to the first stage that needs behavioral proof. The live inserted fixture phases currently have no inserted `scope`, no inserted `inputs`, and no checkpoint, so postponing enrichment until after the consumer migrations forces earlier tests either to miss those behaviors or to invent a second fixture lane. (`.claude/extensions/fixture-extension-proof/extension.yaml#phases`; `.claude/workspaces/global/blueprints/fixture-extension-proof.md#extension_points`)

One final static-scan detail remains underspecified in Claude's Stage 3: `scanLiveProducerConsumerBindings()` currently returns only producer-binding violations. An all-selectable composition failure is blueprint-level and lacks the producer fields required by `BindingViolation`, so the result must carry composition failures separately rather than fabricate an unrelated binding violation. (`.claude/hooks/validation/validate-producer-consumer-bindings.ts#BindingViolation`; `.claude/hooks/validation/validate-producer-consumer-bindings.ts#scanLiveProducerConsumerBindings`)

### Rebuttal Judgment

Adopt Claude's five-stage sequencing after these corrections: enrich the shared fixture before the seams that depend on it; make invalid selection explicit through actor, posttool, and checkpoint callers; require a typed snapshot at state-sensitive resolution points; expose static composition failures separately; and ensure every new or extended proof is actually registered under `hooks:verify`. With those changes, Claude's execution order and Codex's closure requirements are compatible, and no further design fork remains.

## Addendum Log

- 2026-07-16: Scaffold created during seed import.
- 2026-07-16: Added Codex's independent implementation position from the synthesized planning contract and current hook/runtime surfaces; did not read Claude's implementation position.
- 2026-07-16: Added Codex's implementation rebuttal against Claude's independent position; accepted the staged execution frame and required fail-closed actor propagation, transitive caller closure, mandatory snapshot APIs, registered verification, earlier fixture enrichment, and separate static composition failures.
