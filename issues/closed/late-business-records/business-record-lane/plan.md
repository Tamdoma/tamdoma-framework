# Implementation Brief

Issue root: `issues/open/late-business-records/business-record-lane/`
Sibling boundary: `issues/open/late-business-records/ecommerce-team-intake/` owns every `ecommerce-website.md` team-intake edit.

## Inherited Intent Snapshot

- Requested change (brief.md `## What`): one collection skill, `admin-add-business-records`, dispatchable in any phase where skill dispatch is admitted (not user phases, not under a checkpoint stop; invalid extension selection still refuses first), that creates *missing* records under `/.spec/shared/business/` from operator-supplied facts. Its handoff declares exact files in `outputs.business_paths`; admission accepts any exact file inside the business root outside `from-client/` for this skill only; the business-write gate admits that skill's declared writes only while the target does not exist. `halt.md`'s `write-content` prep procedure on `MISSING_BUSINESS_DATA`/`PRODUCT_RECORD_MISSING` becomes: gather facts with sources from the operator, dispatch the lane with the exact missing paths, then rerun the halted prep. Progression tuple, `phase_entered_at`, checkpoints, and earlier approvals untouched.
- Execution outcome sought: criteria 1-4 of `brief.md` proven at the real hook boundary on a disposable fixture seeded at `ecommerce-website` `content-writing-prep`.
- Complexity posture: reuse the declared-output window and `business_paths` lane; add exactly one new window field and one new matcher. No new gate rule, no new state file, no extension or blueprint edit.
- Decision trigger: design.md is binding (lane-home round 1 "1a 2a", lane-shape round 2 "1a 2a", #109 grant rules). The plan only resolves its "Open for the plan" items.

## Scope

- `.claude/skills/admin-add-business-records/SKILL.md` — new single-file collection skill.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `DeclaredOutputWindow` gains `create_only_business_paths?`; exported `BUSINESS_RECORD_LANE_SKILL` constant.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `buildDeclaredOutputAuthority` splits lane-declared business paths into the new field; new `matchCreateOnlyBusinessOutput`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBusinessPaths` lane bypass.
- `.claude/hooks/validation/business-write-gate.ts` — `classifyDeclaredBusinessPath` lane class + `decideBusinessWrite` create-only branch.
- `.claude/workflow/orchestrator/halt.md` — first-class `MISSING_BUSINESS_DATA`/`PRODUCT_RECORD_MISSING` procedure.
- `.claude/workflow/orchestrator/handoff-schema.md` — `business_paths` row gains the lane clause.
- `.claude/hooks/tests/business-record-lane.test.ts`, `.claude/hooks/tests/business-record-lane-resume.test.ts` — authored acceptance.

## Non-Goals

- `.claude/workspaces/website/blueprints/ecommerce-website.md` (team intake: `ecommerce-team-intake`).
- Bash writes into the business root; window-to-agent binding; `PURCHASE_FACT_MISSING` edit paths; korvat patching (chart Off route / operator `/admin-factory-update`).
- `write-content` SKILL.md halt messages: `MISSING_BUSINESS_DATA` already names the missing category; the lane is an orchestrator procedure documented in `halt.md`, not a worker hint.
- `.claude/hooks/validation/validate-write-lane-reachability.ts`: the new skill declares no `produces`, so `scanLiveWriteLaneReachability` probes only its `direct-log` lane, which is registered.
- `DECLARED_OUTPUT_WINDOW_TTL_MS` (60 min): unchanged; a large record set is split across dispatches by procedure, each dispatch opening its own window (D7).

## Inputs Reviewed

`brief.md`, `design.md`, `readiness.yaml`, `state.yaml` (`debate: "no"` — direct synthesis, no positions), `issues/open/late-business-records/ecommerce-team-intake/brief.md`, `issues/chart/business-write-orchestrator/forks/{lane-home,lane-shape}.md` as quoted in design.md, and the live surfaces in `## Grounding Anchors`.

## Decisions

- **D1 — Create-only is carried as a separate window field, not derived from window→dispatch skill.** `buildDeclaredOutputAuthority` splits `outputs.business_paths` at admission: `handoff.skill === 'admin-add-business-records'` routes normalized entries into `create_only_business_paths`, everything else into `business_paths` as today. The gate reads the window alone; no dispatch-record lookup joins it to `skill_dispatches`. `DeclaredOutputWindow.create_only_business_paths` is optional; windows opened before this change behave as exact-produce windows (their entries sit in `business_paths`). `matchDeclaredBusinessOutput` is unchanged.
- **D2 — The lane is identified by `handoff.skill` (`admin-add-business-records`), exported as `BUSINESS_RECORD_LANE_SKILL` from `hook-state-core.ts`.** `validateHandoffSkillMatch` already forces `h.skill` to equal the invoked tool name at admission, so `h.skill` is the honest carrier at handoff-validate time; using it again in `buildDeclaredOutputAuthority` keeps one source of truth and no second constant.
- **D3 — The create-only branch runs inside `decideBusinessWrite` before the exact-produce match, after the photo/video intake-context branch.** Shape: `agentId !== '' && matchCreateOnlyBusinessOutput(normalized)` → allow iff `operation === 'Write'` and `!targetExists` (resolved once via `businessRepoTargetExists`/`businessRepoRealpath`, same resolution the project-init branch uses); deny otherwise with the `user-phase-write` block naming create-only. An `Edit` on a lane path is denied regardless of existence — create-only admits creation, never mutation. A path that is both create-only and produce-matched cannot exist (D1 splits them), so branch order is safe.
- **D4 — `admin-add-business-records` is a single-file skill: no `routes:`, no `produces:` — so no partitioned-skill requirements, and `resolveReceivingManifest` falls back to SKILL.md's own `inputs:` manifest.** Frontmatter: `context: fork`, `argument-kind: handoff`, `output-type: log`, `workspace: admin`, `model: claude-opus-5-5`, `effort: medium` (the fork-effort pool pair — `claude-sonnet-5-5/high` also legal; opus/medium matches `write-research-voc`), `allowed-tools: [Read, Write, Glob, Grep]` (no Bash — criterion 4's "Write only (never Bash)" becomes enforceable). `inputs.required: [records]` (`type: array`), `inputs.optional: [business_data_path]` for consistency; the `admin-` prefix already exempts it from the `business_data_path` warning. Record item contract (SKILL.md body, hook-unenforced): `{ path, facts: [{ fact, source }], content? }`; `path` must equal an `outputs.business_paths` entry; when `content` is absent the worker renders the standard record section. Every fact string carries a source ("operator", URL, prior deliverable).
- **D5 — The lane handoff is `mode: direct`, naming no `phase`, `scope`, `route`, or `blueprint`, and no `work.items`.** `phaseRequest` returns null in direct mode so `phase-sequence` admits it as `outside-blueprint` (the binding fork finding). `checkpoint-gate`/`user-phase-gate`/`phase-actor` don't bind direct dispatches; `resolveExplicitPhaseIdentity` is never thrown into; `resolveReceivingManifest` uses the skill manifest at `route === null`. `outputs.business_paths` must equal the `records[].path` set; `outputs.log_path` uses the canonical `/.spec/admin/logs/admin-add-business-records/[date]-[slug].md` shape (category `admin`, registered by the skill's `workspace: admin`). `user_confirmation: {proceed: true}` and `objective` present per the existing direct-dispatch convention.
- **D6 — Completion asserts `completion_outcome`, not HALT-vs-failure cosmetics.** The seeded `write-content` prep is completed blocked (`haltOrFailedMatch` → `blockedResult` outcome 'blocked'), its window closed. The lane's own completion is direct-mode `processDirectSkillCompletion`: no blueprint position, no phase record, no tuple writes — `state.md` byte-identical, prior `skill_dispatches` records byte-identical, `checkpoint_outcomes` unchanged, no live windows. The lane's log must carry `skill`, `result: DONE`, `coverage: complete`, and `inventory` listing every created record path — the `inventory` list feeds `collectLogFactsObligations`, so deliverable verification proves each record file exists on disk.
- **D7 — The orchestrator splits record sets, not the window TTL.** `halt.md` instructs: one `admin-add-business-records` dispatch per halt batch; when the record count exceeds what one subagent can write inside the window (guideline ~60 records / one product batch), dispatch again with the remainder — a second window, no mutation of earlier files.
- **D8 — `businessReadDecision` is unchanged.** The lane handoff declares no `work.items[].source_paths`, so its window sets no `read_business_paths` and does not activate the read guard for other agents' windows.
- **D9 — `validateBusinessPaths` lane bypass takes `h.skill` after all invalid-shape refusals.** `classifyDeclaredBusinessPath(entry, produces)` gains a third parameter `skillName?: string`; inside the `isDeclaredBusinessFile` gate (file-under-root, non-root, non-`from-client`), `skillName === BUSINESS_RECORD_LANE_SKILL` returns `'declared'` even with no `produces` match. Root, directory, `from-client`, lookalike (`businesses/`), and `business/`-lookalike top-segment refusals run before and are untouched. `validateBusinessPaths` passes `h.skill`; `evaluateLiveWriteLaneProbe` needs no change (the skill declares no `produces`, and its probes are `direct-log`).
- **D10 — No test hand-copies a skill list.** The skill is resolved through the real registry copied into the temp root; refusal and gate proofs use the real `admin-add-business-records` SKILL.md file and the real `write-research-voc` entry (`voc/research.md` `produces` match). A fixture skill (`test-business-research`, established pattern from `business-write-process.test.ts`) stands in only for the "other skill, undeclared path" schema refusal.

