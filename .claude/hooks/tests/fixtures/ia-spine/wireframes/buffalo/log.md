<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-17-buffalo-prep.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - prep/plan-units
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/content-parsing-tasks.json
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/parse-list.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/digests.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/reads.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/route-facts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--ant-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--bed-bug-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--bee-removal-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--flea-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--mosquito-control-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--pest-control.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--rat-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--rodent-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--wasp-exterminator.yaml
  - .spec/workspaces/website/context/architecture/buffalo/unit-specs/manifest.yaml
  - .spec/workspaces/website/context/architecture/buffalo/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe prep: buffalo

## Summary

Route `prep` ran `prep/plan-units` end to end. Every script exited 0. Prep wrote route facts for 40 pages, 10 read units, the manifest and the batch assignments. coverage: complete.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route prep maps to the prep/plan-units subroutine."
```

## Script Lines

### build-parse-list.ts (exit 0)

```
OMITTED buffalo-new-york-united-states--mouse-exterminator-near-me position 20 https://ecoservepest.com/services/rodent-control
PARSE_LIST 10 reads, 82 references, 58 pages: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### dataforseo content-parsing (exit 0)

```
ok: true, answered: 0, reused: 58, spent: 0, cost_state: exact
manifest: manifest-20261117T113604.749-a982f5e9.json
exit 0
```

### build-digests.ts (exit 0)

```
THIN buffalo-new-york-united-states--bed-bug-exterminator 2 usable page-1 pages, below 3
DIGESTS 58 pages, 53 usable: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

The THIN line is a note for the unit model.

### check-evidence.ts (exit 0)

```
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
```

### plan-units.ts (exit 0)

```
UNIT buffalo-new-york-united-states--ant-exterminator /ants /ants/buffalo-ny
UNIT buffalo-new-york-united-states--bed-bug-exterminator /bed-bugs /bed-bugs/buffalo-ny
UNIT buffalo-new-york-united-states--bee-removal-near-me /bees /bees/buffalo-ny
UNIT buffalo-new-york-united-states--flea-exterminator /fleas /fleas/buffalo-ny
UNIT buffalo-new-york-united-states--mosquito-control-near-me /mosquitoes /mosquitoes/buffalo-ny
UNIT buffalo-new-york-united-states--mouse-exterminator-near-me /mice /mice/buffalo-ny
UNIT buffalo-new-york-united-states--pest-control / /locations/buffalo-ny
UNIT buffalo-new-york-united-states--rat-exterminator /rats /rats/buffalo-ny
UNIT buffalo-new-york-united-states--rodent-exterminator /rodents /rodents/buffalo-ny
UNIT buffalo-new-york-united-states--wasp-exterminator /wasps /wasps/buffalo-ny
READ_NOTE / buffalo-new-york-united-states--pest-control usable_page1 5
READ_NOTE /ants buffalo-new-york-united-states--ant-exterminator usable_page1 4
READ_NOTE /ants/buffalo-ny buffalo-new-york-united-states--ant-exterminator usable_page1 4
READ_NOTE /bed-bugs buffalo-new-york-united-states--bed-bug-exterminator usable_page1 2
READ_NOTE /bed-bugs/buffalo-ny buffalo-new-york-united-states--bed-bug-exterminator usable_page1 2
READ_NOTE /bees buffalo-new-york-united-states--bee-removal-near-me usable_page1 5
READ_NOTE /bees/buffalo-ny buffalo-new-york-united-states--bee-removal-near-me usable_page1 5
READ_NOTE /fleas buffalo-new-york-united-states--flea-exterminator usable_page1 3
READ_NOTE /fleas/buffalo-ny buffalo-new-york-united-states--flea-exterminator usable_page1 3
READ_NOTE /locations/buffalo-ny buffalo-new-york-united-states--pest-control usable_page1 5
READ_NOTE /mice buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 4
READ_NOTE /mice/buffalo-ny buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 4
READ_NOTE /mosquitoes buffalo-new-york-united-states--mosquito-control-near-me usable_page1 5
READ_NOTE /mosquitoes/buffalo-ny buffalo-new-york-united-states--mosquito-control-near-me usable_page1 5
READ_NOTE /rats buffalo-new-york-united-states--rat-exterminator usable_page1 3
READ_NOTE /rats/buffalo-ny buffalo-new-york-united-states--rat-exterminator usable_page1 3
READ_NOTE /rodents buffalo-new-york-united-states--rodent-exterminator usable_page1 4
READ_NOTE /rodents/buffalo-ny buffalo-new-york-united-states--rodent-exterminator usable_page1 4
READ_NOTE /wasps buffalo-new-york-united-states--wasp-exterminator usable_page1 3
READ_NOTE /wasps/buffalo-ny buffalo-new-york-united-states--wasp-exterminator usable_page1 3
FACTS_ONLY /flies unread
FACTS_ONLY /flies/buffalo-ny unread
FACTS_ONLY /ticks unread
FACTS_ONLY /ticks/buffalo-ny unread
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
ROUTE_FACTS 40 pages, 10 units: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

