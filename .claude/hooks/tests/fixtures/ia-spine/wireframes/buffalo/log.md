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
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/parse-list.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/content-parsing-tasks.json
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

# arch-create-wireframe: buffalo prep

## Summary

Route `prep` ran `prep/plan-units` end to end. Every script exited 0. The fetch reused all 60 saved pages at $0. Prep wrote route facts for 40 pages, 10 read-card unit inputs, the manifest and 2 batch assignments. The prep gate printed `PREP_OK 40 pages` and the configured `prep-evidence` gate passed.

coverage: complete

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route prep; objective names prep work only."
```

## Deliverables Created

- `E/parse-list.yaml`, `E/content-parsing-tasks.json` (build-parse-list.ts)
- `E/digests.yaml`, `E/reads.yaml` (build-digests.ts)
- `E/route-facts.yaml`, `E/units/<read>.yaml` x10 (plan-units.ts)
- `context/architecture/buffalo/unit-specs/manifest.yaml`, `_batch-assignments.yaml` (plan-units.ts)

`E` = `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/`.

## Script Lines

### build-parse-list.ts (exit 0)

```
OMITTED buffalo-new-york-united-states--mouse-exterminator-near-me position 20 https://ecoservepest.com/services/rodent-control
PARSE_LIST 10 reads, 86 references, 60 pages: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### dataforseo content-parsing (exit 0)

```
ok: true
manifest: manifest-20261124T231843.039-cadda443.json
answered: 0
reused: 60
spent: 0
cost_state: exact
EXIT 0
```

### build-digests.ts (exit 0)