## Ground First

- [ ] `.claude/hooks/validation/business-write-gate.ts` — `classifyDeclaredBusinessPath`, `isDeclaredBusinessFile`, `decideBusinessWrite`, `BusinessWriteContext` (already carries `targetExists`), the project-init `targetExists` resolution to mirror.
- [ ] `.claude/hooks/infrastructure/hook-state-tracking.ts` — `buildDeclaredOutputAuthority` (L162 area), `matchDeclaredBusinessOutput` (L1695), `DeclaredOutputAuthority` Pick type.
- [ ] `.claude/hooks/infrastructure/hook-state-core.ts` — `DeclaredOutputWindow` interface, export surface for the new constant.
- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBusinessPaths` (L1173), `validateHandoffSchema` signature and `createHandoffValidationContext`.
- [ ] `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` order: effort pin guard → engine rules (handoff-schema 20, phase-sequence 21) → `openDeclaredOutputAuthority` → `claimDispatch` + `storeExpectedPin`.
- [ ] `.claude/hooks/pretool/declared-output-window.ts` — `workIdentityFor` (direct mode leaves blueprint fields null), `openDeclaredOutputAuthority`.
- [ ] `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` outcome ladder L340-400 (`logFailure` precedes HALT; a `DONE`+`complete` log with `HALT:` evidence gives outcome 'blocked'), `recordEffortEvidence`, `finalizeDispatchRecord`.
- [ ] `.claude/hooks/posttool/subagentstop-skill.ts` — `handleSubagentStop` terminal path: `resolveDispatchByAgent` needs a bound `agent_id` (bound by the `status: 'forked'` `tool_response` receipt in `posttool-skill.ts`), `drainPendingStop`, `buildForkEvidence`.
- [ ] `.claude/hooks/tests/business-write-process.test.ts` — the temp-root copy list, `hookEnv`, `runWrite`/`runEdit` stdin shapes, `expectBusinessDeny`, the `test-business-research` fixture skill.
- [ ] `.claude/hooks/tests/harness/{temp-project-root,run-hook,state-fixtures}.ts` — `createTempProjectRoot` env rebind, `runCliHook`, `seedWorkspaceState`, `blueprintPhaseIndex`.
- [ ] `.claude/skills/admin-create-resume-state/SKILL.md` — the `argument-kind: handoff` + `context: fork` + `output-type: log` + `workspace: admin` precedent.
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md` — `content-writing-prep` phase entry (`skill: write-content`, `scope: prep`, `route: prep`, `checkpoint: false`); `info-gathering` is `manual` + `checkpoint: true`.
- [ ] `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — prep route's `inputs.required` (ia_path, spec_output_path, output_path, meta_mapping_path, wireframes_path) for the fixture handoff.
- [ ] `.claude/workflow/orchestrator/halt.md` — first-class code list (L12-14) and the Step 2-6 re-dispatch procedure this leaf extends.
- [ ] `.claude/workflow/orchestrator/handoff-schema.md` — the `business_paths` row (L228) and the paragraph after the table (L234).
- [ ] `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName`, `getSkillEffortPin`, `invalidateCache`, scanned frontmatter fields.
- [ ] `.claude/skills/_shared/log-facts-contract.md` — `skill`/`result`/`coverage`/`inventory` frontmatter the lane log must carry.

## Execution Packets

### Packet P1 — The collection skill

wave: 1
unit: skill+lane-test
owns: `.claude/skills/admin-add-business-records/`, `.claude/hooks/tests/business-record-lane.test.ts`
shared-test-resource: none (fresh temp root per file)
needs: none — runs parallel with P3
grade: contract
Basis: D4, D5, D6 (log contract)

#### Context

`admin-create-resume-state` is the working precedent for `argument-kind: handoff` + `context: fork` + `output-type: log` + `workspace: admin`. The new skill registers the `admin` category and the `admin-add-business-records` name that D2 keys on. Declaring no `routes:` keeps it single-file (the `scan-skill-shape` partitioned rules don't fire); declaring no `produces:` is deliberate — the lane bypass in P2 admits its business paths without a `produces` match, and the skill's `allowed-tools` lacks Bash so "Write only" is mechanical, not just instructive.

#### Ground first

- [ ] `.claude/skills/admin-create-resume-state/SKILL.md` — frontmatter shape to mirror.
- [ ] `.claude/skills/write-research-voc/SKILL.md` — `model`/`effort` pin pair and `workspace: writing`-style `workspace:` value semantics.
- [ ] `.claude/hooks/infrastructure/skill-registry.ts` — which frontmatter keys are parsed (`name`, `output-type`, `argument-kind`, `inputs`, `produces`, `routes`, `workspace`, `context`, `model`, `effort`).
- [ ] `.claude/skills/_shared/log-facts-contract.md` — required frontmatter keys.

#### Checklist

- [ ] Create `.claude/skills/admin-add-business-records/SKILL.md`, one file, under 200 lines. Frontmatter keys: `name: admin-add-business-records`; `description` stating it creates missing business records from operator-supplied facts in the phases where skill dispatch is admitted; `version: "1.0.0"`; `model: claude-opus-5-5`; `effort: medium`; `output-type: log`; `context: fork`; `allowed-tools: [Read, Write, Glob, Grep]`; `argument-hint: "[handoff-json-path]"`; `argument-kind: handoff`; `workspace: admin`; `inputs.required` one entry `records` (`type: array`, description naming the `{ path, facts, content? }` item contract and that every `path` must appear in `outputs.business_paths`); `inputs.optional` one entry `business_data_path` (`type: path`). No `routes`, no `produces`, no `kit`, no `libraries`.
- [ ] Body, in the style of `admin-create-resume-state`: (a) read the handoff at `args`; (b) for each `records[]` item, refuse to proceed when the target already exists or sits under `from-client/` — emit `HALT: BUSINESS_RECORD_EXISTS: <path>` and stop, since create-only (P2) would deny the write anyway; (c) create each missing file with `Write` only, from the supplied `content` or a standard record layout (`# <title>` plus a `## Facts` section listing each `fact (source: <source>)`); never invent facts beyond the supplied set; (d) write the execution log at `outputs.log_path` with frontmatter `skill: admin-add-business-records`, `result: DONE`, `coverage: complete`, `inventory:` listing every record path created.
- [ ] `.claude/hooks/tests/business-record-lane.test.ts` is already committed on this branch from the planning pass (source at `#### Acceptance`); it also carries P2's schema/gate assertions — its P1-relevant tests pass only after this packet lands.

