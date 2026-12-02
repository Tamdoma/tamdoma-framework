# Final-shape check, slot C — chart satellite-design-repair (round: map picks)

You are slot C. A recorded its picks under Full autopilot. Check the final shapes for one thing each: will the binding parts, built as written, break something real? Not preference. Evidence with path plus function.

Read the `## Taken` section (binding parts) of:
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/forks/record-step-input.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/forks/repair-allowance-walk.md` (also its `## Question` pitfalls line)

Focus points:
1. Spec-agreement check in `check-site-design.ts` (manifest `cycle`, `revision`, `repairs_used`, `repair_cycle_id` equal the site's spec): does any writer other than the design worker set those manifest fields (migration, renderer upgrade, rebind, legacy v1 packages, recorded fixtures), or can a stale spec meet a newer manifest when `check-site-design.ts` runs over all saved packages? If so, name it.
2. `repair_cycle_id` values per unit kind and "absent reads as null": any case that spends two repairs in one walk or blocks a first repair in a new walk, other than the accepted one-time case for in-flight legacy manifests?
3. #950: the step, site and revision rules. Any handoff kind the rules miss?

Reading rule: read process text by named section, batch independent reads, read content you already hold at most once per session; changed or unread sections stay readable; code under study may be read whole; never cite line ranges.

Write "none" or each problem to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/slots/map-final-check-C.md`, then run:

`hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/slots/map-final-check-C.md"`
