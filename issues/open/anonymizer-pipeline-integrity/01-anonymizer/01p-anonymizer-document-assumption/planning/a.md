# Position

Interview scan: five surfaces scanned (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture); material fuzz: none. The brief carries no open, TBD, or deferred item, and the materialization grill recorded operator-locked fail-closed defaults (`## Addendum Log`).

### C1 — Only two call sites write SVG back to disk

- Recommendation: scope the parser change to the two `.svg` write paths and leave every read-only `.svg` parse untouched.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:rewriteSvgClasses` and `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:rewriteSvgRefs` are the only functions that parse an `.svg`, mutate it, and return bytes that get written. The other three `.svg` parses discard their tree: `hash-css-classes.ts:hashCssClasses` (class-token counting walk), `verify-post-anonymization.ts:htmlResiduals` (fingerprint/primitive-class scan), `permute-non-semantic-dom.ts:inlineStyleSources` (`:first-child` risk scan).
- Smallest safe change: change the parse call at those two sites; add nothing to the other three.
- Verify: the injected `html`/`head`/`body` nodes carry no `attrs` and no `class`, so the three read-only walks return identical results either way — `bun test .claude/skills/dev-anonymize-dom/test/` stays green with the read-only sites unmodified.

### C2 — `parseHtmlFragment` is already exported, unused, and root-preserving

- Recommendation: use the existing `parseHtmlFragment` rather than adding a parser.
- Evidence: `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:parseHtmlFragment` wraps `parse5.parseFragment` with the same `sourceCodeLocationInfo` options as `parseHtml` and has zero call sites in the skill. Executed probe against that live module: `parseHtml` turns `<svg xmlns viewBox class>…</svg>` into `<html><head></head><body><svg …></svg></body></html>`; `parseHtmlFragment` returns it SVG-rooted. The fragment path preserved `viewBox`, `preserveAspectRatio`, `clipPathUnits`, `linearGradient`, `xlink:href`, `xmlns:xlink`, `foreignObject` with its XHTML-namespaced child, and `&amp;`/`&lt;` entities, and a second round-trip was byte-identical.
- Smallest safe change: `parseHtml` → `parseHtmlFragment` at the two C1 sites.
- Verify: those probe assertions become the regression fixture in C6; `bun test .claude/skills/dev-anonymize-dom/test/idempotency.test.ts` and `output-determinism.test.ts` stay green.

### C3 — The classification predicate already exists; do not add a second one

- Recommendation: drop the `dom-utils.ts` classification-helper deliverable from the plan.
- Evidence: both passes already dispatch on file extension before choosing a rewrite function — `hash-css-classes.ts:hashCssClasses` runs separate `.endsWith(".html")` and `.endsWith(".svg")` write loops, and `re-salt-inner-content-hashes.ts:rewriteTextRefs` is an extension ternary whose final branch is the `.svg` one. A root-element sniff or a `classifyMarkup` export would be a second dispatch layer over a working first one, contradicting the reuse rule the host codebase already satisfies here.
- Smallest safe change: none — the deliverable is removed, not implemented.
- Verify: the diff adds no new export to `dom-utils.ts`; `bun test .claude/skills/dev-anonymize-dom/test/` green.

### C4 — Root preservation belongs at the producing pass, via the existing checked serializer

- Recommendation: extend `serializeHtmlChecked` to accept the parse function it re-parses `source` with, then route both SVG writers through it with `policy: { kind: "tree-identical" }`.
- Evidence: `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:serializeHtmlChecked` is the host's structural-integrity gate — it re-parses `source`, compares canonical trees, compares structural signatures, and halts through `haltStructuralIntegrity` with pass name and page path. The SVG path is the only mutation path that bypasses it by calling plain `serializeHtml`, which is exactly why the promotion ships unhalted. It cannot be reused as-is: it re-parses `source` with `parseHtml` internally, so against a fragment-parsed tree it would report a permanent `html.open 0->1` delta.
- Smallest safe change: one new field on the existing `options` object carrying the parse function; no new module, no parallel serializer.
- Verify: a test that deletes or reparents a node in a fragment-parsed SVG tree halts with `STRUCTURAL_INTEGRITY_VIOLATION` and `failedPass: "hash-css-classes"`.

### C5 — The verifier cannot compare against "the input's root"; make the check absolute

- Recommendation: replace the brief's differential acceptance criterion with an absolute one, and add check key `svg_root_preserved`.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` receives only `distPath` and runs after the dist is already rewritten. No pre-anonymization copy exists at that point, so "a processed markup asset's root element must match its input's root" is unimplementable there as written. What is implementable is absolute: a `.svg` file must serialize with `svg` as its root element and no top-level `html`/`head`/`body`. The file walk already exists — `htmlResiduals` lists and parses every `.svg` under `distPath`.
- Smallest safe change: one boolean in the `checks` object beside `html_structure_intact`, with the offending file path carried in the `contexts` map that `haltPipelineFailed` already consumes.
- Verify: `bun run .claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts <dist>` against a dist containing a wrapper-promoted `icon.svg` halts `PIPELINE_FAILED` naming `svg_root_preserved`.

