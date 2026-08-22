# Seeded Issue

## User Intent Snapshot

The operator expects that author/developer annotations embedded in content JSON — research nuggets, schema-handoff notes, component markers, placeholder reminders, citation tags — never reach the live site as visible, user-facing text. The framework backs this expectation with a dist-level leak gate whose job is to catch authoring artifacts before HTML ships. The operator reasonably assumes that gate covers the annotation class, not just one syntactic form of it.

## Observed Symptom

Service pages shipped a visible authoring label at the top of their intro prose: `Citation Nugget: <definitional sentence>`, rendered from a source field of the form `> **Citation Nugget:** <sentence>`. Unlike the previously-seeded HTML-comment leak (corrupted `<!— … —>` delimiters that `marked` escaped into visible text), this form is **valid, well-formed markdown**: it renders to a clean `<blockquote><strong>Citation Nugget:</strong> …</blockquote>`. Nothing is malformed, nothing is escaped — the authoring label simply ships as ordinary body copy on a patient-facing page. Every build gate reported clean. The two leaks came from a single content-generation pass that embedded the same "citation nugget" annotation in two different vehicles (an HTML comment and a labeled blockquote); the earlier remediation swept only the comment vehicle, in at least one file editing one block while an untouched blockquote-form annotation sat a few lines above it in the same file.

## Expected Behavior

1. Authoring annotations must never appear as visible text in shipped output, regardless of the markup vehicle that carries them (HTML comment, blockquote label, bold run, bare prose sentence).
2. The framework's leak safety-net must fail the build when a known authoring label reaches rendered, user-facing text — not only when unrendered markdown *syntax* survives.
3. The framework should hold an explicit position on whether developer-facing annotations may live in shipped prose fields at all; if not, they belong in a renderer-ignored sibling field or are stripped at build.

## Violated Intent

The framework runs writer-prose JSON fields through a markdown processor and guards the output with the shared markdown-leak walker (`.claude/skills/_shared/libraries/markdown-leak-walker/`), run at build by `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` as the `markdown-leak-dist` gate. That walker's stated contract is to "prove writer markdown **syntax** has been rendered before HTML ships," and its match set is limited to leaked syntax markers: bold, single-asterisk emphasis, markdown links, line-start headings, inline code, image syntax, and table separator rows. The violation is that the *operator-facing promise* ("authoring artifacts do not reach the live site") is broader than the *implemented contract* ("unrendered markdown syntax does not reach the live site"). An annotation that renders to valid HTML carries no leaked syntax, so it is outside the walker's contract by construction and passes every gate. There is no framework surface that asserts the semantic property — that rendered prose is free of authoring labels.

## Why This Is Systemic

Two shared surfaces own this, not any one content file:

- **Content generation** emits authoring annotations directly into shipped prose fields, and does so in more than one vehicle. A single generation pass produced both a comment form and a blockquote-label form of the same annotation. The convention of embedding developer notes inside user-facing prose fields is emergent generator behavior with no documented boundary, so nothing constrains which vehicle appears or whether it is user-visible.
- **Verification** keys exclusively on markdown syntax. Because the only leak gate detects unrendered syntax, the entire class of "authoring lexeme rendered as valid prose" has no detector. This is the same structural hole the sibling seed identified for HTML comments, one level more general: even a perfectly-formed comment or blockquote that renders cleanly is invisible to a syntax-only walker.

A consumer project cannot close this centrally. It can only scrub the specific labels it happens to find, which neither prevents the next generation pass from reintroducing annotations nor gives any build a way to catch them. The durable fix lives in the framework's generation convention and its leak-gate contract.

## Broken Systemic Contract

The framework promises that authoring artifacts do not leak into rendered, user-facing output, and backs that promise with `markdown-leak-dist`. The contract is broken in two places:

- The generation step is permitted to place developer annotations inside shipped prose fields, with no rule forbidding it or normalizing where such notes live.
- The leak gate enforces a strictly *syntactic* invariant (no unrendered markdown syntax) while the promise is *semantic* (no authoring content). Any annotation that renders to valid HTML satisfies the gate and violates the promise. The gate reports clean on pages that visibly display authoring labels.

## Scope Of The Problem

Affects any consumer project whose content JSON carries developer annotations in prose fields and whose only leak safety-net is the syntax-scoped markdown-leak walker. This includes:

- Any generation pass (LLM authoring, doc import, template expansion) that embeds nuggets, schema-handoff notes, component markers, or placeholder reminders into user-facing prose.
- Any annotation vehicle that renders to valid HTML — labeled blockquotes, bold lead-ins, definition-style sentences — which the syntax walker cannot see.
- Any project relying on `markdown-leak-dist` as its authoring-leak guarantee, since that guarantee is syntactic and does not cover rendered-prose annotations.

