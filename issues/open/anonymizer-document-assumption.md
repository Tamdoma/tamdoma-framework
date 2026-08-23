Archived: imported into anonymizer-pipeline-integrity/anonymizer-document-assumption on 2026-08-23
# Seeded Issue

## User Intent Snapshot

The satellite-network build path anonymizes every built site through `dev-anonymize-dom`, which rewrites CSS class tokens in lockstep across CSS, HTML, and JS so the network is hard to fingerprint. The operator expects anonymization to preserve every asset it touches byte-for-byte except for the token renames it is contracted to perform. Standalone SVG assets (per-site `favicon.svg`, `logo.svg`) pass through this stage and must remain valid, browser-renderable SVG afterward so the favicon shows in the browser tab and the logo renders on-page.

## Observed Symptom

After a full build+anonymize run, every site's `favicon.svg` was served with an HTTP 200 and was correctly linked from `<head>`, yet no favicon rendered in any browser tab. The on-disk anonymized `favicon.svg` files had been rewritten from a valid SVG document into markup whose root element was `<html>`, with the original `<svg>` demoted into an injected `<body>`. Browsers refuse to paint an `image/svg+xml` resource whose root is not `<svg>`, so the favicon silently failed on all 10 sites. Any standalone markup file whose root is not `<html>` — SVG assets being the concrete case here — is corrupted the same way whenever the anonymizer's HTML-rewriting passes touch it.

## Expected Behavior

The anonymizer's class/reference rewriting passes should preserve the document type of each markup file they process. A standalone SVG file must serialize back out as an SVG-rooted document (no injected `<html>/<head>/<body>` wrapper), carrying only the token renames the stage is contracted to apply. A file that is not an HTML document must not be reshaped into one.

## Violated Intent

`dev-anonymize-dom` is contracted to be a *structure-preserving* transform: it renames tokens across coupled files and must not otherwise alter the artifacts. Reparenting an SVG document under a fabricated HTML shell is a structural mutation far outside the token-rename contract, and it silently destroys a deliverable (the favicon) that the build produced correctly.

## Why This Is Systemic

The defect is in a shared framework skill, not in any per-network config or per-site authoring. The HTML-rewriting passes parse every markup input with a full-document HTML parser (`parse5.parse`) and re-serialize it. A full-document parser, by specification, wraps any input that lacks `<html>/<head>/<body>` in exactly those elements — so every non-document markup file the passes touch is silently promoted to an HTML document. The choice of parser encodes an unstated assumption that *all markup inputs are HTML documents*. Any network that ships file-based SVG assets (the deterministic favicon/logo synthesis path is the default for asset-less fabricated-business networks) runs those assets through this stage and inherits the corruption. Nothing in the input is at fault; the transform is wrong for a whole class of its own inputs.

The post-anonymization validation stage did not catch it, because it validates the token-rename roundtrip and HTML well-formedness, not the per-file markup-*type* integrity of standalone non-HTML assets — so a corrupted SVG passes validation as long as its (now HTML-wrapped) markup is well-formed.

## Broken Systemic Contract

A structure-preserving transform must preserve the document type of each artifact it processes. The anonymizer instead applies a full-document HTML parse-and-serialize to every markup file uniformly, which is only lossless for inputs that are already HTML documents. For SVG-rooted (and, generally, any non-`<html>`-rooted) markup, the parse step fabricates a document wrapper the input never had, and the serialize step writes that wrapper to disk. There is no branch that detects a non-document input and parses it as a fragment/standalone root instead, and no validation gate that asserts a processed SVG asset still has an `<svg>` root.

## Scope Of The Problem

- **Primary surface:** the two HTML-rewriting passes in `dev-anonymize-dom` that parse markup as a full HTML document before rewriting — the class-hashing pass and the inner-content re-salting pass. Both apply the document-level parser to every markup file, including standalone SVG assets.
- **Secondary surface:** the post-anonymization validation stage, which has no per-file assertion that a non-HTML markup asset retains its original root element / document type after processing.
- **Out of scope:** the deterministic SVG synthesis that *produces* the assets (it emits valid SVG); the token-rename logic itself (correct for its intended HTML inputs); the separate identity-source and logo-wiring defects (tracked under `brand-identity-wiring`); any one-off local remediation of the `comfort-first-hvac-2026-q3` network's already-corrupted assets.

