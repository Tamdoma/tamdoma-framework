# Seeded Framework Issue

## User Intent Snapshot

The operator expected that author/developer annotations embedded in content JSON (schema-guidance notes, component markers, placeholder reminders, citation tags) would never surface as visible text on the live site. Instead, annotations written as HTML comments were typographically corrupted during content generation — the ASCII comment delimiters `<!--` / `-->` became em-dash forms `<!—` / `—>` — and because those are not valid HTML comment syntax, the markdown renderer escaped them and printed them as visible body text. No framework gate caught the leak; a human spotted `<!— citation-nugget —>` rendered on a service page.

## Observed Symptom

A service page rendered the literal text `<!— citation-nugget —>` inline above a citation blockquote. Investigation found the same defect across 22 content files from a single content-generation pass: 20 product files (`<!— Schema guidance for developer handoff —>`), one service testimonials placeholder (`<!— component: testimonial-carousel —>` / `<!— placeholder: … —>`), and one service intro (`<!— citation-nugget —>`). The common cause: what were meant to be HTML comments had their `--` delimiters replaced by em-dashes (U+2014), so `marked` refused to treat them as comments and escaped them to `&lt;!— … —&gt;` visible text. Two of the 22 were on user-facing render paths; the rest sat in a block the template never emits, so they were latent but equally invalid.

## Expected Behavior

1. Content-generation should never emit HTML comment delimiters with typographic (smart-dash) substitution. Comment syntax is code, not prose, and must retain ASCII `<!--` / `-->`.
2. Failing that, a verification gate should catch HTML-comment / author-annotation leakage in built output — both the corrupted-and-escaped form (`&lt;!—`) and any raw author annotation that reaches shipped HTML — before deployment.
3. The framework should have an explicit position on whether developer-facing annotations (schema handoff notes, component markers, placeholders) belong in shipped content at all, or should be stripped at build.

## Violated Framework Intent

The framework runs writer-prose JSON fields through a markdown processor (`marked`) via `set:html={md(...)}`. That processor is correct: it escapes anything that is not valid HTML. The intent violation is upstream and sideways of it:

- **Content generation**: the pipeline that produced these files applied typographic normalization (straight quotes → curly, `--` → em-dash) indiscriminately, including inside HTML comment delimiters, silently converting valid comment syntax into visible-text-producing garbage.
- **Verification**: the framework owns a dist-level leak gate (`_shared/libraries/markdown-leak-walker`, driven by `dev-build-astro/scripts/verify-markdown-leak.js`) whose whole job is to catch unrendered authoring syntax in built HTML. Its `LEAK_PATTERNS` set covers bold, italic, markdown links, headings, inline code, images, and tables — but has **no pattern for HTML comment markers** (neither ASCII `<!--`, nor the em-dash `<!—`, nor the escaped `&lt;!—`). This entire class of leak passes the gate clean.

## Why This Is Framework-Owned

The framework owns (a) the content-generation/typography normalization behavior that corrupted the delimiters, (b) the markdown-leak-dist gate and its pattern set, and (c) the authoring convention of embedding developer annotations as HTML comments inside content JSON. The consumer project cannot fix the class centrally: it can only scrub the 22 files by hand (done), which does nothing to prevent the next generation pass from reproducing the corruption or to catch it if it does. The durable fix lives in the framework's generation and verification surfaces.

## Broken Systemic Contract

The framework promises that authoring syntax does not leak to rendered output, and backs that promise with the markdown-leak-dist gate. The contract is broken in two places:

- Typographic normalization is applied to code-syntax substrings (HTML comment delimiters), not just prose punctuation.
- The leak gate's pattern set is scoped to markdown inline/block syntax and omits HTML-comment / annotation leakage entirely, so the promise is not actually enforced for this class — the gate reports clean on pages that visibly leak `<!— … —>`.

## Scope Of The Framework Problem

Affects any consumer project whose content JSON carries developer annotations as HTML comments and whose content passes through a typography-normalizing generation step. This includes:

- Projects where writers/generators embed schema-handoff notes, component markers, or placeholders as `<!-- … -->` in prose fields
- Any pass (LLM generation, doc import, "smart punctuation" formatter) that rewrites `--` to em-dash across content
- Any project relying on markdown-leak-dist as its safety net, since that net has a hole for this class

