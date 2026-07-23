# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Route inline `<script>` text through the existing JS class rewriter and add `querySelector`/`querySelectorAll` class-selector string coverage, per the approved planning decision.
- Execution outcome sought: Anonymized dists whose inline scripts behave identically to the pre-anonymization build, with unresolvable constructs halting loudly.
- Why this implementation matters now: A production satellite build shipped with invisible content because of this gap.
- Constraints and exclusions: Inherited from `planning/plan.md` — no map-format, hashing-scheme, or emission changes; parser-backed rewrites only; halt-over-guess preserved.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved and implementation synthesis approved (`I-ready`).

## Implementation Scope

All production changes land in `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`; all test changes land under `.claude/skills/dev-anonymize-dom/test/`. No `libraries/` change: `replaceClassLiterals` accepts whole-literal ranges unmodified, the `tree-identical` checked-serialization policy already tolerates script-text mutation, and `haltAmbiguousJS` takes free-form path strings. Both consultants confirmed each of these against the live surfaces independently.

## Non-Goals

Inherited from `planning/plan.md`, unchanged: no map-format/hashing/emission changes; no new file types; no substring fallback; no template-literal rewriting (StringLiteral-or-halt, operator-locked); no `matches`/`closest`/`getElementsByClassName` rewriting (halt, operator-locked); no standalone-SVG script rewriting (halt guard only); no script-only token collection; no `data-astro` remediation. Additionally settled at implementation synthesis: no general literal-rewriter refactor — existing `classList`/`className`/`setAttribute("class", …)` splices stay byte-identical in behavior.

## Deliverables

- Selector-string coverage in `rewriteJsClasses`: `rewriteSelectorClasses` helper, `querySelector`/`querySelectorAll` sink handling with HTML-safe whole-literal re-encoding, widened `CallExpression|OptionalCallExpression` visitor, extended halt set (`matches`, `closest`, `getElementsByClassName`).
- Inline-script routing on the checked HTML path: closed executable-type classifier, all-`<script>` document-order ordinal attribution (`<pagePath>#inline-script-<n>`), non-text-child halt for foreign-content scripts.
- Standalone-SVG executable-inline-script halt guard with path attribution; script-free SVG serialization byte-identical.
- Tests: selector-sink extensions in `js-rewriting-boundary.test.ts`, new `inline-script-rewrite.test.ts`, SVG-halt extension in `structural-integrity.test.ts`, full-suite plus `framework:verify` gates.

## Risks

1. **Raw-text terminator injection (high, mitigated by design).** Whole-literal re-encoding replaces the literal with a re-encoding of its *cooked* value, so a legitimate source selector like `'[data-a="<\/script>"]'` cooks to a string containing `</script>`; plain `JSON.stringify` would re-emit it literally and terminate an inline raw-text `<script>` element early. The encoder therefore post-processes `JSON.stringify` output to escape every `<` as the six-character sequence backslash-u003c (U+2028/U+2029 escaped alongside as harmless hardening). Verified by the escaped-literal fixture asserting no `<` survives in a rewritten literal and the page serializes with exactly one script element.
2. **Optional calls silently bypassing coverage (high, mitigated by design).** The live visitor registers only `CallExpression`; `el?.querySelector(".x")` and `el?.matches(".x")` arrive as `OptionalCallExpression` and would bypass both the rewrite sink and the halt set. Both consultants found this independently. Mitigated by the widened visitor key plus dedicated optional-form fixtures.
3. **Computed-identifier false positive on the rewrite path (settles the extractor fork).** `propertyName` returns `property.name ?? property.value`, so computed access through a *variable* (`el[querySelector](".x")`, where `querySelector` is an identifier) yields the string `"querySelector"` even though the static method name is not actually recoverable. A bare string-type guard on `propertyName` would route that call to the rewrite path — a silent-guess violation. The rewrite path therefore uses an explicit recoverable-name rule keyed on the `computed` flag (see execution step WS2.2); the halt set intentionally keeps the broader `propertyName`, where over-matching only produces a safe loud halt.
4. **Misleading halt ordinals (medium).** Ordinals count every `<script>` element in document order, 1-based, then classify — so attribution never shifts when a `type` or `src` attribute changes, and the operator reading raw page source (where JSON-LD and `src` scripts are visible) lands on the right tag.
5. **Over-broad exception conversion (medium).** Only the selector-parser invocation at a recognized sink converts to `haltAmbiguousJS`; Babel parse failures and programming errors propagate unchanged, preserving the structured-halt-vs-programming-error split the failure-artifact tests lock.
6. **Foreign-content scripts (`<svg><script>` inside an HTML page) (medium).** parse5 parses these under foreign-content rules, so the single-text-child assumption can break; the walker halts on any non-text script child instead of assuming, and the raw-text-safe encoder still applies to every rewritten text child because the checked serializer's structural scan treats every lexical `<script>` as raw text.
7. **Regression false confidence (medium).** Fixtures assert the emitted mapped token, preserved non-class selector syntax, valid re-parse of rewritten output, and byte-exact preservation of non-JS script text — not merely the disappearance of old class names.

