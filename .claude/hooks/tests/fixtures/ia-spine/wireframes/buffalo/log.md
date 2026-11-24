<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-prep.md -->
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

Route `prep` ran `prep/plan-units` end to end. Every script exited 0. Prep wrote route facts for 40 pages, 10 unit inputs (one per saved read), the manifest and the batch assignments. The `prep-evidence` gate passed with no findings.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route prep carries the prep phase; prep/plan-units is its only subroutine."
```

Scope: LOCAL (PLB), library `libraries/section-patterns.md`.

## Deliverables Created

- `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/content-parsing-tasks.json`, `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/parse-list.yaml`
- `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/digests.yaml`, `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/reads.yaml`
- `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/route-facts.yaml` (40 pages)
- `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/<read>.yaml` (10 files)
- `.spec/workspaces/website/context/architecture/buffalo/unit-specs/manifest.yaml` (10 `read-card` rows, status pending)
- `.spec/workspaces/website/context/architecture/buffalo/unit-specs/_batch-assignments.yaml` (batch 1: 8 units, batch 2: 2 units)

## Script Lines

### build-parse-list.ts (exit 0)

```
OMITTED buffalo-new-york-united-states--mouse-exterminator-near-me position 20 https://ecoservepest.com/services/rodent-control
PARSE_LIST 10 reads, 82 references, 58 pages: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### dataforseo content-parsing (exit 0)

```
ok: true, answered: 0, reused: 58, spent: 0, cost_state: exact
cost: $0.00 (58 saved answers reused)
exit: 0
```

### build-digests.ts (exit 0)