READ_NOTE lines are notes for the unit model, not residue.

### batch-lane.ts fit (exit 0)

```
batch=1 pages=2 size=30314
batch=2 pages=1 size=26786
```

Batch 1 holds 8 units, batch 2 holds 2 units. All 10 units are assigned.

## Deliverables Created

- Evidence: parse list, digests, reads, counts under `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/`
- `route-facts.yaml` (40 pages) and 10 unit inputs under `units/`
- Manifest and `_batch-assignments.yaml` under `.spec/workspaces/website/context/architecture/buffalo/unit-specs/`

## Decisions

- Scope LOCAL (PLB), so `libraries/section-patterns.md` only.
- Scripts were run with project-relative paths from the project root. The leading-slash handoff paths are not filesystem paths and `build-parse-list.ts` failed ENOENT on the first try.
- Fetch cost was $0: all 58 pages reused saved answers.

## Handoff Notes

- The `wireframing` phase runs 10 `read-card` units in 2 batches.
- `bed-bug-exterminator` is thin (2 usable page-1 pages). The unit model weighs it for its evidence call.
- `/flies` and `/ticks` and their geo pages are facts-only (unread).
- `Termite control service` is not offered on `/locations/buffalo-ny`.
- The `prep-evidence` gate runs with the run's gates. See Gate Results.

## Gate Results

`run-verification-gates.ts --handoff` exited 0 and executed the complete set for route `prep`: `prep-evidence` passed. No `DISCLOSURE_TEXT_MISSING` and no `OVERRIDE_STALE` lines.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-17-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--ant-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bed-bug-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bee-removal-near-me
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--flea-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--mosquito-control-near-me
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--mouse-exterminator-near-me
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--pest-control
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml]
  - unit_id: buffalo-new-york-united-states--rat-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml]
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml
---

# Wireframe cards batch b1

Wrote eight topic cards, one per read, all with `call.use: sections`.

- ant-exterminator: 16 topics, no locks.
- bed-bug-exterminator: 14 topics, no locks. Only two usable page-1 results, but the six digests agree on the core subjects, so the call stayed at sections.
- bee-removal-near-me: 15 topics, no locks.
- flea-exterminator: 8 topics, no locks.
- mosquito-control-near-me: 22 topics, no locks.
- mouse-exterminator-near-me: 21 topics, no locks.
- pest-control: 13 topics, including the two lock topics `Termite control service` (not offered) and `Wasp removal service` (offered).
- rat-exterminator: 12 topics, no locks.

Off-subject headings (job listings, account links, local tourism, link lists) got no topic.

<!-- cards-2: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-17-wireframe-cards-r1-b2.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--rodent-exterminator
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rodent-exterminator.yaml
  - unit_id: buffalo-new-york-united-states--wasp-exterminator
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--wasp-exterminator.yaml
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rodent-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--wasp-exterminator.yaml
---

# Batch b2: topic cards

Rodent read: call `sections`, 18 topics, no locks. Wasp read: call `sections`, 16 topics, no locks.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-17-buffalo-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
  - finalize/section-traceability
  - finalize/wireframe-merge
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home/index.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/alden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/amherst.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/cheektowaga.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/clarence.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/depew.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/east-aurora.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/eden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/hamburg.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/kaisertown.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/kenmore.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/lackawanna.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/lancaster.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/north-buffalo.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/orchard-park.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/west-seneca.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny/williamsville.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ants/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bed-bugs/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bees/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/fleas/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/flies/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mice/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mosquitoes/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rats/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rodents/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ticks/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/wasps/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ants.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bed-bugs.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bees.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/fleas.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/flies.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mice.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mosquitoes.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rats.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rodents.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ticks.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/wasps.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/home.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
---

