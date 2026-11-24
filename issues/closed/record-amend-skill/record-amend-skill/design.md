# Design: record-amend-skill

## Binding decisions, verbatim

### Seed decision #833 (issues/chart/one-home-per-fact/forks/seed-833.md)


## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- On this site the operator edits the existing records by hand for now.

seed decision from Tamdoma/tamdoma-framework#833, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #819 (issues/chart/one-home-per-fact/forks/seed-819.md)


## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#819, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Record change route (issues/chart/one-home-per-fact/forks/record-route.md)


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

### Signposts (issues/chart/one-home-per-fact/forks/signposts.md)


A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

Exclusions: the H1 path (forks/h1-home.md) belongs to h1-from-seo-plan; spec fact copies (forks/spec-copies.md) to specs-hold-no-copies; the review checks (forks/review-guards.md) to review-edit-guards; binding windows to their callers to hook-guards.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the gate's decision (path listed, file exists, operation is Edit, caller is a worker) has one right answer, so a script decides it and criteria 1 to 3 are proven at the real PreToolUse entry with temp project roots, as `hooks/tests/analytics-record-update.test.ts` does; criterion 2's Write and missing-file cases are shown red before the change only where today's gate admits them. Criterion 4 is a dispatch-time refusal with one right answer, at the real handoff validation entry. Which other records and units still state an old fact, and how to word the change, are the worker's choices, recorded in its log with reasons; no count, keyword match or banned-string list stands in for them. No recording of this skill exists and no paid call is made: the worker's search and edits on a real record stay unproven by a run in this leaf, and the reviewing seat reads the instructions (criterion 5).

## Leaf architecture

Owned: new `.claude/skills/admin-amend-business-records/` (`SKILL.md` with `tools` and `allowed-tools` holding Read, Edit, Glob, Grep, Bash and no Write; any script it needs); `hooks/infrastructure/hook-state-core.ts` (`BUSINESS_RECORD_AMEND_SKILL`, `DeclaredOutputWindow.amend_business_paths`); `hooks/infrastructure/hook-state-tracking.ts` `buildDeclaredOutputAuthority` and a match function for the new list; `hooks/validation/business-write-gate.ts` `classifyDeclaredBusinessPath` and `decideBusinessWrite`; the orchestrator runbook line; `hooks/validation/validate-handoff-schema.ts` (a branch keyed on the skill, beside `validateBusinessPaths`, refusing a blank `decision.words` or `decision.date`); `hooks/tests/context-loading-coverage.md` (a row, or `scan-context-loading.ts --check` fails `coverage-drift`); `workflow/orchestrator/handoff-schema.md` business-path exception and the `business-record-lane.test.ts` assertion on that text; hook tests beside `analytics-record-update.test.ts`. The new `SKILL.md` meets the existing skill checks: ten inject page lines (`page-line-contract.test.ts`), `model: claude-opus-5-5` with `effort: medium` (`workflow/scripts/contracts-verify.ts`), a 200 to 600 character description (`schemas/skill.schema.yaml`), `output-type: log` and no `produces` (`validate-write-lane-reachability.ts`). `skill-registry.ts` scans directories, so no list is edited.

Changed state and consumers: `DeclaredOutputWindow` gains an optional list; every reader that spreads or matches windows (`matchDeclaredBusinessOutput`, `matchCreateOnlyBusinessOutput`, `claimCreateOnlyBusinessOutput`, `anyLiveDeclaredOutputWindow`) must leave amend paths out of `business_paths` and `create_only_business_paths`, so no Write path opens. The amend branch is terminal: a Write or a missing file on the amend list is denied there and never falls through to `info-gathering`. `decideBusinessWrite` checks `from-client/` before the new branch (it already does) and the new branch sits beside the create-only branch, before `info-gathering`.

Exclusions: `admin-add-business-records` (unchanged, still create-only); Buffalo's records (#833 lock: the operator edits them by hand); Bash writes, which bypass the gate for every skill (stated limit); the amend match is not caller-bound, so while an amend window is live any worker's Edit to a listed record passes, and "no other dispatch live" is a runbook line, not a hook (stated limit); a host or CLI consent record (not added; approval stays procedural).

Open for the plan: where the orchestrator runbook line goes (the client-review mini-blueprint walk and `finished-site-review.md` disposition both carry operator decisions); whether `orchestrator-catalog` or other generated indexes need a regeneration step for a new skill, found from the repo's existing skill checks.
