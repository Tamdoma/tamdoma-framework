# Planning Brief

Seed: `issues/open/intra-phase-dependency-undispatchable.md`

Status: Planning synthesized and approved by the operator on 2026-08-07. Decisions D1-D10 are active and inherited by implementation planning.

## User Intent Snapshot

**Requested change** — Make a blueprint phase able to declare a producer subroutine and its consumer subroutine together and still be dispatchable, by giving handoff input verification a notion of provenance instead of an unconditional "file already exists on disk" precondition.

**Outcome sought** — `technical-seo-audit` phase `seo-analysis` dispatches in blueprint mode carrying both `validation/spider-findings-ingest` and `validation/spider-findings-triage`, with no pre-created `findings.json` anywhere on disk, and no relaxation of the existence guarantee for inputs that genuinely must pre-exist.

**Why this matters now** — The phase is undispatchable by every legal encoding, so the only remaining moves are deviation (fall back to direct mode) or fabrication (pre-create an empty `findings.json` at the exact path the consumer reads). Fabrication is the dangerous one: it converts a loud missing-artifact failure into a silent empty-result success. The seed records that the run's orchestrator and two workers each independently declined to self-grant write permission, which is the right call and also evidence that the framework is manufacturing the pressure to self-grant.

**Constraints and exclusions** — Do not make `verified_inputs` existence checks advisory. Do not pre-create placeholder artifacts, in framework code or by convention. Do not relax the orchestrator-write guard (`.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/pretool/declared-output-window.ts`); it behaved correctly. Do not rewrite affected blueprints to split producer and consumer into separate phases. Two sibling issues (`unit-execution-mandate-overreach`, `output-declaration-unrepresentable`) block other phases of this same blueprint through different contracts — plan them together, do not merge them.

**Decision trigger** — Planning is complete when both consultants agree on: (a) how intra-phase provenance is expressed and where it is checked, (b) whether staged dispatch of a multi-subroutine phase stays forbidden, and (c) how far the fix's audit and regression coverage reaches across the at-risk shipped phases. All three are settled below.

## Scope

Named live surfaces this issue touches or reads.

Validator core (the three interlocking rules):

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - `validatePathInput` (L730-745) — rule 2. Unconditionally errors with `Input path "<key>" references non-existent file: <value>` when `fs.existsSync(resolveRepoPathField(value))` is false. There is no warning-severity branch for this condition anywhere in the file. The `path_class === 'workspace-artifact-root'` branch (L734-736) is the only existing exemption.
  - `validateVerifiedInputs` / `enforceEntry` (L877-958) and `requiresVerification` (L837-839) — rule 1. Every `type: path` or `source: deliverable` manifest entry must be listed in `verified_inputs`, so omission is not an escape from rule 2.
  - Blueprint subroutine-count check (L225-245) — rule 3. `subroutines length mismatch: blueprint phase declares N, handoff carries M` plus per-index equality, so staged dispatch of a declared phase is refused.
  - `resolveEffectiveInputManifest` (L1106-1126) — the mechanical root cause. It flattens every selected subroutine's `required`/`optional`/`variants`/`one_of` into one merged manifest, discarding which subroutine declared which input and in what order.
  - `validateSubroutineOutputParity` (L261-342) — existing primitive that already walks selected subroutines in declared order, loads each one's `outputs_written`, substitutes `[placeholder]` segments, rejects unresolved placeholders, normalizes, classifies shape, and tags each candidate with its owning subroutine (L303).
  - `validateInputsAgainstManifest` (L823-827) and `manifestInputsToValidate` (L695-709) — the call path that applies `MANIFEST_VALUE_VALIDATORS.path` to required entries.

Drafting surface (the second canonical gate, found during consultation):

- `.claude/hooks/infrastructure/handoff-resolver.ts`
  - `parseCliArgs` (L966-967) — loads the manifest from `selectedSubroutines[0]` only.
  - `activeRequiredEntries` (L126) and `draft` (L872-902) — the required-entry set built from that single manifest.
  - `resolveOverlayEntry` (L677-700) and `validateRemainingOverlayEntry` (L816-842) — both reject a recognized missing `type: path` overlay value as `AMBIGUOUS`.
  - `applyRemainingOverlayInputs` (L844-855) — writes an overlay value into the draft unchecked when the key is absent from `manifestEntriesByKey` (L671).

Shared registry primitives:

- `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`, `loadSubroutineOutputsWrittenResult`, `substituteTemplateSegments`, `declaredOutputShape` (L52-54), `normalizeDeclaredOutputPath` (L56-58), `outputPathSatisfiesDeclaredPath` (L60-75).
- `.claude/hooks/types/contracts.ts` — `ManifestEntry`, `InputManifest`.

