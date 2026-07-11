# Position

The planning direction should use two controls with distinct ownership:

1. `write-content` prep owns prevention by translating internal-positioning USPs into customer-visible benefits before those values enter renderable unit-spec fields.
2. `test-content-quality` owns deterministic rejection by scanning the completed writer body and the matched unit spec's SEO title and meta description before the content-quality checkpoint can pass.

The deterministic guard should live only in `test-content-quality`, not in prep and not as a duplicate `dev-build-astro` gate. This is the narrowest placement that checks the completed writer deliverable, already has blocking PASS/FAIL semantics, already receives both the content root and required unit-spec directory, and runs before design begins. `.claude/skills/test-content-quality/SKILL.md` (`Content Quality Test`, `Process`); `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`runContentQuality`); `.claude/workspaces/website/blueprints/local-business-website.md` (`content-quality-check` phase); `.claude/workspaces/website/blueprints/national-brand-website.md` (`content-quality-check` phase); `.claude/workspaces/website/blueprints/ecommerce-website.md` (`content-quality-check` phase).

Prep alone is insufficient because its audience translation is model-executed methodology, while the incident proves that different writers can respond differently to the same input. A development-only check is also the wrong primary owner: it would detect the defect after content approval and after design work, and its current gates inspect built or composition-layer artifacts rather than the writer/unit-spec contract. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (`Purpose`, Steps 2-3); `.claude/skills/dev-build-astro/verification-gates.json` (`gates`); `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`validateSectionContentPurity`).

The guard should follow the existing content-quality composition pattern: a pure validator module contributes violations to `runContentQuality`, those violations enter the existing per-file report, and any violation makes the checkpoint fail. It should not introduce a second runner, a new blueprint phase, or a separate override input. `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`runContentQuality`); `.claude/skills/test-content-quality/scripts/meta-description-core.ts` (`validateMetaDescription`); `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (`validateRenderReadyFields`).

The framework-owned term policy should be a JSON constant at `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`, parallel to the existing shared render-ready prohibition data. Give it a versioned schema marker and a flat ordered list of prohibited terms; the validator reads and validates that file at runtime, while policy changes remain data-only. `.claude/skills/_shared/constants/render-ready-prohibitions.json`; `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (`constantsPath`, `readRenderReadyProhibitions`).

Use `meta-jargon` as the stable content-quality violation rule. Each violation's evidence must name the matched term, the surface (`body`, `inputs.seo.title`, or `inputs.seo.description`), the matched unit/deliverable, and `.claude/skills/write-content/kit/contracts.md#render-ready-field-contract` as the owning producer contract. This fits the existing report model, where the `rule` value is the machine-stable failure identity and evidence carries contextual details. `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`ContentQualityRun`, `renderMarkdownReport`); `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` (`Violation`).

Matching should be deterministic and deliberately narrow:

- Compare blocklist entries and `inputs.voice.vocabulary.use` entries after trim, Unicode case normalization, and internal-whitespace collapse.
- Exempt a prohibited term only when one normalized `use` entry equals that whole prohibited term. `SEO services` must not exempt `SEO`, and an override for `SEO` must not exempt `AEO`.
- Match a prohibited single term or phrase case-insensitively at alphanumeric boundaries, preserving punctuation inside terms such as `E-E-A-T`; do not stem, infer synonyms, or perform fuzzy matching.
- Scan visible markdown body content only, using the existing frontmatter/`<!-- METADATA -->` boundary. Writer-internal metadata after the delimiter is not renderable and must not fail.
- Scan `inputs.seo.title` and `inputs.seo.description` from the matched unit spec. These are the quality phase's deterministic snapshot of the upstream meta mapping and are already used by content-quality validation.
- Do not let paragraph `pv-skip` markers suppress this guard. The operator-locked exemption surface is `voice.vocabulary.use`; allowing a second inline exemption would violate that decision.