## Recommended Direction

1. **Add a lexeme/deny-list leak detector over rendered visible text.** Extend or complement the markdown-leak walker with a check that scans the same stripped, entity-decoded visible-text stream for known authoring labels — for example `Citation Nugget`, `Schema guidance`, `placeholder:`, `component:`, `TODO`, `FIXME`, `handoff`, `draft note`. This is the only class of check that catches annotations which render as valid prose, because it keys on the authoring *word*, not the markup. Ship it as a distinct gate/finding (e.g. `authoring-lexeme-leak`) with file/line/column/snippet output, and add pass/fail fixtures mirroring the existing `markdown-leak/{pass,fail}` structure, including a fixture where a valid blockquote label renders cleanly yet must fail.
2. **Forbid authoring annotations inside shipped prose fields at the source.** Establish that developer notes never live in user-facing content strings: move them to a sibling `_notes`-style field the renderer ignores, or strip them at build. This removes the class at its origin rather than relying on detection alone.
3. **Document the annotation-residency rule** so future generation passes and importers have an explicit contract for where developer-facing notes may and may not appear, and so the leak gate's promise and coverage are stated to match.

## Acceptance Criteria

- [ ] A build gate fails when a known authoring label appears in rendered, user-facing text, independent of the markup vehicle (comment, blockquote, bold run, bare sentence) that produced it.
- [ ] Fixtures prove pass (clean prose) and fail (a valid-markdown blockquote label that renders cleanly, plus at least one other vehicle) for the new detector.
- [ ] The generation/authoring convention provably keeps developer annotations out of shipped prose fields (regression fixture: an annotation authored for a page does not appear in that page's rendered visible text).
- [ ] Framework documentation states whether developer annotations may appear in shipped content and, if not, where they live and how the build enforces it.
- [ ] Existing `markdown-leak` syntax fixtures continue to pass unchanged.

## Constraints And Exclusions

- The consumer-project file scrubs that removed the visible labels are app-local remediation and are out of scope for this framework issue.
- No change to the markdown renderer contract; the renderer behaved correctly by producing valid HTML from valid markdown. The gap is upstream (what may enter prose fields) and sideways (what the leak gate asserts), not in rendering.
- Sibling to `html-comment-annotation-leak`: that seed covers the *syntactic* vehicle (corrupted/escaped HTML-comment delimiters that leak as visible text and could be caught by a syntax pattern). This seed covers the *semantic* vehicle (authoring labels that render as valid prose and cannot be caught by any syntax pattern). Both originate from the same generation pass; the recommended lexeme detector here subsumes the comment case when the comment renders visibly, but the two seeds should be resolved together and their guidance kept aligned.

## Sanitized Evidence Summary

During post-launch maintenance on a consumer Astro site, service intro pages were found displaying the authoring label `Citation Nugget:` as visible body copy. The source prose fields carried `> **Citation Nugget:** <sentence>` — valid markdown that renders to a clean blockquote, so no unrendered syntax survived and the `markdown-leak-dist` gate reported clean. Investigation traced the labels to a single content-generation pass that had also produced HTML-comment-form annotations of the same "citation nugget"; an earlier remediation had swept only the comment form, in one instance editing a testimonials block while a blockquote-form label remained untouched in the same file. All occurrences of the visible label were scrubbed locally. The framework-level generation convention (annotations in shipped prose fields) and detection gap (leak gate keyed on markdown syntax, not authoring lexemes) remain open.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- `.claude/docs/reference-index.md`
- `issues/P-draft-html-comment-annotation-leak.md`

## Doc/Code Tensions

1. **Gate promise vs. gate scope.** `markdown-leak-walker.md` frames the walker as the guard that authoring syntax does not reach rendered HTML, and the operator generalizes that to "authoring artifacts do not reach the live site." The implemented `LEAK_PATTERNS` in `index.js` match only markdown *syntax* markers (bold, emphasis, links, headings, inline code, images, table separators). Annotations that render to valid HTML carry no such markers, so the doc's promise is broader than the code's coverage for the whole rendered-prose annotation class.

2. **Annotation-residency convention is undocumented.** Developer annotations appear inside user-facing prose fields (research nuggets, schema-handoff notes, component/placeholder markers) with no framework doc establishing whether that is permitted, which field they belong in, or how they are stripped. The convention exists only as emergent generation output, which is exactly why a generation pass can place a user-visible label into shipped prose with nothing to catch it.