## Ordered Execution Structure

Execute WS2 → WS1 → WS3: the selector rewriter is independently verifiable through the existing external-`.js` loop before any HTML routing exists, the inline walker then reuses the already-proven rewriter, and regression runs last over both.

**WS2 — selector coverage in `rewriteJsClasses` (edit `hash-css-classes.ts` only):**

- [x] WS2.1 Add `rewriteSelectorClasses(selector, mapping, context): string` directly below `rewriteCssClasses`: `selectorParser` with `walkClasses` mapping class nodes, `processSync` on the selector string; wrap only the parser invocation so selector-parse failure calls `haltAmbiguousJS(context.filePath, context.location)` (fork 7). `context` uses the typed `JsRewriteContext` required by promoted AQ-SIGNATURE-01. Combinators, attributes, IDs, pseudo-classes, selector lists, and unmapped classes pass through untouched.
- [x] WS2.2 Add a narrow static-call-name rule for the selector sink: name is recoverable only from a non-computed `Identifier` property (`property.name`) or a computed `StringLiteral` property (`property.value`); computed identifier access is not recoverable and falls through (synthesis resolution of the extractor fork — see Risk 3). Implement as one small local helper beside `isClassListCall`; the existing halt-set check keeps using `propertyName` unchanged.
- [x] WS2.3 Sink handling for recoverable `querySelector`/`querySelectorAll` names: `StringLiteral` first argument → `selectorCallReplacement` returns a whole-literal replacement using `encodeInlineSafeLiteral(rewriteSelectorClasses(arg.value, mapping, { filePath, location }))`, where the encoder is `JSON.stringify` post-processed to escape `<` (backslash-u003c) plus U+2028/U+2029 (fork 2 + rebuttal concession and promoted AQ-COMPLEXITY-01). Non-`StringLiteral` argument (template literals included) or missing argument → `haltAmbiguousJS`.
- [x] WS2.4 Add `matches`, `closest`, `getElementsByClassName` to `unknownClassApiNames`; the existing name-only check halts every invocation regardless of argument shape (fork 3).
- [x] WS2.5 Widen the visitor registration from `CallExpression(pathRef)` to `"CallExpression|OptionalCallExpression"(pathRef)` so optional-chained invocations reach the selector sink, the classList/setAttribute handlers' guards, and the halt set. Optional forms rewrite only when static name and string literal are recoverable per WS2.2; anything else halts (fork 4).

**WS1 — inline-script routing (edit `hash-css-classes.ts` only):**

