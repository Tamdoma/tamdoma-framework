# Intake: render-coverage-truth

## Scope

Chart 2 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #766, #767, #770, #771, #774: the render paragraph coverage check and the render-coverage rewrite of page-map data, the largest inflow of false findings into the website build gate. #770, #771 and #774 carry operator decision sections that count (seed-decision forks in forks/).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#766
- GitHub: Tamdoma/tamdoma-framework#767
- GitHub: Tamdoma/tamdoma-framework#770
- GitHub: Tamdoma/tamdoma-framework#771
- GitHub: Tamdoma/tamdoma-framework#774
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#766

# render-paragraph-coverage reports bound action ids (shopify-cart-add, judgeme-write-review) as missing paragraphs: 600 RENDER_PARAGRAPH_MISSING on 150 product pages for values that render only as attributes

Source: Tamdoma/tamdoma-framework#766
URL: https://github.com/Tamdoma/tamdoma-framework/issues/766

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`render-paragraph-coverage` (test-verify route `render`, step `development-render-verify`) reports 600 `RENDER_PARAGRAPH_MISSING` paragraphs on 150 product pages that are not visitor text. They are the button action identifiers `shopify-cart-add` (300) and `judgeme-write-review` (300). Korvat, 2026-11-20, Linux. In the page data they are `"action": "shopify-cart-add"` (`product-detail`) and `"reviewCtaAction": "judgeme-write-review"` (`product-reviews`). The product composition binds `action` as a literal and lists it under `shown`, and its rationale calls it a form CTA attribute, not copy. The built HTML carries them only as attribute values (`data-action="judgeme-write-review"` on a button whose text is "Napišite prvu recenziju").

## Location

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:168-186` (`classifyLeaf`): `if (entry !== null && entry.bound) return 'copy';`. No exclusion for action or identifier keys or composition literals.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`: the corpus is the page's `structuredText`, which excludes attributes, so these values can never match.
- Consumer evidence: `.spec/workspaces/website/deliverables/design/compositions/korvat/templates/product.json:196,223,225`, and `.spec/workspaces/website/logs/testing/test-verify/2026-11-20-korvat-development-render-verify.md.render-coverage.json`.

## Reproduction

Run the render route on any site whose bound section data carries a CTA action field (cart add, review CTA). Deterministic: 2 misses per product page here.

## Expected behavior

Fields that are bound but not shown as text (action ids, composition literals that become attributes) are classified as structure, not copy.

## Urgency

This inflates the render-verify FAIL with findings no site change can satisfy. Repair workers would be routed to pages that are correct. Workaround: operator residue acceptance.

## Suspected cause

Agent view. `classifyLeaf` treats every scalar under a bound entry as copy unless the role vocabulary names it. The vocabulary has no role for action or identifier props.
Files read: the installed copies above in the consumer repo (not the destination source), and the consumer page data `website/src/data/_approved/product/bunka-noz-25-5-cm-xinzuo-x03.json:33,131`.
Not inspected: `section-shape-contract.ts` role vocabulary in full, and whether `reviewCtaAction` is bound through the same entry.
Related reports: Tamdoma/tamdoma-framework#248 (closed): Gate 12 and `binding.shown` forcing data fields the built form never renders. Same idea of shown-but-not-text fields, in a different checker. Searches: "render-paragraph-coverage action", "classifyLeaf", "render coverage literal", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#767

# render-paragraph-coverage reports every breadcrumb trail as a missing paragraph (182 pages): it matches the separator-joined data string literally against list items with decorative separators

Source: Tamdoma/tamdoma-framework#767
URL: https://github.com/Tamdoma/tamdoma-framework/issues/767

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`render-paragraph-coverage` reports 182 `RENDER_PARAGRAPH_MISSING` breadcrumb paragraphs (one per product, category and collection page). Each breadcrumb renders, but the checker matches the data string literally. Korvat, 2026-11-20, Linux. Examples:

- Data `Početna / Trgovina / [Noževi](/trgovina/nozevi/) / Bunka nož 25,5 cm – XinZuo X03` (`/proizvodi/bunka-noz-25-5-cm-xinzuo-x03/`).
- Data `Početna > Trgovina > Oštrenje > Brusni kamenovi` (`/trgovina/ostrenje/brusni-kamenovi/`).

The built page renders the same labels as `<nav aria-label="Putanja"><ol data-prop="items"><li><a>Početna</a><span aria-hidden="true">/</span></li>…`. The separator is an aria-hidden span, the spacing is CSS `gap`, and the glyph is the component's own.

