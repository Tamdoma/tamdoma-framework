---
leaf: network-text-inventory
slot: A
phase: plan.synthesis
written: 2026-11-10
---

# Plan: network-text-inventory

One shared collector (`_shared/libraries/network-text/`) lists every text a network's sites show with site, file, field, role and owner kind; content verify (`verify-network.ts`) replaces its three repeat readers with one comparison over that list. No paid runs; readiness `env_names: []`, `grants: []`.

## Read-first

- `issues/open/network-distinct-values/network-text-inventory/brief.md`, `design.md` (bindings B1-B9, C5/C8/C9/C10/C12, R1-R12, literal interface)
- `issues/chart/network-distinct-values/forks/closing-pass.md` (O3/O7 the type-guard proof shape, F1-F11 leaf-review corrections; `network-text-gates` calls the same four collector things)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `main` (peer selection :2815, copy block :2864), `collectCopyEvidence`/`collectPageCopy`/`collectPeerCopy` (:1580-1735), `positionedPageSentences` (:1417), `rankedDataRows`/`isDossierRow` (:1490-1527), `inlineProse`/`PROSE_MARKDOWN` (:1344-1377), `repeatFindings`/`headingRepeatFindings`/`chromeRepeatFindings` (:984-1025,:1738-1823), `ChromeRepeat`/`repairBrief` (:968,:2530), `ITEM_KIND` (:153), `chromeBucket`/`displayBucket`/`checkChrome`/`checkHomeDisplay`, `loadSite`/`siteBody`/`swapSources`, log-block `## Summary` write (:3090)
- `.claude/skills/write-satellite-content/scripts/dedupe-chrome.ts` — `findChromeCollisions` (the chrome pair-rule driver, reused; its test file stays and keeps guarding it)
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `chromeStrings`, `parseChromeJson`, `normalizeChromeString`, `sectionRoots`; `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts` — `compareChromeStrings`, `isRepeatable` (the one chrome length rule; unchanged)
- `.claude/skills/_shared/libraries/sentence-normalize.ts` — `normalizeSentence` (the one body comparison key)
- `.claude/skills/write-satellite-content/scripts/home-display.ts` — `parseHomeDisplay`, `HomeDisplay(Field)`, `loadDisplayCheckCtx`; `content-weaver-contract.ts` — `assertFieldClaimCoverage`, `parseMarkdownDocument`, `normalizeSuppliedFacts`, `EMPTY_GEOGRAPHY` via `assemble-page.ts`
- `.claude/skills/_shared/libraries/site-design.ts` — `SitePackage`, `parseSitePackage`, `hasSitePackage`, `SITE_PACKAGE_DIR`, `checkContactForm`'s profile rule (`[name]` vs `ContactFieldProfile.fields[].id`)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `SiteInputs`, `SitemapPage`, `collectSources` (meta description and title source), `loadSiteInputs` (live-site required surface, `homeDisplay` pin rule), `loadPhotosFile`; `render-page.ts` — `PageSource`, `assertNoRawHtml` (the refusal that stays); `photo-image.ts` — `PhotoEntry`; `render-sites.ts` — `resolveRendererVersion`, `siteUsesNavRoutes`, `PACKAGE_MIN_RENDERER`
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — `LinkPlan` (footer client-link anchor, plan-owned)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites`, `openCycleSite`, `UpdateIdea` kinds; `lib/site-state.ts` — the `SiteState` union; `update-units.ts` — `ideaSlug`, `swapSources` (verify-network.ts `swapSources` moves to the collector)
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `CONTACT_FIELD_PROFILES`, `ContactFieldProfile`
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `makeRepo`/`writeConfig`/`writeLedger`/`headingSite`/`writeWeaveManifest`/`writeVerdict`/`runVerify` fixture spine; `dedupe-chrome.test.ts` (kept, guards the reused pair rule)
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`, `targeted/repair-paragraphs.md`, `targeted/repair-review.md`, `targeted/repair-display.md` — doc surfaces that name the finding codes
- `learnings/LESSONS.md` 2026-09-29 (sentence-url-strip: bound token removal at sentence punctuation — the surface projection reuses today's split, never a new regex) and 2026-10-29 (exact-repeat fix belongs on the layer that receives the field — the lane rule R5 rests on)

## Interface and decisions

Literal interface from the design, locked fields, module path `.claude/skills/_shared/libraries/network-text/index.ts` with `network-text.test.ts` beside it:

```ts
type OwnerKind = 'writer' | 'plan' | 'renderer';
type Role = 'body-sentence' | 'heading' | 'label' | 'prose' | 'chrome';
type Lane = 'content' | 'design' | 'photo';
type SiteMode = 'writable' | 'cycle-pages' | 'read-only';
interface TextEntry { siteId; file; field; page: string | null; text; norm; chromeNorm: string | null; role; owner: OwnerKind; lane: Lane | null; exempt: boolean }
interface RepeatGroup { norm; entries: TextEntry[]; carriers: TextEntry[] }
interface InputFailure { siteId; file; reason }
```

`chromeNorm` rides `TextEntry` (non-null only on role `chrome`) — an added field over the design's interface; it carries the second comparison key the design's open question names, same entry.

Module exports (the four things, plus the reader and dossier helpers verify-network imports back so nothing is copied):

- `siteModes(ledger, config): Map<siteId, SiteMode>` and `writableCyclePages(ledger, siteId): Set<slug>` — R9, C10.
- `collectNetworkText({ artifactRoot, ledger, config, dossier }): { modes, writablePages: Map<siteId, Set<slug>>, entries: TextEntry[], failures: InputFailure[] }` — reads every compared site (ledger sites minus `archived`/`aborted`, plus any affected site not in the ledger listing), nothing stored (C2).
- `repeatGroups(collected): RepeatGroup[]` — R2/R2a/R3/R4.
- `bodyTextUnits(body): { complete: TextUnit[]; surface: TextUnit[] }` where `TextUnit = { text: string; olOrd: number; liOrd: number }` — the one sentence reader (D2).
- `rankedDataRows`, `isDossierRow`, `swapSources` — moved, re-exported through `verify-network.ts` for its own use; `positionedPageSentences` stays exported from `verify-network.ts` as `bodyTextUnits(body).surface`.

- **D1 — Module shape.** `index.ts` holds: the reader (D2), the R12 declarations (D11), collection (D4-D8), grouping (D3), and the cycle-page helper. It imports only boundary modules (`chrome-copy`, `chrome-repeat`'s `isRepeatable`/`compareChromeStrings`, `sentence-normalize`, `site-design`, `home-display-contract`, `content-weaver-contract` type+`parseMarkdownDocument`+`normalizeSuppliedFacts`+`assertFieldClaimCoverage`, `assemble-page`'s `EMPTY_GEOGRAPHY`, `update-cycle`, `satellite-ledger` types, `satellite-vocabulary`, `site-state` type, `dedupe-chrome`'s `findChromeCollisions`, `ranked-list`/`node-html-parser`/`sentence-splitter`/`markdown-it`, `photo-image` types, `site-dist` types only). Import cycle avoided: verify-network imports the module; the module never imports `verify-network` (`positionedPageSentences`, `rankedDataRows`, `isDossierRow`, `swapSources`, `PROSE_MARKDOWN`/`inlineProse` move to it; nothing is copied).
- **D2 — One reader, two projections.** `bodyTextUnits` walks the `PROSE_MARKDOWN` token stream once; per inline token inside a paragraph it splits two strings — `surface` (today's `inlineProse` verbatim: text+image children, autolink/linkify dropped, code_inline and html_inline dropped) and `complete` (same plus `code_inline` content appended and `html_inline` content text-rendered) — each through `sentence-splitter`, Sentence nodes tagged `{olOrd, liOrd}` from the same walk. `html_block` content: `node-html-parser` `.structuredText` lines each split; emits complete units only (surface emits none — today's drop, and the byte-identity evidence path needs that). Table `inline` tokens (inside `tr`, not `paragraph`) emit complete units only, one unit per cell (`role prose`, no sentence split, unit = whole cell text). `<footer>` strip stays. Complete list items keep the no-minimum rule. `verify-network`'s evidence projection consumes `.surface` verbatim: `sentences` = surface units minus dossier rows; `exempt` from the same `exemptNorms` set built with surface `pageSentences`. So criterion 10 holds: surface is computed by today's exact path. `pageSentences`/`aboutSentences` keep today's meaning (surface projection) for the mark set and `opening_paragraph`. Dossier check on complete units accepts `forms.includes(norm)` or `forms.includes(surfaceNorm)` so a row carrying inline code or tags still matches its provider forms.
- **D3 — Grouping, two passes.** Pass A (universal): joined entries grouped by `norm`; inside a group, an ordered site pair repeats when any pair (E on A, F on B) qualifies: both `chrome` → never (pass B owns it); exactly one `chrome` → `isRepeatable(that entry)`; else true. A `RepeatGroup` = entries of a norm group held by ≥2 sites with ≥1 qualifying pair; `carriers` = entries whose owner is `writer` and whose site is `writable`, or `cycle-pages` with `page ∈ writablePages(siteId)` (R4). Pass B (chrome pair rule): `findChromeCollisions` over `{siteId, chrome}` for each compared site with a parsed `chrome.json` — identical to today's emission, including "both writable fields reported, the short one included" (R2a). Pass A chrome-vs-nonchrome pairs emit cross-family items. Findings dedupe on (unit_id, code, peer field/site) so a pair caught in both passes emits once. A group with no carrier is no finding (plan/renderer-owned never carry — R4, B9).
- **D4 — Site modes (R9).** `archived`/`aborted`: not compared. `live`/`handed_off`/`tearing_down`: `cycle-pages` when `openCycleSite` returns an entry, else `read-only`. Every other state: `writable` iff in `affectedSites`, else `read-only`. `affectedSites` unchanged. Evidence's `read_only` flag stays today's (affected=false, peer=true) — criterion 10.
- **D5 — Source families (R6 table).** Per compared site, collected when present and renderer-consumed: page bodies per `weave-manifest.json` page (`04-content/pages/<slug>.md`; sentences+list items = body-sentence writer/content; h2-h6 = heading writer/content; table cells = prose writer/content); `meta_description` frontmatter (prose); `title` frontmatter (label, plan); `04-content/chrome.json` via `parseChromeJson`+`chromeStrings` (chrome, writer/content); `04-content/home-display.json` via `parseHomeDisplay` (`headline` heading, `lines[i]` prose; writer/content); `06-images/photos.json` via `loadPhotosFile` (`alt` of non-decorative entries, prose, writer/photo); `05-design-system/site-design/` when `hasSitePackage` — `pkg.chrome` and `pkg.templates` files and `pkg.logo` text (headings = `h1`-`h6` element text → heading; `button`,`a` text and `alt|title|aria-label|placeholder` attributes → prose, 4-word floor per handoff 1b; `<text>` in logo → prose; other element text → prose per sentence + trailing fragment; writer/design) — with `{{…}}`/`{{{…}}}` bindings stripped and contact-form labels inside a profile `name` slot marked plan (R7); `03-ia/sitemap.json` (`display_title` label plan, `providers[]`/`provider_name` label plan — page-level); `01-persona/persona.json` `business_name` (label plan); `04-content/link-plan.json` `pages[].client_link.anchor_text` (label plan). Renderer-fixed text (nav labels' own renderer output aside, skip link, thank-you page) is never collected.
- **D6 — Required sources (R10, D8 answer).** Compared `read-only`/`cycle-pages` sites in `live`/`handed_off`/`tearing_down`: every source the renderer consumes is required — `03-ia/sitemap.json`, `02-schema/schema.json`, `01-persona/persona.json`, `04-content/chrome.json`, `04-content/weave-manifest.json` + each page body; plus `05-design-system/site-design/manifest.json` and its declared text files when `hasSitePackage` (the renderer's own package rule); plus `04-content/home-display.json` when a package and a `/` route; `06-images/photos.json` required only when present (absent is valid). Other compared sites: `04-content/weave-manifest.json` (the accepted page set record) and each manifest page's body. A required source missing or unparseable = `InputFailure{siteId, file, reason}`; verify halts `VERIFY_INPUT_FAILURE` naming each site+file, writes no repair, nothing under any peer, before any evidence write. Affected sites never produce InputFailure (their own gates stand: `page_unreadable`, `VERIFY_CHROME_MISSING`, `home_display_invalid`); their collector reads tolerate. Late sources of a site not yet built are compared when present, never required.
- **D7 — Marks (R8).** `body-sentence` entries: exempt iff norm ∈ the page's mark set (section-root titles, page's `fm.title`, supplied facts, evidence `quotations`, `topic_bindings[].passage`, `claim_bindings[].claim`, the page's own headings — the exact set `collectPageCopy` builds, in the module, never copied: `pageMarks(page)` computed once per page and shared by entry and evidence paths). `heading` body entries: exempt iff norm ∈ section-root titles. Display entries: exempt iff `field.text` equals the `claim` of a `claims[]` entry AND `assertFieldClaimCoverage(field.text, field.claims, geography ?? EMPTY_GEOGRAPHY)` does not throw — that call's no-throw is the "claims accepted" result the open question asks for (it is what `homeDisplayFieldErrors` gates on). Meta descriptions, alt, package, plan-owned: no marks, never exempt. An existing but unparseable evidence file on a compared site = `InputFailure`, never an exemption (C8); absent evidence = no marks.
- **D8 — Cycle write set (open answer).** `writableCyclePages` = union over the site's open-cycle non-rejected ideas of `ideaSlug(entry)`; for `dilutor_refresh`, `entry.idea.slugs ?? swapSources(...)`. `internal_link.target_slug` is linked to, not written (design). No existing helper lists it — built in the module; `swapSources` moves there for reuse.
- **D9 — Emission (R5, open answer).** For each carrier with `lane === 'content'`: body units → `pageBucket`/`add` items (`cross_site_sentence_repeat`, `cross_site_heading_repeat`, detail `'"<text>" also on <sorted other site ids>'` — today's shape); meta description → `pageBucket` `meta_description_repeat` same detail shape; chrome carriers → `chrome_copy_repeat` items from pass-B collision rows (`'<site> <field> repeats <peer> <field>: "value"'`, today's shape) and the `chromeRepeats` map filled from pass-B rows + pass-A pairs; display carriers → `displayBucket` `home_display_repeat` (`'<field>: "<text>" also on <sites>'`), and the display brief gains `colliding_fields`/`peer_strings` by widening `ChromeRepeat` to `FieldRepeat` keyed by unit_id. `ITEM_KIND` gains `meta_description_repeat: 'review'` (repair-review/paragraphs rewrite `meta_description`) and `home_display_repeat: 'display'`. Design/photo-lane carriers and carrier-less groups emit nothing from content verify — their findings belong to `network-text-gates` (R5).
- **D10 — Peers and evidence (criterion 10).** The comparison set = ledger sites minus `archived`/`aborted`; the evidence peer set stays today's `ledger.sites - affected` — `collectCopyEvidence`, `collectPageCopy` (with its tolerances), `collectPeerCopy` and the serialized document are untouched byte-for-byte. `peerIds` no longer decides what the comparison reads: modes+required-sources do.
- **D11 — Type guard (R12, criterion 8).** `type Decl<T> = string extends keyof T ? 'opaque' : T extends string|number|boolean|null|undefined ? 'text'|'not text' : T extends unknown|Record<string,unknown> ? 'opaque' : T extends ReadonlyArray<infer I> ? I extends string|number|boolean ? 'text'|'not text'|'opaque' : Decl<I> : T extends object ? { [K in keyof T]-?: Decl<T[K]> } : 'opaque'` — the O7-proven recursive shape. `const TEXT_DECL: Decl<SiteInputs> = {...}` plus `Decl<SitemapPage>(site-dist)`, `Decl<PageSource>`, `Decl<ChromeJson>`, `Decl<HomeDisplay>`(with `Decl<HomeDisplayField>`/`Decl<ClaimBinding>`), `Decl<PhotoEntry>`, `Decl<SitePackage>`, `Decl<LinkPlan>`. Strings are declared `'text'`(collected) or `'not text'` with a reason; `unknown`/open records/`Record<string,unknown>` `'opaque'`; `Record<string,string>` (nav_labels) is a closed-keys record → per-key `'text'` is impossible — declared `'text'` as the leaf rule ("its plain values are chrome strings", documented in the reason column: nav labels are strings, `chromeStrings` flattens them). Named declarations: `SiteInputs` — `persona: 'opaque'` (plan-owned `business_name` still collected; other persona text unchecked — stated limit), `schemaPages: 'opaque'` (JSON-LD literals are plan-assembled facts), `linkPlan: {pages: Decl}` anchor `'text'`; `PageSource.schemaGraph: 'opaque'`; `SitePackage.templates: 'not text'` (paths, not text — the files' contents are collected); `SitemapPage`: `display_title`/`providers`/`provider_name` `'text'`, rest `'not text'`, `contact_pair` nested. `PhotoEntry.alt: 'text'`, rest `'not text'`. `ChromeJson`: `nav_labels/menu_label/not_found.*/footer_line/strapline 'text'`, ids/routes `'not text'`. `HomeDisplay.headline` nested `{text:'text', claims:{...}'opaque'}` — claims are data, not shown text; nested `subtitle`-style additions at any depth fail (O7).
- **D12 — verify-network rewiring.** `main`: `peerIds`/`peerChromes`/`chromeRepeatFindings`/`repeatFindings`/`headingRepeatFindings`/`collectPeerCopy`-for-comparison removed (the last stays for evidence). Inside `if (sites.length > 0)`: `collectNetworkText` → `failures.length ? haltErr('INPUT_FAILURE: …')` (before evidence write) → `repeatGroups` → emit per D9 → evidence write + verdict cycle unchanged → log gains `compared_sources: …` and `closing_comparison: build` lines (R11; never 'clean'). `chromeSource` kept only if still needed (it isn't — removed); `dedupe-chrome`/`findChromeCollisions` imported by the module, not verify-network. `swapSources`/`positionedPageSentences`/`rankedDataRows`/`isDossierRow`/`PROSE_MARKDOWN`/`inlineProse`/`rawPageSentences`/`pageSentences`/`aboutSentences`/`normalizeSentence` moved to the module and re-exported so the test-file import surface and `parseMarkdownDocument` usage stay.
- **D13 — Doc surface.** `phases/verify.md`: collect/rerun sections name the compared-source output, the closing-comparison split and the new codes. `repair-paragraphs.md` + `repair-review.md`: `meta_description_repeat` resolution line (rewrite `meta_description` away from the named peers). `repair-display.md`: `home_display_repeat` resolution + `colliding_fields`/`peer_strings` brief fields. `cross-site-copy-rule.md` unchanged (rule text, not reader detail). `SKILL.md` unchanged (no reader names or finding codes in it). No human docs.

### Brief vs design

No disagreement found. Criterion 5's "no open update cycle" read is covered by design's state table (repeat findings only; `checkPage`/`checkChrome`/`checkHomeDisplay` on affected sites are unchanged), noted for review.

### Open questions in design, answered

- Module path / cycle avoidance: `_shared/libraries/network-text/index.ts`; moved readers, imported back by verify-network (D1/D12).
- Comparison key: `norm` universal pass + `chromeNorm`/`findChromeCollisions` chrome pass (D3).
- One reader, both outputs: `bodyTextUnits` dual projection; evidence consumes `.surface` (D2).
- Display "claims accepted" result: `assertFieldClaimCoverage` no-throw (D7).
- Meta/title file+field: `pages/<slug>.md` frontmatter `meta_description` and `title` (`collectSources`/`PageSource` confirmed); sitemap `display_title` is the nav/title plan value (D5).
- Loaders: direct file reads with the module's required/present rule; `loadSiteInputs` rejected — it halts on sources that don't exist at content verify (D6). `resolveRendererVersion`+`hasSitePackage` pick the consumed surface (a pinned site with no package has `homeDisplay: null` — display compared only when the file exists and the site carries a package… corrected: R10 "late source compared when it exists and is never required here" — display collected whenever `home-display.json` exists; required only per the live-site rule).
- Cycle written pages: `ideaSlug` ∪ `slugs ?? swapSources` over non-rejected open ideas (D8).
- Non-live non-writable "accepted" record: `weave-manifest.json` (D6).
- Proper-noun exemption: the existing mark set only; `buildPageProperNounAllowlist` is a repair-writer input, not an exemption source (B9 means "today's fact and proper-noun exemptions" = marks+supplied facts; no new function).
- New codes: `meta_description_repeat`→`review`, `home_display_repeat`→`display` (D9).
- Package heading elements + text read: `h1`-`h6` elements are headings; button/link/attribute/other text prose; `{{`/`{{{` bindings stripped; contact labels at profile `name` slots are plan (D5, R7).

## File/criterion checklist

Serial run — every wave holds one unit (module lands before the consumer can use it; the shared boundary is the collector interface).

### Wave 1 — U1: the collector module

- Owns: `.claude/skills/_shared/libraries/network-text/index.ts`, `.claude/skills/_shared/libraries/network-text/network-text.test.ts`, `package.json` (`skills:typecheck` file list + `test:satellite-content` adds the test path).
- Tests first (same commit as the file below? No — plan-issue rule: tests committed on the leaf branch before product code; so commit order: `network-text.test.ts` (new file) then `index.ts`; in one wave's sequence).
- `network-text.test.ts`: reader projections (inline code kept/dropped, html block, table cells, positions on list items), marks/exemptions, site modes per ledger state + cycle, carrier rules (plan/renderer never carry, cycle-pages page scoping), grouping incl. chrome pair rule and plan-owned grouping, input failures (live required set vs non-live manifest+bodies), one-entry-per-field, contact-label plan ownership.
- Red at planning: file missing → import error (weak; the strong red for reader semantics comes from U2's verify tests).

### Wave 2 — U2: verify-network rewiring + criterion tests + docs

- Owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (remove `repeatFindings`, `headingRepeatFindings`, `chromeRepeatFindings`, `peerChromes`/`chromeSource`, peer-selection-in-`main` for comparison; move `positionedPageSentences`, `rankedDataRows`, `isDossierRow`, `swapSources`, `PROSE_MARKDOWN`, `inlineProse`, `rawPageSentences`, `pageSentences`, `aboutSentences`, `normalizeSentence` re-export to the module; `ITEM_KIND` +2; `repairBrief` display branch +`colliding_fields`/`peer_strings`; `main` collector call + halt + log lines), `.claude/skills/write-satellite-content/test/verify-network.test.ts` (new cases + the two missing-peer expectation changes + `writeLedger` state param), `subroutines/phases/verify.md`, `subroutines/targeted/repair-paragraphs.md`, `repair-review.md`, `repair-display.md`.
- Tests committed first (one test commit touching `verify-network.test.ts`, `Test-Change` trailer), then the verify-network.ts + docs commit.
- Shared test resource: the tmp-repo fixture spine (`makeRepo` et al.) — single file, so it serializes anyway.

`dedupe-chrome.ts` and `dedupe-chrome.test.ts` stay — the module consumes `findChromeCollisions` and the test guards the pair rule it still drives. No deletion, so no "test that still catches" line needed.

## Criterion → observation map

| # | Boundary | Before → after | Failure caught | Proof command | Size | Rerun trigger |
|---|----------|----------------|----------------|---------------|------|---------------|
| 1 | `verify-network.ts main` on the slim 10-site tmp repo | base already flags sentence+heading+chrome; after: same items via the collector | a reader that drops a family silently | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` (new `network text inventory` describe) | minutes | any edit to module or verify-network |
| 2 | same command, same suite | base: no finding for inline-code/html/table/meta; after: findings named per rules; <4-word meta/cell none, list item no minimum | sentence reader regressions (code/html dropped), wrong unit boundaries | same file | minutes | reader or length-rule edits |
| 3 | same | base: cross-family never compared; after: display/design pairs name the right side | family-scoped grouping | same file | minutes | grouping or family table edits |
| 4 | same | base: titles never input; after: plan-only groups silent, writer-vs-plan flags writer side | plan-owned carrier leak | same file | minutes | owner/carrier rule edits |
| 5 | same | base: live/archived treated as writable/peers; after: read-only/cycle-pages/not-compared | state-mode regression | same file | minutes | `siteModes`, peer-set edits |
| 6 | same | base: exit 0 skip; after: `VERIFY_INPUT_FAILURE` exit 1 naming site+file, no peer writes, no repairs | silent peer shrink | same file (two edited expectations + new cases) | minutes | required-source table edits |
| 7 | same | base: display not compared; after: one entry, at most one finding for the multi-place field | display-field duplication | same file | minutes | field-key or display collection edits |
| 8 | `skills:typecheck` (module's `satisfies`/`Decl` declarations) | green at planning; after the deliberate break (undelcared field added to a typed input) exits nonzero | unregistered renderer-consumed text input | `bun run skills:typecheck` | seconds | renderer input type edits, declaration list edits |
| 9 | `verify.log` written by main | base: no `compared_sources` line; after: line present, no 'clean' claim | early result overstating closure | same verify test file (assert log contents) | minutes | log-block edits |
| 10 | `00-network/copy-evidence.json` on an unchanged site | byte-identical before/after (surface projection) | evidence drift voiding accepted copy reviews | same file (golden serialized `sites` entry vs computed expectation) | minutes | reader/mark edits |

`checks.cheap` (`bun run framework:verify:cheap`) is the leaf's cheap gate and already runs `skills:typecheck` — criterion 8's proof machinery exists at `AKROGON_BASE` (no new machinery needed). `test:satellite-content` is the suite the merge check runs and gains the module test path.

## Condition checks per decision (reds recorded below)

- **D2 vs criterion 10 / "never change the evidence doc"**: violation = the collector's reader feeding evidence fields. Checked by the C10 golden test; executable red: temp edit inside `collectPageCopy`'s sentence path that leaks code-span text into `sentences`/`exempt_sentences` (recorded below). Same process, same run.
- **D3 vs criterion 1 / "chrome pair rule unchanged"**: violation = dropping or replacing `findChromeCollisions`/`isRepeatable`. The kept `dedupe-chrome.test.ts` and chrome gate cases are the guard; executable red: temp edit `isRepeatable → false` makes the dedupe tests red (recorded below).
- **D7 vs criterion 1 / "existing exemptions still produce none"**: violation = dropping a mark family (e.g. supplied facts). Existing test 'sentences matching supplied_facts values are skipped' is the guard; executable red: temp edit removing `suppliedFacts` from marks makes it red (recorded below).
- **D4/R4 vs criterion 5**: violation = carriers on `read-only` sites or site-level fields on `cycle-pages`. Named break: treat plan/`read-only` entries as carriers → C5 tests red. Base is already red (states ignored).
- **D9/R5 vs criterion 3**: violation = emitting findings for `design`/`photo` lane carriers. Named break: emit all lanes → design-side finding appears.
- **D6 vs criterion 6**: violation = tolerant peer reads. Named break: contribute what parses → exit 0 instead of `INPUT_FAILURE`. Base already red (expects exit 1).
- **D10 vs "evidence peer set unchanged"**: traced — `collectPeerCopy`'s caller list and serialized shape are untouched by construction; the C10 golden covers it.
- **R2 vs "a unit that does not join is not comparison input"**: traced — exempt entries are filtered before grouping, so an exempt norm can never pair; covered by the supplied-facts and section-root negative controls.
- **R1 one entry per field (criterion 7)**: named break — collect headline also as a page-title entry → double finding.
- **R8 "invalid evidence is a failure never an exemption"**: case in module tests: unparseable evidence → `InputFailure` (new code path; its red is the missing-module import error at planning).
- **R11/criterion 9**: named break — omit `compared_sources` or print 'clean' → log assertion red. Base already red.
- **R12/criterion 8**: deliberate break during implementation — add an optional field to `HomeDisplayField` (nested, O7's proven shape) or to `SiteInputs` (top-level, O3) without declaring → `skills:typecheck` exits 2. Recorded as the named break; readiness proof O7 stands for the mechanism.

## Verification

- `akrogon run-check --name verify-criteria -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` (all criterion tests live here; each red run recorded beside its criterion below).
- `akrogon run-check --name module-tests -- bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`.
- `akrogon run-check --name typecheck -- bun run skills:typecheck`.
- Full suite rerun: `bun run test:satellite-content` before finishing implementation (the merge-checked suite).
- Cheap gate at merge: `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify:cheap"'`.

## Docs

- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — collect/rerun wording: compared-source output, new codes, closing split.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` — `meta_description_repeat` resolution line.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-review.md` — `meta_description_repeat` resolution line.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-display.md` — `home_display_repeat` resolution + brief fields.
- `dedupe-chrome.test.ts` stays as the pair-rule guard.
- No human docs; `SKILL.md` and `cross-site-copy-rule.md` unchanged.

## Red runs at planning

All runs: `bun test --isolate` against the unchanged worktree (product files at `d41fd0ce3f`).

- **C1** (`network text inventory > criterion 1`, slim 10-site): **green at base** — today's three readers already emit the three findings. Break-recorded red: early `return` added to `repeatFindings`, `headingRepeatFindings` and `chromeRepeatFindings` → `error: site-1 page findings / Received: undefined` (fail, 2026-11-10; reverted).
- **C2** (`criterion 2: inline code, raw HTML and table cells join`): red at base — `expect(repeats…)` fail, no `meta_description_repeat`/code/html/cell findings exist (fail, run 2026-11-10).
- **C3** (`criterion 3: one comparison covers body, display, package and alt`): red at base — `site-2/home-display` unit never exists; cross-family comparison absent (fail).
- **C4** (`criterion 4: plan-owned text joins the comparison`): red at base — no heading_repeat for `Contact` vs plan titles; titles aren't compared (fail).
- **C5** (`criterion 5: read-only and cycle-pages`): red at base — peer sites emit no findings today via a different mechanism (affected-set filter); mode-specific assertions fail: `site-9/page-01` undefined, etc. (fail).
- **C6** (three tests: live peer missing schema, non-live peer missing body in `network text inventory`; the two edited missing-peer cases in `verify-network`/`heading floor`): red at base — all expect exit 1 `VERIFY_INPUT_FAILURE` where today exits 0 skip (fail).
- **C7** (`criterion 7: one entry one finding`): red at base — `home_display_repeat` never emitted (fail).
- **C8** (`bun run skills:typecheck`): **green at base, exit 0** (run 2026-11-10). Named break recorded for implementation: add an optional field to `HomeDisplayField` (nested, O7) or `SiteInputs` (top-level, O3) without declaring → `skills:typecheck` exits nonzero.
- **C9** (`criterion 9`): red at base — log contains no `compared_sources`/`closing_comparison` line (fail).
- **C10** (`criterion 10`): **green at base** — golden `sites` literal captured from a pre-change run passes. Break-recorded red: `read_only: !site.read_only` in `collectCopyEvidence` serialization → golden diff fail (reverted).

Guard checks (decision-condition reds):

- **Chrome pair rule unchanged**: `isRepeatable` stubbed `false` → `dedupe-chrome.test.ts` 5 fails including `ten distinct label sets pass; one repeat flags the pair only` (fail; reverted). That suite guards the pass-B driver the module reuses.
- **Existing marks kept**: `suppliedFacts` marks arm disabled → `cross-site repeat: sentences matching supplied_facts values are skipped` fails (+26 items; reverted).
- Full-file run at base: **153 pass / 10 fail — the 10 fails are exactly the new and edited criterion cases**, zero other regressions. `writeLedger` default state change to `'built'` keeps all existing behavior (read-only unless affected; live surfaces are required only for `live`/`handed_off`/`tearing_down`).

## Notes for implementation

- `writeLedger` now takes an optional `states` map (default `'built'` — was `'live'`). Verified safe: the full file run at base shows 153 pass / 10 fail and the 10 are exactly the new criterion cases; `'built'` and `'live'` sites behave identically as read-only peers except the live required-surface set, which fixture sites outside the new tests never hit (schema.json is absent in old fixtures — required only for `live`/`handed_off`/`tearing_down`).
- `writePage` gained an optional `frontmatter` override (title/meta_description). The default meta is 3 words, under the prose floor, so existing fixtures emit no `meta_description_repeat`.
- `affectedSites` semantics: `cycles: null` → every config site is affected; an open cycle narrows the affected set to `config ∩ open sites`. Criterion-5 fixtures must list writable sites inside the open cycle (`cycleSite(id, ideas)`).
- The copy-verdict helper (`runVerify`/`writeVerdict`) already seeds verdicts; new tests follow it.
- Keep item detail wording byte-compatible where codes are unchanged (criterion 1's "today's repair briefs").
- Live-site required surface for fixtures: `writeWeaveManifest` auto-writes sitemap/chrome/persona; schema.json and display/package/photos files must be written explicitly (see `invSite` in the test block).
- U1's own module unit tests (`network-text.test.ts`) are written first inside wave 1 (same tests-before-code order); they cover reader projections, modes, carrier rules, grouping and input failures on hand-built trees — the criterion proofs live in `verify-network.test.ts`.

## Implementation notes

- 2026-11-11, B F8: apply the renderer's package-and-home-route condition before collecting home display text, as brief renderer-consumed-source scope and design C5 require. This clarifies the conflicting late-source note above, which described existence alone.