- [x] WS1.1 Add `const javascriptMimeEssences = new Set([...])` (HTML-spec JavaScript MIME essence list) and `isExecutableInlineScript(node)`: `src` attribute present (including `src=""`) → false; normalized `type` (trim, lowercase) absent/empty, `"module"`, or an exact set member → true; anything else → false. Local constants, no export (fork 5).
- [x] WS1.2 Add `rewriteInlineScripts(document, mapping, pagePath): void`, called from `rewriteHtmlClassesChecked` between `rewriteDocumentClasses` and `serializeHtmlChecked`. Walk with `walkHtml`; for each `tagName === "script"`, increment a document-order ordinal `n` counting every `<script>` element (1-based); skip non-executable per classifier; halt via `haltAmbiguousJS` if any child is a non-text node (foreign-content guard); otherwise rewrite each text child with `rewriteJsClasses(child.value ?? child.data ?? "", mapping, `${pagePath}#inline-script-${n}`)` — the same read/write shape the `<style>` branch uses. `rewriteDocumentClasses` and `libraries/dom-utils.ts` stay untouched (forks 1, 6).
- [x] WS1.3 No catch around `rewriteJsClasses`: Babel parse failure on inline text propagates as-is, matching the external-`.js` contract (fork 7).
- [x] WS1.4 SVG guard: change `rewriteSvgClasses(source, mapping)` to accept `svgPath`, passed from the `.svg` loop via the same `path.relative(distPath, filePath)` derivation the `.html` loop uses. Before serialization, scan for `script` nodes: skip when any of `src`, `href`, or `xlink:href` is present (SVG 2 uses `href`, SVG 1.1 `xlink:href`; `getAttr` reads are name-exact, so all three are checked explicitly — synthesis resolution of the SVG-attribute fork); otherwise, if executable per the shared classifier and carrying non-whitespace text, `haltAmbiguousJS` with `<svgPath>#inline-script-<n>`. Read-only guard; script-free SVGs serialize byte-identically.

**WS3 — tests:**

- [x] WS3.1 `js-rewriting-boundary.test.ts`: external `.js` `querySelector`/`querySelectorAll` rewrite incl. combinator/attribute/pseudo preservation; computed-string form `el["querySelector"](".x")` rewrites; computed-identifier form halts or passes untouched per WS2.2 (never silently rewrites); optional forms `el?.querySelector(".mapped")` rewrites and `el?.matches(".x")` halts; dynamic/template arguments halt; `matches`/`closest`/`getElementsByClassName` halt on any argument shape; selector-parse failure halts with file/location; rewritten output re-parses via `babelParser.parse`.
- [x] WS3.2 New `inline-script-rewrite.test.ts` (`buildDistFixture` + `rejects.toThrow` idiom): production regression — inline script with `querySelectorAll(".bg-red, .card")` + `classList.add("flex")`, both resolving to mapped tokens (fails before, passes after); classifier closedness — JSON-LD byte-for-byte, `importmap` unchanged, unknown `type` unchanged, `src`-bearing skipped; ambiguous inline script halts with `<pagePath>#inline-script-<n>` on a multi-script page (ordinal pinned against all-script counting); escaped-literal case whose preserved non-class portion contains an escaped `<\/script>`-like sequence — serialized HTML retains exactly one script element, no `<` survives in the rewritten literal, and the script re-parses; `<svg><script>` inside an HTML page covered (foreign-content halt).
- [x] WS3.3 `structural-integrity.test.ts`: standalone SVG with executable inline `<script>` halts with path+ordinal attribution; existing script-free byte-exact SVG assertion stays green.
- [x] WS3.4 Gates: `bun test .claude/skills/dev-anonymize-dom/test` fully green, then `bun run framework:verify` before sign-off.

## Review Addendum

Status: Ready for independent review

Authorized scope note: The operator explicitly authorized including the one-line `.claude/workspaces/seo/blueprints/satellite-network.md` contract repair in this issue branch after it unblocked the required repository-wide verification gate.

- [x] Degraded QA pass completed because this environment exposes no reviewer-agent spawn tool.
- [x] Contract compliance checked against WS2, WS1, WS3, the regression checklist, and the preserved non-goals.
- [x] Changed-file scope checked: one production script, three test files, and the required reference-index row; no library, schema, map-format, or emission changes.
- [x] Focused and full `dev-anonymize-dom` suites passed: 45 tests, 154 assertions.
- [x] New index row spot-checked against the live new test file; reference-index drift self-test passed.
- [x] Latest Claude and Codex high/medium review findings verified, including raw-text-safe literals, optional computed calls, closed script classification, all-script ordinals, foreign-content rejection, and computed unsupported sinks.
- [x] Repair promoted AQ-COMPLEXITY-01 by extracting selector-sink replacement from the call visitor and verify the visitor measures at most 10.
- [x] Repair promoted AQ-SIGNATURE-01 by replacing `rewriteSelectorClasses`'s four scalar parameters with a typed context object and verify it declares at most 3 parameters.
- [x] Repository-wide `framework:verify` gate passes.
- [x] Resolve the operator-owned contract repair disposition before issue-branch finalization; operator authorized inclusion in this issue branch.

### Quality Self-Check