Escape-hatch surfaces (read-only context; explicitly not to be changed):

- `.claude/hooks/pretool/declared-output-window.ts` — `buildDeclaredOutputAuthority` / `openDeclaredOutputAuthority` (L24, L49-85). Write authority derives only from `outputs.log_path`, `outputs.deliverable_path`, `outputs.deliverable_dir`, and the narrow qualified `run_path` root.
- `.claude/hooks/pretool/pretool-agent.ts` — opens that window on Agent dispatch, which is the circularity: the write authority needed to satisfy the precondition is granted only by the dispatch the precondition blocks.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the orchestrator-write guard.

Contract and documentation surfaces:

- `.claude/workflow/orchestrator/handoff-schema.md` — `## Warnings` table (L164) and `**Blocking errors:**` table (L171-174); `### Input Verification (MANDATORY)` (L182-193).
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 2 (resolver drafting) and Step 3 (`Verify Inputs on Disk`).
- `.claude/workflow/orchestrator/handoff-drafting.md` — `ResolverReport`, `Precedence`.
- `.claude/workflow/skill-shape-contract.md` — subroutine frontmatter contract, including the declared-output shape convention.
- `.claude/workflow/patterns.md` and `.claude/workflow/orchestrator/parallel.md` — the prep/unit/finalize staging model this issue's failure contradicts.
- `.claude/docs/reference-index.md` — rows for every added or materially re-described file.

Confirmed failing pair and its blueprint:

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — required `manifest_path`, `site_slug`, `deliverable_dir`; `outputs_written: "[deliverable_dir]/findings.json"` (ownership `shared`); output key `findings_path`.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — required `findings_path` (`type: path`, "Path to findings.json produced by spider-findings-ingest"), `site_slug`, `deliverable_dir`; `outputs_written: "[deliverable_dir]"` and `"[deliverable_dir]/remediation-plan.md"`.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — phase `seo-analysis` (L18-24) declares exactly those two subroutines in that order.

Population at risk (re-derived independently by both consultants, figures reconciled):

- **13 blueprint files, 216 phases, 39 phases declaring two or more subroutines, across six blueprints**: `advertising-landing-page` (9), `client-pitch-presentation` (4), `technical-seo-audit` (1), `ecommerce-website` (8), `local-business-website` (9), `national-brand-website` (8). The seed's "35 across five" figure omitted `client-pitch-presentation`, which is the only blueprint using the inline-array `subroutines: [a, b]` form.

## Non-Goals

- Making `verified_inputs` existence checks advisory or downgrading the cross-phase existence error to a warning.
- Introducing placeholder or stub artifacts at consumer read paths, in framework code, fixture setup, or documented convention.
- Changing `validate-orchestrator-work.ts` or `declared-output-window.ts` write authority.
- Splitting `seo-analysis` (or any affected phase) into two blueprint phases to dodge the contract.
- Merging this issue with `unit-execution-mandate-overreach` or `output-declaration-unrepresentable`.
- Adding a general orchestrator override or acknowledged-failure path to handoff validation.
- Adding a subroutine frontmatter field to declare provenance (superseded by D1).
- Reclassifying `deliverable_dir` as `path_class: workspace-artifact-root` (superseded by D8).
- Extending `validate-producer-consumer-bindings.ts` to own the intra-phase audit (superseded by D7).

## Deliverables

- A shared attributed selection model in `validate-handoff-schema.ts` that preserves, for every active manifest entry, the index of the subroutine that declared it.
- A shared declared-output candidate collector extracted from `validateSubroutineOutputParity`, preserving producer subroutine id, producer index, substituted path, normalized path, and shape.
- One pure provenance predicate consumed by both the validator and the resolver.
- Preserved blocking behavior for path inputs with no strictly-earlier intra-phase producer.
- `handoff-schema.md`, `invoke-contract.md`, and `handoff-drafting.md` corrected so documented severities and stage ownership match validator and resolver behavior.
- The declared-output shape convention (trailing slash = directory) stated explicitly in `skill-shape-contract.md`.
- Regression fixtures covering the full positive and negative matrix in `## Detailed Checklist`.
- A standing blueprint-wide assertion that every shipped multi-subroutine phase admits a legal handoff encoding, plus a named inventory expectation.
- `.claude/docs/reference-index.md` rows for every added or materially re-described file.

## Inputs Reviewed