The unit-spec parser must therefore extend its strict parsed shape to include `inputs.seo.title` and nullable `inputs.voice.vocabulary.use`, rather than reparsing YAML independently in the new validator. That keeps one validated unit-spec boundary and lets the existing matched-spec resolver serve meta length, content depth, proper-noun scope, and audience-language validation without duplicated parsing. `.claude/skills/test-content-quality/scripts/content-depth-core.ts` (`UnitSpec`, `buildSpecIndex`, `resolveMatchedUnitSpec`, `readUnitSpec`); `.claude/skills/write-content/kit/contracts.md` (`Required Unit Spec Fields`).

At prep, the rule should be explicit but non-algorithmic: for every USP destined for a renderable `inputs.business.usps` or `inputs.brand.usps` field, emit the customer benefit rather than the upstream method claim. If a faithful benefit cannot be stated from available evidence, omit that USP from the renderable array and append a warning to the existing `DATA GAPS` summary; do not invent a benefit and do not halt the run. Apply this cover-if-present to core, local, national, and ecommerce specs without adding an ecommerce USP field. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Steps 2, 3, 6.5, 7); `.claude/skills/write-content/kit/contracts.md` (`Required Unit Spec Fields`).

One important ownership distinction must remain explicit: writer unit specs snapshot `inputs.seo.title` and `inputs.seo.description`, but `dev-build-astro` later treats `meta-mapping.md` as the absolute source for rendered metadata. The normal pipeline should rely on the already-established upstream-to-unit-spec handoff invariant rather than add a second late gate; the planning contract must not claim that writer markdown owns final metadata. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 2.5, Step 3); `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 2.7, Step 2 extraction precedence).

# Recommended Direction

Adopt a single authoritative `test-content-quality` rule backed by a prep boundary:

- Add the prep audience-translation obligation and untranslatable-USP DATA GAPS behavior to `extract-unit-specs.md`.
- Add `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` with the initial framework terms.
- Extend the existing parsed `UnitSpec` type with SEO title and voice vocabulary-use data.
- Add a pure `meta-jargon-core.ts` validator that receives the already parsed matched unit spec, extracts renderable body text, applies exact declared exemptions, and returns normal content-quality `Violation[]` records.
- Compose the validator once in `runContentQuality`; add `meta-jargon` to `checked_rules` and the existing report output.
- Update the producer and validator contracts, fixture harness, package/framework verification wiring if required by the existing test registration, and the reference index rows for all new indexed surfaces.

This direction makes the boundary easy to reason about:

```text
internal USP
    |
    v
prep translates or flags/omits
    |
    v
unit spec -> writer markdown
    |            |
    +------ test-content-quality ------+
             body + SEO snapshot
                    |
              PASS or meta-jargon FAIL
```

# Risks

1. **SEO-source drift after prep.** If `meta-mapping.md` changes after unit specs are generated, the content-quality scan sees the earlier unit-spec snapshot while development later consumes the mapping directly. The established phase flow treats prep inputs as the snapshot handed to writing, so planning should preserve that invariant and explicitly verify a normal end-to-end run; it should not add a second guard unless evidence shows post-prep mapping mutation is a supported workflow. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 2.5); `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 2.7).
2. **False positives from substring matching.** Naive `includes` logic would match short terms inside unrelated words or URLs. Boundary-aware phrase matching and visible-text extraction are required, with fixtures for pass cases.
3. **Override widening.** Treating `voice.vocabulary.use` as a bag of substrings would let a broad phrase silently disable a shorter prohibition. Whole-entry equality must select exemptions before scanning.
4. **Hidden second exemption.** Reusing `pv-skip` for meta-jargon would create an operator-unapproved escape hatch. The rule must ignore paragraph skips and report all matching renderable surfaces.
5. **Policy ambiguity.** Entries such as "and similar" cannot be implemented deterministically. The shipped data file must enumerate every blocked term; expanding coverage means adding an explicit entry and fixture.
6. **Preserved content.** A preserved writer unit can still become customer-visible output. `content_origin: preserved` should not bypass this rule; legitimate business terminology must use the same declared voice override.
7. **Over-translation at prep.** A model could turn a specific technical claim into unsupported marketing copy. Prep instructions must require faithful restatement from source evidence and choose omit-plus-DATA-GAPS when that is not possible.