```
THIN buffalo-new-york-united-states--bed-bug-exterminator 2 usable page-1 pages, below 3
DIGESTS 58 pages, 53 usable: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

The `THIN` line is a note for the unit model, not residue.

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
FACTS_ONLY /locations/buffalo-ny/alden no_read
FACTS_ONLY /locations/buffalo-ny/amherst no_read
FACTS_ONLY /locations/buffalo-ny/cheektowaga no_read
FACTS_ONLY /locations/buffalo-ny/clarence no_read
FACTS_ONLY /locations/buffalo-ny/depew no_read
FACTS_ONLY /locations/buffalo-ny/east-aurora no_read
FACTS_ONLY /locations/buffalo-ny/eden no_read
FACTS_ONLY /locations/buffalo-ny/hamburg no_read
FACTS_ONLY /locations/buffalo-ny/kaisertown no_read
FACTS_ONLY /locations/buffalo-ny/kenmore no_read
FACTS_ONLY /locations/buffalo-ny/lackawanna no_read
FACTS_ONLY /locations/buffalo-ny/lancaster no_read
FACTS_ONLY /locations/buffalo-ny/north-buffalo no_read
FACTS_ONLY /locations/buffalo-ny/orchard-park no_read
FACTS_ONLY /locations/buffalo-ny/west-seneca no_read
FACTS_ONLY /locations/buffalo-ny/williamsville no_read
FACTS_ONLY /ticks unread
FACTS_ONLY /ticks/buffalo-ny unread
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
ROUTE_FACTS 40 pages, 10 units: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

`READ_NOTE` lines are notes for the unit model, not residue.

### batch-lane.ts fit (exit 0)

```
batch=1 pages=2 size=34679
batch=2 pages=2 size=31151
```

### check-prep.ts (exit 0)

```
PREP_OK 40 pages
```

### run-verification-gates.ts (exit 0)

```
Gate "prep-evidence" passed gateId=prep-evidence skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt b0554b8b-9c80-42e2-90c7-cefaa4ba6211/1795539029982; executed: prep-evidence
```

The second run executed no further gate, so the set is complete.

## Decisions

- Units are reads: 10 reads give 10 `read-card` units. Each service hub and its Buffalo service page share one unit, and `/` shares one with `/locations/buffalo-ny`.
- 20 pages are facts-only: 16 geo pages (`no_read`) and 4 pages for flies and ticks (`unread`). None is a gate finding.
- `Termite control service` is not offered on `/locations/buffalo-ny`. Assembly drops it with a `not_offered` waiver at finalize.
- No `DISCLOSURE_TEXT_MISSING` or `OVERRIDE_STALE` finding. No `W/overrides.yaml` exists.

## Handoff Notes

- Next phase `wireframing` runs the 10 `read-card` units through `arch-template-build-batch` in 2 batches.
- `buffalo-new-york-united-states--bed-bug-exterminator` has 2 usable page-1 pages. Its unit model weighs a `sections` or `facts_only` call.
- `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml`, `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml`, `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/scope.yaml` and `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/meta.json` predate this run and were not written by prep. Finalize rewrites `counts.yaml` and `topic-map.yaml`.
- The fetch ran twice (both $0, all reused), so `.spec/workspaces/website/deliverables/architecture/evidence/buffalo` holds two new runner manifests from this session.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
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

# wireframe-cards-r1-b1

Eight read-card units written per patterns/topic-card. All eight calls are `sections`. Bed bug (usable_page1 2) and flea (usable_page1 3) were judged on digest depth. The pest-control card carries both lock topics, `Termite control service` (not offered) and `Wasp removal service` (offered), with key text exact. Business-fact subjects (guarantee, hours, pricing policy, ownership, property types, follow-up, plans, discounts) are separate topics with neutral briefs. Navigation-only headings (careers, link lists) were not given topics.

<!-- cards-2: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b2.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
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
local_plans:
  - patterns/topic-card
---

# Batch b2: wireframe topic cards

Wrote two cards, both with `call.use: sections`. Neither unit has locks. The rodent read has 6 digests with shared rodent subjects. The wasp read has 3 wasp-specific digests that set its topics. A general pest page and a preparation-only page added a few topics. Business-fact subjects (guarantee, hours, free quotes, follow-up, property types, service area) are their own topics with neutral resolution briefs.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-finalize.md -->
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/home.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-area.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home/index.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/alden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/amherst.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/cheektowaga.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/clarence.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/depew.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/east-aurora.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/eden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/hamburg.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kaisertown.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kenmore.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lackawanna.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lancaster.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/north-buffalo.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/orchard-park.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/west-seneca.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/williamsville.yaml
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
---

# arch-create-wireframe finalize: buffalo

## Summary

Route `finalize` ran its three subroutines in order. Every script exited 0. Finalize pooled 10 topic cards into 202 topics, wrote one sidecar per stem for 5 stems (40 routes), assembled the stem lists, stem briefs and 40 page briefs by script, and wrote the wireframe notes. The section-traceability gate passed with no codes.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize carries the finalize phase; its subroutines run in this fixed order."
```

## Deliverables Created

- Topic map and counts: `topic-map.yaml`, `counts.yaml` under the evidence folder
- Sidecars: `_section-source-map/{home,location,service,service-location,service-area}.yaml`
- Stem lists: `wireframes/<stem>.md` for 5 stems
- Stem briefs: `wireframes/briefs/<stem>.yaml` for 5 stems
- Page briefs: 40 files under `wireframes/briefs/<stem>/`
- Notes: `_wireframe-notes.md` (stems, evidence, 14 custom patterns, 130 omission waivers)

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 202 topics from 10 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts (exit 0)