### C6 — The regression test is a rewrite of a test that currently locks the bug in

- Recommendation: rewrite the existing test in place instead of adding a new file, and correct the index row that documents it.
- Evidence: `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` contains `test("standalone svg keeps the existing unchecked serialization behavior")`, which runs the full `runPipeline` and asserts the corrupt output byte-for-byte, including the literal `<html><head></head><body>` wrapper. `.claude/docs/reference-index.md` describes that file as covering "preserved unchecked SVG behavior". Adding a new passing test beside it leaves the suite asserting both the bug and the fix.
- Smallest safe change: rewrite that one test's fixture and expectation; edit the one index row; add no new test file.
- Verify: `bun test .claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` green, and the index row no longer claims preserved unchecked behavior.

### C7 — Fragment parsing does not deliver byte fidelity; three mutations survive and must be declared

- Recommendation: accept the three residual mutations, fence them in `## Constraints`, and do not introduce an XML serializer.
- Evidence: same executed probe against `dom-utils.ts`. An XML prolog becomes a bogus comment (`<?xml version="1.0" encoding="UTF-8"?>` → `<!--?xml version="1.0" encoding="UTF-8"?-->`) under both parsers. A `<!DOCTYPE svg PUBLIC …>` is dropped entirely by the fragment parser, where the document parser mangled it to `<!DOCTYPE svg>`. `<![CDATA[…]]>` inside `<style>` is unwrapped to bare text. All three fall outside "only the contracted token renames". The first two are inert for browser rendering; the CDATA unwrap only corrupts strict XML parsing when the inlined CSS itself contains `<` or `&`.
- Smallest safe change: no code — a `## Constraints` fence plus a named follow-up. The leaf's acceptance is render correctness, not byte fidelity, and an XML serializer is a new abstraction the host codebase has no precedent for.
- Verify: the C6 fixture includes an SVG with prolog and DOCTYPE, asserts SVG root plus applied renames, and states these three non-assertions in a comment.

# Recommended Direction

Swap the two SVG write sites to the already-exported `parseHtmlFragment`, then close the hole that let the promotion ship: parameterize `serializeHtmlChecked`'s re-parse so the SVG path gets the same tree-identical gate HTML pages get, and add one absolute `svg_root_preserved` verifier check. Drop the classification-helper deliverable; the extension dispatch already in both passes is the classifier.

# Simpler Alternative

Change the two `parseHtml` calls to `parseHtmlFragment` and stop — two lines, and favicons render after the next build. Rejected as the whole change: nothing then prevents a future pass from re-introducing a promoting parse, and the brief's acceptance criteria require the validation stage to fail on a promoted asset, which two lines do not deliver. Taken as the first commit of the sequence, with C4 and C5 following.

# Checklist

- Ground first: `dom-utils.ts` (`parseHtml`, `parseHtmlFragment`, `serializeHtml`, `serializeHtmlChecked`), the two SVG writers, `verify-post-anonymization.ts:verifyPostAnonymization`, `test/structural-integrity.test.ts`.
- Swap `parseHtml` → `parseHtmlFragment` in `rewriteSvgClasses` and `rewriteSvgRefs`. Basis: C1, C2.
- Leave the three read-only `.svg` parses unmodified. Basis: C1.
- Do not add a classification helper or a root-element sniff. Basis: C3.
- Add the parse function to `serializeHtmlChecked`'s options and route both SVG writers through it. Basis: C4.
- Add `svg_root_preserved` to the verifier `checks` object with file-path context. Basis: C5.
- Rewrite `test("standalone svg keeps the existing unchecked serialization behavior")` in place; update the `structural-integrity.test.ts` row in `reference-index.md`. Basis: C6.
- Fence prolog, DOCTYPE, and CDATA fidelity out of scope in `## Constraints`. Basis: C7.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Which `.svg` parse sites change | The two write sites only; the three read-only parses stay | Only a parse whose tree is serialized back can corrupt the file | If the read-only sites are changed too, the diff grows with no behavior delta and `htmlResiduals`/`inlineStyleSources` coverage is re-litigated for nothing | C1 |
| F2 | Which parser the non-document path uses | The already-exported `parseHtmlFragment` | It exists, is unused, and round-trips SVG namespaces, camelCase attributes, and entities idempotently | If a new parser or an XML library is introduced, the skill gains a dependency for behavior `parse5.parseFragment` already provides | C2, C7 |
| F3 | Whether to add a markup classification predicate | No; reuse the extension dispatch both passes already have | A `classifyMarkup` helper would be a second dispatch layer over a working first one | If a root-element sniff is added, `.svg` files get classified twice and the two passes can disagree — the exact failure mode this leaf exists to remove | C3 |
| F4 | Where root preservation is enforced | At the producing pass, by parameterizing `serializeHtmlChecked`'s re-parse | It is the host's existing structural gate with pass attribution and quarantine; the SVG path bypassing it is the root cause | If enforcement is verifier-only, the next promoting pass is caught at the end of the pipeline with no producing-pass attribution | C4 |
| F5 | Shape of the verifier check | Absolute (`.svg` root must be `svg`), not differential against the input | The verifier receives only the finished dist; no input copy exists to diff against | If written differentially as the brief states, the check is unimplementable and lands as either dead code or a new pre-image store the fail-closed defaults decline | C5 |
| F6 | Where the regression test lives | Rewrite the existing structural-integrity test and its index row | That test asserts the corrupt bytes exactly; leaving it makes the suite assert bug and fix at once | If a new test file is added beside it, `bun test` fails on the old assertion and the fix looks like a regression | C6 |
| F7 | Byte-fidelity scope for SVG output | Prolog, DOCTYPE, and CDATA mutations accepted and fenced | Render correctness is the leaf's acceptance; an XML serializer is a new abstraction with no host precedent | If left undeclared, an SVG whose inline CSS contains `<` or `&` is corrupted by the CDATA unwrap with no recorded decision | C7 |

