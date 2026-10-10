# Design: finished-site-review

## Binding decisions, verbatim

### From composition-contract chart fork shape-acceptance (Accepted writer shapes), Taken

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.
- Who fills blocks (1a): the extraction agent writes each component entry from the normalized authority sources, the component Props, overrides and image bindings, all injected into the worker's allowed reads (dev-extract-batch SKILL.md:21-24,51-57). No per-role regex projector. Every page unit is dispatched (script dependency and review-only rule retired, compute-content-batch-assignments.md:99-107). Authority Taken rules for ordered sources, scalar conflicts, canonical ownership and consumer IDs stay.
- Function checks after extraction: independent source inventory (comments and authoring metadata excluded) bound to consumer and payload fields, keeping relationships (price to service, step order, link targets, caption to image). A missing unit is a finding to repair or an operator disposition, never self-certified. Resolved N:1 unit bindings, missing/overlap/ambiguity fail. Props type fit. No blank shown value. Rendered check extended to typed payloads (render-paragraph-coverage INDEX.md:19-23,45-47). The 50%/90% key census (finalize coverage.md:59-64) is replaced for this purpose.
- Design time (1a from Round 13): the composer supplies a candidate binding per section and the same function check runs on it, across every page in a family, not 2-3 samples (template-composition.md:62-69). Build rechecks real output.
- Removed or turned into agent findings: SECTION_SHAPE_MISMATCH (extract-template-family.ts:438-447, only together with the new checks), writer-pattern selector as a gate. Pending their own forks under this lens: CTA position, background parity, Check 16 background substring, required eyebrow.
- Dynamic content (2a): writer chooses the structure the content needs (tables, feature rows, gallery framing, lists), wireframe role is a hint. write-content/kit/contracts.md:331-342 and kit/templates.md:289-296 change with the consumer contract. Writer guidance uses a few canonical examples, not a mandatory pattern table. Composer picks approved blocks around the written structure. A real library gap routes to the design owner, never flattened into prose.
- Repairs inside the leaf: section H2 kept when H3 follows directly (#165), anchor comments never content, hero found by declared role (finalize coverage.md:76-78), H1 never the subheadline.
- Saved data: downstream consumes the approved saved revision. Re-extraction shows a diff and reruns checks. No promise of identical regeneration. Byte-identical golden fixtures stay only for deterministic checkers (verify-extract-template-family-fixtures.ts:97-115).
- Pending pre-handoff measurement (chosen prototype, scratch code discarded): agent extraction on Stopsol's 21-page SERVICE family, measuring source preservation, rendered structured content, repair rate, tokens and elapsed time against the script.

Foreclosed: strict canonical patterns (2b, Round 13); per-role regex projectors as the extraction method (13b 1b); plan-decided format (13b 2b); self-certified omissions; flattening structured content to prose to fit a block.

### From composition-contract chart fork surfaces (Section backgrounds), Taken

Operator 2026-10-06: Round 16 direction "There should be no three standard colours or anything hard coded." (verbatim in Findings), Round 16b "1a | 2a | 3a".

Reason (operator): newer models handle surface design without deterministic scripting. Nothing about colors is hardcoded.

- No fixed surface vocabulary on the website path. The design system declares the backgrounds the approved design uses, any count and names, as CSS variables, each with its text colors. Only pairs the design uses are checked. Universal accent-on-every-surface and accent/white rules removed. Each declared background emits working CSS with its own text colors.
  Surfaces: design-create-design-system SKILL.md:257, color-system.md:53-78, kit/pattern-tokens-template.yaml:142-183, kit/design-system-template.md:110, kit/quickref.md:44, libraries/tailwind-colors.md:145,151-153, scripts/verify-token-contrast.ts (own website reader, stops importing contrast-core.ts:98-119, numeric helpers shared, legacy stamps accepted); dev-build-astro libraries/tailwind-integration.md:54,74-87, tailwind-integration-reference.md:94-115.
- Section background has three states: inherit (omitted or empty), a named design background, or component-owned (a distinct field form recording component and variant, never a colliding name). The build never adds a background to a component that paints its own. Existing `bg-surface-*` values read as the CSS class of the matching declared background. No migration.
  Surfaces: design-create-compositions kit/contracts.md:45,61,72,80, quickref.md, page-composition.md, template-composition.md; design-create-components kit/contracts.md:451,462, libraries/tailwind-rule.md, whole-skill-default.md, canonical-sections client-gallery.md and service-area-grid.md; dev-build-astro page-assembly.md:194, whole-skill-default.md:296-297, kit templates, contracts.md.
- Removed: rule 20 and Gate 6 BACKGROUND_PARITY (contracts.md:321, validator:147,328), Check 16 Check 3 (composition-checks.js:221-233), closed-class rules, build re-alternation. Fixtures rewritten (background-parity-negative becomes a pass case). Revises L05.
- Q1 1a: one function script. Measured text contrast on the complete built inventory (custom, template, secondary, 404, thank-you, form-error), mobile and desktop, each declared scheme, in development-render-verify. Collector composites alpha and root backgrounds, covers parent text, records font size and weight. Image, gradient, opacity and pseudo-element cases are unresolved, never a pass: the agent obtains numeric pixel evidence next to the letters (W3C G18) or repairs and reruns. Failures go to the producer of the page. 4.5:1 text, 3:1 only at 18pt/14pt bold. Link and button text follow the text threshold (color-system.md:61-62 corrected). Token pairs are not held to universal 4.5:1 before rendering.
- Q2 2a: an agent rendered review of the finished site inside development-render-verify, reusing the test-audit-design-impeccable rendered-review method. Inputs: approved component library for component internals (html-artifact-fidelity.md:5), page mockup where one exists, approved composition otherwise. It owns every agent form judgment on the built site: approved colors delivered, section rhythm after conditionals, missing needed actions (cta-placement Taken), writer-shape fit (shape-acceptance Taken). Findings go to the owning producer, not a HALT.
- Q3 3a: satellite network off route. Its generated palette, contrast-core carrier rule, generator and versioned renderers stay unchanged, separated from the website reader.

Foreclosed: fixed base/card/elevated on the website path; build re-alternation (3c); per-page planned surfaces (3b); sampled contrast (1b); agent-only contrast by eye; client review as the only design check (2c); separate review phase (2b); satellite palette change in this chart (3b).

### From composition-contract chart fork cta-placement (CTA position), Taken

Operator 2026-10-06: Round 15 "1a |".

Reason (operator, recommended option): actions are checked for function, position and presence follow the approved design and the agent's purpose review.

- Remove CTA-terminal (rule 17) and CTA_TERMINAL_MISSING: kit/contracts.md:318, kit/quickref.md:52, build/page-composition.md:158, build/template-composition.md:179-182, finalize/composition-validator.md:241,301,326. No universal CTA presence rule replaces it. Revises delivered L05 compositions-rules D3 (closed issue website-build-contracts/compositions-rules brief (lines 4,11)). Geo, orphan and background checks keep their own forks.
- Function checks on every action the approved design shows, learned from approved evidence before output, on every dispatched family page:
  - Links: label and target kept as a pair, no blank or placeholder target, internal routes and fragments resolve, rendered activation reaches the destination. A real fragment is not a placeholder.
  - Phone/email match the business source. That does not prove calls or mail arrive.
  - Forms reuse form-integration stages (structure :24-32, provenance :63-79, consented delivery :81-123, browser :138-152). No provider call in composition finalize. Unproven delivery is recorded as unverified, not as an unwired form.
  - Conditional actions are checked where their condition applies. A required action must be present after conditions resolve. An optional action absent under its condition is not a defect.
- Agent review compares the design's actions with the page purpose. A missing needed action goes to the design owner or the operator. The composer never invents a closing CTA or certifies completeness from its own output.
- Landing pages keep their wireframe conversion path (arch-design-landing-wireframe path-mapping).
- Fixtures: verify-composition-rules-fixtures.js:55-63,126-130,163-185, verify-canonical-section-coherence-fixtures.js:174-179, test/aggregation.test.ts:58-69. Done cases: early form then details passes, action only in hero passes, policy page without sales CTA passes. Missing approved action, placeholder target, broken internal link and unwired form fail.

Foreclosed: universal next-step requirement (1b); CTA section anywhere (1c, seed #140 repair); presence HALT by page-type list.

### From form-status-archetypes chart fork archetype (Status page archetype), Taken

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 25 Q2: 2a.

Reason (operator, recommended option): status pages are built from the project itself, so they fit its layout and language.

- Finalize generates success and error pages from the project's layout, required props, locale, main landmark and existing status component, with copy from the page data file. Byte-copy of kit pages ends (page-assembly-finalize.md:199-220).
- One small shared lead script keeps behavior: lead once per form and session, query cleanup, no lead on direct visit, transport from resolved analytics config even when consent defers loading (thank-you.astro:31,45, LESSONS:70). Attribution comes from the actual submission, with no first-form default on shared status paths (:211). The formKey write on main-content (:48) has no reader and goes.
- The layout owns robots meta. Status pages request noindex through it.
- A project-owned page is not overwritten. It is checked for required behavior and repaired through its owner.
- Look and wording go to the rendered review (composition-contract surfaces 2a). thank-you.astro:31 stays a #170.1 negative fixture.
- Done criteria run generated output, not the kit (run.js:98): extra required layout prop, different main id, localized copy, shared and distinct status paths, GTM, GA4 direct, no analytics, delayed consent, reload.

Foreclosed: fixed per-project adapter (2b); string substitution on the kit.

### From verifier-boundaries chart fork dist-root (Canonical dist root), Taken

Operator 2026-10-06: Round 23 "1a | 2a".

Reason (operator, recommended option): one input names the built site, tied to the build that produced it, and a missing or wrong folder is a named error instead of a guess.

- inputs.dist_root everywhere built output is read. project_path stays for source and config reads.
- The build owner publishes the actual built root with a completed-build identity and expected route inventory after the build finishes (pattern-build-origin.cjs:15-21 saves only site/base today). The parent passes that exact path.
- dist-dir.js stops joining under the project (:13-15). Gate calls pass it (post-build-gate.md:178,193,196). Paragraph coverage (handoff.ts:48-58), image coverage (:151,207-227) and consent (verify-consent-lifecycle.js:37-38,207-229) read only dist_root.
- Missing, nonexistent, wrong type, empty, or a populated folder that is not the published build is a named input or build error. No fallback to project root, deliverable_dir or a previous phase, and no silent rebuild (css-output-coverage.md:42 included).
- Old direct CLI calls and fixtures migrate together. No alias.
- Negative cases: missing folder, empty folder, project root with unrelated HTML, two populated builds.

Foreclosed: dist_path name (2b); permanent alias; directory fallback; verifier-triggered rebuild.

### Scope of these decisions in this leaf
- From surfaces: Q2 2a only. Excluded to declared-surfaces-contrast: declared surfaces, section background states, removals, the Q1 contrast script and the Q3 satellite boundary.
- From cta-placement: only "Agent review compares the design's actions with the page purpose. A missing needed action goes to the design owner or the operator." The rest belongs to action-function-checks, which waits for this leaf.
- From shape-acceptance: writer-shape fit on the built site only. Extraction and its checks belong to agent-content-extraction.
- From archetype: "Look and wording go to the rendered review". Status page generation belongs to status-page-generation.
- From dist-root: this leaf is a consumer and reads built output only from `inputs.dist_root`.
- Accepted cross-leaf responsibility: this review is the named home for form findings that other leaves turn from HALTs into rendered-review findings (for example internal-gate-function in split-phase-gates). Those leaves add their item to this review's checklist in their own branch. This leaf does not wait for them, and they need not wait for it unless they write into its input contract.
- Excluded: per-page click census counts from the held cta-click-tracking issue (click-targets Taken). That input is added by its own leaf when it is handed off.
- Satellite network: off route.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or secrets. Outside calls are the model review itself.
- A model-judged check is tested with one known-acceptable and one known-unacceptable case at target size, and states what stays unproven.
- This leaf adds a model prompt. It runs one real review through its consumer (finding routing), names the property proved, and records it. The replay is re-recorded when the prompt, model or settings change, never hand-patched. No merge needs a live model run.
- Rendering uses the framework's browser connector, as the rendered-review method does today. Fixture sites are built once and committed as built output.
- Slow-run repair scope: a bug found in another leaf's code is fixed here only when no locked decision changes, no feature is added and no acceptance rule changes, with a fail-first test in the owning code's tests. The final proof must be valid at the final commit.
- Writer and checker share one rule: the review checklist names the same judgments the producers' guidance states (approved colors, actions, structure).

## Leaf architecture
Owned surfaces:
- A development-render-verify review step in the website blueprints and the advertising landing blueprint that run that phase.
- A review subroutine reusing `test-audit-design-impeccable` rendered-review method (html-artifact-fidelity.md:5 for component internals).
- Finding record format and routing to producers.

Interfaces:
- Input: `inputs.dist_root`, route inventory, approved component library path, mockup paths, approved compositions.
- Finding: `{ route, judgment: colors | rhythm | missing-action | shape-fit | status-page | <added by other leaves>, evidence, producer }`.

Exclusions: scripted contrast, action function checks, CTA rule removal, status page generation, click census.

Dependencies: dist-root-binding.