# arch-create-wireframe finalize: buffalo

## Summary

Route `finalize` ran `finalize/pool-stems`, `finalize/section-traceability` and `finalize/wireframe-merge` in order. Every script exited 0. Four sidecars were written (home, location, service, service-location) covering all 40 route-facts routes. Assembly wrote 4 stem lists, 4 stem briefs and 40 page briefs. The traceability gate passed. coverage: complete.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize maps to the three finalize subroutines in order."
```

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 155 topics from 10 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts --route local (exit 0)

```
COUNTS 155 topics over 10 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No topic is marked `punished` or `not_offered`.

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No candidate lines, so every sidecar has `borrowed_bans: []`.

### assemble-wireframes.ts (exit 0)

```
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
NEW /
NEW /locations/buffalo-ny
NEW /locations/buffalo-ny/alden
NEW /locations/buffalo-ny/amherst
NEW /locations/buffalo-ny/cheektowaga
NEW /locations/buffalo-ny/clarence
NEW /locations/buffalo-ny/depew
NEW /locations/buffalo-ny/east-aurora
NEW /locations/buffalo-ny/eden
NEW /locations/buffalo-ny/hamburg
NEW /locations/buffalo-ny/kaisertown
NEW /locations/buffalo-ny/kenmore
NEW /locations/buffalo-ny/lackawanna
NEW /locations/buffalo-ny/lancaster
NEW /locations/buffalo-ny/north-buffalo
NEW /locations/buffalo-ny/orchard-park
NEW /locations/buffalo-ny/west-seneca
NEW /locations/buffalo-ny/williamsville
NEW /ants/buffalo-ny
NEW /bed-bugs/buffalo-ny
NEW /bees/buffalo-ny
NEW /fleas/buffalo-ny
NEW /flies/buffalo-ny
FACTS_ONLY /flies/buffalo-ny unread
NEW /mice/buffalo-ny
NEW /mosquitoes/buffalo-ny
NEW /rats/buffalo-ny
NEW /rodents/buffalo-ny
NEW /ticks/buffalo-ny
FACTS_ONLY /ticks/buffalo-ny unread
NEW /wasps/buffalo-ny
NEW /ants
NEW /bed-bugs
NEW /bees
NEW /fleas
NEW /flies
FACTS_ONLY /flies unread
NEW /mice
NEW /mosquitoes
NEW /rats
NEW /rodents
NEW /ticks
FACTS_ONLY /ticks unread
NEW /wasps
ASSEMBLED 4 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```


A second assembly run printed no `NEW` or `CHANGED` lines, so the output is stable.

### verify-section-traceability.ts --json (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` reports.

## Deliverables Created

- Sidecars: `_section-source-map/{home,location,service,service-location}.yaml`
- Stem lists: `wireframes/{home,location,service,service-location}.md`
- Stem briefs: `wireframes/briefs/<stem>.yaml` (4)
- Page briefs: 40 under `wireframes/briefs/<stem>/`
- `_wireframe-notes.md`

All under `.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/`.

## Decisions

- Scope LOCAL (PLB): `libraries/section-patterns.md` only, `count-topics.ts --route local`.
- Scripts ran with project-relative paths from the project root, as in prep.
- Four stems, no splits. The 16 geo pages stay on `location` because they borrow the landing page read and hold no locks of their own.
- `service` and `service-location` share one 16-section shape because they use the same 9 reads. The only difference: area topics sit in `service-area-map` on `service` and in `local-area` (client_fact `locations/buffalo-ny/geo-areas.md`) on `service-location`.
- `location` also holds `local-area` so the geo pages get area content.
- Lock `Wasp removal service` (offered) is hosted in `location > services-grid`. Lock `Termite control service` (not offered) is waived as client_fact with ref `services/`.
- All 155 card topics are hosted. No topic waivers, because no topic is punished or not offered.
- Section tier follows the first hosted topic. Topics in multi-read sections are listed in route order, so most `service` sections take the ant read's tier (`rare`).
- Urgent and emergency topics sit in `cta-banner`, matching the home `Contact and same-day service` topic. Prevention and entry sealing topics sit in `process-steps` as the closing step.
- Blocks: `faq` and `table` on every stem. Question flags are on the FAQ pages and price flags on the plan pages. No digest carries the `steps` flag.
- Eight custom section ids where no local library id fits. Reasons are in `_wireframe-notes.md`.

