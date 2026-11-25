---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/ia/buffalo.md
  - .spec/workspaces/website/deliverables/architecture/ia/navigation.md
  - .spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
  - .spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
  - .spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml
local_plans:
  - detection/competitors
  - mapping/title-suggestions
  - mapping/local-pages
  - structure/url-design
  - output/site-tree-diagram
---

# arch-create-ia execution log (buffalo, 2026-11-24)

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions", "mapping/local-pages", "structure/url-design", "output/site-tree-diagram"]
  rationale: "Handoff route default (local scope) with no explicit entries; the objective asks for the full IA, so the local default route runs in order."
```

## Summary

Local scope, three offices in three towns: Buffalo NY (plb), Niagara Falls NY (plb), Sanborn NY (sab). Frontmatter business-type is PLB. The tree holds 83 pages: home, `/locations` hub, 3 office landing pages at their kept live URLs, 25 geo pages, `/services` hub, 12 service hubs, 36 city service pages, About, Contact, Privacy and Terms. CUSTOM pageType count is 5.

All 597 saved results of the 33 current reads were marked (competitor, directory, marketplace, article, other). The client's own site buffaloexterminators.com is marked `other`. The selection kept every service pair separate (no merges), listed 8 unread pages (flies and ticks), 25 geo pages with no refused area, and one due title suggestion (sanborn-ny fleas, thin read).

Checks on the final files: `check-keyword-duplicates.ts` exit 0, `stamp-page-plan.ts` STAMPED 83 entries, `plan-pages.ts --suggestions` exit 0, `check-page-plan.ts` exit 0.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/ia/buffalo.md` (IA document)
- `/.spec/workspaces/website/deliverables/architecture/ia/navigation.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml`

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
