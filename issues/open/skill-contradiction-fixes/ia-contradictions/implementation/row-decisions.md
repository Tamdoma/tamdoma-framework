# Row decisions: arch-create-ia (U3 second-agent output)

Second agent (plan D2, D4, D5, D8). Inputs: `implementation/scan-record.md` (U1), `implementation/judge-picks.md` (U2 judge). Every cited line opened and re-verified against the worktree at base commit `e612d10ee`. Both quoted sides read for every no-evidence row. Nothing under `.claude/` modified. Feeds U4.

Scope applied: `.claude/skills/arch-create-ia/` only. Excluded lines (D7): SKILL.md `description:`, `kit/contracts.md` "pageType Values" block (lines ~132-150), the pageType column of the five `kit/architecture-template-*.md` files. `ponytail.md` (named read-first) does not exist in checkout or worktree — same gap U1 recorded.

## Verdict table

| Row | Blind | Final class | Chosen side / outcome | Basis |
|-----|-------|-------------|-----------------------|-------|
| C1 | R13 | true | SECONDARY (ship/returns) | judge pick B, accepted |
| C2 | R2 | true | 2,000-5,000 (subroutine) | judge pick A, accepted |
| C3 | R9 | true | TYPE=CUSTOM | judge pick A, accepted; count recorded |
| C4 | R10 | true | TYPE=HOME | evidenced (reader) + judge pick B agreed |
| C5 | R1 | true | Step 2 | judge pick B, accepted |
| C6 | R17 | true | product-catalog bands (<50 flat / 50-500 cat / 500+ subcat) | judge pick A, accepted |
| C7 | R24 | unsure | no fix | proposer unsure confirmed; judge pick A recorded, not binding |
| C8 | R5 | true | "Sign Up/Get Started (CTA button)" | judge pick B, accepted; count rule applied (below) |
| S1 | R14 | true | rel=next/prev no longer a Google signal | dated Google quote confirmed (below) + judge pick B agreed |
| S2 | R15 | true | no "duplicate content penalty" | dated Google quote confirmed (below) + judge pick B agreed |
| C10 | R26 | seed | pageType forms — L2's leaf | blocked lines only; not fixed here |
| F1 | R7 | unsure | no fix | heuristic order, both resolve hybrids on primary revenue |
| F2 | R4 | unsure | no fix | near-identical label + detection heuristic |
| F3 | R23 | look-alike | no fix | placement detail, same items |
| F4 | R3 | look-alike | no fix | per-model detection heuristics, not output ordering |
| F5 | R12 | true | flag-conditional (commerce-pages) | judge pick B, accepted; SKILL.md:207 input list corroborates |
| F6 | R22 | true | trailing slash | judge pick B, accepted; contracts.md:99 slug rules + universal convention |
| F7 | R16 | true | "-" keyword cells for FUNCTIONAL/SECONDARY | judge pick B, accepted |
| F8 | R20 | unsure | no fix | 5-7 row scoped to enterprise — reads as refinement |
| F9 | R21 | unsure | no fix | "start 3-5, expand" vs "map 4-8" reads as phases |
| F10 | R18 | unsure | no fix | "Recommended" vs "or minimal SEO" — strictness judgment call |
| F11 | R19 | unsure | no fix | conditional contract produces all observed rows |
| F12 | R11 | look-alike | no fix | addon floor (10+ catalog-wide spawn) vs catalog per-category floor (3) — different scopes |
| F13 | R27 | true | narrow use-when to national | evidenced (dispatch contract) + judge pick B agreed |
| F14 | R6 | look-alike | no fix | flag semantics consistent; addon load-condition scoped LOCAL/NATIONAL |
| F15 | R25 | true | 3-segment national convention | judge pick B, accepted; file's own checklist self-contradicts its example |
| F16 | R8 | true | emoji follows TYPE legend (📂=CUSTOM) | judge pick A, accepted; consistent with C3 outcome |

## Typed rejections

None. Zero judge picks rejected. Count rule (AC 3) applied to C8 as a tie check even though the pick was accepted; numbers below.

## Evidenced rows and judge score

Evidenced rows: S1, S2 (dated source), C4 (consumer `dev-build-astro/subroutines/phases/page-assembly.md:133` maps `HOME` → `src/pages/index.astro`; :173 and `whole-skill-default.md:1033` iterate HOME/CUSTOM/SECONDARY as distinct types — TYPE=HOME is a confirmed same-field consumer), F13 (dispatch contract `SKILL.md:164-179` routes ecommerce without content-hub — a consumer of the use-when claim).

**Judge score: 4/4** — judge's blind pick agrees with the evidenced side on every evidenced row.

