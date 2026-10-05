# Candidates for blind judging — arch-create-ia

One side pair per row. Both sides are verbatim quotes with file:line. Order is neutral (grouped by file area; it carries no significance). No classifications, recommendations, or evidence verdicts are included here.

## R1
- A — `subroutines/detection/business-type.md:9`: "Invoke during Step 1 of arch-create-ia."
- A (mirror) — `SKILL.md:204`: "Invoke during Step 1 of arch-create-ia." (use-when cell)
- B — `SKILL.md:267`: "### Step 2: Detect Scope and Route" — with `SKILL.md:283`: "   - LOCAL → `detection/business-type` (PLB vs SAB)"
- B — `kit/process-local.md:12`: "Before starting, determine the business type using `subroutines/detection/business-type.md`."

## R2
- A — `subroutines/mapping/content-hub.md:26`: "- Pillar pages are comprehensive, long-form guides (2,000-5,000 words)"
- B — `libraries/content-hub-guide.md:36`: "| **Word count** | 2,000 – 4,000 words |"

## R3
- A — `subroutines/detection/ecommerce-model.md:30`: "**Nav patterns:** Shop by Category, Brands, Deals, New Arrivals, Account"
- A — `subroutines/detection/ecommerce-model.md:43`: "**Nav patterns:** Shop, Our Story, Reviews, Materials/Process, Account"
- A — `subroutines/detection/ecommerce-model.md:56`: "**Nav patterns:** Browse, Categories, Seller Hub, How It Works, Account"
- A — `subroutines/detection/ecommerce-model.md:69`: "**Nav patterns:** Products, Industries, Solutions, Account/Orders, Request Quote"
- A — `subroutines/detection/business-model.md:57`: "**Nav patterns:** For Partners, For Consumers, Solutions, Resources, Company"
- A — `subroutines/detection/business-model.md:70`: "**Nav patterns:** Shop, Our Story, Reviews, Blog/Journal, About"
- B — `kit/contracts.md:91`: "1. Home → 2. **Shop/Categories** → 3. Collections/Brands → 4. Deals/Sale → 5. Blog/Guides → 6. About → 7. Cart/Account"

## R4
- A — `kit/contracts.md:85`: "1. Home → 2. **Solutions/Products** → 3. Industries → 4. Resources → 5. Pricing → 6. About → 7. Contact/Demo"
- A — `subroutines/detection/business-model.md:32`: "**Nav patterns:** Solutions, Industries, Resources, Pricing, Company, Contact/Demo"
- B — `kit/process-national.md:81`: "7. Contact/Request Demo (CTA button)"

## R5
- A — `kit/contracts.md:88`: "1. Home → 2. **Products/Features** → 3. Pricing → 4. Resources/Blog → 5. About → 6. Contact/Sign Up"
- B — `kit/process-national.md:121`: "6. Sign Up/Get Started (CTA button)"
- B — `subroutines/detection/business-model.md:45`: "**Nav patterns:** Products/Features, Pricing, Resources/Blog, About, Get Started"

## R6
- A — `subroutines/detection/business-scope.md:71`: "| Online clothing retailer | ECOMMERCE | true | E-commerce is the primary scope |"
- A — `kit/quickref.md:33-35`: "4. Regardless of primary scope: does the business also sell products online?\n   YES → set has_ecommerce = true (load process-ecommerce-addon.md)\n   NO → has_ecommerce = false"
- B — `kit/quickref.md:46`: "| ECOMMERCE | — | `kit/process-ecommerce.md` |"
- B — `kit/process-ecommerce-addon.md:12`: "Load this process when a LOCAL or NATIONAL scope business also has `has_ecommerce: true`."

