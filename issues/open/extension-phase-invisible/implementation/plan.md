# Implementation Brief

Status: Approved — execution-ready.

## Inherited Intent Snapshot

- Requested change: Implement the approved planning decision — `parseEffectivePhases()` composition in `.claude/hooks/infrastructure/phase-actor.ts` with adoption at every production consumer of the file-only phase view — as a staged, per-seam migration that keeps the repo green throughout.
- Execution outcome sought: A selected extension's spawned phases dispatch through the canonical blueprint-mode lane; invalid selections block loudly at every adopted consumer; extension-free walks behave byte-identically to today.
- Why this implementation matters now: The first spawned extension phase (`journey-strategy-distill`) is hard-blocked in production; every day the workaround (scope demoted into `inputs.scope`) strips exactly the sequencing protection extension phases need.
- Constraints and exclusions: Inherited verbatim from `planning/plan.md` — derive-only composition, no persisted sequence, no selection-flow change, no new cache, no consumer-repo change, v1 insert-or-skip semantics.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Operator approval of this synthesis advances the issue to `I-ready`; `implement-issue` executes this brief.

## Implementation Scope

Everything in the planning Detailed Checklist, executed as six ordered stages (Stage 0–5 below). Surfaces touched: `phase-actor.ts` (resolver home), the four transitive verdict consumers (`user-phase-gate.ts`, `validate-orchestrator-work.ts`, `posttool-task.ts`, `userprompt-controls.ts`), the eight direct consumers named by planning, `fixture-extension-proof` (manifest + blueprint), the hook test suite including `package.json` `hooks:selftest` registration, and the four documentation surfaces.

## Non-Goals

- No behavior change for `unavailable` context: missing state, non-blueprint mode, and unreadable blueprint keep today's fail-open outcomes at every consumer (including `/.spec/shared/business/` write allowance in `validate-orchestrator-work.ts`).
- No second fixture family; no new broad integration harness; no unregistered proof.
- No policy expansion beyond invalid-selection blocking: gates that allow today keep allowing in all non-invalid states.
- Everything under planning Non-Goals (no persisted sequence, no selection-flow change, no schema change, no new cache, no consumer-repo edits).

## Deliverables

- Typed phase-resolution pipeline in `phase-actor.ts`: shared `normalizePhase`, `extension_points` parsing, one pure composer, discriminated resolution (`resolved` with ordered-selection fingerprint | `unavailable` | `invalid-selection` with per-id failures carrying registry findings verbatim).
- Snapshot-first API: one typed workspace-state frontmatter parser; a runtime resolver that **requires** the parsed snapshot (blueprint identity taken from the snapshot, not a caller argument); a separate convenience reader that reads state once and delegates, for read-only call sites; an all-selectable adapter deriving its ordered id list from the blueprint's attach-point allowlists.
- Discriminated actor APIs: `getActivePhaseSkill()`/`getCurrentPhaseActor()` expose the resolution; `unavailable` preserves today's null-equivalent behavior; invalid selection blocks at `user-phase-gate.ts` and both `validate-orchestrator-work.ts` actor decisions.
- Migrated direct consumers per planning: `validate-handoff-schema.ts`, `validate-phase-sequence.ts` (single-array refactor including the raw `.phases` read), `enforcement/rules/phase-sequence.ts`, `enforcement/rules/checkpoint-gate.ts`, `posttool-core.ts` + `posttool-task.ts`, `hook-state-checkpoint.ts` (transactional approval reorder + typed resolution result), `userprompt-controls.ts` (outcome-conditional messaging), `handoff-resolver.ts`, `validate-parallel-execution.ts`, `validate-producer-consumer-bindings.ts` (all-selectable adapter, composition failures carried separately from `BindingViolation`).
- `phaseSkillCache` key extended with the ordered selection fingerprint.
- Enriched `fixture-extension-proof` (scoped, checkpointed, input-bearing inserted phases) landing before the seams that prove against it.
- Registered proof: every new or extended test file present in `hooks:selftest`; a registered closure test asserting no production file consumes the file-only view for runtime phase reasoning.
- Doc updates: `extension-composition.md` §Non-Goals, `docs/extensions.md`, `startup.md` §Context Recovery Protocol, `reference-index.md` rows.

