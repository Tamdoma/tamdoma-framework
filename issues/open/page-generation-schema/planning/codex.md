# Position

The planning brief is right to treat this as a framework contract problem, not as a client-template cleanup. The defect crossed writer output, structured extraction, composition props, and final Astro rendering, so the fix needs one producer rule, one shared vocabulary home, and one blocking verifier that fails before a generated site ships. The existing framework already has all three extension points: `write-content` owns render-ready field rules, the section-shape vocabulary owns public content roles, and `dev-build-astro` owns blocking composition/data verification through `verification-gates.json` and `verify-composition-coverage.js` (`.claude/skills/write-content/kit/contracts.md`, `.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).

The smallest durable plan is to extend those existing surfaces rather than create a new skill, a separate schema system, or a rendered-page-only heuristic. The section-shape vocabulary is per-role today: each entry declares `fields`, `required_fields`, `writer_pattern`, `extractor_projection`, and `component_props`; there is no live global optional-field mechanism to reuse (`.claude/skills/_shared/schemas/section-shape-contract.ts`). That makes a "vocabulary-wide disclaimer field" higher complexity than the brief needs. The better fit is a narrow optional `disclaimer` field on the roles that can legitimately carry section-level prose or card framing, plus a field-type purity rule saying legal/privacy disclaimer text must live only in that field and never in narrative arrays or card descriptions (`.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/_shared/schemas/section-shape-contract.md`).

For the H1 issue, the current `write-content` contract already has the right conceptual hook: render-eligible values must be clean visible-copy strings, and hero H1 canonical sources are already listed by page type (`.claude/skills/write-content/kit/contracts.md`). The new rule should say the hero H1 is the bare canonical entity/title string, while category, service-family, eyebrow, and breadcrumb labels remain separate fields. This should be expressed against both the writer/extractor `heading` field and the composition prop family (`headingLine1`, `headingLine2`, `eyebrow`) because composition props are explicitly merged into structured entries and can override component-facing values (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/design-create-compositions/kit/contracts.md`).

The gate should be data-stage first. `verify-h1-meta-content.js` sees rendered HTML and can prove that an H1 exists and is unique, but it cannot know whether "Services Office Cleaning..." duplicated an eyebrow unless the category label is also available (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`). `verify-composition-coverage.js` already sees project data, composition maps, declared section roles, composition props, and section-shape required fields; extending its helper layer keeps the new rule close to the structured data contract it enforces today (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`).

# Recommended Direction

Recommended synthesis decision:

1. Add a per-role optional `disclaimer` field, not a new vocabulary-wide abstraction.
   - Add `disclaimer` to the `fields` and `component_props` for the prose/card roles that can reasonably render section-level explanatory text without changing `required_fields`: `body-prose`, `section-intro`, `child-listing`, and `client-gallery`.
   - Consider `service-area-grid` only if implementation confirms its components have a footer/framing text lane; do not add it just because the defect involved location pages.
   - Do not add `disclaimer` to `hero`, `stats`, `faq`, `related-links`, `cta`, or `callout` unless implementation finds a concrete existing component prop that would render it correctly. Those roles have more specific semantics and would invite generic dumping.
   - Mirror the TypeScript vocabulary change into the markdown mirror so docs, alignment scans, and human readers do not drift (`.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/_shared/schemas/section-shape-contract.md`).

2. Add producer rules to `write-content/kit/contracts.md`.
   - In the Render-Ready Field Contract, add: legal/privacy disclaimer copy is not narrative body copy and must not appear in `blocks[].content`, `items[].description`, card summaries, or paragraph arrays.
   - Add a dedicated "Disclaimer Placement" paragraph: if a page requires a visible privacy/legal disclaimer, emit it only through the framework's `disclaimer` field on an eligible section role.
   - Extend the hero H1 rule: H1 values must be the bare canonical entity/title string and must not be prefixed by category, service-family, eyebrow, breadcrumb, route-family, or section-label text.
   - Add self-audit checklist wording in the same contract file first. Only mirror into quickref/template surfaces if implementation confirms those surfaces are used as active batch prompts; the primary contract should not be duplicated across passive docs without need (`.claude/skills/write-content/kit/contracts.md`).

3. Extend the composition-coverage gate rather than create a new independent gate for the first implementation.
   - Add a focused helper in `scripts/lib/composition/section-contract.js`, beside `validateRequiredSectionFields`, for `validateSectionContentPurity` or an equivalently narrow name.
   - Call it from the same custom/template JSON data-entry paths that currently call `validateRequiredSectionFields`, so both custom pages and template page data get checked by the existing blocking gate (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`).
   - Emit stable HALT-style codes such as `SECTION_DISCLAIMER_IN_NARRATIVE:<page>/<sectionId>:<role>:<fieldPath>` and `HERO_H1_EYEBROW_DUPLICATION:<page>/<sectionId>:<fieldPath>`.
   - Keep `h1-meta-content` focused on rendered count/empty/duplicate behavior. Do not overload it with a rule that needs source data it does not have (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`).

