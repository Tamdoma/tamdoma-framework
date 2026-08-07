# Position

Slot B (implementer) recommends one internal, order-aware provenance model shared by handoff drafting and handoff validation. The framework should continue requiring `verified_inputs`, path-security validation, and on-disk existence for ordinary path inputs; the only new proof should be that a missing path is the declared output of a strictly earlier selected subroutine.

Interview scan:

- Scope — `no material fuzz`. The operator-locked answer already on record requires provenance to be derived from earlier selected subroutines' `outputs_written`; it adds no frontmatter field and does not change manifest vocabulary.
- Decision triggers — `no material fuzz`. The operator-locked answer already on record keeps exact, ordered whole-phase subroutine dispatch and adds no partial-execution encoding.
- Acceptance criteria — `no material fuzz`. The operator-locked answer already on record requires every required path to trace either to a strictly earlier producer in the same phase or to an artifact that already exists from outside the phase.
- Non-goals — `no material fuzz`. Placeholder artifacts, advisory verification, orchestrator write authority, blueprint splitting, and sibling-issue merging are all expressly excluded.
- Risk/rollout posture — `no material fuzz`. The operator-locked answer already on record is to repair the contract, re-derive the live population, keep a standing assertion, and repair declarations only where that audit proves a defect.

## The fix has two runtime gates, not one

The planning brief correctly identifies the validator's loss of provenance: `resolveEffectiveInputManifest` flattens selected manifests, and `validatePathInput` then knows only a value and a manifest entry, so every missing ordinary path becomes a blocking error regardless of selected-subroutine order (`.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest`, `validatePathInput`).

However, a validator-only change would not make the canonical invoke path provenance-aware. Invoke-contract Step 2 runs `handoff-resolver.ts`, whose CLI loader reads only `selectedSubroutines[0]` when choosing the manifest; later subroutine requirements such as `findings_path` are therefore absent from the resolver's required-entry set (`.claude/hooks/infrastructure/handoff-resolver.ts` — `parseCliArgs`, `activeRequiredEntries`). When the resolver does recognize a path entry from an overlay, `resolveOverlayEntry` and `validateRemainingOverlayEntry` independently turn a missing file into `AMBIGUOUS` before Step 3 validation can apply any new provenance rule (`.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveOverlayEntry`, `validateRemainingOverlayEntry`). The drafting contract says the resolver is the manifest-backed Step 2 surface and Step 3 remains the verification owner, so both stages must agree on what counts as a resolvable intra-phase path (`.claude/workflow/orchestrator/handoff-drafting.md` — `ResolverReport`, `Precedence`; `.claude/workflow/orchestrator/invoke-contract.md` — `Step 3: Verify Inputs on Disk`).