#### Constraints

- `context: fork` requires the `model`/`effort` pin; the pool accepts `claude-opus-5-5/medium` and `claude-sonnet-5-5/high` — do not emit a third pair.
- Do not add `produces`: a `produces` entry would make its `output_path_pattern` a probe in `evaluateLiveWriteLaneProbe` and would misdescribe the lane (the skill declares runtime files, not patterns).
- Do not add `Bash` to `allowed-tools` and do not write instructions that shell out (`mkdir -p` is unnecessary: `Write` creates parents).
- Do not declare `team/` or any specific business subtree in frontmatter; the lane is category-agnostic by design (lane-shape rejected the allow-list).
- Agent Markdown band: one H1, no skipped heading levels, frontmatter keys byte-stable.

#### Acceptance

Authored test path: `.claude/hooks/tests/business-record-lane.test.ts`

Synthesis probe: `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts`
Gate: `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts`

Reader-judged clause (why this packet is `llm-reviewed`): whether the SKILL.md procedure reads as a worker-executable contract (create-only, Write only, facts carry sources, log inventory) rather than a design restatement is judged; the tests assert the registry fields, the admitted handoff shape, and the gate decisions.

Verbatim source: `.claude/hooks/tests/business-record-lane.test.ts` (authored this pass, committed on the leaf branch ahead of product code).