## R7
- A — `kit/quickref.md:21-31`: "1. Does the business sell products online as its PRIMARY revenue model?\n   YES → ECOMMERCE scope\n   NO → continue\n\n2. Does the business serve customers at physical locations OR travel to customers locally?\n   YES → LOCAL scope (detect PLB vs SAB via detection/business-type)\n   NO → continue\n\n3. Does the business serve a national/multi-region audience without physical customer-facing locations?\n   YES → NATIONAL scope (detect B2B vs B2C via detection/business-model)\n   NO → ask user for clarification"
- B — `subroutines/detection/business-scope.md:76-81`: "1. Extract geographic focus and delivery model from input\n2. Check for LOCAL indicators first (most common case)\n3. Check for ECOMMERCE indicators (product catalog as primary driver)\n4. Check for NATIONAL indicators (brand/topical focus)\n5. Evaluate `has_ecommerce` independently of primary scope\n6. If ambiguous, ask user: ..."

## R8
- A — `kit/contracts.md:54`: "| 📂 | CUSTOM | All |" ; `kit/contracts.md:66`: "| 📄 | SECONDARY | All |"
- A — `subroutines/output/site-tree-diagram.md:32`: "| 📂 | CUSTOM | All — hub/landing pages |" ; `subroutines/output/site-tree-diagram.md:44`: "| 📄 | SECONDARY | All — about, contact, privacy, terms |"
- B — `subroutines/output/site-tree-diagram.md:64`: "├── 📄 About | /about/ | CUSTOM | CUSTOM | \"about us\""
- B — `subroutines/output/site-tree-diagram.md:65`: "├── 📄 Contact | /contact/ | CUSTOM | CUSTOM | \"contact plumber\""
- B — `subroutines/output/site-tree-diagram.md:80-81`: "├── 📄 About | /about/ | CUSTOM | CUSTOM | \"about us\"" / "├── 📄 Contact | /contact/ | CUSTOM | CUSTOM | \"contact us\""
- B — `subroutines/output/site-tree-diagram.md:103`: "├── 📄 About | /about/ | CUSTOM | CUSTOM | \"about us\""
- B (counter-lines inside the same file) — `subroutines/output/site-tree-diagram.md:104`: "├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | \"contact sales\"" ; `:66-67,82-83,105-106,129-132` SECONDARY rows with 📄.
- B (templates, CUSTOM-type About/Contact with 📂) — `kit/architecture-template-physical-location-business.md:41-42`, `kit/architecture-template-service-area-business.md:43-44`.

## R9
- A (CUSTOM) — `kit/architecture-template-physical-location-business.md:41`: "├── 📂 About | /about/ | CUSTOM | CUSTOM | -"
- A — `kit/architecture-template-service-area-business.md:43`: "├── 📂 About | /about/ | CUSTOM | CUSTOM | -"
- A — `subroutines/output/site-tree-diagram.md:64,80,103,128`: "├── 📄 About | /about/ | CUSTOM | CUSTOM | \"about us\"" (four occurrences, identical TYPE/pageType cells)
- A — `kit/process-local.md:35`: "- **CUSTOM**: Home, Locations hub, Services hub, About, Contact (5-7 max; exception: if `category_hub_pages = true`, category hubs also count as CUSTOM and may exceed 7)"
- A — `kit/process-local.md:85`, `kit/process-national.md:60`, `kit/process-national.md:103`, `kit/process-ecommerce.md:88`: same About-inside-CUSTOM pattern.
- A (pageType rule) — `kit/contracts.md:143`: "| About page | `CUSTOM` |" ; `SKILL.md:306`: "| About page | `CUSTOM` |"
- B (SECONDARY) — `kit/architecture-template-b2b.md:51`: "├── 📄 About | /about/ | SECONDARY | SECONDARY | \"about [company]\""
- B — `kit/architecture-template-b2c.md:48`: "├── 📄 About | /about/ | SECONDARY | SECONDARY | \"about [company]\""
- B — `kit/architecture-template-ecommerce.md:58`: "├── 📄 About | /about/ | SECONDARY | SECONDARY | \"about [brand]\""
- B — `kit/contracts.md:22`: "| SECONDARY | 📄 | Utility pages (privacy, terms, about, contact) |"
- B — `kit/contracts.md:33`: "| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, careers) |"
- B — `kit/contracts.md:47`: "| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, returns, shipping) |"
- B — `subroutines/output/site-tree-diagram.md:44`: "| 📄 | SECONDARY | All — about, contact, privacy, terms |"