- `issues/open/intra-phase-dependency-undispatchable.md` (seed report).
- `planning/a.md` — slot A independent position and rebuttal round 1.
- `planning/b.md` — slot B independent position and rebuttal round 1.
- The live surfaces enumerated under `## Scope`, opened across the import, position, rebuttal, and synthesis passes.
- `integrations/seo-spider/shared.ts` — `executeCrawlAndFetch`, `writeLatestPointer`.
- `.claude/hooks/checksums.json` — pins for the three hook surfaces this issue edits.
- `.claude/docs/reference-index.md` (partial: skills section, lines 1-156; hooks and workflow rows not read).

## Findings

**The validator cannot tell a forward reference from a precondition because it throws that information away.** `resolveEffectiveInputManifest` flattens all selected subroutines' manifests into one undifferentiated list, so by the time `validatePathInput` runs it knows only a key and a value. The information is not missing from the framework — `validateSubroutineOutputParity` already preserves exactly the attribution a provenance check needs, in declared order, on the output side. The framework discards it on the input side only.

**There are two canonical gates, not one, and the second one currently under-blocks.** `handoff-resolver.ts` is the manifest-backed drafting surface for invoke-contract Step 2. Its CLI path loads only `selectedSubroutines[0]`'s manifest, so `findings_path` — declared by the second subroutine — is never in the resolver's required-entry set. Supplied as an overlay value it misses `manifestEntriesByKey` and is written into the draft unchecked. The `AMBIGUOUS` branches fire only for path entries the first subroutine declares. This has a sharp consequence: merging all selected manifests, on its own, converts today's silent pass into a new block. Manifest merging and the provenance predicate are one indivisible change.

**Directory-shaped declared outputs are rarer and narrower than the brief assumed.** `declaredOutputShape` classifies on a trailing slash alone. `"[deliverable_dir]"` has none, so triage's directory declaration is treated as a file path matching only by exact equality. Repo-wide, exactly five declarations end in a slash, and none of them sits in a multi-subroutine phase, so directory containment is unexercised by any intra-phase proof today. That makes the choice a pure policy call with no live cost either way — and it exposes a trap: adding one character to a declaration would silently widen provenance authority across a whole phase.

**Output-key matching is not a viable proof.** Both consultants converged on rejecting it. A key set cannot distinguish the same key declared by two selected subroutines, cannot express ordering, and proves vocabulary alignment rather than that the concrete consumer path is written — which is precisely the silent-empty-artifact failure the seed is about.

**`deliverable_dir` at-dispatch existence is unresolved.** Both subroutines require it as `type: path` with no `path_class`, so existence is enforced. The crawl integration creates `seo/<site-slug>/crawls` recursively (`integrations/seo-spider/shared.ts` — `executeCrawlAndFetch`), and the preceding crawl phase's verification contract requires `latest.json`, a timestamped manifest, and raw exports. Whether the concrete `deliverable_dir` value for `seo-analysis` is inside that created tree was not established by either consultant. This is an evidence gap, not a disagreement, and it gates acceptance criterion 1 independently of the provenance fix.

**The existing producer-consumer binding scan is a parser reuse candidate only.** `validate-producer-consumer-bindings.ts` is hard-coded to three website blueprints and validates skill-level `produces[].consumers` against consumer skill manifests; it does not load selected subroutine inputs, `outputs_written`, or order. Overloading it would mix cross-skill registry routing with intra-phase path provenance.

## Judge Synthesis

Both consultants reached the same core rule independently and then cross-conceded on the one place they differed, which makes the merged decision unusually well-evidenced rather than a split.

On the **provenance predicate**, slot A initially argued file-shaped exact equality and slot B argued reuse of `outputPathSatisfiesDeclaredPath` including directory containment. In rebuttal they swapped: slot A conceded containment for consistency with declared-output write authority; slot B conceded file-only because a directory declaration proves authority over a subtree, not that a particular file will be created. Judged on evidence rather than on who moved, slot B's rebuttal argument wins. The issue's own acceptance language is that the producer *actually writes the path*; containment proves something weaker. Slot A's consistency argument would matter if refusing containment cost something live, and slot A's own finding establishes that it costs nothing: zero directory-shaped declarations sit in a multi-subroutine phase. Narrower rule, no live cost, closer to the stated intent — file-shaped exact equality, with the trailing-slash trap documented rather than exploited.

On **resolver scope**, slot B found a surface slot A missed and slot A adopted it, so this is not a fork. Slot A's correction to slot B's mechanism is nonetheless load-bearing and is promoted into the decision: the resolver currently under-blocks rather than over-blocks the failing input, so merging manifests without the predicate would regress the exact phase this issue unblocks. That sequencing constraint is a decision, not an implementation note.