## Handoff Notes

- `/flies`, `/ticks` and their city pages are facts-only (unread). Their briefs carry the stem sections with no card topics.
- On a page whose read has no topic for a section, that section carries only the stem resolution brief and `word_ceiling: null`.
- Gates: `run-verification-gates.ts --handoff` exited 0 and executed the complete set for route `finalize`: `section-traceability` passed.

<!-- cards-added-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-17-wireframe-cards-r2-bb-g1-1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--cockroach-exterminator
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
---

# Batch bb-g1-1

Wrote one topic card for the cockroach exterminator read. Call: sections, 17 topics, no locks.

<!-- finalize-rerun: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-17-buffalo-finalize-rerun.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
  - finalize/section-traceability
  - finalize/wireframe-merge
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/cockroaches.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
---

# arch-create-wireframe finalize rerun: buffalo

## Summary

Route `finalize` ran `finalize/pool-stems`, `finalize/section-traceability` and `finalize/wireframe-merge` in order. Every script exited 0. The rerun picks up the new cockroach read (card `buffalo-new-york-united-states--cockroach-exterminator`, routes `/cockroaches` and `/cockroaches/buffalo-ny`). Four sidecars cover all 42 route-facts routes. Assembly wrote 2 new page briefs and left every other brief unchanged. The traceability gate passed.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize maps to the three finalize subroutines in order."
```

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 172 topics from 11 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts --route local (exit 0)

```
COUNTS 172 topics over 11 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No topic is marked `punished` or `not_offered`.

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No candidate lines, so every sidecar keeps `borrowed_bans: []`.

### assemble-wireframes.ts (exit 0)

```
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
NEW /cockroaches/buffalo-ny
FACTS_ONLY /flies/buffalo-ny unread
FACTS_ONLY /ticks/buffalo-ny unread
NEW /cockroaches
FACTS_ONLY /flies unread
FACTS_ONLY /ticks unread
ASSEMBLED 4 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```

A second assembly run printed no `NEW` or `CHANGED` lines, so the output is stable.

### verify-section-traceability.ts --json (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` reports.

## Deliverables Created

- Sidecars updated: `_section-source-map/service.yaml`, `_section-source-map/service-location.yaml`
- Stem briefs updated: `wireframes/briefs/service.yaml`, `wireframes/briefs/service-location.yaml`
- New page briefs: `wireframes/briefs/service/cockroaches.yaml`, `wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml`
- `_wireframe-notes.md` updated: 11 reads, 12 routes per service stem, cockroach read note

All under `.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/`. Stem lists are unchanged.

## Decisions

- Scope LOCAL (PLB): `libraries/section-patterns.md` only, `count-topics.ts --route local`.
- The `home` and `location` sidecars are unchanged because their read and locks did not change.
- `/cockroaches` joins `service` and `/cockroaches/buffalo-ny` joins `service-location`. The cockroach card fits the existing 16-section shape, so no new section and no split stem.
- All 17 cockroach topics are hosted, the same way in both service stems, placed in route order after the bee topics:
  - `hero`: cockroach exterminator service overview
  - `pest-signs`: signs of a cockroach problem
  - `pest-identification`: cockroach species and health risks
  - `treatment-options`: DIY roach products versus professional treatment
  - `process-steps`: how cockroach treatment works, cockroach entry points in homes (entry sealing is the closing prevention step, as for mice and rodents)
  - `treatment-safety`: preparing for cockroach treatment, pet and family safe treatment
  - `seasonal-pests`: local climate and pest conditions
  - `service-plans`: protection plans and one-time service
  - `commercial-services`: commercial pest control by industry
  - `trust-signals`: satisfaction guarantee, local team and company background
  - `testimonials`: customer reviews
  - `faq`: cockroach control FAQs
  - `services-grid`: other pests treated
  - `cta-banner`: contact and booking
- Section tiers are unchanged because each section's first hosted topic is still the ant topic.
- Blocks stay `faq` and `table`. The cockroach pages carry `question` and `price` flags and no `steps` flag.
- No waivers were added.

## Handoff Notes

- `/flies`, `/ticks` and their city pages are still facts-only (unread).
- Gates: `run-verification-gates.ts --handoff` exited 0 and executed the complete set for route `finalize`: `section-traceability` passed.