4. Make the detection predicates deterministic and structural.
   - The disclaimer predicate should reject standalone disclaimer-like legal/privacy copy inside narrative/card arrays, not any string beginning with `(`. A useful implementation shape is: normalize whitespace, inspect only complete string values in narrative/card fields, require legal/privacy signal terms such as privacy, shared, sold, consent, disclaimer, policy, SMS, opt out, personal information, or similar contract-owned tokens, and explicitly fixture the phone-number-leading paragraph as pass.
   - The gate should pass the same text when it appears in `entry.disclaimer`.
   - The H1 predicate should be data-driven: for hero-role entries, compare H1 candidate fields (`heading`, `headingLine1`, and any explicitly documented H1 prop encountered during implementation) against same-entry label fields (`eyebrow`, `category`, `serviceCategory`, and composition-prop labels present in the entry). Reject when the H1 starts with the label as a separate prefix, with punctuation/colon/dash/space boundaries handled deterministically.
   - Avoid hardcoded service lists. The category label comes from the same composition/data entry, which is more precise and less brittle than lexicon matching (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).

5. Add a fixture runner modeled on the existing section-required-fields runner.
   - Prefer `scripts/verify-page-generation-schema-fixtures.js` or `scripts/verify-section-content-purity-fixtures.js`.
   - Materialize minimal project/composition-map fixtures, then invoke `verify-composition-coverage.js`, matching the current runner pattern (`.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`).
   - Add package script wiring so `framework:verify` runs the fixture corpus, following `test:section-required-fields`, `test:n1-content-source`, and related gate fixture entries (`package.json`).

6. Update the reference index rows for every touched live surface.
   - Update the `dev-build-astro`, `verify-composition-coverage.js`, fixture-runner, and section-shape rows if their responsibilities change.
   - Update `write-content/kit/contracts.md` references if the new render-ready/disclaimer contract becomes a named lookup surface.
   - Do not create a separate changelog-style doc; keep the durable contract in the code/docs that already own it (`.claude/docs/reference-index.md`).

# Risks

Highest-risk planning points:

- **False positives in disclaimer detection.** The seed already proves that prefix-only parenthesis detection would catch legitimate phone-number copy. The plan must require a fixture where `"(516) 517-4741 reaches a live person..."` passes, and a fixture where a privacy/legal standalone sentence inside `blocks[].content` fails.
- **A too-global `disclaimer` field could become a dumping ground.** The live vocabulary is role-based. A new global optional field would add a parallel rule layer and make every role look eligible even when the component cannot render that field.
- **H1 rendered behavior can bypass `heading`.** Composition props such as `headingLine1` and `headingLine2` are legal component-facing overrides, and the extraction step preserves those props on the structured entry. The gate must inspect H1 candidate props as well as `heading`, or it will miss the exact composition-prop path the brief calls out (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/design-create-compositions/kit/contracts.md`).
- **Template and custom data paths can drift.** `verify-composition-coverage.js` has separate custom JSON, template JSON, and TS heuristic paths. The first implementation should enforce deterministic JSON fixture coverage for custom and template pages, and should explicitly document any residual TS limitation if the existing verifier cannot inspect a TS module with enough certainty (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).
- **Contract text without gate coverage would not satisfy the issue.** The operator locked "contract + automated gate" as acceptance, so a docs-only implementation must be rejected during synthesis.
- **Gate-only enforcement would not teach the producer.** The writer contract must say what to produce, not merely let `dev-build-astro` fail later. This is especially important because `write-content` owns render-ready field purity today (`.claude/skills/write-content/kit/contracts.md`).
- **Reference-index drift is likely.** The reference index is the configured first lookup surface and already indexes the relevant dev-build-astro gate rows. Any new fixture runner or changed gate responsibility needs index maintenance (`.claude/docs/reference-index.md`).

# Simpler Alternative

A simpler but weaker alternative is to add only a new `write-content` rule and extend `verify-h1-meta-content.js` to flag rendered H1s that start with known category words such as "Services" or "Locations." I do not recommend it. It would not catch disclaimer-card pollution in structured JSON, it would require brittle category lexicons, and it would miss the framework's existing composition/data contract extension point (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).

Another simpler alternative is to add a `disclaimer` field to every section role and let components ignore it until needed. I also do not recommend that. It would be easy to implement but would weaken the role vocabulary by implying every section can legally receive legal/privacy copy, even though the existing contract is explicit per role (`.claude/skills/_shared/schemas/section-shape-contract.ts`).

# Checklist

Planning checklist I recommend carrying into synthesis:

- [ ] Resolve fork 1 as per-role optional `disclaimer` fields on eligible prose/card roles, not a vocabulary-wide abstraction.
- [ ] Require implementation to update both `.claude/skills/_shared/schemas/section-shape-contract.ts` and `.claude/skills/_shared/schemas/section-shape-contract.md`.
- [ ] Require `required_fields` to remain unchanged unless implementation finds a new present-but-empty failure mode; `disclaimer` is optional.
- [ ] Require `write-content/kit/contracts.md` to add disclaimer-placement and H1-hygiene rules inside the existing Render-Ready Field Contract.
- [ ] Require implementation to inspect whether active prompt/checklist surfaces beyond `kit/contracts.md` need the same producer reminder; avoid passive duplication if they are not active generation inputs.
- [ ] Resolve fork 2 as an extension of `verify-composition-coverage.js` and `scripts/lib/composition/section-contract.js`, with a sibling fixture runner if needed.
- [ ] Require custom JSON fixture coverage for a disclaimer in `blocks[].content` or card summary fields failing with a stable code.
- [ ] Require pass fixture coverage for the same disclaimer text in `entry.disclaimer`.
- [ ] Require pass fixture coverage for the seed's phone-number-leading paragraph, or a materially equivalent phone-number-leading paragraph.
- [ ] Require fail fixture coverage for a hero H1 candidate field that begins with the same entry's eyebrow/category label.
- [ ] Require pass fixture coverage for a bare hero H1 with the same eyebrow/category label kept separate.
- [ ] Require template JSON fixture coverage for at least one of the two new checks, because template data uses a separate verifier path.
- [ ] Require implementation to name any residual TS-module limitation if deterministic inspection remains unavailable for these new checks.
- [ ] Require `verification-gates.json` only if a new sibling gate is created; if the existing composition-coverage gate is extended, keep its existing registration and update its description if needed.
- [ ] Require `package.json` fixture script and `framework:verify` wiring for any new fixture runner.
- [ ] Require `.claude/docs/reference-index.md` updates for changed gate, fixture, section-shape, and writer-contract responsibilities.
- [ ] Verify with `bun run hooks:typecheck`, the new fixture runner, `bun run test:section-required-fields`, and the narrow existing gate runners touched by implementation.

## Rebuttal Addendum

Claude's position lands on the right implementation family: reuse section-shape, write-content contracts, and the existing `dev-build-astro` composition gate instead of creating a parallel schema or verifier lane. That matches the live extension points: section roles already declare `fields`, `required_fields`, and `component_props`; `verify-composition-coverage.js` already validates structured custom and template entries; and `h1-meta-content` only sees rendered H1 count/emptiness, not source labels (`.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`).

The main correction I would make is to reject Claude's "vocabulary-wide optional `disclaimer` field" framing. The live vocabulary has no global optional-field primitive; renderability is role-by-role. If implementation adds `disclaimer` only to `fields` and not to `component_props`, it creates a parseable field that the component contract does not clearly consume. Synthesis should instead say: add a per-role optional `disclaimer` field to both `fields` and `component_props` on eligible roles, leaving `required_fields` unchanged (`.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/_shared/schemas/section-shape-contract.md`).

I also think Claude's eligible-role set is too narrow. `client-gallery` and `child-listing` cover the proven card-shaped defect, but the planning brief also names narrative paragraph arrays as a defect lane. `body-prose` and `section-intro` are the framework's paragraph-shaped roles, so they should either receive the optional `disclaimer` field or be explicitly ruled out with an implementation-time reason. Otherwise a future non-card page can still leak a legal/privacy sentence into `blocks[].content` with no sanctioned home (`.claude/skills/_shared/schemas/section-shape-contract.ts`).

Claude is right to disqualify `startsWith('(')`, but the proposed "fully parenthesized whole entry" rule is not enough as a primary predicate. It will miss non-parenthetical privacy disclaimers, and the secondary phrase list (`written permission`, `names are released`, `names are withheld`) is too client-specific for a framework gate. Synthesis should keep the predicate structural by field path and complete-string inspection, but use a broader contract-owned legal/privacy signal set, with the phone-number-leading paragraph fixture as a required pass case. Fully parenthesized text can be one signal, not the definition of the defect.

For H1, Claude and I agree on the important part: inspect source data, including `heading` and composition-derived `headingLine1` / `headingLine2`, because composition props are merged into structured entries before writing data files (`.claude/skills/dev-build-astro/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). I would not carry forward Claude's literal `Services ` fallback unless `Services` is present as a same-entry label value. A hardcoded framework word list is the same category of maintenance trap Claude correctly rejects for service-name regexes.