#### Done

All assertions in the authored file pass (its gate assertions stay red until P2 lands); `bun run hooks:typecheck` clean.

### Packet P2 — Lane admission and the create-only write gate

wave: 2
unit: gate
owns: `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/validation/business-write-gate.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, re-export line in `.claude/hooks/infrastructure/hook-state.ts`
shared-test-resource: `.claude/hooks/tests/business-record-lane.test.ts` (read-only, committed)
needs: P1 (the test copies the real skill and needs the registry to resolve it)
grade: contract
Basis: D1, D2, D3, D9
after: P1

#### Context

Two coordinated changes. Admission: `validateBusinessPaths` calls `classifyDeclaredBusinessPath(entry, produces)` per `outputs.business_paths` entry; giving the classifier the declaring skill lets the lane classify any valid business file `'declared'` without loosening produces matching for anyone else. Gate: `decideBusinessWrite` currently admits declared business outputs whenever `agentId` is set; a second matcher on the new window field splits the lane's writes off into create-only. `buildDeclaredOutputAuthority` is where the split happens because it already normalizes and the window is the only structure the gate consults at write time.

#### Ground first

- [ ] `.claude/hooks/validation/business-write-gate.ts` — `classifyDeclaredBusinessPath` signature and all `invalid` branches; `decideBusinessWrite` branch order (project-init → intake contexts → declared match → deny).
- [ ] `.claude/hooks/infrastructure/hook-state-tracking.ts` — `buildDeclaredOutputAuthority`, `matchDeclaredBusinessOutput`, `DeclaredOutputAuthority` Pick.
- [ ] `.claude/hooks/infrastructure/hook-state-core.ts` — `DeclaredOutputWindow`.
- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBusinessPaths` call site (~L1173).

#### Checklist

- [ ] In `.claude/hooks/infrastructure/hook-state-core.ts`, add `create_only_business_paths?: string[]` to `DeclaredOutputWindow` (optional, documented as files the lane may only create, never overwrite) and export `const BUSINESS_RECORD_LANE_SKILL = 'admin-add-business-records'`.
- [ ] In `.claude/hooks/infrastructure/hook-state-tracking.ts`, extend `DeclaredOutputAuthority` to pick `create_only_business_paths`, and in `buildDeclaredOutputAuthority` set `business_paths: handoff.skill === BUSINESS_RECORD_LANE_SKILL ? [] : declared` / `create_only_business_paths: handoff.skill === BUSINESS_RECORD_LANE_SKILL ? declared : undefined` where `declared` is the normalized `outputs.business_paths` list. Add `matchCreateOnlyBusinessOutput(path: string): boolean` beside `matchDeclaredBusinessOutput` using the same `anyLiveDeclaredOutputWindow` helper.
- [ ] In `.claude/hooks/validation/business-write-gate.ts`, add optional `skillName?: string` to `classifyDeclaredBusinessPath`; inside the `isDeclaredBusinessFile` gate, return `'declared'` when `skillName === BUSINESS_RECORD_LANE_SKILL` before consulting `produces`. In `decideBusinessWrite`, after the intake-context branches and before the `matchDeclaredBusinessOutput` allow, add the lane branch from D3: `agentId !== '' && matchCreateOnlyBusinessOutput(normalized)` → `operation === 'Write' && !targetExists` allows, else `denyBusinessWrite` with a `user-phase-write` message that names create-only (e.g. "create-only business record lane: <path> already exists" / "…admits Write creation only").
- [ ] In `.claude/hooks/validation/validate-handoff-schema.ts`, pass `h.skill` as the third argument of `classifyDeclaredBusinessPath` inside `validateBusinessPaths`.
- [ ] Re-export `matchCreateOnlyBusinessOutput` wherever `matchDeclaredBusinessOutput` is re-exported (`hook-state.ts` index) so `business-write-gate.ts` imports it from the same surface.
- [ ] Confirm `hooks:typecheck` passes and the authored tests flip green without editing them.

#### Constraints

- Do not touch `matchDeclaredBusinessOutput`, the photo/video intake branches, the project-init branch, `from-client`/symlink/lookalike checks, or the `read_business_paths` path (D8).
- Do not join `skill_dispatches` in the gate; attribution is the window field (D1).
- Do not create an `Edit` carve-out; the lane admits `Write` on absent targets only (D3).
- Keep `classifyDeclaredBusinessPath`'s third parameter optional and default the lane check to off; existing two-arg callers keep their result.
- The window field is additive; do not rename or remove `business_paths` — `business-read-guard.test.ts`, `declared-output-window.test.ts` and the photo/video tests must stay green.

