# Map rebuttal D: framework-update-legacy

Slot D, 2026-11-21. Read: slots/map-merged.md only. Disagreements only. Checks are mine, 2026-11-21, on main ea587806d7 and release 8c990cf301.

## Facts in the merge

- D1, M1 count. 33 markerless consumers under /home/ivan/Work/personal hold a legacy `admin-fetchmerge/SKILL.md` (MDConsultingNY 28, Net Reach Consulting 4, Igor Zujic 1). 30 of them contain `merge tamdomasource/main` (26, 3, 1). The other 3 hold a later legacy text. "33 that merge main" is 3 too many. No pick changes.
- D2, Fork 1 Finding, consequence line. It joins two routes that write different things.
  - Q6's route on a main-merging skill: history, `issues/` (23,888 files), the workflow file kept as `unresolved-retired`, and the push scope problem.
  - The 2026-10-01 manual crossover (`git merge <release sha> ...`, issues/chart/legacy-update-adoption/INTAKE.md "Known workaround"): the release tree has no `issues/` and no workflow file (`RELEASE_DROPS` in `release-build.ts`). It still imports main's history and the 5 workflow commits, so the push scope problem stays. With no merge base, `-X theirs` also takes the release's shared root files whole.
  - Consequence: B's O3 fixes two of the three harms and leaves the blocked push. The operator notice should say that, or O3 reads as equal to O1.
- D3, M7 scope. The `handoff-schema.ts` refusal (`rule.run`, `kind !== 'handoff'` pushes `argument-kind-invalid`) applies to Skill tool dispatches only. A typed `/name` passes `userprompt/typed-entry.ts` (`!skill || skill.argumentKind !== 'handoff'` exits allow). The legacy `admin-fetchmerge` has `disable-model-invocation: true`, so typed entry is its only lane and nothing refuses it. This agrees with M8. It matters for wording: Fork 2 does not end #780's invocability half.
- M3 recheck: none. All 189 refused paths are under `.claude/`, and 53 tuples exist in full main history. 136 holds.

## Attention points

### 1. Fork 1 waits for the operator
None on the call. My map said A records a Q6 narrowing or carries it to the operator. Two requests for the notice:
- State the cost of waiting: 30 consumers still hold a skill that merges main, and the release note still tells them to run it. Each crossing before the answer repeats #780.
- Keep the closing refusal line inside the waiting fork. A line that points at today's Transition text sends the agent to the merge.

### 2. Fork 2 O1 versus O2
None. I withdraw O2. I missed the `argument-kind-invalid` refusal in `handoff-schema.ts`, which already names the dispatched skill, so a dispatch-time WARN repeats it. O1 is a one-line deletion.
- This also closes my map's R4. `validate-yaml-frontmatter.ts` maps `SKILL.md` to `skill.schema.yaml`, whose `required_fields` lists `argument-kind`. A framework skill written without it fails at write time.
- One limit, no action needed: a SKILL.md changed outside a hooked session (a merge, an editor) is caught only at dispatch.

### 3. #783 completed by the Fork 2 leaf, folder half Off route
Accepted, with one condition. I withdraw my map's "#783 completes when both land". Fork 1 now waits on the operator, and holding a deterministic leaf's seed on that answer buys nothing.
- Condition: the Off route line and the completion note say what is not delivered. #783 expected dead skills to stop being invocable and the folders to be removed or listed. Fork 2 delivers neither. After it lands, the 21 never-shipped folders are silent everywhere: the scan WARN was the only output that named them.
- Consequence if left unsaid: the seed closes as fixed while the consumer still lists 23 dead skills in every session. The owner's delete step and the leftover listing exist only if the operator takes Fork 1 O2.

## Everything else
None.
