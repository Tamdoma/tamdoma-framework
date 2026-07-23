# Position

The approved planning decision is implementable as one bounded rewriter change plus focused regression coverage. Keep production changes in `hash-css-classes.ts`: the file already owns selector parsing, Babel traversal, HTML/SVG routing, source-range replacement dispatch, and the extension-based write loop, so moving any part of this fix into a new module would split an existing single-pass contract without reducing risk. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`

The implementation should preserve the current checked/unchecked boundary: mutate executable inline scripts only in `rewriteHtmlClassesChecked`, and add only a pre-rewrite halt scan to the standalone-SVG path. `serializeHtmlChecked` already ignores text nodes in its canonical element comparison and skips raw `<script>` bodies during structural scanning, while `rewriteSvgClasses` intentionally uses unchecked serialization. `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` (`canonicalElements`, `collectStructuralSignature`, `serializeHtmlChecked`), `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteHtmlClassesChecked`, `rewriteSvgClasses`)

The principal implementation hazard is literal encoding, not selector parsing. The selector parser can safely rewrite class nodes in the cooked selector value, but the replacement must cover the complete Babel `StringLiteral` range and emit a JavaScript string literal safe for both external files and HTML raw-text `<script>` bodies. The existing replacement utility accepts arbitrary source ranges and applies them right-to-left, so it can support this without modification. `.claude/skills/dev-anonymize-dom/libraries/js-source-replace.ts` (`replaceClassLiterals`), `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteJsClasses`)

# Recommended Direction

Implement in this order:

1. **Add narrow local primitives in `hash-css-classes.ts`.**
   - Add a closed `Set<string>` for the approved HTML-spec JavaScript MIME essences and a pure executable-inline-script predicate. Treat `src` by attribute presence, including `src=""`; normalize `type` by trim/lowercase; accept only absent/empty, `module`, or an exact set member. Use the existing `getAttr` helper against parse5-normalized attribute names. `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` (`parseHtml`, `getAttr`), `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`
   - Add `rewriteSelectorClasses`, mirroring `rewriteCssClasses` but operating on one selector string with the already imported `postcss-selector-parser`; rewrite mapped class nodes only. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteCssClasses`)
   - Add a whole-literal encoder. Start from a deterministic quoted representation, then escape `<`, U+2028, and U+2029 so re-encoding a cooked selector cannot introduce a literal `</script>` terminator or raw line-separator hazard into inline script text. Do not reuse the current `start + 1` / `end - 1` inner-literal splice for selector sinks. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteJsClasses`)
   - Add a static member-name extractor that accepts normal identifier properties and computed string-literal properties. Keep it separate from the inherited broad `propertyName` helper so the new supported shapes are explicit.

2. **Extend the shared JS traversal once.**
   - Process both Babel `CallExpression` and `OptionalCallExpression` nodes; optional selector calls are not covered by the current `CallExpression` visitor. Keep one call-processing function so normal, computed-string, and optional forms share identical rules. The current parser is already configured for modern JS/TS/JSX and the visitor currently handles only `CallExpression`. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteJsClasses`), `package.json` (`@babel/parser`, `@babel/traverse`)
   - For statically named `querySelector`/`querySelectorAll`: require the first argument to be a `StringLiteral`, rewrite its cooked value through `rewriteSelectorClasses`, encode it, and replace `[argument.start, argument.end)`. Convert only selector-parser failure at this sink into `haltAmbiguousJS(filePath, literalLocation(argument))`; let Babel source parse errors continue to propagate unchanged.
   - Add `matches`, `closest`, and `getElementsByClassName` to the unsupported class-sink set and apply the same halt rule to normal and optional calls, regardless of argument shape. The existing unsupported-API guard already halts by statically recovered member name rather than receiver identity. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`unknownClassApiNames`, `propertyName`)
   - Leave existing `classList`, `className`, and `setAttribute("class", ...)` replacement behavior untouched; this issue does not require a general literal-rewriter refactor. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`isClassListCall`, `isSetAttributeClassCall`, `AssignmentExpression` visitor)

