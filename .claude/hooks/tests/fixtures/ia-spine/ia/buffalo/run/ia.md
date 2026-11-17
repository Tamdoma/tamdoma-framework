---
created: 2026-11-17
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

**Line Format:** `[emoji] Page Name | URL | TYPE | pageType | "keyword"`

## Page Hierarchy

Three office towns (Buffalo, Niagara Falls, Sanborn). Locations come before Services. Geo pages sit under their office landing page. Each service hub holds one city service page per office.

```
🏠 Home | / | HOME | CUSTOM | "pest control"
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
├── 📂 Services | /services | CUSTOM | CUSTOM | "exterminator services"
│   ├── 🔧 Bed Bug Exterminator | /bed-bugs | SERVICE | SERVICE | "bed bug exterminator"
│   │   ├── 🔧 Bed Bug Exterminator in Buffalo | /bed-bugs/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator buffalo"
│   │   ├── 🔧 Bed Bug Exterminator in Niagara Falls | /bed-bugs/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator niagara falls"
│   │   └── 🔧 Bed Bug Exterminator in Sanborn | /bed-bugs/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bed bug exterminator sanborn"
│   ├── 🔧 Rodent Control | /rodents | SERVICE | SERVICE | "rodent exterminator"
│   │   ├── 🔧 Rodent Control in Buffalo | /rodents/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent exterminator buffalo"
│   │   ├── 🔧 Rodent Control in Niagara Falls | /rodents/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent control near me niagara falls"
│   │   └── 🔧 Rodent Control in Sanborn | /rodents/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rodent control near me sanborn"
│   ├── 🔧 Ant Control | /ants | SERVICE | SERVICE | "ant exterminator"
│   │   ├── 🔧 Ant Control in Buffalo | /ants/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator buffalo"
│   │   ├── 🔧 Ant Control in Niagara Falls | /ants/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator near me niagara falls"
│   │   └── 🔧 Ant Control in Sanborn | /ants/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator near me sanborn"
│   ├── 🔧 Bee Removal | /bees | SERVICE | SERVICE | "bee removal near me"
│   │   ├── 🔧 Bee Removal in Buffalo | /bees/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee removal near me buffalo"
│   │   ├── 🔧 Bee Removal in Niagara Falls | /bees/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee removal near me niagara falls"
│   │   └── 🔧 Bee Removal in Sanborn | /bees/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee removal near me sanborn"
│   ├── 🔧 Cockroach Exterminator | /cockroaches | SERVICE | SERVICE | "cockroach exterminator"
│   │   ├── 🔧 Cockroach Exterminator in Buffalo | /cockroaches/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator buffalo"
│   │   ├── 🔧 Cockroach Exterminator in Niagara Falls | /cockroaches/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator niagara falls"
│   │   └── 🔧 Cockroach Exterminator in Sanborn | /cockroaches/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "cockroach exterminator sanborn"
│   ├── 🔧 Wasp Removal | /wasps | SERVICE | SERVICE | "wasp exterminator"
│   │   ├── 🔧 Wasp Removal in Buffalo | /wasps/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator buffalo"
│   │   ├── 🔧 Wasp Removal in Niagara Falls | /wasps/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator niagara falls"
│   │   └── 🔧 Wasp Removal in Sanborn | /wasps/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "wasp exterminator near me sanborn"
│   ├── 🔧 Mouse Control | /mice | SERVICE | SERVICE | "mouse exterminator near me"
│   │   ├── 🔧 Mouse Control in Buffalo | /mice/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator near me buffalo"
│   │   ├── 🔧 Mouse Control in Niagara Falls | /mice/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator near me niagara falls"
│   │   └── 🔧 Mouse Control in Sanborn | /mice/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mouse exterminator near me sanborn"
│   ├── 🔧 Mosquito Exterminator | /mosquitoes | SERVICE | SERVICE | "mosquito control near me"
│   │   ├── 🔧 Mosquito Exterminator in Buffalo | /mosquitoes/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito control near me buffalo"
│   │   ├── 🔧 Mosquito Exterminator in Niagara Falls | /mosquitoes/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito control near me niagara falls"
│   │   └── 🔧 Mosquito Exterminator in Sanborn | /mosquitoes/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "mosquito control near me sanborn"
│   ├── 🔧 Rat Exterminator | /rats | SERVICE | SERVICE | "rat exterminator"
│   │   ├── 🔧 Rat Exterminator in Buffalo | /rats/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator buffalo"
│   │   ├── 🔧 Rat Exterminator in Niagara Falls | /rats/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator niagara falls"
│   │   └── 🔧 Rat Exterminator in Sanborn | /rats/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "rat exterminator sanborn"
│   ├── 🔧 Flea Exterminator | /fleas | SERVICE | SERVICE | "flea exterminator"
│   │   ├── 🔧 Flea Exterminator in Buffalo | /fleas/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator buffalo"
│   │   ├── 🔧 Flea Exterminator in Niagara Falls | /fleas/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator niagara falls"
│   │   └── 🔧 Flea Exterminator in Sanborn | /fleas/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "flea exterminator sanborn"
│   ├── 🔧 Fly Exterminator | /flies | SERVICE | SERVICE | "fly exterminator"
│   │   ├── 🔧 Fly Exterminator in Buffalo | /flies/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator buffalo"
│   │   ├── 🔧 Fly Exterminator in Niagara Falls | /flies/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator niagara falls"
│   │   └── 🔧 Fly Exterminator in Sanborn | /flies/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "fly exterminator sanborn"
│   └── 🔧 Tick Exterminator | /ticks | SERVICE | SERVICE | "tick exterminator"
│       ├── 🔧 Tick Exterminator in Buffalo | /ticks/buffalo-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator buffalo"
│       ├── 🔧 Tick Exterminator in Niagara Falls | /ticks/niagara-falls-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator niagara falls"
│       └── 🔧 Tick Exterminator in Sanborn | /ticks/sanborn-ny | SERVICE-LOCATION | SERVICE-LOCATION | "tick exterminator sanborn"
├── 📂 About | /about | CUSTOM | CUSTOM | -
├── 📂 Contact | /contact | CUSTOM | CUSTOM | -
├── 📄 Privacy Policy | /privacy | SECONDARY | SECONDARY | -
└── 📄 Terms of Service | /terms | SECONDARY | SECONDARY | -
```

