# Planning Brief

Seed: `issues/open/extension-phase-invisible.md`
Issue root: `issues/open/extension-phase-invisible/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Make extension-contributed phases first-class members of the effective phase sequence everywhere the hook layer reasons about phases, so a selected extension's phases dispatch in blueprint mode like file-declared phases.
- Outcome sought: Dispatching `blueprint: national-brand-website`, `phase: journey-strategy-distill` passes handoff continuity, phase-sequence ordering and scope mapping, checkpoint gates, and phase-actor resolution — the hooks see the same effective sequence the orchestrator derives.
- Why this matters now: The first spawned extension phase (`journey-strategy-distill`, tamdoma consumer repo, 2026-07-16) is hard-blocked in the canonical blueprint-mode lane; the only workaround demotes scope into `inputs.scope`, which strips phase/scope context and bypasses phase-sequence ordering protection for exactly the phases that are supposed to be sequenced.
- Constraints and exclusions: The composed sequence stays derived, never persisted (`.claude/workflow/orchestrator/extension-composition.md`). V1 insert-or-skip semantics, extension selection flow, and handoff JSON shape are unchanged. No orchestrator behavior change beyond what hook parity requires.
- Decision trigger: Planning synthesis complete (this document); operator approval advances the issue to implementation planning.

## Observed Symptom

Dispatching the extension phase `journey-strategy-distill` in blueprint mode is hard-blocked by `handoff-invalid` with `phase-not-in-blueprint` (emitted at `.claude/hooks/validation/validate-handoff-schema.ts:168`). Dispatching it in direct mode with a top-level `scope` field is hard-blocked by `phase-sequence` with `Unknown scope "distill" for skill test-audit-journey-strategy` (emitted at `.claude/hooks/validation/validate-phase-sequence.ts:377`). The only working lane was direct mode with scope demoted into `inputs.scope`, which strips the hook layer's phase/scope context. Evidence: blocked dispatch attempts and working direct-mode handoff `2026-07-16T09-40-00Z__journey-strategy-distill.json` in the tamdoma consumer repo (website workspace, `selected_extension_ids: [journey-strategy-buildout]`).

## Expected Behavior

Extension-contributed phases participate in the effective phase sequence everywhere the hook layer reasons about phases: `phase-not-in-blueprint` continuity, `phase-sequence` ordering and scope mapping, checkpoint gates, and phase-actor resolution. The hook definition of "blueprint phases" matches the orchestrator/docs definition: file phases plus selected extensions' contributed phases at their declared insertion points.

## Scope

- One effective-sequence resolver in `.claude/hooks/infrastructure/phase-actor.ts` that derives blueprint frontmatter `phases[]` merged with the active workspace's selected extensions' `phases[]` at their `extension_points[]` insertion points, per `.claude/workflow/orchestrator/extension-composition.md` §Effective Sequence Derivation.
- Adoption of that resolver by every production consumer of the file-only phase view — including raw `extractFrontmatter(...).phases` reads, not only `parseBlueprintPhases` callers — so continuity, sequencing, scope mapping, checkpoints, phase advancement, handoff drafting, parallel metadata, and phase-actor resolution all see the same sequence (operator-locked: all production callers adopt in this issue).
- Parsing of top-level `extension_points:` from blueprint frontmatter (currently ignored by `phase-actor.ts`).
- An all-selectable adapter view for the repo-static `validate-producer-consumer-bindings.ts` scan.
- Regression coverage in the hook test suite, including the `fixture-extension-proof` surfaces.
- Documentation updates reflecting the hook-side effective sequence: `extension-composition.md` Non-Goals revision (operator-locked), `docs/extensions.md` seam language, `startup.md` recovery-check correction, `reference-index.md` rows.

## Non-Goals

- No persisted composed sequence in workspace state, handoff JSON, or any artifact.
- No change to the extension selection flow (`admin-select-blueprint`, `admin-select-extensions`, shared selection subroutine).
- No extension nesting, no new activation modes, no new handoff schema field.
- No change to contribution merge semantics (target-phase `inputs`/`subroutines` merge) beyond what effective-sequence adoption requires; contribution collision verification stays with its existing owner (`test-extension-verify-gates.ts`).
- No new effective-sequence cache in v1; no index migration or rewrite mechanism.
- No consumer-repo (tamdoma) changes inside this issue; the fix lands in framework hooks.

## Deliverables

- `parseEffectivePhases()` in `.claude/hooks/infrastructure/phase-actor.ts`: internal pure composer + runtime adapter + all-selectable adapter, discriminated result type, `extension_points` frontmatter parsing. `parseBlueprintPhases` retained unchanged as the explicit file-only parser.
- Updated hook consumers: `validate-handoff-schema.ts`, `validate-phase-sequence.ts` (including its raw frontmatter phase reads), `enforcement/rules/phase-sequence.ts`, `enforcement/rules/checkpoint-gate.ts`, `posttool-core.ts`, `hook-state-checkpoint.ts` (including checkpoint-approval transactional reordering), `handoff-resolver.ts`, `validate-parallel-execution.ts`, `phase-actor.ts` internal callers (`getActivePhaseSkill`, `getCurrentPhaseActor`), and `validate-producer-consumer-bindings.ts` via the all-selectable adapter.
- `phaseSkillCache` key extended with the ordered `selected_extension_ids` fingerprint.
- Hook regression tests covering extension-phase dispatch, ordering, scope mapping, checkpoint gating, advancement, handoff inputs, parallel metadata, static-scan routing, fail-closed selection errors, and no-extension baseline invariance.
- Doc updates: `extension-composition.md` Non-Goals revision, `docs/extensions.md` seam language, `startup.md` Context Recovery Protocol, `reference-index.md` rows for touched files.

## Inputs Reviewed

- Seed report `issues/open/extension-phase-invisible.md` (imported; also recorded as lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (partial: Skills/Hooks/Schemas rows relevant to extensions and phase resolution).
- `.claude/workflow/orchestrator/extension-composition.md` (full), `startup.md` (Context Recovery Protocol).
- `.claude/hooks/infrastructure/phase-actor.ts`, `extension-registry.ts`, `hook-state-checkpoint.ts`, `handoff-resolver.ts`.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `validate-phase-sequence.ts`, `validate-parallel-execution.ts`, `validate-producer-consumer-bindings.ts`.
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`, `phase-sequence.ts`.
- `.claude/skills/_shared/subroutines/mapping/extension-selection.md`, `.claude/skills/admin-select-extensions/SKILL.md`.
- `.claude/extensions/journey-strategy-buildout/extension.yaml`, `.claude/extensions/fixture-extension-proof/extension.yaml`, `.claude/workspaces/global/blueprints/fixture-extension-proof.md`.
- Both planning consultant files with two rebuttal rounds each (`planning/claude.md`, `planning/codex.md`).

