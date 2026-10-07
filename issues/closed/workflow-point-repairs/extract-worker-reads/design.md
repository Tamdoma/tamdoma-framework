# Design: extract-worker-reads

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From workflow-point-repairs chart, Destination (split approved by operator 2026-10-06)
Seven workflow bugs are fixed at their root: state field clears keep the next line, leading-slash outputs match, indented manifest units sync, content-batch writes have lanes, new workers get declared reads, non-offer builds pass extraction prep, and a one-file composition prop edit needs only its own inputs.

### Settled plain fix (no fork), from workflow-point-repairs chart intake Agent findings
- #156: context_paths plus reads.create/review/repair; Stopsol missed reads.repair (A). L07 declared-read mechanism (B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).

### Carried lock
L07 batch read manifest (closed issue batch-dispatch-lane/batch-read-inputs brief (lines 4,10-12)): expand the existing declared-read mechanism, not discretionary unrestricted reads.

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.

### Explicit exclusions
- The content-batch Write lane (#144) belonged to point-fixes at design time. check.fix reconciliation (2026-10-07): the live proof surfaced the exclusion as a hard runtime dependency — `compute-content-batch-assignments` cannot publish `_content-batch-assignments.yaml` without it, so the lane landed here (`validate-spec-path.ts` workspace + root context patterns, `batch-assignment-staging.test.ts` coverage). #144 is delivered by this leaf; `point-fixes` should treat it as satisfied at HEAD.
- The offer route belongs to offer-prep-route.
- The offer route belongs to offer-prep-route.
- Worker identity facts and WebSearch/WebFetch declarations in batch handoffs belong to analytics-setup/lookup-tools-webfetch.
- Schema facts injection into assembly handoffs belongs to verifier-boundaries/schema-machine-plan.
- All of these share `batch-size-fit.ts` and `context-build.ts` as file overlap only.
- The extraction agent's block-filling rules belong to composition-contract/agent-content-extraction.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Cheapest sufficient test: prep, `create` and `check-batch-reads` are each tested at their CLI boundary on a real fixture site tree. The missing-read refusal and the missing-key failure are the bug's negative cases.
- Prompt change: Turn 1 of dev-extract-batch changes, so one real worker call runs through `check-batch-reads` and is recorded (done-criterion 3). No merge needs a live run.
- Writer and checker: the `reads` declaration in dev-extract-batch SKILL.md is the single list that both `check-batch-reads` and the worker's Turn 1 text use.

## Leaf architecture
- Owned surfaces:
  - `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (Step 4.5 unit shape)
  - `.claude/skills/_shared/scripts/batch-lane.ts` (`create` passthrough, only if needed)
  - `.claude/skills/dev-extract-batch/SKILL.md` (`batch.reads`, Turn 1)
  - `.claude/skills/_shared/scripts/check-batch-reads.ts` (list-valued read entries)
  - batch fixtures and their tests
- Interface: a manifest unit gains `context_paths: string[]` with repo-relative paths. A declared read may name a list field, and every element must exist.
- Not changed: other batch skills' read lists, anything in the issue tracker.
- Designed from framework HEAD 09f8b8047. Stopsol's patch is not ported.
