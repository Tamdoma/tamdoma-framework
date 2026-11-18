# Intake: ia-revamp

## Scope

Revamp the Information Architecture phase (`arch-create-ia`). The local route gets the operator's local IA spec: single vs multi-location root routing mirroring the Google Business Profile (GBP) categories, profit-filtered 1:1 service pages with upward parent links, YMYL trust slots, and a pre-wired footer support hub, handing `page_role` flags, secondary-category H2 locks and query/city pairs to Wireframing and SEO Planning. The whole IA skill (all routes and blueprints) gets researched and its subroutines and tasks optimized for speed and efficiency under the same principles, built to framework patterns. Second chart of the session, paired with `serp-wireframing`.

## Provenance

- Operator: 2026-11-14 door message 2 (pasted local IA spec plus note)
- Operator: 2026-11-14 mid-turn message 3 (ignore URL structure)

## Source: operator 2026-11-14 door message 2

# Local Business Information Architecture (IA) Subroutine Revamp

## 1. Main Intent

This specification revamps the **Information Architecture (IA) phase subroutine** specifically for **Local Business Websites**.

Instead of inventing arbitrary page trees, the local IA subroutine builds a deterministic site hierarchy that mirrors the client's **Google Business Profile (GBP)** taxonomy 1:1, enforces flat root-level service URLs, embeds risk-reduction trust slots for AI search agents, and pre-wires an isolated footer hub for future monthly SEO ("Charting") without cluttering commercial pages.

---

## 2. Core Rules for the Local IA Subroutine

### Rule 1: Single-Location vs. Multi-Location Root Routing
Before generating the sitemap, the agent checks with the operator whether the client operates **one physical location** or **multiple locations**:

* **Path A — Single-Location Business (Homepage = GBP Landing Page):**
  * The **Homepage** serves directly as the primary GBP Location Landing Page and **must go through the SERP Wireframing phase**.
  * Its primary `H1` scope mirrors the client's **Primary GBP Category + Target City** (e.g., *Medical Spa in Summit, NJ* or *Emergency Plumber in Houston, TX*).
  * Its core `H2` category sections mirror the client's **Secondary GBP Categories**.
  * Ban generic company history or founder origin stories from the opening fold; lead immediately with transactional scope, location proof, and core capabilities.
* **Path B — Multi-Location Business (Location Pages = GBP Landing Pages):**
  * The **Homepage** remains the overarching **Main Brand Page** (establishing corporate identity, brand authority, and multi-location navigation).
  * Each physical branch receives a dedicated **Location Landing Page**, which acts as that branch's GBP URL, enters SERP Wireframing, and locks its `H1` to **Primary GBP Category + Branch City** and its `H2`s to **Secondary GBP Categories**.

### Rule 2: Profit-Filtered 1:1 Core Service Pages (Flat Hierarchy)
* **1:1 GBP Service Nodes:** Every high-value commercial service under the client's GBP categories (confirmed with the operator during intake) receives its own standalone **Service Page**.
* **Commercial Margin Filter:** Never generate standalone pages for cheap, low-margin nuisance tasks the client does not want calls for (e.g., skip *"unclogging a minor sink drain"* and build *"main sewer line replacement"*).
* **Flat Root-Level URLs & 1:1 Scope:** Assign flat, root-level slugs (`/[service]-[city]/`, such as `/botox-summit-nj/`) rather than deep subfolder chains. Each page targets strictly **one service + city** without mixing multiple services on the same URL.
* **Upward Parent Category Link:** Every child Service Page links directly back upward to its corresponding parent Secondary Category `H2` section on the GBP Landing Page (Homepage for single-location; branch Location Page for multi-location).

```
          [ GBP LANDING PAGE: Homepage (1 Loc) or Branch Page (Multi-Loc) ]
          - H1: Primary GBP Category + City
          - H2: Secondary GBP Category A  |  H2: Secondary GBP Category B
                                          ^
                                          | (Upward Parent Category Links)
            +-----------------------------+-----------------------------+
            |                             |                             |
   [ Service Page 1 ]            [ Service Page 2 ]            [ Service Page 3 ]
   /service-a-city/              /service-b-city/              /service-c-city/
   (Flat 1:1 Root URL)           (Flat 1:1 Root URL)           (Flat 1:1 Root URL)
```