## Location

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`: `corpus.normalized_text.includes(sentence.normalized)`, a contiguous substring.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts:3-5,11-22`: collapses whitespace and strips outer punctuation only, so inner separators (`/`, `>`) and inter-item spacing must match exactly.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:168-186`: the breadcrumb block's `content` is classified as copy.

## Reproduction

Run the render route on a site whose breadcrumb-trail data is a single separator-joined string rendered by a list-based breadcrumb component. Deterministic.

## Expected behavior

A breadcrumb trail is checked per label (each item present, in order), not as one separator-joined sentence.

## Urgency

Every templated page fails render-verify on its breadcrumb, which hides real misses in the noise. Workaround: operator residue acceptance.

## Suspected cause

Agent view. The breadcrumb's data form (one string with separators) and its rendered form (list items with decorative separators) differ by design. The matcher compares them as prose.
Files read: the installed copies above in the consumer repo (not the destination source), the consumer report `.spec/workspaces/website/logs/testing/test-verify/2026-11-20-korvat-development-render-verify.md.render-coverage.json`, and `website/dist/proizvodi/bunka-noz-25-5-cm-xinzuo-x03/index.html`.
Not inspected: whether `node-html-parser` `structuredText` inserts whitespace between `<li>` items.
Related reports: none found (Tamdoma/tamdoma-framework, "RENDER_PARAGRAPH_MISSING breadcrumb", all states, limit 8).

## Source: Tamdoma/tamdoma-framework#770

# render-paragraph-coverage reports RENDER_DATA_UNCLASSIFIED content on every indexable SECONDARY page, whose single prose block is the shape content-extraction prescribes

Source: Tamdoma/tamdoma-framework#770
URL: https://github.com/Tamdoma/tamdoma-framework/issues/770

Origin repo: Tamdoma/korvat

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

Applied and verified on Tamdoma/buffalo-exterminators (local-business-website), after consulting AGY Neon and Claude Fable 5.2 high:

- D1. A root `content` string is copy: `classifyLeaf` in `render-paragraph-coverage/scripts/lib/data-extractor.ts` returns `copy` for `scope.path === 'content'`, after the page-envelope check. This is the secondary `{meta, content}` body that content-extraction prescribes. INDEX.md Copy Projection says so.
- D2. The markdown in that prose (numbered lists, quotes, split elements) is handled by the matcher rules recorded on Tamdoma/tamdoma-framework#771.

Verification (Buffalo Exterminators): /privacy, /terms and the other `{meta, content}` pages report 0 unclassified. Render-verify handoff 9733ff29: 0 unclassified and 0 missing on 134 routes. Fixture `pass-render-shape-normalization` carries a `{meta, content}` page that fails without D1 and passes with it. `hooks:verify` exit 0 (5499 pass, 0 fail).

## Observation

`render-paragraph-coverage` reports `RENDER_DATA_UNCLASSIFIED:<route>:content` on 5 SECONDARY pages: /kontakt/, /dostava/, /povrat/, /privatnost/, /uvjeti-koristenja/. Korvat, 2026-11-20, Linux. Their page data is the shape content-extraction prescribes for SECONDARY pages, `{content, meta, pageType, route, slug}`, with the whole page in one prose `content` string and no composition map. The paragraphs render on the built pages.

## Location

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:108`: "SECONDARY pages: No composition map — extract content as a single prose block."
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:50` (`SECONDARY_PROSE_KEYS = eyebrow, title, lead, heading, body`), `:83-90` (`archetype` only for stems in `kit/nonindexable-archetypes.json`, bindings from the composition map), and `:168-186` (`classifyLeaf` falls through to `'unclassified'` with no binding, no role and no archetype).

## Reproduction

Build a site with an indexable SECONDARY page (legal, shipping, contact) extracted per content-extraction, then run test-verify route `render`. Deterministic, one finding per SECONDARY page.

## Expected behavior

The `content` prose block that the extraction contract writes for SECONDARY pages is classified as copy and its paragraphs are checked.

## Urgency

Every ecommerce site with legal pages fails render-verify on these pages, and no site-side fix exists short of reshaping data against the extraction contract. Workaround: operator residue acceptance.

## Suspected cause

Agent view. The extractor recognises prose keys only for non-indexable archetype pages, and `content` is not among them. Indexable SECONDARY pages, which have no composition map by contract, get no classification path.
Files read: the installed copies above in the consumer repo (not the destination source), `website/src/data/_approved/pages/dostava.json` (keys), and the consumer log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-20-korvat-d110-render-fixes.md`.
Not inspected: whether `content` markdown (numbered lists, escapes) would then match the rendered text.
Related reports: none found (Tamdoma/tamdoma-framework, "RENDER_DATA_UNCLASSIFIED", "SECONDARY_PROSE_KEYS", all states, limit 8).