On **helper placement**, slot B proposed the registry, slot A proposed exporting from `resolveEffectiveInputManifest`. Both flagged it minor. Judged on host-codebase fit: `subroutine-registry.ts` today loads one subroutine's declarations, and merge-plus-attribution across a selection is a resolution concern. The predicate itself, however, is pure and belongs where its inputs are defined. The merged decision splits them along that seam rather than picking a side wholesale.

On the **audit home**, slot B's evidence defeats slot A's tentative suggestion outright. On the **population**, slot B was right and slot A's parser was defective; slot A conceded and re-derived independently. On **`deliverable_dir`**, slot A raised it and slot B answered with evidence that this synthesis pass found inconclusive — so it survives as a named pre-implementation gate rather than as a settled claim in either direction.

## Decision

**D1 — Provenance is derived by the validator, never declared by an author.** Intra-phase provenance is computed from earlier selected subroutines' declared `outputs_written`. No new subroutine frontmatter field, no change to `skill-shape-contract.md` manifest vocabulary, no change to `ManifestEntry` or `InputManifest`. (Operator-locked; carried forward.)

**D2 — The provenance predicate is: strictly-earlier producer index AND exact normalized path equality against a file-shaped declared output.** A candidate whose `declaredOutputShape` is `directory` does not satisfy any input, including descendants. A candidate declared by the consumer's own subroutine or a later one does not satisfy. Both conditions are required; neither alone is sufficient. Path security runs first and is unchanged.

**D3 — Attribution is preserved through selection, and the declared-output collector is extracted, with each piece placed where its concern lives.** The attributed selected-manifest resolution stays in `validate-handoff-schema.ts` alongside `resolveEffectiveInputManifest` and is exported for the resolver to import. The declared-output candidate collector is extracted from `validateSubroutineOutputParity` preserving producer subroutine id, producer index, substituted path, normalized path, and shape, and keeps its existing malformed-frontmatter, invalid-path, and unresolved-placeholder diagnostics. The predicate itself is a pure function over those two structures. No second parser is created.

**D4 — Resolver and validator adopt the attributed selection and the predicate in one indivisible change.** The resolver must merge required and active variant entries from every selected subroutine, retaining attribution before its existing first-occurrence deduplication, and must accept a missing overlay path only when the shared predicate proves a strictly-earlier file-shaped producer, reporting it as provenance-verified rather than filesystem-verified. Merging manifests without the predicate is forbidden as a standalone step: it converts today's silent pass-through into a new `AMBIGUOUS` block on `seo-analysis`. The plan must also record that the resolver is a CLI drafting surface whose status the orchestrator is contractually obliged to honor, not a PreToolUse hook denial.

**D5 — Rules 1 and 3 are untouched; only the proof source for the existence check widens.** `requiresVerification`, `enforceEntry`, and `verified_inputs` semantics do not change — the consumer still lists `findings_path`. The blueprint exact-count and per-index checks do not change and no partial-execution encoding is added. (Operator-locked; carried forward.) An unresolved `[placeholder]` fails closed and never degrades into a fuzzy match or an existence bypass.

**D6 — Documentation repair covers four surfaces.** `handoff-schema.md`: delete the false general forward-reference warning row and replace it with the two real cases — an absent path with no strictly-earlier file-shaped producer is a blocking error; an absent path with proven intra-phase wiring may appear in `verified_inputs` without pre-creation. `invoke-contract.md` Step 3 and `handoff-drafting.md`: state that both stages consume the same attributed selection and predicate. `skill-shape-contract.md`: state the trailing-slash-means-directory convention explicitly, because it is currently a silent one-character authority switch.

**D7 — The standing audit lives in a focused handoff-schema subroutine-contract test and asserts a property, with the inventory as a separate expectation.** The blocking assertion is that every shipped multi-subroutine phase admits a validator-valid handoff with only true external prerequisites materialized and no fabricated artifacts. The inventory expectation — 13 blueprint files, 216 phases, 39 multi-subroutine phases across the six named blueprints — is a separate named row so a legitimate blueprint addition fails on the expectation rather than on the property. The audit must additionally enumerate every intra-phase proof relying on a directory-shaped producer; under D2 that list must be empty, and a non-empty list is a finding. `validate-producer-consumer-bindings.ts` is a parsing reuse candidate only and does not become the semantic owner.