## AC 4 — dated Google source quotes (verbatim, fetched 2026-10-05 by this agent via curl -sL)

### S1 — pagination guidance page

Source: `https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading` — "Last updated 2025-12-10 UTC." (verbatim date string from page footer)

Verbatim quote:

> In the past, Google used <link rel="next" href="..."> and <link rel="prev" href="..."> to identify next page and previous page relationships. Google no longer uses these tags, although these links may still be used by other search engines.

The canonicalization page (`.../consolidate-duplicate-urls`, "Last updated 2026-07-10 UTC") was fetched first and contains no rel=next/prev text; the pagination guidance page is the dated source and confirms the retirement. `libraries/ecommerce-ia-guide.md:227` "Signal page sequence to search engines" is stale. Row is fixable.

### S2 — SEO Starter Guide

Source: `https://developers.google.com/search/docs/fundamentals/seo-starter-guide` — "Last updated 2025-12-10 UTC." (verbatim date string from page footer)

Verbatim quote ("Reduce duplicate content" section):

> Some websites show the same content under different URLs, which is called duplicate content. Search engines choose a single URL (the canonical URL) to show users, per piece of content. Having duplicate content on your site is not a violation of our spam policies, but it can be a bad user experience and search engines might waste crawling resources on URLs that you don't even care about.

No "penalty" exists — duplicate content is not a spam-policy violation; Google canonicalizes. `libraries/product-page-guide.md:21` "(duplicate content penalty)" is wrong as stated. Row is fixable.

## AC 3 — count rule

Applied on C8 (the row closest to a real tie: canonical ordering file vs operative process file + detection heuristic).

- Side A "Contact/Sign Up": 1 occurrence in injected set (contracts.md:88).
- Side B "Sign Up/Get Started" / "Get Started" final CTA: 2 occurrences (process-national.md:121; business-model.md:45 "Get Started" with no Contact).
- Result: B wins 2–1 (exact-match count is 1–1, judge pick stands either way). Outcome: B.

No rejected-as-real-tie rows; no other counts needed.

## Per-true-row fix spec (for U4; every in-scope occurrence listed)

### C1 — policy pages FUNCTIONAL → SECONDARY — `k4-policy: C1 policy pages TYPE SECONDARY`

- `subroutines/mapping/commerce-pages.md:49` — `| Shipping Policy | `/shipping/` | FUNCTIONAL |` → SECONDARY
- `subroutines/mapping/commerce-pages.md:50` — `| Returns Policy | `/returns/` | FUNCTIONAL |` → SECONDARY
- `subroutines/mapping/commerce-pages.md:73` — "All functional commerce pages use the FUNCTIONAL template type, marked with the FUNCTIONAL emoji." — reword so policy pages are excluded (e.g. scope the line to cart/checkout/account/wishlist/order-tracking).
- `subroutines/mapping/commerce-pages.md:91` — checklist "- [ ] All pages assigned FUNCTIONAL type" — scope to functional pages only (shipping/returns are SECONDARY).

No other occurrence changes needed; every other file already says SECONDARY.

### C2 — pillar word count → 2,000-5,000 — `k4-policy: C2 pillar length`

- `libraries/content-hub-guide.md:36` — `| **Word count** | 2,000 – 4,000 words |` → `2,000 – 5,000 words`.

(Subroutine `subroutines/mapping/content-hub.md:26` keeps "2,000-5,000".)

### C3 — About TYPE → CUSTOM — `k4-policy: C3 about type CUSTOM`

TYPE-column side chosen: CUSTOM. In-scope changes:

- `kit/architecture-template-b2b.md:51` — About row TYPE SECONDARY→CUSTOM and emoji 📄→📂 (emoji follows TYPE per legend). pageType cell untouched (L2).
- `kit/architecture-template-b2c.md:48` — same change.
- `kit/architecture-template-ecommerce.md:58` — same change.
- `kit/contracts.md:22` — remove "about" from "(privacy, terms, about, contact)".
- `kit/contracts.md:33` — remove "about" from "(about, contact, privacy, terms, careers)".
- `kit/contracts.md:47` — remove "about" from "(about, contact, privacy, terms, returns, shipping)".
- `subroutines/output/site-tree-diagram.md:44` — legend "All — about, contact, privacy, terms" → drop "about".

pageType cells on the three template rows stay SECONDARY for L2 — recorded limitation. "Contact" stays in SECONDARY descriptions: it is genuinely mixed (F11 conditional rule), only "about" is contradicted. F16 carries the site-tree emoji fixes for already-CUSTOM rows.

