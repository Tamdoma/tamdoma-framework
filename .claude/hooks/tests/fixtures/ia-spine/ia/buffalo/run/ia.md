---
created: 2026-11-17
skill: arch-create-ia
business-type: PLB
status: draft
project: buffalo-exterminators
---

# Buffalo Exterminators - Site Architecture

## Legend

| Emoji | Type |
|-------|------|
| 🏠 | HOME (root page only) |
| 📂 | CUSTOM (hub/landing pages, 5-7 max) |
| 📍 | LOCATION (office landing page) / SERVICE-AREA (geo page) |
| 🔧 | SERVICE / SERVICE-LOCATION |
| 📄 | SECONDARY (utility pages) |

**Line Format:** `[emoji] Page Name | route | TYPE | pageType | "keyword"`

## Page Hierarchy

Three offices in three towns (Buffalo and Niagara Falls are storefronts, Sanborn is a service-area office). Each town gets a landing page and one page per service. Each service also gets one hub. Geo pages sit under their office landing page.

```
🏠 Home | / | HOME | CUSTOM | "pest control"
├── 📂 Locations | /locations | CUSTOM | CUSTOM | "western new york pest control offices"
│   ├── 📍 Buffalo, NY | /locations/buffalo-ny | LOCATION | LOCATION | "pest control buffalo"
│   │   ├── 📍 Alden | /locations/buffalo-ny/alden | SERVICE-AREA | SERVICE-AREA | "pest control alden"
│   │   ├── 📍 Amherst | /locations/buffalo-ny/amherst | SERVICE-AREA | SERVICE-AREA | "pest control amherst"
│   │   ├── 📍 Cheektowaga | /locations/buffalo-ny/cheektowaga | SERVICE-AREA | SERVICE-AREA | "pest control cheektowaga"
│   │   ├── 📍 Clarence | /locations/buffalo-ny/clarence | SERVICE-AREA | SERVICE-AREA | "pest control clarence"
│   │   ├── 📍 Depew | /locations/buffalo-ny/depew | SERVICE-AREA | SERVICE-AREA | "pest control depew"
│   │   ├── 📍 East Aurora | /locations/buffalo-ny/east-aurora | SERVICE-AREA | SERVICE-AREA | "pest control east aurora"
│   │   ├── 📍 Eden | /locations/buffalo-ny/eden | SERVICE-AREA | SERVICE-AREA | "pest control eden"
│   │   ├── 📍 Hamburg | /locations/buffalo-ny/hamburg | SERVICE-AREA | SERVICE-AREA | "pest control hamburg"
│   │   ├── 📍 Kaisertown | /locations/buffalo-ny/kaisertown | SERVICE-AREA | SERVICE-AREA | "pest control kaisertown"
│   │   ├── 📍 Kenmore | /locations/buffalo-ny/kenmore | SERVICE-AREA | SERVICE-AREA | "pest control kenmore"
│   │   ├── 📍 Lackawanna | /locations/buffalo-ny/lackawanna | SERVICE-AREA | SERVICE-AREA | "pest control lackawanna"
│   │   ├── 📍 Lancaster | /locations/buffalo-ny/lancaster | SERVICE-AREA | SERVICE-AREA | "pest control lancaster"
│   │   ├── 📍 North Buffalo | /locations/buffalo-ny/north-buffalo | SERVICE-AREA | SERVICE-AREA | "pest control north buffalo"
│   │   ├── 📍 Orchard Park | /locations/buffalo-ny/orchard-park | SERVICE-AREA | SERVICE-AREA | "pest control orchard park"
│   │   ├── 📍 West Seneca | /locations/buffalo-ny/west-seneca | SERVICE-AREA | SERVICE-AREA | "pest control west seneca"
│   │   └── 📍 Williamsville | /locations/buffalo-ny/williamsville | SERVICE-AREA | SERVICE-AREA | "pest control williamsville"
│   ├── 📍 Niagara Falls, NY | /locations/niagara-falls-ny | LOCATION | LOCATION | "pest control niagara falls"
│   │   ├── 📍 Grand Island | /locations/niagara-falls-ny/grand-island | SERVICE-AREA | SERVICE-AREA | "pest control grand island"
│   │   ├── 📍 Lewiston | /locations/niagara-falls-ny/lewiston | SERVICE-AREA | SERVICE-AREA | "pest control lewiston"
│   │   ├── 📍 Tonawanda | /locations/niagara-falls-ny/tonawanda | SERVICE-AREA | SERVICE-AREA | "pest control tonawanda"
│   │   └── 📍 Youngstown | /locations/niagara-falls-ny/youngstown | SERVICE-AREA | SERVICE-AREA | "pest control youngstown"
│   └── 📍 Sanborn, NY | /locations/sanborn-ny | LOCATION | LOCATION | "pest control sanborn"
│       ├── 📍 East Amherst | /locations/sanborn-ny/east-amherst | SERVICE-AREA | SERVICE-AREA | "pest control east amherst"
│       ├── 📍 Gasport | /locations/sanborn-ny/gasport | SERVICE-AREA | SERVICE-AREA | "pest control gasport"
│       ├── 📍 Getzville | /locations/sanborn-ny/getzville | SERVICE-AREA | SERVICE-AREA | "pest control getzville"
│       ├── 📍 Lockport | /locations/sanborn-ny/lockport | SERVICE-AREA | SERVICE-AREA | "pest control lockport"
│       └── 📍 Wheatfield | /locations/sanborn-ny/wheatfield | SERVICE-AREA | SERVICE-AREA | "pest control wheatfield"
├── 📂 Services | /services | CUSTOM | CUSTOM | "exterminator services"
│   ├── 🔧 Bed Bug Exterminator | /bed-bugs | SERVICE | SERVICE | "bed bug exterminator"
│   │   ├── 🔧 Bed Bug Exterminator in Buffalo, NY | /bed-bugs/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator buffalo"
│   │   ├── 🔧 Bed Bug Exterminator in Niagara Falls, NY | /bed-bugs/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator niagara falls"
│   │   └── 🔧 Bed Bug Exterminator in Sanborn, NY | /bed-bugs/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator sanborn"
│   ├── 🔧 Rodent Control | /rodents | SERVICE | SERVICE | "rodent exterminator"
│   │   ├── 🔧 Rodent Control in Buffalo, NY | /rodents/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent exterminator buffalo"
│   │   ├── 🔧 Rodent Control in Niagara Falls, NY | /rodents/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent control niagara falls"
│   │   └── 🔧 Rodent Control in Sanborn, NY | /rodents/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent control sanborn"
│   ├── 🔧 Ant Control | /ants | SERVICE | SERVICE | "ant exterminator"
│   │   ├── 🔧 Ant Control in Buffalo, NY | /ants/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator buffalo"
│   │   ├── 🔧 Ant Control in Niagara Falls, NY | /ants/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator niagara falls"
│   │   └── 🔧 Ant Control in Sanborn, NY | /ants/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator sanborn"
│   ├── 🔧 Bee Removal | /bees | SERVICE | SERVICE | "bee removal near me"
│   │   ├── 🔧 Bee Removal in Buffalo, NY | /bees/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee removal buffalo"
│   │   ├── 🔧 Bee Removal in Niagara Falls, NY | /bees/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee removal niagara falls"
│   │   └── 🔧 Bee Removal in Sanborn, NY | /bees/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee removal sanborn"
│   ├── 🔧 Cockroach Exterminator | /cockroaches | SERVICE | SERVICE | "cockroach exterminator"
│   │   ├── 🔧 Cockroach Exterminator in Buffalo, NY | /cockroaches/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator buffalo"
│   │   ├── 🔧 Cockroach Exterminator in Niagara Falls, NY | /cockroaches/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator niagara falls"
│   │   └── 🔧 Cockroach Exterminator in Sanborn, NY | /cockroaches/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator sanborn"
│   ├── 🔧 Wasp Removal | /wasps | SERVICE | SERVICE | "wasp exterminator"
│   │   ├── 🔧 Wasp Removal in Buffalo, NY | /wasps/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator buffalo"
│   │   ├── 🔧 Wasp Removal in Niagara Falls, NY | /wasps/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator niagara falls"
│   │   └── 🔧 Wasp Removal in Sanborn, NY | /wasps/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator sanborn"
│   ├── 🔧 Mouse Control | /mice | SERVICE | SERVICE | "mouse exterminator near me"
│   │   ├── 🔧 Mouse Control in Buffalo, NY | /mice/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator buffalo"
│   │   ├── 🔧 Mouse Control in Niagara Falls, NY | /mice/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator niagara falls"
│   │   └── 🔧 Mouse Control in Sanborn, NY | /mice/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator sanborn"
│   ├── 🔧 Mosquito Exterminator | /mosquitoes | SERVICE | SERVICE | "mosquito control near me"
│   │   ├── 🔧 Mosquito Exterminator in Buffalo, NY | /mosquitoes/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito control buffalo"
│   │   ├── 🔧 Mosquito Exterminator in Niagara Falls, NY | /mosquitoes/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito control niagara falls"
│   │   └── 🔧 Mosquito Exterminator in Sanborn, NY | /mosquitoes/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito control sanborn"
│   ├── 🔧 Rat Exterminator | /rats | SERVICE | SERVICE | "rat exterminator"
│   │   ├── 🔧 Rat Exterminator in Buffalo, NY | /rats/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator buffalo"
│   │   ├── 🔧 Rat Exterminator in Niagara Falls, NY | /rats/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator niagara falls"
│   │   └── 🔧 Rat Exterminator in Sanborn, NY | /rats/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator sanborn"
│   ├── 🔧 Flea Exterminator | /fleas | SERVICE | SERVICE | "flea exterminator"
│   │   ├── 🔧 Flea Exterminator in Buffalo, NY | /fleas/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator buffalo"
│   │   ├── 🔧 Flea Exterminator in Niagara Falls, NY | /fleas/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator niagara falls"
│   │   └── 🔧 Flea Exterminator in Sanborn, NY | /fleas/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator sanborn"
│   ├── 🔧 Fly Exterminator | /flies | SERVICE | SERVICE | "fly exterminator"
│   │   ├── 🔧 Fly Exterminator in Buffalo, NY | /flies/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator buffalo"
│   │   ├── 🔧 Fly Exterminator in Niagara Falls, NY | /flies/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator niagara falls"
│   │   └── 🔧 Fly Exterminator in Sanborn, NY | /flies/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator sanborn"
│   └── 🔧 Tick Exterminator | /ticks | SERVICE | SERVICE | "tick exterminator"
│       ├── 🔧 Tick Exterminator in Buffalo, NY | /ticks/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator buffalo"
│       ├── 🔧 Tick Exterminator in Niagara Falls, NY | /ticks/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator niagara falls"
│       └── 🔧 Tick Exterminator in Sanborn, NY | /ticks/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator sanborn"
├── 📂 About | /about | CUSTOM | CUSTOM | "about buffalo exterminators"
├── 📂 Contact | /contact | CUSTOM | CUSTOM | "contact buffalo exterminators"
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count | Pages |
|--------------|-------|-------|
| HOME | 1 | / |
| CUSTOM | 4 | /locations, /services, /about, /contact |
| LOCATION | 3 | /locations/buffalo-ny, /locations/niagara-falls-ny, /locations/sanborn-ny |
| SERVICE-AREA | 25 | 25 routes (see tree) |
| SERVICE | 12 | /bed-bugs, /rodents, /ants, /bees, /cockroaches, /wasps, /mice, /mosquitoes, /rats, /fleas, /flies, /ticks |
| SERVICE-LOCATION | 36 | 36 routes (see tree) |
| SECONDARY | 2 | /privacy, /terms |
| **Total** | **83** | |

`category_hub_pages` is false. Service categories are not pages.

## Page Details

| Page | URL | Role |
|------|-----|------|
| Home | / | Brand homepage for "pest control". Links to the three office pages and the twelve service hubs. |
| Locations | /locations | Lists the three offices with address, phone and areas served. |
| Office landing pages | /locations/buffalo-ny, /locations/niagara-falls-ny, /locations/sanborn-ny | GBP landing page for each office. Links to that office's geo pages and city service pages. |
| Geo pages | Under each office route, for example /locations/buffalo-ny/amherst | One page per served area with recorded local facts. |
| Services | /services | Lists the twelve services. |
| Service hubs | Root service routes, for example /bed-bugs | One page per pest. Links to its three city pages. |
| City service pages | Service route plus office slug, for example /bed-bugs/buffalo-ny | One service in one office town. |
| About | /about | Licences, insurance and the service commitment from facts/trust.yaml. |
| Contact | /contact | All three offices with address, phone and map. |
| Privacy Policy, Terms of Service | /privacy, /terms | Legal text. |

Sections are not set here. Wireframing owns them.

## Handoff Notes

### Decisions

- No service pair merges. The selection marks all 66 service pairs `keep`: 45 share at most one real competitor page in every city, and the 21 pairs with flies or ticks have no read. Every service keeps its own hub and city pages.
- Homepage term "pest control" is not any offering's query, so `/` holds it alone. Each office landing page holds "pest control" plus its city.
- City service keywords drop "near me" when the city name is added (for example "bee removal near me" becomes "bee removal buffalo"). The city replaces the "near me" place signal. Service hubs keep the bare query with "near me".
- Kept live URL /locations/buffalo-ny: it replaces the live Buffalo location page the business records list.
- Kept live URL /locations/niagara-falls-ny: it replaces the live Niagara Falls location page the business records list.
- Kept live URL /locations/sanborn-ny: it replaces the live Sanborn location page the business records list.
- Service routes use the service keys at root (`/bed-bugs`, `/rodents`). City service pages add the office slug to the service route (`/bed-bugs/buffalo-ny`), using the office slugs of the live location URLs.

### Open

- Unread pages (no competition read). They keep their own routes:
  - city/buffalo/flies: service_limit (past the per-office service read limit)
  - city/buffalo/ticks: service_limit (past the per-office service read limit)
  - city/niagara-falls/flies: service_limit (past the per-office service read limit)
  - city/niagara-falls/ticks: service_limit (past the per-office service read limit)
  - city/sanborn/flies: service_limit (past the per-office service read limit)
  - city/sanborn/ticks: service_limit (past the per-office service read limit)
  - service/flies: hub_term (hub term not read)
  - service/ticks: hub_term (hub term not read)
- Title suggestion for sanborn-ny / fleas (thin read, 2 real competitors on page 1): "flea pest control", volume 10. Source title: "Fleas Pest Control Treatment & Removal Services" (orkin.com). The plan keeps "flea exterminator". Accepting it runs through the targeted route.
- Geo pages (no search volume):
  - Alden: parent office buffalo-ny, 8 facts
  - Amherst: parent office buffalo-ny, 9 facts
  - Cheektowaga: parent office buffalo-ny, 10 facts
  - Clarence: parent office buffalo-ny, 10 facts
  - Depew: parent office buffalo-ny, 10 facts
  - East Aurora: parent office buffalo-ny, 9 facts
  - Eden: parent office buffalo-ny, 9 facts
  - Hamburg: parent office buffalo-ny, 9 facts
  - Kaisertown: parent office buffalo-ny, 9 facts
  - Kenmore: parent office buffalo-ny, 9 facts
  - Lackawanna: parent office buffalo-ny, 10 facts
  - Lancaster: parent office buffalo-ny, 10 facts
  - North Buffalo: parent office buffalo-ny, 9 facts
  - Orchard Park: parent office buffalo-ny, 8 facts
  - West Seneca: parent office buffalo-ny, 10 facts
  - Williamsville: parent office buffalo-ny, 8 facts
  - Grand Island: parent office niagara-falls-ny, 10 facts
  - Lewiston: parent office niagara-falls-ny, 10 facts
  - Tonawanda: parent office niagara-falls-ny, 10 facts
  - Youngstown: parent office niagara-falls-ny, 8 facts
  - East Amherst: parent office sanborn-ny, 8 facts
  - Gasport: parent office sanborn-ny, 8 facts
  - Getzville: parent office sanborn-ny, 6 facts
  - Lockport: parent office sanborn-ny, 10 facts
  - Wheatfield: parent office sanborn-ny, 10 facts
- Refused areas: none.
- Live service URLs: the service records cite the buffaloexterminators.com service pages but list no URLs. If live service pages exist (an archived page sits at /services/bed-bug-exterminator/), confirm whether the new service pages should keep those URLs.
- No pricing page: facts/trust.yaml records a free estimate with a custom treatment plan after an onsite inspection, so no published prices exist.