## Source: Tamdoma/tamdoma-framework#771

# render-paragraph-coverage reports 957 false missing paragraphs on an ecommerce site: split elements, link/action leaves as copy, multi-paragraph typed values (patch included)

Source: Tamdoma/tamdoma-framework#771
URL: https://github.com/Tamdoma/tamdoma-framework/issues/771

Origin repo: Tamdoma/korvat

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

Applied and verified on Tamdoma/buffalo-exterminators (local-business-website), after consulting AGY Neon and Claude Fable 5.2 high. It differs from the patch above in these points:

- D1. Link targets are classed by value, not by field name: a string the vocabulary does not classify, whose whole value is one link target (`#`, `/`, `tel:`, `mailto:`, `http(s):`, no whitespace), is `link` (`LINK_VALUE_PATTERN` in `data-extractor.ts`). This also catches `primaryHref`, `mapUrl` and `ctaHref` under any name. Numbers stay copy (both consultants). Action ids that are not URLs (#766) are not covered by this rule.
- D2. SectionImage `width`, `height`, `candidates[].*` and `treatment.*` are assets.
- D3. Split elements: the word-stream fallback is adopted in `render-paragraph-coverage/scripts/lib/coverage-core.ts` only, so the mockup gate's matcher is unchanged. After an exact miss, a value matches when its letters and digits, in reading order, appear in the page's. It applies only to values of 2 or more words and at least `MIN_PROSE_CHARS` (12) stream characters, so a short value such as `$50` never matches inside `14250` (AGY, Fable). It subsumes list bullets, `>` quote markers, `Lead.` drawn as `<strong>Lead</strong>`, and table pipes drawn as cells. The ordered-list marker strip (`^\d+[.)]\s+`) and the `Label: body` pair for halves shown apart stay.
- D4. A typed table's `blocks[].headers[]` / `blocks[].columns[]` header row is structure, matching the markdown splitter, which already skips a table's header row.
- D5. Not adopted: splitting typed values on blank lines (fix 3). It was not needed on this site.

Verification (Buffalo Exterminators, 134 routes): misses went from 944 on 130 routes to 0 of 13981 paragraphs (render-verify handoff 9733ff29). Two real site defects found along the way were fixed in the site, not the checker. New fixtures: `pass-render-shape-normalization`, `pass-word-stream-match`, `fail-word-stream-drop`. Each fails without its rule and passes with it, and all 19 fixtures pass. `hooks:verify` exit 0 (5499 pass, 0 fail). INDEX.md updated.

Not in scope: #766 action ids that are not URLs, #767 breadcrumbs.

## Observation

`render-paragraph-coverage` reports 1125 missing paragraphs on 189 of 194 routes of an ecommerce site at `development-render-verify`. A per-paragraph trace (data file, field path, built HTML) shows 957 of them are present on the page or are not visitor text. Three mechanisms, beyond the two already filed (#766 action ids, #767 breadcrumbs):

1. Split elements, 321 paragraphs. The page corpus is `node-html-parser` `structuredText` (`mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts:11`), which joins inline siblings with no space: `<a>Oštrači</a><span>3 proizvoda</span>` becomes `oštrači3 proizvoda`. Data lines also carry separators the page draws differently (`A – B`, `Početna / Trgovina / …`, `| a | b |` table rows rendered as an HTML table, `\*`). The exact substring match (`matcher.ts:11`) then fails. Affected paths: `breadcrumb-trail.blocks[].content` 182, `related-categories.blocks[].content` 29, `subcategory-nav.blocks[].content` 27, `brand-card-grid.blocks[].content` 6, `product-detail.blocks[].content` ("Brend: X") 13, typed intros rendered as lists or cards 55, markdown tables 6, escaped `(\*)` 3.
2. Link and action leaves counted as copy, 624 paragraphs. `data-extractor.ts:185` (`if (entry !== null && entry.bound) return 'copy'`) makes every bound-entry leaf the vocabulary does not name copy. That includes `product-detail.action` and `product-reviews.reviewCtaAction` (300 each, #766), `blocks[].href`, `brands[].href`, `blocks[].items[].href` (20) and form `action` URLs (4).
3. Multi-paragraph typed values, 12 paragraphs. `buildParagraphs` matches a typed value as one atomic string. `listing-grid.filterIntro` holds two blank-line paragraphs that the page renders in two places (filter rail, below the grid).

## Location

`.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts`, `data-extractor.ts`, `.claude/skills/_shared/schemas/section-shape-contract.ts`. Gate: `test-verify` render-coverage at `development-render-verify` (blueprint `ecommerce-website`). Linux.

## Reproduction

`bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts --handoff <test-verify handoff>` on the built site: exit 1, 1125 missing, 189 failed routes. Every run.

## Expected behavior

Text a visitor reads on the paired page in the same words counts as present when it is split across elements, cells, list items or links. Link targets and control actions are not copy. A dropped word, cell or item still fails.

## Urgency

Blocks the blueprint. `development-render-verify` is a `repairs_with` gate that closes only on `repairs: []` (`advance-phase.ts` `checkGateRule`), so a checker false positive cannot be accepted and the plan cannot reach seo-validation or deployment. Workaround: the local patch below.

## Suspected cause

As in Observation, supported by the trace and by toggling each fix: fix 1 removes 321, fix 2 removes 624, fix 3 removes 12. 168 remain, all true misses or site data (163 product lines the site deliberately leaves to Shopify, 5 site-only structure markers).

Local patch applied in the origin repo (operator asked for the fix to be included). Each change has a pass and a fail fixture under `kit/fixtures` (`pass-split-elements`, `fail-split-elements-drop`, `pass-link-action-fields`, `fail-link-action-fields-copy`, `pass-typed-split-paragraphs`, `fail-typed-split-paragraphs-drop`); 22/22 fixtures pass, `bun test` on both libraries passes, the mockup gate's code is unchanged. INDEX.md updated to match. Fixture files are available on request.

```diff
diff --git i/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts w/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts
index f3afc0d9b..d592b1218 100644
--- i/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts
+++ w/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts
@@ -5,7 +5,8 @@ import { extractDataFiles } from './data-extractor';
 import { readCoverageContext } from './handoff';
 import { enumerateHtmlPages } from './html-files';
 import { pairDataFilesToRoutes } from './route-pairing';
-import type { ParagraphReport, RenderCoverageReport, RouteReport } from './types';
+import type { MatchVerdict, MockupCorpus } from '../../../mockup-paragraph-coverage/scripts/lib/types';
+import type { ParagraphReport, RenderCoverageReport, RouteReport, WriterParagraph } from './types';
 
 export function runCoverage(testVerifyHandoffPath: string): RenderCoverageReport {
   const context = readCoverageContext(testVerifyHandoffPath);
@@ -20,8 +21,9 @@ export function runCoverage(testVerifyHandoffPath: string): RenderCoverageReport
     if (corpus === undefined) {
       throw new Error(`no corpus extracted for ${page.file_path}`);
     }
+    const words = wordStream(corpus.normalized_text);
     const paragraphs: ParagraphReport[] = dataFile.paragraphs.map((paragraph) =>
-      sentenceReport(paragraph, matchSentence(paragraph, corpus)),
+      sentenceReport(paragraph, matchParagraph(paragraph, corpus, words)),
     );
     const missingCount = paragraphs.filter((paragraph) => paragraph.status === 'MISSING').length;
     const unclassified = dataFile.unclassified;
@@ -48,3 +50,17 @@ export function runCoverage(testVerifyHandoffPath: string): RenderCoverageReport
   writeJsonReport(report, `${context.log_path}.render-coverage.json`, context.log_path);
   return report;
 }
+
+function matchParagraph(paragraph: WriterParagraph, corpus: MockupCorpus, corpusWords: string): MatchVerdict {
+  const verdict = matchSentence(paragraph, corpus);
+  if (verdict.status !== 'MISSING') return verdict;
+  const words = wordStream(paragraph.normalized);
+  return words.length > 0 && corpusWords.includes(words) ? { status: 'MATCHED', matched_file: corpus.file } : verdict;
+}
+
+// Markup splits one data line across elements and swaps its separators
+// ("A – B" renders as <a>A</a><span>B</span>), so the letters and digits in
+// reading order decide presence; a dropped word, cell or item still misses.
+function wordStream(text: string): string {
+  return text.replace(/[^\p{L}\p{N}]+/gu, '');
+}
diff --git i/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts w/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts
index a95f766be..b2750e487 100644
--- i/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts
+++ w/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts
@@ -1,6 +1,7 @@
 import { existsSync, readdirSync, readFileSync } from 'node:fs';
 import { basename, join } from 'node:path';
 import {
+  SECTION_LINK_FIELD_NAMES,
   SECTION_SHAPE_BY_ROLE,
   SECTION_SHAPE_VOCABULARY,
   type SectionFieldRole,
@@ -180,6 +181,7 @@ function classifyLeaf(state: WalkState, scope: WalkScope): LeafClass {
   }
   const role = vocabularyRole(relativePath, entry === null ? [] : entry.roles);
   if (role !== null) return role;
+  if (isLinkFieldName(scope.fieldName)) return 'link';
   if (entry !== null && entry.bound) return 'copy';
   if (state.archetype && SECONDARY_PROSE_KEYS.has(scope.fieldName)) return 'copy';
   return 'unclassified';
@@ -197,6 +199,12 @@ function vocabularyRole(relativePath: string, declaredRoles: SectionRole[]): Sec
   return null;
 }
 
+function isLinkFieldName(fieldName: string): boolean {
+  return SECTION_LINK_FIELD_NAMES.some(
+    (name) => fieldName === name || fieldName.endsWith(`${name[0].toUpperCase()}${name.slice(1)}`),
+  );
+}
+
 function lookupFieldRole(fieldRoles: Record<string, SectionFieldRole>, relativePath: string): SectionFieldRole | null {
   return Object.hasOwn(fieldRoles, relativePath) ? fieldRoles[relativePath] : null;
 }
@@ -300,10 +308,14 @@ function buildParagraphs(file: string, state: WalkState): WriterParagraph[] {
     paragraphs.push(...extractParagraphsFromLines(lines, file));
     lineOffset += lines.length;
   }
+  // A typed value's blank-line paragraphs may render in separate places, so
+  // each one is matched atomically on its own.
   for (const typed of state.copyValues) {
-    lineOffset += 1;
-    const paragraph = toTypedParagraph(typed, file, lineOffset);
-    if (paragraph !== null) paragraphs.push(paragraph);
+    for (const part of stripHtmlComments(typed).replace(/\r\n/g, '\n').split(/\n[ \t]*\n/)) {
+      lineOffset += 1;
+      const paragraph = toTypedParagraph(part, file, lineOffset);
+      if (paragraph !== null) paragraphs.push(paragraph);
+    }
   }
   return paragraphs;
 }
diff --git i/.claude/skills/_shared/schemas/section-shape-contract.ts w/.claude/skills/_shared/schemas/section-shape-contract.ts
index 517fe24ee..dd249a4f0 100644
--- i/.claude/skills/_shared/schemas/section-shape-contract.ts
+++ w/.claude/skills/_shared/schemas/section-shape-contract.ts
@@ -214,6 +214,10 @@ export const SECTION_SHAPE_VOCABULARY = [
 ] as const;
 
 export type SectionFieldRole = 'copy' | 'link' | 'asset' | 'structure';
+
+// Field names that hold a link target or a control action in every section,
+// matched on the whole name or its camelCase suffix (ctaHref, reviewCtaAction).
+export const SECTION_LINK_FIELD_NAMES = ['href', 'action'] as const;
 export type SectionShapeEntry = typeof SECTION_SHAPE_VOCABULARY[number];
 export type SectionRole = SectionShapeEntry['role'];
 export type ShapeKind = SectionShapeEntry['shape_kind'];
```

Whose view: agent (reporter confirmed the decision to patch).
Files read: the three files above, `matcher.ts`, `normalizer.ts`, `mockup-extractor.ts`, `INDEX.md`, the gate's `render-coverage.json` report. These are the installed framework copy in the origin repo, not the framework source; the link to current source is unverified.
Not inspected or would disprove: whether the mockup gate has the same glued-element false misses (same corpus extractor); whether upstream already changed these files after the installed version.
Related reports: Tamdoma/tamdoma-framework#766 (action ids, covered by fix 2), Tamdoma/tamdoma-framework#767 (breadcrumbs, covered by fix 1), Tamdoma/tamdoma-framework#770 (SECONDARY `content` unclassified, different mechanism). Searched Tamdoma/tamdoma-framework, all states, queries "structuredText glued", "render coverage split elements", "typed payload blank line", limit 6: none found.

## Source: Tamdoma/tamdoma-framework#774

# Render coverage rewrites page-map data_file claims to src/data/_approved/, so finalize status pages halt PAIRING_UNMATCHED_FILE in render-verify

Source: Tamdoma/tamdoma-framework#774
URL: https://github.com/Tamdoma/tamdoma-framework/issues/774

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed on D1 and D2).

- D1. `render-paragraph-coverage` resolves every page-map `data_file` claim verbatim. The page map already records the data file each page imports: assembled pages name their `src/data/_approved/...` mirror file, and finalize status pages name `src/data/pages/<name>.json`. The `_approved` rewrite (`APPROVED_SEGMENT`, `resolveClaimPath`, `hasApprovedSegment`) is removed from `scripts/lib/route-pairing.ts`.
- D2. `home` is a secondary prose key in `scripts/lib/data-extractor.ts` (`SECONDARY_PROSE_KEYS`), so the status pages' home-link label is classified instead of unclassified.
- D3. Tests that encoded the rewrite are replaced. `.claude/hooks/tests/page-map-data-pairing.test.ts` now proves that an approved-mirror page and a finalize status page pair side by side, and that one data file claimed by two routes halts `PAIRING_AMBIGUOUS_ROUTE`. The rewrite case in `.claude/hooks/tests/approved-render-coverage.test.ts` is deleted. `INDEX.md` step 3 says claims resolve verbatim.

Verification: `hooks:typecheck` and `skills:typecheck` clean, `hooks:verify` exit 0 (hooks:selftest 5499 pass, 0 fail), `validators:verify-render-coverage-fixtures` PASS, pairing and coverage tests 10 pass, 0 fail. On Buffalo Exterminators the render-verify rerun (test-verify handoff 2bb22879) paired all 134 routes with no `PAIRING_UNMATCHED_FILE`, and `/404`, `/thank-you` and `/form-error` passed render coverage with `home` classified. The other routes still fail render coverage for separate reasons (link and number values counted as copy, template routes that map to no build unit), reported separately.

Not in scope: custom `thank_you_path` stems outside the archetype list (current writers emit only `/<slug>/thank-you`).

Done when: a site whose finalize step adds status pages next to an `_approved` mirror passes render coverage with no `PAIRING_UNMATCHED_FILE` and no unclassified `home` key.

## Observation

On Buffalo Exterminators, development-render-verify (test-verify handoff d4e90d1c, 2026-11-20) failed render coverage with `PAIRING_UNMATCHED_FILE src/data/_approved/pages/404.json`. The page map lists `/404`, `/thank-you` and `/form-error` with `data_file: src/data/pages/<name>.json`, and all 134 claims exist verbatim. The pairing step rewrote every `src/data/` claim to `src/data/_approved/` whenever the mirror folder exists, so the status pages' claims pointed at files that do not exist.

## Location

`.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` (`resolveDataFileClaims`), run by test-verify in phase development-render-verify of the local-business-website blueprint.

## Reproduction

Build a site with an `src/data/_approved/` mirror, then run finalize/page-assembly-finalize so `generate-status-pages.mjs` writes `src/data/pages/404.json` and friends, then run render coverage. Every run fails.

## Expected behavior

Each route pairs with the data file its page map entry names.

## Urgency

Blocks development-render-verify on every site that has both an approved mirror and finalize status pages. Workaround: none without editing the library.

## Suspected cause

Supported hypothesis (agent and both consultants): the rewrite assumed every `src/data/` page reads from the approved mirror. Finalize status pages, added later by #752's flow, read `src/data/pages/` directly, and the page map already records the correct path, so the rewrite turned a correct claim into a wrong one.

Files read: `route-pairing.ts`, `data-extractor.ts`, `INDEX.md`, `website/.page-map.json`, `website/src/data/pages/404.json`, `page-map-data-pairing.test.ts`, `approved-render-coverage.test.ts`.

Related reports: Tamdoma/tamdoma-framework#651 (closed, different: non-page files in `_approved/` halting the same code), #752 (open, status pages and schema facts in page-assembly prep), #769 (open, forms declaration fixed in the same run). Searched Tamdoma/tamdoma-framework, all states, "PAIRING_UNMATCHED_FILE _approved" limit 6 and author @me since 2026-11-18 limit 30.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Agent findings

Seed grouping by A from the seeds' titles and an Explore summary pass (2026-11-20); the map records inspected evidence. Not attributed to reporters.