### C4 — Home TYPE stays HOME — `fix(arch-create-ia): C4 home type HOME`

- `kit/process-local.md:35` — remove "Home, " from the CUSTOM list (5 items).
- `kit/process-local.md:85` — same.
- `kit/process-national.md:60` — same.
- `kit/process-national.md:103` — same.
- `kit/process-ecommerce.md:88` — same.

Evidence: `dev-build-astro/subroutines/phases/page-assembly.md:133` (`HOME` → dedicated `src/pages/index.astro`); checklists `process-local.md:143`, `site-tree-diagram.md:169` ("HOME type (not CUSTOM)"); contracts.md:15,28,39; all five templates + four site-tree examples already show HOME.

### C5 — business-type invocation → Step 2 — `k4-policy: C5 business-type step 2`

- `subroutines/detection/business-type.md:9` — "Invoke during Step 1 of arch-create-ia." → Step 2 (match sibling phrasing: business-model "Invoke after detection/business-scope returns scope = NATIONAL"; business-type = "…returns scope = LOCAL").
- `SKILL.md:204` — use-when cell "Invoke during Step 1 of arch-create-ia." → same Step 2 phrasing.

Evidence: `SKILL.md:267` Step 2 heading "Detect Scope and Route" with `SKILL.md:283` LOCAL → detection/business-type; Step 1 (`SKILL.md:261`) is Input Validation.

### C6 — ecommerce-ia-guide depth table → product-catalog bands — `k4-policy: C6 catalog depth bands`

- `libraries/ecommerce-ia-guide.md:26-32` — replace the 5-row depth table with the subroutine's 3 bands: `< 50 | 1 level (flat listing)`, `50 – 500 | departments → categories → products`, `500+ | departments → categories → subcategories → products`. The "2,000+ faceted navigation" guidance may be kept as a note outside the band table if desired (it is supplementary, not a band).

Source of truth: `subroutines/mapping/product-catalog.md:25-29` + `kit/process-ecommerce.md:44-47` (operative pair agree).

### C8 — B2C nav last item → "Sign Up/Get Started (CTA button)" — `k4-policy: C8 b2c nav last item`

- `kit/contracts.md:88` — `… → 6. Contact/Sign Up` → `… → 6. Sign Up/Get Started` (CTA-button treatment per `process-national.md:121`).

Corroborated by `business-model.md:45` B2C nav heuristic (Get Started, no Contact).

### S1 — rel=next/prev stale claim — `fix(arch-create-ia): S1 rel next prev retired`

- `libraries/ecommerce-ia-guide.md:227` — `| `rel="next"` and `rel="prev"` | Signal page sequence to search engines |` → drop the row or reword to "rel=next/prev is ignored by Google (retired signal); other engines may still read it".
- `libraries/ecommerce-ia-guide.md:237-238` — remove the "(rel="prev" to page N)" annotations; keep the pagination URL pattern itself (still valid practice per the same page).

Seed flag: out-of-scope occurrences (`test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190`, `workspaces/website/blueprints/ecommerce-website.md:691,1033`) are L5's — not touched.

### S2 — "duplicate content penalty" — `fix(arch-create-ia): S2 duplicate content wording`

- `libraries/product-page-guide.md:21` — `| **Unique content** | Do NOT copy manufacturer descriptions (duplicate content penalty) |` → replace "(duplicate content penalty)" with the confirmed fact, e.g. "(Google canonicalizes duplicates — not a penalty)".

### F5 — account/orders/wishlist flag-gated — `k4-policy: F5 conditional functional pages`

- `kit/process-ecommerce.md:62-67` — annotate the unconditional list: `/account/`, `/account/orders/`, `/account/wishlist/` get "(when has_accounts/has_wishlist = true)" conditions; `/cart/`, `/checkout/`, `/order-tracking/` remain unconditional (matching commerce-pages.md:36-41).

### F6 — trailing slash on location-page-guide URLs — `k4-policy: F6 trailing slash`

- `libraries/location-page-guide.md:42` — `/locations/{city-slug}` → `/locations/{city-slug}/`
- `libraries/location-page-guide.md:45-47` — `/locations/summit-nj`, `/locations/chatham-nj`, `/locations/morristown-nj` → trailing slash each
- `libraries/location-page-guide.md:53` — `/services/{service}/{city}` → `/services/{service}/{city}/`
- `libraries/location-page-guide.md:55` — `/services/botox/summit-nj` → `/services/botox/summit-nj/`

Convention: `contracts.md:99` ✓ examples carry the slash; `url-design.md:25-38`, all templates, all site-tree examples, `plb-locations.md:72-74` all slash-terminated.