```
COUNTS 202 topics over 10 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### assemble-wireframes.ts (exit 0)

```
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
NEW /
NEW /locations/buffalo-ny
NEW /locations/buffalo-ny/alden
FACTS_ONLY /locations/buffalo-ny/alden no_read
NEW /locations/buffalo-ny/amherst
FACTS_ONLY /locations/buffalo-ny/amherst no_read
NEW /locations/buffalo-ny/cheektowaga
FACTS_ONLY /locations/buffalo-ny/cheektowaga no_read
NEW /locations/buffalo-ny/clarence
FACTS_ONLY /locations/buffalo-ny/clarence no_read
NEW /locations/buffalo-ny/depew
FACTS_ONLY /locations/buffalo-ny/depew no_read
NEW /locations/buffalo-ny/east-aurora
FACTS_ONLY /locations/buffalo-ny/east-aurora no_read
NEW /locations/buffalo-ny/eden
FACTS_ONLY /locations/buffalo-ny/eden no_read
NEW /locations/buffalo-ny/hamburg
FACTS_ONLY /locations/buffalo-ny/hamburg no_read
NEW /locations/buffalo-ny/kaisertown
FACTS_ONLY /locations/buffalo-ny/kaisertown no_read
NEW /locations/buffalo-ny/kenmore
FACTS_ONLY /locations/buffalo-ny/kenmore no_read
NEW /locations/buffalo-ny/lackawanna
FACTS_ONLY /locations/buffalo-ny/lackawanna no_read
NEW /locations/buffalo-ny/lancaster
FACTS_ONLY /locations/buffalo-ny/lancaster no_read
NEW /locations/buffalo-ny/north-buffalo
FACTS_ONLY /locations/buffalo-ny/north-buffalo no_read
NEW /locations/buffalo-ny/orchard-park
FACTS_ONLY /locations/buffalo-ny/orchard-park no_read
NEW /locations/buffalo-ny/west-seneca
FACTS_ONLY /locations/buffalo-ny/west-seneca no_read
NEW /locations/buffalo-ny/williamsville
FACTS_ONLY /locations/buffalo-ny/williamsville no_read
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
ASSEMBLED 5 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```

### verify-section-traceability.ts (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

### run-verification-gates.ts (exit 0)

```
[tamdoma][INFO][verification-gate-pass] Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 7ba4aadd-5701-44cb-a0fa-f4dc7d239fd6/1795539564265; executed: section-traceability
```

A second run recorded the attempt with no gate left to execute.

## Decisions

- Business records: every record under `.spec/shared/business/` was read whole. `facts/local.md` was read in consecutive parts from line 1 to line 4047.
- Claim rule: a card topic that asserts a business fact is hosted only where a record states it. Every other claim topic is waived with the reason in its sidecar and in `_wireframe-notes.md`.
- Hosted claim topics and their records:
  - Free estimates, free quotes and inspection before treatment: `facts/trust.yaml#pricing_stance`
  - Licensing and insurance: `facts/trust.yaml#licences` and `#insurance` (operator level only, nothing about technicians)
  - Service areas: `locations/buffalo-ny/geo-areas.md`. Home also uses the `niagara-falls-ny` and `sanborn-ny` geo-areas.
  - Contact, booking and Local office: `locations/*/info.md` plus `facts/trust.yaml#pricing_stance`
  - Tick control and other pests: `services/*.md`
  - Lock "Wasp removal service" on `/locations/buffalo-ny`: `services/wasps.md`, hosted in services-grid
- Lock "Termite control service" on `/locations/buffalo-ny` is not offered. It is waived as client_fact with ref `services/`.
- Blocks: home and location carry `[faq]`. service and service-location carry `[table, faq]` (treatment-methods holds the price flags, faq holds the question flags). service-area carries none. No digest has steps flags.
- No borrowed bans (0 candidates), no punished bans (no punished row), no `overrides.yaml`.
- Script quirk: `assemble-wireframes.ts` labels required topics in a client_fact section as `consensus` in page briefs. On service-location the local-area section hosts "Things to do in Buffalo" and shows `consensus` even where the read count is below the consensus line (bed bugs 1/2).

## Handoff Notes

- service-intro falls back to a default source on pages whose pest has no hosted intro topic (for example `/rats/buffalo-ny`).
- `/flies`, `/ticks` and their `/buffalo-ny` pages are facts-only (unread). The 16 geo pages are facts-only (no_read).

<!-- cards-added-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r2-bb-g1-1.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--cockroach-exterminator
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
    findings: []
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
local_plans: []
---

# Batch bb-g1-1

One read-card unit for read `buffalo-new-york-united-states--cockroach-exterminator`. Call `sections` (usable_page1 4, nine usable digests). The read has no locks. The card holds 20 topics, with business-fact subjects (plans, commercial properties, pet-friendly treatment, guarantee, same-day service, ownership, office) each written as its own topic.

