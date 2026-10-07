# Design: declared-surfaces-contrast

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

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
- From surfaces: the Round 16 direction, declared surfaces, three-state section background, removals, Q1 1a contrast script and Q3 3a satellite boundary. Excluded: Q2 2a agent rendered review (finished-site-review).
- From dist-root: this leaf is a consumer. It reads built output only from `inputs.dist_root`. Publishing the identity and inventory belongs to dist-root-binding.
- The approved colors on the live site are judged by finished-site-review, not by this script.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth or secrets. Outside calls are the recorded model runs below. (B)
- This leaf changes producer, composer and component instructions (design-create-design-system color-system, design-create-compositions page and template composition, design-create-components tailwind rule). Each runs once for real, the smallest invocation that crosses the changed instruction: one design-system run (named backgrounds with text colors, accepted by the emitter and verify-token-contrast), one composer run (three-state section background, accepted by the validator, shared with composition spine stage 2 when its fixture covers all three states) and one component run (component-owned background, no build background). Runs go through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5 passed, Haiku fails the tier check). Recordings are replayed in `bun run hooks:selftest` and feed the built fixture site, never hand-patched. (B)
- Measured contrast on rendered pages is browser behavior. It is proven end to end on a built fixture site with Playwright (headless Chromium, trace on, no video). The report records the artifact path.
- Token CSS emission and section-background states are proven at the build boundary on fixtures. Numeric contrast helpers may have unit tests.
- "Unresolved, never a pass" is tested with one image-backed section. The agent's pixel-evidence step (W3C G18) is a repair path, not a scripted pass.
- Fixtures encoding parity are false. background-parity-negative becomes a pass case, and others are deleted with their reason.

## Leaf architecture
Owned surfaces:
- `design-create-design-system`: SKILL.md:257, color-system.md:53-78 (:61-62 corrected), kit/pattern-tokens-template.yaml:142-183, kit/design-system-template.md:110, kit/quickref.md:44, libraries/tailwind-colors.md:145,151-153, scripts/verify-token-contrast.ts (own website reader, stops importing contrast-core.ts:98-119, numeric helpers shared, legacy stamps accepted).
- `dev-build-astro`: libraries/tailwind-integration.md:54,74-87, tailwind-integration-reference.md:94-115, page-assembly.md:194, whole-skill-default.md:296-297, kit templates, contracts.md, composition-checks.js:221-233.
- `design-create-compositions`: kit/contracts.md:45,61,72,80,321, quickref.md, page-composition.md, template-composition.md, composition-validator.md:147,328.
- `design-create-components`: kit/contracts.md:451,462, libraries/tailwind-rule.md, whole-skill-default.md, canonical sections client-gallery.md and service-area-grid.md (background parts).
- The contrast script and its development-render-verify wiring in the website and landing blueprints that run that phase.

Interfaces:
- Section background: omitted or empty (inherit), `<declared-name>`, or `{ component_owned: { component, variant } }`.
- Contrast finding: `{ route, viewport, scheme, selector, ratio, threshold, state: fail | unresolved, producer }`.

Exclusions: satellite network files, agent rendered review, the spine (this leaf reads built output, not extraction data).

Dependencies: dist-root-binding.