```
THIN buffalo-new-york-united-states--bed-bug-exterminator 2 usable page-1 pages, below 3
DIGESTS 60 pages, 55 usable: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

The `THIN` line is a note for the unit model. It is not residue.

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
READ_NOTE /mice buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 5
READ_NOTE /mice/buffalo-ny buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 5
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

### batch-lane.ts fit (exit 0)

```
batch=1 pages=2 size=34679
batch=2 pages=2 size=31151
```

### check-prep.ts (exit 0)

```
PREP_OK 40 pages
```

### run-verification-gates.ts --handoff

```
Gate "prep-evidence" passed gateId=prep-evidence skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 70e165f9-aae2-4060-ad16-40f2af06157a/1795562293338; executed: prep-evidence
```

A second run executed no further gate, so the set is complete.

## Decisions

1. Paths in the handoff are project-root paths. Scripts ran from the project root with the leading `/` removed.
2. `<max>` = 1.00 from `arch-research-keywords/data/settings.yaml` `max_cost_usd_per_call.value`.
3. `<specs>` = `.spec/workspaces/website/context/architecture/buffalo/unit-specs/` from `unit_execution.manifest_path_pattern`.

## Handoff Notes

- 10 `read-card` units in 2 batches (8 and 2 units) are ready for `arch-template-build-batch`. `batch-lane.ts` `pages=` is context pages, not units.
- Bed-bug read is thin (2 usable page-1 pages). The unit model weighs this in its `call`.
- `/locations/buffalo-ny` carries the not-offered lock `Termite control service`. Assembly drops it with `reason: not_offered`.
- 20 pages are facts-only: 16 geo pages (`no_read`) and the flies and ticks pages (`unread`).
- `E/counts.yaml`, `E/topic-map.yaml` and `E/scope.yaml` predate this run. Prep did not write them. Finalize regenerates counts and topic map from the cards.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--ant-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bed-bug-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bee-removal-near-me
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--flea-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--mosquito-control-near-me
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--mouse-exterminator-near-me
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--pest-control
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml]
  - unit_id: buffalo-new-york-united-states--rat-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml]
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml
---

# wireframe-cards-r1-b1

Wrote eight topic cards, one per read unit, from each unit input's digests and usable_page1. All eight calls are `sections`. The bed bug read has only two usable page-1 results, but its digests agree on the core subjects, so it was kept as `sections`. The pest-control card holds one topic for each of its two locks, using the exact key text: "Termite control service" and "Wasp removal service". The other seven units have no locks. Subjects that state facts about a business, such as guarantees, follow-ups, response times, hours, pricing policy, property types, ownership and other pests treated, are separate topics. No resolution_brief states what the business offers.

<!-- cards-2: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b2.md -->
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
local_plans:
  - patterns/topic-card
---

Batch b2 wrote two topic cards. Both reads have no locks.

Rodent exterminator: call sections, 25 topics from 8 usable digests (usable_page1 4).

Wasp exterminator: call sections, 22 topics from 5 usable digests (usable_page1 3).

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
  - definition/section-skeleton
  - finalize/section-traceability
  - finalize/wireframe-merge
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-area.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
---

# arch-create-wireframe: buffalo finalize

## Summary

Route `finalize` pooled the 10 topic cards into 5 stems, wrote one sidecar per stem, assembled the stem lists and 40 page briefs by script, and passed the traceability gate. Every script exited 0. The stems are home (1 route), location (1), service (11), service-location (11) and service-area (16, facts-only skeleton). No topic was punished and no borrow candidate existed. One punished ban drops "Other pests treated" from /ants and /ants/buffalo-ny because its termite sub-point has no consistent record. Every card topic is hosted or waived, with 134 waivers in total.

## Deliverables Created

- 5 sidecars: `wireframes/buffalo/_section-source-map/{home,location,service,service-location,service-area}.yaml`
- 5 stem lists and 5 stem briefs under `wireframes/buffalo/wireframes/`, plus 40 page briefs under `wireframes/buffalo/wireframes/briefs/<stem>/`
- `wireframes/buffalo/_wireframe-notes.md`
- `evidence/buffalo/topic-map.yaml` and `evidence/buffalo/counts.yaml` (script-written)

## Script Lines

```
$ bun .claude/skills/arch-create-wireframe/scripts/pool-cards.ts --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/
TOPIC_MAP 213 topics from 10 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/count-topics.ts --deliverables .spec/workspaces/website/deliverables --project buffalo --topics .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml --business .spec/shared/business/ --route local
COUNTS 213 topics over 10 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/borrow-candidates.ts --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/ --wireframes .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/ --business .spec/shared/business/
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
PUNISHED_BAN /ants/buffalo-ny Other pests treated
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
PUNISHED_BAN /ants Other pests treated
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
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --wireframes .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/ --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/ --business .spec/shared/business/ --json
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
exit 0

