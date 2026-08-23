# Combined Plan

Series: `issues/open/anonymizer-pipeline-integrity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-anonymizer`
Issue root: `issues/open/anonymizer-pipeline-integrity/01-anonymizer/01p-anonymizer-document-assumption/`
## Inherited Intent Snapshot

- Requested change: Anonymizer parses standalone SVG assets with a full-document HTML parser, reparenting them under a fabricated html shell.
- Execution outcome sought: A standalone `.svg` asset processed by the anonymizer serializes back out SVG-rooted, carrying only the contracted token renames, so favicons and logos render in browsers after a full build+anonymize run.
- Why this implementation matters now: see `SERIES.md` `## Series Context`.
- Constraints and exclusions: see `## Constraints` below.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Decision trigger: Planning had to settle how markup inputs are classified, which parser each class gets in each pass, and where the root-preservation assertion lives. D2 through D7 settle all three.
- Execution trigger: The two SVG write paths in `dev-anonymize-dom` still call the promoting parser and the unchecked serializer, and no verifier check fails on a promoted root.

## Scope

`dev-anonymize-dom` parse selection, checked-serializer signature migration, producing-pass structural gate, post-anonymization verification, and the regression coverage that currently locks the defect in:

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `serializeHtmlChecked` re-parse parameterization.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — `rewriteSvgClasses` and `rewriteHtmlClassesChecked`.
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` — `rewriteSvgRefs`, `rewriteHtmlRefsChecked`, and the `rewriteTextRefs` dispatch tail.
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts` — the existing checked HTML serializer call only.
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` — the existing checked HTML serializer call only. Its read-only `inlineStyleSources` SVG parse remains excluded.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — the new `svg_root_preserved` check.
- `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` — required-field migration for both direct serializer calls, the rewritten SVG regression, and the verifier negative case.
- `.claude/docs/reference-index.md` — the row describing `structural-integrity.test.ts`.

## Non-Goals

- No change to `contrast-core.ts`, the `stylesheets_resolvable` check (leaf 03), carrier reservation (leaf 02), SVG synthesis, or `brand-identity-wiring`.
- No change to hashing semantics for HTML documents.
- No favicon special-case and no content sniffing: the fix is at parser selection, not at the asset.
- No XML serializer and no new parsing dependency.

## Inputs Reviewed

`planning/plan.md`, `planning/a.md` (claims a-C1 through a-C7 plus its round-1 addendum), `planning/b.md` (claims b-C1 through b-C4 plus its round-1 addendum), `planning/alignment.yaml` (rows A1 through A9, all answered), and the live surfaces named in `## Grounding Anchors`.

## Decisions

### D1 — Which parser the non-document path uses

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F2 | Which parser the non-document path uses | The already-exported `parseHtmlFragment` | It exists, is unused, and round-trips SVG namespaces, camelCase attributes, and entities idempotently | If a new parser or an XML library is introduced, the skill gains a dependency for behavior `parse5.parseFragment` already provides |
| b-F2 | SVG parse model | Shared fragment parser path | It preserves the authored SVG root without changing document HTML behavior. | Missing one SVG call site would leave inconsistent behavior. |

### D2 — No shared markup classifier; the existing extension dispatch stays, with its fall-through made explicit

Ruling on A2 (a-F3 against b-F1). No `classifyMarkup` helper and no markup-kind type enter `libraries/dom-utils.ts`. That module imports only `parse5` and `./halt` and carries no filename or path vocabulary in any of its exports, so an extension-to-kind map seats a new concern there rather than reusing one; both passes already dispatch on extension in the script layer, which is where this codebase keeps that knowledge (a-C3). b-C1's determinism concern is real and is answered at its one live site: `re-salt-inner-content-hashes.ts:rewriteTextRefs` is a fall-through ternary whose final branch sends every non-`.css`/`.js`/`.html` text asset to `rewriteSvgRefs`, reaching only `.svg` because both callers pre-filter. That branch becomes an explicit `.endsWith(".svg")` test with a terminal throw. Losing option: a closed classifier in the shared DOM layer raising on unsupported extensions.

### D3 — Only the two SVG write sites change parser; the three read-only `.svg` parses are untouched

Ruling on A5 (a-F1, contested by b-C2). `hash-css-classes.ts:rewriteSvgClasses` and `re-salt-inner-content-hashes.ts:rewriteSvgRefs` are the only functions whose parsed `.svg` tree is serialized back to disk. The other three parses discard their tree — the class-token counting walk in `hash-css-classes.ts:hashCssClasses`, the residual scan in `verify-post-anonymization.ts:htmlResiduals`, and the inline-style scan in `permute-non-semantic-dom.ts` — and the wrapper nodes parse5 injects carry no attributes, no `class`, and no `style`, so all three return identical results under either parser (a-C1). The grill-locked smallest-safe-change default recorded in `planning/plan.md` `## Addendum Log` is the tiebreak. Losing option: b-C2's routing of every SVG DOM traversal through the fragment parser.

### D4 — Root preservation is enforced at the producing pass, by parameterizing `serializeHtmlChecked`'s re-parse

