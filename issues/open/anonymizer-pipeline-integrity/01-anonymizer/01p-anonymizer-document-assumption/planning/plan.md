# Planning Brief

Series: `issues/open/anonymizer-pipeline-integrity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-anonymizer`
Issue root: `issues/open/anonymizer-pipeline-integrity/01-anonymizer/01p-anonymizer-document-assumption/`

## User Intent Snapshot

- Requested change: Anonymizer parses standalone SVG assets with a full-document HTML parser, reparenting them under a fabricated html shell
- Outcome sought: A standalone `.svg` asset processed by the anonymizer serializes back out SVG-rooted, carrying only the contracted token renames, so favicons and logos render in browsers after a full build+anonymize run.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Planning must settle how markup inputs are classified (HTML document vs non-document root), which parser each class gets in each pass, and where the root-preservation assertion lives in the verifier.

## Observed Symptom

favicon.svg and logo.svg refuse to render after anonymization

## Expected Behavior

non-document markup keeps its original root element through both rewrite passes

## Scope Of The Leaf

`dev-anonymize-dom` parse passes and shared DOM layer:

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `parseHtml` (`parse5.parse`, the promoting parser), the already-exported but unused `parseHtmlFragment` (`parse5.parseFragment`), `serializeHtml`, `serializeHtmlChecked`.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — `rewriteSvgClasses` (parses SVG with `parseHtml`, serializes with plain `serializeHtml`) and the `.svg` collection walk inside `hashCssClasses`.
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` — both `parseHtml` call sites; the second rewrite pass must classify identically to the first.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — `htmlResiduals` also parses `.svg` files with `parseHtml`; new per-file root/document-type preservation assertion lands here.
- Sibling boundaries: no change to `contrast-core.ts`, no change to the `stylesheets_resolvable` check (leaf 03), no carrier reservation work (leaf 02), no changes to SVG synthesis or `brand-identity-wiring` surfaces.

## Deliverables

- Input classification + fragment-parse path for non-document markup in `dev-anonymize-dom` (shared helper in `libraries/dom-utils.ts`, consumed by `scripts/hash-css-classes.ts` and `scripts/re-salt-inner-content-hashes.ts`).
- Root-preservation assertion in `scripts/verify-post-anonymization.ts` (a processed markup asset's root element must match its input's root).
- End-to-end SVG regression fixture in `.claude/skills/dev-anonymize-dom/test/` asserting `<svg>` root out, no injected `<html>/<head>/<body>`, and token renames applied.
- Updated existing tests where they encode the promoting behavior (`structural-integrity.test.ts` documents "preserved unchecked SVG behavior" per the reference index).

## Recommended Direction

classify markup inputs and parse non-document markup with a fragment parser, plus a root-preservation assertion

## Detailed Checklist

- Ground first:
  - [ ] `libraries/dom-utils.ts:parseHtml` / `parseHtmlFragment` — confirm fragment parse round-trips SVG without wrapper injection and what `sourceCodeLocationInfo` implies.
  - [ ] `scripts/hash-css-classes.ts:rewriteSvgClasses` and the `.svg` branches of `hashCssClasses` — every SVG parse/serialize site.
  - [ ] `scripts/re-salt-inner-content-hashes.ts` — whether `.svg` files flow through it, and both `parseHtml` call sites.
  - [ ] `scripts/verify-post-anonymization.ts:htmlResiduals` — the `.svg` parse there inherits the same promotion.
  - [ ] `test/structural-integrity.test.ts` — the existing "preserved unchecked SVG behavior" coverage the change must update, not silently break.
- Classification and parse:
  - [ ] Decide the classification predicate (root-element sniff vs file extension) and define it once in `dom-utils.ts`.
  - [ ] Route non-document markup through `parseHtmlFragment` (or equivalent root-preserving parse) in both rewrite passes.
  - [ ] Verify `serializeHtml` of a fragment-parsed SVG is byte-stable modulo contracted renames (idempotency suite must stay green).
- Verification:
  - [ ] Add the root-preservation assertion to post-anonymization verification with a named check key and failure detail naming the file.
  - [ ] Regression fixture: standalone SVG through the full pipeline; assert `<svg>` root and absence of `<html>/<head>/<body>`. Verify: `bun test .claude/skills/dev-anonymize-dom/test/` green.
  - [ ] Preservation: existing HTML-document rename semantics unchanged — `css-class-rewrite-correctness.test.ts`, `idempotency.test.ts`, `output-determinism.test.ts` green.

## Acceptance Criteria

- A standalone `.svg` asset processed by the anonymizer serializes back out SVG-rooted, with no injected `<html>/<head>/<body>` wrapper, carrying only the contracted token renames.
- Both markup-rewriting passes classify input document type identically; neither promotes a non-document input to an HTML document.
- The post-anonymization validation stage fails when a processed markup asset's root element differs from its input's root.
- A regression test in `dev-anonymize-dom/test/` exercises an SVG asset end-to-end and asserts SVG-root preservation.
- SVG end-to-end regression fixture passes and post-anonymization validation asserts document-type preservation.

## Constraints And Exclusions

- no change to hashing semantics for HTML documents
- Do not narrow the fix to favicons; fix at the parser-selection layer, not a favicon special-case.
- Do not treat the already-applied local network repair as the systemic fix; this leaf supersedes the in-place patch.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` - `parseHtml` is `parse5.parse` (promoting); `parseHtmlFragment` already exported and unused; `serializeHtmlChecked` policy layer.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - `rewriteSvgClasses` parses SVG via `parseHtml` and serializes unchecked; `.svg` files also parsed in the collection walk.
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` - second rewrite pass, two `parseHtml` call sites.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` - `htmlResiduals` parses `.svg` with `parseHtml`; verifier has no root-preservation check.
- `.claude/docs/reference-index.md` - anonymizer pipeline row and `structural-integrity.test.ts` row ("preserved unchecked SVG behavior").
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The anonymizer is documented as a structure-preserving token-rename transform (reference-index row, skill naming), but both rewrite passes and the verifier's own SVG reads apply a full-document HTML parse that promotes non-document markup — the stated contract is violated for a whole input class.
- `test/structural-integrity.test.ts` is indexed as covering "preserved unchecked SVG behavior": the current test suite locks in the unchecked (promoting) SVG path rather than guarding against it.

## Addendum Log

- 2026-08-23 materialized from series `anonymizer-pipeline-integrity` (batch 1 of the 2026-08-23 consolidation proposal); seed `issues/open/anonymizer-document-assumption.md` is this leaf's mandatory planning input. Zero-question grill: brief resolves scope, triggers, acceptance, non-goals, and risk posture; fail-closed defaults recorded — inspector_2 judge, merge_hold no, smallest-safe-change on, decline-new-stores on, park-on-doubt on.
