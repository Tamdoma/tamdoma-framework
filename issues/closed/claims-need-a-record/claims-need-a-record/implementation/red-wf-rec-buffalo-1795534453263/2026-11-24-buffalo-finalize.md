---
skill: arch-create-wireframe
phase: wireframing-finalize
scope: finalize
result: FAILED
status: failed
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
written: 1
failed: 1
warnings: 0
---

# arch-create-wireframe: buffalo finalize

## Summary

HALT in `finalize/pool-stems` Step 1. `count-topics.ts` exited 1 because the mosquito card cites heading ids for a page that is not in the digests. No sidecar, brief or stem list was written. The traceability gate and `finalize/wireframe-merge` did not run.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml` (rewritten by `pool-cards.ts`)
- Nothing under `/.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/`

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 203 topics from 10 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts (exit 1)

```
count-topics: TOPIC_MAP_INVALID: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml: topics[66]: read buffalo-new-york-united-states--mosquito-control-near-me: heading cb8f8062c197344.8 is not in the digests; rerun wireframe evidence
```

### borrow-candidates.ts (exit 0)

Ran against the stale `counts.yaml`. The result does not count until `count-topics.ts` passes.

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

## Decisions

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize maps to the three finalize subroutines in order."
```

- Halted per `finalize/pool-stems` Step 1: any non-zero exit stops finalize.
- Root cause is the card, not the evidence. The digests hold page `cb8fe8062c197344` (`content-parsing-cb8fe8062c197344.json`). The card `cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml` writes it as `cb8f8062c197344` (the `e` is missing) in all 13 heading ids for that page: `.2`, `.4` to `.11` and `.13` to `.16`, on card lines 8, 47, 79, 98, 141, 147, 160, 167, 173 and 179.
- All 9 other cards cite only heading ids that exist in `digests.yaml`. I checked every card id against the digest heading ids.
- Finalize did not edit the card, because only the `wireframing` unit writes cards.
- Handoff paths with a leading `/` were run as project-root-relative paths.
- Verification gates were not run. The route stopped before any artifact existed for `section-traceability` to check.

## Handoff Notes

- Repair: rerun the `read-card` unit for `buffalo-new-york-united-states--mosquito-control-near-me` in `wireframing`, or correct `cb8f8062c197344` to `cb8fe8062c197344` in that card. Then rerun `wireframing-finalize` from Step 1.
- The evidence does not need to be rebuilt, although the script message says "rerun wireframe evidence". The digests are correct.
