---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - detection/competitors
  - mapping/title-suggestions
  - mapping/local-pages
  - structure/url-design
  - output/site-tree-diagram
---

# arch-create-ia Execution Log (2026-11-17, buffalo)

## Summary

Route `default` (local scope), business type PLB. Three offices in different towns: Buffalo (plb), Niagara Falls (plb), Sanborn (sab). The site tree holds 83 pages: home, a locations hub, 3 office landing pages on their kept live URLs, 25 geo pages, a services hub, 12 service hubs, 36 city service pages, about, contact, privacy and terms.

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions", "mapping/local-pages", "structure/url-design", "output/site-tree-diagram"]
  rationale: "Handoff route default carries no entries and the objective asks for the full local IA."
```

- Competitor marks: 597 results over the 33 current reads. 305 competitor, 136 directory, 127 article, 8 marketplace, 21 other (the client's own site buffaloexterminators.com and off-topic or out-of-market results).
- Selection (`plan-pages.ts`): all 66 service pairs `keep`, 8 unread pages, 1 thin read (Sanborn fleas), 25 geo pages, 0 refused areas, 1 service due a title suggestion.
- Checks: `plan-pages.ts --suggestions` exit 0, `check-page-plan.ts` exit 0, `check-keyword-duplicates.ts` exit 0.

## Deliverables Created

- /.spec/workspaces/website/deliverables/architecture/ia/buffalo.md
- /.spec/workspaces/website/deliverables/architecture/ia/navigation.md
- /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml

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