#### Acceptance

Authored test path: `.claude/hooks/tests/business-record-lane.test.ts` (same file as P1; shared)

Synthesis probe: `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts`
Gate: `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts && bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/business-read-guard.test.ts ./.claude/hooks/tests/declared-output-window.test.ts`

Reader-judged clause: whether the denial text reads as an operator-actionable reason ("create-only", the path, and that the lane may only create missing files) rather than a generic block is judged; the tests assert code, exit, and key phrase.

Deliberate-break step (standing design): temporarily make the create-only branch return allow for existing files (or remove `!targetExists`), re-run `business-record-lane.test.ts`, and confirm "lane overwrite denied" turns red; restore before continuing.

#### Done

Every assertion in `business-record-lane.test.ts` passes, the named pre-existing suites pass unchanged, and the deliberate-break observation is recorded in the run log.

### Packet P3 — Orchestrator procedure and handoff-contract docs

wave: 1
unit: docs
owns: `.claude/workflow/orchestrator/halt.md`, `.claude/workflow/orchestrator/handoff-schema.md`
shared-test-resource: `.claude/hooks/tests/business-record-lane.test.ts` (read-only, committed)
needs: none — runs parallel with P1
grade: contract
Basis: D5, D7
after: P1

#### Context

`halt.md` lists `MISSING_INPUT` as its only first-class code and its Step 4 "gather inputs" lands facts straight into a re-dispatch — the lane inserts a collection dispatch between gathering and rerun. `handoff-schema.md`'s `business_paths` row documents exact-produces as the only admission; it must name the one exception so the contract text and the classifier agree.

#### Ground first

- [ ] `.claude/workflow/orchestrator/halt.md` — the code list (L12-14), Step 4/5 gather block, and the re-dispatch Step 6.
- [ ] `.claude/workflow/orchestrator/handoff-schema.md` — `business_paths` row (L228) and the paragraph at L234.

#### Checklist

- [ ] Add `MISSING_BUSINESS_DATA` and `PRODUCT_RECORD_MISSING` to `halt.md`'s first-class code list with one line each: the skill cannot proceed because business records are missing.
- [ ] Add a `### Missing Business Records` subsection to `halt.md` stating the procedure in this order: (1) Steps 1-3 unchanged (check the business folder, present missing inputs to the operator); (2) gather each fact and its source from the operator — record the source per fact; (3) write a direct-mode `admin-add-business-records` handoff whose `outputs.business_paths` lists the exact missing record files and whose `inputs.records` carries `{path, facts: [{fact, source}], content?}` per file, with `outputs.log_path` under `/.spec/admin/logs/admin-add-business-records/`; (4) dispatch it through the Skill lane; (5) rerun the halted prep with a fresh handoff/log path; (6) for a batch larger than one dispatch writes inside the window (guideline ~60 records), dispatch again with the remainder rather than re-dispatching to overwrite — the lane refuses existing files.
- [ ] Amend `handoff-schema.md`'s `business_paths` row to read that entries are exact files under `/.spec/shared/business/` listed in the skill's `produces`, *except* `admin-add-business-records`, which may declare any exact file under the business root outside `from-client/` for create-only writes; other skills' invalid/undeclared refusals unchanged.

#### Constraints

- Do not edit `write-content` SKILL.md or its subroutine halt strings (the lane is an orchestrator procedure, not a worker hint).
- Do not document the lane as available during user phases or under a checkpoint stop; the procedure begins from an already-returned HALT.
- Do not restate the ecommerce team intake (sibling leaf); `halt.md` covers `MISSING_BUSINESS_DATA` generically for any category.
- Keep the added procedure inside the existing runbook structure (one code-list addition + one subsection); no new orchestrator file.

#### Acceptance

Authored test path: `.claude/hooks/tests/business-record-lane.test.ts` (shared, "halt.md and the handoff contract document the lane")

Synthesis probe: `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts`
Gate: `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts`

Reader-judged clause: whether the subsection's steps are in the enforced order (facts-with-source → lane dispatch → rerun) and whether the batch-split guidance matches the window semantics is judged; the test asserts the named anchors exist.

#### Done

The doc assertions pass and the procedure text names the skill, `outputs.business_paths`, `inputs.records` with per-fact sources, create-only semantics, and the rerun step.

### Packet P4 — Resume acceptance (criterion 1)

wave: 3
unit: resume-verification
owns: `.claude/hooks/tests/business-record-lane-resume.test.ts` assertions only (test-only fixes to fixture shape allowed; no product edits)
shared-test-resource: `.claude/hooks/tests/business-record-lane-resume.test.ts` (committed this pass)
needs: P1 + P2 (lane exists and gates) — P3 is independent but lands earlier in wave 1
grade: contract
Basis: D5, D6, D7
after: P1, P2, P3

#### Context

Criterion 1 demands the whole lane at the real boundary on a disposable fixture: a `write-content` prep dispatch at `ecommerce-website` `content-writing-prep` completed blocked on a HALT; the lane dispatch admitted through real Skill admission; its subagent Writes through the real PreToolUse hook; state unchanged beyond the lane's own additions; a fresh prep handoff admitted afterwards. The fork-completion shape is the established one: pretool (dispatch + window + pin) → `status: 'forked'` `tool_response` (binds `agent_id`) → `subagentstop-skill.ts` `handleSubagentStop` with a synthetic terminal transcript (completes with fork effort evidence).

#### Ground first

