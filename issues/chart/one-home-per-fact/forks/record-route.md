# Record change route

## Question

Q1. Which route changes an existing business record after an operator decision (#833)?
- (a) An `amend` route on `admin-add-business-records`, with the gate admitting only an Edit to an existing declared file.
- (b) A decisions or overrides record prep applies over the records.
- (c) Re-enter info-gathering.

Q2. When a record changes, how are other records, specs and pages still stating the old fact found (#819, F4)?

### Carries

- Seed decisions #833 (forks/seed-833.md, "On this site the operator edits the existing records by hand for now") and #819 (forks/seed-819.md).
- Signposts 1a, 4a, 6a.
- Earlier taken forks: issues/chart/progression-evidence/forks/progression.md `## Taken` (rejected an overwrite mode) and issues/chart/business-write-orchestrator `## Off route` (editing an existing record outside #333). #833's lock is newer.
- wireframe-brief-control `overrides.yaml` holds four wireframe keys only.

## Findings

Merged notes slots/forks-merged.md (F2, F4); rebuttals B (M2, 2), C (2).

- `buildDeclaredOutputAuthority` (`hooks/infrastructure/hook-state-tracking.ts`) sets `createOnly` from `handoff.skill === BUSINESS_RECORD_LANE_SKILL`, so every path that skill declares is create-only; `classifyDeclaredBusinessPath` admits arbitrary record paths only for that skill (B,C, checked by A). A's "no gate change" cannot be built.
- `check-business-facts.ts` checks `facts/*.yaml` only (B M2); Buffalo's targets are `.md`.
- Charting observation 2026-11-22, A: `bun test ./.claude/hooks/tests/analytics-record-update.test.ts` on framework main 9c9a9f63d7, local shell, temp project roots, no credential: 3 pass, 0 fail. It shows a declared window admits an Edit to an existing record outside info-gathering (the #445 mechanism) and that `admin-add-business-records` still refuses an existing record. Cleanup: test-owned temp roots. Limits: proves the existing declared-window Edit path and the create-only refusal; does not prove an amend window class, which the leaf builds.
- Buffalo held the removed rating in four records (B,C).

## Taken

A's pick under autopilot, 2026-11-22, by signposts 1a and 4a. Proposed final shape, checked by B and C before it stands.

- Q1 (a). `admin-add-business-records` gains route `amend`. Its handoff items are `{path, change, decision: {words, date}}`, `words` the operator's decision quoted verbatim. `buildDeclaredOutputAuthority` puts an amend handoff's paths in a new `amend_business_paths` window list; `business-write-gate.ts` admits only an `Edit` to an existing file on that list, never a Write, never `from-client/`, with no count on edits per path (one change can touch several lines). The create route is unchanged and still halts `BUSINESS_RECORD_EXISTS`. Handoff validation: each path exists, sits outside `from-client/`, and `decision.words` and `date` are not blank. `check-business-facts.ts` runs only when a path is under `facts/`, as today. Approval is procedural: the orchestrator dispatches only with the operator's words quoted (business-write-orchestrator `lane-shape.md` precedent); an armed consent record is not added. One orchestrator runbook line: an operator decision that changes a recorded fact dispatches the amend route. Rejected: (b) a second home; (c) rewinds the phase and reopens approvals; a general Write overwrite. The earlier rejections of an overwrite mode are superseded by #833's lock, recorded here.
- Q2 the amend worker decides (model choice): it searches the business folder, unit specs, `meta-mapping.md` and writer pages for the old fact and writes in its log every other record still stating it and every unit whose page or spec states it, each with its reason. No script gate and no banned-string list (no one-right-answer source). The orchestrator uses that list for the follow-up amend or a selected-page rewrite. A path not declared in the handoff is never edited by the run.
- Pitfalls avoided: the amend route widening create-only is removed by Edit-only on existing declared paths and the separate list; a fact living in several records is removed by Q2's search in the same run.

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md D2 to D4, ../slots/final-shape-C.md 2)

A's corrections under autopilot:

- A sibling skill, not a route. Adding `routes:` to `admin-add-business-records` makes `route` required for every dispatch (`validate-handoff-schema.ts` `requiresRoute`) and its `records` input does not fit an amend (C 2). The amend is a new skill `admin-amend-business-records` with `tools` and `allowed-tools` holding `Edit` (B D2, C 2); the create skill does not change. Hooks name it as `BUSINESS_RECORD_AMEND_SKILL`: `classifyDeclaredBusinessPath` admits its record paths like the create skill's, `buildDeclaredOutputAuthority` puts them in `amend_business_paths`, and `decideBusinessWrite` admits, before the `info-gathering` branch, only an `Edit` by a worker to an existing file on that list.
- Paths named once (B D3): `outputs.business_paths` lists the paths; each `inputs.amends` item `{path, change, decision: {words, date}}` names one of them, as the create skill's `records[].path` already must. Handoff validation refuses an amend item whose path is not in `business_paths`, whose file does not exist, or whose `decision.words` or `date` is blank (Open for the plan: the existing required-input validation or a skill script, whichever already runs at dispatch).
- The amend runs with no other dispatch live (B D4): `businessReadDecision` reads every live window, so a live writer batch's read list would block the amend worker's Read. The amend handoff declares no `source_paths`. The orchestrator runbook line says so; hook-guards' caller binding may later lift it.
- Stated limit: the skill keeps Bash, and Bash writes bypass the gate, as for the create skill today.

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md A1 to A4, ../slots/leaves-review-C.md record-amend-skill)

A's corrections under autopilot:

- Dispatch-time refusal covers only what nothing else catches: a blank `decision.words` or `decision.date`. It is a branch keyed on the skill in `validate-handoff-schema.ts`, beside `validateBusinessPaths` (B A1, C). An unlisted path and a missing file are refused by the write gate.
- The amend paths are kept out of `business_paths` in `buildDeclaredOutputAuthority`. The amend branch in `decideBusinessWrite` is terminal: it denies a Write and a missing file there and never falls through to `info-gathering` (C).
- Stated limit (B A4): the new match is not bound to its caller either, so while an amend window is live, any worker's Edit to a listed record passes. "No other dispatch live" is a runbook line, not a hook.

Charting observation 2026-11-22, A: `bun test ./.claude/hooks/tests/business-record-lane.test.ts` on framework main 9c9a9f63d7, local shell, no credential: 11 pass, 0 fail, including the skill-keyed handoff refusals through `validate-handoff-schema.ts` `validateBusinessPaths`. Limits: the amend decision check is not built yet.
