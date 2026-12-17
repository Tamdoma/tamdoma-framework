---
version: "1.0.0"
skill: arch-create-ia
purpose: Shared contracts for all scopes (local, national, ecommerce)
---

# IA Contracts

## Template Type Registry

### Local Scope

| Type | Emoji | Description |
|------|-------|-------------|
| HOME | 🏠 | Root page ("/") |
| CUSTOM | 📂 | Hub pages, About, Contact (5-7 max; exception: may exceed if `category_hub_pages = true`) |
| LOCATION | 📍 | Office landing page (GBP landing page) |
| SERVICE-AREA | 📍 | Geo area page under its office landing page |
| SERVICE-AREA-COMBO | 🔧 | One service in one geo area, under its geo area page, only when a business record asks for it |
| SERVICE | 🔧 | Service page, including a service sold to one customer segment, with `page_role: service` |
| SERVICE-LOCATION | 🔧 | Service in one office city |
| SECONDARY | 📄 | Utility pages (privacy, terms) |

### National Scope

| Type | Emoji | Description |
|------|-------|-------------|
| HOME | 🏠 | Root page ("/") |
| CUSTOM | 📂 | Hub/landing pages |
| SOLUTION | 💡 | Solution/product offering pages |
| INDUSTRY | 🏭 | Industry vertical pages |
| RESOURCE | 📚 | Blog posts, guides, whitepapers |
| SECONDARY | 📄 | Utility pages (contact, privacy, terms, careers) |

### E-commerce Scope

| Type | Emoji | Description |
|------|-------|-------------|
| HOME | 🏠 | Root page ("/") |
| CUSTOM | 📂 | Hub/landing pages |
| PRODUCT | 🛒 | Individual product pages |
| CATEGORY | 📦 | Product category/department pages |
| COLLECTION | 🏷️ | Curated collection/brand pages |
| BUYING-GUIDE | 📖 | "Best X for Y" / "How to choose" pages |
| COMPARISON | ⚖️ | Side-by-side product comparison pages |
| FUNCTIONAL | ⚙️ | Commerce functional pages (cart, checkout, account, wishlist, order tracking) |
| SECONDARY | 📄 | Utility pages (contact, privacy, terms, returns, shipping) |

## Unified Emoji Legend

| Emoji | Type(s) | Scope |
|-------|---------|-------|
| 🏠 | HOME | All |
| 📂 | CUSTOM | All |
| 📍 | LOCATION, SERVICE-AREA | Local |
| 🔧 | SERVICE, SERVICE-LOCATION, SERVICE-AREA-COMBO | Local |
| 💡 | SOLUTION | National |
| 🏭 | INDUSTRY | National |
| 📚 | RESOURCE | National |
| 🛒 | PRODUCT | E-commerce |
| 📦 | CATEGORY | E-commerce |
| 🏷️ | COLLECTION | E-commerce |
| 📖 | BUYING-GUIDE | E-commerce |
| ⚖️ | COMPARISON | E-commerce |
| ⚙️ | FUNCTIONAL | E-commerce |
| 📄 | SECONDARY | All |

## URL Rule

### Count

A level is a non-empty path segment. Home `/` is 0 levels. A URL has at most 2 levels. One exception: a geo page under an office location may sit at `/locations/<location-slug>/<area-slug>/` (3 levels). Query, fragment and trailing slash add nothing to the count. Routes keep the spelling the project's URL policy serves (see Site Tree Format Specification).

### Where It Applies

The rule applies to the local-business (default), national-brand and ecommerce IA routes, and to any route that dispatches arch-create-ia. A targeted route applies it to the new URLs it writes and does not migrate the rest of the site. It does not apply to satellite networks, landing-page offers or technical-seo-fix.

### Kept URLs