- [ ] `.claude/hooks/tests/fork-terminal-stop.test.ts` — the `recordAgentStart`/`holdPendingStop` in-process lifecycle calls, the synthetic agent transcript shape (`forkPromptEntry` from `harness/paged-prompt`, assistant entries with `agentId`/`sessionId` and the recorded ending shape).
- [ ] `.claude/hooks/tests/posttool-skill.test.ts` — `runPretoolHook` stdin (session_id + tool_use_id + transcript_path), `openPinnedWindow`, `dispatchRecord`.
- [ ] `.claude/hooks/posttool/subagentstop-skill.ts` — `handleSubagentStop` raw-event keys (`session_id`, `agent_id`, `last_assistant_message`, `agent_transcript_path`, `permission_mode`, `background_tasks`).
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md` — the `content-writing-prep` phase entry and its `route: prep`.
- [ ] `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — `inputs.required` keys the fixture handoff must carry.

#### Checklist

- [ ] `.claude/hooks/tests/business-record-lane-resume.test.ts` is already committed on this branch from the planning pass (source at `#### Acceptance`). Fixture: `createTempProjectRoot` + the business-write-process copy list + `.claude/skills/{admin-add-business-records,write-content}` directories copied whole (write-content needs its subroutines for the receiving manifest); `seedWorkspaceState` at `ecommerce-website`, phase `content-writing-prep`, `current_phase_index` from `blueprintPhaseIndex`.
- [ ] Seed the prep dispatch: write the prep handoff (blueprint mode, phase `content-writing-prep`, `route: prep`, the prep subroutine's required inputs, `business_data_path: '/.spec/shared/business/'`, `outputs.log_path` under `/.spec/testing/logs/write-content/`), run `pretool-skill.ts`, assert exit 0; write the prep log (`result: DONE`, `coverage: complete`), run `posttool-skill.ts` with `tool_output` containing `HALT: MISSING_BUSINESS_DATA: team` and matching `session_id`/`tool_use_id`, assert the dispatch record's `completion_outcome` is `'blocked'`.
- [ ] Snapshot `.spec/orchestrator/state.md`, the workspace `state.md`, and `skill_dispatches`.
- [ ] Run the lane: handoff per D5 (`records` input with `team/overview.md` and two product records, each `{path, facts:[{fact,source}]}`); `pretool-skill.ts` exit 0; the two `Write` calls through `index.ts` with `agent_id: 'lane-worker'` exit 0 and land only at the declared paths; the lane log written at `outputs.log_path` with `inventory` listing all three records; `posttool-skill.ts` with a `status:'forked'` receipt (binds agent) then `handleSubagentStop` (synthetic transcript, `permission_mode: 'default'`, `background_tasks: []`) → assert `completion_outcome` `'passed'`.
- [ ] Assert unchanged state: root and workspace `state.md` byte-identical; `skill_dispatches` holds only the two expected records, prep record byte-identical; `checkpoint_outcomes` absent or unchanged; `active_declared_output_windows` empty.
- [ ] Rerun prep: a fresh prep handoff path + fresh `log_path`; `pretool-skill.ts` exit 0.

#### Constraints

- The test must go through `index.ts` (real PreToolUse) for writes and `pretool-skill.ts`/`posttool-skill.ts` (real Skill admission/completion) — no `openDeclaredOutputWindow` shortcut for the lane.
- The lane Writes must not target `log_path`, `deliverable_dir`, or each other — the criterion's "no write landing on another declared path" means each Write hits only its own `business_paths` entry.
- Do not simulate `openPendingInlineCompletion`; the forked receipt + `handleSubagentStop` is the real completion path for `context: fork`.
- If the bound-agent drain path proves to differ at implement time (e.g. the receipt binds but the stop lands `held`), the fix is the transcript/stop event shape, never a direct `completeDispatch` call — record the deviation in the run log.

#### Acceptance

Authored test path: `.claude/hooks/tests/business-record-lane-resume.test.ts`

Synthesis probe: `bun test --isolate ./.claude/hooks/tests/business-record-lane-resume.test.ts`
Gate: `bun test --isolate ./.claude/hooks/tests/business-record-lane-resume.test.ts`

Verbatim source: `.claude/hooks/tests/business-record-lane-resume.test.ts` (authored this pass, committed on the leaf branch ahead of product code).

#### Done

The resume test passes end-to-end and `bun run hooks:selftest` reports no regression in `business-write-process`, `user-phase-gate`, `posttool-skill`, or `fork-terminal-stop`.

## Criterion Proofs

Each done-criterion maps to the observation that proves it. Authored test files are committed on this branch before product code; the red runs below were recorded through `akrogon run-check` during synthesis.

| Criterion | Real boundary | Before → after | Product failure it catches | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 (halted prep → lane → unchanged state → rerun) | `pretool-skill.ts` admission + `index.ts` Write + `posttool-skill.ts`/`subagentstop-skill.ts` completion on a temp project root seeded at `ecommerce-website` `content-writing-prep` | blocked `write-content` dispatch → records created, lane `completion_outcome: passed`, `state.md` files and prior `skill_dispatches` byte-identical, no live windows, fresh rerun admitted | create-only window leaks state mutation, admission refuses a mid-walk direct dispatch, or the rerun is refused | `akrogon run-check --name business-record-lane-resume -- bun test --isolate ./.claude/hooks/tests/business-record-lane-resume.test.ts` | seconds | any change to admission, the write gate, windows, or completion |
| 2 (six refusal shapes) | `index.ts` PreToolUse Write/Edit under a live lane window | open lane window → missing-file Writes exit 0; existing-file Write, Edit, undeclared sibling, from-client, main-session, closed-window each exit 2 with `user-phase-write` | create-only check missing or wrong order, Edit carve-out, window not binding paths | `akrogon run-check --name business-record-lane -- bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` (the "create-only lane", "window closes" tests) | seconds | any change to `decideBusinessWrite` or window fields |
| 3 (other skills unchanged) | `classifyDeclaredBusinessPath` + `validateHandoffSchema` + real `index.ts` Write under a `test-business-research` window | fixture producer window open → other-skill undeclared path refused `handoff-business-path-undeclared`; exact producer overwrites its own file twice | lane bypass widened beyond the named skill | same file, "other skills keep exact-produces", "another skill … refuses", "exact producer … overwrites" | seconds | any change to `classifyDeclaredBusinessPath` or `validateBusinessPaths` |
| 4 (registry + instructions + procedure) | `getSkillByName`/`getSkillEffortPin`/`isInlineSkill` on the copied real SKILL.md; file text of `halt.md`/`handoff-schema.md` | skill file on disk → registry resolves fork+pin+log+admin+no-produces; docs name the skill and both halt codes | wrong frontmatter shape (pin missing → effort-guard refusal), docs drift | same file, "resolves through the registry", "manifest requires records", "halt.md and the handoff contract" | seconds | SKILL.md or the two docs change |

Red evidence recorded at synthesis:
- `check business-record-lane-red: 1` — `.claude/hooks/tests/business-record-lane.test.ts` fails at setup with `ENOENT …/skills/admin-add-business-records/SKILL.md` (skill absent).
- `check business-record-lane-resume-red: 1` — `.claude/hooks/tests/business-record-lane-resume.test.ts` fails at setup with `ENOENT …/skills/admin-add-business-records` (skill absent).
- Logs: `implementation/check-business-record-lane-red-*.log`, `implementation/check-business-record-lane-resume-red-*.log`.
- Deliberate-break check (implementation, P2): removing `!targetExists` from the create-only branch must turn "lane overwrite denied" red.

Affected agent and human docs, one line each:
- `.claude/workflow/orchestrator/halt.md` — gains the `MISSING_BUSINESS_DATA`/`PRODUCT_RECORD_MISSING` first-class codes and the lane procedure (P3).
- `.claude/workflow/orchestrator/handoff-schema.md` — `business_paths` row gains the lane clause (P3).
- `.claude/skills/admin-add-business-records/SKILL.md` — new agent-facing contract (P1).
- No other agent or human doc is affected.

## Constraints

- Create-only and lane scope are exactly design.md's lane-shape pick: one named skill, any exact file inside the business root outside `from-client/`, create-only on its declared paths; every other refusal and every other producer's behavior preserved byte-for-byte.
- No grant record, no approval field, no arming record (binding #109 and lane-shape Q2 2a): the hook verifies paths and create-only, never truth or consent. Facts-with-source are a handoff `inputs.records` contract, not a verified attestation.
- `user phases` and `checkpoint stop` exclusions are procedural (halt.md says where the procedure runs); the hook surfaces changed here bind only `business_paths` admission and business writes — do not add a new lane gate.
- Agent Markdown band on SKILL.md and the two orchestrator docs; machine-parsed keys preserved byte-for-byte outside the edits.
- Tier 1: each new/changed function under cyclomatic complexity 10 and 50 physical lines; the lane branch in `decideBusinessWrite` is one branch, not a parallel decision tree.

## Verification

- `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts`
- `bun test --isolate ./.claude/hooks/tests/business-record-lane-resume.test.ts`
- `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/business-read-guard.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/user-phase-gate.test.ts` — exact-produce, intake, read-guard, and user-phase lanes unregressed.
- `bun run hooks:typecheck`
- `bun run hooks:selftest` before merge.
- Deliberate break (P2 acceptance): removing `!targetExists` flips the overwrite test red; restore after.
- Walk-through on the fixture: the resume test *is* the walk-through — it replays the criterion-1 scenario with real hook entry points.

## Acceptance Criteria

Per `brief.md` `## Done-criteria`: (1) the lane dispatch is admitted on the seeded `content-writing-prep` fixture, its subagent's Writes create each missing file through the real hook with no write on another declared path, progression state and earlier records are unchanged, and a fresh prep rerun is admitted; (2) existing-file Write, Edit, undeclared sibling, `from-client/`, main-session, and closed-window writes all refuse; (3) other skills keep `handoff-business-path-undeclared` and the exact producer still overwrites its own file; (4) the skill resolves through the registry and both its instructions and `halt.md` state the lane: operator-supplied facts with sources, Write only, missing files only, prep rerun afterwards.

## Done Means

P1-P4 complete with every authored test passing, the named regression suites green, `hooks:typecheck` and `hooks:selftest` clean, and the deliberate-break observation recorded.

## Risks And Open Questions

- R1 (residual, chart Off route): the create-only check keys on `handoff.skill`, which admission already binds to the invoked tool name; a handoff can still be crafted to name the lane skill while dispatched for it — that is the lane working as designed, not a bypass. The window is not bound to the dispatching agent (recorded pre-existing risk).
- R2: `buildForkEvidence` needs a terminal transcript whose assistant entries carry `agentId`/`sessionId` matching the bound worker; if the synthetic transcript falls to `unverified`, the lane completion stays `blocked` (EFFORT_UNVERIFIED) — adjust the transcript fixture (mirroring `fork-terminal-stop.test.ts`'s labelled synthetic transcript), never the product.
- R3: `waitForForkComplete` may poll the transcript; pass `forkWaitMs` implicitly via defaults — if the test is slow, drop to the documented default rather than adding sleeps.
- R4: if `validateHandoffSchema` objects to fixture-only inputs the plan didn't enumerate (e.g. a required variant), iterate on the handoff fields only — the lane contract (D5) must not bend to fixture gaps.

## Grounding Anchors

- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBusinessPaths` (~L1173), `classifyDeclaredBusinessPath` call, `validateHandoffSkillMatch`, `resolveReceivingManifest`, `BUSINESS_DATA_EXEMPT_PREFIXES` (admin- exempt).
- `.claude/hooks/validation/business-write-gate.ts` — `classifyDeclaredBusinessPath`, `isDeclaredBusinessFile`, `decideBusinessWrite` (~L320), `DecideBusinessWriteInput.targetExists`, the `user-phase-write` denial shape.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `buildDeclaredOutputAuthority` (L162), `matchDeclaredBusinessOutput` (L1695), `DeclaredOutputAuthority`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `DeclaredOutputWindow` (~L295), `readHookState`/`mutateHookStateStrict`.
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName`, `getSkillEffortPin` (fork pool: `claude-opus-5-5/medium`, `claude-sonnet-5-5/high`).
- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission`, engine-rule order, `claimDispatch`, `storeExpectedPin`, done-log collision.
- `.claude/hooks/pretool/declared-output-window.ts` — `openDeclaredOutputAuthority`, `workIdentityFor`.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` outcome ladder, `recordEffortEvidence`, `processDirectSkillCompletion`.
- `.claude/hooks/posttool/posttool-skill.ts` — `status: 'forked'` receipt binding and `drainPendingStop`.
- `.claude/hooks/posttool/subagentstop-skill.ts` — `handleSubagentStop` terminal completion with fork evidence.
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — `phaseRequest` returns null in direct mode → `outside-blueprint` admission.
- `.claude/hooks/tests/business-write-process.test.ts` — the temp-root, fixture-skill, window, and runWrite/runEdit conventions this leaf reuses.
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — the real fork lifecycle proof convention.
- `.claude/hooks/tests/harness/{temp-project-root,run-hook,state-fixtures}.ts` — fixture machinery (not new machinery).
- `.claude/skills/admin-create-resume-state/SKILL.md` — single-file `context: fork`/`argument-kind: handoff`/`output-type: log`/`workspace: admin` precedent.
- `.claude/skills/write-content/SKILL.md` + `subroutines/prep/extract-unit-specs.md` — `MISSING_BUSINESS_DATA` halt and prep `inputs.required`.
- `.claude/skills/write-research-voc/SKILL.md` — the exact-produce business writer that must keep overwriting `voc/research.md`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — `content-writing-prep` (`route: prep`, `checkpoint: false`), `info-gathering` (`manual`, `checkpoint: true`), Phase 0 business tree (no `team/` — sibling leaf).
- `.claude/workflow/orchestrator/halt.md` — the runbook the procedure joins.
- `.claude/workflow/orchestrator/handoff-schema.md` — `business_paths` contract row.

## Doc/Code Tensions

- `design.md` names `.claude/workflow/orchestrator.md` as a possible halt-surface file; the live tree keeps runbooks under `.claude/workflow/orchestrator/` and `halt.md` is the HALT runbook — the procedure lands there.
- `design.md` lists ecommerce team intake under "Owned surfaces" by way of the lane-home decision, but its own exclusions assign `ecommerce-website.md` to `ecommerce-team-intake`; the sibling leaf exists and owns that file. This leaf's done-criteria contain no blueprint assertion.
- The lane dispatch is admissible during a blueprint *user* phase in direct mode (gates bind blueprint-mode handoffs only); the "not user phases" scope is enforced procedurally via `halt.md` — recorded, matching the design's "in any phase where skill dispatch is admitted" phrasing.

## Addendum Log

- 2026-10-21: direct synthesis (`debate: "no"`). Design open items resolved: D1 window field over dispatch lookup (gate consults the window alone; `DecideBusinessWriteInput` already carries `targetExists`); D5 direct-mode lane handoff (binding finding); D6 unchanged-state assertions named (`state.md` byte-diff, prior `skill_dispatches` byte-diff, no live windows, `checkpoint_outcomes` unchanged); D7 batch splitting documented (TTL unchanged); D8 `businessReadDecision` untouched.

## Implementation notes

- 2026-10-21 — check.repair F1: add the standard ten context-injection calls to the new fork skill, required by brief criterion 1's completed dispatch and criterion 4's usable registered skill, through the live skill-shape context-delivery contract. Verify the actual SKILL.md expansion with a reproduction test and rerun the existing planned lane proofs.

- 2026-10-21 — D3 refinement: create-only is enforced by `operation==='Write' && !targetExists && claimCreateOnlyBusinessOutput(path)`. A PreToolUse allow never materializes the file, so a repeat Write to a still-absent declared path would read as another create on `existsSync` alone. The lane branch stamps the admitted create on the window (`claimed_business_paths`), and a second Write to an uncreated path denies as non-create. `claimed_business_paths` is initialized at admission next to `create_only_business_paths`.
- 2026-10-21 — `classifyDeclaredBusinessPath(rawPath, produces, skillName?)` does NOT resolve produces from `skillName`; callers pass the produces list. Only the lane-skill bypass was added (D9).
