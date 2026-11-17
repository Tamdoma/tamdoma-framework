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

**Line Format:** `[emoji] Page Name | /url | TYPE | pageType | "keyword"`

## Page Hierarchy

Three offices in different towns (Buffalo, Niagara Falls, Sanborn). Each town has a landing page, one city service page per service and the shared `/<service>` hubs. Geo pages sit under their office landing page.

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

## Handoff Notes

### Decisions

- No service pages merge. `plan-pages.ts` returned `keep` for all 66 service pairs: 45 by low competitor overlap (`keep`) and 21 because flies or ticks have no read (`unread`). The closest pairs still keep their own pages because at least one city reads `keep`: rodents + mice (Niagara Falls merge, Buffalo keep), rodents + rats (Buffalo merge, Sanborn keep), bees + wasps (Buffalo and Sanborn model, Niagara Falls keep).
- Kept live URL /locations/buffalo-ny: it replaces the live Buffalo location page the business records list (https://buffaloexterminators.com/locations/buffalo-ny/).
- Kept live URL /locations/niagara-falls-ny: it replaces the live Niagara Falls location page the business records list (https://buffaloexterminators.com/locations/niagara-falls-ny/).
- Kept live URL /locations/sanborn-ny: it replaces the live Sanborn location page the business records list (https://buffaloexterminators.com/locations/sanborn-ny/).
- The homepage term "pest control" is no offering's query, so `/` holds it alone. City landing and geo pages hold "pest control" plus the town or area name.
- Sanborn is an SAB office with a published address and a live location page, so it gets a LOCATION landing page like the two PLB offices. Its lock is its secondary GBP category "Service establishment".
- City service pages use `/<service>/<office>` (for example /bed-bugs/buffalo-ny), matching the office slugs of the kept landing URLs.

### Open

- Unread pages (no competition read). Each keeps its own route:
  - /flies/buffalo-ny, /flies/niagara-falls-ny, /flies/sanborn-ny, /ticks/buffalo-ny, /ticks/niagara-falls-ny, /ticks/sanborn-ny: `service_limit` (outside the per-office read limit).
  - /flies, /ticks: `hub_term` (hub term not read separately).
- Title suggestion for Sanborn fleas (/fleas/sanborn-ny), read sanborn-new-york-united-states--flea-exterminator, thin (2 real competitors on page 1): suggested term "flea pest control" (volume 10) from the source title "Fleas Pest Control Treatment & Removal Services". The plan keeps the current head term "flea exterminator". Accepting it runs through the `targeted` route.
- Geo pages (no search volume). Area, parent office, fact count:
  - Buffalo office (/locations/buffalo-ny): Alden 8, Amherst 9, Cheektowaga 10, Clarence 10, Depew 10, East Aurora 9, Eden 9, Hamburg 9, Kaisertown 9, Kenmore 9, Lackawanna 10, Lancaster 10, North Buffalo 9, Orchard Park 8, West Seneca 10, Williamsville 8.
  - Niagara Falls office (/locations/niagara-falls-ny): Grand Island 10, Lewiston 10, Tonawanda 10, Youngstown 8.
  - Sanborn office (/locations/sanborn-ny): East Amherst 8, Gasport 8, Getzville 6, Lockport 10, Wheatfield 10.
- Refused areas: none.
- No page was dropped for contradicting a recorded fact. No pricing page is planned: prices come as a free estimate after an onsite inspection (facts/trust.yaml).
- Live service URLs: the business records name the live site but list no service page URLs. The search results show buffaloexterminators.com/near/youngstown-ny/ and the archived site shows /services/bed-bug-exterminator/. Which of these are still live and must keep their URL?