## Recommended Direction

1. Before parsing, classify each markup input by whether it is an HTML document or a non-document markup root (e.g. SVG). Parse HTML documents with the document parser and non-document markup with a fragment/standalone-root parser so the serialized output preserves the original root element. Apply this uniformly to every pass that parses markup (both the class-rewrite pass and the inner-content re-salt pass), so the two passes cannot disagree on document type.
2. Add a post-anonymization assertion that every processed markup asset retains its original root element / document type — specifically, that a file that entered as SVG-rooted exits SVG-rooted — so a future reintroduction of document-wrapping fails the stage instead of shipping silently.
3. Add a regression fixture: run a standalone SVG asset through the full anonymize pipeline and assert the output root is `<svg>` and no `<html>/<head>/<body>` wrapper was introduced.

## Acceptance Criteria

1. A standalone `.svg` asset processed by the anonymizer serializes back out SVG-rooted, with no injected `<html>/<head>/<body>` wrapper, carrying only the contracted token renames.
2. Both markup-rewriting passes classify input document type identically; neither promotes a non-document input to an HTML document.
3. The post-anonymization validation stage fails when a processed markup asset's root element / document type differs from its input.
4. A regression test in `dev-anonymize-dom/test/` exercises an SVG asset end-to-end and asserts SVG-root preservation.
5. A full network build+anonymize produces `favicon.svg`/`logo.svg` files that browsers render (valid `image/svg+xml`, `<svg>` root).

## Constraints And Exclusions

- Do not narrow the fix to favicons; the defect is document-type promotion for any non-HTML markup input, and the fix must be at the parser-selection layer, not a favicon special-case.
- Do not alter the token-rename semantics for genuine HTML documents.
- Do not fold this into `brand-identity-wiring`; that issue covers which name seeds the brand mark and whether the logo is wired into the header. This issue is specifically that the anonymizer corrupts standalone SVG markup regardless of identity correctness. (Note: `brand-identity-wiring` currently asserts "the favicon *is* linked and renders" — this issue corrects that assumption for the anonymized output.)
- Do not treat the local repair already applied to the current network as the systemic fix; the systemic fix is the parser-selection + validation-assertion change, and this issue supersedes the in-place patch.

## Sanitized Evidence Summary

In a fully built and anonymized 10-site satellite network, each site's `favicon.svg` was correctly synthesized as valid SVG, correctly linked from `<head>`, and served with HTTP 200, yet rendered in no browser tab. Inspection of the on-disk anonymized assets showed the SVG document had been reparented under a fabricated `<html>/<head>/<body>` shell, making the root element `<html>` rather than `<svg>`; browsers decline to render an `image/svg+xml` resource with a non-`<svg>` root. The corruption was traced to two markup-rewriting passes that parse every input with a full-document HTML parser (which wraps any wrapper-less input in `<html>/<head>/<body>` by specification) and re-serialize the result. Standalone SVG assets are the concrete corrupted class; the underlying fault is the uniform full-document parse of all markup inputs. The stage's own post-processing validation did not flag it, as it checks token-rename roundtrip and HTML well-formedness rather than per-file document-type preservation of non-HTML assets.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`
- `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts`
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`
- `.claude/docs/reference-index.md`
- `seo/satellite-network/comfort-first-hvac-2026-q3/site-1/07-build/public/favicon.svg`

## Doc/Code Tensions

- **Structure-preserving transform vs. document promotion — diverged.** The anonymizer is documented and named as a token-rename/structure-preserving transform, but its markup-rewriting passes apply a full-document HTML parse to every input, which promotes non-document markup (SVG) to an HTML document. The stated contract (preserve structure, rename tokens) is violated for a whole class of inputs the stage routinely receives.
- **Post-anonymization validation coverage — diverged.** The validation stage is positioned as the guard that the anonymized output is still correct, but it asserts HTML-oriented well-formedness and rename roundtrip, not per-file document-type integrity of non-HTML assets, so it passed corrupted SVG. The guard's coverage is narrower than its role implies.
