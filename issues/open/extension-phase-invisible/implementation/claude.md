# Position

The planning decision is fully specified and leaves no design forks; the implementation question is purely one of execution order, seam-by-seam safety, and proof. My position: execute in five ordered stages that keep the repo green after every stage — pure composer first, internal `phase-actor.ts` adoption second, external consumers in blast-radius order third, the static adapter fourth, fixtures/docs/closure last. Each stage lands with its own tests before the next begins, because the highest-risk failure mode here is a half-migrated tree where some consumers see the effective sequence and others see the file-only sequence — exactly the split-brain this issue exists to kill.

Load-bearing facts from the live surfaces that shape the ordering:

1. `parseBlueprintPhases()` already normalizes raw frontmatter phases into `ParsedPhase` with lowercased skill, `checkpoint === true`, actor whitelist, and optional-field elision (`.claude/hooks/infrastructure/phase-actor.ts` `parseBlueprintPhases`). `ExtensionPhase` is field-congruent — same names, `parallel-with` key included — but `coercePhase` uses looser coercions (`String(raw.name)`, `Boolean(raw.checkpoint)`) (`.claude/hooks/infrastructure/extension-registry.ts` `coercePhase`, `ExtensionPhase`). The normalization bridge must therefore route extension phases through the same rules the file parser applies, not trust `coercePhase` output shape-for-shape; the cheapest correct move is extracting the per-phase normalization body of `parseBlueprintPhases` into a shared internal function both paths call.
2. Both actor lookups regex-scan the same `state.md` frontmatter text for `mode`/`blueprint`/`current_phase_index`/`phase` (`.claude/hooks/infrastructure/phase-actor.ts` `getActivePhaseSkill`, `getCurrentPhaseActor`). `selected_extension_ids` is a YAML list, which the line-oriented regex pattern cannot read; the runtime adapter should parse the already-read frontmatter block with `extractFrontmatter` from the same content string, which satisfies the single-snapshot rule by construction (one `readFileSync`, all fields from it).
3. `phaseSkillCache` is keyed `statePath:blueprintName:currentPhaseIndex` with a 2s TTL and an exported `invalidatePhaseSkillCache()` test hook (`.claude/hooks/infrastructure/phase-actor.ts` `phaseSkillCache`, `invalidatePhaseSkillCache`). Appending the ordered selection fingerprint to that key string is a one-line change and the test hook already exists.
4. `readExtensionRegistry()` returns `{ extensions, findings }` where invalid definitions are omitted from `extensions` and explained in `findings` with `extension_id`/`file`/`field`/`reason` (`.claude/hooks/infrastructure/extension-registry.ts` `readExtensionRegistry`, `ExtensionRegistryFinding`). The invalid-selection variant of the result type can carry those findings verbatim — no new diagnostic vocabulary needed.
5. The approval lane currently clears the gate and `pending_checkpoint` before it parses phases inside the non-fatal Git-signal catch and before `advancePhase()` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts` `resolveCheckpointGate`). The planning-locked reorder (derive → verify → advance → clear) is a genuine behavior change to a state-mutating lane and is the single most delicate edit in the issue; it gets its own stage and its own state-mutation tests.
6. The fixture lane is thinner than the acceptance bar: `fixture-extension-proof`'s two inserted phases carry no `scope`, no `checkpoint: true`, and no `inputs` (`.claude/extensions/fixture-extension-proof/extension.yaml` `phases`), while the blueprint offers one attach point after `fixture-setup` (`.claude/workspaces/global/blueprints/fixture-extension-proof.md` `extension_points`). Fixture enrichment is mandatory work, not test sugar.
7. The test suite already has per-surface homes to extend rather than duplicate: `test-phase-actor.ts`, `test-phase-advancement.ts`, `test-checkpoint-gate.ts`/`test-checkpoint-gate-integration.ts`, `test-handoff-schema-blueprint-variant.ts`, `test-producer-consumer-bindings.ts`, `test-extension-verify-gates.ts`, `test-blueprint-extension-points.ts` (`.claude/hooks/tests/` directory inventory read this pass).

# Recommended Direction

## Stage 0 — contract types and pure composer (no consumer changes)

In `phase-actor.ts`:

- Extract the existing per-phase normalization loop body of `parseBlueprintPhases` into an internal `normalizePhase(raw: Record<string, unknown>): ParsedPhase | null`; `parseBlueprintPhases` behavior stays byte-identical (`.claude/hooks/infrastructure/phase-actor.ts` `parseBlueprintPhases`).
- Add `parseExtensionPoints(blueprintName)` reading `extension_points:` (`after_phase`, `extension_ids`) from the same `readBlueprintFrontmatter` call the phases come from, preserving authored order (`.claude/hooks/infrastructure/phase-actor.ts` `readBlueprintFrontmatter`; `.claude/schemas/blueprint.schema.yaml` `extension_points`).
- Add the internal pure composer: `(baseline: ParsedPhase[], attachPoints, orderedSelectedIds: string[], definitions: ExtensionDefinition[]) => ParsedPhase[]` implementing the documented splice — insert after `after_phase`, allowlist order across extensions, manifest order within one, empty selection returns the baseline array untouched (`.claude/workflow/orchestrator/extension-composition.md` §Effective Sequence Derivation). Extension phases pass through `normalizePhase`.
- Add the discriminated result type:
  - `{ kind: 'resolved', phases: ParsedPhase[], selectionFingerprint: string }`
  - `{ kind: 'unavailable' }` — exactly the states that return `null` today (missing state, non-blueprint mode, unreadable blueprint, unparseable phases)
  - `{ kind: 'invalid-selection', blueprint: string, failures: Array<{ extensionId: string, reason: 'not-offered' | 'not-in-registry' | 'invalid-manifest', findings: ExtensionRegistryFinding[] }> }` — findings carried verbatim from the registry (`.claude/hooks/infrastructure/extension-registry.ts` `ExtensionRegistryFinding`).
- `selectionFingerprint` is the ordered selected ids joined with a stable separator; empty selection fingerprints to a constant.

Tests: new `test-effective-phases.ts` covering pure composition (empty selection ⇒ baseline reference-equal or deep-equal; splice order; allowlist-vs-selection order; multi-extension, multi-attach-point), each `invalid-selection` reason, and `extension_points` parsing.

## Stage 1 — runtime adapter and internal adoption

- Add `parseEffectivePhases(blueprintName, snapshot?)`: when `snapshot` (the already-read state frontmatter) is provided, take `selected_extension_ids` from it; otherwise read `specPath('orchestrator', 'state.md')` once and parse its frontmatter with `extractFrontmatter` (`.claude/hooks/infrastructure/phase-actor.ts` `getActivePhaseSkill` read pattern; `.claude/hooks/infrastructure/frontmatter-utils` `extractFrontmatter`). Absent/empty selection short-circuits to `parseBlueprintPhases` output.
- Resolution per selected id, in order: offered at some attach point? in `registry.extensions`? if absent there, does `registry.findings` explain it (`invalid-manifest`) or not (`not-in-registry`)? Any failure ⇒ `invalid-selection` with all failures accumulated, not just the first.
- Adopt inside `phase-actor.ts`: `getActivePhaseSkill()` and `getCurrentPhaseActor()` call the resolver with the frontmatter they already read as the snapshot. `unavailable` keeps the existing `null` return; `invalid-selection` also returns `null` from these two lookups — this is the one deliberate exception to blocking translation, because their documented contract is fail-open null and their consumers (user-phase gate, orchestrator-work validation) block on other lanes; the blocking surfaces adopt in Stage 2 (`.claude/hooks/infrastructure/phase-actor.ts` header contract "Fail-open: returns null…"). The invalid-selection state still blocks every dispatch/advancement lane, so it cannot pass silently overall.
- Extend the `phaseSkillCache` key with `selectionFingerprint` (or a sentinel for invalid selection) (`.claude/hooks/infrastructure/phase-actor.ts` `phaseSkillCache`).

Tests: extend `test-phase-actor.ts` — inserted phase resolves at its effective index; phase-name fail-closed check still fires; cache serves fresh composition across a selection change (using `invalidatePhaseSkillCache` and key assertions).

## Stage 2 — blocking consumers, one seam per commit

Order by blast radius, validators before state mutators:

1. `validate-handoff-schema.ts` — continuity and invariant phase order; `invalid-selection` maps to a blocking `handoff-invalid` diagnostic naming the extension id and findings (`.claude/hooks/validation/validate-handoff-schema.ts` `validateBlueprintContinuity`).
2. `validate-phase-sequence.ts` — the deep refactor: resolve one effective array at the top of the validation and thread it through requested-phase lookup, skill/scope matching (today a raw `extractFrontmatter(...).phases` read feeding the `Unknown scope` block), current-index calculation, and slot math via `computePhaseSlots` (`.claude/hooks/validation/validate-phase-sequence.ts` `validatePhaseSequence`; `.claude/hooks/infrastructure/phase-actor.ts` `computePhaseSlots`).
3. `enforcement/rules/phase-sequence.ts` and `enforcement/rules/checkpoint-gate.ts` — return a blocking rule result on `invalid-selection` *before* the surrounding try/catch can demote anything; never throw the failure through `rule.run` (`.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` `rule.run` catch).
4. `posttool-core.ts` (`loadBlueprintPhases`) and `hook-state-checkpoint.ts` — includes the approval-lane reorder: derive one effective array from a fresh snapshot → verify `gate.phase`/`gate.phaseIndex` against it → final-phase check and `advancePhase()` from that same array → only then delete the gate and sync `pending_checkpoint`; the resolution call sits outside the Git-signal catch (`.claude/hooks/infrastructure/hook-state-checkpoint.ts` `resolveCheckpointGate`, `advancePhase`).
5. `handoff-resolver.ts` — drafting and inputs loading; inserted-phase manifest `inputs` flow into drafted handoffs; failure surfaces and stops the draft (`.claude/hooks/infrastructure/handoff-resolver.ts` `draft`, `loadBlueprintPhaseInputs`).
6. `validate-parallel-execution.ts` — `invalid-selection` must not become `[]` through the `inferPhaseDefaultSubroutines` catch (`.claude/hooks/validation/validate-parallel-execution.ts` `inferPhaseDefaultSubroutines`).

Tests per seam, extending the existing homes (`test-handoff-schema-blueprint-variant.ts`, `test-phase-advancement.ts`, `test-checkpoint-gate.ts`, `test-checkpoint-gate-integration.ts`, `test-handoff-resolver.ts`, `test-parallel-execution-mandate.ts`), each asserting both the extension-phase pass case and the invalid-selection block case, plus baseline invariance with empty selection.

## Stage 3 — all-selectable static adapter

- Add the all-selectable entry point: selection = union of the blueprint's attach-point `extension_ids` in authored order, same composer, no workspace read. Swap `liveRoutingInputsFor` in `validate-producer-consumer-bindings.ts` to it (`.claude/hooks/validation/validate-producer-consumer-bindings.ts` `liveRoutingInputsFor`, `LIVE_BLUEPRINTS`). Contribution collisions stay with the existing merge verifier (`.claude/hooks/tests/test-extension-verify-gates.ts`).
- Tests: extend `test-producer-consumer-bindings.ts` — extension routes visible; result independent of any workspace state.

## Stage 4 — fixtures, docs, closure

- Enrich `fixture-extension-proof`: give `fixture-evidence-capture` a `scope` and `inputs`, make `fixture-evidence-review` `checkpoint: true` (or equivalent minimal enrichment satisfying scoped + checkpointed + input-bearing) (`.claude/extensions/fixture-extension-proof/extension.yaml` `phases`). Update the extension's coverage/doc surfaces if the verify gates require parity (`.claude/hooks/tests/test-extension-verify-gates.ts`).
- End-to-end fixture tests: blueprint-mode dispatch continuity, direct-mode scope dispatch (the seed's two exact reproductions), checkpoint gate on the inserted phase, advancement traversal, merge check at effective length.
- Docs: `extension-composition.md` §Non-Goals rewrite preserving derive-only; `docs/extensions.md` hook-parity note; `startup.md` §Context Recovery Protocol effective-sequence check; `reference-index.md` rows for `phase-actor.ts` and every touched consumer (`.claude/docs/reference-index.md`).
- Closure gate: repo inventory over `.claude/hooks/` asserting no production file consumes the file-only view for runtime phase reasoning — both `parseBlueprintPhases(` call sites outside the approved list (phase-actor internals, tests) and raw `frontmatter.phases`/`.phases` reads on blueprint frontmatter; encode it as a test so it keeps holding, following the existing scan-test precedent (`.claude/hooks/tests/scan-assertion-inventory.ts` naming precedent). Then `bun run hooks:typecheck` and `bun run hooks:verify`.

# Risks

1. **Approval-lane reorder regressions (highest).** `resolveCheckpointGate` mutates three surfaces (hook state, `state.md` pending block, `state.md` phase/index via `advancePhase`) and today tolerates phase-parse failure without losing the gate-clear (`.claude/hooks/infrastructure/hook-state-checkpoint.ts` `resolveCheckpointGate`). After the reorder, a resolution failure must leave the gate intact and state unadvanced — new behavior that needs explicit tests for: approve with valid selection (advances then clears), approve with invalid selection (blocks, gate intact, no partial writes), approve at the true final effective phase (merge enqueued exactly once).
2. **The two-lookup null exception can be misread as fail-open leakage.** I keep `getActivePhaseSkill`/`getCurrentPhaseActor` returning `null` on `invalid-selection` (their contract and their consumers' posture are gate-shaped, not verdict-shaped). If Codex or synthesis prefers strictness here, the alternative — a throwing variant or result-returning sibling — must first inventory those lookups' consumers; changing their return contract touches the user-phase gate and orchestrator-work validation beyond this issue's checklist (`.claude/hooks/infrastructure/phase-actor.ts` header).
3. **Baseline drift through normalization extraction.** Extracting `normalizePhase` must be provably behavior-neutral; `test-phase-actor.ts` plus baseline-invariance assertions (empty selection byte-equal to `parseBlueprintPhases`) are the oracle.
4. **`validate-phase-sequence.ts` refactor breadth.** Threading one array through four consumption points in a long validator invites subtle index drift; the direct-mode scope dispatch acceptance test is the behavioral backstop the planning brief already names.
5. **Fixture enrichment can trip existing verify gates.** The fixture participates in `framework:verify` extension gates; enrichment edits must keep `test-extension-verify-gates.ts` and `test-blueprint-extension-points.ts` green, adjusting coverage tables where the gates demand parity (`.claude/extensions/fixture-extension-proof/extension.yaml`; `.claude/workspaces/global/blueprints/fixture-extension-proof.md`).
6. **Windows path normalization in the closure inventory.** Registry paths are normalized to forward slashes (`.claude/hooks/infrastructure/extension-registry.ts` `normalizeRegistryPath`); the closure scan must match both separators or reuse existing scan-test helpers.

# Simpler Alternative

Collapse Stages 0–2 into one big-bang commit that lands the resolver and all consumer swaps together, relying on the final test sweep. Rejected: the tree is unverifiable mid-review (no seam-by-seam baseline-invariance evidence), a single regression forces a whole-issue bisect, and the approval-lane reorder — the one genuinely behavior-changing edit — gets buried in a mechanical migration diff instead of standing alone for review. The staged path costs a few more commits and buys per-seam reviewability, which is exactly what the planning brief's per-call-site audit demands.

# Checklist

- [ ] Stage 0: `normalizePhase` extraction (behavior-neutral), `parseExtensionPoints`, pure composer, discriminated result type with verbatim registry findings, selection fingerprint; `test-effective-phases.ts` for composition, ordering, and all three failure reasons.
- [ ] Stage 1: `parseEffectivePhases(blueprintName, snapshot?)` with single-read snapshot rule; internal adoption in `getActivePhaseSkill`/`getCurrentPhaseActor` (null on invalid-selection per their gate contract); `phaseSkillCache` key gains fingerprint; `test-phase-actor.ts` extensions.
- [ ] Stage 2, in order, one seam per commit, each with pass/block/baseline tests: `validate-handoff-schema.ts`; `validate-phase-sequence.ts` single-array refactor; `enforcement/rules/phase-sequence.ts` + `checkpoint-gate.ts` (blocking result before the catch); `posttool-core.ts` + `hook-state-checkpoint.ts` with approval-lane reorder (derive → verify → advance → clear; resolution outside the Git-signal catch); `handoff-resolver.ts`; `validate-parallel-execution.ts`.
- [ ] Stage 3: all-selectable adapter (union of attach-point `extension_ids`, same composer); `validate-producer-consumer-bindings.ts` swap; `test-producer-consumer-bindings.ts` extensions.
- [ ] Stage 4: fixture enrichment (scoped + checkpointed + input-bearing inserted phases) keeping extension verify gates green; end-to-end tests for both seed reproductions; docs (`extension-composition.md`, `docs/extensions.md`, `startup.md`, `reference-index.md`); closure inventory encoded as a scan test covering `parseBlueprintPhases` calls and raw `.phases` reads.
- [ ] Final: `bun run hooks:typecheck` and `bun run hooks:verify` green; baseline invariance asserted across every adopted consumer.

## Rebuttal Addendum

Written against Codex's independent implementation position only; Codex's rebuttal addendum was not read.

### Concession 1 — actor-lookup fail posture: Codex is right, I withdraw my Stage 1 exception

My position kept `getActivePhaseSkill`/`getCurrentPhaseActor` returning `null` on `invalid-selection` (flagged as my Risk 2). Codex's §3 changes both APIs to a discriminated resolution and makes the production callers block. Measured against the approved contract, Codex wins outright: the planning checklist's `phase-actor.ts` internal adoption item states "invalid-selection failure must not collapse into the broad null contract," and the acceptance criteria say an unresolvable non-empty selection "never yields `null`" at any adopted consumer (`issues` planning contract; live basis: the broad catch-to-null in `.claude/hooks/infrastructure/phase-actor.ts` `getActivePhaseSkill`/`getCurrentPhaseActor`). My exception was a divergence from the approved plan, not a defensible reading of it. I withdraw it and adopt Codex's discriminated-resolution API change.

The cost is also smaller than both of us assumed. Live grep this pass: `getActivePhaseSkill` has **zero production callers** — it is exported but consumed only by its own cache and by tests (`.claude/hooks/infrastructure/phase-actor.ts` `getActivePhaseSkill`; `.claude/hooks/tests/test-workspace-pathing-migration.ts` module-shape typing). `getCurrentPhaseActor` has exactly three production call sites: `user-phase-gate.ts:32` and `validate-orchestrator-work.ts:114,265`. So Codex's §3 wording ("their callers interpret null as permission to continue") is precisely true only for `getCurrentPhaseActor`; for `getActivePhaseSkill` the contract change is nearly free. Two follow-through items Codex's plan should absorb: the fail-open header comments in `phase-actor.ts` and `user-phase-gate.ts` (:14-15) document the null contract and must be rewritten with the API, and the structural module typings in `test-workspace-state-scoping.ts:54` and `test-workspace-pathing-migration.ts:143-144` hard-code the nullable shape and will need updating in the same commit (`.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts` header; `.claude/hooks/tests/test-workspace-state-scoping.ts`).

### Concession 2 — `userprompt-controls.ts` is a real gap in my position

Codex caught a consumer I missed. Live confirmation this pass: `userprompt-controls.ts` builds the `Checkpoint approved for "<phase>"; next phase may proceed.` context message *before* calling `resolveCheckpointGate({ action })` fire-and-forget, and emits it regardless of outcome (`.claude/hooks/userprompt/userprompt-controls.ts:131-148`). After the approval-lane reorder makes rejection-without-mutation possible, that lane would report success on a retained gate. Codex's typed checkpoint-resolution return plus conditional messaging is the correct closure of the reorder; I fold it into my Stage 2 item 4 as part of the same seam commit, since shipping the reorder without it creates a lying operator surface mid-migration.

### Correction — Codex's §3 framing of `validate-orchestrator-work.ts` needs one nuance

Codex says both actor checks must "block the relevant write instead of treating composition failure as a non-user phase." Directionally right, but note the live shape: `isOrchestratorAllowedPath` uses `getCurrentPhaseActor()` only inside the `/.spec/shared/business/` branch, where `null` currently means *allow* (`.claude/hooks/validation/validate-orchestrator-work.ts:113-119`). Blocking on `invalid-selection` there is plan-conformant, but the `unavailable` variant must keep allowing, or every non-blueprint session loses business-dir writes. The migration test for this seam needs all three variants asserted, not just the block case.

### Gap 1 — Codex has no durable closure gate

The planning checklist requires a closure gate: "targeted source inventory confirms no production file still consumes the file-only view … covering both `parseBlueprintPhases` calls and raw frontmatter `.phases` reads." Codex's §6 verifies per-seam behavior and docs but contains no closure item, so nothing prevents a future consumer from reintroducing a file-only read after this issue merges. My Stage 4 encodes the inventory as a scan test following the existing precedent (`.claude/hooks/tests/scan-assertion-inventory.ts` naming precedent); Codex's plan should adopt it. One-time manual inventory satisfies the letter of the checklist but not its purpose.

### Gap 2 — staging discipline

Codex's six workstreams match my stages in content and order, but nothing in its plan commits to a green tree between seams. Given that the whole issue exists because two views of the same sequence diverged, the migration itself must never create a third state where some consumers are migrated and the tree is red. One seam per commit with pass/block/baseline tests per seam (my Stage 2 shape) is the discipline I'd hold synthesis to; Codex's per-wave "run the narrow changed tests" is compatible but should be made explicit.

### Where we simply agree

Same resolver placement and layering, same discriminated result semantics, same validate-before-splice composer, same no-new-cache + fingerprinted `phaseSkillCache`, same approval-lane transactional order (Codex's six-step ordering in §4 and my derive → verify → advance → clear are the same sequence; Codex's "reject without changing `gate.status`/`resolvedAt`" phrasing is the sharper spec and should be the synthesis wording), same single-fixture-family enrichment, same existing-test-home strategy — and Codex's cited homes all exist on disk (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`, `test-parallel-with-phase-flow.ts` confirmed this pass). Codex's `advancePhase` refactor around a pre-resolved snapshot parameter is a cleaner realization of my Stage 2 item 4 and I adopt that shape too.

Net: adopt Codex's §3 API change and §4 typed-resolution/messaging closure; carry over from my position the closure scan test, the per-seam commit discipline, the three-variant test for `validate-orchestrator-work.ts`, and the header/test-typing follow-through the API change drags with it. No fork remains that needs an operator call.

## Addendum Log

- 2026-07-16: Scaffold created during seed import.
- 2026-07-16: Independent Claude implementation position written from the approved planning synthesis and live hook surfaces (phase-actor, extension-registry, fixture lane, test inventory).
- 2026-07-16: Rebuttal addendum round 1 written against Codex's independent implementation position; conceded the actor-lookup fail posture and the userprompt-controls gap, corrected the getActivePhaseSkill caller count, and raised the missing closure gate.
