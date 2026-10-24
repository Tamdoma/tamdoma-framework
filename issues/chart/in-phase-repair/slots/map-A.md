# Map A: in-phase-repair

Written before reading map-B and map-C.

## Root causes

1. The shared skill default says to stop. `.claude/skills/_shared/common-boilerplate.md` HALT Protocol lists "Blocking error preventing completion" as a halt reason and ends "When in doubt, HALT." Acceptance Criteria Template ends "If ANY criterion fails: `HALT: INCOMPLETE` with failures." Nothing separates a defect in the agent's own output from a blocker outside its reach. Every skill that follows the template inherits this, and per-site text then repeats it (B S6).
2. The orchestrator HALT runbook knows only one cause. `.claude/workflow/orchestrator/halt.md` handles missing inputs: check existing resources, then ask the user. It has no branch for "a produced artifact is defective, re-dispatch its producer". The re-dispatch machinery already exists in the same file: a later same-skill dispatch supersedes the failed record.
3. The repair lane drops non-batch producers. `.claude/workflow/orchestrator/parallel.md` Repair Lane step 4: "Other non-batch producers remain the operator's disposition list and are never dispatched." The direct-dispatch paragraph right after it already shows the route (one direct apply-change handoff per finding), but only for the foundation component check (B H17).
4. Gate text pairs HALT with repairs. The batch lane refuses halted gate logs (`GATE_LOG_HALTED`), so a gate that writes repairs and then prints `HALT:` blocks its own repair (B H20, also C S1 by kind).
5. Local text forbids the retry outright: the cadence engine "exactly once" (C F6), disavow "do not retry by editing run files" (B H3), dilutor-fit "surface verbatim and stop" (C F7), forms-provision "operator fixes the briefs" (B H18), finished-site-review status pages to operator (B H17).

Most of B's and C's holes are 1 to 3 surfacing in a specific skill. Scripts that exit non-zero with a precise message are detectors, not the hole. The caller rule decides what happens next, and many already print the remedy (C S2).

## Forks

- **Q1. Where does the rule live?**
  - 1a: one shared rule replaces the stop default in the boilerplate and halt.md, and contradicting local lines are deleted. My pick, because the fix is mostly removals and one rule.
  - 1b: a repair loop per site. That is about 40 loops and more code to maintain.
  - 1c: a hook-enforced registry of fixable halt codes. That is new machinery, and it judges form instead of cause.
- **Q2. Bound.** One shared bound counted per finding per dispatch, with the operator reached when the same check fails again after it. The orchestrator side needs the same count across re-dispatches. The number is open: 2 matches existing one-recovery grants, 3 gives model producers slack.
- **Q3. Cross-producer route.** When the producer is a different skill or an earlier step, the orchestrator re-dispatches that producer with the finding through its targeted or apply-change route, or the batch repair lane when one exists, then reruns the halted step. The rejected option keeps the operator disposition for non-batch producers.
- **Q4. Satellite review kinds** (`photo`, `page_content`, comparison, stale, unjudged). Either they emit repair entries into the existing envelope, or each keeps a halt that names its producer and the shared rule routes it. The second needs no new repair kinds if the orchestrator rule handles named producers.
- **Q5. Proof** without a paid live run. Text rules have no runtime. Script changes get fail-first tests at the script boundary.

## Pitfalls

- Unbounded loops: the shared bound plus "same check, same finding twice ends it".
- A repair that invents facts or changes approved meaning: the rule allows only edits to the agent's own output against inputs it already holds. A missing fact keeps `MISSING_INPUT`.
- The recheck is a different check: the rule says to rerun the exact failed check on the repaired artifact.
- Model re-run cost: the bound caps it, and repairs go through targeted routes rather than full re-runs.
- Gate repair lanes are already bounded by phase close: the new rule covers in-phase steps only and defers to the repair lane where a gate already emits repairs.

## Deletable

The "When in doubt, HALT" sentence, the INCOMPLETE default, the non-batch operator disposition sentence, the gate texts that print `HALT` after emitting repairs, and the local operator-routing lines in the B and C holes.