The concrete SEO chain is valid declared wiring. `validation/spider-findings-ingest` declares `[deliverable_dir]/findings.json` in `outputs_written`, while the immediately following `validation/spider-findings-triage` requires `findings_path`, and the blueprint fixes that producer-before-consumer order (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — frontmatter `outputs_written`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — frontmatter `inputs.required`; `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — phase `seo-analysis`).

## Population correction

A fresh parse of all `.claude/workspaces/**/blueprints/*.md` frontmatter finds 13 blueprint files and 216 phases, but **39**, not 35, phases with two or more selected subroutines. The four omitted phases are `setup`, `narration-synthesis`, `composition`, and `publish` in `client-pitch-presentation`, so the live population spans six blueprints, not five (`.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` — phases `setup`, `narration-synthesis`, `composition`, `publish`). The planning brief's current 35-phase statement is therefore index drift against the shipped blueprint tree and should be corrected during synthesis (`.claude/docs/reference-index.md` — blueprint rows and `.claude/workspaces/` index coverage).

# Recommended Direction

1. **Preserve selected-manifest attribution internally.** Replace the first-manifest and flattened-manifest views with a shared loader that returns each active entry together with its selected subroutine id and index. This is runtime metadata only; `ManifestEntry`, subroutine frontmatter, and `skill-shape-contract.md` vocabulary stay unchanged. The natural reuse point is beside `loadSubroutineInputs`, which already owns subroutine manifest loading (`.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`; `.claude/hooks/types/contracts.ts` — `ManifestEntry`, `InputManifest`).

2. **Collect declared outputs once with producer attribution.** Extract the existing `validateSubroutineOutputParity` collection loop into a typed result containing producer subroutine id, producer index, substituted path, normalized path, and file/directory shape. Preserve its current malformed-frontmatter, invalid-path, and unresolved-placeholder diagnostics rather than creating a second parser (`.claude/hooks/validation/validate-handoff-schema.ts` — `validateSubroutineOutputParity`; `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineOutputsWrittenResult`, `substituteTemplateSegments`).

3. **Use one strict provenance predicate.** A missing `type: path` input is intra-phase verified only when path security succeeds and an output candidate from `producerIndex < consumerIndex` satisfies the input value. Reuse the existing file-equality and directory-containment semantics so declared directory outputs retain their established authority boundary; a same-index or later-index output is not a producer (`.claude/hooks/infrastructure/subroutine-registry.ts` — `outputPathSatisfiesDeclaredPath`, `declaredOutputShape`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validatePathInput`).

4. **Apply the predicate at both canonical gates.** The resolver must merge requirements from every selected subroutine, accept a missing overlay path only when the shared predicate proves an earlier producer, and report it as requiring provenance verification rather than filesystem verification. The validator must apply the same predicate to the attributed consumer entry before deciding whether absence is an error. `verified_inputs` remains mandatory and must still contain the key; its proof source is now either disk existence or validated intra-phase wiring (`.claude/hooks/infrastructure/handoff-resolver.ts` — `createDraftContext`, `resolveOverlayEntry`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validateVerifiedInputs`, `validateInputsAgainstManifest`).

5. **Keep all other gates intact.** Missing external paths, unresolved output templates, path traversal, omitted `verified_inputs`, a consumer before its producer, and partial blueprint subroutine arrays remain blocking. In particular, the exact-count and per-index blueprint checks should not change (`.claude/hooks/validation/validate-handoff-schema.ts` — blueprint phase subroutine-count check, `validatePathInput`, `validateVerifiedInputs`).

6. **Correct the operator contract.** Remove the false general warning that a missing input path may be a forward reference. Document two blocking/provenance cases instead: an ordinary absent path with no strictly earlier producer is an error; an absent path with proven earlier-subroutine wiring may be listed in `verified_inputs` without pre-creation (`.claude/workflow/orchestrator/handoff-schema.md` — `Warnings`, `Blocking errors`, `Input Verification (MANDATORY)`; `.claude/workflow/orchestrator/invoke-contract.md` — `Step 3: Verify Inputs on Disk`).

# Risks

1. **Key-only exemptions would weaken verification.** A set such as `producedKeys: Set<string>` cannot distinguish the same key declared by different selected subroutines and cannot enforce strict ordering. Provenance must stay attached to the consumer entry and compare concrete substituted paths.

2. **Validator-only repair leaves drafting inconsistent.** The resolver's first-selected-manifest behavior can omit later required inputs, while its own existence checks can still reject recognized missing paths. Acceptance must exercise the resolver-to-validator sequence, not only call `validateHandoffSchema` directly (`.claude/hooks/infrastructure/handoff-resolver.ts` — `parseCliArgs`, `resolveOverlayEntry`).

3. **Directory declarations are broader than file declarations.** Reusing directory containment is consistent with the framework's current declared-output authority, but the standing audit should identify every intra-phase proof that relies on a directory-shaped producer so broad declarations remain visible (`.claude/hooks/infrastructure/subroutine-registry.ts` — `outputPathSatisfiesDeclaredPath`).

4. **The live audit baseline is already stale in the brief.** A hard-coded expectation of 35 would omit four shipped pitch phases. The standing test must derive and name its inventory from the live blueprint tree while asserting the currently expected total of 39, so additions require an intentional expectation update.

5. **Template substitution errors must fail closed.** An unresolved `[placeholder]` must never become a fuzzy match or an existence bypass; the existing blocking diagnostic should remain the only outcome (`.claude/hooks/validation/validate-handoff-schema.ts` — `unresolvedTemplateKeys`, `validateSubroutineOutputParity`).

# Simpler Alternative

The smallest acceptable patch is not a new schema field and not a general forward-reference flag. It is one shared attributed-manifest/output model, one strict predicate, and two callers: resolver and validator. A validator-only `skipExistsForProducedPath` branch is smaller in line count but fails the canonical drafting contract and risks key-only overreach, so it does not meet the requested outcome.

# Checklist

- [ ] Add a typed internal selected-manifest representation carrying subroutine id and index; do not add fields to user-authored manifests.
- [ ] Make resolver drafting include required and active variant entries from all selected subroutines, with existing first-occurrence deduplication performed only after attribution has been retained.
- [ ] Extract declared-output candidate collection from the parity validator and preserve producer index, substituted path, normalized path, and shape.
- [ ] Define one pure strict-earlier provenance predicate using `outputPathSatisfiesDeclaredPath`.
- [ ] Keep path-security checks ahead of both disk and provenance acceptance.
- [ ] Keep `verified_inputs` mandatory for intra-phase-produced path keys.
- [ ] Update resolver missing-overlay behavior so a proven intra-phase path is resolved without an on-disk artifact, while an unproven missing path remains `AMBIGUOUS` or `MISSING` under the existing source rules.
- [ ] Update validator manifest-value checking so only the attributed consumer entry receives the intra-phase existence exemption.
- [ ] Add the real `seo-analysis` resolver-plus-validator regression with both subroutines, an existing crawl manifest and deliverable directory, `findings_path` absent on disk, and no fabricated `findings.json`.
- [ ] Add negative regressions for no declared producer, same/later producer, mismatched concrete output path, unresolved output placeholder, traversal, omitted `verified_inputs`, and partial blueprint subroutine selection.
- [ ] Preserve the existing cross-phase missing-path test and ordinary `type: path` existence behavior.
- [ ] Add a directory-shaped producer containment case and surface each such reliance in the blueprint-wide audit result.
- [ ] Parse all shipped blueprint phases in a standing test, assert the current inventory of 13 blueprints / 216 phases / 39 multi-subroutine phases across six blueprints, and require every multi-subroutine phase to admit a generated validator-valid handoff with only true external prerequisites materialized.
- [ ] Update `handoff-schema.md`, `invoke-contract.md`, `handoff-drafting.md`, and materially changed `.claude/docs/reference-index.md` rows.
- [ ] Run the focused resolver and subroutine-contract tests, `bun run hooks:typecheck`, and `bun run hooks:verify`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A and slot B agree on the core safety rule: derive provenance rather than adding a trusted frontmatter flag; preserve consumer-subroutine attribution; require a strictly earlier producer; compare concrete paths rather than output-key names; leave `verified_inputs` and exact whole-phase subroutine selection intact; and preserve the current cross-phase missing-path error. I also accept slot A's narrower **file-shaped exact-match** rule over my initial directory-containment recommendation. A directory declaration proves write authority over a subtree, but it does not prove that a particular required file will be created; accepting it as input provenance would make the new proof broader than the issue's “actually writes the path” acceptance language (`.claude/hooks/infrastructure/subroutine-registry.ts` — `declaredOutputShape`, `outputPathSatisfiesDeclaredPath`; `.claude/hooks/validation/validate-handoff-schema.ts` — `validatePathInput`).

Four corrections remain.

**1. “Change only the validator” is not sufficient for the canonical invoke path.** Slot A's A1-A4 repair the PreToolUse validator, but invoke-contract Step 2 first runs `handoff-resolver.ts`. Its CLI path selects only `loadSubroutineInputs(skillName, selectedSubroutines[0])`, so `findings_path`, declared only by the second selected subroutine, is absent from `activeRequiredEntries`; the resolver can report a draft as resolved without proving that later required input at all (`.claude/hooks/infrastructure/handoff-resolver.ts` — `parseCliArgs`, `activeRequiredEntries`, `draft`). If a path is recognized from a merged manifest or another route, both `resolveOverlayEntry` and `validateRemainingOverlayEntry` independently reject a missing file as ambiguous before validator admission (`.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveOverlayEntry`, `validateRemainingOverlayEntry`). The documented sequence identifies the resolver as Step 2's manifest-backed drafting surface and reserves filesystem proof for Step 3, so the synthesized scope must make resolver and validator consume the same attributed selection and provenance predicate (`.claude/workflow/orchestrator/handoff-drafting.md` — `ResolverReport`, `Precedence`; `.claude/workflow/orchestrator/invoke-contract.md` — `Step 3: Verify Inputs on Disk`). This changes observable behavior and remains a real synthesis fork if slot A does not adopt it.

The smallest DRY shape is a shared internal selected-manifest/output resolution helper beside the registry loaders, called by both surfaces. That changes registry implementation but not `ManifestEntry`, frontmatter, or `skill-shape-contract.md` vocabulary (`.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`, `loadSubroutineOutputsWrittenResult`; `.claude/hooks/types/contracts.ts` — `ManifestEntry`, `InputManifest`).

**2. The live population is 39, not 35.** A complete current parse finds the same 13 blueprint files and 216 phases, but the five website/SEO blueprints contribute 35 multi-subroutine phases and `client-pitch-presentation` contributes four more: `setup`, `narration-synthesis`, `composition`, and `publish`. The standing assertion must therefore cover 39 phases across six blueprints (`.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` — phases `setup`, `narration-synthesis`, `composition`, `publish`; `.claude/docs/reference-index.md` — `.claude/workspaces/pitch/` and technical SEO blueprint rows). This is a factual correction, not a policy fork.

**3. `deliverable_dir` does not need a new exemption for the requested end-to-end case.** The immediately preceding crawl contract requires `seo/<site-slug>/latest.json`, a timestamped manifest, and raw exports to exist, and the integration creates the local site crawl root with `mkdir(..., { recursive: true })` before fetching artifacts (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — `C2. Verify Crawl Outputs`; `integrations/seo-spider/shared.ts` — `executeCrawlAndFetch`). A legitimate `seo-analysis` fixture should retain those real prior-phase artifacts and omit only `findings.json`, exactly as the user outcome states. Reclassifying `deliverable_dir` as `workspace-artifact-root` would weaken a different input contract and should not enter this issue.

**4. The existing producer-consumer binding scan is a parser reuse candidate, not the semantic owner of this audit.** It is hard-coded to three website blueprints and validates skill-level `produces[].consumers` against consumer skill manifests and blueprint input maps; it does not load selected subroutine `inputs`, `outputs_written`, or order (`.claude/hooks/validation/validate-producer-consumer-bindings.ts` — `LIVE_BLUEPRINTS`, `producerBindingsFromRegistry`, `scanLiveProducerConsumerBindings`). Reusing `phase-actor` parsing is sensible, but overloading this validator would mix cross-skill registry routing with intra-phase subroutine path provenance. The standing 39-phase audit belongs with the handoff-schema subroutine contract tests or in one focused test module that calls the same shared provenance helper (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`; `.claude/hooks/tests/test-producer-consumer-bindings.ts` — live scan test).

Slot A's checksum warning and sibling-issue coordination should be retained. `checksums.json` currently pins every likely edited hook surface, including the validator, resolver, and registry, so checksum refresh and `hooks:verify` are explicit implementation steps (`.claude/hooks/checksums.json` — `validation/validate-handoff-schema.ts`, `infrastructure/handoff-resolver.ts`, `infrastructure/subroutine-registry.ts`). Slot A's output-key fallback should be rejected by synthesis for the reason slot A gives: matching `findings_path` by name proves vocabulary alignment, not that the concrete consumer path is written.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07 — Initial independent planning position written from the planning brief and current live surfaces. Found a missing canonical drafting surface: `handoff-resolver.ts` reads only the first selected subroutine manifest and independently rejects recognized missing overlay paths.
- 2026-08-07 — Re-derived the live blueprint population as 13 blueprint files, 216 phases, and 39 phases with two or more subroutines across six blueprints; the brief's 35/five count omits four `client-pitch-presentation` phases.
- 2026-08-07 — Rebuttal round 1: accepted slot A's file-only exact-path restriction; retained the resolver/validator shared-provenance requirement; corrected the population to 39; confirmed the prior crawl legitimately materializes `deliverable_dir`; and rejected overloading the skill-level producer-consumer binding scan.