**D8 — `deliverable_dir` at-dispatch existence is a named pre-implementation verification gate.** Before implementation planning closes, establish the concrete `deliverable_dir` value used by `seo-analysis` and whether it exists on disk at dispatch given the preceding crawl phase. No `path_class` reclassification is made in this issue; that would weaken a different input contract. If the directory does not exist at dispatch, that is a separate defect recorded as a follow-up seed, and acceptance criterion 1 is evaluated against the real prior-phase artifacts rather than a fixture that pre-creates them.

**D9 — Audit-driven repair is bounded to declaration corrections.** Repair is limited to subroutine `outputs_written` and input-key corrections that make an existing declared wiring truthful. No blueprint `phases:` block is edited. Any phase needing a structural change is logged as a follow-up issue. (Operator-locked reach; carried forward.)

**D10 — Output-key identity matching is rejected outright.** It does not appear in the implementation plan, including as a fallback.

## Dependencies

- Sibling issues `unit-execution-mandate-overreach` and `output-declaration-unrepresentable` block other phases of `technical-seo-audit`. This issue does not depend on them mechanically, but all three touch the dispatch path and the `outputs_written` vocabulary. Both briefs must be read before implementation synthesis and every shared surface recorded with an explicit non-conflict statement.
- `.claude/hooks/checksums.json` pins all three hook surfaces this issue edits: `validation/validate-handoff-schema.ts` (L212), `infrastructure/handoff-resolver.ts` (L41), `infrastructure/subroutine-registry.ts` (L66). Checksum refresh is an ordered implementation step, not an afterthought.
- D8's gate must be discharged before implementation planning closes; acceptance criterion 1 depends on it.

## Detailed Checklist

### W1 — Shared provenance primitives

- [ ] Extract the declared-output candidate collector from `validateSubroutineOutputParity` into a named helper returning producer subroutine id, producer index, substituted path, normalized path, and shape. `Basis: D3` `Verify: bun run hooks:typecheck` plus existing output-parity cases in `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` still pass unchanged.
- [ ] Preserve the collector's existing malformed-frontmatter, invalid-path, and unresolved-placeholder diagnostics byte-identically across both consumers. `Basis: D3, D5` `Verify: bun test .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — existing diagnostic assertions unchanged.
- [ ] Add an attributed form of `resolveEffectiveInputManifest` tagging each active entry with its declaring subroutine index; export it for resolver import. `Basis: D3` `Verify: bun run hooks:typecheck`.
- [ ] Implement the provenance predicate as a pure function: strictly-earlier producer index AND `declaredOutputShape === 'file'` AND exact normalized equality. `Basis: D2` `Verify: unit cases in .claude/hooks/tests/test-handoff-schema-verified-inputs.ts covering each of the three conditions failing independently`.

### W2 — Validator gate

- [ ] Add the provenance branch to `validatePathInput`, reached only after `validatePathSecurity` and the `workspace-artifact-root` branch, and only when `fs.existsSync` is false. `Basis: D2, D5` `Verify: bun test .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`.
- [ ] Preserve the `Input path "<key>" references non-existent file: <value>` error text and severity byte-for-byte for every input with no qualifying producer. `Basis: D5` `Verify: existing cross-phase missing-path assertion in .claude/hooks/tests/test-handoff-schema-verified-inputs.ts passes with its literal message unchanged`.
- [ ] Confirm `requiresVerification`, `enforceEntry`, and the blueprint subroutine-count check are unmodified. `Basis: D5` `Verify: git --no-pager diff .claude/hooks/validation/validate-handoff-schema.ts shows no change within those symbols`.

### W3 — Resolver gate (same change as W2, not a follow-up)

- [ ] Make the resolver build its required-entry set from every selected subroutine's manifest, retaining attribution before existing first-occurrence deduplication. `Basis: D4` `Verify: bun test .claude/hooks/tests/test-handoff-resolver.ts`.
- [ ] Apply the shared predicate in `resolveOverlayEntry` and `validateRemainingOverlayEntry` so a proven intra-phase path resolves without an on-disk artifact. `Basis: D2, D4` `Verify: resolver case for seo-analysis returns RESOLVED with findings.json absent`.
- [ ] Keep an unproven missing path as `AMBIGUOUS`/`MISSING` under existing source rules. `Basis: D4, D5` `Verify: resolver case with no declared producer still returns AMBIGUOUS`.
- [ ] Land W2 and W3 in one change; do not merge manifests in a commit that lacks the predicate. `Basis: D4` `Verify: the merge-without-predicate regression case in the resolver test suite is present and passes only with both parts applied`.

### W4 — Regression matrix