## R10
- A (CUSTOM) — `kit/process-local.md:35`: "- **CUSTOM**: Home, Locations hub, Services hub, About, Contact (5-7 max; exception: if `category_hub_pages = true`, category hubs also count as CUSTOM and may exceed 7)"
- A — `kit/process-local.md:85`: "- **CUSTOM**: Home, Service Areas hub, Services hub, About, Contact (5-7 max; exception: if `category_hub_pages = true`, category hubs also count as CUSTOM and may exceed 7)"
- A — `kit/process-national.md:60`: "- **CUSTOM**: Home, Solutions hub, Industries hub, Resources hub, Pricing, About, Contact/Demo (7-10 pages)"
- A — `kit/process-national.md:103`: "- **CUSTOM**: Home, Features/Products hub, Pricing, Blog hub, About, Contact/Sign Up"
- A — `kit/process-ecommerce.md:88`: "- **CUSTOM**: Home, Shop hub, Guides hub, About, Contact (5-8 pages)"
- B (HOME) — `kit/process-local.md:143`: "- [ ] Home page uses 🏠 with HOME type (not CUSTOM)"
- B — `subroutines/output/site-tree-diagram.md:169`: "- [ ] Home page uses 🏠 with HOME type"
- B — `kit/contracts.md:15`: "| HOME | 🏠 | Root page (\"/\") |" (same row at :28 national, :39 ecommerce)
- B — home row in all five templates: `kit/architecture-template-physical-location-business.md:35`, `kit/architecture-template-service-area-business.md:37`, `kit/architecture-template-b2b.md:37`, `kit/architecture-template-b2c.md:36`, `kit/architecture-template-ecommerce.md:41`: "🏠 Home | / | HOME | CUSTOM | \"[primary keyword]\""
- B — `subroutines/output/site-tree-diagram.md:57,73,89,112`: "🏠 Home | / | HOME | CUSTOM | ..." (four occurrences)

## R11
- A — `kit/process-ecommerce-addon.md:28`: "3. **Category Pages** — `/shop/[category]/` (📦 CATEGORY, only if 10+ products)"
- B — `subroutines/mapping/product-catalog.md:51`: "- Each category should contain at least 3 products (avoid single-product categories)"

## R12
- A — `kit/process-ecommerce.md:62-67`: "Required functional pages:\n- `/cart/` — Shopping cart (FUNCTIONAL)\n- `/checkout/` — Checkout flow (FUNCTIONAL)\n- `/account/` — Customer account dashboard (FUNCTIONAL)\n- `/account/orders/` — Order history (FUNCTIONAL)\n- `/account/wishlist/` — Saved items (FUNCTIONAL)\n- `/order-tracking/` — Order status lookup (FUNCTIONAL)"
- B — `subroutines/mapping/commerce-pages.md:36-41`: "| `has_accounts = true` | My Account | `/account/` | FUNCTIONAL |\n| `has_accounts = true` | Order History | `/account/orders/` | FUNCTIONAL |\n| `has_wishlist = true` | Wishlist | `/account/wishlist/` | FUNCTIONAL |\n| Always (e-commerce) | Order Tracking | `/order-tracking/` | FUNCTIONAL |"
- B — `subroutines/mapping/commerce-pages.md:89-90`: "- [ ] Account pages present only when `has_accounts = true`\n- [ ] Wishlist page present only when `has_wishlist = true`"

