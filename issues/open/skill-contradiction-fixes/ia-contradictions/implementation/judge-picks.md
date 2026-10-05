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