- [ ] Positive: `seo-analysis` with both subroutines, real prior-phase crawl artifacts, `findings.json` absent, no fabricated file — resolver then validator both admit. `Basis: D2, D4, D8` `Verify: bun test .claude/hooks/tests/test-handoff-resolver.ts .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`.
- [ ] Negative: no declared producer anywhere. `Basis: D2` `Verify: same command; expects the unchanged existence error`.
- [ ] Negative: producer at the same index as the consumer. `Basis: D2` `Verify: same command`.
- [ ] Negative: producer at a later index. `Basis: D2` `Verify: same command`.
- [ ] Negative: producer declares a different concrete path than the consumer's value. `Basis: D2` `Verify: same command`.
- [ ] Negative: only candidate is a directory-shaped declared output covering the input as a descendant. `Basis: D2` `Verify: same command`.
- [ ] Negative: unresolved `[placeholder]` in the producer's declared output. `Basis: D5` `Verify: same command; expects the existing unresolved-placeholder blocking diagnostic`.
- [ ] Negative: path traversal in the input value. `Basis: D5` `Verify: same command; path security error precedes any provenance evaluation`.
- [ ] Negative: key omitted from `verified_inputs`. `Basis: D5` `Verify: same command`.
- [ ] Negative: partial blueprint subroutine array. `Basis: D5` `Verify: same command; expects the unchanged subroutines length mismatch error`.
- [ ] Negative: optional path input with no producer still fails when supplied. `Basis: D2, D5` `Verify: same command`.
- [ ] Preserve every existing cross-phase missing-path and ordinary `type: path` existence assertion unmodified. `Basis: D5` `Verify: bun run hooks:verify`.

### W5 — Standing audit

- [ ] Add the property assertion: every shipped multi-subroutine phase admits a validator-valid handoff with only true external prerequisites materialized and no fabricated artifacts, housed in a focused handoff-schema subroutine-contract test. `Basis: D7` `Verify: the new test fails when the provenance branch is reverted`.
- [ ] Add the inventory expectation as a separate named row: 13 blueprint files, 216 phases, 39 multi-subroutine phases across `advertising-landing-page`, `client-pitch-presentation`, `technical-seo-audit`, `ecommerce-website`, `local-business-website`, `national-brand-website`. `Basis: D7` `Verify: the row fails independently of the property assertion when a blueprint is added`.
- [ ] Parse both the block-list and inline-array `subroutines:` frontmatter forms; the inline form is used only by `client-pitch-presentation`. `Basis: D7` `Verify: the inventory row reports 4 for client-pitch-presentation`.
- [ ] Enumerate every intra-phase proof relying on a directory-shaped producer; assert the list is empty under D2 and report it as a finding otherwise. `Basis: D2, D7` `Verify: the audit output names the list explicitly rather than omitting an empty section`.
- [ ] Do not extend `validate-producer-consumer-bindings.ts` `LIVE_BLUEPRINTS` or its semantics; reuse its phase parsing only if it is genuinely shared. `Basis: D7` `Verify: git --no-pager diff shows no semantic change to that validator`.

### W6 — Contract documentation

- [ ] Replace the `handoff-schema.md` `## Warnings` forward-reference row with the two real cases in the blocking-errors table. `Basis: D6` `Verify: the file contains no row claiming a missing input path is a non-blocking forward reference, and names the strictly-earlier file-shaped producer exemption`.
- [ ] Update `invoke-contract.md` Step 3 and `handoff-drafting.md` to state that both stages consume the same attributed selection and predicate, and that the resolver is a drafting surface rather than a hook denial. `Basis: D4, D6` `Verify: both files name the shared predicate and neither implies filesystem proof is Step 3's exclusive concern for intra-phase inputs`.
- [ ] State the trailing-slash-means-directory declared-output convention in `skill-shape-contract.md`. `Basis: D6` `Verify: the contract names the convention and the authority difference between the two shapes`.

### W7 — Pre-implementation gate and closeout

- [ ] Discharge D8: establish the concrete `deliverable_dir` value for `seo-analysis` and its at-dispatch existence given the preceding crawl phase. `Basis: D8` `Verify: the implementation brief records the concrete path, the surface that creates it, and either confirms existence or names the follow-up seed`.
- [ ] Read `unit-execution-mandate-overreach` and `output-declaration-unrepresentable`; record every shared surface with an explicit non-conflict statement. `Basis: D6, D9` `Verify: the implementation brief names each shared file and states the non-conflict`.
- [ ] Refresh `.claude/hooks/checksums.json` for every edited hook file as an ordered step. `Basis: D3, D4` `Verify: bun run hooks:verify`.
- [ ] Add `.claude/docs/reference-index.md` rows for every added or materially re-described file. `Basis: D6` `Verify: each new or changed surface has a row`.
- [ ] Bound any audit-driven repair to declaration corrections; log structural cases as follow-up issues. `Basis: D9` `Verify: no blueprint phases: block is modified in the diff`.