# Simpler Alternative

The smallest credible alternative is the recommended single quality gate without any `dev-build-astro` duplicate. A prep-only instruction is simpler in file count but does not satisfy deterministic rejection. A dev-only blocklist is later, lacks the matched unit spec's voice override surface, and checks the wrong lifecycle boundary. A layered quality-plus-development guard would improve defense in depth but duplicate matching, override, data-loading, and fixtures before there is evidence that the normal immutable phase handoff can bypass the quality checkpoint.

# Checklist

## Prep contract

- [ ] Update `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Steps 2 and 3 to restate renderable USPs as evidence-faithful customer benefits.
- [ ] Apply the rule to every existing USP field cover-if-present; do not add `inputs.brand.usps` to the ecommerce template.
- [ ] Define untranslatable as “cannot state a faithful customer benefit from the available source evidence.”
- [ ] Omit an untranslatable USP from renderable arrays and append a Step 7 DATA GAPS warning containing the unit, source USP, and reason.
- [ ] Preserve all existing HALT behavior and existing depth-gap reporting.

## Policy and parsed boundary

- [ ] Add `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` with a version marker and explicit initial terms: `SEO`, `AEO`, `E-E-A-T`, `CRO`, `SERP`, and `conversion funnel`.
- [ ] Validate the JSON shape once when it is loaded; malformed framework policy must halt with a specific configuration error.
- [ ] Extend `UnitSpec` and its YAML boundary parser with required `inputs.seo.title` and nullable/optional `inputs.voice.vocabulary.use` according to the producer contract.
- [ ] Reuse `resolveMatchedUnitSpec`; do not add a second YAML parser or an untyped policy object.

## Deterministic guard

- [ ] Add a pure `meta-jargon-core.ts` with one responsibility: return `meta-jargon` violations for one writer file and its matched spec.
- [ ] Compute exemptions through normalized whole-entry equality against `voice.vocabulary.use`.
- [ ] Match terms case-insensitively at boundaries with deterministic multi-word whitespace and punctuation handling.
- [ ] Scan visible markdown body text while excluding YAML frontmatter, HTML comments, link destinations, and everything after `<!-- METADATA -->`; retain visible heading, paragraph, list, table, and anchor text.
- [ ] Scan matched `inputs.seo.title` and `inputs.seo.description` even when the same term does not appear in body prose.
- [ ] Emit one violation per matched term and surface, deduplicated within that surface, with term, field/surface, unit id, output relative path, and owning contract in evidence.
- [ ] Ignore `pv-skip` suppression for this rule.
- [ ] Compose the violations into `runContentQuality`, register `meta-jargon` in `checked_rules`, and preserve the existing report and exit semantics.

## Contract documentation

- [ ] Update `.claude/skills/write-content/kit/contracts.md` to define the audience-language layer under unchanged `voice.vocabulary.avoid` behavior and declare `voice.vocabulary.use` as the sole exact-term framework override.
- [ ] Update `.claude/skills/write-content/SKILL.md` validation contract to name the deterministic audience-language check.
- [ ] Update `.claude/skills/test-content-quality/SKILL.md`, its quick reference, and `validation/run-content-quality.md` to list the new blocking rule and its inputs/outputs.
- [ ] Update `.claude/docs/reference-index.md` rows for the changed owners and add rows for the new constant and validator core.

## Verification

- [ ] Add pure fixtures for each initial term, case variants, `E-E-A-T` punctuation, and multi-space/newline handling for `conversion funnel` where the rendered text remains contiguous.
- [ ] Add pass fixtures proving unrelated containing words and link destinations do not trigger.
- [ ] Add body, heading, list, table, and anchor-text fail fixtures with stable line/excerpt evidence.
- [ ] Add SEO-title-only and meta-description-only fail fixtures sourced from matched unit specs.
- [ ] Add exact override passes and near-match override failures; prove one override does not exempt any other term.
- [ ] Add a fixture proving content after `<!-- METADATA -->` does not trigger.
- [ ] Add a fixture proving `pv-skip` cannot suppress meta-jargon.
- [ ] Add a preserved-unit fixture proving preserved content is still scanned.
- [ ] Add prep contract fixtures or static assertions covering translated USP, omitted/untranslatable USP DATA GAPS, local/national fields, core-page cover-if-present behavior, and ecommerce no-field preservation.
- [ ] Run the focused `test-content-quality` fixture suite and the repository's registered framework verification command.
- [ ] Spot-check a normal local, national, and ecommerce blueprint handoff so `unit_specs_path`, SEO fields, and voice overrides arrive at the quality gate unchanged.

## Rebuttal Addendum

Claude's central recommendation is correct and should carry into synthesis: prep owns the audience translation obligation, while `test-content-quality` is the only deterministic guard owner. That placement uses the existing post-write blocking checkpoint, its matched unit-spec input, and its violation aggregation instead of adding a writer-side runner or duplicating the check in development. `.claude/skills/test-content-quality/SKILL.md` (`description`, `Content Quality Test`); `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` (`Purpose`, `Procedure`, `Outcome`); `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`runContentQuality`).