## Judge Synthesis

Both consultants converged on the architecture (resolver layering in `phase-actor.ts`, validate-before-splice pure composer, discriminated result, no new cache + fingerprinted `phaseSkillCache`, transactional checkpoint approval, single fixture family, blast-radius consumer ordering). Six forks opened across the round; all resolved on evidence.

- **Actor-lookup fail posture** — Codex wins; Claude conceded in rebuttal. Claude's independent position returned `null` from the actor lookups on invalid selection; that collapses an explicitly-selected-but-broken composition into the permission-shaped `null` that `user-phase-gate.ts:35` and `validate-orchestrator-work.ts:114-118` treat as allow, and it violates the planning checklist line "invalid-selection failure must not collapse into the broad null contract." Cost verified low: `getActivePhaseSkill` has zero production callers; `getCurrentPhaseActor` has exactly three call sites across the two files. Follow-through absorbed from Claude's rebuttal: `unavailable` must keep allowing business-dir writes; fail-open header comments in `phase-actor.ts` and `user-phase-gate.ts` rewritten with the API; structural module typings in `test-workspace-state-scoping.ts:54` and `test-workspace-pathing-migration.ts:143-144` updated in the same commit.
- **Transitive caller closure** — Codex wins. `posttool-task.ts` (warning catch around progression) and `userprompt-controls.ts` (builds "Checkpoint approved… next phase may proceed" before the fire-and-forget `resolveCheckpointGate` call, `userprompt-controls.ts:131-148`, confirmed live) join the migration list explicitly; Claude conceded both.
- **Resolver API shape** — Codex wins. `parseEffectivePhases(blueprintName, snapshot?)` is a two-mode function whose signature cannot enforce the single-snapshot rule and can pair a caller-supplied blueprint name with a snapshot naming another blueprint. Merged shape: mandatory-snapshot resolver (blueprint identity from the snapshot) + separate read-once convenience function; state-mutating lanes must call the snapshot form and pass the resolved array downward.
- **Test registration** — Codex wins; verified live this pass. Three homes Claude named (`test-checkpoint-gate.ts`, `test-checkpoint-gate-integration.ts`, `test-handoff-schema-blueprint-variant.ts`) are absent from `package.json#hooks:selftest`, and `scan-assertion-inventory.ts` self-describes as support-only and unchained, so it is not precedent for a blocking scan. Rule adopted: every new or extended proof either lives in an already-registered owner test or its file is added to `hooks:selftest` in the same commit.
- **Fixture enrichment timing** — Codex wins. The live fixture's inserted phases carry no `scope`, no `inputs`, no checkpoint; deferring enrichment to the final stage would force earlier seam tests to miss those behaviors or invent a second fixture lane. Enrichment moves to Stage 0.
- **Closure gate** — Claude wins. Codex's independent position had no durable closure item; the planning checklist requires one covering both `parseBlueprintPhases` calls and raw frontmatter `.phases` reads. Merged with Codex's registration rule: the inventory is encoded as a `test-*` file registered in `hooks:selftest` (not a `scan-*` support instrument), tolerant of both path-separator styles.

Also merged: Claude's one-seam-per-commit green-tree discipline (Codex accepted the staged frame; per-wave testing hardens into per-seam); Codex's sharper approval-lane spec ("reject without changing `gate.status`, `resolvedAt`, hook state, `pending_checkpoint`, workspace phase, or Git signals") becomes the normative wording; Codex's `advancePhase` refactor around a pre-resolved snapshot/array; Codex's static-scan detail that composition failures ride a separate collection because `BindingViolation` requires producer fields (confirmed live, `validate-producer-consumer-bindings.ts:31-39`).

## Risks