### Preservation constraints

- [ ] `validate-orchestrator-work.ts` and `declared-output-window.ts` unmodified. `Basis: D5` `Verify: git --no-pager diff shows no change to either file`.
- [ ] `verified_inputs` remains mandatory for every entry `requiresVerification` selects; no key becomes optional. `Basis: D5` `Verify: bun test .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`.
- [ ] No placeholder artifact is created by framework code, fixture setup, or documented convention. `Basis: D5` `Verify: no test fixture writes findings.json before dispatch`.
- [ ] `ManifestEntry`, `InputManifest`, and subroutine frontmatter vocabulary unchanged. `Basis: D1` `Verify: git --no-pager diff .claude/hooks/types/contracts.ts is empty`.

## Acceptance Criteria

1. `technical-seo-audit` phase `seo-analysis` dispatches in blueprint mode with both declared subroutines and no pre-created `findings.json`, exercised through the resolver-then-validator sequence rather than a direct validator call. Evaluated against real prior-phase artifacts per D8.
2. A required path input produced by a strictly earlier file-shaped declared output in the same phase satisfies verification without existing beforehand.
3. Cross-phase inputs that genuinely must pre-exist are still refused when absent, with the existing error text and severity unchanged.
4. A directory-shaped declared output does not satisfy any input, including descendants.
5. The orchestrator-write guard is unchanged — the fix does not work by letting orchestrators write skill outputs.
6. Every required path input traces to a real producer: a strictly earlier subroutine in the same phase, or an artifact that exists from outside the phase. This does not forbid intra-phase production, which this issue legalizes.
7. A standing test asserts every shipped multi-subroutine phase admits a legal handoff encoding, with the inventory of 39 phases across six blueprints as a separate expectation.
8. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Done Means

The three interlocking rules no longer have an empty intersection for intra-phase chains, and they still have exactly the same intersection they have today for everything else. Both canonical gates — resolver drafting and validator admission — agree on what counts as a proven intra-phase path, and they were changed together. The documented severities match the code. The one behavior that widened is narrow, exact, and ordered; the one convention that was silent is now written down. No artifact was fabricated to get there, and no write authority was relaxed.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured `grounding.index`; first lookup surface for framework file purpose and related docs.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live contract for all three interlocking rules, the merged-manifest root cause, and the declared-output parity primitive.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — live contract for the Step 2 drafting gate, single-manifest selection, and overlay path handling.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — live contract for declared-output shape classification, normalization, and path satisfaction.
- `.claude/hooks/types/contracts.ts` — manifest entry vocabulary that D1 holds unchanged.
- `.claude/hooks/pretool/declared-output-window.ts` — live contract for how declared-output write authority is derived.
- `.claude/hooks/pretool/pretool-agent.ts` — live surface that opens the declared-output window on Agent dispatch.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the orchestrator-write guard named as out of scope.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` — skill-level binding scan evaluated and rejected as the audit's semantic owner.
- `.claude/hooks/checksums.json` — pins for the three hook surfaces this issue edits.
- `.claude/workflow/orchestrator/handoff-schema.md` — vocabulary source for `verified_inputs`, warning/error severities, and the input-verification protocol.
- `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/handoff-drafting.md` — vocabulary source for the two-stage drafting-then-verification contract.
- `.claude/workflow/skill-shape-contract.md` — subroutine frontmatter contract and declared-output shape convention.
- `.claude/workflow/patterns.md`, `.claude/workflow/orchestrator/parallel.md` — vocabulary source for the prep/unit/finalize staging model.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — live producer manifest.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — live consumer manifest.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — live crawl-output verification contract bearing on D8.
- `integrations/seo-spider/shared.ts` — live surface creating crawl artifact roots, bearing on D8.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — live blueprint phase declaring the two subroutines in order.
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` — live blueprint using the inline-array subroutine form that the seed's population count omitted.

## Doc/Code Tensions

