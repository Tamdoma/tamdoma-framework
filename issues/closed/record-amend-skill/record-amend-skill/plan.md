# Plan: record-amend-skill

Design wins over brief everywhere; no conflicts found. The plan adds a sibling skill `admin-amend-business-records` (Edit-only on existing declared business records), a new `amend_business_paths` declared-output window list, a terminal amend branch in the business write gate, a skill-keyed dispatch-time refusal for blank `decision`, one orchestrator runbook line, and docs/coverage rows.

## Decisions

- **D1** `hook-state-core.ts`: add `export const BUSINESS_RECORD_AMEND_SKILL = 'admin-amend-business-records'` beside `BUSINESS_RECORD_LANE_SKILL`; `DeclaredOutputWindow` gains optional `amend_business_paths?: string[]`.
- **D2** `hook-state.ts`: re-export `BUSINESS_RECORD_AMEND_SKILL` beside the lane export; re-export the new matcher `matchAmendBusinessOutput` where the other window matchers are re-exported.
- **D3** `hook-state-tracking.ts`: `DeclaredOutputAuthority` pick gains `'amend_business_paths'`. In `buildDeclaredOutputAuthority`, amend skill puts `business_paths` into `amend_business_paths` and leaves `business_paths` empty (create-only stays keyed on `BUSINESS_RECORD_LANE_SKILL`); add `matchAmendBusinessOutput(normalizedPath)` beside `matchCreateOnlyBusinessOutput`.
- **D4** `business-write-gate.ts`: `classifyDeclaredBusinessPath` treats `skillName === BUSINESS_RECORD_AMEND_SKILL` as `declared`, same as the lane skill. In `decideBusinessWrite`, after `inside-from-client` and beside the create-only branch (before `info-gathering`): `agentId` set and `matchAmendBusinessOutput(pr.normalized)` → allow `Edit` when the file exists (`pr.absolutePath` + `fs.existsSync`); otherwise deny there with the `[tamdoma][BLOCK][user-phase-write]` message naming the amend rule (terminal: no fall-through to `info-gathering`, no Write, no missing file).
- **D5** `validate-handoff-schema.ts`: a branch keyed on `BUSINESS_RECORD_AMEND_SKILL`, beside `validateBusinessPaths` (called from `validateHandoffOutputs`), refusing each `inputs.amends[i]` whose `decision` is not an object or whose `decision.words`/`decision.date` is a blank or missing string. Error form follows the file: `handoff-amend-decision-invalid: inputs.amends[i] <reason>` naming the item. No other amend constraint at dispatch (unlisted path, missing file → write gate, per leaf review A1).
- **D6** New skill `.claude/skills/admin-amend-business-records/SKILL.md`: frontmatter mirrors the lane (`name`, `version: "1.0.0"`, `_schema_version: "3.0.1"`, `model: claude-opus-5-5`, `effort: medium`, `output-type: log`, `workspace: admin`, `context: fork`, `argument-kind: handoff`, `argument-hint: "[handoff-json-path]"`, description 200–600 chars) with `tools`/`allowed-tools` = `Read, Edit, Glob, Grep, Bash` (no Write, no `produces`). Required input `amends` (`{path, change, decision: {words, date}}`, every path in `outputs.business_paths`); optional `business_data_path`. Body: ten strict inject page lines, then purpose, handoff load step, Edit-only procedure (each `amends[].path` must appear in `outputs.business_paths`; target must exist and sit outside `from-client/`; Edit only, never Write; Bash writes bypass the gate — stated limit), the old-fact search (business folder, unit specs, `meta-mapping.md`, writer pages) and the log contract (`skill: admin-amend-business-records`, `result: DONE`, `coverage: complete`, `amended:` list, plus the list of other records and units still stating the old fact each with its reason). No scripts: the skill needs no checker (no `facts/` rendering, `check-business-facts` is not in scope of this leaf's design).
- **D7** `.claude/hooks/tests/context-loading-coverage.md`: regenerated with `bun .claude/hooks/tests/scan-context-loading.ts` (adds the `admin-amend-business-records | no_libraries` row); `--check` stays green.
- **D8** `workflow/orchestrator/handoff-schema.md`: extend the `business_paths` table-row exception to name the amend skill (declares existing files outside `from-client/` for Edit-only amend writes); `business-record-lane.test.ts` assertion on that text updated to assert both skill names.
- **D9** Orchestrator runbook line (Open for the plan): one line added to `halt.md` after the lane's create-only paragraph: an operator decision that changes a recorded fact dispatches `admin-amend-business-records` with the decision quoted verbatim in `amends[].decision.words` and with no other dispatch live. `finished-site-review.md` is rejected: an operator decision is not a site-review finding. `orchestrator.md`'s table is rejected: it is a runbook index, not procedure; the amend is a business-record lane sibling and belongs beside the lane runbook.
- **D10** New test file `.claude/hooks/tests/admin-amend-business-records.test.ts` proves criteria 1–5 at the real PreToolUse/dispatch boundary via `runCliHook` on `index.ts` and `pretool/pretool-skill.ts` with temp project roots (analytics-record-update pattern): copy the new skill's `SKILL.md` into the temp root, seed a non-info-gathering phase.
- **D11** Criterion 3 lives entirely in the new test file (the lane's Edit-denial is already pinned at `business-record-lane.test.ts` "create-only lane"; no `Test-Change` needed — no existing test file is modified).
- **D12** Serial-solo: every wave holds one unit, so A implements the plan itself (implement-issue serial-solo rule).
- **D13** Model-choice reading: criterion 5's SKILL.md/runbook text and the amend worker's search-and-wording are the model's choices with no one-right-answer source. Plan keeps function checks only (SKILL.md exists, resolves in the registry with the pinned shape, states the named rules; runbook line states trigger and no-other-dispatch). The search quality and change wording stay unproven in this leaf; the reviewing seat reads SKILL.md and `halt.md` (record paths: `.claude/skills/admin-amend-business-records/SKILL.md`, `.claude/workflow/orchestrator/halt.md`; design standing line recorded this reading).

## Read-first list

- `docs/reference-index.md` (grounding index)
- `.claude/hooks/AREA.md`
- `.claude/skills/admin-add-business-records/SKILL.md` (sibling shape: frontmatter, inject lines, procedure/log style)
- `.claude/hooks/infrastructure/hook-state-core.ts` (BUSINESS_RECORD_LANE_SKILL ~L133; DeclaredOutputWindow ~L343)
- `.claude/hooks/infrastructure/hook-state.ts` (re-exports ~L31, ~L70)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`buildDeclaredOutputAuthority` ~L191–216; window matchers ~L2598–2639)
- `.claude/hooks/validation/business-write-gate.ts` (`classifyDeclaredBusinessPath` ~L230; `decideBusinessWrite` branch order ~L262)
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBusinessPaths` ~L1153; `validateHandoffOutputs` ~L1150)
- `.claude/hooks/validation/validate-orchestrator-work.ts` (`resolveBusinessPathAccess` ~L155 — the real write entry)
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (dispatch refusal `handoff-schema-invalid` ~L83)
- `.claude/hooks/tests/business-record-lane.test.ts`, `analytics-record-update.test.ts` (test patterns, temp root, harness)
- `.claude/hooks/tests/harness/run-hook.ts`, `temp-project-root.ts`, `state-fixtures.ts`
- `.claude/hooks/tests/context-loading-coverage.md`, `.claude/hooks/tests/scan-context-loading.ts` (coverage row)
- `.claude/workflow/orchestrator/halt.md` (lane runbook, line ~119 create-only paragraph), `handoff-schema.md` (`business_paths` row ~L228)
- `.claude/workflow/scripts/contracts-verify.ts` (oracle default: `claude-opus-5-5`/`medium`, ~L433; `model` requires `effort` on `context: fork` ~L320)
- `.claude/hooks/tests/page-line-contract.test.ts` (ten strict inject lines)
- `.claude/schemas/skill.schema.yaml` (description bound)
- `learnings/LESSONS.md` (read; relevant: 2026-09-13 bun-test `./` prefix; 2026-09-12 leaf artifacts live in the registered checkout's issues/ tree — plan.md is written there)

## Needed interfaces

- `BUSINESS_RECORD_AMEND_SKILL: string` (new export, `hook-state-core.ts` → `hook-state.ts`)
- `DeclaredOutputWindow.amend_business_paths?: string[]`
- `matchAmendBusinessOutput(normalizedPath: string, now?: number): boolean` (new, `hook-state-tracking.ts`)
- `classifyDeclaredBusinessPath(path, produces, skillName)` → `'declared'` for the amend skill
- `decideBusinessWrite(input)` → allow `{allowed: true, reason: 'declared-business-output'}` for worker Edit on an existing amend-listed file; deny `{allowed: false, type: 'user-phase-write', message}` otherwise on that list
- `validateHandoffSchema(handoff, 'admin-amend-business-records')` → `errors` carrying `handoff-amend-decision-invalid` naming the item index/path for blank `decision.words`/`decision.date`
- `getSkillByName('admin-amend-business-records')` → resolves: category `administration`, `argumentKind: 'handoff'`, `outputType: 'log'`, no `produces`, effort pin `claude-opus-5-5`/`medium`

## Wave checklist (file / criterion)

### Wave 1 — U1 (serial-solo): gate, state, validation, skill, docs

Implements D1–D9 against the landed tests of D10/D11 (tests committed first below; each shown red at planning).

- `hook-state-core.ts` — c1/c2
- `hook-state.ts` — c1/c2
- `hook-state-tracking.ts` — c1/c2
- `business-write-gate.ts` — c1, c2, c3
- `validate-handoff-schema.ts` — c4
- `.claude/skills/admin-amend-business-records/SKILL.md` (new) — c5
- `.claude/workflow/orchestrator/halt.md` — c5
- `.claude/workflow/orchestrator/handoff-schema.md` — c5
- `.claude/hooks/tests/context-loading-coverage.md` — c5/checks green

Owns every listed path; sole unit; shared test resource: none (tests use per-run temp project roots). No agents docs affected. Human/orchestrator docs affected: `halt.md` (amend dispatch line), `handoff-schema.md` (business_paths exception). No other doc.

## Done-criterion proofs

Runner: `bun:test` (`checks` toolkit `typescript: bun:test`; repo form `bun test ./<file>` per lesson 2026-09-13). Size: seconds each. Rerun trigger: any change to the owned paths.

| # | Criterion result | Test | Proof command | Before/after observation |
|---|---|---|---|---|
| 1 | amend dispatch admitted outside info-gathering; worker Edit to existing listed record allowed at real PreToolUse | `admin-amend-business-records.test.ts` "amend handoff admitted; Edit to listed existing record allowed" | `akrogon run-check --name amend-c1 -- bun test ./.claude/hooks/tests/admin-amend-business-records.test.ts` | before: dispatch exits 2 (`handoff-schema-invalid`/unknown skill gate) — the dispatch itself is the admission under test; after: dispatch exit 0, `index.ts` Edit exit 0 |
| 2 | Write to listed record; Edit to unlisted record; Edit to listed-but-missing file; Edit under `from-client/` each denied with `[tamdoma][BLOCK][user-phase-write]` | same file, four `expectDeny` cases in the c1 test + "the amend branch is terminal" (Write denied inside `info-gathering`, Edit still allowed there) | same command | before: red — dispatch exits 2 (no declared amend list; baseline denies name only the phase fallback `does not allow business writes`, recorded below); after: each exits 2 with the amend denial, Edit allowed only for a worker on an existing listed file |
| 3 | `admin-add-business-records` dispatch still denies Edit and Write to an existing record | same file, "create lane still refuses existing records" (Edit + Write); existing `business-record-lane.test.ts` create-only Edit denial stands as the regression pin | `akrogon run-check --name amend-tests -- bun test ./.claude/hooks/tests/admin-amend-business-records.test.ts` and `akrogon run-check --name lane-regression -- bun test ./.claude/hooks/tests/business-record-lane.test.ts` | before: red — lane dispatch denied (`effort-pin-missing`/`handoff-schema` on the unregistered amend import) and the file fails to load (`matchAmendBusinessOutput` not exported); the existing lane Edit pin is green at base |
| 4 | blank `decision.words`/`decision.date` refused at dispatch naming the item | same file, "dispatch refuses amend items with a blank decision" (validateHandoffSchema errors + pretool-skill exit 2, `handoff-schema-invalid`, item named) | `akrogon run-check --name amend-c4 -- bun test ./.claude/hooks/tests/admin-amend-business-records.test.ts` | before: handoff passes schema (no branch) — red; after: refusal errors name `inputs.amends[0]` |
| 5 | SKILL.md states inputs, Edit-only, search scope, log list; runbook line states trigger + no-other-dispatch | same file, "skill manifest and docs state the amend contract" (registry resolution, frontmatter shape, body statements, `halt.md` line, `handoff-schema.md` exception) | same command | before: red (no skill file); after: green |

Checked-condition cases (D-rule conditions each decision can reachably break):

- D4 amend branch (c1/c2): Write-on-amend-list, Edit-missing-file, Edit-unlisted, Edit-from-client — four red cases above. Edit while window live with no agentId: denies (worker-only) — case in the c1/c2 test ("main-session Edit to listed record denied"). Edit after window close: denies — case added ("closed-window Edit denied"). These run in-process at the same boundary as the allow.
- D3 window list (c1/c2): amend paths must land in `amend_business_paths`, never `business_paths`/`create_only_business_paths` — assertion `matchAmendBusinessOutput` true / `matchDeclaredBusinessOutput` false / `matchCreateOnlyBusinessOutput` false on the live window inside the c1 test (a fall-through to the generic `business_paths` matcher would admit a Write; the Write-denial case is the reachable break's case).
- D5 blank-decision branch (c4): `decision.words` blank, `decision.date` blank, `decision` absent — three cases naming the item; valid item passes schema (no over-refusal case).
- D6/c5 structural conditions: ten page lines (page-line-contract.test.ts, existing check covers the whole skills dir), `context: fork` + `model`+`effort` (registry assertion + contracts-verify), description bound (frontmatter length assertion 200–600), `output-type: log` + no `produces` (registry assertion). `scan-context-loading.ts --check` green = coverage row written (D7).

Red evidence at planning: new-file cases run against unmodified HEAD where possible (c2 Write/missing-file/from-client baselines recorded in the criterion table above; c1 dispatch refusal, c4 schema pass, c5 absence all red by construction). The temporary-edit red requirement is met per case by running the test file before the product changes land; the recorded red output is pasted below.

Doc checklist: agent docs — none. Human docs — `halt.md`, `handoff-schema.md`, `context-loading-coverage.md` (one line each in the table above).

## Red output recorded at planning

Run on unmodified HEAD at `AKROGON_BASE` (with a stub `SKILL.md` so the file loads; the stub is replaced by the real product commit):

`akrogon run-check --name amend-tests-red3 -- bun test ./.claude/hooks/tests/admin-amend-business-records.test.ts` → check amend-tests-red3: 1; `implementation/check-amend-tests-red3-1795356359889-4083358.log`: 3 pass, 6 fail.

- c1 red: "amend handoff declares the record and a worker Edit ... allowed" — `[tamdoma][BLOCK][handoff-schema-invalid] ... handoff-business-path-undeclared: outputs.business_paths[0] /.spec/shared/business/team/overview.md is not in admin-amend-business-records produces`, dispatch exit 2.
- c2 red: terminal-window cases fail at dispatch (exit 2) — gate keeps no amend list today. Pre-change baseline at the real PreToolUse entry (same temp-root window seeded with `amend_business_paths` opened directly): Write to listed record → exit 2 `Phase content-writing-prep does not allow business writes`; Edit to listed existing record → exit 2 same message; Edit to listed missing file → exit 2 same message. The criterion's amend-specific denial is absent today.
- c4 red: "complete amend handoff validates" fails — `handoff-business-path-undeclared` is the only error today; no `amends[0]`/decision refusal exists.
- c5 red: "SKILL.md states ..." fails on `decision`, `outputs.business_paths`, `Edit`, `meta-mapping.md`, `reason` (stub text). Registry/pin and `amends` input cases green under the stub (they hold the frontmatter contract).
- c3 green at baseline — "admin-add-business-records still denies Edit and Write" passes (the lane is unchanged; the test is its regression pin).

## Credentials

None. `akrogon status record-amend-skill` shows `env_names: []`, no `Missing:` lines; no grants on the leaf; all tests run local hook processes. No paid/live launches planned.

## Implementation notes (2026-11-22, check.fix)

- D9 corrected: B's repair `1a0b5d7c` moved the runbook line from `halt.md` to `.claude/workflow/orchestrator.md` (operator decisions arrive without a HALT, and `halt.md`'s scope skips normal work). The plan's placement resolution is superseded by review-B.md F1.
- F2 correction applied: the criterion-5 test now asserts parsed frontmatter tool lists and fixed references only; prose-token scans and the `halt.md` expectation removed (review-B.md F2, A N1).

## Notes for review

- Model-choice reading recorded at D13: the amend worker's search wording and SKILL.md prose are unproven-by-design; the reviewing seat reads `.claude/skills/admin-amend-business-records/SKILL.md` and `.claude/workflow/orchestrator/halt.md`.
- Stated limits carried from design: Bash writes bypass the gate (unchanged, as for the create skill); the amend match is not caller-bound — any worker's Edit to a listed record passes while a window is live, so "no other dispatch live" stays a runbook line, not a hook.
- Runbook placement (D9) resolves the design's open question: `halt.md`, beside the lane runbook.

## Implementation notes

- 2026-11-22, check.repair B. Put the criterion 5 operator-decision trigger in the startup-loaded orchestrator runbook so the brief's dispatch rule reaches ordinary corrections even when no worker failed (F1).
