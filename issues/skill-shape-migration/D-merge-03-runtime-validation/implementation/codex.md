# Position

Codex recommends executing issue 03 as a plural-first migration, not as a patch on the legacy singular `handoff.subroutine` path. The implementation should make one runtime shape authoritative:

```text
handoff.subroutines?: string[]

non-empty array  -> exact ordered targets, all entries validated
omitted or []    -> delegated whole-skill/local planning path
```

The current live tree is mid-bridge. The public contract and examples already describe plural `subroutines`, while the hook stack still has direct singular readers and mirror writers in the validator, resolver, library injection, context embedding, and shared promotion. The safest implementation is to add one centralized reader first, migrate every named consumer to that reader, then remove singular compatibility after a repo-wide grep gate proves there are no live singular dependencies left.

This should stay a runtime-validation issue. It should not migrate skill content, invent fallback target selection, add state-ledger semantics, or make Direct Mode handoffs name subroutines.

# Recommended Direction

Implement in this order.

1. Add the centralized target reader in `.claude/hooks/infrastructure/subroutine-registry.ts`.

The reader should return the ordered target array from `handoff.subroutines` and be the only bridge that folds legacy `handoff.subroutine` plus `handoff.inputs.subroutine` during the migration window. It should report deprecation warnings while singular is accepted. Every consumer in this issue should call this reader instead of interpreting the handoff shape locally.

Keep the bridge narrow:

```text
plural non-empty wins as the canonical target list
legacy singular maps to a one-entry list during the bridge
empty or omitted plural means delegated execution
legacy mirror disagreement blocks during the bridge
```

After all consumers and tests are plural-aware, remove the singular branch, the mirror semantics, and the resolver's singular output.

2. Migrate `.claude/hooks/validation/validate-handoff-schema.ts`.

The validator should perform per-entry checks for every non-empty target:

- exact shape `^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$`;
- no duplicates in the array;
- file exists under `.claude/skills/<skill>/subroutines/<partition>/<name>.md`;
- skill existence remains checked before subroutine existence;
- manifest/input validation uses the first selected target only, preserving current precedence.

Blueprint continuity should be enforced in the same validation path or a tightly-adjacent helper. The runtime rule is four branches:

- phase non-empty and handoff non-empty: arrays must be identical in length, order, and content;
- phase non-empty and handoff empty/omitted: block;
- phase empty/omitted and handoff non-empty: block;
- phase empty/omitted and handoff empty/omitted: pass.

Resolve the phase by `(phase.name, phase.scope)` so repeated skill names in one blueprint do not collide. If a blueprint resolves but the handoff phase does not, block rather than falling open. Direct Mode skips continuity but still validates any explicit target entries.

3. Migrate the runtime consumers in the same issue.

`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` currently selects one singular target. Replace that with plural union semantics:

- `legacy_full` plus non-empty `subroutines` blocks;
- conditional skills with non-empty targets load `always` plus the union of every `targets.subroutines[entry]`;
- uncovered entries block with all missing targets listed;
- omitted/empty targets continue to use `targets.full`;
- `libraries.force_load` remains additive after target selection.

`.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` currently checks one canonical singular value. It should trigger unit-spec embed validation when any selected target starts with `units/`.

`.claude/hooks/infrastructure/shared-promotion.ts` currently derives ownership from one singular subroutine. It should evaluate all selected entries: one ownership wins, agreeing ownerships win, disagreeing ownerships block with the conflicting entries named, and no subroutine ownership falls through to the existing explicit handoff, skill manifest, and default chain.

`.claude/hooks/infrastructure/handoff-resolver.ts` should add plural `--subroutines <partition/name>[,<partition/name>...]`, preserve order, write `draftHandoff.subroutines`, and stop writing `inputs.subroutine`. Keep legacy `--subroutine` only for the bridge, mapped to a one-element array, then remove it in cleanup.

4. Update schemas and docs only where they still contradict the synthesized contract.

