# Intake: satellite-render-defects

## Scope

Split 2026-10-24 (fork renderer-release-shape, A's autopilot pick): #381 moved verbatim to ../satellite-scrim-rule/INTAKE.md; this chart keeps #382 and #383.

Destination: a satellite site whose hero text sits on the renderer's translucent scrim passes rendered review when it reads clearly, its open phone menu never draws the toggle over the brand, and front matter values with apostrophes render once. One issue. Sibling charts from the same handed list: #384 (satellite-binding-seed, handed off 2026-10-24) and #385/#386 (shared opening map in ../satellite-binding-seed/slots/map-merged.md).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#382
- GitHub: Tamdoma/tamdoma-framework#383
- Operator: door pane wA:pMT, 2026-10-24 (autopilot switch-on)

## Source: operator 2026-10-24 autopilot switch-on

Door question before it: "Should I start a pass on #381–#386 with B and C?"

Do it on autopilot unti everything's charted out, please. Continue using the consultants.

## Source: Tamdoma/tamdoma-framework#382

# Satellite phone menu (renderer 1.10.3): after the #373 fix, the open "× Menu" toggle is drawn on top of the header brand name or logo on sites 4-9, and rendered-review-verify halts PAGE_CONTENT_REPAIR_REQUIRED

Source: Tamdoma/tamdoma-framework#382
URL: https://github.com/Tamdoma/tamdoma-framework/issues/382

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On phone width (390px), with renderer 1.10.3 (the release that delivered #373), opening the mobile menu draws the "× Menu" toggle on top of the site header's brand name or logo. The #373 overlap with the nav links is gone, but the toggle now covers the brand.

Seen 2026-10-23 on network `apollo-house-nyc-2026-q4` at framework release `48c1d7023e66dbb7812199bf390aebb33c1e97dc`, in `site-N/08-review/capture/home-390-menu-open.png`:

- site-4 (brand-center, menu-drawer): toggle overlaps the brand "Williamsburg New York Balance Journal" (confirmed from capture)
- site-7 (brand-center, menu-drawer): brand "Reader Beacon Tranquility Ratings" is cut off under the toggle (confirmed from capture)
- flagged by the test-rendered-satellite-batch reviewer, not individually re-checked: site-5 (brand-left, overlay), site-6 (brand-left, sheet), site-8 (brand-center, overlay), site-9 (brand-center, sheet, logo clipped)

Review log: `.spec/testing/logs/test-rendered-satellite-batch/2026-10-23-rendered-review-r2-b1.md`.

## Location

`.claude/skills/dev-render-satellite/templates/styles.ts`, phone media query, lines 239-250:

```
.site-menu[open] { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: flex-end; }
body[data-header-variant="brand-right"] .site-menu[open] { align-items: flex-start; }
body[data-header-variant="brand-center"] .site-menu[open] { align-items: center; }
```

and line 204: `.site-menu > summary { ... position: relative; z-index: 2; ... }`.

Workflow: satellite-network-v2, phase `network-review-verify` (rendered review round 2 after rebuilding at renderer 1.10.3).

## Reproduction

1. Rebuild a satellite network at renderer 1.10.3 (`run-sites.ts --upgrade`).
2. Run `prepare-rendered-review.ts <network_id>` and the test-rendered-satellite-batch review.
3. Open `site-N/08-review/capture/home-390-menu-open.png` for brand-center or brand-left sites with long brand names.

Frequency: 6 of 10 sites on this network.

## Expected behavior

The open menu's toggle never covers the brand name/logo or the nav links, on any menu style (drawer, overlay, sheet) and header variant (brand-left, brand-center, brand-right).

## Urgency

The rendered review fails these sites as `page_content`, and `verify-rendered-review.ts` halts `PAGE_CONTENT_REPAIR_REQUIRED`. There is no local repair path: `page_content` has no auto repair, and chrome repairs edit `chrome.json`, not renderer CSS. Workaround: none without editing `styles.ts` locally. Currently also blocked by #381 on the same network.

## Suspected cause

Suspected: since the #373 fix, the open `<details>` becomes a `position: fixed; inset: 0` column at z-index 60, above the z-index-50 sticky header (per the comment at lines 239-242). The summary toggle is the first item in that column, so it sits in the viewport's top row, which is the same row as the header brand. `align-items` puts it in the center on brand-center headers, right over the brand. On brand-left headers it goes at the right edge, over long brand names that wrap across the full width. No background or top offset for that row was seen in lines 243-250.
Whose view: agent and reporter.
Files read: `.claude/skills/dev-render-satellite/templates/styles.ts` (lines 174-257). It's the consumer's installed framework copy at release 48c1d702, with no local edits per `git status`.
Not inspected: the rendered header markup order in `render-page.ts`, and whether the panel paints a background over the header row. A capture showing the toggle clear of the brand on a brand-center site would disprove this.
Related reports: Tamdoma/tamdoma-framework#373 (closed, delivered by satellite-renderer-1-10-3; this looks like a regression of that fix). Tamdoma/tamdoma-framework#344 and #79 (closed, earlier phone header and menu issues). Tamdoma/tamdoma-framework#381 (open, different defect: the hero scrim). Searched Tamdoma/tamdoma-framework, state all, limit 8-30: own reports since 2026-10-21, "site-menu open", "menu toggle brand", "summary toggle overlap".

## Source: Tamdoma/tamdoma-framework#383

# Satellite pages show doubled apostrophes ("reader''s") in the meta description and lede when the framework's own YAML front matter single-quotes a value containing an apostrophe

Source: Tamdoma/tamdoma-framework#383
URL: https://github.com/Tamdoma/tamdoma-framework/issues/383

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Rendered satellite pages show two apostrophes where the copy has one. On site-9 `/new-york-city/`, the meta description renders `reader&#39;&#39;s checklist` and the visible lede renders `reader''s checklist`.

The source front matter is valid YAML, single-quoted, where `''` is the escape for `'`:

```
meta_description: 'A New York City reader''s checklist for consent forms: license, product, approval status and what to ask before signing.'
```

Affected on network `apollo-house-nyc-2026-q4` (framework release `48c1d7023e66dbb7812199bf390aebb33c1e97dc`, renderer 1.10.3), 6 pages across 2 sites:

- site-9: `new-york-city.md`, `what-is-hormone-therapy.md`, `is-my-filler-injector-properly-licensed.md`
- site-10: `are-laser-treatments-safe-for-all-skin-types.md`, `is-laser-treatment-painful.md`, `is-my-filler-injector-properly-licensed.md` (e.g. `injector''s`, `beginner''s`)

The test-rendered-satellite-batch review flagged the 3 site-9 pages and missed the site-10 ones.

## Location

- Reader: `.claude/skills/dev-render-satellite/scripts/site-dist.ts`, `parseFrontmatter` (around lines 183-203)
- Writer: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:307-313`, `serializeMarkdownDocument`, called from `assemble-page.ts:678`

Workflow: satellite-network-v2, content written by write-satellite-content, rendered by dev-render-satellite.

## Reproduction

1. Write a satellite page through `assemble-page.ts` whose `meta_description` contains both an apostrophe and `: `, so `yaml.dump` single-quotes it.
2. Render the site.
3. Look at the page's `<meta name="description">` and hero lede.

Frequency: every such page. Here that's 6 of the network's pages.

## Expected behavior

The renderer reads the front matter with YAML semantics, so `'reader''s'` renders as `reader's`.

## Urgency

The doubled apostrophes show as visible typos in public page text and search snippets on every network whose copy hits this case. The rendered review files them as page_content findings, which have no repair route. Workaround: none without editing the framework-written front matter or the renderer.

## Suspected cause

Supported hypothesis: there are two front-matter parsers. The writer serializes with `js-yaml` `yaml.dump` (content-weaver-contract.ts:308), which single-quotes strings like this one and escapes `'` as `''`. The renderer's `parseFrontmatter` in site-dist.ts is a hand-rolled line splitter. It strips one outer pair of `"` or `'` with `value.slice(1, -1)` but never unescapes `''` (or double-quoted escapes). The same contract file already reads front matter with `yaml.load` (content-weaver-contract.ts:300), and the renderer doesn't use that reader.
Whose view: agent and reporter.
Files read: `site-dist.ts` (parseFrontmatter), `content-weaver-contract.ts` (lines 300-313), `assemble-page.ts` (lines 615-678). These are the consumer's installed framework copies at release 48c1d702, with no local edits per `git status`. The `''` has been in the page files since the content-writing phase commit, before any operator edit.
Not inspected: other renderer front-matter fields (only `meta_description` was seen affected), and double-quoted or multi-line YAML values. A renderer path that already unescapes `''` elsewhere would disprove this.
Related reports: none found. Searched Tamdoma/tamdoma-framework, state all, limit 8-30: own reports since 2026-10-21, "parseFrontmatter quote", "site-dist frontmatter", "yaml single quote", "apostrophe doubled".

## Agent findings

Shared opening map: ../satellite-binding-seed/slots/map-merged.md, sections "#381 rubric vs hero scrim", "#382 phone menu toggle over brand", "#383 YAML front matter" and "Renderer release shape (#382, #383)". Rebuttals: ../satellite-binding-seed/slots/map-rebuttal-B.md, ../satellite-binding-seed/slots/map-rebuttal-C.md.

- Real on main 3eb24abf6. #381: `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` P1 "Text over photos" fails a translucent scrim or non-pair classes, while renderer 1.10.3 and 1.11.0 emit `hero-band-card hero-scrim` (`templates/styles.ts` `.hero-scrim rgba(0,0,0,.65)`, `render-page.ts`), pinned by `check-colour-allowlist.ts` `isHeroScrimRgba` and `hero-photo.test.ts`. The rubric is a model-facing input of the opus rendered-review stage (`prepare-rendered-review.ts`, `run-fixtures.ts` pins), so recordings that carry it need a re-record under an operator-approved grant. (A,B,C)
- #382: `styles.ts` phone query makes `.site-menu[open]` fixed `inset:0` z-60 with the summary first and no backing on the toggle row. 1.10.1 to 1.11.0. `phone-chrome.test.ts` checks links vs toggle and closed brand fit only. (A,B,C)
- #383: `site-dist.ts` `parseFrontmatter` strips one quote pair and never unescapes. js-yaml `dump` emits `'A reader''s checklist: license.'` (A ran it). Correction to the map: `site-dist.ts` imports only `dump as dumpYaml`, so a `load` fix adds the import. Bundled in every frozen `render.js`. (A, inspected)
- Renderer: `RENDERER_VERSION = "1.11.0"` in `render-sites.ts`. Leaf renderer-pair-release (implement) freezes the next version, so a renderer leaf here is blocked-by it. (A,B,C)
- Map split (A's autopilot pick, C dissents): #381, #382 and #383 in one chart. The rubric leaf has no renderer change. One renderer release leaf takes #382 and #383 with one freeze (precedent `issues/chart/satellite-renderer-1-10-3`). C prefers two leaves sharing one freeze and #381 as its own chart.
- Rebuttal points to carry (B): a renderer-defect repair route for #381 is adjacent scope. (C): removing the #381 veto and naming `.hero-scrim` are not equal, since the scrim has a roughly 7:1 worst-case bound.
