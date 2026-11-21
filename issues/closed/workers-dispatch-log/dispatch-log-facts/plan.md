# Plan: dispatch-log-facts

Slot A synthesis, phase plan.synthesis. Basis: brief.md (3 done-criteria) + design.md (lock #794 whole + lock-corrections 1a/2a/3a and the two 2026-11-21 corrections). No live call, no model stage, no recording, no new machinery, no env grants. `akrogon status` reports no `Missing:` env names and the design names no credentials.

## Decisions

- D1 (from lock, exact literals on main): `writeDone` calls `writeLogFacts(logPath, {skill: "dev-cf-workers-deploy", outcome: "DONE", coverage: {kind: "complete"}, units: [], inventory: [], local_plans: []}, `DONE\nLog: ${evidencePath}\n`)`. `local_plans` stays `[]` (a wrong id would only throw in production). First `rm(join(dirname(logPath), DEPLOY_ERROR_NAME), {force: true})`, then `writeLogFacts`, so publishing DONE is the last fallible step (correction 2).
- D2 (1a + correction): removal of the file at `outputs.log_path` runs inside deploy `parseHandoff` as its last step after `log_path` resolves — `await rm(handoff.outputs.log_path, {force: true})` before return — reached by all four `require*Handoff` callers and therefore before the action-kind check. An unreadable or schema-invalid handoff halts before the `rm` and deletes nothing. `runJoin*` take parsed handoffs; only `runPrep`/`runBringUp`/`runGoLive` produce them.
- D3 (2a + corrections): `writeFailure` order: `rm(logPath, {force:true})`, `writeJsonAtomic(errorPath, payload, deployErrorSchema)` as today, then `writeLogFacts` with outcome FAILED and body `HALT: ${error.message}\nPhase: ${error.phase}\nError: ${errorPath}\n`. `DeployHalt.message` already prefixes `<code>: `.
- D4 (lock item 2): setup `writeDone` becomes `writeSetupLog(logPath, outcome, lines)` writing `writeLogFacts(logPath, {skill: "dev-cf-workers-setup", outcome, coverage: {kind:"complete"}, units: [], inventory: [], local_plans: []}, `${outcome}\n${lines.join("\n")}\n`)`. The catch logs `writeSetupLog(log, "FAILED", [`HALT: ${error.message}`, `Phase: ${error.phase}`])`.
- D5 (open question resolved): the setup removal sits once in `runSetup`, first statement after `parseHandoff` returns — `rm(handoff.outputs.log_path, {force:true})` inside the try. Runs after parse, before the action switch, on all five actions uniformly; non-halt throws in the action switch leave nothing.
- D6 (test mechanism, per design): dispatch context is seeded with `openDeclaredOutputWindow` keyed on the action's own handoff file whose `exact_paths` cover the action's `log_path`; `logFactsContextForLogPath` must return non-null and `readLogFacts` runs against it. Fixture handoffs gain `skill: "dev-cf-workers-deploy"` / `"dev-cf-workers-setup"` (schema-legal top-level field, proven valid — the modified suite's other tests pass).
- D7 (locked test replacement): the bare-DONE assertions are replaced, not kept: `toStartWith("DONE")` at the old line 2804 and `includes("DONE")` at old lines 8239/8283 become `expectDoneFacts`/`expectFailedFacts`; `existsSync(...prep.log).toBe(false)` at old line 8452 becomes `expectFailedFacts` per correction 2a.
- D8 (conflict note for review, none found): brief and locked design agree; B's dissent on 2a (FAILED log vs error file only) and D's on 3a (teardown seed) are recorded standing dissents, not scope changes — teardown stays out of scope.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 168-276 (`deployRunId`, `resolveDeployPathField`, `parseHandoff`, `is*/require*Handoff`, `writeDone`, `writeFailure`); action entries `runPrep` 2406, `runReviewDeploy` 2730, `runBringUp` 3238, `runGoLive` 3903; join internals `runJoinPrep` 2077, `runJoinBringUp` 2285, `runJoinGoLive` 2361.
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` (`parseHandoff` 66, `writeDone` 100, `runSetup` 627-671).
- `.claude/hooks/infrastructure/log-facts.ts` (`writeLogFacts` ~line 470 — validates rendered bytes against `logFactsContextForLogPath` before writing; `readLogFacts`, `logFactsContextForLogPath`, `LogFactsWrite`).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `openDeclaredOutputWindow` line 261; `handoff.ts` `parseHandoffFile`; `paths.ts` `normalizeRepoRelative`.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` `seedDeployDispatchContext` (the pattern D6 adapts, pointed at the action's own handoff).
- Reference pattern: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:412` (`writeLogFacts` DONE call site).
- Consumers (verify no contract break, no edits): `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult`/`readLogFacts` call at line 326 + `recordSkillHalt` 913; `.claude/hooks/pretool/pretool-skill.ts` log collision; `.claude/hooks/validation/validate-phase-sequence.ts` `currentPhaseDoneLogPath`; `.claude/hooks/infrastructure/deliverable-verification.ts` `collectLogFactsObligations`.
- `learnings/LESSONS.md` lines 104 (`--isolate` is the authoritative signal), 220 (multi-file env race), 226 (null-context reader masks hook rejection — D6 exists because of this lesson).

## Needed interfaces

- `writeLogFacts(logPath: string, facts: LogFactsWrite, body: string)` — `LogFactsWrite` on main is `{skill, outcome: "DONE"|"PARTIAL"|"FAILED", coverage: {kind:"complete"}|{kind:"residue",obligations}, units, inventory, local_plans}`.
- `openDeclaredOutputWindow(normalizedHandoffPath, {handoff_path, exact_paths, directory_roots}, now, {session_id, skill, log_path})`.
- `readLogFacts(logPath, context)`; `logFactsContextForLogPath(logPath): LogFactsContext | null`.
- Deploy: `DEPLOY_ERROR_NAME = "workers-deploy-error.json"`; `DeployHalt.code/.phase/.message`; `rm` already imported. Setup: `rm` added to the `fs/promises` import; `SetupHalt`/`DeployHalt` already imported.

## Waves

Wave 1 (2 workers, disjoint paths, disjoint suites — implement-issue may assign both; a serial run executes U1 then U2):

- U1 deploy: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — D1 `writeDone`, D2 `parseHandoff` removal, D3 `writeFailure`. Prerequisite: none. Verify: `bun run test:cf-workers-deploy` (also `.claude/hooks/tests/csp-spine.test.ts` calls the real `runPrep` — covered by `bun run hooks:verify` in end verification).
- U2 setup: `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — D4 `writeSetupLog` replacing `writeDone` (6 call sites incl. catch), D5 `runSetup` removal. Prerequisite: none. Verify: `bun run test:cf-workers-setup`.

Test edits (this pass, already committed before product code): `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`. Shared test resource: none (independent tmpdir fixtures per file; suites run under `--isolate`).

## Verification

Per-criterion map. Boundary: the exported action invoked with a real handoff file at the same boundary the existing suites use; observation: `readLogFacts` against the non-null `logFactsContextForLogPath` seeded from that handoff (asserts `skill`, `result`, `coverage: complete`, `units: []`) plus log-body assertions and the error-file artifact.

### Criterion 1 — every successful action leaves a DONE facts log (size: minutes; rerun on any change to either script or log-facts)

- deploy prep (extends "a successful prep clears the error file a halted run left"): seeds context, runPrep success, `expectDoneFacts(prep.log, "workers-prep.json")` + error file absent. Red (kept): `UnresolvedLogFacts` — `check plan-red-deploy-1: 1`.
- deploy join prep (extends "join prep on an emdash hub passes when every protected route is compared"): `expectDoneFacts`. Red: `UnresolvedLogFacts` — `check plan-red-deploy-2: 1`.
- deploy review_deploy (extends "review_deploy config-only first enable ..."): `expectDoneFacts`. Red: same log.
- deploy static bring_up (extends "bring_up dry run records the dry_run skip without reading the dist"): `expectDoneFacts`. Red: same log.
- deploy EmDash bring_up (extends "creates resources then persists read-back IDs before first render and records emdash evidence"): `expectDoneFacts`. Red: same log.
- deploy join bring_up (extends "join bring_up waits on deployments and forbids deploy, trigger and connection calls"): `expectDoneFacts`. Red: same log.
- deploy go_live (extends "go_live dry run previews domain actions"): `expectDoneFacts`. Red: same log.
- deploy join go_live (extends "join go-live checks every offer route on each custom domain with no mutation calls"): `expectDoneFacts`. Red: same log.
- setup doctor (extends "doctor emits four-class readiness without secret values"): `expectSetupDoneFacts` — `check plan-red-setup: 1`.
- setup repair_registry (extends "repair_registry replaces placeholder registry values and writes env template"): `expectSetupDoneFacts` — same log.
- setup smoke_handoff (extends "smoke_handoff reserves the prep-owned project config and writes prep plus bring_up handoffs"): `expectSetupDoneFacts` — same log.
- setup provision_handoff (extends "provision_handoff reserves the prep-owned project config and writes a production prep handoff"): `expectSetupDoneFacts` — same log.
- setup guarded smoke (new, first half of "a guarded_smoke success leaves a DONE facts log and a non-halt error leaves no log"): stubbed `Bun.spawn` exits 0; `expectSetupDoneFacts`. Red: same log.
- Deliberate break (new behavior, implement pass): restore `writeFile(logPath, "DONE\nLog: ...\n")` for `writeDone` — criterion tests return red. Recorded as plan's break instruction, not executed at synthesis.

### Criterion 2 — a halted action leaves a FAILED facts log, never a DONE log (size: minutes; rerun on any change to `writeFailure`/setup catch)

- deploy handled halt (extends "join prep halts FORM_DELIVERY_FAILED with owning offers and keeps the gate result"; replaces its `existsSync(prep.log).toBe(false)`): `expectFailedFacts(prep.log, "FORM_DELIVERY_FAILED")` — body `HALT: FORM_DELIVERY_FAILED:...`, `Phase:`, `Error: <abs workers-deploy-error.json>`; error file asserted. Red: `no log at ...prep.log` — `check plan-red-deploy-2: 1`.
- deploy confirmed join go_live halting after its DONE write (extends "join go-live fails a 500 route and leaves completed_at unset"): `expectFailedFacts(go-live.log, "CUSTOM_DOMAIN_HTTP_FAILED")`. Red: `UnresolvedLogFacts` (bare DONE survives) — same log.
- deploy rerun on a path holding an earlier DONE log (new "a halted prep rerun replaces the DONE log with a FAILED log beside the new error file"): DONE facts after success, then `INVALID_CONFIG` halt → `expectFailedFacts` + error file `error_code INVALID_CONFIG`. Red: `UnresolvedLogFacts` on the first `expectDoneFacts` — `check plan-red-deploy-1: 1`.
- setup halt (extends "guarded_smoke refuses go_live"): `expectSetupFailedFacts(guarded-go-live.log, "GO_LIVE_REFUSED")` — body starts `FAILED`, keeps `HALT:` and `Phase:` lines; existing `toContain("HALT: GO_LIVE_REFUSED")` stays. Red: `UnresolvedLogFacts` — `check plan-red-setup: 1`.

### Criterion 3 — non-halt failures leave no log (size: seconds; rerun on any change to the removal points)

- deploy non-halt error before publishing (new "a non-halt prep error leaves no log and removes an earlier DONE log"): stale `DONE\nLog: stale` planted, `projectConfigPath` mkdir'd so `readFile` throws EISDIR (plain error, not DeployHalt); asserts `existsSync(logPath) === false`. Red: file survives — `check plan-red-deploy-1: 1`.
- deploy valid handoff sent to the wrong action (new "a valid handoff sent to the wrong deploy action removes the earlier DONE log and writes nothing"): `runPrep` on the valid go-live handoff rejects `INVALID_HANDOFF`, asserts `existsSync(go-live.log) === false`. Proves removal lands before the action-kind check, and that it produces no FAILED log. Red: file survives — same log.
- setup non-halt error (new, second half of the guarded test): stale DONE at `doctor.log`, malformed registry YAML → `runSetup` throws a non-SetupHalt non-DeployHalt error, asserts `existsSync(doctor.log) === false`. Red: file survives — `check plan-red-setup: 1`.

### Boundary pin

- "a malformed handoff file removes nothing at its declared log_path" — `runPrep` on invalid JSON throws, stale DONE byte-identical. Green by design at synthesis (existing behavior pinned; correction 2a condition "an unreadable or schema-invalid handoff deletes nothing" is otherwise unreachable post-D2 since a parse failure throws before the removal). `check plan-red-deploy-1` log shows its pass line.

### Condition checks

Traced each decision against its criterion's conditions; every reachable violation has a case above that fails on it:

- D2 removal position: wrong-action case fails if the removal moved after the kind check; non-halt case fails if it moved into the fallible work; halted-rerun case fails if it depended on `writeFailure`. Malformed case pins the only path that must not delete.
- D3 write-failure content/order: `expectFailedFacts` fails on a missing FAILED log, a DONE log, a missing HALT/Phase/Error line, or a missing error file. The 500-halt case also proves the post-write halt path removes the earlier DONE.
- D4/D5 setup writer and removal: FAILED body must start with the word `FAILED` and keep `HALT:`/`Phase:` (guarded refuse); DONE must resolve under the dispatched context for all five actions; non-halt case proves the removal precedes the action work.
- "no agent edit" (criterion 1's condition): no mechanical break exists — the script writes the bytes `readLogFacts` resolves; recorded as structural, covered by D1/D4 literals and `checkContext`'s skill match.
- `writeDone` ordering (error file removed before facts write): covered by "clears the error file" — if the removal ran after `writeLogFacts`, `UnresolvedLogFacts` would leave the stale error file, failing `existsSync(errorFile) === false`; if it were absent, the file would survive a successful rerun.
- `writeFailure` error-file ordering (lock's order kept): the 500-halt and FORM_DELIVERY_FAILED cases assert the current error file beside the FAILED log.

### Commands

- Proof (brief's own runners): `bun run test:cf-workers-deploy` (= `bun test --isolate --timeout=30000 <9 files incl. deploy-core.test.ts>`), `bun run test:cf-workers-setup` (= `bun test --isolate <dir>`).
- Implement-end verification (design line): `bun run hooks:verify` (runs `csp-spine.test.ts` which calls the real `runPrep` outside both suites; null context there is expected — callers pass their own sub-handoff log names).
- Red runs this pass (kept via `akrogon run-check`): `check plan-red-deploy-1: 1` (4 intended fails + 1 boundary pin pass), `check plan-red-deploy-2: 1` (9 intended fails), `check plan-red-setup: 1` (6 intended fails), `check plan-red-deploy-quick: 1` (rerun after logBody trimStart fix, same 4 intended fails), `check plan-setup-untouched: 1` (full setup file: 23 pass — proves the `skill` field and seeding broke nothing), `check setup-install: 0` (`bun install --frozen-lockfile --backend=copyfile`).

## Docs

No agent or human doc is affected: SKILL.md wording, the agent reply format `DONE\nLog: <path>` and the error-file shape are locked out of scope; consumer hooks read facts they already own.

## Risks / notes for review

- `writeLogFacts` throws `UnresolvedLogFacts` after a successful deploy stays a loud throw, never converted to a halt (map-merged M4). Existing unseeded suites keep a null context and skip `checkContext` — the seed is what makes the leaf's proof meaningful (lesson 226).
- Seeded context required fixture handoffs to carry `skill:`; the deploy schema leaves top-level fields unconstrained and the whole setup suite still passes.
- B's standing dissent on pick 2a (FAILED log vs error-file-only) and D's on 3a (`teardown-core.ts` bare DONE recorded only) are preserved in the chart; this plan changes neither.
- `hooks:verify` is the only check beyond the two suites, per the design's csp-spine line; the cheap merge check runs at merge, not here.

## Implementation notes

- 2026-11-21: Exercise a confirmed go-live attach halt followed by a rejected DNS restore in the deploy suite, and ensure the halt reaches `writeFailure` as required by brief criterion 2 and design decision #794.