`.claude/schemas/blueprint.schema.yaml` still describes phase `subroutines` as an unordered selectable catalog. Change that description to optional ordered execution targets. Update resolver CLI docs in `handoff-drafting.md`, `input-resolution.md`, and `invoke-contract.md` when the resolver behavior changes. Remove the `handoff-schema.md` Compatibility subsection during cleanup, not before the bridge is complete.

5. Add static catalog verification outside per-spawn runtime.

The per-handoff validator should validate explicit handoff entries, not parse every skill catalog on each spawn. The advertised-catalog check belongs in `bun run framework:verify` or the existing contracts verification path. It should inspect parseable `## Subroutines` tables only, validate entry shape and file existence under the same skill, and skip unstructured prose as audit-deferred.

# Risks

1. Mixed readers create split-brain runtime behavior.

If one hook reads plural and another still reads singular, the same handoff can pass schema validation but receive the wrong libraries, ownership, or unit embed enforcement. The centralized reader and same-issue consumer migration are the main risk control.

2. Direct Mode can be accidentally tightened.

Omitted or empty `subroutines` must remain valid in Direct Mode. The validator should only block Direct Mode when explicit entries are malformed, duplicated, or missing files.

3. Blueprint continuity can fall open on lookup failures.

The continuity rule only has value if a blueprint-mode handoff that claims a phase is compared to the right phase. Matching by name alone risks collisions; failing to find the phase must block when the blueprint is otherwise available.

4. Library injection can silently under-load context.

Plural targets need a deterministic union. First-entry-wins would make later ordered targets execute without their required libraries. Missing conditional target coverage should block, not fall back to full.

5. Cleanup can strand legacy docs or tests.

The singular bridge should end inside this issue, but only after the grep gate and test migration. Removing singular before updating resolver docs and tests would make the implementation look clean while leaving operators with stale commands.

# Simpler Alternative

The smaller patch would only add plural per-entry checks to `validate-handoff-schema.ts` and leave resolver, library injection, context embed, and shared promotion for later. Codex does not recommend that path because the issue's purpose is enforceable runtime targeting, and those consumers change what actually gets loaded, checked, promoted, and written for a targeted spawn.

A safe simplification is to keep helper names and error-code strings local-style rather than over-specifying them. The behavior, target surfaces, cleanup gate, and verification coverage should remain mandatory.

# Checklist

- [ ] Add the centralized plural target reader in `.claude/hooks/infrastructure/subroutine-registry.ts`.
- [ ] Fold `handoff.subroutine` and `handoff.inputs.subroutine` only inside that helper during the bridge.
- [ ] Emit deprecation warnings for singular bridge use.
- [ ] Migrate `validate-handoff-schema.ts` to the centralized reader.
- [ ] Enforce lowercase kebab-case `<partition>/<name>` per target.
- [ ] Block duplicate target entries.
- [ ] Validate each target file under the selected skill.
- [ ] Preserve first-target manifest precedence for input validation.
- [ ] Add blueprint continuity using `(phase.name, phase.scope)` resolution.
- [ ] Block phase/handoff target mismatches by cardinality, order, and content.
- [ ] Block blueprint-mode handoffs that manufacture targets for phases with omitted/empty target arrays.
- [ ] Block blueprint-mode handoffs that omit targets when the phase has a non-empty target array.
- [ ] Preserve delegated Blueprint phases where both phase and handoff omit/empty targets.
- [ ] Preserve Direct Mode omitted/empty targets.
- [ ] Migrate `library-injection.ts` to plural target union semantics.
- [ ] Block `legacy_full` skills when non-empty subroutines are selected.
- [ ] Block conditional skills when any selected target lacks context-loading coverage.
- [ ] Preserve `force_load` as additive after target resolution.
- [ ] Migrate `context-embed.ts` to trigger on `units/*` in any selected entry.
- [ ] Migrate `shared-promotion.ts` to evaluate ownership across all selected entries and block conflicts.
- [ ] Migrate `handoff-resolver.ts` to plural ordered `--subroutines`.
- [ ] Stop writing `inputs.subroutine` from the resolver.
- [ ] Keep legacy `--subroutine` only for the bridge, then remove it.
- [ ] Update `blueprint.schema.yaml` description from unordered catalog wording to ordered target wording.
- [ ] Update resolver-facing docs when CLI behavior changes.
- [ ] Remove the `handoff-schema.md` Compatibility subsection during cleanup.
- [ ] Add targeted tests for invalid shapes, duplicates, missing files, Direct Mode omitted/empty targets, Direct Mode explicit targets, all four continuity branches, phase scope disambiguation, and phase-not-in-blueprint blocking.
- [ ] Add targeted tests for plural library union, uncovered target blocking, `legacy_full + plural` blocking, `units/*` in every array position, and shared-promotion ownership agreement/conflict.
- [ ] Add resolver tests for plural ordered targets and bridge legacy singular behavior.
- [ ] Add post-cleanup tests that legacy singular fields block.
- [ ] Add static catalog verification for parseable `## Subroutines` tables.
- [ ] Run `rg "handoff\\.subroutine\\b" .claude` and `rg "inputs\\.subroutine\\b" .claude` before cleanup removal.
- [ ] Run targeted hook tests.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Update `issues/skill-shape-migration/README.md` only when durable issue state, done evidence, dependency status, guardrail ownership, or migration status changes.