## Recommended Direction

1. **Extend the leak-walker pattern set**: add an `html-comment-leak` pattern that flags HTML comment markers in scanned text segments — ASCII (`<!--` / `-->`), typographic (`<!—` / `—>`), and entity-escaped (`&lt;!--`, `&lt;!—`). This is the highest-value fix: it closes the detection hole regardless of how the annotation got there. Add pass/fail fixtures mirroring the existing `markdown-leak/{pass,fail}` structure.
2. **Protect code-syntax during content typography normalization**: whatever step converts `--` to em-dash must exclude HTML-comment delimiters (and other code-syntax spans). Simplest guard: never transform `--` when adjacent to `<!` or `>`; better: tokenize and skip comment spans.
3. **Decide the fate of dev annotations in shipped content**: if schema-handoff / component / placeholder notes are developer-facing only, strip them from prose at build (or forbid them in content JSON and move them to a sibling `_notes` field the renderer ignores) rather than shipping them as HTML comments in production source.

## Acceptance Criteria

- [ ] The markdown-leak-walker flags HTML comment markers (ASCII, em-dash, and entity-escaped) as a distinct `html-comment-leak` finding with file/line/column/snippet
- [ ] Fixtures prove pass (no comment markers) and fail (each of the three marker forms) for the new pattern
- [ ] The content-typography normalization step provably leaves `<!-- … -->` delimiters ASCII and intact (regression fixture: input containing an HTML comment survives normalization unchanged)
- [ ] Framework documents whether developer annotations may appear in shipped content, and if not, the build strips or rejects them
- [ ] Existing markdown-leak fixtures continue to pass

## Constraints And Exclusions

- The 22 consumer-project file scrubs are app-local remediation and out of scope for this framework issue
- No change to `marked` or the `md()`/`mdInline()` rendering contract — the renderer behaved correctly by escaping invalid comment syntax
- Distinct from `P-draft-markdown-enforcement-coupling`: that issue is bare `{variable}` interpolation of markdown-bearing props (rendering-path gap); this issue is corrupted/leaked HTML-comment annotations that slip through a correctly-wired `md()` path and past the leak gate's pattern set

## Sanitized Evidence Summary

During post-launch maintenance on a consumer project, a service page was found rendering `<!— citation-nugget —>` as visible text above a citation blockquote. The source JSON contained em-dash comment delimiters (`<!— … —>`) instead of ASCII (`<!-- … -->`). A sitewide sweep found 22 files with the identical corruption from one generation pass — 20 product `Schema Markup Notes` blocks, one TMS testimonials placeholder, one anemia-support intro. `marked` (GFM) escapes the invalid delimiters to `&lt;!— … —&gt;`, producing visible text; a valid `<!-- -->` comment would have passed through invisibly. The dist-level markdown-leak gate did not flag any of it because its `LEAK_PATTERNS` do not include HTML comment markers. Remediation converted all delimiters back to ASCII comments; the framework-level generation and detection gaps remain.

## Framework Context Anchors

### Skills
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/`

### Documentation
- `.claude/docs/framework-overview.md`
- `.claude/docs/validation.md`
- `.claude/docs/reference-index.md`

### Workflow
- `.claude/workflow/skill-shape-contract.md`

### Principles
(none consulted)

### Root Artifacts
(none consulted)

## Doc/Code Tensions

1. **Leak-walker scope vs. its stated purpose**: `markdown-leak-walker.md` frames the walker as the guard against authoring syntax reaching rendered HTML, but the implemented `LEAK_PATTERNS` cover only markdown inline/block constructs. HTML comments — a common authoring-annotation vehicle in this framework's content JSON — are outside the pattern set, so the doc's promise is broader than the code's coverage.

2. **Annotation convention is undocumented**: developer annotations appear as HTML comments across 20+ product files (`Schema Markup Notes` blocks) and service placeholders, but no framework doc establishes that convention, whether such annotations are allowed in shipped content, or how they should be delimited/stripped. The convention exists only as emergent generation output, which is exactly why a typography pass could corrupt it unnoticed.