Except for the [Local office landing exception](#patterns-per-scope), a page that replaces a live page keeps its URL, even when that URL has 3 segments or sits under `/services/`. The URL depth rule governs new URLs only. Live URLs are the live URLs the business records list. A redirect inventory is not proof that a page is live. When the records name a live site but list no URLs, write that question under Handoff Notes **Open** (the operator reads it at the information-architecture checkpoint) and continue.

Name every kept route in the IA's Handoff Notes **Decisions**, so a later targeted edit and any audit leave it alone. The local worked example below shows one such line.

### Patterns per Scope

**Local**
- A single-city site uses `/` as its landing page. On a site with more than one office city, each office landing page keeps the listed live landing URL or uses `/locations/<city-slug>` if none is listed, subject to the homepage exception below.
- On a site with more than one office city, `/` can hold one office's landing page only when its listed live landing URL is `/` or an operator record assigns `/` to that office (for example `goals/homepage-*.md`). An operator record assigning `/` overrides any other listed landing URL for that office. Give the office a single landing page at `/` and name the office and source under Handoff Notes **Decisions**. For example, “`/` holds the Buffalo office landing page under the operator decision in `goals/homepage-buffalo-landing.md`.”
- Geo Pages: a geo page is `<landing route>/<area-slug>`. When the landing page is `/`, use `/locations/<office>/<area-slug>` with the office key from `phrases.yaml`, and keep `/` as its tree parent and `parent.route`. The URL path does not require an extra location page (the 3-level exception above).
- `/services` is a one-segment hub page with nothing under it in the path.
- Every main service sits at root: `/<service>`.
- Category hubs sit at root `/<category>` and stay opt-in (`category_hub_pages` default false). A category hub's specialised child may sit at `/<category>/<child>`.
- A service-in-town or service-in-area page is `/<service>/<town>`. Use the hyphen form `/<service>-<town>` only when a business record picks it or when the nested form would make 3 segments (a hub child's town page). No page is required at `/<service>`.
- Breadcrumb and link parents come from the IA tree, never from cutting segments off the URL.

**National**
- Solutions at `/solutions/<s>`, industries at `/industries/<i>`.
- The IA's page-or-section decision for a feature is unchanged. A feature that gets its own page is `/solutions/<s>-<feature>`.
- Articles at `/resources/<slug>` or `/blog/<slug>`. Pillars are hub pages at the same level (`/resources/<pillar>`).
- Case studies at `/case-studies/<slug>`.

**E-commerce**
- Products at `/products/<slug>` for every catalog size.
- Each taxonomy level gets its own unique slug under `/shop/<slug>`, for example `/shop/camping` and `/shop/camping-tents`, never `/shop/camping/tents`.
- `/collections/<slug>` for curated sets, `/brands/<slug>`, `/guides/<slug>`, `/compare/<slug>`.
- Hierarchy lives in breadcrumbs and navigation, not in the path.

### Prefixes That Stay

`/locations/`, `/service-areas/`, any geo prefix a business record defines, `/solutions/`, `/industries/`, `/resources/`, `/blog/`, `/case-studies/`, `/products/`, `/shop/`, `/collections/`, `/brands/`, `/guides/`, `/compare/`.

### Worked Examples

Local (two office towns):

```
🏠 Home | / | HOME | CUSTOM | "med spa new jersey"
├── 📂 Locations | /locations | CUSTOM | CUSTOM | "med spa locations"
│   ├── 📍 Summit NJ | /locations/summit-nj | LOCATION | LOCATION | "med spa new jersey summit"
│   │   └── 📍 Chatham | /locations/summit-nj/chatham | SERVICE-AREA | SERVICE-AREA | "med spa new jersey chatham"
│   └── 📍 Morristown NJ | /locations/morristown-nj | LOCATION | LOCATION | "med spa new jersey morristown"
├── 📂 Services | /services | CUSTOM | CUSTOM | "med spa services"
│   ├── 🔧 Botox | /botox | SERVICE | SERVICE | "botox treatments"
│   │   ├── 🔧 Botox in Morristown | /botox/morristown-nj | SERVICE-LOCATION | SERVICE-LOCATION | "botox morristown nj"
│   │   └── 🔧 Botox in Summit | /services/botox/summit-nj | SERVICE-LOCATION | SERVICE-LOCATION | "botox summit nj"
│   └── 🔧 Laser Hair Removal | /laser-hair-removal | SERVICE | SERVICE | "laser hair removal"
├── 📂 About | /about | CUSTOM | CUSTOM | "about med spa"
├── 📂 Contact | /contact | CUSTOM | CUSTOM | "contact med spa"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

Kept row: `/services/botox/summit-nj` stays because it replaces a live page the business records list. Example Decisions line (an example, not a required spelling): `Kept live URL /services/botox/summit-nj: it replaces the live page the business records list.`

National (B2B):

```
🏠 Home | / | HOME | CUSTOM | "payroll software"
├── 📂 Solutions | /solutions | CUSTOM | CUSTOM | "payroll solutions"
│   ├── 💡 Payroll | /solutions/payroll | SOLUTION | SOLUTION | "payroll platform"
│   │   └── 💡 Payroll Tax Filing | /solutions/payroll-tax-filing | SOLUTION | SOLUTION | "payroll tax filing software"
│   └── 💡 Time Tracking | /solutions/time-tracking | SOLUTION | SOLUTION | "employee time tracking"
├── 📂 Industries | /industries | CUSTOM | CUSTOM | "payroll by industry"
│   ├── 🏭 Healthcare | /industries/healthcare | INDUSTRY | INDUSTRY | "healthcare payroll"
│   └── 🏭 Restaurants | /industries/restaurants | INDUSTRY | INDUSTRY | "restaurant payroll"
├── 📂 Resources | /resources | CUSTOM | CUSTOM | "payroll resources"
│   └── 📚 Payroll Compliance | /resources/payroll-compliance | RESOURCE | RESOURCE | "payroll compliance"
│       └── 📚 Overtime Rules by State | /resources/overtime-rules-by-state | RESOURCE | RESOURCE | "overtime rules by state"
├── 📂 Case Studies | /case-studies | CUSTOM | CUSTOM | "payroll case studies"
│   └── 📂 Clinic Group Case Study | /case-studies/clinic-group | CUSTOM | CUSTOM | "clinic payroll case study"
└── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact payroll sales"
```

E-commerce:

```
🏠 Home | / | HOME | CUSTOM | "outdoor gear store"
├── 📂 Shop | /shop | CUSTOM | CUSTOM | "shop outdoor gear"
│   └── 📦 Camping | /shop/camping | CATEGORY | CATEGORY | "camping gear"
│       └── 📦 Camping Tents | /shop/camping-tents | CATEGORY | CATEGORY | "camping tents"
│           ├── 🛒 Ridge 2P Tent | /products/ridge-2p-tent | PRODUCT | PRODUCT | "ridge 2p tent"
│           └── 🛒 Summit 4P Tent | /products/summit-4p-tent | PRODUCT | PRODUCT | "summit 4p tent"
├── 🏷️ Ultralight Picks | /collections/ultralight | COLLECTION | COLLECTION | "ultralight gear"
├── 📖 How to Choose a Tent | /guides/how-to-choose-a-tent | BUYING-GUIDE | BUYING-GUIDE | "how to choose a tent"
├── ⚖️ Ridge vs Summit | /compare/ridge-vs-summit | COMPARISON | COMPARISON | "ridge vs summit tent"
└── 📄 Contact | /contact | SECONDARY | SECONDARY | "contact outdoor store"
```

## Navigation Ordering Rules

### Local
1. Home → 2. **Locations** (TOP PRIORITY, omitted when the site has one office city) → 3. Services → 4. About → 5. Contact

### National — B2B
1. Home → 2. **Solutions/Products** → 3. Industries → 4. Resources → 5. Pricing → 6. About → 7. Contact/Demo

### National — B2C
1. Home → 2. **Products/Features** → 3. Pricing → 4. Resources/Blog → 5. About → 6. Sign Up/Get Started (CTA button)

### E-commerce
1. Home → 2. **Shop/Categories** → 3. Collections/Brands → 4. Deals/Sale → 5. Blog/Guides → 6. About → 7. Cart/Account

## Slug Format

- Lowercase, hyphens between words
- No underscores, no trailing numbers unless meaningful
- No stop words unless necessary
- Match URL to page title intent
- Examples: `/laser-hair-removal` ✓, `/Laser_Hair_Removal` ✗

## Navigation Output Contract

The navigation deliverable must clearly indicate whether items are pages or groupings.

**Non-clickable headers** (grouping only, no URL):
```
Services (dropdown):
  CORE SERVICES (header - no link)
    - Repair → /repair
```

- Do NOT have URLs
- Do NOT appear in the site tree diagram
- Breadcrumbs skip non-clickable levels

**Clickable links** (actual pages with URLs):
```
Services (dropdown):
  Core Services → /core-services
    - Repair → /repair
```

- ARE counted in page totals
- DO appear in site tree diagram

## Site Tree Format Specification

```
[emoji] Page Name | /url | TYPE | pageType | "target keyword"
```

The `## Page Hierarchy` tree is the only IA form. A flat `## Page Inventory` list is refused (`IA_TREE_INVALID`), as is a row prefix with no `├` or `└` or a nested row with no row above it.

Routes are written in the form the project's URL policy serves (the `fileUrl` form — slash-free for the kit default `never`+`file`, root `/`); for an existing project, read the policy from `<project_root>/.build-published.json`.

### Keyword Ownership

- Each indexable URL owns one primary keyword that no other URL holds. A variant that differs only by a page-type word ("X" vs "X guide", "shop X", "buy X") is the same keyword.
- A noindex page carries `-`.
- Write every page's keyword in one pass. Then read all keywords as one list and fix any two rows that claim the same query: give the query to the page that answers it, and give the other page the query it answers itself.

### Keyword Cells

Each service has one main keyword across all offices, `phrases.yaml` `main_keywords`: never the search language's "near me" words and never an office city name in any listed form. On the local route `plan-pages.ts` prints `main_keywords`, `cells` and `geo_cells`; copy each printed cell into its row. City cells take the office's first `city_names` form from `phrases.yaml` and geo cells take the geo area's `name` when it differs from the record; page addresses keep the English office city slug.

- When `/` is an office landing under the [Local URL rule](#patterns-per-scope), use that office's landing cell. Otherwise `/` holds the homepage term plus the market region name, or the term alone when `market_regions` is empty or its first entry does not cover every office (`covers_all: false`).
- An office landing holds the homepage term plus the city name. A geo page holds the homepage term plus the area name.
- An office service page holds the main keyword plus the city name. A geo service page holds the main keyword plus the area name, composed from `main_keywords` and the `geo_cells` areas.
- A `/<service>` hub holds the main keyword plus the same market region name under the same `market_regions[0].covers_all` rule, or the main keyword alone.
- A term that already names its place is the cell alone.
- Offering pages hold their bare query. Other pages follow Keyword Ownership.
- The operator may change any cell at the `information-architecture` checkpoint.
- When the homepage term is also an offering's query, exactly one of the two rows holds it and the other takes another phrase. Name the choice in Handoff Notes **Decisions**.

### pageType Values

- `CUSTOM` — Bespoke composition; unique layout per page
- `SECONDARY` — Simple prose wrapper (legal, terms)
- Named template type — Matches the TYPE column for dynamic route pages (e.g., SERVICE, LOCATION, PRODUCT)

**Classification rules:**
| Condition | pageType |
|-----------|----------|
| Homepage | `CUSTOM` |
| About page | `CUSTOM` |
| Pricing page | `CUSTOM` |
| 404 page | `CUSTOM` |
| Dynamic route pages | Named template type (same as TYPE column) |
| Legal pages (privacy, terms) | `SECONDARY` |
| Contact page (local PLB/SAB — has location details, map, service CTAs) | `CUSTOM` |
| Contact page (national/ecommerce — generic form-only) | `SECONDARY` |
| When uncertain | `CUSTOM` |

### Tree Structure Rules

- Use `├──` for intermediate child nodes
- Use `└──` for last child node
- Use `│` for vertical continuation lines
- Indent child nodes with proper spacing to align with parent
- All pages at same depth level should align vertically
- Every page has exactly five columns: Name | URL | TYPE | pageType | Keyword

## Page Plan

`page-plan.yaml` is `{routes: [entry]}`, one entry per tree row, in tree order. Keys are strict: no other key is allowed at any depth.

| Key | Holds | Present on |
|-----|-------|------------|
| `route` | The tree row's route | Every entry |
| `page_role` | One role from the table below | Required on local, optional on national and e-commerce |
| `pages` | `phrases.yaml` page keys the route answers | Routes that answer page keys |
| `services` | `phrases.yaml` services the route covers | Routes that cover services |
| `reads` | Competition read ids behind the route | Routes with a read |
| `offices` | `[{office, office_type}]`, `office_type` from `facts/gbp-profiles.yaml` | `gbp_landing_page` only |
| `locks` | `[topic]`: the offices' secondary GBP categories in record order | `gbp_landing_page` only |
| `landing_services` | `[service]`: services whose rivals rank their home or location page for them | `gbp_landing_page` only |
| `office`, `area` | Parent office and geo area | `geo_area` and `geo_service` only |
| `parent` | `{route, lock?}`: a `gbp_landing_page` route, and one of its locks | Entries linked up to a landing page |
| `name` | Tree column 1, emoji removed. Stamped by `scripts/stamp-page-plan.ts`, never written by the model | Every entry |
| `type` | Tree TYPE column. Stamped by `scripts/stamp-page-plan.ts`, never written by the model | Every entry |
| `page_type` | Tree pageType column. Stamped by `scripts/stamp-page-plan.ts`, never written by the model | Every entry |
| `keyword` | Tree keyword column, quotes removed, `-` kept. Stamped by `scripts/stamp-page-plan.ts`, never written by the model | Every entry |
| `tree_parent` | The nearest ancestor row's route, as the tree writes it. Stamped by `scripts/stamp-page-plan.ts`, never written by the model | Every entry but root rows |
`pages`, `services` and `reads` are always lists, written only where they apply. There is no `serp`, `geo_areas`, `borrows`, singular `service`, `read` or `page`, or version field.

The IA model writes `landing_services` on each `gbp_landing_page` entry from the `landing_services` rows `plan-pages.ts` prints; its bands share the merge settings (`merge_min_shared`, `keep_max_shared` in `merge_bands`). `check-page-plan` refuses `LANDING_SERVICES_MISMATCH` when an entry misses a landing-band service of its offices or lists a service outside the landing and model bands.

Write no `reads` on a geo entry: geo entries carry no `reads`; the stamp drops a `reads` key on them and the check refuses it. The office city in a page address is the city of the office's `phrases.yaml` `read_place`; its keyword city is the first `city_names` form. The IA needs no `language_code`, so it still works from a `phrases.yaml` without one. A `geo_area` holds no `services`; a `geo_service` holds one service, one of the services of its office's `city_service` routes. A `geo_service` holds `office` and `area` of a planned `geo_area` entry and `parent` that office's landing page.

| page_role | Allowed TYPE |
|-----------|--------------|
| `home` | HOME |
| `gbp_landing_page` | HOME, LOCATION |
| `service` | SERVICE |
| `city_service` | SERVICE, SERVICE-LOCATION |
| `geo_area` | SERVICE-AREA |
| `geo_service` | SERVICE-AREA-COMBO |
| `hub` | CUSTOM |
| `utility` | CUSTOM, SECONDARY |
| `offering` | SOLUTION, INDUSTRY, CATEGORY, PRODUCT, COLLECTION |
| `article` | RESOURCE, BUYING-GUIDE, COMPARISON |
| `functional` | FUNCTIONAL |

## Recorded Facts

No page is planned when it contradicts a recorded business fact, for example no pricing page when `business/info.md` says prices are not published. Write the conflict under Handoff Notes **Open**.

## Frontmatter

| Field | Scope | Value |
|-------|-------|-------|
| `project` | All | Project slug |
| `business-type` | Local | `PLB` when any office in `facts/gbp-profiles.yaml` is `plb`, else `SAB` |
| `business-type` | National, e-commerce | `national`, `ecommerce` |
| `business-model` | National | `facts/market.yaml` `business_model` |
| `ecommerce-model` | E-commerce | `facts/market.yaml` `ecommerce_model` |