## R13
- A (FUNCTIONAL) — `subroutines/mapping/commerce-pages.md:49`: "| Shipping Policy | `/shipping/` | FUNCTIONAL | Shipping rates, delivery times, methods |"
- A — `subroutines/mapping/commerce-pages.md:50`: "| Returns Policy | `/returns/` | FUNCTIONAL | Return window, process, refund policy |"
- A — `subroutines/mapping/commerce-pages.md:73`: "All functional commerce pages use the FUNCTIONAL template type, marked with the FUNCTIONAL emoji."
- B (SECONDARY) — `kit/process-ecommerce.md:70`: "- `/shipping/` — Shipping information (SECONDARY)"
- B — `kit/process-ecommerce.md:71`: "- `/returns/` — Returns & exchanges policy (SECONDARY)"
- B — `kit/process-ecommerce.md:95`: "- **SECONDARY** (📄): Privacy, terms, shipping, returns, FAQ"
- B — `kit/contracts.md:47`: "| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, returns, shipping) |"
- B — `kit/contracts.md:46`: "| FUNCTIONAL | ⚙️ | Commerce functional pages (cart, checkout, account, wishlist, order tracking) |"
- B — `kit/architecture-template-ecommerce.md:60-61`: "├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | \"shipping policy\"" / "├── 📄 Returns | /returns/ | SECONDARY | SECONDARY | \"returns policy\""
- B — `subroutines/output/site-tree-diagram.md:129-130`: "├── 📄 Shipping | /shipping/ | SECONDARY | SECONDARY | \"shipping policy\"" / "├── 📄 Returns | /returns/ | SECONDARY | SECONDARY | \"returns policy\""
- B — `kit/process-ecommerce-addon.md:30`: "5. **Policy Pages** — `/shipping/`, `/returns/` (📄 SECONDARY, if not already present)" ; `kit/process-ecommerce-addon.md:78-79`: "- `/shipping/` (📄 SECONDARY)\n- `/returns/` (📄 SECONDARY)"

## R14
- A — `libraries/ecommerce-ia-guide.md:227`: "| `rel=\"next\"` and `rel=\"prev\"` | Signal page sequence to search engines |"
- A — `libraries/ecommerce-ia-guide.md:237`: "/shoes/running/?page=2       ← Page 2 (rel=\"prev\" to page 1)"
- A — `libraries/ecommerce-ia-guide.md:238`: "/shoes/running/?page=3       ← Page 3 (rel=\"prev\" to page 2)"
- B — the claim that `rel="next"`/`rel="prev"` is no longer a search-engine signal (the contradicting position is a current Google Search Central statement, not text inside the skill; the quoted lines are the in-scope occurrences).

## R15
- A — `libraries/product-page-guide.md:21`: "| **Unique content** | Do NOT copy manufacturer descriptions (duplicate content penalty) |"
- B — the position that there is no Google "duplicate content penalty" (again a current Google statement, not text inside the skill; the quoted line is the in-scope occurrence).

## R16
- A — `kit/quickref.md:68`: "- Every page has a target keyword and assigned template type"
- B — keyword column "-" cells: `kit/architecture-template-physical-location-business.md:41-44`, `kit/architecture-template-service-area-business.md:43-46`, `kit/architecture-template-b2b.md:54-55`, `kit/architecture-template-b2c.md:51-52`, `kit/architecture-template-ecommerce.md:55-57,62-63`, `subroutines/output/site-tree-diagram.md:66-67,82-83,105-106,125-127,129-132`
- B — `kit/process-ecommerce.md:104`: "- Functional pages: typically no keyword targeting (noindex or thin optimization)"

## R17
- A — `subroutines/mapping/product-catalog.md:25-29`: "| Catalog Size | Depth Strategy | Structure |\n| < 50 | **Flat** | Products listed directly, minimal categorization |\n| 50 – 500 | **Categories** | Departments → Categories → Products |\n| 500+ | **Subcategories** | Departments → Categories → Subcategories → Products |"
- A — `kit/process-ecommerce.md:44-47`: "- < 50 products: flat `/products/[slug]/` recommended\n- 50-500 products: hierarchical under category\n- 500+ products: hierarchical with subcategories"
- B — `libraries/ecommerce-ia-guide.md:26-32`: "| Catalog Size | Recommended Max Depth |\n| < 50 products | 1 level (flat listing) |\n| 50 – 200 | 2 levels (department → product) |\n| 200 – 500 | 2-3 levels (department → category → product) |\n| 500 – 2,000 | 3 levels (department → category → subcategory → product) |\n| 2,000+ | 3-4 levels (consider faceted navigation for further filtering) |"