I disagree with placing the blocklist under `_shared/libraries/`. The live index defines `_shared/constants/` as the home for shared JSON constants, and the closest existing cross-skill precedent is `render-ready-prohibitions.json`: `write-content` names that policy in its producer contract while `test-content-quality` reads it from a validator core. A small versioned term-policy JSON has the same shape; the humanizer library is an executable validation package and does not establish that a flat policy file belongs in `libraries/`. The synthesis should choose `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`. `.claude/docs/reference-index.md` (rows for `_shared/constants/`, `_shared/libraries/`, and `render-ready-prohibitions.json`); `.claude/skills/_shared/constants/render-ready-prohibitions.json`; `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (`constantsPath`, `readRenderReadyProhibitions`).

I also disagree with importing the development gate's SCREAMING_SNAKE failure-code convention into the content-quality violation model. `test-content-quality` identifies blocking findings through `Violation.rule`, aggregates them by that string, and already uses kebab-case rule identities such as `authoring-label-leak` and `taxonomy-particle-leak`. The stable identity here should therefore be `meta-jargon`; the evidence field should carry the matched term, surface, deliverable/unit, and owning contract. `SECTION_DISCLAIMER_IN_NARRATIVE` remains useful evidence that wrong-register prose can block, but it belongs to a different gate/report convention and should not create a second identity for the same content-quality violation. `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` (`Violation`); `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`runContentQuality`, `renderMarkdownReport`, `countByRule`); `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (`authoringLabelViolations`, `taxonomyParticleViolations`).

Claude is right that the matched spec already contains the project-level `voice.vocabulary.use` contract, but the current content-quality parser does not retain that field or `inputs.seo.title`. The implementation plan must extend the existing strict `UnitSpec`/`readUnitSpec` boundary once and pass the parsed values to the new validator; the guard should not independently parse YAML. This preserves the repository's current single-index pattern and supplies all operator-locked surfaces without a new input. `.claude/skills/write-content/kit/contracts.md` (`Required Unit Spec Fields`, `Brand Voice Application Rules`); `.claude/skills/test-content-quality/scripts/content-depth-core.ts` (`UnitSpec`, `buildSpecIndex`, `readUnitSpec`, `resolveMatchedUnitSpec`).

Finally, the data file should contain policy data, not matching behavior. Keep a schema marker plus an ordered prohibited-term list in JSON; implement trim/case/whitespace normalization, whole-entry override equality, and alphanumeric-boundary matching in the pure validator. Encoding "case rules" in the blocklist would turn a fixed framework policy into an unnecessary multi-mode configuration surface. The guard should scan the visible body extracted by the shared markdown-body primitive plus matched SEO title/description, ignore `pv-skip` as an exemption, and scan preserved units too; the sole term exemption remains exact normalized equality against `voice.vocabulary.use`. `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` (`extractMarkdownBody`); `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (`validateRenderReadyFields`); `.claude/skills/test-content-quality/scripts/content-depth-core.ts` (`ContentOrigin`, `UnitSpec`).