## Rebuttal Addendum

Claude's independent position is useful and should materially improve the implementation brief. I accept three corrections outright:

1. `validate-parallel-execution.ts` is another live singular consumer and must be included in the migration sweep.
2. `manifest-enforcement.ts` should be audited under the same grep-driven singular cleanup because it reads `inputs.subroutine` today.
3. Blueprint phase parsing is already structurally plural; the schema work is mainly semantic correction, per-item pattern enforcement, and docs alignment rather than adding a new phase field.

Those points strengthen the existing direction rather than changing it. The final synthesis should expand "named runtime consumers" from the five planning surfaces to "all live singular consumers found by the grep gate," with `validate-parallel-execution.ts` and `manifest-enforcement.ts` called out explicitly. It should also preserve the central-reader-first sequence, since Claude correctly identifies that the current `getCanonicalSubroutineId` logic already exists privately in `validate-handoff-schema.ts` and is duplicated elsewhere.

The main disagreement is Claude's proposed multi-entry input-manifest rule. The planning synthesis says to resolve manifest inputs from the first entry, preserving current `loadSubroutineInputs` precedence, and to let later entries' frontmatter be consumed by the surfaces that actually need per-entry metadata. Claude proposes a new pairwise-identical-manifest rule with fallback to the parent skill manifest when entries differ. That is extra behavior, extra comparison logic, and a new silent semantic fallback in the most sensitive validator path. It also risks hiding a bad ordered target set by falling back to broader parent inputs instead of making the target contract explicit.

Codex recommends keeping the simpler inherited rule: first selected target controls handoff input-manifest validation for issue 03. If multi-entry target combinations later need a formal combined-input model, that should be a separate contract decision, not invented as part of runtime validation cleanup.

The second disagreement is around `validate-parallel-execution.ts`. Claude's first-pass "partition-uniformity" rule blocks mixed partitions, then its own risk section carves back legitimate `prep/*` plus `units/*` ordered flows. That is a sign the rule is not stable enough for this issue. Issue 03 should migrate parallel validation to read plural targets and preserve existing single-target behavior, but it should avoid adding a new cross-entry partition policy unless the current parallel contract already requires it. The implementation brief should say: migrate the file away from singular reads, validate each explicit entry through the shared reader, preserve existing batch/unit checks for applicable entries, and add only the smallest tests needed to prove plural handoffs do not bypass existing enforcement.