## R18
- A — `subroutines/mapping/commerce-pages.md:56`: "- **Recommended:** `noindex` for cart, checkout, and account pages"
- A — `subroutines/mapping/commerce-pages.md:62-66`: "| `/cart/` | `noindex` | Session-specific, no SEO value |\n| `/checkout/` | `noindex` | Session-specific, no SEO value |\n| `/account/` | `noindex` | Authenticated content |\n| `/account/orders/` | `noindex` | Authenticated content |\n| `/account/wishlist/` | `noindex` | Authenticated content |"
- A — `subroutines/mapping/commerce-pages.md:92`: "- [ ] `noindex` directives applied to session/authenticated pages"
- B — `kit/process-ecommerce.md:170`: "- [ ] Functional pages marked as noindex or minimal SEO"
- B — `kit/process-ecommerce.md:104`: "- Functional pages: typically no keyword targeting (noindex or thin optimization)"

## R19
- A — `kit/contracts.md:148-149`: "| Contact page (local PLB/SAB — has location details, map, service CTAs) | `CUSTOM` |" / "| Contact page (national/ecommerce — generic form-only) | `SECONDARY` |"
- A — `SKILL.md:311`: "| Contact page | `CUSTOM` (unless generic form-only → `SECONDARY`) |"
- A — `kit/architecture-template-physical-location-business.md:42`: "├── 📂 Contact | /contact/ | CUSTOM | CUSTOM | -" ; `kit/architecture-template-service-area-business.md:44`: "├── 📂 Contact | /contact/ | CUSTOM | CUSTOM | -" ; `subroutines/output/site-tree-diagram.md:65,81`: Contact CUSTOM in local examples.
- B — `kit/architecture-template-b2b.md:53`: "├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | \"contact [company]\""
- B — `kit/architecture-template-b2c.md:50`: "├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | \"contact [company]\""
- B — `kit/architecture-template-ecommerce.md:59`: "├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | \"contact [brand]\""
- B — `subroutines/output/site-tree-diagram.md:104`: "├── 📄 Contact | /contact/ | SECONDARY | SECONDARY | \"contact sales\""

## R20
- A — `subroutines/mapping/content-hub.md:23`: "Select 3-5 pillar topics that represent broad, high-volume keyword themes:"
- A — `SKILL.md:208`: "Returns: - Content hub map with 3-5 pillars"
- A — `libraries/content-hub-guide.md:67`: "**Recommended: 3-5 pillars for most businesses.**"
- B — `libraries/content-hub-guide.md:75`: "| Large / enterprise | 5-7 | Broader topic coverage, more resources |"

## R21
- A — `subroutines/mapping/industry-verticals.md:23`: "Select 4-8 target industries that represent the primary market segments:"
- A — `kit/process-national.md:43`: "- Identify 4-8 target industries"
- A — `SKILL.md:209`: "Returns: - Industry list (4-8 industries)"
- B — `libraries/industry-page-guide.md:177`: "| **Too many industries** | 15+ industry pages with thin content on each | Start with 3-5 strongest verticals, expand with quality content |"

## R22
- A — `libraries/location-page-guide.md:42`: "`/locations/{city-slug}`"
- A — `libraries/location-page-guide.md:45-47`: "- `/locations/summit-nj`\n- `/locations/chatham-nj`\n- `/locations/morristown-nj`"
- A — `libraries/location-page-guide.md:53`: "`/services/{service}/{city}`"
- A — `libraries/location-page-guide.md:55`: "**Example:** `/services/botox/summit-nj` for \"botox Summit NJ\""
- B — `kit/contracts.md:99`: "- Examples: `/services/laser-hair-removal/` ✓, `/services/Laser_Hair_Removal/` ✗" and every other URL in the skill with a trailing slash: `subroutines/structure/url-design.md:25-38`, `subroutines/mapping/plb-locations.md:72-74`, all five templates, all four site-tree examples.

