# Planning Brief

Seed: `issues/open/audience-language-boundary.md`
Issue root: `issues/open/audience-language-boundary/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- **Requested change:** Add an audience-register boundary to `write-content`: an audience-translation rule in `prep/extract-unit-specs` so internal-positioning USPs are restated as customer-visible benefit statements before entering unit specs, plus a framework-owned deterministic meta-jargon guard on renderable writer output.
- **Outcome sought:** Customer-facing prose contains only customer-audience language. Framework methodology vocabulary (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel) either never reaches unit writers as renderable key-message material or is deterministically rejected before the writer deliverable is accepted.
- **Why this matters now:** A live consumer site shipped the About-page sentence "The web experience is built transparent and SEO/AEO-first" — internal wedge language that passed content QA, extraction, and every development verification gate, and was first detected by the end client. The failure is probabilistic per writer (one writer echoed, one translated, identical input), so it ships intermittently and silently.
- **Constraints and exclusions:** No app-local cleanup in the reporting consumer project. No general tone/quality rewrite of `write-content`. No vocabulary changes to business-analysis skills — internal deliverables keep speaking in SEO/AEO terms; the boundary belongs at prep and writer output.
- **Decision trigger:** Met. Gate placement, blocklist shape/ownership, override mechanism, and untranslatable-USP handling are all decided; both consultants' positions, both rebuttal rounds, and this synthesis converge on one execution direction.

## Scope

- `write-content/subroutines/prep/extract-unit-specs.md` — Step 2 (USP extraction) and Step 3 spec templates (local `inputs.business.usps`, national `inputs.brand.usps`, cover-if-present elsewhere): the audience-translation obligation at the prep boundary, with untranslatable USPs omitted from renderable fields and flagged through the Step 6.5 DATA GAPS channel.
- `test-content-quality` — a new pure validator core (`meta-jargon-core.ts`) composed into the existing `runContentQuality` runner as a blocking `meta-jargon` rule over visible body prose plus the matched unit spec's `inputs.seo.title` and `inputs.seo.description`.
- `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` — the framework-owned blocklist as a versioned, data-only constants file, parallel to `render-ready-prohibitions.json`.
- `test-content-quality` unit-spec parse boundary — extend the existing strict `UnitSpec`/`readUnitSpec` shape once with required `inputs.seo.title` and nullable `inputs.voice.vocabulary.use`; no second YAML parser.
- Layering contract: `voice.vocabulary.avoid` (write-content kit contract, voice application rule 4) stays unchanged as the project-brand layer on top of the framework blocklist; a new audience-language contract section in `write-content/kit/contracts.md` records the layering and owns the failure class.
- Override mechanism (operator-locked): terms declared in the project's existing `voice.vocabulary.use` list exempt those exact terms from the framework blocklist — no new project-level surface; a client whose actual business is SEO services declares "SEO" there.

## Non-Goals

- App-local cleanup in the reporting consumer project (already-corrected live copy; stale upstream writing deliverables). This exclusion bounds what this issue edits; it does not exempt preserved content from the quality gate when a run submits it (see Decision).
- Any general tone or quality rewrite of `write-content`.
- Vocabulary changes to business-analysis skills; analysis deliverables keep their internal SEO/AEO register.
- Silent heuristics for override behavior — overrides must be explicit and declared.
- No writer-side deterministic runner inside `write-content` and no duplicate `dev-build-astro` jargon gate.
- No new advisory mode or origin-based exemption in the quality runner.

## Deliverables

1. Audience-translation rule in `prep/extract-unit-specs.md`: USPs restated as evidence-faithful customer-visible benefit statements when emitted into renderable spec fields; untranslatable USPs omitted from renderable arrays and reported as Step 6.5 DATA GAPS warnings; existing HALT behavior untouched.
2. `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`: versioned `$schema` marker plus a flat ordered prohibited-term list (initial terms: SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel). Policy data only — no matching-behavior fields; shape validated once at load with a specific configuration error on malformation.
3. `meta-jargon-core.ts` in `test-content-quality/scripts/`: a pure validator returning `meta-jargon` violations for one writer file plus its matched spec, composed into `runContentQuality` and registered in `checked_rules`, preserving existing report and exit semantics.
4. Extended `UnitSpec` parse boundary: `inputs.seo.title` (required, per producer contract) and `inputs.voice.vocabulary.use` (nullable) retained by `readUnitSpec`; fixture generator and legacy checked-in fixture specs migrated atomically in the same change.
5. Contract documentation: new audience-language section in `write-content/kit/contracts.md` (owns the failure class; documents the framework blocklist beneath unchanged `voice.vocabulary.avoid` and names `voice.vocabulary.use` as the sole exact-term override); updates to `write-content/SKILL.md`, `test-content-quality/SKILL.md`, `validation/run-content-quality.md`, and `.claude/docs/reference-index.md` rows.
6. Fixture suite covering pass, per-term fail, case/punctuation variants, surface coverage (body, headings, lists, tables, anchor text, SEO title, meta description), override exact-match pass and near-match fail, `<!-- METADATA -->` exclusion, `pv-skip` non-suppression, and preserved-unit blocking.

## Inputs Reviewed

- Seed report: `issues/open/audience-language-boundary.md` (imported; recorded as lifecycle `seed_path`).
- `planning/claude.md` and `planning/codex.md` — independent positions plus two rebuttal rounds each (operator-requested deeper debate).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Steps 2, 2.5, 3, 6.5, 7; templates; HALT precedents.
- `.claude/skills/write-content/kit/contracts.md` — voice contract, Required Unit Spec Fields, Render-Ready Field Contract, `<!-- METADATA -->` delimiter.
- `.claude/skills/test-content-quality/` — SKILL.md, `validation/run-content-quality.md`, `content-quality-core.ts`, `content-depth-core.ts`, `render-ready-core.ts`, `proper-noun-core.ts`, fixture harness.
- `.claude/skills/_shared/constants/render-ready-prohibitions.json` and `_shared/libraries/humanizer-validator/scripts/lib/` (`markdown-body.ts`, `skip-marker.ts`, `types.ts`).
- `.claude/skills/dev-build-astro/verification-gates.json` and `subroutines/phases/content-extraction.md`.
- `.claude/docs/reference-index.md` — grounding index rows for the above surfaces.

## Findings

- `prep/extract-unit-specs.md` states its purpose as producing complete deterministic specs "so unit writers don't re-interpret upstream artifacts"; forwarding USPs verbatim delegates internal-to-customer register translation to each writer non-deterministically — exactly the re-interpretation prep exists to remove.
- The local template carries `inputs.business.usps` and the national template carries `inputs.brand.usps` verbatim from business data. The ecommerce template's `brand` block carries only `name` — no `usps` field (see Doc/Code Tensions).
- `voice.vocabulary.avoid` is a prose-application rule (voice rule 4), not a deterministic gate, and is a max-10-word client-supplied list; it cannot be expected to enumerate the framework's own trade terms.
- `test-content-quality` is the framework's only deterministic post-write content gate: pure per-failure-class validator cores composed into `runContentQuality`, kebab-case `Violation.rule` identities (`authoring-label-leak`, `taxonomy-particle-leak`), blocking violations exit 1, matched unit specs already resolved per deliverable. `write-content` has no deterministic validation surface; `dev-build-astro` gates fire after content acceptance.
- The `_shared/constants/` pattern is live: `render-ready-prohibitions.json` is pure policy data with a versioned `$schema` marker, read by `render-ready-core.ts` via `constantsPath`; all matching behavior lives in the validator.
- The shared `extractMarkdownBody` primitive already implements the frontmatter/`<!-- METADATA -->` visible-body boundary.
- The quality runner applies its universal checks to every matched deliverable regardless of `content_origin`; only the proper-noun rule branches on origin (`isAuthoredInScope` in `proper-noun-core.ts`), because that rule's advertised scope is specifically authored evidence. There is no host convention of advisory-only treatment for preserved content under universal renderability rules.

## Decision

All planning forks are resolved. The synthesized direction:

1. **Gate placement (the one operator-delegated fork):** the deterministic guard lives solely in `test-content-quality`, with the LLM-enforced translation rule upstream at prep. Both consultants reached this independently; it reuses the existing blocking checkpoint, matched-spec plumbing, and report model, and adds no writer-side runner or dev-time duplicate.
2. **Blocklist home:** `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`, data-only, versioned schema marker (Codex's placement; Claude conceded on the `render-ready-prohibitions.json` precedent).
3. **Rule identity:** kebab-case `meta-jargon` in `Violation.rule`, matching the content-quality report convention; evidence carries the matched term, surface (`body`, `inputs.seo.title`, `inputs.seo.description`), unit/deliverable, and owning contract (Codex's convention; Claude conceded).
4. **Owning contract in evidence:** the new audience-language section in `write-content/kit/contracts.md`, not `#render-ready-field-contract`, which owns display labels (Claude's challenge; Codex conceded in round 2).
5. **Parser boundary:** extend the existing strict `UnitSpec`/`readUnitSpec` once with required `inputs.seo.title` and nullable `inputs.voice.vocabulary.use`; the new validator receives parsed values and never parses YAML itself (Codex's mechanics; Claude adopted).
6. **Matching mechanics:** normalization (trim, Unicode case, whitespace collapse) and alphanumeric-boundary matching in the validator; whole-entry normalized equality for `voice.vocabulary.use` exemptions (`SEO services` does not exempt `SEO`); punctuation preserved inside terms (`E-E-A-T`); no stemming, synonyms, or fuzzy matching; visible body via `extractMarkdownBody`; `pv-skip` markers do not suppress this rule.
7. **Preserved units (the last contested fork):** preserved units are scanned and violations block, identical to authored units. Judge rationale: the runner has no origin-based downgrade convention for universal rules (verified — only proper-noun branches on origin, by that rule's own scope definition); an advisory carve-out would create a second, origin-based exemption surface beside the operator-locked `voice.vocabulary.use` exemption, letting the same forbidden sentence pass or fail solely on a prep label; and the acceptance criterion requires deterministic failure for blocklisted jargon in renderable output. The brief's app-local-cleanup exclusion bounds what this issue edits, not what the gate rejects. Checkpoint approval remains the existing operator decision surface for deliberate exceptions. Claude's legacy-friction concern is recorded as a residual risk with rollout mitigation, not as a validator mode.

## Detailed Checklist

### Workstream A: Prep audience-translation rule

- [ ] Amend `prep/extract-unit-specs.md` Steps 2 and 3: USPs emitted into renderable spec fields must be restated as evidence-faithful customer-visible benefit statements; blocklisted methodology vocabulary must not pass through verbatim; require faithful restatement from source evidence — no invented marketing claims.
- [ ] Define untranslatable as "cannot state a faithful customer benefit from the available source evidence"; omit such USPs from renderable arrays and append a Step 6.5 DATA GAPS warning naming the unit, source USP, and reason; the run continues.
- [ ] Apply cover-if-present across local, national, and core-page renderable USP fields; do not add a `usps` field to the ecommerce `brand` block.
- [ ] Keep spec determinism (same inputs, same specs) and preserve all existing HALT behavior and depth-gap reporting.

### Workstream B: Blocklist constant and parse boundary

- [ ] Add `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` with a versioned `$schema` marker and the initial ordered term list: `SEO`, `AEO`, `E-E-A-T`, `CRO`, `SERP`, `conversion funnel`. Policy data only.
- [ ] Validate the JSON shape once at load; malformed framework policy halts with a specific configuration error.
- [ ] Extend `UnitSpec` and `readUnitSpec` in `content-depth-core.ts` with required `inputs.seo.title` and nullable `inputs.voice.vocabulary.use`; reuse `buildSpecIndex`/`resolveMatchedUnitSpec`; no second YAML parser.
- [ ] Migrate the fixture generator (`test/run-fixtures.ts` `writeUnitSpec`/`writeUnitSpecWithOrigin`) and both checked-in proper-noun fixture specs to the required SEO-title shape in the same change; no optional field, no fallback.

### Workstream C: Meta-jargon validator

- [ ] Add pure `meta-jargon-core.ts` with one responsibility: return `meta-jargon` violations for one writer file and its matched spec.
- [ ] Exemptions via whole-entry normalized equality against `voice.vocabulary.use`; one override never exempts a different term.
- [ ] Case-insensitive alphanumeric-boundary matching with deterministic multi-word whitespace handling and preserved in-term punctuation; no stemming or fuzzy matching.
- [ ] Scan visible markdown body via the shared `extractMarkdownBody` primitive (excludes frontmatter, everything after `<!-- METADATA -->`; retains heading, paragraph, list, table, and anchor text); exclude link destinations.
- [ ] Scan matched `inputs.seo.title` and `inputs.seo.description` even when the term is absent from body prose.
- [ ] Emit one violation per matched term and surface, deduplicated within surface, with term, surface, unit id, output-relative path, and the audience-language contract section in evidence.
- [ ] Ignore `pv-skip` markers for this rule; scan preserved units identically to authored units.
- [ ] Compose into `runContentQuality`, add `meta-jargon` to `checked_rules`, preserve existing report shape and exit semantics.

### Workstream D: Contracts and index

- [ ] Add the audience-language contract section to `write-content/kit/contracts.md`: framework blocklist beneath unchanged `voice.vocabulary.avoid`; `voice.vocabulary.use` as the sole exact-term override; owning-contract target for `meta-jargon` evidence.
- [ ] Update `write-content/SKILL.md` validation contract to name the deterministic audience-language check.
- [ ] Update `test-content-quality/SKILL.md`, its quick reference, and `validation/run-content-quality.md` with the new blocking rule and its inputs/outputs.
- [ ] Update `.claude/docs/reference-index.md` rows for changed owners; add rows for the new constant and validator core.

### Verification and regression

- [ ] Fixtures: per-term fail cases, case variants, `E-E-A-T` punctuation, contiguous multi-word `conversion funnel`; pass cases proving containing words and link destinations do not trigger.
- [ ] Fixtures: body, heading, list, table, and anchor-text fails with stable line/excerpt evidence; SEO-title-only and meta-description-only fails from matched specs.
- [ ] Fixtures: exact override pass; near-match override fail; one override does not exempt another term.
- [ ] Fixtures: content after `<!-- METADATA -->` does not trigger; `pv-skip` cannot suppress; preserved-unit content still blocks.
- [ ] Prep coverage: translated USP, omitted/untranslatable USP DATA GAPS, local/national fields, core-page cover-if-present, ecommerce no-field preservation.
- [ ] A spec generated from method-jargon USPs carries customer-language key messages; internal phrasing never appears verbatim in a renderable spec field.
- [ ] Existing `voice.vocabulary.avoid` behavior byte-for-byte unchanged; existing prep HALT codes and DATA GAPS scan unchanged for non-USP fields.
- [ ] Existing content-quality rules, report output, and exit semantics unchanged for jargon-free content.
- [ ] Run the focused `test-content-quality` fixture suite and the repository's registered framework verification command.
- [ ] Spot-check local, national, and ecommerce blueprint handoffs so `unit_specs_path`, SEO fields, and voice overrides arrive at the quality gate unchanged.

## Acceptance Criteria

- A unit spec generated from business data containing method-jargon USPs carries customer-language key messages (or explicitly flags untranslatable ones); the internal phrasing never appears verbatim in a renderable spec field for a customer-facing page.
- A writer deliverable containing blocklisted meta-jargon in renderable body prose, SEO title, or meta description fails deterministically as a blocking `meta-jargon` violation whose evidence names the term, surface, unit/deliverable, and the audience-language contract section — regardless of `content_origin`.
- Existing consumer projects' `voice.vocabulary.avoid` behavior is unchanged.
- Legitimate uses survive via the declared override — a term listed in the project's `voice.vocabulary.use` (e.g., "SEO" for an SEO-services client) passes the guard for that exact term only; no silent heuristics, no second exemption surface (`pv-skip` and `content_origin` do not exempt).
- An untranslatable USP surfaces as a DATA GAPS warning and never enters a renderable spec field.
- The blocklist is extendable by editing the constants JSON (plus a fixture) without touching validator logic.

## Residual Risks

- **Legacy preserved content can fail runs.** Existing consumer projects re-running the quality gate over preserved units containing jargon will see blocking violations. Mitigation: declared `voice.vocabulary.use` overrides for legitimate terms; the existing checkpoint-approval surface for deliberate one-off acceptance; rollout notes in the implementation plan should call this out for operators of legacy projects.
- **Prep rule is LLM-enforced.** The translation obligation improves inputs but cannot guarantee them; the deterministic guard is the safety net, and planning treats it as such.
- **Blocklist scope creep.** The constants file stays a short framework methodology-vocabulary list; project-specific terms belong in `voice.vocabulary.avoid`. Expanding coverage requires an explicit term entry plus fixture.
- **SEO-source drift after prep.** Unit specs snapshot `inputs.seo.*` while `dev-build-astro` treats `meta-mapping.md` as final-metadata authority; the plan relies on the established immutable phase handoff and requires an end-to-end spot-check rather than a second late gate.

## Done Means

Internal methodology vocabulary can no longer travel from business-analysis USPs into deployed customer prose: prep restates it at the boundary, and the blocking `meta-jargon` rule in `test-content-quality` deterministically rejects any leak that reaches writer output or SEO metadata, while project brand-voice behavior and legitimate declared uses are preserved.

## Grounding Anchors

- `.claude/docs/reference-index.md` - grounding index rows consulted for write-content, test-content-quality, `_shared`, and dev-build-astro surfaces.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - live contract for USP transfer, spec templates, HALT and DATA GAPS precedents.
- `.claude/skills/write-content/kit/contracts.md` - voice contract, Required Unit Spec Fields, Render-Ready Field Contract ownership, `<!-- METADATA -->` delimiter.
- `.claude/skills/test-content-quality/SKILL.md` and `subroutines/validation/run-content-quality.md` - deterministic gate contract and runner procedure.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` - `runContentQuality`, kebab-case `checked_rules`, `countByRule`, advisory channel, origin-blind universal checks.
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts` - `UnitSpec`, `readUnitSpec`, `buildSpecIndex`, `resolveMatchedUnitSpec`, `ContentOrigin`.
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` - `isAuthoredInScope`, the only origin-branching rule.
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` - `constantsPath`/`readRenderReadyProhibitions` constants-consumption pattern and kebab rule literals.
- `.claude/skills/_shared/constants/render-ready-prohibitions.json` - data-only versioned constants precedent.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` - `extractMarkdownBody` METADATA-boundary primitive.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/skip-marker.ts` - `pv-skip` mechanism explicitly excluded as an exemption.
- `.claude/skills/dev-build-astro/verification-gates.json` and `subroutines/phases/content-extraction.md` - late-gate precedent and metadata-authority precedence.

## Doc/Code Tensions

- Seed asserts verbatim USP transfer across "all three scope templates (local `inputs.business.usps`, national and ecommerce `inputs.brand.usps`)". Live surface diverges for ecommerce: the ecommerce template's `brand` block carries only `name`, with no `usps` field (`extract-unit-specs.md`, Ecommerce Scope Spec Template). The observed incident (About/homepage in an ecommerce build) flowed through core-page specs carrying `inputs.business.usps`. Resolved by operator lock during the grill round: cover-if-present; no `usps` field is added to the ecommerce template.
- Inherited seed tension re-confirmed: "write-content vocabulary validation" does not exist as a gate; `vocabulary.avoid` is a prose-application rule (`kit/contracts.md`, voice rule 4). The meta-jargon guard is a new deterministic rule inside the existing `test-content-quality` gate.
- The seed's `SECTION_DISCLAIMER_IN_NARRATIVE` precedent is confirmed live in `dev-build-astro/verification-gates.json`, but its SCREAMING_SNAKE code convention belongs to the development gate; the content-quality report identifies rules in kebab-case (`content-quality-core.ts`, `checked_rules`). Resolved: the rule identity is `meta-jargon`, and the dev-gate precedent is treated as failure-class evidence only.
- The brief groups SEO title and meta description with renderable writer output, but live development extraction treats `meta-mapping.md` as the absolute authority for final `data.meta.title` and `data.meta.description`, overriding writer or composition values. Resolved for planning by treating the unit spec's `inputs.seo` values as the quality gate's prep-time snapshot of that upstream source; the plan does not claim writer markdown owns final metadata (`extract-unit-specs.md`, Step 2.5/Step 3; `dev-build-astro/subroutines/phases/content-extraction.md`, Step 2.7/Step 2 precedence).
- The writer contract requires `inputs.seo.title`, but the current content-quality fixture generator and both checked-in proper-noun unit-spec fixtures omit it while `readUnitSpec` retains only `inputs.seo.description`. Resolved for planning by requiring implementation to update those fixture specs/helpers atomically when the strict parser begins retaining required SEO titles; no optional field or fallback is introduced (`write-content/kit/contracts.md`, Required Unit Spec Fields; `test-content-quality/test/run-fixtures.ts`, `writeUnitSpec`/`writeUnitSpecWithOrigin`; `test-content-quality/scripts/content-depth-core.ts`, `readUnitSpec`).
- Claude's round-2 proposal of advisory treatment for preserved units cited the runner's advisory channel as precedent; verification showed that channel serves severity-scoped rules (content depth), while universal renderability rules run origin-blind and only proper-noun branches on `content_origin` by its own scope definition (`proper-noun-core.ts`, `isAuthoredInScope`; `content-quality-core.ts`, no origin references). Resolved in synthesis: preserved units block.

## Addendum Log

- 2026-07-11: Issue imported from portable seed `issues/open/audience-language-boundary.md` via consult-issue portable seed import flow.
- 2026-07-11: Planning grill round 1 — operator locked blocklist shape (framework data file), override (via `voice.vocabulary.use`), untranslatable-USP handling (DATA GAPS flag), guard coverage (body + SEO meta), and ecommerce divergence (cover-if-present); gate placement delegated to consultants.
- 2026-07-11: Planning rebuttal round 2 recorded the live SEO-title fixture/producer-contract divergence and its strict migration resolution.
- 2026-07-11: Planning synthesis — merged both positions and two rebuttal rounds into one direction: single `test-content-quality` guard plus prep translation rule, `_shared/constants/` blocklist, kebab `meta-jargon` rule, extended `UnitSpec` boundary, new audience-language owning contract, preserved units blocking. Awaiting operator approval.