$ bun .claude/hooks/scripts/run-verification-gates.ts --handoff .spec/workspaces/website/orchestrator/handoffs/finalize.json
Gate "section-traceability" passed
executed: section-traceability
exit 0
```

A second assembly run, made while writing this log, printed the same lines without `NEW` because nothing changed. Traceability reports are empty: every trust key the briefs cite exists in `facts/trust.yaml`.

## Decisions

Blocks: service and service-location list `faq` (7 of 8 faq-section pages carry the question flag) and `table` (4 of 6 treatment-options pages carry the price flag). No section page carries the steps flag. Home, location and service-area list no blocks.

Hosted claim topics and the records that back them:

- Pests treated, Other pests treated: `services/*.md` (ants, bed bugs, bees, cockroaches, fleas, flies, mice, mosquitoes, rats, rodents, ticks, wasps)
- Wasp removal service (lock, location stem): `services/wasps.md`
- Free estimates, Free quotes, Free quote, Inspection before treatment: `facts/trust.yaml` pricing_stance
- How booking works, Scheduling service, Contacting a rodent exterminator: `facts/gbp-profiles.yaml` phone, `locations/buffalo-ny/info.md`, `facts/trust.yaml` pricing_stance
- Licensing and insurance: `facts/trust.yaml` licences and insurance, stated about the business as operator only
- Service area, Service area around Buffalo, Service area across Western New York: `locations/<office>/geo-areas.md`, `locations/<office>/info.md`, `facts/market.yaml`
- Rat and mouse control overview, What rodent control covers, Wasp and stinging insect control overview, Bed bug treatment overview, Removing the hive at its source: the matching `services/*.md` record, framed generically with no method claimed

Waived claim topics: process, follow-up, safety, plan, timing, hours, staff, property-type, guarantee-term, pricing-policy, review and ownership topics have no record and are waived whole. "Licensed and insured technicians" is waived because the operator licence does not back technician claims. "Local Buffalo attractions" is waived on the service stem and hosted by local-area on the service-location stem. "Termite control service" is waived on the location stem as a lock not offered (`ref: services/`). Home leaves both lock keys unhosted.

Punished ban: "Other pests treated" on /ants and /ants/buffalo-ny. The ant card's sub-point "Whether termites are covered" has conflicting records: no termite service record, but `facts/gbp-profiles.yaml` lists "Termite control service" as a Buffalo category.

Service-area stem: no read, so it follows `definition/section-skeleton` with default sections and a `locations/<office>/geo-areas.md` local-area section.

## Handoff Notes

- The termite conflict needs an operator decision: either add a termite service record or remove the "Termite control service" category from `facts/gbp-profiles.yaml`.
- The bed-bug read is thin (2 usable page-1 pages), so its counts rest on two pages.
- /flies, /ticks and their city pages have no read. Their briefs carry the stem's sections with default sources.
- No records exist for guarantees beyond "100% service commitment", hours, reviews, staff, property types or plans. Adding them would let the writer host the waived topics.

<!-- cards-added-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r2-bb-g1-1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--cockroach-exterminator
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
    findings:
      - "call: sections (9 usable digests, usable_page1 4)"
      - "21 topics, 0 locks"
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
local_plans:
  - patterns/topic-card
---

# Batch bb-g1-1

Wrote one topic card for read buffalo-new-york-united-states--cockroach-exterminator with call `sections`. The unit had no locks. Business-fact subjects (guarantee, pet-friendly treatment, protection plans, same-day service, commercial property types, other pests, history, location) are separate topics.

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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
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
---

# arch-create-wireframe: buffalo finalize rerun

## Summary

Route `finalize` reran after the cockroach read was added. The 11 topic cards pooled into 234 topics over the same 5 stems. The service and service-location sidecars now hold /cockroaches and /cockroaches/buffalo-ny, host 12 of the cockroach card's 21 topics, and waive the rest. Home, location and service-area sidecars did not change because their reads and route facts did not change. Assembly wrote 2 new page briefs (42 in total), every script exited 0, and the traceability gate passed.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Route finalize. The service-area sidecar from the first finalize was kept unchanged, so section-skeleton did not run again"
```

## Deliverables Created

- Updated sidecars: `wireframes/buffalo/_section-source-map/service.yaml`, `service-location.yaml`
- New page briefs: `wireframes/buffalo/wireframes/briefs/service/cockroaches.yaml`, `briefs/service-location/cockroaches/buffalo-ny.yaml`
- Reassembled stem lists and stem briefs for all 5 stems (script-written)
- `evidence/buffalo/topic-map.yaml`, `evidence/buffalo/counts.yaml` (script-written)
- `wireframes/buffalo/_wireframe-notes.md` (rewritten, 148 waivers)

## Script Lines

```
$ bun .claude/skills/arch-create-wireframe/scripts/pool-cards.ts --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/
TOPIC_MAP 234 topics from 11 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/count-topics.ts --deliverables .spec/workspaces/website/deliverables --project buffalo --topics .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml --business .spec/shared/business/ --route local
COUNTS 234 topics over 11 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/borrow-candidates.ts --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/ --wireframes .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/ --business .spec/shared/business/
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
PUNISHED_BAN /ants/buffalo-ny Other pests treated
PUNISHED_BAN /cockroaches/buffalo-ny Other pests treated
NEW /cockroaches/buffalo-ny
FACTS_ONLY /flies/buffalo-ny unread
FACTS_ONLY /ticks/buffalo-ny unread
PUNISHED_BAN /ants Other pests treated
PUNISHED_BAN /cockroaches Other pests treated
NEW /cockroaches
FACTS_ONLY /flies unread
FACTS_ONLY /ticks unread
ASSEMBLED 5 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
exit 0

$ bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --wireframes .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/ --evidence .spec/workspaces/website/deliverables/architecture/evidence/buffalo/ --business .spec/shared/business/ --json
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
exit 0

$ bun .claude/hooks/scripts/run-verification-gates.ts --handoff .spec/workspaces/website/orchestrator/handoffs/finalize-rerun.json
Gate "section-traceability" passed
executed: section-traceability
exit 0
```

traceability_status: PASS. Reports are empty. No existing brief printed `CHANGED`, because the new topics only reach the cockroach pages.

## Decisions

Records read whole in this pass: `facts/gbp-profiles.yaml`, `facts/market.yaml`, `facts/trust.yaml`, `facts/local.md` (lines 1 to 4047, in five consecutive parts), all 12 `services/*.md`, and `info.md` and `geo-areas.md` for each of the three offices. No `voc/` or `brand/` folder exists.

Cockroach topics hosted, same section ids on both stems:

- service-intro: Cockroach extermination overview. Its sub-point "Buffalo as the place served" rests on `services/cockroaches.md` and `locations/buffalo-ny/info.md`.
- pest-identification: Cockroach species and behavior
- signs-of-infestation: Signs of a cockroach problem
- where-pests-hide: Common entry points in homes
- local-conditions: Local climate and conditions that drive cockroaches, Seasonal pest activity. These are facts about the place, not about the business.
- preparing-for-service: Preparing a home for cockroach treatment (homeowner steps only)
- diy-vs-professional: DIY cockroach killers compared
- service-area-map (service) / local-area (service-location): Office location and service area. Rests on `locations/<office>/info.md` and `locations/<office>/geo-areas.md`.
- cta-banner: Contact and next step. Its sub-point "What happens after contact" rests on `facts/trust.yaml` pricing_stance, and "How to get in touch" on `facts/gbp-profiles.yaml` phone and `locations/buffalo-ny/info.md`.
- services-grid: Other pests treated stays hosted, backed by `services/*.md`.

Claim topics hosted earlier keep the records named in the first finalize log: pest lists on `services/*.md`, free estimates and booking on `facts/trust.yaml` pricing_stance and the phone records, licensing and insurance on `facts/trust.yaml` as operator only, service areas on the location records and `facts/market.yaml`.

New cockroach waivers, each on both stems:

- How cockroach treatment works: "Monitoring results" is a follow-up practice with no record.
- Cockroach and pest control FAQ: treatment timing and kid and pet safety have no record.
- Pet-friendly treatment: no record states which products the business uses or that they are safe.
- Ongoing protection plans versus one-time treatment: no plan record.
- Commercial property types served: no property-type record.
- Reasons to choose this provider: no record states speed or results.
- Company history and ownership: no ownership or years record.

Satisfaction guarantee, Same-day service and Customer reviews were already waived by text on both stems, and those reasons fit the cockroach versions.

Punished bans: "Other pests treated" on /cockroaches and /cockroaches/buffalo-ny, as on the ant pages. The cockroach card's version lists "Termites", and the records conflict: there is no termite service record, but `facts/gbp-profiles.yaml` lists "Termite control service" as a Buffalo category.

Blocks did not change: service and service-location keep `faq` and `table`. The cockroach FAQ topic is waived, so it adds no block evidence.

No borrow candidates exist and `W/overrides.yaml` does not exist.

## Handoff Notes

- The termite conflict is still open and now affects 4 pages (/ants, /ants/buffalo-ny, /cockroaches, /cockroaches/buffalo-ny). An operator should either add a termite service record or remove the "Termite control service" category from `facts/gbp-profiles.yaml`.
- The prep log has no `READ_NOTE` for the cockroach read. The notes take `usable_page1 4` from its unit input and `E/counts.yaml`.
- /flies, /ticks and their city pages are still facts-only (unread).
