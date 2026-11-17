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

# arch-create-ia - Buffalo - 2026-11-17

## Summary

Route `default` (local scope, PLB). Three office towns (Buffalo, Niagara Falls, Sanborn), 12 services, 25 geo areas. 83 pages: Home, 4 CUSTOM (Locations, Services, About, Contact), 3 LOCATION, 25 SERVICE-AREA, 12 SERVICE hubs, 36 SERVICE-LOCATION, 2 SECONDARY.

- Marked all 597 results of the 33 current reads: 306 competitor, 136 directory, 128 article, 8 marketplace, 19 other (includes the client's own site).
- `plan-pages.ts`: every service pair keep, 8 unread pages, 1 thin read, 25 geo pages, 0 refused areas, 1 suggestion due.
- `plan-pages.ts --suggestions`, `check-page-plan.ts` and `check-keyword-duplicates.ts` all exit 0.

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions", "mapping/local-pages", "structure/url-design", "output/site-tree-diagram"]
  rationale: "default route, full local IA"
```

## Deliverables Created

- /.spec/workspaces/website/deliverables/architecture/ia/buffalo.md
- /.spec/workspaces/website/deliverables/architecture/ia/navigation.md
- /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
- /.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml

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
