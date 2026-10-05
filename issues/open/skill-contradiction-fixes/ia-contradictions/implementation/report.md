# Implementation report: ia-contradictions

Base `e612d10ee07104ad28aa51abe8a1a6520b4dad76` → head `e2a87e2e7` on branch `ia-contradictions`. 15 commits, one per fixed row, all inside `.claude/skills/arch-create-ia/`. No test, fixture or code file touched; all fixes are prose/template edits.

## Done-criteria

### 1. Scan record

`implementation/scan-record.md` (folded below) covers all 35 markdown/kit files of `.claude/skills/arch-create-ia/`: 27 candidates, each quoting both sides verbatim with file:line, class (true / look-alike / unsure / seed), proposed side and evidence. `implementation/row-decisions.md` (folded below) holds the deciding evidence per true row, the accepting second agent (U3 worker, transcript `~/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-ia-contradictions-u3--/2026-10-05T17-29-40-562Z_01a10d1d-35d2-75c2-ba27-3420c26f6d58.jsonl`), and the judge's blind score on evidenced rows: **4/4** (S1, S2, C4, F13). Zero typed rejections; count rule applied to C8 (2–1). Judge picks in `implementation/judge-picks.md` (U2 worker). Miss-rate: sweep re-found 10/10 defined known rows.

### 2. Every true row fixed in its own commit

`git log --oneline e612d10ee..HEAD`:

```
e2a87e2e7 k4-policy: F16 emoji matches type
9bbd87bac k4-policy: F15 solution depth
06f27d402 fix(arch-create-ia): F13 content-hub scope claim
ddd78e617 k4-policy: F7 keyword scope
299faf7d3 k4-policy: F6 trailing slash
847eadff7 k4-policy: F5 conditional functional pages
477dd688a fix(arch-create-ia): S2 duplicate content wording
93a568756 fix(arch-create-ia): S1 rel next prev retired
cf4cd5d5b k4-policy: C8 b2c nav last item
9440794b5 k4-policy: C6 catalog depth bands
601bca51d k4-policy: C5 business-type step 2
10269ee3b fix(arch-create-ia): C4 home type HOME
60e8e6799 k4-policy: C3 about type CUSTOM
03fdb9efd k4-policy: C2 pillar length
c741c4335 k4-policy: C1 policy pages TYPE SECONDARY
```

Losing-side greps in the skill at head return zero hits for: `2,000 – 4,000`, `duplicate content penalty`, `Step 1 of arch-create-ia`, `Signal page sequence`, `rel="prev" to page`, FUNCTIONAL shipping/returns rows, `📄 About`, `terms, about` in SECONDARY descriptions, `national or ecommerce scope` (content-hub use-when). Noted residual: `kit/process-national.md:103` retains "Contact/Sign Up" inside the B2C CUSTOM **page** list — the C8 row named the nav ordering (`contracts.md:88`) and `process-national.md:121`; the page-list token is adjacent text the row did not name, recorded here rather than silently widened.

### 3. Look-alike / unsure / outside rows change no file

