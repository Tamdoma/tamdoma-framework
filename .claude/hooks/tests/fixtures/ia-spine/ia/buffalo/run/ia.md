---
created: 2026-11-24
skill: arch-create-ia
business-type: PLB
status: draft
project: buffalo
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

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

Three offices in three different towns (Buffalo, Niagara Falls, Sanborn). Each town has a landing page, one city service page per service, and the geo pages its records list. Each service has one `/<service>` hub.

```
🏠 Home | / | HOME | CUSTOM | "pest control western new york"
├── 📂 Locations | /locations | CUSTOM | CUSTOM | -
│   ├── 📍 Buffalo NY | /locations/buffalo-ny | LOCATION | LOCATION | "pest control buffalo"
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
│   ├── 📍 Niagara Falls NY | /locations/niagara-falls-ny | LOCATION | LOCATION | "pest control niagara falls"
│   │   ├── 📍 Grand Island | /locations/niagara-falls-ny/grand-island | SERVICE-AREA | SERVICE-AREA | "pest control grand island"
│   │   ├── 📍 Lewiston | /locations/niagara-falls-ny/lewiston | SERVICE-AREA | SERVICE-AREA | "pest control lewiston"
│   │   ├── 📍 Tonawanda | /locations/niagara-falls-ny/tonawanda | SERVICE-AREA | SERVICE-AREA | "pest control tonawanda"
│   │   └── 📍 Youngstown | /locations/niagara-falls-ny/youngstown | SERVICE-AREA | SERVICE-AREA | "pest control youngstown"
│   └── 📍 Sanborn NY | /locations/sanborn-ny | LOCATION | LOCATION | "pest control sanborn"
│       ├── 📍 East Amherst | /locations/sanborn-ny/east-amherst | SERVICE-AREA | SERVICE-AREA | "pest control east amherst"
│       ├── 📍 Gasport | /locations/sanborn-ny/gasport | SERVICE-AREA | SERVICE-AREA | "pest control gasport"
│       ├── 📍 Getzville | /locations/sanborn-ny/getzville | SERVICE-AREA | SERVICE-AREA | "pest control getzville"
│       ├── 📍 Lockport | /locations/sanborn-ny/lockport | SERVICE-AREA | SERVICE-AREA | "pest control lockport"
│       └── 📍 Wheatfield | /locations/sanborn-ny/wheatfield | SERVICE-AREA | SERVICE-AREA | "pest control wheatfield"
├── 📂 Services | /services | CUSTOM | CUSTOM | "pest control services"
│   ├── 🔧 Bed Bug Exterminator | /bed-bugs | SERVICE | SERVICE | "bed bug exterminator western new york"
│   │   ├── 🔧 Bed Bug Exterminator in Buffalo | /bed-bugs/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator buffalo"
│   │   ├── 🔧 Bed Bug Exterminator in Niagara Falls | /bed-bugs/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator niagara falls"
│   │   └── 🔧 Bed Bug Exterminator in Sanborn | /bed-bugs/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator sanborn"
│   ├── 🔧 Rodent Control | /rodents | SERVICE | SERVICE | "rodent exterminator western new york"
│   │   ├── 🔧 Rodent Control in Buffalo | /rodents/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent exterminator buffalo"
│   │   ├── 🔧 Rodent Control in Niagara Falls | /rodents/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent exterminator niagara falls"
│   │   └── 🔧 Rodent Control in Sanborn | /rodents/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent exterminator sanborn"
│   ├── 🔧 Ant Control | /ants | SERVICE | SERVICE | "ant exterminator western new york"
│   │   ├── 🔧 Ant Control in Buffalo | /ants/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator buffalo"
│   │   ├── 🔧 Ant Control in Niagara Falls | /ants/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator niagara falls"
│   │   └── 🔧 Ant Control in Sanborn | /ants/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator sanborn"
│   ├── 🔧 Bee Removal | /bees | SERVICE | SERVICE | "bee exterminator western new york"
│   │   ├── 🔧 Bee Removal in Buffalo | /bees/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee exterminator buffalo"
│   │   ├── 🔧 Bee Removal in Niagara Falls | /bees/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee exterminator niagara falls"
│   │   └── 🔧 Bee Removal in Sanborn | /bees/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee exterminator sanborn"
│   ├── 🔧 Cockroach Exterminator | /cockroaches | SERVICE | SERVICE | "cockroach exterminator western new york"
│   │   ├── 🔧 Cockroach Exterminator in Buffalo | /cockroaches/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator buffalo"
│   │   ├── 🔧 Cockroach Exterminator in Niagara Falls | /cockroaches/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator niagara falls"
│   │   └── 🔧 Cockroach Exterminator in Sanborn | /cockroaches/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator sanborn"
│   ├── 🔧 Wasp Removal | /wasps | SERVICE | SERVICE | "wasp exterminator western new york"
│   │   ├── 🔧 Wasp Removal in Buffalo | /wasps/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator buffalo"
│   │   ├── 🔧 Wasp Removal in Niagara Falls | /wasps/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator niagara falls"
│   │   └── 🔧 Wasp Removal in Sanborn | /wasps/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator sanborn"
│   ├── 🔧 Mouse Control | /mice | SERVICE | SERVICE | "mouse exterminator western new york"
│   │   ├── 🔧 Mouse Control in Buffalo | /mice/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator buffalo"
│   │   ├── 🔧 Mouse Control in Niagara Falls | /mice/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator niagara falls"
│   │   └── 🔧 Mouse Control in Sanborn | /mice/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator sanborn"
│   ├── 🔧 Mosquito Exterminator | /mosquitoes | SERVICE | SERVICE | "mosquito exterminator western new york"
│   │   ├── 🔧 Mosquito Exterminator in Buffalo | /mosquitoes/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito exterminator buffalo"
│   │   ├── 🔧 Mosquito Exterminator in Niagara Falls | /mosquitoes/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito exterminator niagara falls"
│   │   └── 🔧 Mosquito Exterminator in Sanborn | /mosquitoes/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito exterminator sanborn"
│   ├── 🔧 Rat Exterminator | /rats | SERVICE | SERVICE | "rat exterminator western new york"
│   │   ├── 🔧 Rat Exterminator in Buffalo | /rats/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator buffalo"
│   │   ├── 🔧 Rat Exterminator in Niagara Falls | /rats/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator niagara falls"
│   │   └── 🔧 Rat Exterminator in Sanborn | /rats/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator sanborn"
│   ├── 🔧 Flea Exterminator | /fleas | SERVICE | SERVICE | "flea exterminator western new york"
│   │   ├── 🔧 Flea Exterminator in Buffalo | /fleas/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator buffalo"
│   │   ├── 🔧 Flea Exterminator in Niagara Falls | /fleas/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator niagara falls"
│   │   └── 🔧 Flea Exterminator in Sanborn | /fleas/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator sanborn"
│   ├── 🔧 Fly Exterminator | /flies | SERVICE | SERVICE | "fly exterminator western new york"
│   │   ├── 🔧 Fly Exterminator in Buffalo | /flies/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator buffalo"
│   │   ├── 🔧 Fly Exterminator in Niagara Falls | /flies/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator niagara falls"
│   │   └── 🔧 Fly Exterminator in Sanborn | /flies/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator sanborn"
│   └── 🔧 Tick Exterminator | /ticks | SERVICE | SERVICE | "tick exterminator western new york"
│       ├── 🔧 Tick Exterminator in Buffalo | /ticks/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator buffalo"
│       ├── 🔧 Tick Exterminator in Niagara Falls | /ticks/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator niagara falls"
│       └── 🔧 Tick Exterminator in Sanborn | /ticks/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator sanborn"
├── 📂 About | /about | CUSTOM | CUSTOM | -
├── 📂 Contact | /contact | CUSTOM | CUSTOM | -
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Handoff Notes

### Decisions

- No services merged. The selection decides `keep` for every service pair, so each service keeps its own hub and its own page in each town. Some town bands lean toward sharing (rodents + mice is `merge` in Niagara Falls and `model` in Sanborn, rodents + rats is `merge` in Buffalo and `model` in Niagara Falls), but the site decision for both pairs is `keep`.
- Kept live URL /locations/buffalo-ny: it replaces the live Buffalo location page listed in `locations/buffalo-ny/info.md`.
- Kept live URL /locations/niagara-falls-ny: it replaces the live Niagara Falls location page listed in `locations/niagara-falls-ny/info.md`.
- Kept live URL /locations/sanborn-ny: it replaces the live Sanborn location page listed in `locations/sanborn-ny/info.md`.
- `/` is the brand homepage, not an office landing page. No office lists `/` as its live landing URL and no operator record assigns `/` to an office. It holds "pest control western new york" because Western New York covers all three offices (`market_regions[0].covers_all: true`).
- The homepage term "pest control" is no service's query, so no homepage/offering keyword choice was needed.
- City service routes use the nested form `/<service>/<office-slug>` with the office slugs of the kept location URLs.
- No geo service pages planned. No business record asks for a service in a geo area.
- `category_hub_pages` stays false. Services are grouped only on `/services` and in navigation.

### Open

- Unread page city/buffalo/flies: no competition read (service_limit, past `read_services_per_office`). The route keeps its own page.
- Unread page city/buffalo/ticks: no competition read (service_limit).
- Unread page city/niagara-falls/flies: no competition read (service_limit).
- Unread page city/niagara-falls/ticks: no competition read (service_limit).
- Unread page city/sanborn/flies: no competition read (service_limit).
- Unread page city/sanborn/ticks: no competition read (service_limit).
- Unread page service/flies: no competition read (hub_term).
- Unread page service/ticks: no competition read (hub_term).
- Title suggestion for sanborn-ny fleas (thin read sanborn-new-york-united-states--flea-exterminator, 2 real competitors): "flea pest control", volume 10. Source title: "Fleas Pest Control Treatment & Removal Services" (orkin.com). The plan keeps the current head term "flea exterminator". An accepted suggestion runs through the `targeted` route.
- Geo page Alden: parent Buffalo NY office (/locations/buffalo-ny), 8 facts. No search volume.
- Geo page Amherst: parent Buffalo NY office (/locations/buffalo-ny), 9 facts. No search volume.
- Geo page Cheektowaga: parent Buffalo NY office (/locations/buffalo-ny), 10 facts. No search volume.
- Geo page Clarence: parent Buffalo NY office (/locations/buffalo-ny), 10 facts. No search volume.
- Geo page Depew: parent Buffalo NY office (/locations/buffalo-ny), 10 facts. No search volume.
- Geo page East Aurora: parent Buffalo NY office (/locations/buffalo-ny), 9 facts. No search volume.
- Geo page Eden: parent Buffalo NY office (/locations/buffalo-ny), 9 facts. No search volume.
- Geo page Hamburg: parent Buffalo NY office (/locations/buffalo-ny), 9 facts. No search volume.
- Geo page Kaisertown: parent Buffalo NY office (/locations/buffalo-ny), 9 facts. No search volume.
- Geo page Kenmore: parent Buffalo NY office (/locations/buffalo-ny), 9 facts. No search volume.
- Geo page Lackawanna: parent Buffalo NY office (/locations/buffalo-ny), 10 facts. No search volume.
- Geo page Lancaster: parent Buffalo NY office (/locations/buffalo-ny), 10 facts. No search volume.
- Geo page North Buffalo: parent Buffalo NY office (/locations/buffalo-ny), 9 facts. No search volume.
- Geo page Orchard Park: parent Buffalo NY office (/locations/buffalo-ny), 8 facts. No search volume.
- Geo page West Seneca: parent Buffalo NY office (/locations/buffalo-ny), 10 facts. No search volume.
- Geo page Williamsville: parent Buffalo NY office (/locations/buffalo-ny), 8 facts. No search volume.
- Geo page Grand Island: parent Niagara Falls NY office (/locations/niagara-falls-ny), 10 facts. No search volume.
- Geo page Lewiston: parent Niagara Falls NY office (/locations/niagara-falls-ny), 10 facts. No search volume.
- Geo page Tonawanda: parent Niagara Falls NY office (/locations/niagara-falls-ny), 10 facts. No search volume.
- Geo page Youngstown: parent Niagara Falls NY office (/locations/niagara-falls-ny), 8 facts. No search volume.
- Geo page East Amherst: parent Sanborn NY office (/locations/sanborn-ny), 8 facts. No search volume.
- Geo page Gasport: parent Sanborn NY office (/locations/sanborn-ny), 8 facts. No search volume.
- Geo page Getzville: parent Sanborn NY office (/locations/sanborn-ny), 6 facts. No search volume.
- Geo page Lockport: parent Sanborn NY office (/locations/sanborn-ny), 10 facts. No search volume.
- Geo page Wheatfield: parent Sanborn NY office (/locations/sanborn-ny), 10 facts. No search volume.
- Refused areas: none. Every recorded geo area passed the fact gate.
- Pages not planned because of a recorded fact: none. No pricing page is planned. `facts/trust.yaml` records a free estimate after onsite inspection, not published prices.
