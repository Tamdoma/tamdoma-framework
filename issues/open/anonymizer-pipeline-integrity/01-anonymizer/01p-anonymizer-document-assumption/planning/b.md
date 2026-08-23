# Position

Use extension-declared markup kinds, fragment parsing for `.svg`, and a separate verifier check for authored SVG root preservation. Keep HTML on its existing document-only checked path.

Interview scan: scope scanned; decision triggers scanned; acceptance criteria scanned; non-goals scanned; risk/rollout posture scanned; material fuzz: none.

### C1 — Centralize extension-based classification

Recommendation: Add a closed classifier in the shared DOM layer: `.html` maps to `html-document`, `.svg` maps to `svg-fragment`, and unsupported extensions raise an error. Do not inspect content to choose a parser.

Evidence: Class hashing already branches on `.html` and `.svg` at `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses`. Both re-salt passes converge on the extension dispatcher at `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:rewriteTextRefs`.

Smallest safe change: Define the markup-kind type and extension classifier in `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`, then use it wherever HTML or SVG parsing is selected.

Verify: Unit-test both supported mappings and the unsupported-extension error, then confirm both rewrite scripts call the shared classifier.

### C2 — Parse SVG as a fragment in every DOM traversal

Recommendation: Add one shared parsing entry point that delegates `html-document` to `parseHtml` and `svg-fragment` to `parseHtmlFragment`. Use it for SVG class collection, SVG rewrites, re-salt rewrites, and verifier residual scans. Leave checked HTML serialization unchanged.

Evidence: `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:parseHtml` fabricates document structure, while `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:parseHtmlFragment` retains a direct SVG child. The defective SVG paths are `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:rewriteSvgClasses`, `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:rewriteSvgRefs`, and `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:htmlResiduals`.

Smallest safe change: Replace only SVG-facing `parseHtml` calls with the shared classified parser and serialize the resulting fragment through `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:serializeHtml`. Keep `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:rewriteHtmlClassesChecked` and `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:rewriteHtmlRefsChecked` on full-document checked serialization.

Verify: Assert that SVG traversal still rewrites class, style, script, and asset-reference tokens while serialization starts with the authored SVG root and contains no authored `html`, `head`, or `body` wrapper.

### C3 — Verify the declared input kind against the authored output root

Recommendation: Add a named `markup_root_type_preserved` check. For each processed `.svg`, treat the extension-declared input descriptor as `svg-fragment/svg` and derive the output descriptor from the earliest source-located element. Fail unless that authored root is `svg` and no authored document wrapper precedes it.

Evidence: Full-document parsing records source locations at `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:parseHtml`, allowing generated parser wrappers to be distinguished from authored wrappers. Existing HTML structure enforcement remains separate at `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:htmlStructureIntact`.

Smallest safe change: Add a shared authored-root descriptor helper, include `markup_root_type_preserved` in `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization`, and add failure context containing path, expected kind, expected root, actual kind, and actual root. Do not merge this result into `html_structure_intact`.

Verify: A direct SVG passes. A `.svg` containing serialized `html/head/body` wrappers fails this named check with `icon.svg` and both expected and actual descriptors in the error context.

### C4 — Replace the promoted-SVG expectation with pipeline coverage

Recommendation: Convert the existing structural regression into the positive end-to-end contract and add a verifier-negative case for a promoted SVG.

Evidence: `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts:standalone svg keeps the existing unchecked serialization behavior` already exercises `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts:runPipeline` and derives the contracted class mapping. Hermetic fixture conventions are provided by `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture`, consistent with `.claude/docs/architecture.md:Verification`.

Smallest safe change: Update that test to require a direct `svg` root, absent document wrappers, mapped class and style tokens, and successful verification. Preserve `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts:standalone svg executable inline scripts halt with path attribution` unchanged, and add only the focused negative verifier fixture.

Verify: Run `bun test ./.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`, the complete `dev-anonymize-dom` test directory, `bun run hooks:typecheck`, and `bun run hooks:verify`.

# Recommended Direction

Centralize extension-based classification, route SVG through the existing fragment parser in every DOM traversal, and add a separate authored-root verifier check. Keep HTML on the current full-document checked path.

# Simpler Alternative

Change only `rewriteSvgClasses` and `rewriteSvgRefs` to call `parseHtmlFragment`. Reject this option because `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses` and `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:htmlResiduals` would retain a different parser contract, and the promoted-root regression would lack an explicit verification failure.

# Checklist

- [ ] A1 Add the closed markup-kind classifier and shared parser.
- [ ] A2 Route all SVG DOM traversals through fragment parsing.
- [ ] A3 Keep both checked HTML rewrite functions unchanged.
- [ ] A4 Add `markup_root_type_preserved` with structured root details.
- [ ] A5 Update the full-pipeline SVG regression and add the verifier-negative case.
- [ ] A6 Preserve inline-script path attribution and run the existing HTML suite.
- [ ] A7 Run targeted tests, type checking, and full hook verification.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
|---|---|---|---|---|---|
| F1 | Markup classification | Closed extension mapping | Existing dispatch already knows the asset type and both passes can share it deterministically. | A newly supported markup extension must be added explicitly. | C1 |
| F2 | SVG parse model | Shared fragment parser path | It preserves the authored SVG root without changing document HTML behavior. | Missing one SVG call site would leave inconsistent behavior. | C1,C2 |
| F3 | Root verification | Separate authored-root and document-type check | It catches explicit promoted wrappers while retaining the existing HTML structure contract. | Root detection must distinguish authored nodes from parser-generated nodes. | C3 |
| F4 | Regression strategy | Positive full-pipeline SVG test plus negative verifier fixture | It covers both rewrite passes, final serialization, and named verifier failure. | Focused coverage must retain executable-script attribution and existing HTML tests. | C4 |

## Outside Frame

Do not change contrast-core, stylesheet resolution, carrier reservation, SVG synthesis, brand identity wiring, HTML hashing semantics, or network behavior. Do not add favicon-specific handling or content sniffing.

## Rebuttal Addendum

### Rebuttal Round 1

- **a-F3 / b-C1 — dispute.** Centralizing the existing extension rules in `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` prevents `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses` and `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:rewriteTextRefs` from choosing different parsers. Keep one closed classifier and route every HTML/SVG parse selection through it.
- **a-F5 / b-C3 — amend.** Agree that `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` must verify the finished dist without an input copy. Retain `markup_root_type_preserved`: infer the expected `svg-fragment/svg` descriptor from `.svg`, derive the actual root from source-located authored output, and reject a different root or authored html/head/body wrapper.
- **a-F6 / b-C4 — agree.** Rewrite `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` and its `.claude/docs/reference-index.md` row in place. Add only the focused negative verifier fixture, while preserving the existing inline-script halt test.
- **A9 response: out-of-scope.** The adjacent systems listed in slot b's outside frame are unnecessary to correct extension-directed SVG parsing and verify root preservation.

## Addendum Log

This is the independent slot-b planning position based on the supplied docs-first and live-code evidence.