Ruling on A6 (a-F4, contested by b-C2's "serialize the fragment through `serializeHtml`"). `dom-utils.ts:serializeHtmlChecked` is this codebase's structural-integrity gate: it re-parses `source`, compares canonical trees, compares structural signatures, and halts through `haltStructuralIntegrity` with the producing pass name and the file path. The SVG path is the only mutation path that bypasses it, which is exactly why the promotion shipped unhalted (a-C4). It cannot be reused unchanged, because it re-parses `source` with `parseHtml` internally and would report a permanent `html.open 0->1` delta against a fragment-parsed tree; one new field on the existing `options` object carrying the parse function fixes that without a second serializer. Both SVG writers then route through it with `policy: { kind: "tree-identical" }`, which both satisfy — neither adds nor removes nodes, they rewrite `class` values, `style` text, and reference attributes only. Losing option: leaving the SVG path on plain `serializeHtml` with verifier-only enforcement, which catches a future promoting pass at the end of the pipeline with no producing-pass attribution.

### D5 — The verifier check is absolute, `.svg`-scoped, and named `svg_root_preserved`

Ruling on A3 (a-F5 against b-F3). `verify-post-anonymization.ts:verifyPostAnonymization` receives only `distPath` and runs after the dist is rewritten, so no pre-anonymization image exists to diff against; the check is therefore absolute — a `.svg` file must have `svg` as its root element and no top-level `html`/`head`/`body` (a-C5). b-C3's authored-root descriptor derived from the earliest source-located element is declined on mechanism: `dom-utils.ts:HtmlNode` declares six fields and no `sourceCodeLocation`, so that derivation requires widening the shared node type across the skill — the same cost b-F1 was refused for — and it requires the verifier to keep parsing `.svg` with the promoting parser so authored wrappers stay distinguishable. `dom-utils.ts:collectStructuralSignature` already scans raw source for `html`/`head`/`body` open and close counts with comment and raw-text awareness, which answers the wrapper half off a string with no parse at all. b-C3's shape is adopted in full: the check stays separate from `html_structure_intact` and carries expected and actual in its failure context, which the per-check `contexts` map in `verifyPostAnonymization` already supports. The name stays `svg_root_preserved` because `markup_root_type_preserved` promises the kind map D2 declines. Losing option: `markup_root_type_preserved` with a source-located authored-root descriptor helper.

### D6 — The regression lands by rewriting the existing structural test in place, plus one negative case in the same file

Ruling on A4 (a-F6 against b-F4), merged. `test/structural-integrity.test.ts` currently contains `test("standalone svg keeps the existing unchecked serialization behavior")`, which runs the full pipeline and asserts the corrupt output byte-for-byte including the literal `<html><head></head><body>` wrapper; leaving it makes the suite assert the bug and the fix at once (a-C6). It is rewritten in place into the positive contract. b-C4's two additions are adopted: `test("standalone svg executable inline scripts halt with path attribution")` is preserved unchanged — it halts inside the class-construction scan and never reads the wrapper — and a focused negative verifier case is added, which was already a-C5's own `Verify` clause. Both cases stay in `structural-integrity.test.ts`; no new test file, since `test/_fixtures/build-dist-fixture.ts:buildDistFixture` is already imported there. The `.claude/docs/reference-index.md` row describing that file as covering "preserved unchecked SVG behavior" is corrected in the same change.

### D7 — Prolog, DOCTYPE, and CDATA fidelity are fenced out of scope

Ruling on A7 (a-F7, adopted by slot B). Fragment parsing does not deliver byte fidelity, and three mutations survive it: an XML prolog becomes a bogus comment under both parsers, a `<!DOCTYPE svg PUBLIC …>` is dropped by the fragment parser, and `<![CDATA[…]]>` inside `<style>` is unwrapped to bare text. The first two are inert for browser rendering; the CDATA unwrap corrupts strict XML parsing only when the inlined CSS itself contains `<` or `&` (a-C7). This leaf's acceptance is render correctness, not byte fidelity, and an XML serializer is a new abstraction with no precedent in this skill, so the three are declared rather than fixed.

## Ground First

- [x] `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `parseHtml`, `parseHtmlFragment`, `serializeHtml`, `serializeHtmlChecked`, `collectStructuralSignature`, `HtmlNode`. The `options` object on `serializeHtmlChecked` is the D4 edit point; `collectStructuralSignature` is the D5 mechanism.
- [x] `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — `rewriteSvgClasses` (the D1/D4 edit point) and `hashCssClasses` (the read-only `.svg` walk D3 leaves alone).
- [x] `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` — `rewriteSvgRefs` (the D1/D4 edit point) and `rewriteTextRefs` (the D2 fall-through).
- [x] `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts` — the `serializeHtmlChecked` call in `stripGeneratorFingerprints`; only its options object is part of P1.
- [x] `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` — the `serializeHtmlChecked` call in `permuteNonSemanticDom`; `inlineStyleSources` is the read-only SVG parse D3 leaves unchanged.
- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — `verifyPostAnonymization`'s `checks` object and `contexts` map, `htmlStructureIntact`, `htmlResiduals`. The `checks` insertion order decides which failure `haltPipelineFailed` names.
- [x] `.claude/skills/dev-anonymize-dom/libraries/halt.ts` — `haltPipelineFailed` sets `failedPass: "validation"` and `errorCode: "VERIFY_FAILED"`, and puts the check name in `errorContext.reason`. Assertions must match that, not a `PIPELINE_FAILED` code.
- [x] `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` — both direct checked-serializer calls, the two standalone-SVG tests, and the `buildDistFixture` import already present.

## Execution Packets

### Packet P1 — Fragment-parse both SVG writers and put them behind the checked serializer

grade: contract
Basis: D1, D2, D3, D4, D6

#### Context

Today `rewriteSvgClasses` and `rewriteSvgRefs` parse a standalone `.svg` with `parseHtml` (`parse5.parse`), which promotes the fragment into a full HTML document, and serialize the result with plain `serializeHtml`. The promoted wrapper is written to disk, and browsers refuse to render the file. `serializeHtmlChecked` — the gate that would have caught the reparenting on an HTML page — is never called on this path. This packet swaps the parse, routes both writers through the gate, and rewrites the one test that currently asserts the corrupt bytes.

Making `parseSource` required also changes the compile-time contract for every existing checked-serializer caller. P1 migrates all six existing HTML-document calls to `parseSource: parseHtml`; these additions preserve current behavior and are limited to the required options-object field.

#### Ground first

- [x] `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `serializeHtmlChecked` re-parses `source` with `parseHtml` on its first line (`canonicalElements(parseHtml(source), options.policy, true)`); that call is what must become injectable.
- [x] `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — `rewriteSvgClasses` and, directly below it, `rewriteHtmlClassesChecked`, which is the shape the SVG writer should end up matching.
- [x] `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` — `rewriteSvgRefs`, `rewriteHtmlRefsChecked`, and `rewriteTextRefs`.
- [x] `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts` — the checked serializer in `stripGeneratorFingerprints`.
- [x] `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` — the checked serializer in `permuteNonSemanticDom` and the excluded read-only `inlineStyleSources` SVG parse.
- [x] `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` — the deletion and reparenting serializer calls, the existing `standalone svg keeps the existing unchecked serialization behavior` test body, whose fixture and report-derived class mapping the rewritten test reuses, and the executable-inline-script test.

#### Checklist

- [x] In `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`, add a `parseSource` field to the `options` parameter of `serializeHtmlChecked`, typed `(source: string) => HtmlNode`, and use it in place of the internal `parseHtml(source)` call. Before shape: `options: { passName: string; pagePath: string; policy: HtmlMutationPolicy }` with `canonicalElements(parseHtml(source), ...)`. After shape: `options: { passName: string; pagePath: string; policy: HtmlMutationPolicy; parseSource: (source: string) => HtmlNode }` with `canonicalElements(options.parseSource(source), ...)`.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`, pass `parseSource: parseHtml` in the existing `serializeHtmlChecked` call inside `rewriteHtmlClassesChecked`, so HTML behavior is unchanged.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`, pass `parseSource: parseHtml` in the existing `serializeHtmlChecked` call inside `rewriteHtmlRefsChecked`, so HTML behavior is unchanged.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`, pass `parseSource: parseHtml` in the existing `serializeHtmlChecked` call inside `stripGeneratorFingerprints`. Make no other change in that file.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts`, pass `parseSource: parseHtml` in the existing `serializeHtmlChecked` call inside `permuteNonSemanticDom`. Make no change to `inlineStyleSources`.
- [x] In `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`, pass `parseSource: parseHtml` in the deletion-document `serializeHtmlChecked` call in `test("checked serializer rejects element deletion and reparenting with pass attribution")`.
- [x] In `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`, pass `parseSource: parseHtml` in the reparent-document `serializeHtmlChecked` call in that same test.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`, change `rewriteSvgClasses` to parse with `parseHtmlFragment` and to return `serializeHtmlChecked(source, document, { passName: "hash-css-classes", pagePath: svgPath, policy: { kind: "tree-identical" }, parseSource: parseHtmlFragment })` in place of `serializeHtml(document)`. Add `parseHtmlFragment` to that file's `../libraries/dom-utils` import.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`, change `rewriteSvgRefs` to parse with `parseHtmlFragment` and to return `serializeHtmlChecked(source, document, { passName: "re-salt-inner-content-hashes", pagePath: <dist-relative path>, policy: { kind: "tree-identical" }, parseSource: parseHtmlFragment })`. `rewriteSvgRefs` takes no path today, so give it the same `pagePath` argument `rewriteHtmlRefsChecked` receives and pass it from `rewriteTextRefs`. Add `parseHtmlFragment` to that file's `../libraries/dom-utils` import.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`, replace the final fall-through branch of `rewriteTextRefs` with an explicit `filePath.endsWith(".svg")` test whose else-branch throws naming the unsupported extension. Before shape: `: rewriteSvgRefs(source, mapping)`. After shape: `: filePath.endsWith(".svg") ? rewriteSvgRefs(...) : (() => { throw new Error(\`unsupported text asset extension: ${filePath}\`) })()`, or an equivalent statement form matching the file's style.
- [x] In `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`, replace the body and name of `test("standalone svg keeps the existing unchecked serialization behavior")` with the authored source in `#### Acceptance` below.
- [x] Leave `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` test `standalone svg executable inline scripts halt with path attribution` byte-identical.

#### Constraints

- Do not add a classifier, a markup-kind type, or a root-element sniff to `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` (D2).
- Do not change the three read-only `.svg` parses: the `.svg` branch of `hashCssClasses`, `htmlResiduals`, and `inlineStyleSources` in `permute-non-semantic-dom.ts` (D3).
- Do not add an XML serializer or any new parsing dependency (D1, D7).
- Do not alter HTML document rename, hashing, fingerprint stripping, or permutation behavior; all existing checked HTML callers keep `parseSource: parseHtml`.
- In `strip-generator-fingerprints.ts` and `permute-non-semantic-dom.ts`, the only authorized edit is adding `parseSource: parseHtml` to the existing options object.
- Advisory quality constraint (`advisory-quality-standards.md` Tier 1, Signature width): `serializeHtmlChecked` keeps three declared parameters — the new field goes inside the existing `options` object, not as a fourth parameter.
- Advisory quality constraint (`advisory-quality-standards.md` Tier 1, DRY): the two SVG writers each gain one `serializeHtmlChecked` call; do not extract a shared wrapper for two call sites.
- Do not edit paths outside P1's explicitly named surfaces.

#### Acceptance

Authored test, file `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`, replacing the existing standalone-SVG behavior test verbatim:

```ts
test("standalone svg keeps its authored svg root through the full pipeline", async () => {
  const fixture = await buildDistFixture("standalone-svg-root-preserved", "seed-svg");
  const svgPath = `${fixture.distPath}/icon.svg`;
  await writeFile(svgPath, "<svg class=\"icon\"><style>.icon{display:block}</style></svg>");
  await runPipeline(fixture.handoffPath);
  const report = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8")) as {
    class_hash_prefix: string;
    class_token_snapshot: string[];
  };
  const mappedClass = `_${report.class_hash_prefix}_${report.class_token_snapshot.indexOf("icon").toString(36)}`;
  expect(await readFile(svgPath, "utf8")).toBe(`<svg class="${mappedClass}"><style>.${mappedClass}{display:block}</style></svg>`);
});
```

- Synthesis probe (run during synthesis, body executed, assertion red as expected): `bun test ./.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts -t "standalone svg keeps its authored svg root"`. Observed pre-implementation: received `<html><head></head><body><svg class="_030b762d_0">…</body></html>` against the expected SVG-rooted string.
- Gate: `bun test ./.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` green, with the authored test present under that exact name.
- Gate: `bun test ./.claude/skills/dev-anonymize-dom/test/` green — `css-class-rewrite-correctness.test.ts`, `idempotency.test.ts`, `output-determinism.test.ts`, and `inline-script-rewrite.test.ts` prove HTML semantics and SVG idempotency are unchanged.
- Gate: `bun run hooks:typecheck` clean — this is what proves every `serializeHtmlChecked` call site was updated for the new required field.
- Reader-judged clause (this is why the packet is not `machine-covered`): that the `rewriteTextRefs` throw message and the `pagePath` threading match this file's existing style rather than merely compiling.

#### Done

Both SVG write paths parse with `parseHtmlFragment` and serialize through `serializeHtmlChecked`, all six pre-existing HTML-document calls explicitly retain `parseHtml`, a standalone `.svg` leaves the pipeline SVG-rooted with only its contracted renames, and the test that asserted the wrapper now asserts its absence.

### Packet P2 — Fail post-anonymization verification on a promoted SVG root

grade: contract
Basis: D5, D6
after: P1

#### Context

P1 stops the pipeline from producing a promoted root. This packet makes a promoted root detectable, so a future pass that reintroduces one is caught by the verifier rather than by a browser. `verifyPostAnonymization` already walks every `.svg` under `distPath` and already carries a per-check failure-context map; the check is absolute because the verifier receives only the finished dist and has no pre-anonymization image to diff against.

#### Ground first

- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — the `checks` object in `verifyPostAnonymization`, its `contexts` map, the `CheckResult` type, and `htmlResiduals`'s existing `listFiles(distPath, [])` filter for `.svg`, which is the file walk to reuse.
- [x] `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `collectStructuralSignature` returns `open`/`close` counts for `html`, `head`, and `body` off raw source, and `parseHtmlFragment` yields a node whose first element child is the authored root.
- [x] `.claude/skills/dev-anonymize-dom/libraries/halt.ts` — `haltPipelineFailed(reason, context)` throws `errorCode: "VERIFY_FAILED"` with the check name in `errorContext.reason`.
- [x] `.claude/docs/reference-index.md` line 99 — the `structural-integrity.test.ts` row still claims "preserved unchecked SVG behavior".

#### Checklist

- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, add a `svgRootPreserved` function returning `CheckResult`, reading each `.svg` under `distPath` with the same `listFiles(distPath, []).filter((value) => value.endsWith(".svg"))` walk `htmlResiduals` uses. It fails when `collectStructuralSignature(source)` reports any nonzero `open.html`, `open.head`, or `open.body`, or when the first element child of `parseHtmlFragment(source)` has a `tagName` other than `svg`.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, populate that check's `context` with `{ path: <dist-relative path>, expected_root: "svg", actual_root: <observed root tag or the wrapper tag found> }`.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, add `svg_root_preserved` to the `checks` object immediately after `stylesheets_resolvable`, and add its `CheckResult.context` to the `contexts` map beside `html_structure_intact` and `stylesheets_resolvable`.
- [x] In `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`, add the authored negative test in `#### Acceptance` below, importing `verifyPostAnonymization` from `../scripts/verify-post-anonymization`.
- [x] In `.claude/docs/reference-index.md`, rewrite the `structural-integrity.test.ts` row's description so "preserved unchecked SVG behavior" becomes SVG root preservation and promoted-root verifier rejection, and add `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` to that row's reference column.

#### Constraints

- Do not merge the result into `html_structure_intact`; it stays a separately named check (D5).
- Do not name the check `markup_root_type_preserved` and do not add a markup-kind descriptor or a source-location helper (D2, D5).
- Do not change `htmlResiduals`'s own `parseHtml` call on `.svg` files (D3).
- Do not extend `HtmlNode` in `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` with `sourceCodeLocation` (D5).
- Advisory quality constraint (`advisory-quality-standards.md` Tier 1, Complexity and Function size): `svgRootPreserved` stays at or under cyclomatic complexity 10 and 50 physical lines; the two failure conditions are one predicate each.
- Advisory quality constraint (`advisory-quality-standards.md` Tier 1, Dead code): the new check is referenced from the `checks` object and the `contexts` map in the same change; no new export leaves the module unused.

#### Acceptance

Authored test, appended to `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`:

```ts
test("post-anonymization verification rejects a promoted svg root", async () => {
  const fixture = await buildDistFixture("promoted-svg-root", "seed-svg-promoted");
  await writeFile(`${fixture.distPath}/icon.svg`, "<svg class=\"icon\"></svg>");
  await runPipeline(fixture.handoffPath);
  await writeFile(`${fixture.distPath}/icon.svg`, "<html><head></head><body><svg></svg></body></html>");
  let halt: AnonymizerHaltError | undefined;
  try {
    await verifyPostAnonymization(fixture.distPath, {
      artifactRoot: `${fixture.root}/07-build`,
      ledgerPath: fixture.ledgerPath,
    });
  } catch (error) {
    if (error instanceof AnonymizerHaltError) halt = error;
    else throw error;
  }
  expect(halt?.errorCode).toBe("VERIFY_FAILED");
  expect(halt?.errorContext.reason).toBe("svg_root_preserved");
  expect(halt?.errorContext.path).toBe("icon.svg");
});
```

- Synthesis probe (run during synthesis, body executed, assertion red as expected): `bun test ./.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts -t "post-anonymization verification rejects a promoted svg root"`. Observed pre-implementation: `halt?.errorCode` was `undefined` — the verifier does not currently reject a promoted root at all.
- Gate: `bun test ./.claude/skills/dev-anonymize-dom/test/` green.
- Gate: `bun run hooks:typecheck` clean.
- Reader-judged clause (this is why the packet is not `machine-covered`): that the corrected `.claude/docs/reference-index.md` row describes the test file's new coverage accurately, which no command decides.

#### Done

`verifyPostAnonymization` fails with `svg_root_preserved` and a `{path, expected_root, actual_root}` context when any `.svg` in the dist carries a document wrapper or a non-`svg` root, the negative case is covered end-to-end, and the reference index no longer documents the defect as intended behavior.

## Constraints

- Sibling boundaries (adopted from slot B's `## Outside Frame`, alignment row A9): no change to `contrast-core.ts`, stylesheet resolution, carrier reservation, SVG synthesis, `brand-identity-wiring`, HTML hashing semantics, or network behavior; no favicon-specific handling; no content sniffing.
- Byte fidelity for SVG output is explicitly not claimed (D7). An XML prolog becomes a bogus comment, an SVG DOCTYPE is dropped, and `<![CDATA[…]]>` inside `<style>` is unwrapped. Follow-up, unowned and not part of this leaf: an SVG whose inlined CSS contains `<` or `&` is corrupted by the CDATA unwrap.
- The local in-place network repair already applied to the anonymizer is superseded by this leaf, not built on.
- `advisory-quality-standards.md` precedence: every quality constraint named inside a packet is advisory. It never overrides a packet's acceptance gate, and a measured exceedance becomes a required fix only on explicit operator promotion of its `AQ-` ID.

## Verification

- Mid-cycle, after each packet: `bun run quality:maintainer:diff`.
- P1 boundary: `bun test ./.claude/skills/dev-anonymize-dom/test/` and `bun run hooks:typecheck`.
- P2 boundary: the same two commands, plus `bun run hooks:verify` at first `C-ready`.
- Full quality gate at first `C-ready` and again at merge.
- Walk-through: build a fixture dist containing `icon.svg` with a `class` attribute and an inline `<style>`, run `runPipeline` against its handoff, then open the written `icon.svg`. Expected observable result: the file starts with `<svg` and contains no `<html>`, `<head>`, or `<body>`, and both the attribute and the stylesheet selector carry the same mapped class token from `anonymizer-report.json`. Before this change the same walk-through produced `<html><head></head><body><svg class="_030b762d_0">…</body></html>`, observed during this synthesis.

## Acceptance Criteria

- A standalone `.svg` asset processed by the anonymizer serializes back out SVG-rooted, with no injected `<html>/<head>/<body>` wrapper, carrying only the contracted token renames.
- Both markup-rewriting passes parse a `.svg` identically; neither promotes a non-document input to an HTML document.
- Both SVG write paths halt through `serializeHtmlChecked` with producing-pass attribution when their mutation is not tree-identical.
- The post-anonymization validation stage fails with the named `svg_root_preserved` check, carrying the offending path and both root descriptors, when a processed `.svg` carries a document wrapper or a non-`svg` root.
- `structural-integrity.test.ts` exercises an SVG asset end-to-end for root preservation and covers the verifier's negative case, and no test in the suite asserts the promoted wrapper.
- Existing HTML document rename semantics are unchanged: `css-class-rewrite-correctness.test.ts`, `idempotency.test.ts`, `output-determinism.test.ts`, and `inline-script-rewrite.test.ts` stay green.

## Done Means

Both packets are complete with their gates green, `bun run hooks:typecheck` and `bun run hooks:verify` clean, the reference-index row corrected, and the walk-through above producing SVG-rooted output.

## Risks And Open Questions

- `serializeHtmlChecked`'s new required `parseSource` field is a breaking signature change for every existing call site. `bun run hooks:typecheck` is the mechanism that proves none was missed; that is why it is a gate on P1 rather than a closing formality.
- The six existing HTML-document call sites are now enumerated in P1, so the required signature migration has a closed edit set rather than relying on a live search during execution.
- `rewriteSvgRefs` currently takes no path argument. Threading `pagePath` into it from `rewriteTextRefs` is required for the halt attribution D4 buys, and it is the one signature change in P1 that is not purely local.
- `collectStructuralSignature` is a raw-source scanner, so an `.svg` containing the literal text `<body>` inside a comment or a raw-text element is handled by its existing comment and raw-text awareness — covered by `test("structural scanner ignores tag-like text in comments and raw-text elements")`, which stays green as the guard.
- Open, not blocking: the CDATA unwrap named in D7 has no owning issue. It needs one only if a real site ships SVG with `<` or `&` inside inlined CSS.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` - `parseHtml` is `parse5.parse` (promoting); `parseHtmlFragment` already exported and unused; `serializeHtmlChecked` re-parses `source` internally; `collectStructuralSignature` scans raw source for structural tags; `HtmlNode` declares no `sourceCodeLocation`.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - `rewriteSvgClasses` parses SVG via `parseHtml` and serializes unchecked; `hashCssClasses` also parses `.svg` in the class-token collection walk.
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` - `rewriteSvgRefs` is the second rewrite pass; `rewriteTextRefs` reaches it through a fall-through ternary branch.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` - `htmlResiduals` parses `.svg` with `parseHtml`; `verifyPostAnonymization` has no root-preservation check and carries a per-check `contexts` map.
- `.claude/skills/dev-anonymize-dom/libraries/halt.ts` - `haltPipelineFailed` sets `VERIFY_FAILED` with the check name in `errorContext.reason`, not `PIPELINE_FAILED`.
- `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` - the standalone-SVG behavior test asserts the promoted wrapper byte-for-byte; the inline-script halt test is independent of it.
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` - `buildDistFixture` and `structuralFixtureHtml` are the hermetic fixture conventions both authored tests reuse.
- `.claude/docs/reference-index.md` - line 99 documents `structural-integrity.test.ts` as covering "preserved unchecked SVG behavior".

## Doc/Code Tensions

- The anonymizer is documented as a structure-preserving token-rename transform (reference-index row, skill naming), but both rewrite passes and the verifier's own SVG reads apply a full-document HTML parse that promotes non-document markup — the stated contract is violated for a whole input class. D1 and D4 close it for the rewrite passes; D3 leaves the verifier's own read on the promoting parser deliberately, since its scans are attribute-only.
- `.claude/docs/reference-index.md` line 99 indexes `structural-integrity.test.ts` as covering "preserved unchecked SVG behavior": the suite locks in the promoting SVG path rather than guarding against it. D6 corrects both the test and the row.
- `planning/a.md` a-C5 and a-C6 both state the verifier halt as `PIPELINE_FAILED`. The live `libraries/halt.ts` emits `VERIFY_FAILED` with the check name in `errorContext.reason`. The packets use the live code; the positions' wording is the drift.
- The first execution packet omitted four existing `serializeHtmlChecked` call sites while making `parseSource` required. The block recovery confirmed the live inventory and amended P1's scope, Ground first, Checklist, and constraints without changing D1-D7.
- The pre-implementation grounding anchors for `dom-utils.ts`, `verify-post-anonymization.ts`, and `structural-integrity.test.ts` no longer match live code after P1: `serializeHtmlChecked` now uses `options.parseSource`, `svgRootPreserved` exists, and the standalone SVG test asserts root preservation. This repair re-confirmed those current surfaces before editing.

### Quality Self-Check

Assessed files are `.claude/docs/reference-index.md`, `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`, `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`, `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts`, `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`, `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`, `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, and `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts`. The repair's affected maintainer quality command `cd issues/.scripts && bun run quality:maintainer:diff` passed. The anonymizer test suite, focused F-01 and F-02 tests, `bun run hooks:typecheck`, and `bun run hooks:verify` passed at the repair fingerprint. `serializeHtml` is private and has one internal caller, so AQ-DEADCODE-01 is resolved. `svgRootPreserved` is 19 physical lines with cyclomatic complexity 6, counted as one `for`, one `if`, and three `||` conditions, below the 50-line and 10-decision advisory bands, so AQ-COMPLEXITY-01 is resolved. The prior full quality certificate V-08 is stale after this repair and must be replaced at the final gate. AQ-ELEGANCE-01 remains low-severity advisory because its prescribed branch is unreachable and changing it would exceed the packet contract.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-23
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Recheck (inspector 1). Packet arrived broad-shaped at `C-ready`; judgment was delta-scoped to repair commit `5772ff37`, the only commit touching source since the round-1 revision — the other five changed files are byte-identical to what round 1 reviewed. F-01, F-02, F-03 all verified closed: `svgRootPreserved` now derives `wrapper` from `collectStructuralSignature` alone with the descriptor regex deleted, so the `<svg></svg><html></html>` class reports `actual_root: "html"`; `test("checked fragment serializer rejects element deletion with pass attribution")` covers acceptance criterion 3 on the `parseSource: parseHtmlFragment` path; `## Review Addendum` holds only `### Review - A`. No regression or overreach in the delta — three files, all called for by the findings plus the AQ-DEADCODE-01 remedy. Evidence: R-00 reused and `mergeGate` satisfied by V-08 (full tier, exit 0, recorded at the current fingerprint `ba685372`); R-01 reproduced (`bun test ./.claude/skills/dev-anonymize-dom/test/`, 48 pass, 2.74s) and R-02 reproduced (`bun run hooks:typecheck`, clean), plus `bun run hooks:verify` clean and `cd issues/.scripts && bun run quality:maintainer:diff` green (no gate-relevant paths in this diff).

#### Fix Checklist

- [x] F-01 — `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:178` — the `authoredRoot` regex is the authored-root descriptor D5 ruled out ("declined on mechanism"; P2 `#### Constraints`: "do not add a markup-kind descriptor or a source-location helper"), and it is redundant with `collectStructuralSignature`, which D5 names as the mechanism that "answers the wrapper half off a string with no parse at all". It is also wrong on one input class: for `<svg></svg><html></html>` the regex yields `svg`, so `wrapper` is `undefined` and `root?.tagName` is `"svg"`, and the check fails while reporting `expected_root: "svg", actual_root: "svg"`. Ties to risk rows A2 a-F3 and A3 b-F3.
  - [x] Delete the `authoredRoot` line and derive the wrapper from the signature alone: `const wrapper = (["html", "head", "body"] as const).find((tagName) => signature.open[tagName] !== 0);`
  - [x] Verify `bun test ./.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts -t "post-anonymization verification rejects a promoted svg root"` stays green (the promoted fixture still reports `actual_root: "html"`).
- [x] F-02 — `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts` — `## Acceptance Criteria` item 3 ("Both SVG write paths halt through `serializeHtmlChecked` with producing-pass attribution when their mutation is not tree-identical") has no coverage. The suite proves the halt only for `parseSource: parseHtml`; the fragment-parsed gate path is never exercised against a tree violation, so a regression in `canonicalElements` over a `#document-fragment` root would ship silently.
  - [x] Add a direct case beside `test("checked serializer rejects element deletion and reparenting with pass attribution")`: parse `"<svg><g></g></svg>"` with `parseHtmlFragment`, drop the `g` node with `walkHtml`, then expect `serializeHtmlChecked(source, document, { passName: "hash-css-classes", pagePath: "icon.svg", policy: { kind: "tree-identical" }, parseSource: parseHtmlFragment })` to throw with `errorCode === "STRUCTURAL_INTEGRITY_VIOLATION"`, `failedPass === "hash-css-classes"`, and `errorContext.page === "icon.svg"`.
  - [x] Verify `bun test ./.claude/skills/dev-anonymize-dom/test/` green with the new case present.
- [x] F-03 — `implementation/plan.md:290-295` — `### Review - b` is a reviewer-owned subsection holding implementation-QA prose. `run-status.yaml` records no merge verdict for slot b and no open findings, and the `## Addendum Log` attributes those F-01/F-02/F-03 closures to `implementation.execute` QA. The subsection also carries none of the four template fields (`## Review Standard` step 7) and lowercases its slot letter, so composition reads a present subsection with no verdict and no checklist, and inspector 2 must write its real verdict into an occupied heading.
  - [x] Move those four lines into `## Addendum Log` as one dated implementation-QA entry, or drop them (the 2026-08-23 QA log lines already state the same closures), and leave `### Review - b` absent until slot B records its own verdict.
  - [x] Verify `## Review Addendum` contains only `### Review - A` before inspector 2 runs.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-DEADCODE-01 — resolved at this revision — `serializeHtml` is module-private at `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:22` with one internal caller at `dom-utils.ts:225`; `grep -rn "serializeHtml\b" --include=*.ts` over the worktree returns only those two lines.
- AQ-COMPLEXITY-01 — low — Complexity — `svgRootPreserved` at `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:172` still measures roughly 13 by counted decision points (loop, `filter` callback, two `find` callbacks, `childNodes?.`, three `||` in the failure predicate plus the `if`, `root?.tagName` twice, two `??`) against the advisory threshold of 10 — down from roughly 16 before the repair, since deleting the regex removed three. The `### Quality Self-Check` block's recorded value of 6 still undercounts it: it counts only the `for`, the `if`, and the three `||`, excluding every callback, optional chain, and nullish coalescence. Severity drops to low because the function is 19 physical lines with a single loop body and no nesting beyond it.
- AQ-ELEGANCE-01 — low — Elegance — the `throw new Error(\`unsupported text asset extension: ${filePath}\`)` at `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:99` is off-precedent for this skill: every failure raised from `scripts/` goes through a `halt*` helper in `libraries/halt.ts`, and the only plain `throw new Error` calls live in `libraries/` with bare code constants (`INVALID_HANDOFF`, `INVALID_NETWORK_CONFIG`). A non-`AnonymizerHaltError` escapes `runPipeline`'s catch without emitting `anonymizer-failure.json` or quarantining the dist. This is the P1 reader-judged clause, and it is advisory rather than required because the P1 checklist prescribed this exact text and the branch is unreachable (`textAssetExtensions` is exactly `.css/.html/.js/.svg`, and the second caller filters the same four).

### Review - B

- Checked by slot: B
- Last review date: 2026-08-23
- Merge readiness: merge-ready, advanced to D-merge
- Summary: Inspector 2 first-check in delta-only mode. `changedSinceRecorded` is empty and the fingerprint matches the recorded review, so no repair delta was present. F-01, F-02, and F-03 are verified closed against the live verifier, fragment-parser regression test, and addendum shape; no new finding, regression, overreach, or unresolved adversarial input was found. Evidence: R-00 reused through V-08, R-01 and R-02 reproduced, and the bounded delta verifier returned no findings.

#### Fix Checklist

No required fixes.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No new advisory item was identified in the empty delta.

- AQ-COMPLEXITY-01 — low — Complexity — retained from slot A; `svgRootPreserved` measures roughly 13 counted decision points against the advisory threshold of 10, with no changed surface in this pass and no new complexity item.
- AQ-ELEGANCE-01 — low — Elegance — retained from slot A; the existing plain `throw new Error` at `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts:99` remains an off-precedent, unreachable branch, with no changed surface in this pass and no new elegance item.

## Addendum Log

- 2026-08-23 materialized from series `anonymizer-pipeline-integrity` (batch 1 of the 2026-08-23 consolidation proposal); seed `issues/open/anonymizer-document-assumption.md` is this leaf's mandatory planning input. Zero-question grill: brief resolves scope, triggers, acceptance, non-goals, and risk posture; fail-closed defaults recorded — inspector_2 judge, merge_hold no, smallest-safe-change on, decline-new-stores on, park-on-doubt on.
- 2026-08-23 — Unified synthesis (`unified.synthesize`, slot A). D1 placed verbatim from `decisions-merge` (alignment row A1). Rulings: A2 → D2 slot A with a conceded amendment from b-C1; A5 → D3 slot A on the recorded smallest-safe-change grill default; A6 → D4 slot A; A3 → D5 merged (slot A's absolute shape, slot B's failure-context shape and separation); A4 → D6 merged; A7 → D7 slot A, adopted by slot B. Rows A8 and A9 recorded out-of-scope; A9's scope fences are carried into `## Constraints`. No `agree` row was vetoed and no cross-row interaction required reopening one. Both packets passed `## Executability Check`: each authored test body executed non-interactively in the pre-implementation tree and failed on assertion only. `issues/precedents.md` is absent, so the precedent duty recorded no entry. Judgment performed in this pane — no tier spawn API is installed here — so no ledger child row.
- 2026-08-23 — Block recovery for `67a5f677-264c-4ee3-8efc-21342bcaae1b`: amended P1 to enumerate and authorize `strip-generator-fingerprints.ts`, `permute-non-semantic-dom.ts`, and both direct checked-serializer test calls required by the `parseSource` signature migration. D1-D7 and the authored acceptance bodies remain unchanged; resolution is substantive `implementation-plan-amended`.
- 2026-08-23 — Implementation QA verified the packet checklist and closed F-02 and F-03. F-01 remains an out-of-scope pre-existing typecheck failure in `issues/.scripts/quality/gate-memo.ts:183-184`; the required full gate remains open.
- 2026-08-23 — Implementation resumed after the quality block cleared. `hooks:typecheck`, `hooks:verify`, the affected gates, and the final full quality certificate passed; bounded QA returned no findings.
- 2026-08-23 — Check review, slot A (inspector 1), broad first-check mode. Three required fixes recorded (F-01 verifier authored-root descriptor, F-02 missing SVG halt coverage, F-03 reviewer subsection holding QA prose); verdict not yet merge-ready. All eleven `## Risk Claims` rows answered: A2 a-F3 and A3 b-F3 verified (realized by F-01), A1 b-F2 and A4 b-F4 verified-guarded, A7 a-F7 verified-declared as accepted residual risk, the remaining six refuted; none left unresolved. Reused R-00 and mergeGate certificate V-08; reproduced R-01 (`bun test ./.claude/skills/dev-anonymize-dom/test/`, 47 pass, 2.7s) and R-02 (`bun run hooks:typecheck`, clean), plus `cd issues/.scripts && bun run quality:maintainer:diff` green. Both prior house-rule debts re-verified as discharged: block 384ea47e's `gate-memo.ts` typecheck failure no longer reproduces, and block 3939532e's diff gate now runs from `issues/.scripts`. Judgment performed in this pane — no tier spawn API is installed here — so no ledger child row. Advisory: 3 items, highest severity high (AQ-DEADCODE-01); no measurement gaps.
- 2026-08-23 — C-fix repair closed F-01 by deriving the verifier wrapper from `collectStructuralSignature`, F-02 by adding fragment-parser halt attribution coverage, and F-03 by leaving only `### Review - A` in the active addendum. The standing high and medium AQ items were resolved by making `serializeHtml` private and simplifying `svgRootPreserved`. Focused tests, the anonymizer suite, hooks typecheck, hooks verify, and the affected maintainer diff gate passed; bounded delta verifier returned pass with no findings. The prior full gate is stale at this repair fingerprint and remains to be rerun after final rebase.
- 2026-08-23 — Check review, slot A (inspector 1), recheck. Packet was broad-shaped at `C-ready`; judgment scoped to repair commit `5772ff37`, the only source-touching commit since the round-1 revision. F-01, F-02, F-03 verified closed; no regression or overreach in the delta; verdict merge-ready, awaiting peer verdict. Reused R-00 and full-gate certificate V-08 (exit 0 at the current fingerprint `ba685372`, recorded after the repair); reproduced R-01 (48 pass, 2.74s), R-02 (clean), `bun run hooks:verify` (clean), and `cd issues/.scripts && bun run quality:maintainer:diff` (green, no gate-relevant paths). The 2026-08-23 repair log line calling the full gate stale predates V-08 and no longer holds. Judgment performed in this pane — no tier spawn API is installed here — so no ledger child row. Advisory: 2 open items, highest severity low (AQ-COMPLEXITY-01); AQ-DEADCODE-01 resolved by the repair; no measurement gaps.
- 2026-08-23 - Check review, slot B (inspector 2), first-check delta mode. No changed-since-recorded files; F-01, F-02, and F-03 verified closed with no findings. Reused R-00/V-08 and reproduced R-01/R-02; bounded delta verifier accepted. Verdict merge-ready, advanced to D-merge. Advisory: 2 carried non-blocking items, no measurement gaps.
- 2026-08-24 - merge-issue finalized this leaf as an already-landed merge. The content merge had landed before this pass: `issues/.scripts/classify-merged-issue-roots.ts` returns verdict `merged` with `durable-merge-provenance` and `merge-replay-head:9504618b`, whose replay record names source branch `worktree-anonymizer-document-assumption` at `9504618b` over base `3402a86c`, matching the artifact registry's `terminal_proof.kind: merged-commit`. All eight `implementation-footprint` deliverable paths are present in `HEAD`. `merge_candidate.commit` initially recorded the stale post-merge branch tip `a98b486c` rather than the merged source, so `reconcile-merge` returned `not-contained`; `git diff --name-only HEAD a98b486c` showed that divergence was issue bookkeeping only (both `HANDOFF-*.md` files, this leaf's `plan.md`/`run-status.yaml`/`token-ledger.yaml`, the series `state.yaml`, `issues/token-ledger.yaml`) with no `.claude/` delta. The operator corrected `merge_candidate.commit` to `9504618b`, and `reconcile-merge` now returns `already-recorded` with `merge.landed: detected` in this leaf's `run-status.yaml`. NORMALIZE's worktree gate and the `no-full-entry` merge gate were therefore not merge preconditions here - the managed worktree and branch were already gone and the verification ledger already cleared by the earlier partial cleanup. Under operator authorization for cleanup-only finalization, `merge-finalize.ts series anonymizer-pipeline-integrity anonymizer-document-assumption` returned `finalized`: `worktree-issue-artifacts` absent, `prune-worktree` absent, `token-rollup` done (already folded in `cd146c2c`, no double count - `issues/token-ledger.yaml` unchanged), `task-recovery-clear` absent, `child-registry-clear` absent, `grounding-manifest-clear` absent, `implementation-footprint-clear` done, `verification-ledger-clear` absent, `control-root-cleanup` done (series-leaf reconciliation retains this folder and its `SERIES.md` row until the last leaf), `dependent-preflight` done (`anonymize-contrast-carrier-conflict` and `anonymize-stylesheet-invariant` stay parked), `branch-delete` absent, `retire-artifact` absent. `phase: D-merge` is the terminal series-leaf state per `merge-finalize-stages.ts:cleanSeriesLeaf`. Broadcast was not repeated; the 2026-08-23T21:45:23Z delivery stands.
