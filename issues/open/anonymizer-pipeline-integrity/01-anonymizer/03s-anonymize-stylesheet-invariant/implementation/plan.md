# Implementation Brief: anonymize-stylesheet-invariant

Series: `issues/open/anonymizer-pipeline-integrity/SERIES.md` — parent intent, series-wide acceptance and constraints, sibling leaves.
Planning brief: `../planning/plan.md` — the shared brief this debate answered.

## Inherited Intent Snapshot

- **Requested change:** Post-anonymization verification hard-requires an external stylesheet link, halting fully CSS-inlined pages; redefine `stylesheets_resolvable` so it fails only when a page carries no CSS at all or when a referenced local stylesheet does not resolve beneath dist.
- **Execution outcome sought:** An inline-only page passes verification, a dangling local stylesheet reference still halts with a detail naming the reference (including beside a resolving link), a genuinely styleless page halts with its own distinct detail, and the check contracts plus supported CSS delivery modes are documented where the skill already routes readers.
- **Why this implementation matters now:** The current existence-shaped check forecloses a framework-supported CSS delivery mode and halts whole network runs on correct deliverables, while simultaneously passing pages that carry a genuinely broken reference.
- **Constraints and exclusions:** No weakening of dangling-reference detection; no change to build-phase inlining or other anonymizer transforms; no change to `run-pipeline.ts`; no coupling to the audit render-transport issue.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger:** Planning had to settle the check's exact invariant, whether a genuinely styleless page halts or is merely noted, and where the check contracts are documented.
- **Execution trigger:** Execution begins once this brief carries the decided predicate, the styleless reporting channel, and the doc placement. Implementation additionally waits for sibling leaf `anonymizer-document-assumption` to merge (serial dependency).

## Scope

`.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` (`localStylesheetPath`, `stylesheetsResolvable`), `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` (one existing assertion block), one new `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts`, `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md`, and one sentence in `.claude/skills/dev-anonymize-dom/SKILL.md`.

## Non-Goals

Parser selection and SVG root preservation (leaf 01), carrier reservation (leaf 02), build-phase inlining behavior, every other post-anonymization check, `run-pipeline.ts` and its `stylesheet-count-baseline` gate, the audit render-transport seam, and `.claude/docs/reference-index.md` coverage.

## Inputs Reviewed

`planning/plan.md`, `planning/a.md` (claims a-C1..a-C8, unified rebuttal), `planning/b.md` (claims b-C1..b-C4, unified rebuttal), `planning/alignment.yaml` (rows A1..A9), the archived seed `issues/open/anonymize-stylesheet-invariant.md`, and the live surfaces named under `## Ground First`.

## Decisions

### D1 — How a local-shaped href resolving outside dist is classified

| Source | Decision | Choice | Why | Risk |
| --- | --- | --- | --- | --- |
| a-F2 | How a local-shaped href resolving outside dist is classified | Failure, via a discriminated `localStylesheetPath` result, not a skip | Remote and escapes-dist are collapsed into one `null` today, and only the existence test makes the traversal case fail | If treated as out of scope, the `../../outside.css` traversal guard silently retires and the leaf ships a regression disguised as a fix |
| b-F2 | Path classification | Distinguish remote, beneath-`dist` local, and outside-`dist` local outcomes | Current `null` conflates skipped remote links with invalid traversal | Helper return-type changes must remain local to its callers |

### D2 — What the `stylesheets_resolvable` predicate asserts

The check fails a page when it carries no CSS source at all, or when any of its stylesheet references is unresolvable — `escapes-dist`, or `local` whose resolved path is not a file. Zero references plus applied inline CSS passes; a resolving reference no longer excuses a dangling sibling. Evidence: a-C1, a-C3, b-C1. Both positions agree on universal resolvability and on the discrimination D1 licenses; the source requirement is the ruling in D3. Losing option: a-C1 as originally tabled, resolvability alone with no source requirement. Ruling on alignment row A1.

### D3 — Whether a genuinely styleless page halts

It halts, through the existing `stylesheets_resolvable` check key with its own distinct detail. No `notes` field is added to `VerificationReport`. Evidence: b-C1, b-C2 against a-C5. Three grounds, in the tiebreak order this synthesis owes. First, the seed's own recommended direction states this exact shape — `issues/open/anonymize-stylesheet-invariant.md:43` says that if the check still asserts a page is not styleless, it gates on the union of resolvable external links OR a non-empty inline `<style>` — and `:52` asks that the styleless case be "still reported", which preserves the current halt channel rather than replacing it. Second, the leaf's grill-locked `decline-new-stores` default (recorded in `planning/plan.md` `## Addendum Log`) refuses a new report field. Third, host-codebase fit: `run-pipeline.ts` discards `verifyPostAnonymization`'s return value entirely and the emitted `verification-report.json` has no reader outside this skill's own tests, so a `notes` entry would be written where nothing reads it — reported into a void, not reported distinctly. Losing option: a-F3's non-halting `notes` channel. Consequence and residual risk: a page that was styleless in its source now halts the run; this is intended and is the price of detecting anonymizer-caused CSS loss (see D9). Ruling on alignment rows A1 and A3.

### D4 — What counts as a CSS source

A `<style>` element anywhere in the document whose text content is non-whitespace, or any `<link rel="stylesheet">` with an `href`. A `style=` attribute does not count, and an empty or whitespace-only `<style>` does not count. The `<style>` scan is document-wide and therefore includes an SVG-nested `<style>`, which applies in the browser exactly as a head-level one does. Evidence: a-C6, b-C1, and b-C1's own risk field ("Empty `<style>` must not count as applied CSS"). Consequence for tests: `_fixtures/build-dist-fixture.ts:buildDistFixture` writes two `<style>` elements into `index.html` — `.inline-only` in head and one inside the inline `<svg>` in body — so a styleless case must strip both, which D6 requires explicitly. Uncontested on definition; the SVG clause is this pass's addition.

### D5 — Failure detail strings

Styleless: `no applied inline style or stylesheet link`. Unresolvable: a detail listing every failing original `href` in document order, original spelling preserved rather than the resolved absolute path. Evidence: b-C2, a-C2. Both slots adopted this in rebuttal; document-order-all supersedes a-C2's "first (or all)". These strings are regression contracts locked by the suite in D6. Ruling on alignment row A3's diagnostic half.

### D6 — Regression coverage

One new `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` holding the ten-case matrix, plus inversion of the existing missing-stylesheet assertion in `post-anonymization-validation.test.ts`. Cases: inline-only pass, sole-resolvable-local pass, remote-only pass, styleless fail, whitespace-only styles fail, SVG-nested style pass, sole-dangling fail, dangling-beside-resolving fail, inline-plus-dangling fail, traversal fail. Every case is produced by mutating the shared fixture after `runPipeline`, never by a new fixture builder. Evidence: b-C3, a-C6, a-C7. The existing block at `post-anonymization-validation.test.ts:33-46` strips only links from a page whose two `<style>` elements survive, so under D2 plus D4 that page is the inline-only pass case; both slots conceded the inversion in rebuttal. Losing option: none � b-F6's matrix is adopted with a-C6's correction that the styleless case must strip both `<style>` elements, not only the links. Ruling on alignment row A5.