1. **Approval-lane reorder (highest).** `resolveCheckpointGate` today clears the gate and `pending_checkpoint` before parsing phases and advancing. After the reorder, rejection must be a no-op on all six mutation surfaces (gate status, `resolvedAt`, hook state, `pending_checkpoint`, workspace phase, Git signals). Tests assert byte-stable gate/workspace state on failure, correct advance-then-clear on success, and exactly-once merge enqueue at the true final effective phase.
2. **Actor API migration.** Three production call sites plus header contracts plus structural test typings; the `unavailable` branch must keep every current allow decision or non-blueprint sessions regress (three-variant tests at each caller: resolved / unavailable / invalid-selection).
3. **Normalization-extraction drift.** `normalizePhase` extraction must be behavior-neutral; oracle is empty-selection byte-equality with `parseBlueprintPhases` output plus existing `test-phase-actor.ts` suite.
4. **`validate-phase-sequence.ts` refactor breadth.** One array threaded through four consumption points; behavioral backstop is the direct-mode scope dispatch acceptance test.
5. **Fixture enrichment vs verify gates.** Enrichment must keep `test-extension-verify-gates.ts` and `test-blueprint-extension-points.ts` green; adjust coverage surfaces where gates demand parity.
6. **Registration drift.** A green local test that `hooks:verify` never runs is silent non-proof; each stage's exit criterion includes its tests running under `bun run hooks:selftest`.
7. **Windows path separators** in the closure test; match both or reuse existing normalization helpers.

## Ordered Execution Structure

One seam per commit; repo green (typecheck + registered tests) after every stage.