3. **Route checked HTML inline scripts.**
   - Parse once in `rewriteHtmlClassesChecked`, run the existing document class rewrite, then walk script elements before checked serialization. Count every `<script>` element in document order with a one-based ordinal so attribution remains stable even when JSON-LD or `src` scripts precede the failing script.
   - Skip scripts with any `src` attribute and scripts rejected by the closed type classifier. For each accepted inline script, replace its parse5 text-node value with `rewriteJsClasses(text, mapping, `${pagePath}#inline-script-${ordinal}`)`. Parse5 represents inline raw script content as a text child, and the existing HTML path already mutates text children for inline styles. `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` (`parseHtml`, `walkHtml`, `HtmlNode`), `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteDocumentClasses`, `rewriteHtmlClassesChecked`)
   - Do not add a catch around `rewriteJsClasses`; ambiguity uses the existing structured halt, while syntax errors retain the external-JS behavior. `.claude/skills/dev-anonymize-dom/libraries/halt.ts` (`haltAmbiguousJS`), `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteJsClasses`)

4. **Guard standalone SVG without rewriting it.**
   - Pass the relative SVG path into `rewriteSvgClasses`, scan for non-empty executable inline scripts before document mutation, and call `haltAmbiguousJS` with path plus script ordinal. Script-free SVG continues through the exact existing unchecked serializer. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteSvgClasses`, `hashCssClasses`), `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` (`standalone svg keeps the existing unchecked serialization behavior`)

5. **Place tests by contract rather than building one oversized case.**
   - Extend `js-rewriting-boundary.test.ts` for external `querySelector`/`querySelectorAll`, computed-string and optional forms, dynamic/template arguments, unsupported sinks, selector parse failure, and post-rewrite Babel reparsing. That file already owns safe-versus-ambiguous JS API boundaries. `.claude/skills/dev-anonymize-dom/test/js-rewriting-boundary.test.ts`
   - Add one focused inline-script test file using `buildDistFixture`: production classList+selector regression, stable ordinal attribution, accepted script types, and exact text preservation for JSON-LD/import-map/unknown types and `src`-bearing scripts. The shared fixture already provides mapped CSS/HTML tokens and a JSON-LD script. `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`
   - Extend `structural-integrity.test.ts` with executable SVG-script halt coverage while retaining the current byte-exact script-free SVG assertion. `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`

# Risks

1. **Raw-text terminator injection (high).** Plain `JSON.stringify` preserves a literal `<` and can decode an originally escaped `<\/script>` sequence into `</script>`. A dedicated encoder that escapes `<` is required before putting the replacement back into HTML script text.
2. **Optional calls silently bypassing coverage (high).** A `CallExpression`-only visitor will miss optional-call AST nodes, creating another partial reference graph. The current visitor has no optional-call branch. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteJsClasses`)
3. **Classifier accidentally becoming open-ended (medium).** Substring checks such as `includes("javascript")` would execute unknown data blocks. Use exact normalized membership and prove rejection with content that would halt if parsed.
4. **Misleading halt attribution (medium).** Counting only executable scripts makes ordinals shift when a script type or `src` changes. Count all script elements, then classify.
5. **Over-broad exception conversion (medium).** Catching all traversal or Babel failures and reporting class ambiguity would hide programming and syntax errors. Limit conversion to the selector parser invocation at a recognized sink; the project already distinguishes structured anonymizer halts from programming errors. `.claude/skills/dev-anonymize-dom/libraries/halt.ts`, `.claude/skills/dev-anonymize-dom/test/programming-error-bubbles.test.ts`
6. **Regression-test false confidence (medium).** Merely checking that old class text disappeared does not prove selector semantics survived. Assert the emitted mapped class, preserved non-class selector syntax, valid reparsing, and exact untouched non-JS script text.

# Simpler Alternative

The smallest acceptable alternative is to support only ordinary non-optional member calls and only no-`type`/`module`/`text/javascript` scripts. Reject it: it contradicts the approved closed known-MIME contract and recoverable optional/computed-call decision, and it would leave realistic parser-visible forms silently uncovered. The recommended implementation adds no dependency or public abstraction; its extra helpers are the minimum needed to make the approved behavior explicit and testable.

# Checklist