### Rule 3: Agentic Qualification & YMYL Trust Architecture
Human raters (RaterHub) and AI answer engines (Google AI Mode, ChatGPT Search, Perplexity) evaluate local businesses to minimize user risk—especially in medical, legal, financial, and home-emergency verticals. The IA subroutine must ensure the site structure allocates explicit slots on core pages (and a verified About/Credentials node) for:
* **Transparent Pricing Frameworks:** Unit rates, starting price bands, or concrete cost variables so buyers and AI agents are never left guessing.
* **Explicit Service Boundaries (Anti-Personas):** Clear statements on what the business does *not* handle or who a treatment/service is *not* suitable for (e.g., medical contraindications, minimum project scopes).
* **Verifiable Operational & Entity Proof:** Named practitioner/technician credentials and license numbers, real dispatch/response windows, specialized equipment used, physical street address with transit/landmark anchors, and verified external directory/citation profile links.

### Rule 4: Pre-Wiring the Discreet Footer Support Hub
To protect conversion rates and prevent navigation clutter (`clutterScore`) when ongoing monthly SEO starts:
* **Clean Main Navigation:** Restrict the top header menu strictly to core commercial categories, high-value services, locations, proof/about, and primary conversion CTAs.
* **Isolated Footer Hook:** Create a single discreet link in the **Website Footer** pointing to an isolated **Supporting Content Hub** index page (e.g., `/resources/` or `/local-guides/`). During initial buildout this hub can stay minimal or empty, serving as the pre-wired container where all post-launch monthly **Charting** pages will live.

---

## 3. Handoff to Wireframing & SEO Planning

When the Local IA Subroutine finishes, it passes the locked page list forward with:
1. Explicit `page_role` flags (`gbp_landing_page`, `brand_homepage`, `core_service_page`, `trust_credentials_page`, `footer_support_hub`).
2. Mandatory Secondary GBP Category `H2` locks attached to every `gbp_landing_page` so Wireframing preserves them alongside SERP-extracted sections.
3. Flat 1:1 target query + city pairs and upward parent link targets attached to every `core_service_page`.

 <- This will be the second chart, or whatever you decide, but this is the information architecture phase change for local SEO only. But we need to revamp information architecture in general so you can find the best information, and this is only going to be for the local SEO. So, look at how we can optimize the subroutines and tasks completely to make everything more efficient, faster, and to adhere to these principles. As I said, this is for local SEO, but we also have to do research on all other types of websites and blueprints that we have in the framework. As far as the names for consultants go, you can do the "fw2, fw3...." pattern for the new charting tab (this one, this is the second charting tab that's open). Fix it yourself first with consultants.

## Source: operator 2026-11-14 mid-turn message 3

From my previous prompt, ignore the URL structure. We already resolved the URL structure, how it will be, but all the other principles stay.

## Agent findings

- Conflict with a landed operator decision: chart `issues/chart/website-url-rule` (#620, handed off 2026-11-14) locked "URLs of at most 2 path segments and no `/services/` prefix, a service in a town at `/<service>/<town>/`", with the rule home in `arch-create-ia` `kit/contracts.md` (URL Rule section). This spec's Rule 2 asks for flat `/[service]-[city]/`. The `serp-wireframing` brief (section 4) asks for the same flat slugs from SEO Planning. Recent commits c511720e62..bec2209396 re-recorded keyword-intent and arch-create-ia on the URL Rule. Resolved by operator mid-turn message 3: the URL Rule stands, the spec's URL parts are ignored, every other principle stays.
- `arch-create-ia` routes today: `default` (local: detection/business-type, mapping/plb-locations, mapping/sab-service-areas, structure/url-design, output/site-tree-diagram), `ecommerce`, `national-brand`, `targeted`. Kit holds per-scope process files (process-local, process-national, process-ecommerce, process-ecommerce-addon) and five architecture templates (PLB, SAB, B2B, B2C, e-commerce). Script: `scripts/check-keyword-duplicates.ts`.
- The spec calls monthly SEO "Charting"; in this framework "chart" also names this issue door. The two are unrelated.

## Autopilot switch 2026-11-15 (operator, verbatim)

"autopilot, but give me the signposts for both first, and then you do full autopilot. I want to steer in the right direction. The signposts can be detailed, so the steering is where I want it to go."

Operator 2026-11-15 (door t1tm, mid-turn), verbatim: "One more addition, for non local website projects, the location should be their widest coverage area, based on infering it from the shared business folder. Is that clear?"