### D7 — Remote references

A `//`-prefixed or scheme-carrying href satisfies source presence and is never filesystem-verified. Evidence: b-C1, b-F3; alignment row A6, response `adopt`. Consequence: remote availability stays unchecked, which the documentation in D8 states outright rather than implying a guarantee.

### D8 — Where the check contracts are documented

`.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` `## Checks` becomes the enumerated contract list for all ten keys `verifyPostAnonymization` emits, including the CSS delivery modes and the remote caveat from D7. `.claude/skills/dev-anonymize-dom/SKILL.md` receives one delivery-mode sentence and no check table. Evidence: a-C8, b-C4. `SKILL.md` `## Subroutines` already routes the `validation/post-anonymization` capability to that subroutine file, whose `## Checks` list exists and is four keys short; writing a second list into `SKILL.md` creates two canonical lists that drift at the next check added. b-C4's `auto`/`always`/`never` delivery-mode vocabulary is adopted verbatim into that list. Losing option: b-F7's `SKILL.md`-only placement, which slot B conceded in rebuttal and whose own risk field named the outcome. Ruling on alignment row A4.

### D9 — The upstream `<style>`-loss blind spot

Out of scope here, recorded as a risk. `run-pipeline.ts:stylesheetCounts` counts `<link rel="stylesheet">` elements only, and `:domShapeHash` is computed at line 159 solely to populate `summary.dom_shape_hash` — it is never compared against a pre-image. Anonymizer-caused loss of an inline `<style>` is therefore guarded nowhere. D3's source requirement closes the total-loss case (a page left with neither a link nor inline CSS now halts) but not the partial case (a page that keeps a resolving link and loses its inline CSS). Evidence: a-C4 as amended in slot A's rebuttal, b's rebuttal on a-F3. Consequence: extending the count baseline to `<style>` presence belongs to a future leaf against `run-pipeline.ts`, which `## Non-Goals` fences out of this one.

## Ground First

- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:localStylesheetPath` — the current single-`null` return covering both remote and escapes-dist; the protocol test, the `[?#]` strip, and the dist-containment test D1 keeps.
- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable` — the `walkHtml` href collection, the `.filter(...)` that discards the href-to-path pairing, and the `!(...).some(Boolean)` predicate D2 replaces.
- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` — the `checks` object, the first-false halt, and the `contexts` map. D2 changes none of it.
- [x] `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `walkHtml`, `getAttr`, and how a node's text child is reached, for the `<style>` content test D4 needs.
- [x] `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` — the two `<style>` elements and the one stylesheet link every mutation in D6 starts from. Do not modify it.
- [x] `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts:33-46` (snapshot-relative; live reality wins) — the missing-stylesheet block D6 inverts, and the fixture-mutation idiom the new suite reuses.
- [x] `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` `## Checks` — the six-item list D8 replaces with the ten live keys.

## Execution Packets

### Packet P1 � Redefine the stylesheet invariant and lock it with the ten-case matrix

grade: contract
Basis: D1, D2, D3, D4, D5, D6, D7
acceptance: llm-reviewed

#### Context

`stylesheetsResolvable` negates `.some(Boolean)` over a filtered candidate list, which produces both live defects in one expression: a page with zero local candidates fails (inline-only and remote-only pages halt the network run) and a page with one resolving candidate passes (a dangling href beside it ships undetected). `localStylesheetPath` collapses remote and escapes-dist into one `null`, so the traversal guard survives today only as a side effect of the existence test. This packet replaces the predicate, discriminates the helper so the traversal guard survives the replacement, and lands the suite that locks both directions.

#### Ground first

- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:localStylesheetPath` — the three classification branches folded into one `null`.
- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable` — the href walk, the discarding filter, and the failure context's two fixed detail strings.
- [x] `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts:walkHtml` and `:getAttr` — the traversal helpers and how a node's text child is reached.
- [x] `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` — the head `<style>`, the SVG-nested `<style>`, and the single `/_astro/style.abc123.css` link.
- [x] `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` — the `buildDistFixture` + `runPipeline` + mutate + `verifyPostAnonymization` idiom.

#### Checklist

- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, add a local type above `localStylesheetPath`: `type StylesheetRef = { kind: "remote" } | { kind: "escapes-dist" } | { kind: "local"; resolved: string };`. Export nothing new from this file.
- [x] Change `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:localStylesheetPath` to return `StylesheetRef` instead of `string | null`. Before shape: the protocol/`//` test returns `null`, an empty `cleanHref` returns `null`, and the final containment ternary returns `null` or `resolved`. After shape: the protocol/`//` test and the empty `cleanHref` case return `{ kind: "remote" }`; the containment ternary returns `{ kind: "escapes-dist" }` where it returned `null` and `{ kind: "local", resolved }` where it returned `resolved`. Keep the `[?#]` strip, the leading-`/` branch, and the `path.relative` containment test byte-identical.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable`, extend the existing single `walkHtml` pass to also record inline styling: alongside the `link` branch, set a per-page `hasInlineStyle` flag true when `node.tagName === "style"` and its text child content has non-whitespace characters. Do not add a second walk and do not read `style=` attributes.
- [x] In the same function, replace the candidate derivation. Before shape: `const candidates = hrefs.map((href) => localStylesheetPath(distPath, page, href)).filter((value): value is string => value !== null);` After shape: map each href to `{ href, ref: localStylesheetPath(distPath, page, href) }` with no filter, so document order and the original href survive to the detail.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable`, derive `unresolvable` immediately after `candidates`: preserve each candidate's original `href` and order, treat `escapes-dist` as unresolvable without filesystem I/O, call `isFile` only for `local.resolved`, and treat `remote` as non-failing.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable`, replace the current combined `if` block with the first failure branch for `unresolvable.length > 0`; return `passed: false` with `page: page.pagePath` and a detail naming every retained original `href` in document order.
- [x] In `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable`, add the next failure branch for `!hasInlineStyle && hrefs.length === 0`; return `passed: false` with `page: page.pagePath` and detail exactly `no applied inline style or stylesheet link`, then leave the success path unchanged.
- [x] Change nothing else in `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`: `verifyPostAnonymization`'s `checks` object, its first-false halt, its `contexts` map, `isFile`, and every unrelated check stay byte-identical.
- [x] In `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts`, invert the first block of the test named `standalone validation rejects missing and unresolvable active stylesheets with page context`: the `missing` fixture strips every stylesheet link from a page whose two `<style>` elements survive, so replace the `missingError` capture and its three `expect` assertions with a plain `await verifyPostAnonymization(...)` that must not throw, and rename the test to `standalone validation passes inline-only pages and rejects unresolvable active stylesheets`. Leave the `unresolved` and `traversal` blocks in that test unchanged.
- [x] Create `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` with the verbatim source in `#### Acceptance`.

#### Constraints

- Do not edit `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`. The `<style>`-blind count baseline is D9's recorded risk, not this packet's work.
- Do not modify `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`; every case in the new suite is a post-`runPipeline` mutation of its output.
- Do not add a field to `VerificationReport` (D3), and do not change the `stylesheets_resolvable` key, the `VERIFY_FAILED` code, or the halt flow (D6 locks all three).
- Advisory quality constraint — complexity: `stylesheetsResolvable` stays at or under cyclomatic complexity 10 and function size 50 lines after the change; the new predicate adds branches, so extract the per-page classification into one small helper rather than nesting it if either band is crossed.
- Advisory quality constraint — nesting: maximum block nesting depth 4 in the changed function.
- Advisory quality constraint — dead code: `StylesheetRef` stays file-local with all three variants reachable; no new export.
- Advisory quality constraint — DRY: the two detail strings are written once each; do not re-inline the styleless string in the test file, assert it as a literal there only because it is the regression contract.

#### Acceptance

Authored test path: `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts`

Synthesis probe (already run in this pass against the same bodies at `.temp/stylesheet-probe/`): `bun test ./.temp/stylesheet-probe/stylesheet-invariant.probe.test.ts` — all eight bodies loaded and executed; 1 passed and 7 failed red, reproducing the defect in both directions. Inline-only and remote-only halted `VERIFY_FAILED`; sole-resolvable-local passed; styleless halted with `no active stylesheet link` instead of its own detail; sole-dangling, inline-plus-dangling, and traversal halted with `no active local stylesheet resolves beneath dist`, naming no href; dangling-beside-resolving **passed**, which is the undetected true failure D2 closes. The probe tree is removed; the verbatim source below is what lands.

Gate: `bun test ./.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` passes only when the worktree file is byte-identical to the source below; then `bun test ./.claude/skills/dev-anonymize-dom/test/` is green with no other suite changed.

Reader-judged clause (why this packet is `llm-reviewed`, not `machine-covered`): the tests decide every behavioral clause but cannot decide the `StylesheetRef` discriminated-union shape D1 requires, nor that the `<style>` detection reuses the existing single `walkHtml` pass rather than adding a second traversal. Both are API-shape and structure clauses a reader must judge.

Verbatim source:

```ts
import { expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import { AnonymizerHaltError } from "../libraries/halt";
import { runPipeline } from "../scripts/run-pipeline";
import { verifyPostAnonymization } from "../scripts/verify-post-anonymization";
import { buildDistFixture, type FixturePaths } from "./_fixtures/build-dist-fixture";

const STYLE_ELEMENTS = /<style\b[^>]*>[\s\S]*?<\/style>/g;
const STYLESHEET_LINKS = /<link\b[^>]*rel="stylesheet"[^>]*>/g;
const FIRST_LINK_HREF = /(<link\b[^>]*rel="stylesheet"[^>]*href=")[^"]+/;
const DANGLING_LINK = "<link rel=\"stylesheet\" href=\"/missing.css\">";
const SECOND_DANGLING_LINK = "<link rel=\"stylesheet\" href=\"/missing-second.css\">";

const stripStyles = (html: string): string => html.replace(STYLE_ELEMENTS, "");
const stripLinks = (html: string): string => html.replace(STYLESHEET_LINKS, "");
const addDanglingLink = (html: string): string => html.replace("</head>", `${DANGLING_LINK}${SECOND_DANGLING_LINK}</head>`);
const danglingOnly = (html: string): string => stripStyles(stripLinks(html)).replace("</head>", `${DANGLING_LINK}</head>`);
const inlinePlusDangling = (html: string): string => stripLinks(html).replace("</head>", `${DANGLING_LINK}</head>`);
const whitespaceOnly = (html: string): string =>
  stripLinks(html).replace(STYLE_ELEMENTS, (style) => style.replace(/>[\s\S]*<\/style>$/, ">   </style>"));
const svgStyleOnly = (html: string): string =>
  stripLinks(html).replace(/(<head\b[^>]*>[\s\S]*?)<style\b[^>]*>[\s\S]*?<\/style>/, "$1");
const remoteOnly = (html: string): string =>
  stripLinks(html).replace("</head>", "<link rel=\"stylesheet\" href=\"https://cdn.example.com/site.css\"></head>");
const traversal = (html: string): string => html.replace(FIRST_LINK_HREF, "$1../../outside.css");

const prepare = async (name: string, mutate: (html: string) => string): Promise<FixturePaths> => {
  const fixture = await buildDistFixture(name, `seed-${name}`);
  await runPipeline(fixture.handoffPath);
  const indexPath = `${fixture.distPath}/index.html`;
  await writeFile(indexPath, mutate(await readFile(indexPath, "utf8")));
  return fixture;
};

const verify = (fixture: FixturePaths): Promise<unknown> =>
  verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath });

const haltOf = async (fixture: FixturePaths): Promise<AnonymizerHaltError> => {
  const outcome = await verify(fixture).then(() => null, (error: unknown) => error);
  if (outcome instanceof AnonymizerHaltError) return outcome;
  if (outcome === null) throw new Error("expected VERIFY_FAILED halt, verification passed");
  throw outcome;
};

test("inline-only page passes stylesheet verification", async () => {
  const fixture = await prepare("stylesheet-inline-only", stripLinks);
  await verify(fixture);
});

test("sole resolvable local link passes stylesheet verification", async () => {
  const fixture = await prepare("stylesheet-local-only", stripStyles);
  await verify(fixture);
});

test("remote-only page passes stylesheet verification", async () => {
  const fixture = await prepare("stylesheet-remote-only", (html) => remoteOnly(stripStyles(html)));
  await verify(fixture);
});

test("genuinely styleless page fails with the styleless detail", async () => {
  const fixture = await prepare("stylesheet-styleless", (html) => stripLinks(stripStyles(html)));
  const halt = await haltOf(fixture);
  expect(halt.errorCode).toBe("VERIFY_FAILED");
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.page).toBe("index.html");
  expect(halt.errorContext.detail).toBe("no applied inline style or stylesheet link");
});

test("whitespace-only style elements do not count as applied CSS", async () => {
  const fixture = await prepare("stylesheet-whitespace-only", whitespaceOnly);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("no applied inline style or stylesheet link");
});

test("SVG-nested style counts as applied CSS", async () => {
  const fixture = await prepare("stylesheet-svg-style-only", svgStyleOnly);
  await verify(fixture);
});

test("sole dangling local link fails and names the href", async () => {
  const fixture = await prepare("stylesheet-dangling-sole", danglingOnly);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: /missing.css");
});

test("dangling link beside a resolving link still fails", async () => {
  const fixture = await prepare("stylesheet-mixed", addDanglingLink);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: /missing.css, /missing-second.css");
});

test("inline style does not excuse a dangling link", async () => {
  const fixture = await prepare("stylesheet-inline-plus-dangling", inlinePlusDangling);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: /missing.css");
});

test("local href escaping dist stays a failure naming the reference", async () => {
  const fixture = await prepare("stylesheet-traversal", traversal);
  await writeFile(`${fixture.root}/outside.css`, "body{display:block}");
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: ../../outside.css");
});
```

#### Done

`bun test ./.claude/skills/dev-anonymize-dom/test/` is green, the eight new cases all pass, and the inverted block in `post-anonymization-validation.test.ts` passes without throwing.

### Packet P2 — Document the ten check contracts and the supported CSS delivery modes

grade: contract
Basis: D3, D4, D5, D7, D8

#### Context

`SKILL.md` `## Subroutines` routes the `validation/post-anonymization` capability to a subroutine file whose `## Checks` list carries six prose items while `verifyPostAnonymization` emits ten check keys, naming neither `stylesheets_resolvable` nor `html_structure_intact`. A consumer therefore cannot learn from any document which CSS delivery modes verification supports; the constraint lives only in code. This packet makes the routed file the enumerated contract and leaves `SKILL.md` a pointer sentence, so exactly one canonical list exists.

#### Ground first

- [x] `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` `## Checks` — the six existing items and the file's frontmatter and heading conventions.
- [x] `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` — the ten keys in the `checks` object, which are the list this packet must match exactly.
- [x] `.claude/skills/dev-anonymize-dom/SKILL.md` `## Subroutines` — the routing row that makes the subroutine file canonical.
- [x] `.claude/skills/dev-build-astro/libraries/performance-checklist.md` lines 553-626 — the `auto` / `always` / `never` delivery-mode definitions this packet's vocabulary must match.

#### Checklist

- [x] In `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md`, replace `## Checks` with one row per emitted key, in the order `verifyPostAnonymization` declares them: `generator_fingerprints_absent`, `astro_references_absent`, `primitive_classes_absent`, `html_structure_intact`, `stylesheets_resolvable`, `svg_root_preserved`, `summary_schema_valid`, `report_schema_valid`, `failure_schema_valid_when_present`, `ledger_path_configured`. Each row names the key and states in one line what makes it fail.
- [x] In `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md`, state the `stylesheets_resolvable` contract in full under that list: every local `<link rel="stylesheet">` href must resolve to a file beneath dist; an href resolving outside dist fails; remote and protocol-relative hrefs satisfy source presence and are never filesystem-verified; a page with no non-whitespace `<style>` and no stylesheet link fails as styleless. Quote both detail strings from D5 verbatim.
- [x] In `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md`, add a CSS delivery-mode statement naming `build.inlineStylesheets` `always` (inline-only, supported), `never` (external local links, supported), and `auto` (mixed, supported), and stating that remote availability is not checked.
- [x] In `.claude/skills/dev-anonymize-dom/SKILL.md`, add one sentence — and only one — stating that post-anonymization verification supports inline-only, local-link, and mixed CSS delivery and pointing at `subroutines/validation/post-anonymization.md` for the per-check contracts. Add no check table and no second list.

#### Constraints

- Exactly one canonical check list. Do not enumerate checks in `SKILL.md` (D8).
- Do not restate build guidance or alter any `dev-build-astro` file; the delivery-mode names are cited, not redefined.
- Advisory quality constraint — Agent Markdown: one H1, no skipped heading levels, no bold used as a heading; the subroutine file stays under 200 lines; preserve its frontmatter byte-for-byte.
- Advisory quality constraint — DRY: the detail strings and the delivery-mode names appear in this file once each; the `SKILL.md` sentence points rather than repeats.

#### Acceptance

Synthesis probe: `bun run hooks:typecheck` � the repository's non-interactive gate, run in this pass. It exits clean, no output. That clean, no-output result is the baseline this documentation-only packet must preserve; do not add unrelated fixes here.

Gate: every key in `verifyPostAnonymization`'s `checks` object appears verbatim in `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` `## Checks`, verified with `grep -c 'stylesheets_resolvable\|html_structure_intact\|svg_root_preserved\|ledger_path_configured' .claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` returning at least 4, and `.claude/skills/dev-anonymize-dom/SKILL.md` contains no check-key enumeration.

Reader-judged clause (why this packet carries no `acceptance:` line and is therefore `llm-reviewed`): its whole output is contract prose whose correctness — that each stated failure condition matches the implemented predicate, and that `SKILL.md` points rather than duplicates — only a reader can judge.

#### Done

The subroutine file lists all ten keys with their failure conditions, the `stylesheets_resolvable` contract and delivery modes are stated there, and `SKILL.md` carries exactly one new sentence.

## Constraints

- `run-pipeline.ts` is untouched. The `<style>`-blind count baseline (D9) is a recorded risk owned by a future leaf.
- No new export, no new fixture builder, no new field on `VerificationReport`, no new report channel.
- The `stylesheets_resolvable` key, `VERIFY_FAILED`, the page context, and the first-false halt flow are preserved exactly.
- Sibling fences: no parser-selection or SVG root work (leaf 01), no carrier-reservation work (leaf 02), no build-phase inlining change, no other post-anonymization check touched.
- Serial dependency: implementation waits for sibling leaf `anonymizer-document-assumption` to merge.

## Verification

- Targeted: `bun test ./.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` (P1 gate) and `bun test ./.claude/skills/dev-anonymize-dom/test/` (whole-skill regression, including `structural-integrity.test.ts` and `post-anonymization-validation.test.ts`).
- Diff-scoped mid-cycle: `bun run quality:maintainer:diff`. Full quality gate at first `C-ready` and at merge.
- Typecheck: `bun run hooks:typecheck`. It exits clean, no output.
- Walk-through: build the shared fixture, run `runPipeline`, strip every `<link rel="stylesheet">` from `index.html` leaving both `<style>` elements, and call `verifyPostAnonymization`. Expected observable result: it returns a report with `stylesheets_resolvable: true` and throws nothing, where today it throws `VERIFY_FAILED` with detail `no active stylesheet link`. Then strip both `<style>` elements as well and call it again: expected `VERIFY_FAILED` with detail `no applied inline style or stylesheet link`.

## Acceptance Criteria

- An inline-only page (all CSS in `<style>`, zero stylesheet links) passes post-anonymization verification.
- A page whose only `<link rel="stylesheet">` resolves beneath dist still passes.
- A dangling local stylesheet reference fails with a detail naming the unresolvable href, including when another link on the same page resolves.
- A local-shaped href resolving outside dist still fails, with a detail naming `../../outside.css`.
- A genuinely styleless page fails with detail `no applied inline style or stylesheet link`, distinct from the fully-inlined case.
- The check never emits `no active stylesheet link` for a page carrying applied inline CSS.
- The subroutine doc lists all ten emitted check keys and the supported CSS delivery modes; `SKILL.md` carries one pointer sentence and no second list.
- Every other post-anonymization check and every other suite in `dev-anonymize-dom/test/` is unchanged and green.

## Done Means

`bun test ./.claude/skills/dev-anonymize-dom/test/` is green with the ten new cases passing and the inverted block passing, `bun run hooks:typecheck` is clean, the subroutine doc carries the ten-key contract list, and `SKILL.md` carries exactly one new sentence.

## Risks And Open Questions

- **R1 — Source-styleless pages now halt.** D3 makes a page with neither a link nor inline CSS a hard failure. A legitimately unstyled deliverable — a redirect stub, a JS-only route — would halt the whole network run. This is the accepted cost of D3 and the losing side's stated risk; if such a page is ever produced, the remedy is a scoped exemption decided as a new issue, not a silent weakening of the predicate.
- **R2 — Detail strings become regression contracts.** D5's two strings are asserted verbatim by the suite in D6. Changing either later requires updating the tests and the subroutine doc together.
- **R3 — The upstream `<style>`-loss blind spot (D9).** A page that keeps a resolving link and loses its inline CSS to an anonymizer pass is still caught nowhere. Out of scope; owed a future leaf against `run-pipeline.ts:stylesheetCounts`.
- No open questions. Every alignment row is ruled or adopted.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` - `localStylesheetPath`, `stylesheetsResolvable`, `verifyPostAnonymization` check wiring and halt contexts; the surface P1 edits.
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` - `stylesheetCounts`, `verifyStylesheetCounts`, `domShapeHash`, and the pass ordering that grounds D3 and D9.
- `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` - the `## Checks` list D8 makes canonical.
- `.claude/skills/dev-anonymize-dom/SKILL.md` - `## Subroutines` routing that makes the subroutine file the reader's destination.
- `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` - the block D6 inverts and the mutation idiom the new suite reuses.
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` - `buildDistFixture`'s two `<style>` elements and single link, which ground D4 and D6.
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` - `walkHtml`, `getAttr`, and the `HtmlNode.value` / `.data` text-child shape D4's `<style>` content test reads.
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` - `build.inlineStylesheets: 'auto'`, the delivery-mode vocabulary D8 cites.
- `.claude/skills/dev-build-astro/libraries/performance-checklist.md` - the `auto` / `always` / `never` definitions behind that vocabulary.
- `issues/open/anonymize-stylesheet-invariant.md` - the archived seed whose recommended direction and acceptance criteria ground D3.

## Doc/Code Tensions

- The subroutine doc's `## Checks` is not the check list it appears to be: its six prose items describe verification activities (asset-hash confirmation, ledger collision) that map to no emitted key, while five of the ten keys `verifyPostAnonymization` actually emits appear nowhere. D8 replaces the list rather than extending it.
- `SKILL.md` names the `validation/post-anonymization` capability and states no check contract, so the requirement that an external stylesheet link exist lives only in code and no document reconciles the build layer's supported inlining modes with it. D8 closes this.
- `run-pipeline.ts:domShapeHash` reads as a preservation guard and is not one: it is computed once after the passes and written into `summary.dom_shape_hash` with no pre-image comparison anywhere in the run. Paired with `stylesheetCounts` counting only `<link>` elements, the pipeline's structural preservation story is narrower than its naming implies. Recorded as D9; out of scope here.

### Quality Self-Check

Assessed files are `.claude/docs/reference-index.md`, `.claude/skills/dev-anonymize-dom/SKILL.md`, `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`, `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md`, `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts`, and `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts`. The affected maintainer quality gate passed with no gate-relevant changes. The focused stylesheet matrix passed all 10 tests, the anonymizer suite passed all 56 tests, the hook typecheck passed, and the ten-key contract grep returned 4.

- AQ-COMPLEXITY-01 — medium — Complexity — `stylesheetsResolvable` is 38 physical lines with cyclomatic complexity 14 by counting the outer and candidate loops, six conditional branches, three `&&` conditions, and one `||` condition against the advisory threshold of 10; extract per-page stylesheet classification if this item is promoted.

`StylesheetRef` is file-local and all three variants are consumed. The changed functions stay below the 50-line and four-level nesting bands, use at most two parameters, and add no exports, dependencies, or new report fields. The accepted source-styleless halt and the partial inline-style-loss blind spot remain the risks recorded in D3 and D9.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-24
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Third check, slot A inspector 1, broad packet (the pass entered at `C-ready`, so no delta shaping applies) over a nil delta — `verification.changedSinceRecorded` is empty and the diff fingerprint equals `recordedFingerprint` (`cd213936`), so no implementation surface moved since round 2. The plan's whole-file hash moved from the recorded `404f1ffb` to `fc6f2fd2`, but the only commit touching it since is `7d3ba959`, my own round-2 addendum write; no decision, packet, acceptance criterion, or scope was amended, so no broad-re-review trigger fired. The three round-2 findings are **not repaired**: `## Grounding Anchors` still carries the deleted-seed row (line 338), P1 `#### Done` still says "eight new cases" (line 246), and `### Quality Self-Check` still says 56 suite tests (line 348). Commit `5fe272ee`, message "close plan consistency findings", touched only `run-status.yaml`, `token-ledger.yaml`, and `state.yaml` — the `C-fix -> C-ready` checkpoint — and edited no plan prose, so the transition claimed a repair that did not happen. All three are documentation-consistency drift in this issue's own plan artifact and none is data loss, breaks-main, or security, so at `reviewRounds` 2 the bounce cap defers rather than bounces them: filed as one portable seed `issues/open/stylesheet-invariant-plan-self-description-drift.md` and checked off. No code, test, or check-contract finding is open; the round-1 fixes stay closed and the behavioral contract holds. Evidence reproduced this pass in the active worktree: R-02 (`bun test ./.claude/skills/dev-anonymize-dom/test/` — 58 pass / 0 fail, behind V-07), R-03 (`grep -c` over the four ten-key names returns 4, behind V-11), `bun run hooks:typecheck` (clean, no output), the reference-index grep (returns 1), and the diff-scoped gate `bun run quality:maintainer:diff` (green, "no gate-relevant changes"). Evidence reused rather than rerun: R-00 (V-12, the full merge gate, `mergeGate.kind: satisfied` against this same fingerprint), R-01 (V-06), R-04 (V-08).

#### Fix Checklist

- [x] P1 `#### Acceptance` carries a superseded verbatim test source and a byte-identity gate the landed file fails. The QA repair recorded in `## Addendum Log` (2026-08-24) added `SECOND_DANGLING_LINK`, rewrote `danglingOnly` to strip `<style>` elements as well as links, added a separate `inlinePlusDangling` mutation, and upgraded five `toContain` assertions to exact `toBe` detail strings. Plan requirement: P1 checklist item "Create `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` with the verbatim source in `#### Acceptance`" plus its gate "passes only when the worktree file is byte-identical to the source below". Remedy: in `implementation/plan.md` P1 `#### Acceptance`, replace the fenced ```ts block with the landed content of `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts`, and add one `## Addendum Log` line naming the QA repair as the reason.
  - [x] Acceptance check: the fenced ```ts block in P1 `#### Acceptance` is byte-identical to `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` in the active worktree.
  - [x] P2 `#### Acceptance` and `## Verification` still declare a two-error `issues/.scripts/quality/gate-memo.ts` typecheck baseline (TS2339 at 183,48 and TS7006 at 184,6). `bun run hooks:typecheck` now exits clean with no output. Remedy: replace both baseline sentences with "clean, no output". Acceptance check: `bun run hooks:typecheck` produces no diagnostics and the plan says so.
- [x] `.claude/docs/reference-index.md` has no row for the added `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts`, while its two sibling suites are indexed at lines 98 (`inline-script-rewrite.test.ts`) and 99 (`structural-integrity.test.ts`). Requirement: `check-issue` `## Anchor Capture Format` — a missing `grounding.index` row for an indexed file the implementation added is a finding that routes the issue to `C-fix`; `## Non-Goals` fencing out index coverage does not exempt the lifecycle grounding contract. Remedy: insert one row after line 99 in the same three-column format, describing the eight-case stylesheet source-and-resolvability matrix and linking `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` and `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`.
  - [x] Acceptance check: `grep -c 'stylesheet-invariant.test.ts' .claude/docs/reference-index.md` returns 1.
- [x] `## Grounding Anchors` omits `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` although both `## Ground First` lists ground it and the landed `hasInlineStyle` expression depends directly on its `HtmlNode.value` / `.data` optional-field shape and on `walkHtml` visiting every node. A later pass told to trust recorded anchors would cite D4 with no anchor behind it. Requirement: `grounding-reference.md` `## Grounding` anchor-trust rule plus `check-issue` `## Anchor Capture Format`. Remedy: add one anchor row — `` `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` - `walkHtml`, `getAttr`, and the `HtmlNode.value` / `.data` text-child shape D4's `<style>` content test reads. ``
  - [x] Acceptance check: `## Grounding Anchors` lists `libraries/dom-utils.ts`.
- [x] D4's two decided clauses are locked by no test. D4 rules that "an empty or whitespace-only `<style>` does not count" — this is carried risk claim A1 `b-F1` — and that "the `<style>` scan is document-wide and therefore includes an SVG-nested `<style>`". The eight-case matrix in `stylesheet-invariant.test.ts` exercises neither in isolation: the styleless case strips both `<style>` elements, and the inline-only case leaves both, so the `.trim()` guard and the SVG clause are verified by inspection only. Requirement: D4, D6, and `## Review Standard` 3. Remedy: add two cases to `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts`, both post-`runPipeline` mutations of the shared fixture per the P1 constraint — (a) replace every `<style>` body with whitespace and strip all links, expecting the halt detail `no applied inline style or stylesheet link`; (b) strip the head `<style>` and all links, leaving only the SVG-nested `<style>`, expecting `verifyPostAnonymization` to resolve without throwing.
  - [x] Acceptance check: `bun test ./.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` reports 10 pass / 0 fail, and `bun test ./.claude/skills/dev-anonymize-dom/test/` stays green.
- [x] Deferred at round 3 under `## Bounce Cap` to seed `issues/open/stylesheet-invariant-plan-self-description-drift.md` — non-blocking documentation drift, no shipped surface affected. Round 2 — `## Grounding Anchors` carries a row for `issues/open/anonymize-stylesheet-invariant.md`, which this diff deletes (commit `9acd5540`, "retire archived seed tombstones") and which the pass packet already reports with `"hash":"absent"`. The row is stale twice over: the path no longer exists, and `grounding-reference.md` `## Grounding` excludes issue seeds from grounding surfaces outright — "issue work product under `issues/open/`, issue seeds, and phase artifacts are artifact context, not grounding". A later pass told to trust recorded anchors would follow it to nothing. Requirement: `check-issue` `## Anchor Capture Format`, stale `## Grounding Anchors` entry. Remedy: in `implementation/plan.md`, delete the `## Grounding Anchors` line reading `` - `issues/open/anonymize-stylesheet-invariant.md` - the archived seed whose recommended direction and acceptance criteria ground D3. `` (currently line 338). D3's own text already cites the seed's line numbers inline, so no grounding is lost.
  - [x] Deferred to the seed; acceptance check moves with it: `grep -c 'issues/open/anonymize-stylesheet-invariant.md' implementation/plan.md` counts only the two `## Addendum Log` / D3 prose references and no `## Grounding Anchors` row.
- [x] Deferred at round 3 under `## Bounce Cap` to seed `issues/open/stylesheet-invariant-plan-self-description-drift.md` — non-blocking documentation drift, no shipped surface affected. Round 2 — P1 `#### Done` states "`bun test ./.claude/skills/dev-anonymize-dom/test/` is green, the eight new cases all pass" while `## Done Means` in the same document states "the ten new cases passing", and the landed `stylesheet-invariant.test.ts` holds ten. The round-1 repair updated the verbatim source and `## Done Means` but not P1's own completion criterion, so the packet's exit condition now contradicts itself. Plan requirement: D6 ("the ten-case matrix") and P1 `#### Done`. Remedy: at `implementation/plan.md` line 246, change `the eight new cases all pass` to `the ten new cases all pass`.
  - [x] Deferred to the seed; acceptance check moves with it: `grep -c 'eight new cases' implementation/plan.md` returns 0.
- [x] Deferred at round 3 under `## Bounce Cap` to seed `issues/open/stylesheet-invariant-plan-self-description-drift.md` — non-blocking documentation drift, no shipped surface affected. Round 2 — `### Quality Self-Check` states "the anonymizer suite passed all 56 tests" in the same sentence as "The focused stylesheet matrix passed all 10 tests". Those two cannot both hold: the matrix grew from eight to ten in the round-1 repair, and `bun test ./.claude/skills/dev-anonymize-dom/test/` reproduces 58 pass / 0 fail this pass. The 56 is a pre-repair measurement left in a report that claims to describe the landed revision. Plan requirement: `## Done Means` and the quality self-check's contract to measure this diff revision. Remedy: at `implementation/plan.md` line 348, change `the anonymizer suite passed all 56 tests` to `the anonymizer suite passed all 58 tests`.
  - [x] Deferred to the seed; the measurement half is reproduced this pass — `bun test ./.claude/skills/dev-anonymize-dom/test/` reports 58 pass / 0 fail — and only the plan's stated 56 moves with the seed.

#### Risk Claim Dispositions

Every row of `planning/alignment.yaml` `## Risk Claims` is answered.

- A1 `a-F1` (dangling href beside a resolving one ships undetected) — **verified and closed**. `stylesheetsResolvable` now collects every candidate with no filter and fails on any unresolvable member; `dangling link beside a resolving link still fails` asserts the exact two-href document-order detail.
- A1 `b-F1` (empty `<style>` must not count) — **verified and closed this round**. Round 1 left it unlocked by test; `whitespace-only style elements do not count as applied CSS` now blanks both `<style>` bodies to `>   </style>` and strips every link, and asserts the styleless detail, so the `.trim()` guard is exercised in isolation.
- A2 `a-F2` (traversal guard silently retires) — **verified and closed**. `escapes-dist` fails without filesystem I/O; `local href escaping dist stays a failure naming the reference` asserts `unresolvable stylesheet hrefs: ../../outside.css`.
- A2 `b-F2` (helper return-type change must stay local to its callers) — **verified**. `localStylesheetPath` has exactly one caller and `StylesheetRef` is file-local with no export; repo-wide grep finds no other reference.
- A3 `a-F3` (a legitimately unstyled page halts the whole run) — **unresolved by design**. D3 accepted this cost and R1 records it. The condition is real and unguarded; it is residual risk, not a defect of this diff.
- A3 `b-F4` (exact strings become regression contracts) — **realized and widened**. Both strings are now asserted in `stylesheet-invariant.test.ts` and quoted in `subroutines/validation/post-anonymization.md`, so the code, the suite, and the doc must move together. R2 covers it.
- A4 `a-F4` (two canonical check lists drift) — **verified and closed**. `SKILL.md` gained one pointer sentence and no list; the subroutine file's `## Checks` table matches all ten keys in `verifyPostAnonymization`'s declaration order.
- A4 `b-F7` (the linked subroutine keeps omitting this check) — **verified and closed** by the same table.
- A5 `a-F5` (the suite asserts both directions and cannot go green) — **verified and closed**. The `post-anonymization-validation.test.ts` block was inverted to a non-throwing call and renamed; 58 tests pass.
- A5 `b-F6` (fixture mutation order leaks between tests) — **verified**. Every case builds its own fixture through `prepare` with a unique name and seed; no shared mutable state.
- A6 `b-F3` (remote availability unchecked) — **verified and documented**. Remote and protocol-relative hrefs satisfy source presence and are never filesystem-verified; the subroutine doc states it outright.
- A7 `b-F5` (no risk beyond the predicate change) — **verified**, with one narrow exception recorded below.

#### Blocked-Ledger Debt Re-Verification

Two blocks were let through on a house rule and are re-priced here.

- `e88d4c69` (`operator-decision`, sibling serial dependency) — **debt retired, routing justified**. The plan itself states the serial dependency, so `environmental` does not fit (its wall must be repo or host state, not something the plan says), and no automatic route can produce a sibling merge. `9504618b` is an ancestor of both this leaf's HEAD and `main`, and the tenth check key `svg_root_preserved` is present in the reviewed worktree.
- `b0643acb` (`pre-existing-quality-failure`, red full gate) — **debt retired, routing justified**. The evidence showed the failure outside the issue's changed paths. The condition is gone: `bun run quality:maintainer` is green in the active worktree.

#### Residual Risk

- `localStylesheetPath` classifies an empty `cleanHref` as `{ kind: "remote" }`, so a page whose only stylesheet link is fragment- or query-only (`href="#x"`) now satisfies source presence and passes, where the previous predicate halted it. The P1 checklist directed this classification explicitly, so it is not a deviation; the input is not one Astro emits.
- The diff-scoped maintainer gate reports "no gate-relevant changes" for every path in this diff, so its green result proves nothing about the changed surface. The only executed coverage over the change is `bun test ./.claude/skills/dev-anonymize-dom/test/`.
- R1 (source-styleless pages halt) and R3 (upstream inline-`<style>`-loss blind spot, D9) stand as the plan records them.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `stylesheetsResolvable` measured cyclomatic complexity 14 against the advisory threshold of 10, recounted this pass: starting from 1, two `for` loops, five `if` statements, five `&&` conditions, and one `||` condition. (Round 1 recorded the same 14 with an attribution that summed to 13; the breakdown here is the corrected one.) The function is 38 physical lines and peaks at nesting depth 3, both inside band. P1's own advisory constraint made the remedy conditional — "extract the per-page classification into one small helper rather than nesting it if either band is crossed" — and the band was crossed without the extraction. Remedy if promoted: lift the candidate-classification loop into a file-local `unresolvableRefs(candidates)` helper.
- AQ-DRY-01 — low — DRY — the detail prefix `unresolvable stylesheet hrefs: ` is re-inlined in four assertions in `.claude/skills/dev-anonymize-dom/test/stylesheet-invariant.test.ts` (and the styleless string in two more) alongside its single sources in `verify-post-anonymization.ts` and `subroutines/validation/post-anonymization.md`, against P1's constraint that each detail string be written once. Round 1 recorded five; the landed ten-case file has four. Remedy if promoted: hoist one `const UNRESOLVABLE_PREFIX` in the test file and compose the four expectations from it.
- AQ-EFFICIENCY-01 — low — Efficiency — the replacement classification loop awaits `isFile` once per candidate inside a `for...of`, serializing the filesystem stats that the prior `(await Promise.all(candidates.map(isFile)))` issued concurrently. P1 directed the per-candidate `isFile` call but not the sequencing. Real pages carry one to three stylesheet links, so the measured cost is negligible and this is recorded, not promoted. Remedy if promoted: classify with `await Promise.all(candidates.map(async (candidate) => ...))` and filter the resulting array, preserving document order.

The maintainer analyzers (`duplication`, `architecture`, `dead-code`) do not reach `.claude/skills/**`, so DRY, dependency shape, and dead code were hand-swept over the changed surface: no new export, `StylesheetRef` file-local with all three variants consumed, no new dependency, no orphan module.

Round 3 re-affirms all three advisory items and every risk-claim disposition above without re-measuring: the diff fingerprint is unchanged from the revision they were measured against and `verification.changedSinceRecorded` is empty, so no measured surface moved. None is promoted.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-24
- Merge readiness: merge-ready, advanced to D-merge
- Summary: Inspector 2 delta-scoped recheck at `C-ready` over a nil delta. The three slot-A plan-only findings remain correctly checked and deferred under the bounce cap, and no new regression or contract finding was found. Reproduced R-02 with 58 tests passing and R-03 with the plan's four-key acceptance command returning 4; the packet's stale three-key variant returned 3 and was not treated as coverage of the four-key requirement. Reused R-00/V-12, R-01/V-06, and R-04/V-08.

#### Fix Checklist

- No unchecked required fixes. Slot A's three plan-only items remain checked and deferred under `## Bounce Cap`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `stylesheetsResolvable` remains at cyclomatic complexity 14 against the advisory threshold of 10; extract per-page classification if promoted.
- AQ-DRY-01 — low — DRY — stylesheet detail prefixes remain re-inlined in the regression assertions; hoist shared constants if promoted.
- AQ-EFFICIENCY-01 — low — Efficiency — per-candidate filesystem checks remain sequential; classify candidates concurrently if promoted.

## Addendum Log

- 2026-08-23 — Seeded during series materialization (anonymizer-pipeline-integrity).
- 2026-08-23 — Unified synthesis (`unified.synthesize`, slot A). `decisions-merge` rendered D1 from agreed alignment row A2; D2..D9 are this pass's rulings. Fork dispositions: A1/A3 ruled for slot B (styleless halts through the existing check key; slot A's `notes` channel is the losing option, refused on the seed's own recommended direction at `issues/open/anonymize-stylesheet-invariant.md:43`, on the grill-locked `decline-new-stores` default, and on the absence of any reader for the verification report); A4 ruled for slot A with slot B's content adopted (slot B conceded in rebuttal); A5 adopted from slot B with slot A's SVG-`<style>` correction (slot B conceded the inversion in rebuttal); A6, A7, A8, A9 adopted both ways. No `agree` row vetoed. Precedent book absent at `issues/precedents.md`, so the tiebreak applied its fail-closed default and skipped to own judgment after the seed's posture and the grill-locked defaults; no precedent entry written. Judgment authored in-pane: no tier-only `subagent_spawn` API and no `subagent-seat` line on this dispatch, so `lanes/synthesis.md` `## Bounded Judgment Child` rule 5 applies and no ledger row is recorded. Executability check run: P1's eight authored bodies executed at `.temp/stylesheet-probe/` (1 pass, 7 red), P2's probe `bun run hooks:typecheck` executed and reported only the two pre-existing `gate-memo.ts` errors, recorded as the packet's baseline; probe tree removed.
- 2026-08-23 — Slot B block recovery for `implementation.execute`: derived the live `stylesheetsResolvable` inventory before editing the packet, then split P1's combined failure-predicate item into ordered `unresolvable` classification, its failure branch, and the styleless failure branch. No decision, acceptance criterion, or scope changed.
- 2026-08-23 — Slot B block recovery for `implementation.execute`: amended both P2 checklist bullets that used `same file` so each names `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` as its concrete edit path. No decision, acceptance criterion, or scope changed.
- 2026-08-23 — Slot B block recovery for `implementation.synthesize`: reconciled P2 with the live ten-key `verifyPostAnonymization` inventory after the sibling merge. No decision, scope, or behavioral acceptance changed.
- 2026-08-24 — Implementation execution: P1 acceptance passed with the 8-case stylesheet matrix and 56-test anonymizer suite; P2 acceptance passed with clean hook typecheck and a four-match ten-key contract check. The diff-scoped maintainer gate passed with no gate-relevant changes. One medium advisory complexity item remains recorded in `### Quality Self-Check`.
- 2026-08-24 — Implementation resume: QA findings F1 and F2 were repaired in the stylesheet regression matrix, delta re-QA passed with no findings, and the rebased final full quality gate V-12 passed. All implementation checklist items are complete; AQ-COMPLEXITY-01 remains advisory and unpromoted.
- 2026-08-24 — Contract review, slot A, inspector 1, broad first check, in-pane (no tier-only spawn API, so no bounded-judgment children and no ledger row). Not yet merge-ready: four required fixes, none behavioral — stale P1 verbatim source and typecheck baseline, missing `reference-index.md` row for the added suite, missing `dom-utils.ts` grounding anchor, and no test locking D4's whitespace-only and SVG-nested `<style>` clauses. All twelve risk-claim rows answered; both house-rule debts re-verified and retired with their routing judged necessary. Reproduced R-02, R-03, the diff-scoped gate, `hooks:typecheck`, and the full merge gate; reused R-00/V-12, R-01/V-06, R-04/V-08. Advisory pass: 2 items, highest medium; maintainer analyzers do not reach `.claude/skills/**`, so DRY, dependency shape, and dead code were hand-swept.
- 2026-08-24 � Repair execution: closed Review - A's required fixes from the QA repair. Updated P1's verbatim source and added whitespace-only and SVG-nested coverage (10 tests), corrected the clean typecheck baseline, added the stylesheet-invariant reference-index row, and captured the `dom-utils.ts` grounding anchor.
- 2026-08-24 — Contract review, slot A, inspector 1, round 2, in-pane (no tier-only spawn API, so no bounded-judgment children and no ledger row). Ran broad rather than delta-scoped: the pass entered at `C-ready`, and `recordedPlanHash` `88a64b3e` no longer matches the live plan `c03e4de6`, a plan amendment since the reviewed revision. Not yet merge-ready. All four round-1 fixes verified closed, including byte-identity of P1's fenced block with the landed suite. Three new low findings, all plan-document consistency and none behavioral: a dead `## Grounding Anchors` row for the deleted seed, P1 `#### Done` still saying "eight new cases" against `## Done Means` saying ten, and `### Quality Self-Check` still saying 56 suite tests against a measured 58. Risk claim A1 `b-F1` moved from unlocked to closed. Reproduced R-02 (58 pass / 0 fail), R-03 (grep 4), the reference-index grep, `hooks:typecheck`, and the diff-scoped gate; reused R-00/V-12, R-01/V-06, R-04/V-08. Advisory pass: 3 items, highest medium; two round-1 counts corrected and one efficiency item added; maintainer analyzers still do not reach `.claude/skills/**`, so DRY, dependency shape, and dead code were hand-swept again.
- 2026-08-24 — Contract review, slot A, inspector 1, round 3, in-pane (no tier-only spawn API, so no bounded-judgment children and no ledger row). Merge-ready, awaiting peer verdict. Broad packet over a nil delta: fingerprint `cd213936` equals `recordedFingerprint`, `changedSinceRecorded` empty, and the plan hash moved only through my own round-2 addendum write (`7d3ba959`), so no re-review trigger fired. The three round-2 findings are unrepaired — `5fe272ee` carried the message "close plan consistency findings" but touched only `run-status.yaml`, `token-ledger.yaml`, and `state.yaml`. All three are documentation drift in this plan artifact and none is blocking, so `## Bounce Cap` at `reviewRounds` 2 defers them: filed as one seed `issues/open/stylesheet-invariant-plan-self-description-drift.md` and checked off. No code finding open. Reproduced R-02 (58 pass / 0 fail), R-03 (grep 4), `hooks:typecheck`, the reference-index grep, and the diff-scoped gate; reused R-00/V-12, R-01/V-06, R-04/V-08. Advisory pass: 3 items, highest medium, all re-affirmed unchanged and unpromoted.
- 2026-08-24 — Contract review, slot B, inspector 2, bounded-delta-verifier child, delta-scoped recheck over a nil delta. The three slot-A plan-only findings remain correctly checked and deferred under the bounce cap; no new finding was found. Reproduced R-02 (58 pass / 0 fail) and the plan's four-key R-03 acceptance command (4); the packet's stale three-key variant returned 3 and was not treated as four-key coverage. Reused the recorded full gate and prior affected certificates. Advisory pass: 3 items, highest medium, all re-affirmed and unpromoted.