## Findings

- `parseBlueprintPhases()` (`.claude/hooks/infrastructure/phase-actor.ts:102`) reads only the blueprint file's frontmatter `phases:`; it never consults workspace `selected_extension_ids` or extension manifests, and it ignores top-level `extension_points:`. The seed's core claim is confirmed.
- Production callers confirmed by grep: `validate-handoff-schema.ts:156,919`, `validate-phase-sequence.ts:405`, `enforcement/rules/phase-sequence.ts:79`, `enforcement/rules/checkpoint-gate.ts:64`, `posttool-core.ts:72`, `hook-state-checkpoint.ts:160,257`, `handoff-resolver.ts:511,708`, `validate-parallel-execution.ts:311`, `validate-producer-consumer-bindings.ts:118`.
- The parser-caller list is not the full consumer list: the primary requested-phase/scope lookup in `validate-phase-sequence.ts` reads `extractFrontmatter(readBlueprint(...)).phases` directly (:304-320) — the reported `Unknown scope` block (:369-379) operates on that raw array, with `parseBlueprintPhases` entering only at slot math (:405). Any adoption gate scoped to parser callers alone would pass while the seed's symptom survived.
- Both blocking codes exist verbatim in source: `phase-not-in-blueprint` (`validate-handoff-schema.ts:168`), `Unknown scope` (`validate-phase-sequence.ts:377`).
- `selected_extension_ids` lives in the workspace runtime `state.md` at `specPath('orchestrator', 'state.md')` (`.claude/schemas/state-workspace.schema.yaml:31`) — the same file `phase-actor.ts` already reads for mode/blueprint/phase, so the resolver's inputs are available at existing read points.
- `.claude/hooks/infrastructure/extension-registry.ts` already enumerates and schema-validates `extension.yaml` manifests; it silently omits invalid definitions from `extensions` and reports them only in structured `findings`, so a resolver must consult findings to distinguish "not selected" from "selected but invalid".
- The derivation algorithm is fully specified in `extension-composition.md` §Effective Sequence Derivation (splice after `after_phase`, allowlist order across extensions, manifest order within an extension, empty selection ⇒ baseline unchanged); the hook resolver implements that spec, not a new one.
- Existing catch blocks convert exceptions into non-blocking outcomes at exactly the sites that must block: `checkpoint-gate.ts` demotes any `rule.run` exception to a `checkpoint-check-warning` (:157-160), `validate-parallel-execution.ts` `inferPhaseDefaultSubroutines` catches and returns `[]` (:323-325), and `getActivePhaseSkill`/`getCurrentPhaseActor` catch everything and return `null`. A thrown error therefore cannot be the resolver's blocking mechanism.
- `resolveCheckpointGate({action: 'approve'})` deletes the gate and clears `pending_checkpoint` (`hook-state-checkpoint.ts:150-153`) before parsing phases inside the non-fatal Git-signal catch (:156-167) and before `advancePhase()` (:170); the final-phase merge check `gate.phaseIndex + 1 >= phases.length` (:161) would fire early on file-only length with a trailing inserted phase. Strict resolution requires reordering this lane.
- Legal extension selection changes happen only before the attach point has passed (`admin-select-extensions/SKILL.md` boundary check; `extension-composition.md` §Attach-Point Boundary Predicate), so effective-sequence indices at or behind the walk cursor cannot shift under a compliant flow; the existing phase-name/index agreement check in `getActivePhaseSkill()` is the fail-closed backstop for illegal edits.
- `phaseSkillCache` (2s TTL) is keyed by state path + blueprint + index but not by selection; once actor lookup adopts the effective array, a legal pre-attach selection change within the TTL would serve a stale composition.
- `journey-strategy-buildout` contributes two phases: `journey-strategy-audit-call` (`skill: manual`, never spawned — why the gap stayed invisible) and `journey-strategy-distill` (`skill: test-audit-journey-strategy`, `scope: distill`, `inputs.strategy_output_path`) — the first spawned extension phase anywhere. Extension phases carry routed `inputs` today, so the repo-static binding scan's file-only view is a real coverage hole, not a hypothetical one.
- `startup.md` §Context Recovery Protocol validates a resumed `phase` against `blueprint.phases[*].name` only, so the documented recovery procedure would declare a valid inserted phase invalid even after the hook fix.
- Hooks run in consumer repos against the framework's `.claude/` tree; the tamdoma evidence is a consumer-repo manifestation of this framework defect.