- [x] **Stage 0 — contract types, pure composer, fixture enrichment.**
  - Extract `normalizePhase` from `parseBlueprintPhases` (behavior-neutral); parse `extension_points` from the same frontmatter read; route extension phases through `normalizePhase` (do not trust `coercePhase`'s looser coercions shape-for-shape).
  - Pure composer: validate selected ids (state order for failure reporting; every failure accumulated) then splice (attach-point order, allowlist order across extensions, manifest order within one); empty selection returns the parsed baseline unchanged.
  - Discriminated resolution: `resolved` (phases + ordered-selection fingerprint) | `unavailable` (existing fail-open cases only) | `invalid-selection` (blueprint, per-id `not-offered` / `not-in-registry` / `invalid-manifest`, registry findings verbatim).
  - Enrich `fixture-extension-proof`: inserted `scope` + `inputs` on `fixture-evidence-capture`, `checkpoint: true` on `fixture-evidence-review` (or equivalent minimal enrichment), keeping extension verify gates green.
  - New `test-effective-phases.ts` covering composition, ordering, empty-selection equality, all failure reasons, `extension_points` parsing — **registered in `hooks:selftest` in the same commit**.
- [x] **Stage 1 — snapshot API, actor adoption, cache.**
  - Typed workspace-state frontmatter parser (parses the YAML `selected_extension_ids` list via `extractFrontmatter`; regex line-scans cannot read it); mandatory-snapshot runtime resolver (blueprint identity from the snapshot); separate read-once convenience function for read-only call sites.
  - `getActivePhaseSkill`/`getCurrentPhaseActor` expose the discriminated resolution; `unavailable` preserves null-equivalent outcomes; rewrite fail-open header comments; extend `phaseSkillCache` key with the selection fingerprint.
  - Migrate the actor callers in the same stage: `user-phase-gate.ts` blocks spawns on invalid selection; both `validate-orchestrator-work.ts` decisions block the write on invalid selection while `unavailable` keeps allowing; update structural typings in `test-workspace-state-scoping.ts` / `test-workspace-pathing-migration.ts`.
  - Extend `test-phase-actor.ts` (inserted phase at effective index; fail-closed name check retained; cache fingerprint across selection change) and `test-user-phase-gate.ts` (three-variant).
- [x] **Stage 2 — blocking validators.**
  1. `validate-handoff-schema.ts` — continuity + invariant phase order; invalid selection → blocking `handoff-invalid` diagnostic. Proof in registered homes (`test-validate-handoff-schema-invariants.ts`, `test-handoff-schema-subroutine-contracts.ts`) or newly registered file.
  2. `validate-phase-sequence.ts` — resolve one effective array per validation; thread through requested-phase lookup, skill/scope matching (the raw `extractFrontmatter(...).phases` read), current-index calculation, slot math; invalid selection → blocking `PhaseValidationResult`, never the success-shaped "Could not load blueprint phases" exits.
  3. `enforcement/rules/phase-sequence.ts` + `checkpoint-gate.ts` — blocking rule result as data before the demoting catches; never thrown.
- [x] **Stage 3 — state mutators and their verdict consumers.**
  - Refactor `advancePhase` around an internal operation accepting the parsed snapshot + resolved array; public form reads/resolves once and delegates.
  - Reorder `resolveCheckpointGate('approve')`: read state once and resolve → reject invalid-selection with zero mutation → verify `gate.blueprint`/`gate.phaseIndex`/`gate.phase` against the resolved array → final-phase detection and advancement from that same array → clear gate and sync `pending_checkpoint` → Git signals in the existing non-fatal catch. Return a typed resolution result.
  - `userprompt-controls.ts` branches on that result; "Checkpoint approved" context and `checkpoint-resolved` INFO emit only for the resolved variant.
  - `posttool-core.ts` `loadBlueprintPhases` carries the resolution; `posttool-task.ts` handles invalid selection as data (blocked disposition) before its warning catch.
  - Proof in registered homes: `test-phase-advancement.ts` (state-mutation and gate-retained-on-failure cases); checkpoint coverage added there or via newly registered checkpoint test files.
- [x] **Stage 4 — remaining consumers.**
  - `handoff-resolver.ts` — effective array for invariant `phaseOrder` and inserted-phase `inputs`; invalid selection stops drafting with an explicit diagnostic, not the empty-array fallback (`test-handoff-resolver.ts`).
  - `validate-parallel-execution.ts` — memoized single snapshot into the resolver; invalid selection must not become `[]` through the `inferPhaseDefaultSubroutines` catch (`test-parallel-execution-mandate.ts`, `test-parallel-with-phase-flow.ts`).
  - `validate-producer-consumer-bindings.ts` — all-selectable adapter (union of attach-point `extension_ids`, authored order, first-occurrence dedupe) for `liveRoutingInputsFor`; composition failures in a separate collection from `BindingViolation`; scan asserts both empty (`test-producer-consumer-bindings.ts`).
- [ ] **Stage 5 — end-to-end proof, closure, docs.**
  - End-to-end fixture tests for the seed's two reproductions: blueprint-mode dispatch continuity and direct-mode `scope` dispatch of an inserted phase; checkpoint hold/approve on the inserted phase; advancement traversal; merge at effective length; baseline invariance with empty selection on a real blueprint.
  - Registered closure test: inventory over `.claude/hooks/` production sources asserting no file-only consumption for runtime phase reasoning — `parseBlueprintPhases(` calls outside the approved list and raw frontmatter `.phases` reads; both path-separator styles.
  - Docs: `extension-composition.md` §Non-Goals (preserve derive-only), `docs/extensions.md` hook-parity seam, `startup.md` §Context Recovery Protocol effective-sequence check, `reference-index.md` rows for `phase-actor.ts` and every touched consumer.
  - Final: `bun run hooks:typecheck` passes; `bun run hooks:verify` reaches only the five reproduced baseline `test-merge-docs-scripts.ts` failures recorded below.

## Review Addendum

QA verdict: issue-scoped implementation is ready for `C-ready` review. No critical, high, medium, or low implementation findings remain after the QA fixes. The full verification chain is not green only because of the reproduced, untouched `test-merge-docs-scripts.ts` baseline defect; this does not block issue readiness and must remain outside this issue's scope.

- Resolved medium findings: checkpoint approval now verifies the fresh snapshot index as well as blueprint/phase; public advancement reads state once; Task and Skill posttool mutation reuse one parsed snapshot, effective array, and state content through advancement; focused tests cover inserted handoff continuity/inputs, invalid selection across the migrated validator/resolver/parallel lanes, stale-gate no-mutation, and true-final merge exactly once.
- Resolved low findings: the unused orchestrator path wrapper was removed; legacy non-invalid rule catch posture was restored; the closure scan detects the prior indirect frontmatter pattern, excludes only the canonical parser owner, normalizes Windows paths, and guards posttool single-snapshot use.
- Inspection-backed parallel conclusion: the live inserted fixture skill has no `unit_execution` lane, so a valid inserted-metadata behavior test would not enter parallel default inference. The invalid-selection test proves that parallel inference consumes the effective resolver, and source inspection confirms a resolved phase's `subroutines` feed the existing inference branch.
- Quality evidence reproduced: TypeScript AST spans and McCabe rules confirm `getActivePhaseSkill` 36 lines/12, `resolveCheckpointGate` 72/14, `advancePhaseFromSnapshot` 39/10, `processProgression` 115/26, `posttool-task.main` 180/45, and `validatePhaseSequence` 186/43. The advisory threshold exceedances remain correctly recorded below and do not require scope-expanding refactors.

### Quality Self-Check

Assessed inventory from `git status --short` and `git diff --numstat`: production TypeScript in `.claude/hooks/infrastructure/{phase-actor.ts,hook-state-checkpoint.ts,hook-state.ts,handoff-resolver.ts}`, `.claude/hooks/infrastructure/enforcement/rules/{checkpoint-gate.ts,phase-sequence.ts,user-phase-gate.ts}`, `.claude/hooks/{posttool/posttool-core.ts,posttool/posttool-skill.ts,posttool/posttool-task.ts,userprompt/userprompt-controls.ts}`, and `.claude/hooks/validation/{validate-handoff-schema.ts,validate-orchestrator-work.ts,validate-parallel-execution.ts,validate-phase-sequence.ts,validate-producer-consumer-bindings.ts}`; tests in `.claude/hooks/tests/{test-effective-phases.ts,test-effective-phase-closure.ts,test-handoff-resolver.ts,test-handoff-schema-subroutine-contracts.ts,test-phase-actor.ts,test-phase-advancement.ts,test-producer-consumer-bindings.ts,test-user-phase-gate.ts,test-workspace-pathing-migration.ts,test-workspace-state-scoping.ts}`; Agent Markdown in `.claude/docs/{extensions.md,reference-index.md}`, `.claude/extensions/fixture-extension-proof/extension.md`, and `.claude/workflow/orchestrator/{extension-composition.md,startup.md}`; YAML/JSON config in `.claude/extensions/fixture-extension-proof/extension.yaml` and `package.json`. The created dependency relationship is one canonical effective-phase resolver feeding every runtime consumer; the created clone-control relationship is the registered closure scan preventing a second file-only phase path.

Measurement methods were `git diff --numstat`, physical line spans from `rg -n "^(export )?(async )?function |^function "`, manual McCabe decision-point counts using the advisory sidecar rules, `rg` reference searches for every new exported resolver/result symbol, `git diff --check`, and the registered test/typecheck commands. TypeScript used the Tier-1 bands; Markdown used the Agent Markdown band; YAML/JSON received proportional Tier-1 review. CSS, HTML/accessibility, web-performance, and Python dimensions are not applicable because the diff contains none of those surfaces.

- AQ-COMPLEXITY-01 — medium — Complexity — `getActivePhaseSkill` measured 12 (base 1; three simple `if` branches; cache `if` plus two `&&`; phase-validity `if` plus three `||` and one `&&`) and `resolveCheckpointGate` measured 14 (base 1; eight `if`/`catch` decisions plus four short-circuit operators) versus the McCabe/NIST 10 advisory band; the smallest optional remedy is to extract current-phase selection and approval preparation, but both remain cohesive contract seams and no automatic advisory refactor was made.
- AQ-FUNCTION-SIZE-01 — medium — Function size — changed functions `validatePhaseSequence` (186 physical lines), `posttool-task.main` (180), `processProgression` (115), and `posttool-skill.main` (92) exceed the 50-line advisory threshold; these were already oversized and this contract threaded one resolution through them. The smallest remedy is follow-up extraction of their validation/progression branches without creating a second phase-resolution path.
- AQ-FUNCTION-SIZE-02 — low — Function size — `resolveCheckpointGate` is 72 physical lines versus the 50-line advisory threshold; the smallest remedy is the same focused extraction described above.
- AQ-SIGNATURE-01 — low — Signature width — pure `composeEffectivePhases` declares five required parameters versus the three-parameter advisory band; they are the complete independent composition inputs and avoid hidden I/O. The smallest remedy would be one typed composition-input object if the operator promotes this advisory.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume is unavailable and a line-count proxy is forbidden; the smallest optional analyzer is a TypeScript code-metrics tool that reports Halstead Volume, cyclomatic complexity, and LOC for the changed functions.
- AQ-DRY-01 — low — Duplication — exact changed-line duplicate density was not measured because `jscpd` is not installed; manual diff and symbol-reference review found no new qualifying 100-token/10-line clone family or re-inlined single-source constant. The smallest optional analyzer is `jscpd` scoped to the changed TypeScript files.
- AQ-DEAD-CODE-01 — low — Dead code — `rg` reference inventory found consumers or contract tests for every new exported resolver, snapshot result, advancement operation, result type, and test file; the superseded `isOrchestratorAllowedPath` wrapper was removed during QA, and zero unused new files or dependencies remain. A smallest optional corroborating analyzer is Knip or `ts-prune`.
- AQ-NESTING-01 — low — Nesting — manual inspection of the newly introduced control-flow branches found maximum lexical depth 4, meeting the threshold; the existing larger host functions were not represented as newly clean.
- AQ-CHURN-01 — low — Churn/elegance — the diff centralizes phase normalization/composition, removes production file-only consumers, adds no dependency, and the closure test guards against re-duplication; no single-call-site abstraction or information-free comment was introduced. The large `phase-actor.ts` reshaping is contract-required consolidation rather than surrounding refactor.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — changed authored guides are 83–194 lines and preserve heading structure; the 619-line `reference-index.md` is a pre-existing catalog intentionally consumed by targeted lookup and has a contents map. The new rows were spot-checked against live symbols and no cross-file contradiction was found.
- AQ-EXECUTION-01 — low — Execution speed — no timing budget is declared. Targeted effective-phase tests completed in under one second in this environment; qualitative hot-loop review found one registry read per effective-sequence resolution and no unbounded nested recomputation. A future budget should time repeated actor/gate resolution against a representative registry.
- AQ-VERIFICATION-01 — low — Verification — `hooks:typecheck`, the 10-case effective-phase suite, the 3-case closure/single-snapshot suite, the 9-case advancement suite, all changed owner suites, hook syntax, runtime overhead, parity, library loading, mojibake, and image-prop wiring pass; `hooks:selftest`/`hooks:verify` stop at five untouched `test-merge-docs-scripts.ts` classifier failures caused by missing `deliverableProof`, reproduced identically in the base checkout with no issue diff on that surface. The smallest remedy belongs to that separate baseline defect and is outside this issue's explicit scope.

## Regression Checklist

- [x] Empty/absent selection: byte-identical behavior to today across every adopted consumer (baseline-invariance tests per seam plus real-blueprint end-to-end).
- [x] `unavailable` context: every current fail-open outcome preserved — actor lookups, user-phase gate allow, business-dir write allow, handoff/phase-sequence early returns.
- [x] Invalid non-empty selection: blocks at every adopted consumer with structured context; never `null`, `[]`, warning, baseline sequence, or false success message.
- [x] Checkpoint approval failure: gate status, `resolvedAt`, hook state, `pending_checkpoint`, workspace phase, and Git signals all unchanged.
- [x] Checkpoint approval success: advance from the effective array, then clear; merge enqueued exactly once at true final effective phase.
- [x] `phaseSkillCache`: fresh composition served across a legal pre-attach selection change; key includes fingerprint.
- [x] Existing suites stay green each stage: `test-phase-actor.ts`, `test-phase-advancement.ts`, `test-user-phase-gate.ts`, `test-handoff-resolver.ts`, `test-producer-consumer-bindings.ts`, `test-extension-verify-gates.ts`, `test-blueprint-extension-points.ts`, `test-extension-selection-flow.ts`, `test-workspace-pathing-migration.ts`, `test-workspace-state-scoping.ts`.
- [x] Every new/extended test file runs under `bun run hooks:selftest` (registration checked per stage).

## Rollout Notes

Framework-only change; consumer repos pick it up on framework update. The invalid-selection posture is new blocking behavior: a workspace with a broken selected manifest goes from silently wrong to loudly blocked — expected and approved in planning. No migration of `current_phase_index` (effective-sequence semantics, planning-locked). No cleanup residue expected beyond the docs alignment in Stage 5.

## Done Means

A consumer repo that selects a phase-contributing extension dispatches that extension's spawned phases through the canonical blueprint-mode lane; invalid selections block loudly everywhere with actionable context; extension-free walks are regression-proven unchanged; every proof runs under `hooks:verify`; the closure test keeps future consumers off the file-only view.

## Grounding Anchors

- `.claude/hooks/infrastructure/phase-actor.ts` - resolver home; `parseBlueprintPhases` normalization, actor lookups' regex state reads and null contract, `phaseSkillCache` key shape.
- `.claude/hooks/infrastructure/extension-registry.ts` - `readExtensionRegistry` extensions/findings split; `coercePhase` loose coercions requiring the shared normalizer.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` - `resolveCheckpointGate` clear-before-advance ordering this brief reverses; `advancePhase` refactor target.
- `.claude/hooks/userprompt/userprompt-controls.ts` - fire-and-forget approval call with pre-built success message (confirmed live at :131-148).
- `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts` - permission-shaped null handling and fail-open header (confirmed live at :14-15, :35).
- `.claude/hooks/validation/validate-orchestrator-work.ts` - `isOrchestratorAllowedPath` null-allows business-dir writes (confirmed live at :113-119).
- `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/posttool/posttool-task.ts` - `loadBlueprintPhases` and the warning catch that must not demote invalid selection.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `validate-phase-sequence.ts`, `validate-parallel-execution.ts`, `validate-producer-consumer-bindings.ts` - direct consumer seams; `BindingViolation` producer-field shape (confirmed live at :31-39).
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`, `checkpoint-gate.ts` - blocking-before-catch seams.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - drafting and inputs loading seam.
- `package.json` - `hooks:selftest` registered test list (confirmed live: checkpoint-gate and handoff-schema-blueprint-variant tests absent), `hooks:verify` chain.
- `.claude/hooks/tests/scan-assertion-inventory.ts` - self-declared support-only, unchained (confirmed live at header) — why the closure gate is a registered `test-*` file instead.
- `.claude/extensions/fixture-extension-proof/extension.yaml`, `.claude/workspaces/global/blueprints/fixture-extension-proof.md` - fixture lane requiring enrichment.
- `.claude/workflow/orchestrator/extension-composition.md` - derivation spec the composer implements; §Non-Goals doc target.
- `.claude/workflow/orchestrator/startup.md` - Context Recovery Protocol doc target.
- `.claude/docs/reference-index.md` - rows to update for touched owners.

## Doc/Code Tensions

- Claude's independent position named `test-checkpoint-gate.ts`, `test-checkpoint-gate-integration.ts`, and `test-handoff-schema-blueprint-variant.ts` as extension homes; live `package.json#hooks:selftest` does not run them. Resolution: proof goes to registered homes or the files are registered in the same commit (adopted as a per-stage exit criterion).
- Claude's independent position cited `scan-assertion-inventory.ts` as scan-test precedent; its live header declares it a support-only instrument not chained into any package script. Resolution: the closure gate is a registered `test-*` file.
- Codex's rebuttal described `getActivePhaseSkill` callers as interpreting null as permission; live grep shows it has zero production callers — only `getCurrentPhaseActor` has (three sites). Direction unaffected; cost lower than argued.
- Planning-inherited tensions (extension-composition §Non-Goals, startup Resume Gate, seed undercount) remain tracked in `planning/plan.md` and are fixed by Stage 5.
- Stage 5 live confirmation: `extension-composition.md`, `docs/extensions.md`, and startup Resume Gate now agree with the mandatory-snapshot effective-sequence API, and the touched `reference-index.md` rows describe the live consumer behavior. No new documentation/code divergence was found.
- The required full verification chain currently exposes five pre-existing `test-merge-docs-scripts.ts` failures (`input.deliverableProof` absent); the same failures reproduce from the base checkout and the issue diff does not touch that classifier or its tests. This remains an external verification constraint, not permission to broaden this issue.

## Addendum Log

- 2026-07-16: Scaffold created during seed import.
- 2026-07-16: Implementation synthesis — merged both independent positions plus one rebuttal round each; six forks resolved on evidence (actor fail posture, transitive caller closure, mandatory-snapshot API, test registration, fixture timing → Codex; closure gate → Claude); staged execution structure finalized.
- 2026-07-16: Implementation quality self-check recorded across all 33 changed/new files; issue-specific verification passed and the full-chain baseline failure was reproduced outside the worktree.
- 2026-07-16: QA reviewer pass resolved checkpoint-index, single-snapshot advancement, posttool propagation, closure durability, and proof gaps; all regression checklist items verified, with only the unrelated reproduced merge-docs baseline failure left external.