<!-- finalize-rerun: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-finalize-rerun.md -->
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home/index.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/alden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/amherst.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/cheektowaga.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/clarence.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/depew.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/east-aurora.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/eden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/hamburg.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kaisertown.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kenmore.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lackawanna.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lancaster.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/north-buffalo.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/orchard-park.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/west-seneca.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/williamsville.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ants/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bed-bugs/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bees/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/cockroaches.yaml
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-area.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
---

# arch-create-wireframe finalize rerun: buffalo

## Summary

Route `finalize` ran its three subroutines in order. Every script exited 0. The rerun picks up the new cockroach card: 11 cards pooled into 222 topics, 5 stems over 42 routes. The service and service-location sidecars gained `/cockroaches` and `/cockroaches/buffalo-ny`, 9 hosted cockroach topics and 9 waived ones each. The other three sidecars are unchanged. Assembly wrote 42 page briefs. The section-traceability gate passed with no codes.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize carries the finalize phase; its subroutines run in this fixed order."
```

## Deliverables Created

- Topic map and counts: `topic-map.yaml`, `counts.yaml` under the evidence folder (rewritten)
- Sidecars: `_section-source-map/service.yaml` and `service-location.yaml` updated, `home`, `location`, `service-area` kept as is
- Stem lists and stem briefs: 5 stems
- Page briefs: 42 files under `wireframes/briefs/<stem>/`, 2 new (`/cockroaches`, `/cockroaches/buffalo-ny`)
- Notes: `_wireframe-notes.md` (11 reads, 148 omission waivers)

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 222 topics from 11 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts (exit 0)

```
COUNTS 222 topics over 11 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No BORROW_CANDIDATE lines.

### assemble-wireframes.ts (exit 0)

```
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
FACTS_ONLY /locations/buffalo-ny/alden no_read
FACTS_ONLY /locations/buffalo-ny/amherst no_read
FACTS_ONLY /locations/buffalo-ny/cheektowaga no_read
FACTS_ONLY /locations/buffalo-ny/clarence no_read
FACTS_ONLY /locations/buffalo-ny/depew no_read
FACTS_ONLY /locations/buffalo-ny/east-aurora no_read
FACTS_ONLY /locations/buffalo-ny/eden no_read
FACTS_ONLY /locations/buffalo-ny/hamburg no_read
FACTS_ONLY /locations/buffalo-ny/kaisertown no_read
FACTS_ONLY /locations/buffalo-ny/kenmore no_read
FACTS_ONLY /locations/buffalo-ny/lackawanna no_read
FACTS_ONLY /locations/buffalo-ny/lancaster no_read
FACTS_ONLY /locations/buffalo-ny/north-buffalo no_read
FACTS_ONLY /locations/buffalo-ny/orchard-park no_read
FACTS_ONLY /locations/buffalo-ny/west-seneca no_read
FACTS_ONLY /locations/buffalo-ny/williamsville no_read
CHANGED /ants/buffalo-ny
CHANGED /bed-bugs/buffalo-ny
CHANGED /bees/buffalo-ny
NEW /cockroaches/buffalo-ny
CHANGED /fleas/buffalo-ny
CHANGED /flies/buffalo-ny
FACTS_ONLY /flies/buffalo-ny unread
CHANGED /mice/buffalo-ny
CHANGED /mosquitoes/buffalo-ny
CHANGED /rats/buffalo-ny
CHANGED /rodents/buffalo-ny
CHANGED /ticks/buffalo-ny
FACTS_ONLY /ticks/buffalo-ny unread
CHANGED /wasps/buffalo-ny
CHANGED /ants
CHANGED /bed-bugs
CHANGED /bees
NEW /cockroaches
CHANGED /fleas
CHANGED /flies
FACTS_ONLY /flies unread
CHANGED /mice
CHANGED /mosquitoes
CHANGED /rats
CHANGED /rodents
CHANGED /ticks
FACTS_ONLY /ticks unread
CHANGED /wasps
ASSEMBLED 5 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```