- `handoff-schema.md` `## Warnings` (L164) lists "Input path references non-existent file" as a non-blocking forward-reference diagnostic. `validate-handoff-schema.ts` `validatePathInput` returns it as an error, and the file contains no `warnings.push` for that condition. The documented severity is false for every manifest-validated path input (diverged). D6 repairs it.
- The three rules have an empty intersection for intra-phase chains: `enforceEntry` requires the key in `verified_inputs`, `validatePathInput` requires the file to exist, and the blueprint check refuses a shorter subroutine list (diverged). D2 repairs the intersection without relaxing any of the three.
- `resolveEffectiveInputManifest` flattens per-subroutine manifests and discards attribution, while `validateSubroutineOutputParity` preserves exactly that attribution for outputs. The primitive a wiring check needs exists on the output side and is thrown away on the input side (confirmed). D3 closes the asymmetry.
- `handoff-drafting.md` and `invoke-contract.md` present the resolver as the manifest-backed Step 2 surface, but `handoff-resolver.ts` `parseCliArgs` loads only `selectedSubroutines[0]`'s manifest, so later subroutines' required inputs are absent from drafting entirely and an overlay value for them is written into the draft unchecked by `applyRemainingOverlayInputs` (diverged). D4 repairs it.
- `declaredOutputShape` classifies a declared output as a directory only on a trailing slash, so `spider-findings-triage.md`'s `"[deliverable_dir]"` — described in its own frontmatter as "Canonical SEO audit deliverable directory" — is treated as a file path (diverged). The prose intent and the code classification disagree, and the difference is a one-character edit with phase-wide authority consequences. D6 writes the convention down.
- `patterns.md` and `parallel.md` present prep/unit/finalize staging as the standard model, while the exact-count rule forecloses staged dispatch of a declared phase (diverged, carried from the seed; the two workflow docs were located and their role confirmed, not re-read line by line). D5 keeps the exact-count rule; the staging tension is resolved by making whole-phase encoding legal instead.
- `declared-output-window.ts` derives write authority only from declared outputs and is opened by `pretool-agent.ts` on Agent dispatch, so the escape hatch is circular by construction rather than merely absent. Both surfaces are internally consistent and behaved correctly (confirmed).
- The seed's "35 phases across 5 blueprints" figure is wrong. The live figure is 39 across six blueprints; the omitted four are in `client-pitch-presentation`, the only blueprint using the inline-array `subroutines:` form (diverged, corrected in `## Scope`).
- `deliverable_dir` is a required `type: path` input with no `path_class` in both subroutines, so on-disk existence is enforced, and neither consultant established its concrete value or at-dispatch existence for `seo-analysis`. `integrations/seo-spider/shared.ts` `executeCrawlAndFetch` creates the crawl artifact root recursively, which may or may not cover the deliverable directory (unresolved). D8 makes it a gate.
- `.claude/docs/reference-index.md` was read partially (skills section only); the hooks and workflow rows relied on by this brief were not spot-checked against live reality this pass. Index coverage for this brief is `partial: hooks and workflow rows not consulted`.

## Addendum Log

- 2026-08-07 — Imported from `issues/open/intra-phase-dependency-undispatchable.md` through `consult-issue`. Seed grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`.
- 2026-08-07 — Scope lock (operator, position interview): intra-phase provenance is **derived** by the validator from earlier subroutines' declared `outputs_written`, not declared via a new subroutine frontmatter field. No change to `skill-shape-contract.md` or `subroutine-registry.ts` manifest vocabulary.
- 2026-08-07 — Scope lock (operator, position interview): the blueprint exact-subroutine-count rule stays unchanged and no partial-execution encoding is added. The fix must make the whole-phase encoding legal instead.
- 2026-08-07 — Scope lock (operator, position interview): acceptance criterion 6 means every required path input must trace to a real producer — an earlier subroutine in the same phase, or an earlier phase. It does not forbid intra-phase production, which this issue legalizes.
- 2026-08-07 — Scope lock (operator, position interview): reach is fix-the-contract, re-derive the real at-risk count, assert it in a test, and repair only what the audit proves broken. No pre-committed repair of all at-risk phases.
- 2026-08-07 — Superseded: the slot A position pass recorded "35 phases across 5 blueprints" as established fact. That figure is wrong; the parser used handled only the block-list `subroutines:` form. Corrected during synthesis to 39 phases across six blueprints, independently re-derived by both consultants.
- 2026-08-07 — Round-2 classification: `not-required`. The one candidate fork (directory containment vs file-shaped exact equality) resolved by symmetric cross-concession plus evidence that containment is unexercised in every multi-subroutine phase. The resolver-scope item was adopted by slot A rather than contested. Helper placement, audit home, and the population figure resolved on evidence. No remaining disagreement changes observable behavior or policy.
- 2026-08-07 — Planning synthesized. Decisions D1-D10 assigned. D8 (`deliverable_dir` at-dispatch existence) carried as a named pre-implementation gate rather than a settled claim, because slot B's supporting evidence was found inconclusive during synthesis.
