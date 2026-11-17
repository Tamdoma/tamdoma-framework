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

# arch-create-ia - 2026-11-17 - Buffalo Exterminators

## Summary

Route `default` (local scope, business-type PLB). Three offices in three towns: Buffalo (plb), Niagara Falls (plb), Sanborn (sab). The plan has 83 pages: home, two hubs, three office landing pages, 25 geo pages, 12 service hubs, 36 city service pages, about, contact and two legal pages.

All 597 saved results of the 33 current reads are marked (305 competitor, 134 directory, 131 article, 8 marketplace, 19 other). The client site buffaloexterminators.com, a Canadian-side company and a honey seller are marked other. The selection merges no service pairs. One read is thin (Sanborn fleas), which gave one title suggestion.

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions", "mapping/local-pages", "structure/url-design", "output/site-tree-diagram"]
  rationale: "Handoff route default with no entries; the objective asks for the full local IA outcome."
```

Checks: `plan-pages.ts --suggestions` exit 0, `check-page-plan.ts` exit 0, `check-keyword-duplicates.ts` exit 0.

## Deliverables Created

- /.spec/workspaces/website/deliverables/architecture/ia/buffalo-exterminators.md
- /.spec/workspaces/website/deliverables/architecture/ia/navigation.md
- /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml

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