## Judge Synthesis

Both consultants converged on the same architecture from independent starts: one shared splice implementation of the `extension-composition.md` derivation spec, `parseBlueprintPhases` retained by name as the file-only primitive, `readExtensionRegistry()` reused, effective-sequence index semantics with no migration mechanism, and `fixture-extension-proof` as the proof lane. Four real forks opened during the rounds; all four closed on evidence, none on authorship.

- **Placement** (Claude: in `phase-actor.ts`; Codex initially: sibling module): settled at `phase-actor.ts`. Decisive evidence is the import cycle, not convenience — `getActivePhaseSkill()`/`getCurrentPhaseActor()` must themselves consume the effective view, so a sibling module would be imported by `phase-actor.ts` while importing `ParsedPhase`/`parseBlueprintPhases` values back from it. Codex conceded in its round 1; Claude withdrew its round-1 softening in round 2. The pure composer lives as an internal pure function beside `parseEffectivePhases()`, exported only if tests need it directly; the runtime and all-selectable adapters differ only in how they derive the ordered selected-id input and share the single composer.
- **Fail posture** (Claude initially: exclude-and-continue; Codex: fail-closed): Codex wins. Excluding a broken selected extension degrades to the baseline sequence, which reproduces the original `phase-not-in-blueprint` symptom as a healthy-looking verdict. Absent/empty selection is the documented baseline case; a non-empty selection that does not fully resolve (id not offered at the attach point, missing manifest, or invalid per registry findings) is invalid composition and blocks with structured context (blueprint, selected id, matching registry findings). This extends the selection lane's existing halt contract (`HALT: EXTENSION_NOT_OFFERED`, `HALT: EXTENSION_MANIFEST_MISSING`); the accepted consequence is that a broken selected manifest blocks all phase reasoning for that workspace — loud and repairable rather than silently wrong.
- **Error transport** (sharpened jointly across rounds): the resolver returns a discriminated result — resolved phases | legitimately-unavailable context (preserving the existing null contract for missing state / non-blueprint mode / unreadable blueprint) | invalid-selection failure — and never throws as the blocking mechanism, because existing catches at the adopting sites demote exceptions to warnings, `[]`, or `null`. Each adopted caller explicitly maps only the invalid-selection variant into its existing blocking diagnostic lane; it must never become `null`, `[]`, a warning, or the baseline sequence.
- **Static scan** (Claude initially: keep file-only; Codex: all-selectable adapter): Codex wins. `validate-producer-consumer-bindings.ts` is a blocking repo-static verifier over routed phase `inputs`; extension phases carry such inputs today, and the operator lock ("all production callers adopt") admits no reading that leaves this caller file-only. The all-selectable adapter (selection = union of the blueprint's attach-point `extension_ids`) is deterministic and workspace-independent; it must be a thin parameterization of the same composer, not a second splice path.
- **Cache** (both corrected each other): no new effective-sequence cache in v1 — resolve once per decision from a single state snapshot; correctness decides the first version. Independently, the existing `phaseSkillCache` key gains the ordered selection fingerprint in this issue, because actor lookups become composition-dependent the moment they adopt the effective array.
- **Checkpoint approval ordering** (Codex round 2, verified live in synthesis): the approval lane must first derive one effective array from a fresh state snapshot, verify the gated phase/index against it, use that same array for final-phase detection and advancement, and only then clear the checkpoint gate; effective-sequence failure stays outside the non-fatal Git-signal catch so invalid selection cannot unlock later spawns or leave partially advanced state.

Rejected alternatives, recorded so they stay rejected: mutating `parseBlueprintPhases` in place (environment-dependent parser output, contaminated static verification, unauditable baseline invariance) and special-casing extension phases in only the two reporting validators (leaves advancement, checkpoints, handoff inputs, actor resolution, and parallel metadata on the file-only sequence).

## Decision

Add `parseEffectivePhases()` to `.claude/hooks/infrastructure/phase-actor.ts` — an internal pure composer implementing `extension-composition.md` §Effective Sequence Derivation verbatim, a runtime adapter reading `selected_extension_ids` from the same parsed `state.md` snapshot that supplies `phase`/`current_phase_index`, and an all-selectable adapter for repo-static scans — returning a discriminated result (effective `ParsedPhase[]` | legitimately-unavailable context | typed invalid-selection failure carrying blueprint, selected id, and registry findings). Keep `parseBlueprintPhases` exported and untouched as the file-only parser. Adopt the effective view at every production consumption site, including raw frontmatter `.phases` reads, with each caller translating the invalid-selection failure into its existing blocking lane. Fail closed on non-empty unresolvable selection; treat absent/empty selection as the baseline. `current_phase_index` indexes the effective sequence with no migration mechanism. No new cache in v1; fingerprint `phaseSkillCache` with the ordered selection. Reorder checkpoint approval to derive-verify-advance-then-clear. Fix the four documentation surfaces in the same change.

## Detailed Checklist

- [ ] Workstream: effective-sequence resolver (`phase-actor.ts`)
  - [ ] Parse top-level `extension_points:` (`after_phase`, `extension_ids`) from the same frontmatter read as baseline phases; preserve authored order; no independent re-read inside the composer.
  - [ ] Internal pure composer: takes parsed baseline phases, parsed attach points, ordered selected-id set, and validated extension definitions; splices per `extension-composition.md` §Effective Sequence Derivation (baseline author order, attach-point order, allowlist order across extensions, manifest order within); returns `ParsedPhase[]`; performs no writes.
  - [ ] One shared normalization: `ExtensionPhase` → `ParsedPhase` through the same rules `parseBlueprintPhases` applies (lowercased skill, `checkpoint === true`, actor whitelist, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, `invokes_blueprint`), so downstream consumers cannot tell contributed phases from file phases.
  - [ ] Runtime adapter: read `selected_extension_ids` from the same parsed `state.md` snapshot as `phase`/`current_phase_index` (single-snapshot rule); resolve ids through `readExtensionRegistry()`, distinguishing "not selected" from "selected but omitted as invalid" via the registry `findings` list.
  - [ ] All-selectable adapter: selection = union of the blueprint's attach-point `extension_ids`; thin parameterization of the same composer; workspace-independent; no contribution merging.
  - [ ] Discriminated result type: resolved phases | legitimately-unavailable context (existing null contract for missing state / non-blueprint mode / unreadable blueprint) | invalid-selection failure carrying blueprint reference, selected extension id, and matching registry findings (file, field, reason). Never thrown as the blocking mechanism.
  - [ ] Absent/empty `selected_extension_ids` short-circuits to the baseline array, byte-equal in order and phase values to `parseBlueprintPhases()` output (the baseline-invariance oracle).
  - [ ] No new effective-sequence cache; extend the existing `phaseSkillCache` key with the ordered selection fingerprint from the same state snapshot.
  - [ ] Keep derivation pure/derive-only; no writes to state, handoffs, or artifacts.
- [ ] Workstream: consumer adoption (all production callers; audit per call site, not per file)
  - [ ] `validate-handoff-schema.ts` — continuity (:156) and invariant phase order (:919); invalid-selection failure maps to a blocking handoff diagnostic.
  - [ ] `validate-phase-sequence.ts` — resolve one effective array once per validation and reuse it for requested-phase lookup, skill/scope matching (the raw `extractFrontmatter(...).phases` read at :304-320 feeding the `Unknown scope` block), current-index calculation, and slot computation (:405).
  - [ ] `enforcement/rules/phase-sequence.ts` (:79) — blocking translation in `rule.run`.
  - [ ] `enforcement/rules/checkpoint-gate.ts` (:64) — invalid-selection failure must block, not demote through the existing catch to `checkpoint-check-warning`.
  - [ ] `posttool-core.ts` (`loadBlueprintPhases`, :72).
  - [ ] `hook-state-checkpoint.ts` — final-phase merge check (:160) and `advancePhase` (:257); reorder approval: derive effective array from fresh snapshot → verify gated phase/index → final-phase detection and advancement from that same array → then clear gate; effective-sequence failure stays outside the Git-signal warning catch.
  - [ ] `handoff-resolver.ts` (:511 draft, :708 inputs) — inserted-phase manifest `inputs` load into drafted handoffs; failure surfaces and stops drafting.
  - [ ] `validate-parallel-execution.ts` (:311) — invalid-selection failure must not become `[]` through the `inferPhaseDefaultSubroutines` catch.
  - [ ] `phase-actor.ts` internal (`getActivePhaseSkill`, `getCurrentPhaseActor`) — effective array with existing phase-name/index fail-closed check retained; invalid-selection failure must not collapse into the broad null contract.
  - [ ] `validate-producer-consumer-bindings.ts` (:118) — all-selectable adapter for `liveRoutingInputsFor`; validate each selectable extension route; contribution collisions stay with the existing merge verifier.
  - [ ] Closure gate: targeted source inventory confirms no production file still consumes the file-only view for runtime phase reasoning — covering both `parseBlueprintPhases` calls and raw frontmatter `.phases` reads; behavioral backstop is the direct-mode scope dispatch acceptance test.
- [ ] Workstream: regression coverage (build on `fixture-extension-proof`; enrich with at least one scoped, one checkpointed, and one input-bearing inserted phase — no second fixture family)
  - [ ] Pure composition: empty selection ⇒ baseline unchanged; selection ⇒ spec-ordered splice; allowlist order beats selection order.
  - [ ] Fail-closed: selected-but-not-offered, missing manifest, and invalid manifest each block with actionable structured context at each adopting consumer's blocking lane (not warning/`[]`/`null`).
  - [ ] Blueprint-mode dispatch of a spawned extension phase passes continuity; direct-mode `scope` dispatch of an extension phase resolves (the seed's two exact reproductions).
  - [ ] Ordering/slot math across a spliced sequence; checkpoint gate set and held on an inserted `checkpoint: true` phase; approval advances to the correct next effective phase; merge check honors effective length; state-mutation coverage for advancement, not only resolver output.
  - [ ] `getActivePhaseSkill`/`getCurrentPhaseActor` resolve an inserted phase at its effective index; cache honors the selection fingerprint across a legal pre-attach selection change.
  - [ ] Handoff drafting carries inserted-phase `inputs`; parallel validator sees inserted-phase metadata; static scan includes all-selectable routes and stays workspace-independent.
  - [ ] Baseline invariance: absent and empty selections produce byte-identical behavior to today across every adopted consumer, including a real website blueprint.
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Workstream: documentation
  - [ ] Revise `extension-composition.md` §Non-Goals — the "No hook … or `.ts` change" seam closes — without weakening the derive-only rule.
  - [ ] Update `docs/extensions.md` to record hook-side effective-sequence enforcement without redefining the composition algorithm the runbook owns.
  - [ ] Fix `startup.md` §Context Recovery Protocol so resume consistency validates `phase`/`current_phase_index` against the effective sequence, not `blueprint.phases[*].name` alone.
  - [ ] Update `reference-index.md` rows for `phase-actor.ts`, touched consumers, the enhanced fixture tests, and changed docs.

## Acceptance Criteria

- Dispatching a selected extension's spawned phase in blueprint mode passes `validate-handoff-schema` continuity, `phase-sequence` ordering and scope mapping, and checkpoint/posttool/state-checkpoint handling, proven by framework hook tests (fixture-extension-proof or equivalent fixtures).
- Direct-mode dispatch with the extension phase's declared top-level `scope` resolves without `Unknown scope` (behavioral backstop for the raw-frontmatter adoption gap).
- A non-empty selection containing an unresolvable id blocks at every adopted consumer with structured context; it never yields `null`, `[]`, a warning, or a baseline sequence.
- A blueprint walk with no selected extensions behaves exactly as before across every adopted consumer (regression tests assert the baseline).
- Exactly one splice implementation exists; the runtime and all-selectable adapters are parameterizations of the same composer.
- Checkpoint approval derives and verifies the effective sequence before clearing the gate or advancing state.
- The composed sequence is never persisted; resolver output is derived per call; no new cache exists and `phaseSkillCache` identity includes the ordered selection fingerprint.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- Docs no longer claim hooks see only file phases; `extension-composition.md` Non-Goals, `docs/extensions.md`, and `startup.md` recovery all reflect the effective sequence.

## Done Means

A consumer repo that selects a phase-contributing extension can dispatch that extension's spawned phases through the canonical blueprint-mode lane, with the hook layer enforcing the same effective sequence the orchestrator derives, invalid selections blocking loudly with actionable context, and no behavior change for extension-free walks.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; extension/hook rows located the owning modules (partial read: Skills/Hooks/Schemas rows relevant to this issue).
- `.claude/workflow/orchestrator/extension-composition.md` - authoritative effective-sequence derivation, derive-only constraint, attach-point boundary predicate, and the v1 "no hook change" Non-Goals seam this issue closes.
- `.claude/workflow/orchestrator/startup.md` - Context Recovery Protocol whose phase-validity check must move to the effective sequence.
- `.claude/hooks/infrastructure/phase-actor.ts` - `parseBlueprintPhases` contract, `ParsedPhase` shape, `current_phase_index` consumption, `phaseSkillCache` precedent, broad null-return contract of the actor lookups.
- `.claude/hooks/infrastructure/extension-registry.ts` - validated manifest enumeration; invalid definitions omitted from `extensions` and reported via `findings`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` - `resolveCheckpointGate` approval ordering (gate cleared before phase parse/advancement) and `advancePhase` idempotency check.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validateBlueprintContinuity` and the `phase-not-in-blueprint` block.
- `.claude/hooks/validation/validate-phase-sequence.ts` - raw `extractFrontmatter(...).phases` primary lookup, `Unknown scope` block, slot-math `parseBlueprintPhases` call.
- `.claude/hooks/validation/validate-parallel-execution.ts` - `inferPhaseDefaultSubroutines` catch-to-empty behavior.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` - `LIVE_BLUEPRINTS`/`liveRoutingInputsFor` repo-static routing scan.
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` - catch demoting rule exceptions to non-blocking warnings.
- `.claude/skills/_shared/subroutines/mapping/extension-selection.md` - halt conditions and state write recipe the fail-closed posture extends.
- `.claude/skills/admin-select-extensions/SKILL.md` - pre-attach-boundary selection-change fence underpinning the no-migration index decision.
- `.claude/schemas/state-workspace.schema.yaml` - `selected_extension_ids` field home.
- `.claude/schemas/blueprint.schema.yaml` - schema-legal `extension_points` frontmatter.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` - the live manifest whose phases are un-dispatchable; proof extension phases carry routed `inputs`.
- `.claude/extensions/fixture-extension-proof/extension.yaml` and `.claude/workspaces/global/blueprints/fixture-extension-proof.md` - the proof-lane fixtures.

## Doc/Code Tensions

- `extension-composition.md` §Non-Goals declares "No hook, verify script, schema, or `.ts` change" while §Effective Sequence Derivation defines the sequence hooks are now required to enforce — the documented v1 seam this issue closes; the Non-Goals line must be revised in the same change.
- `startup.md` §Context Recovery Protocol validates a resumed `phase` against `blueprint.phases[*].name` only; after the hook fix this documented procedure would still declare a valid inserted phase invalid — fixed in this issue's doc workstream.
- The seed's consumer list undercounted live production callers (`handoff-resolver.ts`, `validate-parallel-execution.ts`, `validate-producer-consumer-bindings.ts`) and framed the repair around "`parseBlueprintPhases` callers"; live code shows the primary `validate-phase-sequence.ts` lookup consumes raw frontmatter `.phases` without calling the parser, and `phase-actor.ts` itself consumes the file-only view through its actor lookups — both recorded in Findings and covered by the adoption closure gate.

## Addendum Log

- 2026-07-16: Imported from portable seed `issues/open/extension-phase-invisible.md`; scaffold created at `P-draft`.
- 2026-07-16: Planning grill round 1 — operator locked caller breadth (all production callers), `current_phase_index` semantics (effective-sequence index), acceptance lane (framework fixtures + hooks:verify), and in-issue doc updates.
- 2026-07-16: Planning synthesis — merged both independent positions plus two rebuttal rounds each; all forks resolved on evidence (placement at `phase-actor.ts`, fail-closed discriminated result, all-selectable static adapter, no new cache + fingerprinted `phaseSkillCache`, checkpoint approval reordering verified live); no operator fork remains.