### F7 — narrow "every page has a target keyword" — `k4-policy: F7 keyword scope`

- `kit/quickref.md:68` — "Every page has a target keyword and assigned template type" → scope to content pages (FUNCTIONAL/SECONDARY pages may carry "-"), matching `process-ecommerce.md:104` and universal "-" usage.

### F13 — content-hub use-when → national only — `fix(arch-create-ia): F13 content-hub scope claim`

- `subroutines/mapping/content-hub.md:9` — "Invoke for any national or ecommerce scope business…" → drop "or ecommerce".
- `SKILL.md:207` (mapping/content-hub use-when cell) — same claim, same fix.

Evidence: `SKILL.md:164-179` routes — ecommerce dispatches buying-guides, never content-hub; `contracts.md:39-47` ecommerce registry has no RESOURCE type that content-hub assigns (:104-105).

### F15 — solution sub-page depth → national 3-segment convention — `k4-policy: F15 solution depth`

- `subroutines/mapping/solution-hierarchy.md:56` — "Keep depth to max 2 levels (solution > feature)" → clarify it counts page levels, and/or align to the URL reality.
- `subroutines/mapping/solution-hierarchy.md:111` — "- [ ] Max URL depth of 2 levels maintained" → the file's own example (:59-62) emits `/solutions/campaign-analytics/attribution/` (3 segments), matching `process-national.md:133` "sub-solution (3 levels)" and `contracts.md:73` national standard 3 — fix the checklist line to the 3-segment reality.

### F16 — 📄→📂 on CUSTOM About/Contact site-tree rows — `k4-policy: F16 emoji matches type`

- `subroutines/output/site-tree-diagram.md:64` — About row 📄→📂
- `subroutines/output/site-tree-diagram.md:65` — Contact row 📄→📂 (CUSTOM local contact)
- `subroutines/output/site-tree-diagram.md:80-81` — same two rows
- `subroutines/output/site-tree-diagram.md:103` — About row 📄→📂 (:104 Contact is SECONDARY — 📄 correct)
- `subroutines/output/site-tree-diagram.md:128` — About row 📄→📂

Legend contract: `contracts.md:54,66` + `site-tree-diagram.md:32,44` — 📂=CUSTOM, 📄=SECONDARY. Emoji changes on the three template rows ride in C3's commit (same edit as the TYPE change); this row's commit is site-tree only.

## Look-alike / unsure / seed rows (no file changes)

- C7 (unsure): judge picked A (contracts/url-design contract); second agent keeps unsure — "3-5 levels" and `max_depth: 5` read consistently with "standard 3, exception to 5" (same pattern as national `max_depth: 4` = its ceiling). Judge pick recorded, not binding.
- F1 (unsure): judge picked B. Detection check order is heuristic sequencing; both sides resolve hybrids on primary revenue (`business-scope.md:90` region, quickref step 1 condition).
- F2 (unsure): judge picked B ("Contact/Request Demo (CTA button)"). Near-identical label; "Company vs About" at position 6 is a detection heuristic, not an output rule.
- F3 (look-alike): same items; B adds placement tier.
- F4 (look-alike): per-model detection heuristics; judge picked A but class stands.
- F8 (unsure): 5-7 enterprise row is a scoped refinement of "3-5 for most businesses".
- F9 (unsure): "start 3-5 expand" vs "map 4-8" reads as phases.
- F10 (unsure): "Recommended noindex" vs "noindex or minimal SEO" — strictness call with no deciding evidence; B subsumes A.
- F11 (unsure): conditional contract produces every observed row; no contradicting instance.
- F12 (look-alike): addon spawn threshold vs per-category content floor — different scopes.
- F14 (look-alike): flag value consistent; addon load condition already scoped LOCAL/NATIONAL.
- C10 (seed): all lowercase `*-page` occurrences are inside D7-excluded lines (contracts pageType Values block + template pageType columns) — pagetype-forms leaf's. Recorded for completeness.

## Checks run (base e612d10ee)

- `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — contracts: ok (pre-existing malformed outputs_written warnings in test-audit-backlink-portfolio, unrelated).
- `bun run skills:scan` — arch-create-ia: COMPLIANT; summary compliant=92 failures=0.

## Known limitations

- ponytail.md absent (named in all three briefs' read-first) — recorded, nothing blocked.
- C3's fix leaves template pageType cells SECONDARY while TYPE becomes CUSTOM — the mismatch is L2's owned territory (D7); flagged so U4 does not "fix" it.
- S1's out-of-scope occurrences list for L5 unchanged from U1.
- C7 kept unsure: both readings internally consistent; the count rule was not needed.