`git diff --name-only e612d10ee..HEAD` ⊆ `.claude/skills/arch-create-ia/` (verified; zero outside paths). Unfixed rows (C7, F1-F4, F8-F12, F14 = unsure/look-alike; C10 = seed to pagetype-forms; S1's `test-audit-technical-seo` + blueprint lines = seed to stale-and-math-facts) are listed with classes in `row-decisions.md` and were not touched.

### 4. S1 / S2 fixed only with confirmed dated quotes

Both fetched and confirmed verbatim by the second agent before the fix commits exist (quotes in `row-decisions.md` §AC 4):

- S1 — `developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading`, "Last updated 2025-12-10 UTC": *"In the past, Google used `<link rel="next" href="...">` and `<link rel="prev" href="...">` to identify next page and previous page relationships. Google no longer uses these tags, although these links may still be used by other search engines."*
- S2 — SEO Starter Guide, "Last updated 2025-12-10 UTC": *"Having duplicate content on your site is not a violation of our spam policies…"*

## Checks (base vs head, all in lane worktree)

| Command | Base | Head | Wall |
|---------|------|------|------|
| `bun install` | 599 pkgs ok | (present) | seconds |
| `bun run hooks:parity` | exit 0, 17 pass | exit 0, 17 pass | seconds |
| `bun run contracts:verify` | exit 0, contracts ok | exit 0, contracts ok | seconds |
| `bun run hooks:selftest` | exit 0 | exit 0, 2196 pass / 0 fail / 146 files | 117.21s (minutes) |
| `bun run skills:scan` | exit 0, compliant=92 failures=0 | exit 0, compliant=92 failures=0 | seconds |

Logs: `$TMPDIR/base-checks.log`, `$TMPDIR/head-checks.log` (`/tmp/akrogon-1000/ia-contradictions-421d6fe8fb7f/`). Pre-existing `contracts:verify` warnings on `test-audit-backlink-portfolio` `outputs_written` identical at base and head — not this leaf's. No check got worse than base.

## Changed files and reasons

All under `.claude/skills/arch-create-ia/`, one row per commit: `commerce-pages.md` (C1), `content-hub-guide.md` (C2), `architecture-template-{b2b,b2c,ecommerce}.md` + `contracts.md` + `site-tree-diagram.md` (C3), `process-{local,national,ecommerce}.md` (C4), `business-type.md` + `SKILL.md` (C5), `ecommerce-ia-guide.md` (C6, S1), `contracts.md` (C8), `product-page-guide.md` (S2), `process-ecommerce.md` (F5), `location-page-guide.md` (F6), `quickref.md` (F7), `content-hub.md` + `SKILL.md` (F13), `solution-hierarchy.md` (F15), `site-tree-diagram.md` (F16).

Doc impact: the fixed skill files are the affected docs; no agent or human doc outside the skill is affected. Byte-stable surface changed: template/example rows carrying the losing side (site-tree-diagram rows, architecture-template TYPE cells) — each change is the row's named replacement only; parsers of that text are covered by the four green checks above.

## K11 / dead-text record

No unused-looking text was removed. Uncertain rows (unsure class) retained verbatim; C7 kept both depth statements as recorded unsure.

## Known limitations

- `ponytail.md` named in briefs' read-first does not exist in the checkout; all four workers recorded the gap, nothing blocked.
- C3 leaves template pageType cells `SECONDARY` under `CUSTOM` TYPE — owned by pagetype-forms (locked exclusion D7).
- `process-national.md:103` residual noted above.
- S1 out-of-scope occurrences (`test-audit-technical-seo/.../ecommerce-seo-validation.md:190`, `workspaces/website/blueprints/ecommerce-website.md:691,1033`) recorded as seeds for stale-and-math-facts; C10 for pagetype-forms.
- Chart items "audit F14, F23, F29, F30" have no definitions in provided sources — recorded, unlocatable, no rows created.
- Chart note claimed live templates put About on SECONDARY with 📄; live state was mixed — resolved CUSTOM against `contracts.md` SECONDARY description losing "about" and the judge+second-agent record.

## Unverified criteria

None — all four done-criteria carry the evidence above; no credential or operator input was required.

---

## Appendix A — scan-record.md (verbatim)
# Scan record: arch-create-ia (U1 proposer output)

Scanner role: proposer only. Nothing under `.claude/` was read for editing and nothing was modified. Base commit `e612d10ee`.

## Miss-rate line

The blind value-sweep of all 35 files independently re-found every defined known row: C1, C2, C3, C4, C5, C6, C7, C8, S1 (both in-scope lines), S2 — 10/10. Known-but-undefined items: the chart's "audit F14, F23, F29, F30" carry no definitions in the provided sources and could not be located; "detection order (quickref vs business-scope)" was re-found as F1 below. Chart row C10 surfaced in the sweep and is recorded flagged seed/blocked.

## Scan surface (35 files)

1. `SKILL.md`
2. `kit/architecture-template-b2b.md`
3. `kit/architecture-template-b2c.md`
4. `kit/architecture-template-ecommerce.md`
5. `kit/architecture-template-physical-location-business.md`
6. `kit/architecture-template-service-area-business.md`
7. `kit/contracts.md`
8. `kit/process-ecommerce-addon.md`
9. `kit/process-ecommerce.md`
10. `kit/process-local.md`
11. `kit/process-national.md`
12. `kit/quickref.md`
13. `libraries/content-hub-guide.md`
14. `libraries/ecommerce-ia-guide.md`
15. `libraries/geo-hierarchy-guide.md`
16. `libraries/industry-page-guide.md`
17. `libraries/location-page-guide.md`
18. `libraries/national-keyword-guide.md`
19. `libraries/product-page-guide.md`
20. `scripts/.gitkeep` (empty, 0 bytes)
21. `subroutines/detection/business-model.md`
22. `subroutines/detection/business-scope.md`
23. `subroutines/detection/business-type.md`
24. `subroutines/detection/ecommerce-model.md`
25. `subroutines/mapping/buying-guides.md`
26. `subroutines/mapping/commerce-pages.md`
27. `subroutines/mapping/content-hub.md`
28. `subroutines/mapping/industry-verticals.md`
29. `subroutines/mapping/plb-locations.md`
30. `subroutines/mapping/product-catalog.md`
31. `subroutines/mapping/sab-service-areas.md`
32. `subroutines/mapping/solution-hierarchy.md`
33. `subroutines/output/site-tree-diagram.md`
34. `subroutines/structure/url-design.md`
35. `subroutines/targeted/apply-change.md`

Read-first note: `ponytail.md`, named in all three sub-briefs, does not exist anywhere in the checkout or worktree (`find -name ponytail.md` returns nothing). Recorded as a gap; nothing else blocked.

Blind-file ID map (R-ids are used in `candidates-blind.md`, grouped by file area in no significant order; the judge never sees this file): R1=C5, R2=C2, R3=F4, R4=F2, R5=C8, R6=F14, R7=F1, R8=F16, R9=C3, R10=C4, R11=F12, R12=F5, R13=C1, R14=S1, R15=S2, R16=F7, R17=C6, R18=F10, R19=F11, R20=F8, R21=F9, R22=F6, R23=F3, R24=C7, R25=F15, R26=C10, R27=F13.

---

## Known rows

### C1 — Policy pages TYPE: FUNCTIONAL vs SECONDARY

- Side A (FUNCTIONAL): `subroutines/mapping/commerce-pages.md:49` `| Shipping Policy | `/shipping/` | FUNCTIONAL | Shipping rates, delivery times, methods |`; :50 `| Returns Policy | `/returns/` | FUNCTIONAL | Return window, process, refund policy |`; :73 `All functional commerce pages use the FUNCTIONAL template type, marked with the FUNCTIONAL emoji.`
- Side B (SECONDARY): `kit/process-ecommerce.md:70-71` `- `/shipping/` — Shipping information (SECONDARY)` / `- `/returns/` — Returns & exchanges policy (SECONDARY)`; :95 `- **SECONDARY** (📄): Privacy, terms, shipping, returns, FAQ`; `kit/contracts.md:47` `| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, returns, shipping) |`; `kit/architecture-template-ecommerce.md:60-61` `├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | "shipping policy"` / `├── 📄 Returns | /returns/ | SECONDARY | SECONDARY | "returns policy"`; `subroutines/output/site-tree-diagram.md:129-130` same SECONDARY cells; `kit/process-ecommerce-addon.md:30,78-79` `📄 SECONDARY`.
- Class: **true**. Proposed side: SECONDARY. Evidence (internal, no code/test): `kit/contracts.md:46-47` defines FUNCTIONAL's enumeration as "cart, checkout, account, wishlist, order tracking" and puts "returns, shipping" under SECONDARY in the same table; `SKILL.md:291` names contracts.md the registry for "template type registry, emoji legend, URL depth rules". Four of six other occurrences agree. No hard evidence (code/test/consumer/dated source) — no-evidence row for the judge.

### C2 — Pillar word count 2,000-5,000 vs 2,000-4,000

- Side A: `subroutines/mapping/content-hub.md:26` `- Pillar pages are comprehensive, long-form guides (2,000-5,000 words)`
- Side B: `libraries/content-hub-guide.md:36` `| **Word count** | 2,000 – 4,000 words |`
- Class: **true**. No-evidence row for the judge. Proposed side: 2,000–4,000 — the library file is the detailed reference the subroutine defers to (`kit/quickref.md:95` loads it for "pillar-spoke design"), and its value sits in a dedicated attribute table.

### C3 — About page TYPE/pageType: CUSTOM vs SECONDARY (re-classed against live files)

TYPE column:
- Side CUSTOM: `kit/architecture-template-physical-location-business.md:41` `├── 📂 About | /about/ | CUSTOM | CUSTOM | -`; `kit/architecture-template-service-area-business.md:43` `├── 📂 About | /about/ | CUSTOM | CUSTOM | -`; `subroutines/output/site-tree-diagram.md:64,80,103,128` `├── 📄 About | /about/ | CUSTOM | CUSTOM | "about us"` (×4); `kit/process-local.md:35` `- **CUSTOM**: Home, Locations hub, Services hub, About, Contact (5-7 max; exception: if `category_hub_pages = true`, category hubs also count as CUSTOM and may exceed 7)`; `kit/process-local.md:85`, `kit/process-national.md:60`, `kit/process-national.md:103`, `kit/process-ecommerce.md:88` (same About-in-CUSTOM pattern).
- Side SECONDARY: `kit/architecture-template-b2b.md:51` `├── 📄 About | /about/ | SECONDARY | SECONDARY | "about [company]"`; `kit/architecture-template-b2c.md:48` `├── 📄 About | /about/ | SECONDARY | SECONDARY | "about [company]"`; `kit/architecture-template-ecommerce.md:58` `├── 📄 About | /about/ | SECONDARY | SECONDARY | "about [brand]"`; `kit/contracts.md:22` `| SECONDARY | 📄 | Utility pages (privacy, terms, about, contact) |`; `kit/contracts.md:33` `| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, careers) |`; `kit/contracts.md:47` `| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, returns, shipping) |`; `subroutines/output/site-tree-diagram.md:44` `| 📄 | SECONDARY | All — about, contact, privacy, terms |`.

pageType column (same row, flagged: pageType cells of the five templates are another leaf's exclusion — blocked lines noted, not counted as fixable here):
- Side CUSTOM: `kit/contracts.md:143` `| About page | `CUSTOM` |`; `SKILL.md:306` `| About page | `CUSTOM` |`; local templates' pageType cells (`...:41`, `...:43` above) and site-tree pageType cells.
- Side SECONDARY: `kit/architecture-template-b2b.md:51`, `kit/architecture-template-b2c.md:48`, `kit/architecture-template-ecommerce.md:58` (pageType column — blocked lines per D7).

- Class: **true** on both columns. The chart note ("templates use SECONDARY") is only half-right: two local templates + all four site-tree examples + all five process lists use CUSTOM TYPE, while three national/ecommerce templates + three contracts registry descriptions + the site-tree legend description use SECONDARY.
- Proposed side: TYPE = SECONDARY (the contracts registry is the definition of the TYPE vocabulary and makes the 📄 emoji consistent everywhere); pageType = CUSTOM (stated rule `contracts.md:143`, `SKILL.md:306`; template pageType cells are examples breaking the stated rule — judge's contract-over-example consideration, and those cells are blocked lines anyway). No hard evidence — judge decides.

### C4 — Home TYPE: CUSTOM vs HOME (re-classed; TYPE and pageType are separate columns)

- Side CUSTOM: `kit/process-local.md:35` `- **CUSTOM**: Home, Locations hub, Services hub, About, Contact (5-7 max; exception: ...)`; `kit/process-local.md:85` `- **CUSTOM**: Home, Service Areas hub, Services hub, About, Contact (5-7 max; ...)`; `kit/process-national.md:60` `- **CUSTOM**: Home, Solutions hub, Industries hub, Resources hub, Pricing, About, Contact/Demo (7-10 pages)`; `kit/process-national.md:103` `- **CUSTOM**: Home, Features/Products hub, Pricing, Blog hub, About, Contact/Sign Up`; `kit/process-ecommerce.md:88` `- **CUSTOM**: Home, Shop hub, Guides hub, About, Contact (5-8 pages)`.
- Side HOME: `kit/process-local.md:143` `- [ ] Home page uses 🏠 with HOME type (not CUSTOM)`; `subroutines/output/site-tree-diagram.md:169` `- [ ] Home page uses 🏠 with HOME type`; `kit/contracts.md:15` `| HOME | 🏠 | Root page ("/") |` (also :28, :39 for national/ecommerce); all five templates' home row `🏠 Home | / | HOME | CUSTOM | "[primary keyword]"` (TYPE=HOME, pageType=CUSTOM) — `...plb.md:35`, `...sab.md:37`, `...b2b.md:37`, `...b2c.md:36`, `...ecommerce.md:41`; site-tree examples `:57,73,89,112`.
- Class: **true**, with caveat. TYPE and pageType are separate columns (5-column format `contracts.md:130`), so the "Assign Template Types" lists are ambiguous: read as TYPE lists they contradict HOME (checklist explicitly says "not CUSTOM"); read as pageType lists they agree with `contracts.md:142`/`SKILL.md:305` ("Homepage | CUSTOM") — but then Home would get no TYPE assignment in the very step named for TYPEs, and the checklist's "(not CUSTOM)" phrasing shows the author of the checklist read them as TYPE lists. Proposed side: HOME TYPE. If the judge reads the lists as pageType lists the row reclasses to look-alike.

### C5 — business-type invocation step: "Step 1" vs Step 2

- Side A: `subroutines/detection/business-type.md:9` `Invoke during Step 1 of arch-create-ia.` (mirrored in `SKILL.md:204` use-when cell: `Invoke during Step 1 of arch-create-ia.`)
- Side B: `SKILL.md:267` `### Step 2: Detect Scope and Route` with `SKILL.md:283` `   - LOCAL → `detection/business-type` (PLB vs SAB)`; `kit/process-local.md:12` `Before starting, determine the business type using `subroutines/detection/business-type.md`.`
- Class: **true**. Proposed side: Step 2 — SKILL.md's process section numbers detection under Step 2 ("Detect Scope and Route"); Step 1 is Input Validation (`SKILL.md:261`). Minor defense of side A: business-type is the first subroutine of the default route (`SKILL.md:159`), so "Step 1" may colloquially mean "first dispatched step". No hard evidence — judge decides.

### C6 — E-commerce catalog depth bands differ (re-classed)

- Side A (`subroutines/mapping/product-catalog.md:25-29`): `| < 50 | **Flat** | Products listed directly, minimal categorization |` / `| 50 – 500 | **Categories** | Departments → Categories → Products |` / `| 500+ | **Subcategories** | Departments → Categories → Subcategories → Products |` — mirrored by `kit/process-ecommerce.md:44-47` (`< 50 products: flat`, `50-500: hierarchical under category`, `500+: hierarchical with subcategories`).
- Side B (`libraries/ecommerce-ia-guide.md:26-32`): `| < 50 products | 1 level (flat listing) |` / `| 50 – 200 | 2 levels (department → product) |` / `| 200 – 500 | 2-3 levels (department → category → product) |` / `| 500 – 2,000 | 3 levels (department → category → subcategory → product) |` / `| 2,000+ | 3-4 levels (consider faceted navigation for further filtering) |`.
- Class: **true**. The tables describe the same thing — taxonomy depth by catalog size — with different band edges (50-500 → Categories+Product vs 50-200 → 2 levels, 200-500 → 2-3). A 100-product catalog: 3 taxonomy nodes under A, 2 under B. Related inside side B: its rows label dept→cat→subcat→product "3 levels" while counting four nodes. Proposed side: A — the executing ECOM-1 subroutine and its process kit agree with each other. No hard evidence — judge decides.

### C7 — E-commerce max URL depth: "3, exception 4-5" vs "3-5 levels / max_depth 5" (re-classed)

- Side A: `subroutines/structure/url-design.md:34` `**E-commerce (max_depth: 3, exception: 4-5):**`; `kit/contracts.md:74` `| E-commerce | 3 levels | Deep catalog (dept → cat → subcat → product): 4-5 levels | 5 |`.
- Side B: `kit/process-ecommerce.md:16` `- **IA Depth**: 3-5 levels (department → category → subcategory → product)`; `kit/process-ecommerce.md:127` `Invoke `subroutines/structure/url-design.md` with `max_depth: 5`.` — the "3, max 5" phrasing from the chart is the contracts row at :74.
- Class: **unsure**. Two readings exist: (1) `max_depth` is a parameter value — passing 5 differs from documented 3; (2) `max_depth` is the ceiling — 5 equals the table's Max column, and "3-5 levels" is "standard 3, exceptions to 5" compressed. Proposed side if same field: A (contracts/url-design). No hard evidence — judge decides.

### C8 — B2C nav last item: "Contact/Sign Up" vs "Sign Up/Get Started"

- Side A: `kit/contracts.md:88` `1. Home → 2. **Products/Features** → 3. Pricing → 4. Resources/Blog → 5. About → 6. Contact/Sign Up`
- Side B: `kit/process-national.md:121` `6. Sign Up/Get Started (CTA button)`; supporting: `subroutines/detection/business-model.md:45` `**Nav patterns:** Products/Features, Pricing, Resources/Blog, About, Get Started` (Get Started, no Contact).
- Class: **true** — same slot (B2C nav, last item), different labels; "Contact" appears only in side A. Proposed side: A — contracts.md is the named "Navigation Ordering Rules" source (`SKILL.md:291`). No hard evidence — judge decides.

### S1 (in-scope lines) — `rel="next"`/`rel="prev"` called a search-engine signal — stale-fact candidate

- `libraries/ecommerce-ia-guide.md:227` `| `rel="next"` and `rel="prev"` | Signal page sequence to search engines |`
- `libraries/ecommerce-ia-guide.md:237-238` `/shoes/running/?page=2       ← Page 2 (rel="prev" to page 1)` / `/shoes/running/?page=3       ← Page 3 (rel="prev" to page 2)`
- Class: stale-fact candidate. Fix requires the dated Google quote confirmed by the second agent (D8) — no quote, no fix. **Seed flag**: the row continues outside this skill (`test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190`, `workspaces/website/blueprints/ecommerce-website.md:691,1033` per CHART.md S1) — those occurrences are L5's scope.

### S2 — "duplicate content penalty" as stated reason — stale-fact candidate

- `libraries/product-page-guide.md:21` `| **Unique content** | Do NOT copy manufacturer descriptions (duplicate content penalty) |`
- Class: stale-fact candidate. Same rule: second agent must confirm the dated SEO Starter Guide quote before any fix. Not a seed — the only occurrence is in-scope.

### C10 — pageType value forms (sweep find, flagged seed + blocked)

- Side A (uppercase TYPE-form): `kit/contracts.md:135-137` pageType Values (`CUSTOM`, `SECONDARY`, "Named template type — Matches the TYPE column"); all subroutine pageType cells uppercase; all site-tree example pageType cells uppercase.
- Side B (lowercase `*-page` forms): pageType column of the five templates — `location-page`, `service-page`, `solution-page`, `industry-page`, `resource-page`, `case-study-page`, `category-page`, `product-page`, `buying-guide`, `comparison-page`, `commerce-functional` (31 rows per CHART.md; includes irregulars `buying-guide` and `commerce-functional`).
- Class: **seed** — owned by the pagetype-forms leaf (L2); every side-B line is inside this leaf's excluded set (contracts.md "pageType Values" + template pageType columns). Recorded so the sweep coverage is complete; not for this leaf's judge pipeline? Included in candidates-blind.md anyway so a blind pick exists if the shared list needs it.

---

## Sweep rows (found by the full-file scan, not on the known list)

### F1 — Scope detection order: ECOMMERCE-first vs LOCAL-first (chart "detection order" tension)

- Side A: `kit/quickref.md:21-31` decision tree — `1. Does the business sell products online as its PRIMARY revenue model? YES → ECOMMERCE scope` then `2. Does the business serve customers at physical locations OR travel to customers locally? YES → LOCAL scope` then `3. ... YES → NATIONAL scope`.
- Side B: `subroutines/detection/business-scope.md:76-81` detection flow — `2. Check for LOCAL indicators first (most common case)` / `3. Check for ECOMMERCE indicators (product catalog as primary driver)` / `4. Check for NATIONAL indicators (brand/topical focus)`.
- Class: **unsure**. Both evaluate a hybrid the same way in the end (business-scope.md:90 resolves hybrids by "which revenue stream is primary"), but the stated check order differs (ECOMMERCE before LOCAL vs LOCAL before ECOMMERCE). Proposed side: A — quickref's step 1 is conditioned on the same primary-revenue criterion both files cite. Judge decides.

### F2 — B2B nav last item wording

- Side A: `kit/contracts.md:85` `... 7. Contact/Demo`; also `subroutines/detection/business-model.md:32` `**Nav patterns:** Solutions, Industries, Resources, Pricing, Company, Contact/Demo` (Company vs About also differs).
- Side B: `kit/process-national.md:81` `7. Contact/Request Demo (CTA button)`.
- Class: **unsure** — same slot, near-identical label; also note "Company" (business-model) vs "About" (contracts:85, process-national:80) at position 6. Judge decides.

### F3 — E-commerce nav last item placement detail

- Side A: `kit/contracts.md:91` `... 7. Cart/Account`
- Side B: `kit/process-ecommerce.md:114` `7. Cart icon + Account icon (top-right utility nav)` with `:118` `- **Utility nav**: Cart, account, search, wishlist` adding search/wishlist to utility nav.
- Class: **look-alike** — same items; side B adds placement tier detail contracts doesn't cover. Recorded for completeness.

### F4 — Detection subroutine "Nav patterns" lines vs canonical ordering

- `subroutines/detection/ecommerce-model.md:30` `**Nav patterns:** Shop by Category, Brands, Deals, New Arrivals, Account`; :43 DTC `Shop, Our Story, Reviews, Materials/Process, Account`; :56 Marketplace `Browse, Categories, Seller Hub, How It Works, Account`; :69 B2B `Products, Industries, Solutions, Account/Orders, Request Quote` — vs canonical `contracts.md:91` e-commerce ordering.
- Class: **look-alike** — these are per-model illustrative patterns (B2C retail / DTC / marketplace / B2B commerce), not a scope-wide ordering rule. Per-model B2B2C/D2C national patterns (`business-model.md:57,70`) likewise have no canonical counterpart. Judge may still pick.

### F5 — account/orders/wishlist: "Required" vs flag-conditional

- Side A: `kit/process-ecommerce.md:62-67` `Required functional pages:` listing `/account/`, `/account/orders/`, `/account/wishlist/`, `/order-tracking/` unconditionally (FUNCTIONAL).
- Side B: `subroutines/mapping/commerce-pages.md:36-41` conditional table — `has_accounts = true` gates My Account and Order History; `has_wishlist = true` gates Wishlist; only Order Tracking is `Always (e-commerce)`; validation :89-90 repeats the flag conditions.
- Class: **true**. Proposed side: B — commerce-pages is the executing subroutine (ECOM-3), its conditions are internally consistent, and `SKILL.md:207` lists `has_accounts`/`has_wishlist` as inputs. Judge decides.

### F6 — Trailing slash convention

- Side A (no trailing slash): `libraries/location-page-guide.md:42` `` `/locations/{city-slug}` ``, :45-47 `` `/locations/summit-nj` ``, `` `/locations/chatham-nj` ``, `` `/locations/morristown-nj` ``, :53 `` `/services/{service}/{city}` ``, :55 `` `/services/botox/summit-nj` ``.
- Side B (trailing slash): every other URL in the skill — `contracts.md:99` examples, `url-design.md:25-38`, all templates and site-tree examples, `plb-locations.md:72-74`.
- Class: **true**. Proposed side: B (every other URL in the skill carries the trailing slash — `contracts.md:99`, `url-design.md:25-38`, all templates, site-tree examples, `ecommerce-model.md:32,45,58,71`; the slug-format rules `contracts.md:94-99` show the convention and nothing exempts location URLs). No hard evidence — judge decides.

### F7 — "Every page has a target keyword" vs "-" keyword cells

- Side A: `kit/quickref.md:68` `- Every page has a target keyword and assigned template type`.
- Side B: keyword column "-" on utility/functional rows — `kit/architecture-template-physical-location-business.md:41-44`, `kit/architecture-template-service-area-business.md:43-46`, `kit/architecture-template-b2b.md:54-55`, `kit/architecture-template-b2c.md:51-52`, `kit/architecture-template-ecommerce.md:55-57,62-63`, site-tree examples `subroutines/output/site-tree-diagram.md:66-67,82-83,105-106,125-127,129-132`; `kit/process-ecommerce.md:104` `Functional pages: typically no keyword targeting (noindex or thin optimization)`.
- Class: **unsure** — a quality criterion vs an output convention; "-" may mean "fill or none". Proposed side: keywords optional for FUNCTIONAL/SECONDARY pages. Judge decides.

### F8 — Pillar count: 3-5 unconditional vs 5-7 for large/enterprise

- Side A: `subroutines/mapping/content-hub.md:23` `Select 3-5 pillar topics`; `SKILL.md:208` `Content hub map with 3-5 pillars`; `libraries/content-hub-guide.md:67` `**Recommended: 3-5 pillars for most businesses.**`.
- Side B: `libraries/content-hub-guide.md:75` `| Large / enterprise | 5-7 | Broader topic coverage, more resources |`.
- Class: **unsure** — side B can read as a segmented refinement of A ("most businesses" vs enterprise row). Judge decides.

### F9 — Industry count: 4-8 vs start with 3-5

- Side A: `subroutines/mapping/industry-verticals.md:23` `Select 4-8 target industries`; `kit/process-national.md:43` `- Identify 4-8 target industries`; `SKILL.md:209` `Industry list (4-8 industries)`.
- Side B: `libraries/industry-page-guide.md:177` `| **Too many industries** | 15+ industry pages with thin content on each | Start with 3-5 strongest verticals, expand with quality content |`.
- Class: **unsure** — "start with 3-5, expand" vs "map 4-8" can read as phases. Judge decides.

### F10 — noindex: strict "Recommended" vs "or minimal SEO"

- Side A: `subroutines/mapping/commerce-pages.md:56` `- **Recommended:** `noindex` for cart, checkout, and account pages`; :60-66 table marks them `noindex`; :92 checklist `noindex` directives applied to session/authenticated pages`.
- Side B: `kit/process-ecommerce.md:170` `- [ ] Functional pages marked as noindex or minimal SEO`; :104 `typically no keyword targeting (noindex or thin optimization)`.
- Class: **unsure** — "recommended X" vs "X or alternative Y" — different strictness on the same directive. Judge decides.

### F11 — Contact page TYPE/pageType for national/ecommerce: conditional vs unconditional SECONDARY

- Side A (conditional): `kit/contracts.md:148-149` `| Contact page (local PLB/SAB — has location details, map, service CTAs) | `CUSTOM` |` / `| Contact page (national/ecommerce — generic form-only) | `SECONDARY` |`; `SKILL.md:311` `| Contact page | `CUSTOM` (unless generic form-only → `SECONDARY`) |`.
- Side B (unconditional SECONDARY): `kit/architecture-template-b2b.md:53` `├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | "contact [company]"`; `kit/architecture-template-b2c.md:50`, `kit/architecture-template-ecommerce.md:59` same; site-tree `:104` B2B Contact SECONDARY. Local templates/examples: CUSTOM (`...plb:42`, `...sab:44`, site-tree `:65,81`) — consistent with side A.
- Class: **unsure** — side A's rule conditions SECONDARY on "generic form-only"; the templates never state the condition. Related to C3 but distinct page. Judge decides.

### F12 — Category-page minimum products: 10+ (addon) vs ≥3 (catalog)

- Side A: `kit/process-ecommerce-addon.md:28` `3. **Category Pages** — `/shop/[category]/` (📦 CATEGORY, only if 10+ products)`.
- Side B: `subroutines/mapping/product-catalog.md:51` `- Each category should contain at least 3 products (avoid single-product categories)`.
- Class: **look-alike** — the addon rule governs the reduced addon catalog (its own ADDON-1 table spawns category pages only at 31-100 products); the 3-product floor governs standalone catalog builds. Different rules' scopes. Recorded for completeness.

### F13 — content-hub claimed scope: "national or ecommerce" vs ecommerce route never dispatches it

- Side A: `subroutines/mapping/content-hub.md:9` `Invoke for any national or ecommerce scope business that needs a content strategy for organic traffic.`
- Side B: `SKILL.md:164-179` routes — `national-brand` includes `mapping/content-hub`; `ecommerce` route does not (content covered by `mapping/buying-guides`).
- Class: **unsure** — claim vs dispatch coverage; also content-hub assigns pageType RESOURCE (:104-105), a type absent from the e-commerce registry (`contracts.md:39-47`). Judge decides.

### F14 — has_ecommerce semantics for ECOMMERCE scope

- Side A: `subroutines/detection/business-scope.md:71` `| Online clothing retailer | ECOMMERCE | true | E-commerce is the primary scope |`; `kit/quickref.md:33-35` `Regardless of primary scope: does the business also sell products online? YES → set has_ecommerce = true (load process-ecommerce-addon.md)`.
- Side B: `kit/quickref.md:46` routing — ECOMMERCE loads `kit/process-ecommerce.md` (no addon regardless of flag); `kit/process-ecommerce-addon.md:12` `Load this process when a LOCAL or NATIONAL scope business also has `has_ecommerce: true`.`.
- Class: **look-alike** — the flag value is consistent; what differs is whether "set flag → load addon" applies to ECOMMERCE scope, which side B scopes to LOCAL/NATIONAL only. Recorded for completeness.

### F15 — Solution sub-page depth: "max 2 levels" vs 3-level examples and national standard 3

- Side A: `subroutines/mapping/solution-hierarchy.md:56` `- Keep depth to max 2 levels (solution > feature)`; :111 `- [ ] Max URL depth of 2 levels maintained`.
- Side B: `subroutines/mapping/solution-hierarchy.md:59-62` its own example emits `/solutions/campaign-analytics/attribution/` (3 segments); `kit/process-national.md:133` `/solutions/[solution]/[feature]/ — sub-solution (3 levels)`; `contracts.md:73` National standard 3 levels; `url-design.md:29` `**National (max_depth: 3, exception: 4):**`; `process-national.md:129` `max_depth: 4` invocation (equals the exception ceiling — consistent if the parameter is the cap, part of C7's ambiguity).
- Class: **unsure** — "2 levels" may count subtree depth (solution > feature), not URL segments; the file's own validation says "Max URL depth of 2 levels" while its example violates that. Judge decides.

### F16 — 📄 emoji on About/Contact lines vs CUSTOM TYPE (emoji legend)

- Side A: `kit/contracts.md:54,66` legend — 📂 = CUSTOM, 📄 = SECONDARY; `site-tree-diagram.md:32,44` same legend.
- Side B: `subroutines/output/site-tree-diagram.md:64-65` `├── 📄 About | /about/ | CUSTOM | CUSTOM |` / `├── 📄 Contact | /contact/ | CUSTOM | CUSTOM |`; same at `:80-81`; `:103` About CUSTOM with 📄 (Contact at :104 is SECONDARY). Templates show 📂 for CUSTOM-TYPE About/Contact (`...plb:41-42`, `...sab:43-44`).
- Class: **unsure** — entangled with C3: if About TYPE is SECONDARY the emoji is right; if CUSTOM the emoji is wrong. Entanglement recorded; judge picks the emoji side.

---

## Non-row notes

- `SKILL.md:215` input cell for `structure/url-design` contains a stray URL value: `max_depth, /locations/summit-nj/` — a fact-level defect (not a rule pair), recorded for the fix worker's awareness; not a contradiction row.
- `SKILL.md:207` input cell for `mapping/commerce-pages` duplicates `has_accounts`/`has_wishlist` (`has_accounts = true, has_wishlist = true` after plain names) — same class of defect, not a row.
- `scripts/.gitkeep` is empty (0 bytes); counted as file 35.
- Excluded lines observed but untouched throughout: `kit/contracts.md:133-150` "pageType Values"/rules block and the pageType column of the five templates (D7); `SKILL.md` `description:` value (scope 4a).

## Appendix B — judge-picks.md (verbatim)

# Judge picks — arch-create-ia candidates

Blind picks per `candidates-blind.md`. Each entry: picked side verbatim, one line of reasoning, whether surrounding file context was opened. Rule applied: smallest behaviour change fitting the skill's purpose; stated contract beats example/template rows that break it; file rank never used.

## R1
- **Pick: B** — `SKILL.md:267`: "### Step 2: Detect Scope and Route" with `SKILL.md:283`: "   - LOCAL → `detection/business-type` (PLB vs SAB)" ; `kit/process-local.md:12`: "Before starting, determine the business type using `subroutines/detection/business-type.md`."
- **Reason:** Step 1 is input validation; business-type needs detected scope (LOCAL) first and runs inside the local process kit, so correcting the two mirrored "Step 1" use-when lines is the smallest change.
- **Context opened:** yes — SKILL.md:195-290 (step list) and process-local.md:5-20, business-type.md:1-15; "Step 1" was ambiguous without the step headings.

## R2
- **Pick: A** — `subroutines/mapping/content-hub.md:26`: "- Pillar pages are comprehensive, long-form guides (2,000-5,000 words)"
- **Reason:** The mapping subroutine is the operative spec that emits pillar pages; its stated range beats a reference-table cell in the guide, and the fix is one number either way.
- **Context opened:** no.

## R3
- **Pick: A** — `subroutines/detection/ecommerce-model.md:30`: "**Nav patterns:** Shop by Category, Brands, Deals, New Arrivals, Account" ; `:43`: "**Nav patterns:** Shop, Our Story, Reviews, Materials/Process, Account" ; `:56`: "**Nav patterns:** Browse, Categories, Seller Hub, How It Works, Account" ; `:69`: "**Nav patterns:** Products, Industries, Solutions, Account/Orders, Request Quote" ; `subroutines/detection/business-model.md:57`: "**Nav patterns:** For Partners, For Consumers, Solutions, Resources, Company" ; `subroutines/detection/business-model.md:70`: "**Nav patterns:** Shop, Our Story, Reviews, Blog/Journal, About"
- **Reason:** Per-model nav patterns are stated model-conditional rules the skill needs; B's single canonical order only fits the B2C-retail model, so the smallest change is scoping B to a default rather than deleting six rules.
- **Context opened:** no.

## R4
- **Pick: B** — `kit/process-national.md:81`: "7. Contact/Request Demo (CTA button)"
- **Reason:** Suspected same case — both sides put Contact/Demo at position 7; B adds "(CTA button)", the more precise implementation contract for how the item renders.
- **Context opened:** no.

## R5
- **Pick: B** — `kit/process-national.md:121`: "6. Sign Up/Get Started (CTA button)" ; `subroutines/detection/business-model.md:45`: "**Nav patterns:** Products/Features, Pricing, Resources/Blog, About, Get Started"
- **Reason:** Suspected same case — last nav slot is the signup CTA on both sides; B's CTA-button treatment is consistent with R4 side B and the operative process file.
- **Context opened:** no.

## R6
- **Pick: B** — `kit/quickref.md:46`: "| ECOMMERCE | — | `kit/process-ecommerce.md` |" ; `kit/process-ecommerce-addon.md:12`: "Load this process when a LOCAL or NATIONAL scope business also has `has_ecommerce: true`."
- **Reason:** Routing table and the addon's stated load condition agree the flag is only meaningful for LOCAL/NATIONAL; A's "regardless of primary scope" over-extends it to ECOMMERCE where it is redundant — narrow the one sentence and the example row.
- **Context opened:** no.

## R7
- **Pick: B** — `subroutines/detection/business-scope.md:76-81`: "1. Extract geographic focus and delivery model from input / 2. Check for LOCAL indicators first (most common case) / 3. Check for ECOMMERCE indicators (product catalog as primary driver) / 4. Check for NATIONAL indicators (brand/topical focus) / 5. Evaluate `has_ecommerce` independently of primary scope / 6. If ambiguous, ask user: ..."
- **Reason:** The subroutine is the invoked detection spec and carries the fuller procedure (local-first plus independent has_ecommerce); the smallest change is making the quickref summary mirror it rather than rewriting the spec.
- **Context opened:** no.

## R8
- **Pick: A** — `kit/contracts.md:54`: "| 📂 | CUSTOM | All |" ; `kit/contracts.md:66`: "| 📄 | SECONDARY | All |" ; `subroutines/output/site-tree-diagram.md:32`: "| 📂 | CUSTOM | All — hub/landing pages |" ; `subroutines/output/site-tree-diagram.md:44`: "| 📄 | SECONDARY | All — about, contact, privacy, terms |"
- **Reason:** Contract-over-example: the legend rows are the stated emoji-to-type rule and they appear in both the contract file and the output spec; the B tree rows are examples that violate it, so fix the example rows.
- **Context opened:** no.

## R9
- **Pick: A** — `kit/contracts.md:143`: "| About page | `CUSTOM` |" ; `SKILL.md:306`: "| About page | `CUSTOM` |" ; `kit/process-local.md:35`: "- **CUSTOM**: Home, Locations hub, Services hub, About, Contact (5-7 max; exception: if `category_hub_pages = true`, category hubs also count as CUSTOM and may exceed 7)" ; `subroutines/output/site-tree-diagram.md:64,80,103,128`: "├── 📄 About | /about/ | CUSTOM | CUSTOM | \"about us\"" ; `kit/architecture-template-physical-location-business.md:41`, `kit/architecture-template-service-area-business.md:43`, plus same About-in-CUSTOM lists at `kit/process-local.md:85`, `kit/process-national.md:60`, `kit/process-national.md:103`, `kit/process-ecommerce.md:88`.
- **Reason:** The specific stated pageType rule "About page → CUSTOM" exists in both the contract registry and SKILL.md; B's evidence is SECONDARY descriptions' parenthetical examples plus template rows — specific rule beats general description and examples.
- **Context opened:** no.

## R10
- **Pick: B** — `kit/process-local.md:143`: "- [ ] Home page uses 🏠 with HOME type (not CUSTOM)" ; `subroutines/output/site-tree-diagram.md:169`: "- [ ] Home page uses 🏠 with HOME type" ; `kit/contracts.md:15`: "| HOME | 🏠 | Root page (\"/\") |" ; home rows in all five templates and four diagram examples: "🏠 Home | / | HOME | CUSTOM | \"[primary keyword]\""
- **Reason:** An explicit stated rule "HOME type (not CUSTOM)" plus the contract row and unanimous template/example usage outweigh A's page-count lists, which describe nav membership, not a type assignment.
- **Context opened:** no.

## R11
- **Pick: B** — `subroutines/mapping/product-catalog.md:51`: "- Each category should contain at least 3 products (avoid single-product categories)"
- **Reason:** The catalog subroutine is the operative spec for category creation; A's addon line is ambiguous (per-category vs catalog-wide "10+ products") and would block small catalogs, so the subroutine's stated minimum stands.
- **Context opened:** no.

## R12
- **Pick: B** — `subroutines/mapping/commerce-pages.md:36-41`: "| `has_accounts = true` | My Account | `/account/` | FUNCTIONAL | ... | `has_wishlist = true` | Wishlist | `/account/wishlist/` | FUNCTIONAL | | Always (e-commerce) | Order Tracking | `/order-tracking/` | FUNCTIONAL |" ; `subroutines/mapping/commerce-pages.md:89-90`: "- [ ] Account pages present only when `has_accounts = true` / - [ ] Wishlist page present only when `has_wishlist = true`"
- **Reason:** Flag-conditional inclusion is the stated contract (mapping spec plus its own checklist); A's flat "Required" list drops the conditions, so annotating A's list is the smallest change.
- **Context opened:** no.

## R13
- **Pick: B** — `kit/process-ecommerce.md:70-71,95`: shipping/returns "(SECONDARY)" ; `kit/contracts.md:46-47`: FUNCTIONAL "(cart, checkout, account, wishlist, order tracking)" / SECONDARY "(about, contact, privacy, terms, returns, shipping)" ; `kit/architecture-template-ecommerce.md:60-61`, `subroutines/output/site-tree-diagram.md:129-130`, `kit/process-ecommerce-addon.md:30,78-79`: all SECONDARY.
- **Reason:** The type registry's explicit enumerations name shipping/returns under SECONDARY and exclude them from FUNCTIONAL; A's two subroutine rows and its blanket line mislabel policy pages — the registry is the contract.
- **Context opened:** no.

## R14
- **Pick: B** — the position that `rel="next"`/`rel="prev"` is no longer a search-engine signal (current Google Search Central statement; `libraries/ecommerce-ia-guide.md:227,237-238` are the in-scope occurrences).
- **Reason:** The in-skill claim asserts a deprecated signal; smallest change is dropping the stale claim while keeping pagination practice.
- **Context opened:** no.

## R15
- **Pick: B** — the position that there is no Google "duplicate content penalty" (current Google statement; `libraries/product-page-guide.md:21` is the in-scope occurrence).
- **Reason:** The penalty claim is factually wrong; the unique-content advice survives unchanged, so the smallest change is correcting the stated reason in that one cell.
- **Context opened:** no.

## R16
- **Pick: B** — keyword "-" cells at `kit/architecture-template-physical-location-business.md:41-44`, `kit/architecture-template-service-area-business.md:43-46`, `kit/architecture-template-b2b.md:54-55`, `kit/architecture-template-b2c.md:51-52`, `kit/architecture-template-ecommerce.md:55-57,62-63`, `subroutines/output/site-tree-diagram.md:66-67,82-83,105-106,125-127,129-132` ; `kit/process-ecommerce.md:104`: "- Functional pages: typically no keyword targeting (noindex or thin optimization)"
- **Reason:** B pairs a stated scoping rule (functional pages need no keyword) with consistent "-" usage everywhere; the smallest change is narrowing A's blanket "Every page" checklist line, not re-keywording dozens of cells.
- **Context opened:** no.

## R17
- **Pick: A** — `subroutines/mapping/product-catalog.md:25-29`: "< 50 flat / 50 – 500 categories / 500+ subcategories" ; `kit/process-ecommerce.md:44-47`: same bands.
- **Reason:** Two operative files (the catalog subroutine and the process kit) state identical thresholds; B is a finer-grained reference-guide table — operative agreement beats reference, adjust the guide.
- **Context opened:** no.

## R18
- **Pick: A** — `subroutines/mapping/commerce-pages.md:56`: "- **Recommended:** `noindex` for cart, checkout, and account pages" ; `:62-66`: per-URL noindex table ; `:92`: "- [ ] `noindex` directives applied to session/authenticated pages"
- **Reason:** Suspected same case — B's "noindex or minimal SEO" subsumes A's specific recommendation; the per-URL table is the operative spec and both checklists already point at it.
- **Context opened:** no.

## R19
- **Pick: A** — `kit/contracts.md:148-149`: "| Contact page (local PLB/SAB — has location details, map, service CTAs) | `CUSTOM` |" / "| Contact page (national/ecommerce — generic form-only) | `SECONDARY` |" ; `SKILL.md:311`: "| Contact page | `CUSTOM` (unless generic form-only → `SECONDARY`) |" ; local templates and diagram rows with Contact CUSTOM.
- **Reason:** Suspected same case — A's stated conditional contract already produces exactly B's rows (all B examples are national/ecommerce form-only contacts), so the conditional rule stands and nothing in B needs changing.
- **Context opened:** no.

## R20
- **Pick: A** — `subroutines/mapping/content-hub.md:23`: "Select 3-5 pillar topics..." ; `SKILL.md:208`: "Returns: - Content hub map with 3-5 pillars" ; `libraries/content-hub-guide.md:67`: "**Recommended: 3-5 pillars for most businesses.**"
- **Reason:** Suspected same case — A states the default "for most businesses" in three places while B's 5-7 row is explicitly scoped to large/enterprise, an exception rather than a contradiction.
- **Context opened:** no.

## R21
- **Pick: A** — `subroutines/mapping/industry-verticals.md:23`: "Select 4-8 target industries..." ; `kit/process-national.md:43`: "- Identify 4-8 target industries" ; `SKILL.md:209`: "Returns: - Industry list (4-8 industries)"
- **Reason:** The operative 4-8 range is stated identically in subroutine, process, and SKILL; B is advisory "start with 3-5 strongest" anti-pattern guidance that is compatible, not a competing range.
- **Context opened:** no.

## R22
- **Pick: B** — `kit/contracts.md:99`: "- Examples: `/services/laser-hair-removal/` ✓, `/services/Laser_Hair_Removal/` ✗" and every other URL in the skill carrying a trailing slash (`subroutines/structure/url-design.md:25-38`, `subroutines/mapping/plb-locations.md:72-74`, all five templates, all four site-tree examples).
- **Reason:** Contract-over-example: the skill-wide trailing-slash convention is marked correct in the contract file and used everywhere else; A's guide lines at `libraries/location-page-guide.md:42,45-47,53,55` are the outlier examples to fix.
- **Context opened:** no.

## R23
- **Pick: B** — `kit/process-ecommerce.md:114`: "7. Cart icon + Account icon (top-right utility nav)" ; `kit/process-ecommerce.md:118`: "- **Utility nav**: Cart, account, search, wishlist"
- **Reason:** Suspected same case — A's position 7 in the ordering is the utility pair; B's utility-nav placement is the operative ecommerce spec and the more precise contract for where those items live.
- **Context opened:** no.

## R24
- **Pick: A** — `subroutines/structure/url-design.md:34`: "**E-commerce (max_depth: 3, exception: 4-5):**" ; `kit/contracts.md:74`: "| E-commerce | 3 levels | Deep catalog (dept → cat → subcat → product): 4-5 levels | 5 |"
- **Reason:** The stated depth contract is default 3 with a bounded exception to 5; B's unconditional "3-5 levels" and `max_depth: 5` erase the default, so the smallest change is making B's invocation pass conditional depth.
- **Context opened:** no.

## R25
- **Pick: B** — `subroutines/mapping/solution-hierarchy.md:59-62`: "/solutions/campaign-analytics/attribution/ (3-segment URLs)" ; `kit/process-national.md:133`: "- `/solutions/[solution]/[feature]/` — sub-solution (3 levels)" ; `kit/contracts.md:73`: "| National | 3 levels | ... | 4 |" ; `subroutines/structure/url-design.md:29`, `kit/process-national.md:129`.
- **Reason:** Suspected same case — A's "2 levels (solution > feature)" counts page-levels while B counts URL segments for the identical structure; the national scope's shared 3-segment convention is the consistent contract to keep.
- **Context opened:** no.

## R26
- **Pick: A** — `kit/contracts.md:135-137`: "### pageType Values — `CUSTOM` ... `SECONDARY` ... Named template type — Matches the TYPE column for dynamic route pages (e.g., SERVICE, LOCATION, PRODUCT)" ; uppercase pageType cells in all subroutine outputs and site-tree examples.
- **Reason:** Contract-over-example: the pageType spec says values match the TYPE column (uppercase) and every subroutine output follows it; the lowercase `*-page` template cells are examples deviating from the stated rule.
- **Context opened:** no.

## R27
- **Pick: B** — `SKILL.md:164-179`: the `ecommerce` route omits `mapping/content-hub` (it appears only on the `national-brand` route) ; `kit/contracts.md:39-47`: the e-commerce template registry lists no RESOURCE type.
- **Reason:** The route table and type registry are the operative contract and exclude content-hub/RESOURCE for ecommerce (buying-guides covers that scope); the smallest change is narrowing the subroutine's use-when line to national.
- **Context opened:** no.

## Appendix C — row-decisions.md (verbatim)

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