I also disagree with putting a new CI grep failure into the final cleanup before the migration has removed every live singular reference. The grep gate is correct, but it should be a cleanup prerequisite and verification command during issue 03, not a permanent failing verify rule until the repo is actually clean. After cleanup, `framework:verify` or `contracts:verify` can own the no-live-singular check.

Net: synthesis should adopt Claude's broadened live-consumer audit and stronger grounding in the existing parser, keep Codex's simpler first-target manifest rule, avoid the proposed partition-uniformity policy, and phrase the grep gate as an end-of-issue cleanup gate that may become a verify check after singular removal.

## Rebuttal-of-Rebuttal Addendum

Claude's rebuttal is correct against Codex's original stale singular framing, but that target is no longer the live Codex position. The current Codex implementation position already rejects singular `phase.subroutine`, treats plural `subroutines` as ordered execution targets, preserves multi-entry enforcement in issue 03, and names the same runtime consumers Claude wants migrated. Those parts should be considered resolved convergence, not live disagreement.

The useful synthesis work is therefore narrower:

1. Adopt Claude's live-code audit. The final execution brief should explicitly include `validate-parallel-execution.ts` and audit `manifest-enforcement.ts` alongside `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and `handoff-resolver.ts`. The implementation should define the migration surface as every live singular reader found by the grep gate, with those files named up front.
2. Adopt Claude's parser correction. `parseBlueprintPhases` already carries plural arrays, so implementation should update schema semantics, per-item pattern validation, docs, tests, and continuity logic rather than inventing a new phase field.
3. Adopt Codex's first-target input-manifest rule. Claude's pairwise-identical manifest comparison is a new contract, not just an implementation detail. It adds deep-equality behavior and a fallback that can hide divergent target requirements under the parent skill manifest. The synthesized plan should keep the planning decision: first selected entry controls handoff input-manifest validation for issue 03; later entries feed the consumers that need per-entry metadata.
4. Avoid Claude's new partition-uniformity rule. `validate-parallel-execution.ts` must stop reading singular fields and must not let plural handoffs bypass existing batch/unit checks. But blocking mixed partitions is a new orchestration policy, and Claude's own risk section shows it needs carve-outs for legitimate ordered `prep/*` plus `units/*` flows. The safer issue-03 contract is migration plus preservation of existing enforcement, not a fresh cross-entry partition rule.
5. Treat the grep gate as sequencing, then verification. During the bridge, grep necessarily finds the centralized helper and deprecation tests. Cleanup should first make the live tree clean, then wire the no-live-singular check into `framework:verify` or `contracts:verify`. A failing permanent CI rule before cleanup is phrased backward.

On two points, Claude should simply win in synthesis: Codex's actionable error-message shape is worth adopting for every per-entry validation failure, and Codex's three-layer mental model is a good explanatory wrapper around Claude's ordered steps. But the implementation contract should stay small where the planning phase already chose a simpler rule. Issue 03 is about making plural targets enforceable end to end, not about designing combined manifest semantics or new parallel partition policy.

## Addendum Log

- 2026-04-26: Added Codex rebuttal-of-rebuttal. Codex treats Claude's rebuttal against the old singular position as resolved convergence, accepts the expanded live-consumer/parser corrections, and preserves the first-target manifest rule while rejecting new partition-uniformity semantics.
- 2026-04-26: Added Codex implementation rebuttal. Codex accepts Claude's expanded live-consumer audit and parser/schema corrections, but rejects the pairwise multi-entry manifest rule and new partition-uniformity policy as extra contract behavior beyond issue 03.
- 2026-04-26: Rewrote Codex's independent implementation position from the synthesized plural-first planning contract. Reset rebuttal addendum to pending because the independent position materially changed.
- Initial Codex implementation position created with the umbrella.
- 2026-04-25: Contract reversal notice from issue 01 recorded that singular `handoff.subroutine` was replaced by optional ordered plural `handoff.subroutines`; this rewrite incorporates that reversal as the main implementation position.
