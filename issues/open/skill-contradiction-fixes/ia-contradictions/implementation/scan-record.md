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