## Outside Frame

Two observations that no row decides. First, the promotion is already idempotent across the current pipeline — the SVG leaves `hash-css-classes` wrapped, and `re-salt` re-parses that wrapper into the same shape rather than nesting a second one, which is why the corruption is stable rather than compounding. That bounds the blast radius but does not change any decision here. Second, the probe cited throughout C1, C2, and C7 was a scratch script executed against the live `dom-utils.ts` module during this pass; it was not committed, and its assertions are reproduced as the C6 fixture rather than kept as a separate artifact.

## Rebuttal Addendum

### Rebuttal Round 1

**b-F1 — contested, one amendment conceded.** `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` imports only `parse5` and `./halt` across its 229 lines and holds no filename or path vocabulary; every export takes a source string or an `HtmlNode`. An extension-to-kind map is filename vocabulary, so seating it there adds a concern to the DOM module rather than reusing one. b-C1's own evidence is the two dispatches that already exist in the script layer, which is where this codebase keeps them. C3 stands.

Conceded, and it is b-C1's real finding: `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:rewriteTextRefs` is a fall-through, not a dispatch — its final ternary branch routes every non-`.css`/`.js`/`.html` text asset to `rewriteSvgRefs`, and it reaches only `.svg` because both callers pre-filter (`textAssetExtensions`, and the `/\.(html|svg|css|js)$/` filter in `reSaltInnerContentHashes`). Amendment to C3: make that branch an explicit `.endsWith(".svg")` test with a terminal throw, inside that file. That buys b-C1's determinism without a shared classifier and without an unsupported-extension error at call sites that already filter.

**b-F3 — contested on mechanism, adopted on shape.**

- Mechanism: `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:HtmlNode` declares six fields and no `sourceCodeLocation`, and every consumer in the skill is typed to it, so b-C3's authored-versus-generated derivation requires widening that shared type across the skill — the same cost b-F1 was rejected for. `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:collectStructuralSignature` already scans raw source for `html`/`head`/`body` open and close counts with comment and raw-text awareness; for a `.svg` file, `open.html === 0 && open.head === 0 && open.body === 0` is the verdict b-C3 wants, off a string, with no parse, no node-type change, and no descriptor helper. C5's absolute shape stands, now resting on that scanner instead of a fresh parse.
- Second cost: b-C3's derivation requires the verifier to keep parsing `.svg` with the promoting `parseHtml` at `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:htmlResiduals` — the only `.svg` walk there — so authored wrappers stay distinguishable. The signature scan leaves that call site untouched.
- Adopted from b-C3: the check stays separate from `html_structure_intact` and carries expected and actual in its failure context. `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` already keys `contexts` per check name, so C5's "one boolean plus the offending path" understated what is free there. Amendment to C5: the context is `{ path, expected_root, actual_root }`.

**b-F4 — adopted; C6's "add no new test file" was over-tight and one half of b-C4 was already mine.**

- `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts:standalone svg executable inline scripts halt with path attribution` halts inside the class-construction scan and never reads the wrapper, so b-C4 is right that it survives unchanged; C6 did not say so.
- The negative verifier case was already C5's own `Verify` clause, so it is not a new demand. Amendment to C6: both cases land in `test/structural-integrity.test.ts` — the promoting test rewritten into the positive full-pipeline contract, plus a negative fixture asserting `PIPELINE_FAILED` names the check. Retained: no new test file, since `test/_fixtures/build-dist-fixture.ts:buildDistFixture` is already imported there and nothing in b-C4 needs a second file.

**A9 (`## Outside Frame`, slot b) — adopt.** Its fences restate the brief's `## Scope Of The Leaf` sibling boundaries and `## Constraints And Exclusions`, and "no content sniffing" is C3's own conclusion reached from the other direction.

## Addendum Log

- 2026-08-23 — Placeholder file created during series materialization (anonymizer-pipeline-integrity).
- 2026-08-23 — Slot A combined position written (`unified.position.a`). Interview scan clean, no question batch fired.
- 2026-08-23 — Slot A unified rebuttal round 1 written (`unified.rebuttal.a`): b-F1 contested with a conceded amendment to C3, b-F3 contested on mechanism and adopted on failure-context shape, b-F4 adopted with an amendment to C6, A9 answered `adopt`. Authored in this pane; no tier spawn API present, so no ledger child row.