The CHANGED lines on the other service and service-location pages come from one edit: the `service-area-map` brief now also names the Buffalo office address (see Decisions).

### verify-section-traceability.ts (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `reports` lines.

### run-verification-gates.ts (exit 0)

```
[tamdoma][INFO][verification-gate-pass] Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 26e17f52-26a1-4473-9cb8-27373085ab4f/1795540329548; executed: section-traceability
```

A second run recorded the attempt with no gate left to execute.

## Decisions

- Business records read whole in this pass: `facts/gbp-profiles.yaml`, `facts/market.yaml`, `facts/trust.yaml`, the 12 `services/*.md`, and `info.md` and `geo-areas.md` for `buffalo-ny`, `niagara-falls-ny` and `sanborn-ny`. `facts/local.md` was read in consecutive parts from line 1 to line 4047 (1-600, 601-1300, 1301-2000, 2001-2700, 2701-3400, 3401-4047). No record changed since the last finalize.
- Cockroach topics hosted on service and service-location (all rare, winners 0-2 of 4):
  - service-intro: Cockroach control in Buffalo overview. The offer rests on `services/cockroaches.md`.
  - pest-signs: Signs of a cockroach problem
  - pest-identification: Cockroach types and health risks
  - pest-entry: Common cockroach entry points
  - seasonal-activity: Local climate and seasonal pest activity
  - diy-vs-professional: DIY cockroach killers
  - preparation: Preparing your home for cockroach treatment
  - service-area-map: Local office and service area. Rests on `locations/buffalo-ny/info.md` (address) and `locations/buffalo-ny/geo-areas.md` (towns). The section brief now names the office address too.
  - cta-contact-form: Contact for pest help. Rests on `locations/buffalo-ny/info.md` (phone).
- Cockroach topics waived (rare), each for a missing record:
  - How cockroach treatment works: sub-point "Monitoring results after treatment" is a follow-up claim
  - Other pests in the Buffalo area: sub-point "Termites" would list a pest the business does not treat
  - Ongoing pest protection plans, Commercial properties served, Pet-friendly treatment, Same-day service, Company background and ownership: no record
  - Why choose a cockroach exterminator: sub-points on experience and follow-through
  - Cockroach and pest control FAQs: sub-point "How many treatments are usually needed" is a repeat-visit claim
  - Satisfaction guarantee and Customer reviews: the stems already waive these exact topic texts (`facts/trust.yaml#guarantees` holds no terms, no review record exists), so no second waiver was added.
- Hosted claim topics from earlier reads, unchanged and checked against the records read in this pass:
  - Free estimates, Free quotes, Inspection before treatment: `facts/trust.yaml#pricing_stance`
  - Licensing and insurance: `facts/trust.yaml#licences` and `#insurance`, operator level only
  - Service areas: `locations/buffalo-ny/geo-areas.md`. Home also uses the `niagara-falls-ny` and `sanborn-ny` geo-areas.
  - Contact, booking and Local office: `locations/*/info.md` plus `facts/trust.yaml#pricing_stance`
  - Tick control and other offered pests: `services/*.md`
  - Lock "Wasp removal service" on `/locations/buffalo-ny`: `services/wasps.md`
- Lock "Termite control service" on `/locations/buffalo-ny` is not offered and stays waived as client_fact with ref `services/`.
- No borrowed bans (0 candidates). No punished bans (`counts.yaml` marks no topic punished or not_offered). No `overrides.yaml`.
- Blocks unchanged: service and service-location `[table, faq]`, home and location `[faq]`, service-area none.

## Handoff Notes

- The cockroach page briefs fall back to default sources in pest-risks, when-to-call, treatment-methods, prevention, cost-factors and faq, since no cockroach topic is hosted there.
- `assemble-wireframes.ts` gives page-brief sources the section's sidecar tier, not the topic's own count. So the cockroach service-intro topic shows `consensus` at 2 of 4 winners, because the section's first topic (Rodent control overview) is consensus.
- `/flies`, `/ticks` and their `/buffalo-ny` pages are facts-only (unread). The 16 geo pages are facts-only (no_read).