- [ ] Add exact executable-script MIME set and attribute-presence classifier in `hash-css-classes.ts`.
- [ ] Add selector class rewriter using the existing selector parser.
- [ ] Add HTML-safe whole-JS-literal encoder (`<`, U+2028, U+2029 escaped).
- [ ] Handle normal and optional selector calls with static identifier/computed-string method names.
- [ ] Replace selector arguments over full Babel literal ranges.
- [ ] Halt dynamic/template selector arguments, selector parse failures, and every invocation of the three unsupported sinks.
- [ ] Route accepted HTML inline script text through the shared JS rewriter with all-script one-based ordinal attribution.
- [ ] Preserve JSON-LD, import maps, unknown script types, and every `src`-bearing script without parsing their text.
- [ ] Halt executable standalone-SVG inline scripts without changing script-free SVG serialization.
- [ ] Add focused external-JS, inline-HTML, MIME-boundary, escaping/reparse, halt-attribution, and SVG regression tests.
- [ ] Run `bun test .claude/skills/dev-anonymize-dom/test`.
- [ ] Run `bun run framework:verify` before sign-off.

## Rebuttal Addendum

Claude's execution order, optional-call visitor widening, all-script ordinal, shared classifier, focused test placement, and standalone-SVG path attribution are sound. In particular, registering both `CallExpression` and `OptionalCallExpression` is required because the live visitor currently has only a `CallExpression` key. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`rewriteJsClasses`)

Three corrections are required before synthesis:

1. **`JSON.stringify` alone is not an HTML-safe whole-literal encoder.** Claude argues that hashed tokens cannot form `</script>`, but the rewritten selector includes preserved non-class content from the cooked source value. Re-encoding an originally escaped selector fragment such as `<\/script>` with plain `JSON.stringify` emits a literal `</script>`; it also leaves U+2028/U+2029 raw. In an inline raw-text script, that can terminate the element independently of JavaScript parsing. Keep Claude's full `[arg.start, arg.end)` replacement, but pass the rewritten selector through a dedicated encoder that starts from `JSON.stringify` and escapes `<`, U+2028, and U+2029. The source-range utility already accepts that complete encoded value without modification. `.claude/skills/dev-anonymize-dom/libraries/js-source-replace.ts` (`replaceClassLiterals`), `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` (`rawTextTags`, `serializeHtmlChecked`)
2. **The selector matcher must accept statically recoverable computed names.** Claude's proposed `isSelectorQueryCall` requires a non-computed property and then halts computed access, but the approved planning decision says computed/optional forms rewrite when the static method name and literal are recoverable. `el["querySelector"](".x")` and `el?.["querySelector"]?.(".x")` have statically known string-literal properties and therefore belong on the rewrite path, not the halt path. Add a narrow static-member-name extractor for identifier and computed `StringLiteral` properties, and use it for both normal and optional selector calls. The inherited broad `propertyName` already demonstrates that string-valued properties are available, but the new helper should make the accepted shapes explicit. `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (`propertyName`, `rewriteJsClasses`)
3. **The foreign-content guard is useful, but it does not replace raw-text-safe encoding.** Runtime parsing confirms ordinary and CDATA-wrapped `<svg><script>` bodies become text children, while markup-looking content can become element children. Halt on non-text children as Claude proposes, and add that fixture, but still encode every rewritten text child safely because the checked serializer's structural scan treats every lexical `<script>` as raw text regardless of namespace. `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` (`HtmlNode`, `rawTextTags`, `collectStructuralSignature`)

One test refinement follows from these corrections: the escaped-literal case must include an HTML inline-script selector whose preserved non-class portion contains an escaped `<\/script>`-like sequence, then assert that the serialized HTML retains one script element and the rewritten script reparses. An external-`.js` reparse test alone cannot expose the raw-text termination failure.

With those changes, Claude's WS2 → WS1 → regression sequence is the clearest implementation order: prove the shared selector rewriter first, route checked HTML second, then run focused and full-suite verification.

## Addendum Log

- 2026-07-23: Scaffold created at issue import.
- 2026-07-23: Added Codex's independent implementation position from the approved planning synthesis and live rewriter/test contracts.
- 2026-07-23: Added Codex's implementation rebuttal; accepted Claude's execution shape while requiring HTML-safe literal encoding, recoverable computed selector calls, and a foreign-content/raw-text regression distinction.