Assessed inventory: `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`, `.claude/skills/dev-anonymize-dom/test/js-rewriting-boundary.test.ts`, new `.claude/skills/dev-anonymize-dom/test/inline-script-rewrite.test.ts`, `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`, and the new row in `.claude/docs/reference-index.md`. The TypeScript surfaces use the Tier-1 cross-language band; the index row uses the Agent Markdown band. Inventory came from `git status --short` and `git diff`; function metrics came from a TypeScript-compiler AST walk that counted the sidecar's decision points, physical spans, parameters, and lexical control-flow depth per function while excluding nested function bodies.

- AQ-COMPLEXITY-01 — low — Complexity — after the promoted repair, a TypeScript-compiler AST count measured the modified `CallExpression|OptionalCallExpression` visitor callback at cyclomatic complexity 9 versus the advisory target of 10 (McCabe/NIST): base 1, seven control-flow statements, and one short-circuit condition. The extracted `selectorCallReplacement` helper measured 4, so no complexity remedy remains.
- AQ-SIGNATURE-01 — low — Signature width — after the promoted repair, `rewriteSelectorClasses` declares 3 parameters versus the advisory target of 3 (Clean Code/Sandi Metz guidance), with `filePath` and `location` carried by `JsRewriteContext`; no signature remedy remains.
- AQ-FUNCTION-SIZE-01 — low — Function size — modified `rewriteJsClasses` spans 52 physical lines versus the advisory target of 50; the promoted selector-sink extraction reduced the prior 60-line span, and a broader literal-rewriter refactor remains an explicit non-goal.
- AQ-FUNCTION-SIZE-02 — low — Function size — modified `hashCssClasses` spans 56 physical lines versus the advisory target of 50; this issue adds only SVG path derivation inside that existing function, and the smallest optional remedy is a later pass-loop extraction rather than issue-local churn.
- AQ-NESTING-01 — low — Nesting — all new or modified executable functions measured maximum lexical control-flow depth 3 or less versus the threshold of 4; no remedy indicated.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because the repository does not install a Sonar-compatible cognitive-complexity analyzer and cyclomatic counts are not a substitute; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-DRY-01 — low — DRY — duplicate-line density was not measured because `jscpd` is not installed; manual diff review found no clone family meeting 100 tokens and 10 lines and no re-inlined single-source constant. The smallest optional analyzer is `jscpd`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume was not computed; the smallest optional remedy is a TypeScript Halstead analyzer that reports the formula inputs.
- AQ-DEAD-CODE-01 — low — Dead code — zero new exports, dependencies, schema states, or unreferenced files were introduced; each local helper is referenced and the new indexed test file is executed by the skill suite.
- AQ-CHURN-01 — low — Churn and clones — no copied production block, information-free comment, or redundant parallel abstraction was observed; the single-call helpers isolate plan-required selector parsing, static-name recovery, and literal encoding rules.
- AQ-ELEGANCE-01 — low — Elegance — the diff passes the issue suite, reveals the classifier/routing intent with local names, reuses existing parser and replacement seams, and introduces no library-level abstraction; no Beck/Ousterhout red flag was observed.
- AQ-SPEED-01 — low — Execution speed — the final full 45-test skill suite completed in 4.04 seconds, but no formal timing budget exists; the changed walkers perform one bounded pass over existing AST/DOM nodes and no unbounded nested-loop recomputation was observed.
- AQ-MARKDOWN-01 — low — Agent Markdown — the reference-index edit adds one table row without changing headings, locked identifiers, or lifecycle semantics; broader file length is pre-existing and not applicable to this one-row diff.

## Regression Checklist

- [x] Structural-integrity, determinism, idempotency, drift, and failure-artifact suites all green.
- [x] Deterministic per-site output unchanged for inputs without inline-script class references.
- [x] `ALREADY_ANONYMIZED` idempotency and drift detection unaffected; hashed tokens absent from a fresh mapping pass through unchanged.
- [x] Class-map format and emission unchanged; token-collection surfaces unchanged (inline scripts consume the map, never feed it).
- [x] Existing `classList`/`className`/`setAttribute` splice behavior byte-identical for prior fixtures.
- [x] Script-free standalone SVG serialization byte-identical.
- [x] `programming-error-bubbles` contract intact: only selector-parse failure at a sink converts to a structured halt.