Claude's quickref point is stronger than my initial position allowed. `write-content/kit/quickref.md` says quickref is the default behavior surface, while `templates.md` carries the page-heading skeleton. The full rule should still live once in `write-content/kit/contracts.md`, but synthesis should require concise self-audit pointers in the active quickref/template surfaces that writers actually read, rather than leaving the rule buried in a contract file (`.claude/skills/write-content/kit/contracts.md`, `.claude/skills/write-content/kit/quickref.md`, `.claude/skills/write-content/kit/templates.md`).

Recommended synthesis outcome after reading Claude: keep the shared plan shape, adopt Claude's quickref mirroring requirement, reject the vocabulary-wide/global framing, broaden role coverage beyond the two card roles unless implementation proves a better rendering lane, use composition-coverage as the verifier host, and make both predicates data-driven rather than client-specific.

Round 2 - response to Claude's rebuttal-of-rebuttal (operator-authorized deeper debate).

Claude's latest response resolves more than it reopens. I accept the clarification that "vocabulary-wide" was meant as one documented purity rule, not a literal global optional-field primitive. The synthesis wording should still avoid that phrase because the live section-shape contract is role-local: each role owns its own `fields`, `required_fields`, and `component_props`, and no global optional-field lane exists (`.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/_shared/schemas/section-shape-contract.md`). With Claude's concession that `disclaimer` must enter `component_props` and the markdown mirror, the field mechanics are now aligned.

On role breadth, I can accept Claude's merged rule only if it is written as a blocking planning requirement, not a loose implementation note. Shipping `client-gallery` and `child-listing` covers the proven card-shaped defect, but the original brief also names narrative paragraph arrays as a defect lane, and the live vocabulary has paragraph-shaped roles in `body-prose` and `section-intro` (`.claude/skills/_shared/schemas/section-shape-contract.ts`). The synthesis should require implementation to make an explicit eligibility verdict for `body-prose` and `section-intro`: add `disclaimer` when the target component/render lane can carry it, or record the concrete reason it is not eligible. That gives Claude the YAGNI restraint while preserving the Codex concern that prose roles must not be silently left unresolved.

On the disclaimer predicate, I agree with Claude's no-single-token constraint. A detector that trips on `shared`, `policy`, or `SMS` would be too close to the prefix-sniffing false-positive class the operator already rejected. But I still would not call the fully-parenthesized rule the primary definition. The gate should inspect complete string values only on narrative/card field paths, then HALT on either a fully-parenthesized standalone entry or a framework-owned multi-word legal/privacy phrase set such as `privacy policy`, `opt out`, `personal information`, or `written permission`. The phrase set should live in contract-owned implementation code/fixtures, not as client residue, and fixtures must include both the phone-number-leading pass case and a non-parenthetical disclaimer HALT case (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`).

On H1, quickref, and gate registration, I think the debate is now converged. The H1 rule should be source-data-driven against same-entry label fields and composition-derived H1 props, not a literal `Services ` fallback; composition props are free-form component-facing decisions and are merged into structured entries before data write (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). The full writer rule belongs in `write-content/kit/contracts.md`, with concise self-audit pointers in `quickref.md` and `templates.md` because quickref is default behavior and templates carry H1 skeletons (`.claude/skills/write-content/kit/contracts.md`, `.claude/skills/write-content/kit/quickref.md`, `.claude/skills/write-content/kit/templates.md`). Extending `composition-coverage` keeps the existing blocking registration; `verification-gates.json` needs a description update only if the existing gate's responsibility text changes, while a new gate registration is needed only if synthesis unexpectedly chooses a sibling script (`.claude/skills/dev-build-astro/verification-gates.json`).

My round-2 synthesis recommendation: no user choice remains. The merged plan should say: role-local optional `disclaimer`; immediate card-role coverage plus mandatory prose-role eligibility verdicts; no `required_fields` change; composition-coverage helper and fixtures across custom/template JSON paths; no single-token disclaimer matching; data-driven H1 duplication detection; full contract text in `contracts.md` plus quickref/template self-audits; update reference-index rows for all touched surfaces.

## Addendum Log

- 2026-07-06 - Scaffold created at issue import.
- 2026-07-06 - Codex independent planning position written from the planning brief and grounded framework surfaces, without reading Claude's planning position.
- 2026-07-06 - Codex planning rebuttal addendum written against Claude's independent position only.
- 2026-07-06 - Codex round-2 planning response written against Claude's rebuttal-of-rebuttal, per explicit operator request for deeper debate.