## R23
- A — `kit/contracts.md:91`: "1. Home → 2. **Shop/Categories** → 3. Collections/Brands → 4. Deals/Sale → 5. Blog/Guides → 6. About → 7. Cart/Account"
- B — `kit/process-ecommerce.md:114`: "7. Cart icon + Account icon (top-right utility nav)"
- B — `kit/process-ecommerce.md:118`: "- **Utility nav**: Cart, account, search, wishlist"

## R24
- A — `subroutines/structure/url-design.md:34`: "**E-commerce (max_depth: 3, exception: 4-5):**"
- A — `kit/contracts.md:74`: "| E-commerce | 3 levels | Deep catalog (dept → cat → subcat → product): 4-5 levels | 5 |"
- B — `kit/process-ecommerce.md:16`: "- **IA Depth**: 3-5 levels (department → category → subcategory → product)"
- B — `kit/process-ecommerce.md:127`: "Invoke `subroutines/structure/url-design.md` with `max_depth: 5`."

## R25
- A — `subroutines/mapping/solution-hierarchy.md:56`: "- Keep depth to max 2 levels (solution > feature)"
- A — `subroutines/mapping/solution-hierarchy.md:111`: "- [ ] Max URL depth of 2 levels maintained"
- B — `subroutines/mapping/solution-hierarchy.md:59-62`: "/solutions/campaign-analytics/\n├── /solutions/campaign-analytics/attribution/\n├── /solutions/campaign-analytics/reporting/\n└── /solutions/campaign-analytics/ab-testing/" (3-segment URLs)
- B — `kit/process-national.md:133`: "- `/solutions/[solution]/[feature]/` — sub-solution (3 levels)"
- B — `kit/contracts.md:73`: "| National | 3 levels | Deep resource hierarchies: 4 levels | 4 |" ; `subroutines/structure/url-design.md:29`: "**National (max_depth: 3, exception: 4):**" ; `kit/process-national.md:129`: "Invoke `subroutines/structure/url-design.md` with `max_depth: 4`."

## R26
- A — `kit/contracts.md:135-137`: "### pageType Values\n\n- `CUSTOM` — Bespoke composition; unique layout per page\n- `SECONDARY` — Simple prose wrapper (legal, terms)\n- Named template type — Matches the TYPE column for dynamic route pages (e.g., SERVICE, LOCATION, PRODUCT)"
- A — uppercase pageType cells in all subroutine outputs and all site-tree examples (e.g. `subroutines/output/site-tree-diagram.md:59-67`).
- B — lowercase `*-page` pageType cells in the five templates: `location-page`, `service-page`, `solution-page`, `industry-page`, `resource-page`, `case-study-page`, `category-page`, `product-page`, `buying-guide`, `comparison-page`, `commerce-functional` across `kit/architecture-template-*.md` (31 rows per the parent chart).

## R27
- A — `subroutines/mapping/content-hub.md:9`: "Invoke for any national or ecommerce scope business that needs a content strategy for organic traffic."
- A — `subroutines/mapping/content-hub.md:104-105`: "- Pillar pages: pageType = RESOURCE\n- Spoke pages: pageType = RESOURCE"
- B — `SKILL.md:164-179`: the `ecommerce` route lists `detection/business-scope`, `detection/ecommerce-model`, `mapping/product-catalog`, `mapping/commerce-pages`, `mapping/buying-guides`, `structure/url-design`, `output/site-tree-diagram` — `mapping/content-hub` appears only on the `national-brand` route (:172-179) and `default` does not list it either.
- B — `kit/contracts.md:39-47`: the e-commerce scope template registry lists HOME, CUSTOM, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL, SECONDARY — no RESOURCE type.