## Rollout Notes

Single-file production change behind the existing pass; no config, schema, or map-format migration. The only user-visible behavior change on previously passing inputs is new loud halts (unsupported sinks, ambiguous inline scripts, executable SVG scripts) — each halt names the page/script it came from, which is the intended contract, not a regression. No cleanup residue.

## Done Means

An anonymized dist with inline behavioral scripts renders and behaves identically to its pre-anonymization build; any script the rewriter cannot safely resolve — including standalone-SVG scripts — halts loudly with page-and-ordinal attribution; the full skill test suite and `framework:verify` pass.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - live rewriter: optional and standard call visitors, selector-sink replacement, checked-HTML inline-script routing, standalone-SVG script rejection, and unsupported class API halts.
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` - `getAttr` (name-exact attribute reads — settles the SVG attribute fork), `canonicalElements`, `collectStructuralSignature`, `rawTextTags`, `serializeHtmlChecked` (raw-text scan that motivates the `<`-escaping encoder).
- `.claude/skills/dev-anonymize-dom/libraries/js-source-replace.ts` - `replaceClassLiterals` arbitrary-range splice (whole-literal replacement needs no library change).
- `.claude/skills/dev-anonymize-dom/libraries/halt.ts` - `haltAmbiguousJS(path, location)` free-form strings (ordinal attribution needs no library change).
- `.claude/skills/dev-anonymize-dom/test/js-rewriting-boundary.test.ts`, `test/structural-integrity.test.ts`, `test/_fixtures/build-dist-fixture.ts` - fixture idioms and the standalone-SVG serialization lock the new tests extend.
- `.claude/docs/reference-index.md` - dev-anonymize-dom rows (pass inventory, artifact contract).

## Doc/Code Tensions

- Resolved: the prior live-code gap where `rewriteJsClasses` registered no optional-call visitor is closed by the combined `CallExpression|OptionalCallExpression` visitor and optional computed-call regression coverage (`hash-css-classes.ts`, `js-rewriting-boundary.test.ts`).
- Confirmed: `propertyName` reads `property.name ?? property.value` without consulting the `computed` flag, so it recovers a variable's *name* for computed identifier access — the evidence that decided the extractor fork toward an explicit recoverability rule on the rewrite path.
- Confirmed: `getAttr` matches attribute names exactly, so the SVG guard must enumerate `src`, `href`, and `xlink:href` explicitly (`dom-utils.ts`).
- Carried from planning: the seed's template-literal claim diverged from live behavior and was resolved to StringLiteral-or-halt (operator-locked); no new tensions found during the implementation grounding passes.

## Addendum Log

- 2026-07-23: Scaffold created at issue import; awaiting planning approval.
- 2026-07-23: Implementation synthesis — merged both positions and rebuttals. Adopted by convergence: single-file change, WS2→WS1→WS3 order, widened optional-call visitor, all-script 1-based ordinals, closed MIME classifier, no-catch parse posture, `buildDistFixture` test idiom. Resolved from rebuttals: HTML-safe `<`-escaping whole-literal encoder (Codex), computed string-property rewrites (Codex), SVG-halt test placement in structural-integrity (Codex), explicit recoverable-name rule on the rewrite path with `propertyName` kept for halts (merged — computed-identifier evidence), SVG external-reference set `src`/`href`/`xlink:href` (Claude), foreign-content non-text-child halt plus raw-text-safe encoding (merged). `framework:verify` retained as the sign-off gate.
- 2026-07-23: Implementation and degraded QA pass completed; all 45 skill tests pass, but sign-off remains blocked by the repository-wide pre-existing `satellite-network.md` unknown-phase contracts finding surfaced by `framework:verify`.
- 2026-07-23: Repaired all promoted high/medium review and quality findings; degraded QA confirmed 45 tests and 154 assertions pass, while the same unrelated repository-wide contracts finding still blocks sign-off.
- 2026-07-23: Retest confirmed contracts verification, 45 skill tests/154 assertions, hook typecheck, reference-index drift audit, and full `framework:verify` all pass; finalization remains paused because the unblocking contract repair is also dirty in the managed issue worktree and is outside this issue's scope.
- 2026-07-23: Operator explicitly authorized including the one-line satellite-network phase-contract repair in this issue branch, clearing the final scope hold.
