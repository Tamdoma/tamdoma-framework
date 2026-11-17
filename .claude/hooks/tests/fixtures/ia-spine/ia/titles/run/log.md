---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
  - .spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml
local_plans:
  - detection/competitors
  - mapping/title-suggestions
---

# arch-create-ia: competitor marks and title suggestions

## Summary

The handoff objective named two subroutines, so the run planned locally and ran only those.

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions"]
  rationale: "Objective asks only for competitor marks and title suggestions; no site tree, navigation or page plan is in scope."
```

- Scope: local (`default` route). One office, `buffalo-ny` (PLB, Buffalo NY).
- Current reads: 5, all `ok`, all from `report.yaml` `reads[]`. 45 results marked.
- Marks per read (competitor / directory / article):
  - ant-control-near-me: 4 / 4 / 2
  - wasp-removal-near-me: 3 / 4 / 2
  - general-pest-control: 3 / 4 / 2
  - bed-bug-exterminator: 2 / 4 / 2 (thin)
  - flea-control-near-me: 3 / 4 / 2
- Yelp, Angi, BBB and Thumbtack are `directory`. The Reddit thread and the Orkin "how to choose" guide are `article`. No result was the client's own site. The business records list no website.
- `plan-pages.ts` selection exits 0. Five services are due a suggestion: ants, wasps, pests and fleas for `unsure`, bed-bugs for a thin read.
- `plan-pages.ts --suggestions` exits 0.
- The objective writes no IA document, navigation or page plan, so `check-page-plan.ts` and `check-keyword-duplicates.ts` had nothing to check. They run when the full route writes those files.

## Deliverables Created

- `.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml`
- `.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml`

## Handoff Notes

### Decisions

- Brand stripping removed the brand words but kept the service noun. "Erie Ant Control" keeps "ant" because it names the service, so its title strips to "ant exterminator". "Heat Bros" loses "heat" as a brand word, so its title strips to "bed bug treatment".
- `niagarabugguys.com/carpenter-ants/` and `wnyhornet.com/` are `competitor`. They sell ant and wasp work to the same Buffalo searcher.

### Open

- Title suggestion, ants (buffalo-ny): "ant exterminator", volume 320. Current head term "ant control near me" (volume 90). Source titles: "Ant Exterminator Buffalo NY | Queen City Pest Solutions", "Ant Exterminator in Buffalo - Erie Ant Control", "Carpenter Ant Removal | Niagara Bug Guys". Two of three agree.
- Title suggestion, bed-bugs (buffalo-ny): "bed bug treatment", volume 210. Current head term "bed bug exterminator" (volume 390). Thin read, so one source title: "Bed Bug Heat Treatment Buffalo | Heat Bros". The suggested term has lower volume than the current term.
- No suggestion, wasps: `no_agreement`. The stripped titles are "wasp nest removal", "hornet control services" and "bee and yellow jacket help".
- No suggestion, pests: `business_type_only`. All three titles strip to "pest control".
- No suggestion, fleas: `no_titles`. The read saved no titles.
- The page plan keeps the current head terms. An accepted suggestion runs through `targeted/apply-change`.
- `home` and `city/buffalo` have no read (`unread` reason `missing` in the selection).