## Page Summary

| Template Type | Count |
|--------------|-------|
| HOME | 1 |
| CUSTOM | 4 |
| LOCATION | 3 |
| SERVICE-AREA | 25 |
| SERVICE | 12 |
| SERVICE-LOCATION | 36 |
| SECONDARY | 2 |
| **Total** | **83** |

Service categories are not pages (`category_hub_pages` is false). Services stay at root.

## Handoff Notes

### Decisions

- No merges. `plan-pages.ts` keeps every service pair on its own routes. The closest pairs are rodents + mice (merge band in Niagara Falls with 3 shared competitor pages, model in Sanborn, keep in Buffalo) and rodents + rats (merge band in Buffalo with 3 shared, model in Niagara Falls, keep in Sanborn). A keep city in each pair makes the site decision keep. No pair carries a site-level `model` decision.
- Kept live URL /locations/buffalo-ny: it replaces the live Buffalo location page the business records list (locations/buffalo-ny/info.md).
- Kept live URL /locations/niagara-falls-ny: it replaces the live Niagara Falls location page the business records list (locations/niagara-falls-ny/info.md).
- Kept live URL /locations/sanborn-ny: it replaces the live Sanborn location page the business records list (locations/sanborn-ny/info.md).
- Three office towns, so each gets a full city set: a landing page, 12 city service pages at /<service>/<office-slug>, and one /<service> hub per service. The homepage term "pest control" is no offering's query, so no homepage/offering keyword choice was needed.
- Sanborn is an SAB office (`office_type: sab`) with secondary category "Service establishment". It keeps its own landing page because the records list a live location page for it.

### Open

- Live site URLs: the records name buffaloexterminators.com but list only the three location page URLs. The competition reads also show the live pages buffaloexterminators.com/ and /near/youngstown-ny/, and the geo-area source cites an archived /services/bed-bug-exterminator/ page. Confirm which other live URLs exist so they can be kept or redirected.
- Unread page city/buffalo/flies, city/buffalo/ticks, city/niagara-falls/flies, city/niagara-falls/ticks, city/sanborn/flies, city/sanborn/ticks: reason `service_limit` (service past the per-office read cap). Each keeps its own route.
- Unread page service/flies, service/ticks: reason `hub_term` (service hub with no planned read). Each keeps its own route.
- Title suggestion for Sanborn fleas (thin read sanborn-new-york-united-states--flea-exterminator, 2 real competitors on page 1): "fleas pest control treatment & removal services", from the source title "Fleas Pest Control Treatment & Removal Services" (orkin.com). Volume: null (not in phrases.yaml terms). The plan keeps the current head term "flea exterminator" (volume 10). Accepting it runs the targeted route.
- Geo page Alden (parent office buffalo-ny, 8 local facts). No search volume.
- Geo page Amherst (parent office buffalo-ny, 9 local facts). No search volume.
- Geo page Cheektowaga (parent office buffalo-ny, 10 local facts). No search volume.
- Geo page Clarence (parent office buffalo-ny, 10 local facts). No search volume.
- Geo page Depew (parent office buffalo-ny, 10 local facts). No search volume.
- Geo page East Aurora (parent office buffalo-ny, 9 local facts). No search volume.
- Geo page Eden (parent office buffalo-ny, 9 local facts). No search volume.
- Geo page Hamburg (parent office buffalo-ny, 9 local facts). No search volume.
- Geo page Kaisertown (parent office buffalo-ny, 9 local facts). No search volume.
- Geo page Kenmore (parent office buffalo-ny, 9 local facts). No search volume.
- Geo page Lackawanna (parent office buffalo-ny, 10 local facts). No search volume.
- Geo page Lancaster (parent office buffalo-ny, 10 local facts). No search volume.
- Geo page North Buffalo (parent office buffalo-ny, 9 local facts). No search volume.
- Geo page Orchard Park (parent office buffalo-ny, 8 local facts). No search volume.
- Geo page West Seneca (parent office buffalo-ny, 10 local facts). No search volume.
- Geo page Williamsville (parent office buffalo-ny, 8 local facts). No search volume.
- Geo page Grand Island (parent office niagara-falls-ny, 10 local facts). No search volume.
- Geo page Lewiston (parent office niagara-falls-ny, 10 local facts). No search volume.
- Geo page Tonawanda (parent office niagara-falls-ny, 10 local facts). No search volume.
- Geo page Youngstown (parent office niagara-falls-ny, 8 local facts). No search volume.
- Geo page East Amherst (parent office sanborn-ny, 8 local facts). No search volume.
- Geo page Gasport (parent office sanborn-ny, 8 local facts). No search volume.
- Geo page Getzville (parent office sanborn-ny, 6 local facts). No search volume.
- Geo page Lockport (parent office sanborn-ny, 10 local facts). No search volume.
- Geo page Wheatfield (parent office sanborn-ny, 10 local facts). No search volume.
- Refused areas: none.
- Pages not planned because of a recorded fact: none. No pricing page is planned, matching the pricing stance "Free estimate with a customized treatment plan after an onsite inspection".