With those corrections, there is no material unresolved architecture fork between the positions: synthesis can adopt the shared two-chokepoint design, the single `test-content-quality` guard, a shared constants JSON, the existing violation/report model, and one extended unit-spec parse boundary.

### Round 2 - Response to Claude's Rebuttal

Claude's owning-contract challenge is correct. My round-1 evidence target, `kit/contracts.md#render-ready-field-contract`, owns display-label, disclaimer-placement, and H1-hygiene rules; it does not yet own audience register. The `meta-jargon` violation evidence should instead cite the new audience-language contract section added to `write-content/kit/contracts.md` by this issue. That keeps the machine-stable rule identity in `Violation.rule` while directing the operator to the contract that actually explains the failure. `.claude/skills/write-content/kit/contracts.md` (`Render-Ready Field Contract`, `Brand Voice Application Rules`); `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`renderMarkdownReport`).

I do not accept the proposed preserved-unit advisory carve-out. `content_origin: preserved` means prep carries the page body forward rather than writing it anew; it does not mean the body stops being customer-visible. The current quality runner applies its general humanizer, render-ready, and meta-description checks to every matched deliverable. Only proper-noun provenance branches on `content_origin`, because that rule's advertised scope is specifically authored evidence. There is no host-level convention that preserved output receives advisory-only treatment for universal renderability rules. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 3 `content_origin` contract); `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`runContentQuality`); `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` (`validateProperNounSources`, `isAuthoredInScope`); `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` (Procedure).

The brief's app-local-cleanup exclusion limits what this framework issue edits; it does not grandfather stale customer-visible prose when that prose is later submitted to the framework's blocking quality gate. Downgrading preserved matches would create an origin-based exemption beside the operator-locked exact `voice.vocabulary.use` exemption, allowing the same forbidden sentence to pass or fail solely because prep labeled its origin differently. That contradicts the acceptance criterion that blocklisted jargon in renderable body or SEO metadata fails deterministically. Preserved matches should therefore remain blocking `meta-jargon` violations. Existing checkpoint approval remains the runner's operator decision surface for any deliberate exception; the validator should not add a second advisory mode. `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` (`Halt And Fail Behavior`); `.claude/skills/test-content-quality/scripts/content-depth-core.ts` (`ContentOrigin`); `.claude/skills/write-content/kit/contracts.md` (`Required Unit Spec Fields`).

Claude's SEO-title migration note is also useful and resolves without weakening the parser boundary. The producer contract requires `inputs.seo.title`, but the current fixture generator and the two checked-in proper-noun unit-spec fixtures omit it. Implementation must update those fixture specs and generator helpers in the same change that makes `title` required in `readUnitSpec`; it must not make the field optional or add a fallback. `.claude/skills/write-content/kit/contracts.md` (`Required Unit Spec Fields`); `.claude/skills/test-content-quality/test/run-fixtures.ts` (`writeUnitSpec`, `writeUnitSpecWithOrigin`); `.claude/skills/test-content-quality/test/fixtures/proper-noun-preserved-scope-pass/unit-specs/profile.yaml`; `.claude/skills/test-content-quality/test/fixtures/proper-noun-authored-scope-fail/unit-specs/profile.yaml`; `.claude/skills/test-content-quality/scripts/content-depth-core.ts` (`readUnitSpec`).

Round 2 therefore changes one attribution detail and one migration checklist detail, but not the guard's scope: cite the new audience-language contract, update legacy test specs to the required SEO shape, and block meta-jargon in all customer-visible deliverables regardless of `content_origin`.

## Addendum Log

- 2026-07-11: Scaffold created at issue import.
- 2026-07-11: Codex wrote the detailed independent planning position and selected `test-content-quality` as the single deterministic guard owner.
- 2026-07-11: Codex completed planning rebuttal round 1 against Claude's independent position, accepting the shared gate placement while resolving policy placement, rule identity, and parser-boundary details.
- 2026-07-11: Codex completed planning rebuttal round 2 against Claude's rebuttal, accepting the contract-attribution correction, retaining blocking preserved-unit coverage, and making fixture migration explicit for required SEO titles.
