# Plan Synthesis — resolver-log-path (slot A)

Owner: registry-owned canonical `outputs.log_path`, resolver-filled, dispatch-judged by the existing spec-path rule. Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-log-path`.

## Decisions

- D1 — One builder `skillLogPath(skillName, workspace, handoffId)` lives in `.claude/hooks/infrastructure/skill-registry.ts` (owns `getSkillByName`, `SkillInfo.category/outputType`, `PREFIX_TO_CATEGORY`). It returns `/.spec/workspaces/<workspace>/logs/<category>/<skill.name>/<basename>` when `workspace` is non-null, else `/.spec/<category>/logs/<skill.name>/<basename>`; `null` when the skill has no entry, `category === 'uncategorized'`, or `outputType === null`. The log directory segment is the registry `skill.name`, never the caller's string (kills the alias hazard). `logBasename(handoffId)` moves here with the date swapped to `new Date().toISOString().slice(0, 10)` (UTC; local-date `localToday` deleted).
- D2 — `batch-size-fit.ts` re-exports `logBasename` from `../../../hooks/infrastructure/skill-registry` (its export name is load-bearing for `batch-lane.ts`, `unit-outcomes.ts`, `context-pages.ts`, `family-membership.ts`, `retirement-retry.ts` consumers and tests). `run-unit-outcome-proof.ts` deletes its verbatim `logBasename`/`localToday` copy (line ~97-104) and imports from `../../.claude/hooks/infrastructure/skill-registry`.
- D3 — `validateOutputPaths` in `validate-handoff-schema.ts` is exported and gains the dispatch judge: for `key === 'log_path'` only, after the existing security/policy continue, when `normalizePath(value)` yields a `.spec/…` path that ends `.md`, it calls `validateSpecPath(value)` and on `!allowed` pushes `'<message>' + suffix` where suffix is `expected outputs.log_path for <skill>: <skillLogPath(h.skill, workspace, h.id)>` when the builder serves, else the judge message alone. Judge workspace = `activeWorkspace() ?? packageWorkspaceOf(normalized)` (export `packageWorkspaceOf` from `validate-spec-path.ts`). Non-`.md` and non-`.spec` `log_path` values skip the judge (admits `run.json`, `.temp/`, fixture roots).
- D4 — `handoff-resolver.ts draft()`: `outputOverlayError` is deleted; its callsite at ~1202 becomes `const overlayErrors: string[] = []; validateOutputPaths(draftHandoff, overlayErrors, []); if (overlayErrors.length) throw new Error(overlayErrors[0]);` (throws first error, mirroring today's throw behavior). Immediately after, when `draftHandoff.outputs?.log_path === undefined`, set `draftHandoff.outputs.log_path = skillLogPath(resolvedSkill, activeWorkspace(), draftHandoff.id)` only when the builder returns non-null (create `outputs` first when absent). Placement: after `applyUnresolvedProjectReporting`, before `getRequiredOutputKeys` — overlay is merged by then and the required-keys loop still runs (unservable skills keep the MISSING path). `getSkillByName(h.skill)` resolves aliases inside `skillLogPath`.
- D5 — Test/fixture sweep (design 3a): every `.spec/…logs…/*.md` fixture path that must still pass gets canonical `<category>/<skill-name>/<YYYY-MM-DD>-<name>.md` form (or moves under `.temp/` when it is not exercising the log contract). Intentionally-invalid fixtures assert the judge's refusal text; the schema-file refusal text gains `+ expected outputs.log_path…` only where the served-skill assertion reads it.
- D6 — Doc sweep (design 3a): every doc example of an `outputs.log_path` handoff either drops the key entirely (preferred: the resolver fills it) or shows the canonical `/.spec/workspaces/[workspace]/logs/<category>/<full-skill-name>/<YYYY-MM-DD>-<slug>.md` shape. `[workspace]` stays only inside `workspaces/[workspace]`; `<name>`/bracket basenames are replaced by concrete values or dropped — the criterion-6 doc-scan test treats anything else as refused by `decideSpecPath`. `batch-lane create` callers pass the canonical dir as `<log-dir>` (docs say so; `laneCheck` already refuses a bad dir).
- D7 — `mini-blueprint-plan.md` `## Planner Log Location` rewrites to: resolver fills `outputs.log_path` on the resolved draft; the filename is `<UTC date>-<handoff id normalized: lowercase, non-[a-z0-9] runs → one hyphen>.md`; entry SKILL.md and crash-resume read `outputs.log_path` of the resolved draft and must not construct the path. The `<date>-<slug>` rule (with end-trim) is deleted — `logBasename` does not trim, and the runbook no longer names a slug rule; `mini-blueprint-entry.test.ts` derives expected paths from `logBasename(handoff.id)`.
- D8 — Lesson retirement is a plain `LESSONS.md` line removal; criterion 4's proof is the new dispatch-side refusal (guard refuses before the harmful write, replacing the lesson's failure class), not a test that asserts file content (functional check: `grep -c` count + read-back).
- D9 — Proposed new lesson (append + history file): "When a write-lane judge already defines the legal shape, let the producer own the canonical value — per-caller construction drifts into shapes the judge refuses."
- D10 — `validateOutputPaths` signature is `(h, errors, warnings)`; the resolver call passes a scratch `[]` for warnings (draft has no warning channel; the parent-missing warning's `resolveRepoPathField` try/catch stays non-blocking).
- D11 — Tests are committed at plan.synthesis on the leaf branch with `Test-Change:` trailers; workers own fixture updates inside their files. Criterion tests are spread across the units that own the files they assert.
- D12 — `batch-lane fit`'s `--log-dir` default `/.spec/orchestrator/logs` and `reconcile`'s `logDirRel` literal feed `probeFit` only (emitted handoffs take the caller's `<log-dir>`); left untouched — a probe log path never reaches a dispatch. Noted as tolerated debt.
- D13 — `test-audit-satellite-network/test/run-fixtures.ts` `gate-*.log.md` paths and `.log.json` paths are handoff inputs consumed by `advance-phase.ts`/`batch-lane`, not `outputs.log_path` of a dispatched handoff — `validateHandoffSchema` is not invoked on them. Untouched unless a check goes red (minimal diff). Same rule for `.spec/orchestrator/logs/*.md` strings in `admission-tail-reads.test.ts` (hook-state `log_path` fields are records, not handoff `outputs`).

## Read-first paths

- `.claude/hooks/infrastructure/skill-registry.ts` — registry, `PREFIX_TO_CATEGORY` (l.85), `SkillInfo`, `getSkillByName`; builder lands here.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `draft()` l.1113, `createDraftHandoff` l.746 (`id: existing.id || randomUUID()`), `outputOverlayError` l.204, `applyPassThroughFields` l.~736 (overlay merges `outputs`), required-keys loop l.1207.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateOutputPaths` l.1359 (called at l.1512 inside `validateHandoffSchema`), `getRequiredOutputKeys` l.1128, existing `import { normalizePath, specPathFamily } from './validate-spec-path'` l.61.
- `.claude/hooks/validation/validate-spec-path.ts` — `normalizePath` l.374, `decideSpecPath` l.565, `validateSpecPath` l.~677 (`activeWorkspace() ?? packageWorkspaceOf`), `packageWorkspaceOf` l.671 (unexported today).
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `decideSkillOutputPath` l.223 (write-lane contract judge; criterion-2 consumer).
- `.claude/hooks/infrastructure/path-security.ts` — `validatePathSecurity`/`validateOutputPathPolicy` (keep order: these run before the spec-path judge).
- `.claude/hooks/infrastructure/paths.ts` — `activeWorkspace()` l.160 (reads `.spec/orchestrator/state.md` frontmatter `workspace:`; cached, `resetWorkspaceCache` for tests).
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `localToday`/`logBasename` l.33-40, `batchHandoffJson` log assembly l.76.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `laneCheck` l.78, `emitHandoffs` l.163 (already refuses invalid emitted `log_path`; canonical `<log-dir>` is a caller obligation — docs only).
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` — duplicated `logBasename` l.97-104, `logDirRel` `/.spec/{development,writing,testing}/logs/<skill>` l.528-550 (canonical already).
- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission`: `normalizeInvocation` → `runEnforcement` (rules incl. `handoff-schema` → `validateHandoffSchema`) → `openDeclaredOutputAuthority` → `mkdir` l.1356-1360 → `saveAdmissionState`; judge must refuse before mkdir (it does, inside enforcement).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding + lesson line to retire/append.

## Interfaces

- `skillLogPath(skillName: string, workspace: string | null, handoffId: string): string | null` — new export, `skill-registry.ts`.
- `logBasename(id: string): string` — moved export, `skill-registry.ts` (UTC date; re-exported by `batch-size-fit.ts`).
- `validateOutputPaths(h: HandoffObject, errors: string[], warnings: string[]): void` — becomes exported, `validate-handoff-schema.ts`; internally calls `validateSpecPath`.
- `packageWorkspaceOf(normalized: string): string | null` — becomes exported, `validate-spec-path.ts`.
- `SpecPathResult.allowed/message` — consumed for the refusal string.

## Waves (up to 3 units per wave; disjoint owned paths; later waves consume earlier landings)

### Wave 1 — 2 units

**U1 core product code** (owns criteria 1-5 code + its test-file fixture updates):
- `.claude/hooks/infrastructure/skill-registry.ts` (D1)
- `.claude/skills/_shared/scripts/batch-size-fit.ts` (D2)
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (D2)
- `.claude/hooks/validation/validate-handoff-schema.ts` (D3, export + judge)
- `.claude/hooks/validation/validate-spec-path.ts` (export `packageWorkspaceOf` only)
- `.claude/hooks/infrastructure/handoff-resolver.ts` (D4)
- `.claude/hooks/tests/batch-scripts.test.ts` — fixture update: `today` derivation from `logBasename` (l.249, 417-418, 513, 531) + keep emitted handoffs VALID through `validateHandoffSchema` (`run-handoff-schema` at line ~68)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — every `.spec…logs…/*.md` fixture made canonical or moved (85 `log_path` hits; the malformed ones incl. `.spec/test/logs/`, `.spec/dev/`, undated, missing skill folder, wrong-category like `.spec/logs/admin-project-status/` at l.5534, `.spec/workspaces/website/writing/logs/` at l.6392)
- `.claude/hooks/tests/handoff-resolver.test.ts` — `userOverlay.outputs.log_path` fixtures canonicalized or moved to `.temp/` (l.191, 556-625, 2098, 2749, 3059, 3115, 3125, 4315-4553, 4814-4871, 5014, 5329, 5890-6151, 6781…)
- Checks: `akrogon run-check --name core-typecheck -- bun run hooks:typecheck`; `akrogon run-check --name core-schema -- bun test .claude/hooks/tests/validate-handoff-schema.test.ts .claude/hooks/tests/handoff-resolver.test.ts`; `akrogon run-check --name core-batch -- bun test .claude/hooks/tests/batch-scripts.test.ts`; plus per-criterion commands below.
- Shared test resources: none (all temp-root based).
- Lands first for: U2 (sweep must run red-free under the new judge).

**U2 docs + lessons** (owns criterion 6 docs, criterion 4 lesson line, criterion 7 runbook text):
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — `## Planner Log Location` rewrite + crash-resume wording (D7)
- `.claude/skills/admin-mini-blueprint/SKILL.md` — steps 4-5: resolver fills `outputs.log_path`; dispatch reads resolved draft's `outputs.log_path`; keep `admin-mini-blueprint` itself `output-type`-less (criterion 8 keeps MISSING)
- `.claude/workflow/orchestrator/handoff-schema.md` — Outputs section: `log_path` resolver-managed; fix l.750 example (missing category); every `log_path` example canonical
- `.claude/workflow/orchestrator/input-resolution.md` — handoff example + "caller supplies outputs" language (l.207-221)
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 5 + `Log:` example l.137 (category+dated fix)
- `.claude/workflow/orchestrator/handoff-drafting.md` — Outputs section: `log_path` filled by resolver, not caller-supplied
- `.claude/workflow/orchestrator/batching.md` — continuation example l.235-242
- `.claude/workflow/orchestrator/halt.md` — example l.118 (`admin` unregistered)
- `.claude/workflow/orchestrator/parallel.md` — batch example l.171
- `.claude/workflow/orchestrator/workspace-activation.md`, `orchestrator.md` — `logs/` dir mentions: keep dir-listing text (no `.md` example) or canonicalize
- `.claude/skills/_template/SKILL.md`, `.claude/skills/_shared/common-boilerplate.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md` — example shapes
- `.claude/skills/{arch-design-landing-wireframe,design-create-design-system,design-create-components/subroutines/phases/whole-skill-default,design-create-mockup/subroutines/prep/variant-planner,meta-create-blueprint,meta-create-skill(kit+subroutines),meta-update-skill-subroutines(libraries/subroutine-spec-schema.md),test-audit-deliverable(SKILL+libraries/rules/*),test-audit-technical-seo/subroutines/phases/whole-skill-validation,write-draft-landing-copy}/` — every `.spec…logs…*.md` example canonical or replaced with "`outputs.log_path` (resolver-filled)"
- `.claude/skills/cast-draft-changelog/{SKILL.md,kit/quickref.md}` — keep `run.json` defaults (non-`.md`, judge-skip); folder still `client-changelog/` allowed (unmatched path, not malformed)
- `.claude/docs/architecture.md` — l.44-48 log path lines (replace `<name>`/`<category>`/`<skill>` placeholders with concrete or drop)
- `learnings/LESSONS.md` — retire the hand-built-log-path line (criterion 4), append proposed lesson (D9) + `learnings/history/2026-11-12-resolver-owned-log-path.md`
- Checks: `akrogon run-check --name docs-scan -- bun test .claude/hooks/tests/batch-scripts.test.ts` (criterion-6 case runs there once U1 lands) + `grep -rn "orchestrator-built\|hand-built" learnings/LESSONS.md` showing 0 retired-line hits.
- Shared test resources: none.

**U3 pretool-dispatch test surface** (owns criterion 3 evidence end-to-end):
- `.claude/hooks/tests/pretool-skill.test.ts` — `OUT_LOG` fixture (l.~1400) canonicalized; malformed-path fixtures stay but assert judge refusal; write-destination describe's `FIXTURE_ROOT`-relative paths stay `.spec/_test-…` non-logs (allowed)
- `.claude/hooks/tests/admission-scratch-479.test.ts` — `NEW_HANDOFF`/`PRIOR_HANDOFF` outputs + hook-state `log_path` fields canonicalized (`.spec/workspaces/website/logs/testing/test-scratch-001/<date>-new.md`; pad records' `.spec/pad/logs/l-*.md` are hook-state fields only — leave)
- `.claude/hooks/tests/admission-timing.test.ts` — `timing.json` log_path dated+skill-folder (l.70)
- `.claude/hooks/tests/admission-tail-reads.test.ts` — hook-state `log_path` fields only; leave unless red
- `.claude/hooks/tests/analytics-config-contracts.test.ts` l.472 (wrong workspace+category → `.spec/workspaces/website/logs/architecture/arch-create-analytics-config/<date>-privacy-plan.md`), `.claude/hooks/tests/analytics-preflight-election.test.ts` l.96 (add date to basename)
- `.claude/hooks/tests/mini-blueprint-entry.test.ts` — criterion-7 updates (D7): `plannerLogRule` matcher reads the rewritten runbook; expected path from `logBasename(handoff.id)`
- Checks: `akrogon run-check --name pretool-suite -- bun test .claude/hooks/tests/pretool-skill.test.ts .claude/hooks/tests/admission-scratch-479.test.ts .claude/hooks/tests/admission-timing.test.ts .claude/hooks/tests/mini-blueprint-entry.test.ts .claude/hooks/tests/analytics-config-contracts.test.ts .claude/hooks/tests/analytics-preflight-election.test.ts`
- Shared test resources: none.
- Depends on U1+U2 landing (judge + builder + rewritten runbook must exist to run green).

### Wave 2 — 2 units

**U4 skills-test sweep** (residual fixture updates):
- `.claude/skills/write-satellite-content/test/phase-close.test.ts` — `log_path` + `manifestDirAbs` seed paths (`.spec/orchestrator/handoffs/gate-*.json` reads unaffected; `.spec/testing/logs/<phase>.md` → canonical)
- `.claude/skills/write-satellite-content/test/batch-admission.test.ts` l.224 — `orchestrator/logs/admission-batch.md` → `.spec/workspaces/seo/logs/writing/write-satellite-batch/<date>-admission-batch.md`
- `.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts` — sweep same file class
- Any additional red files the wave-1 sweep misses under `.claude/skills/**/test/` and `.claude/hooks/tests/` (worker greps `.spec[^\s"']*logs[^\s"']*\.md` across tests, fixes survivors in this unit's scope; `.spec/orchestrator/` record fields and non-`.md` are exempt per D13)
- Checks: `akrogon run-check --name skills-sweep -- bun test .claude/skills/write-satellite-content/test/phase-close.test.ts .claude/skills/write-satellite-content/test/batch-admission.test.ts .claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts`
- Depends on U1 landing (the judge flips malformed fixtures red); U3 does not feed it, so it runs beside U3 under the wave rule.

## Criterion → observation map

1. **Resolver fills canonical path.** Boundary: `draft()` → `draft_handoff.outputs.log_path`. Before: absent → MISSING. After: `/.spec/workspaces/website/logs/administration/admin-add-business-records/<UTC date>-<normalized id>.md` under active `website`; `/.spec/administration/logs/admin-add-business-records/<UTC>-…` with no workspace; `outputs.log_path` never in `missing_fields`. Catches: orchestrator hand-building malformed paths (the leaf's defect). Command: `akrogon run-check --name c1-fill -- bun test .claude/hooks/tests/handoff-resolver.test.ts` (new case). Size: seconds. Rerun: any change to resolver/registry.
2. **Builder output passes both judges.** Boundary: `skillLogPath` → `decideSpecPath` + `decideSkillOutputPath`. Before: function absent. After: every registry skill with outputType serves an allowed path, active workspace and none. Catches: builder producing a path its own judge refuses (regression of the fix). Command: same file `validate-handoff-schema.test.ts` new case in c2-checks command: `akrogon run-check --name c2-judges -- bun test .claude/hooks/tests/validate-handoff-schema.test.ts`. Seconds. Rerun: category/pattern changes in `validate-spec-path.ts` or `PREFIX_TO_CATEGORY`.
3. **Malformed declared `.spec` `.md` `log_path` refused at dispatch.** Boundary: PreToolUse Skill hook stderr + filesystem. Before: `.spec/broadcasting/logs/client-changelog/run.md` admitted, worker runs, Write fails late. After: exit 2, `[tamdoma][BLOCK]` naming judge message + expected canonical path, no folder created at the refused path. Catches: dispatch-succeeds-write-fails (the leaf's failure class). Command: `akrogon run-check --name c3-dispatch -- bun test .claude/hooks/tests/pretool-skill.test.ts`. Seconds. Rerun: `validateOutputPaths`, admission, or `validateSpecPath` changes.
4. **Lesson retired.** Boundary: `learnings/LESSONS.md` line count. Before: one `hand-built log path` line + count N. After: line gone, count N-1. Proof: `grep -c "hand-built\|orchestrator-built" learnings/LESSONS.md` → 0 and `wc -l` delta recorded. Seconds. Rerun: doc edits.
5. **Emitted batch basename identical + UTC.** Boundary: `batchHandoffJson` output vs `logBasename(id)` return. Before: separate copies, local date. After: same value; prefix is UTC (`toISOString().slice(0,10)`), not `date +%F`. Command: `akrogon run-check --name c5-batch -- bun test .claude/hooks/tests/batch-scripts.test.ts`. Seconds. Rerun: `batch-size-fit`, `skill-registry`, `batch-lane`.
6. **Doc examples pass judge.** Boundary: every `/\.spec[^\s`]*logs[^\s`]*\.md/` token in workflow docs + skill SKILL/subroutine/kit/template/shared docs, `[workspace]` → `website`. Before: ≥12 refused paths. After: all `decideSpecPath(…).allowed`. Command: `akrogon run-check --name c6-docs -- bun test .claude/hooks/tests/batch-scripts.test.ts` (scan case; reads SOURCE_ROOT docs). Seconds. Rerun: doc edits, pattern changes.
7. **Runbook consumes resolver log path.** Boundary: `mini-blueprint-plan.md` section text + resolved draft. Before: runbook prescribes `<date>-<slug>` caller construction. After: runbook says the resolver fills `outputs.log_path`; resume draft resolves `outputs.log_path` matching `…/admin-design-mini-blueprint/<date>-<normalized-id>.md`. Command: `akrogon run-check --name c7-runbook -- bun test .claude/hooks/tests/mini-blueprint-entry.test.ts`. Seconds. Rerun: runbook/SKILL.md/resolver changes.
8. **Unservable skill keeps MISSING.** Boundary: `draft()` report for a null-`outputType` skill (`admin-mini-blueprint`). Before: same (today no fill exists — criterion locks behavior survives the refactor). After: `missing_fields` contains `outputs.log_path`, status MISSING. Command: covered inside c1-fill run (same file). Seconds.

## Condition checks (decisions vs criterion conditions)

- C-refuse-every-path (c3): the judge runs inside `validateOutputPaths` which `validateHandoffSchema` calls for every handoff-mode dispatch via the `handoff-schema` admission rule — positional skills never reach it (correct: they carry no handoff). `outputOverlayError` deletion cannot bypass: resolver throws the first collected error before fill. Case: draft overlay `.spec/testing/logs/run.md` (undated) → throws judge message + expected suffix (U1, `handoff-resolver.test.ts`).
- C-no-late-bypass (c3): refusal order — `prepareHandoffOwnershipForExecution` only reads; first mutation in `runAdmission` is `writeAuthorityState` after `runEnforcement`; mkdirs are last. Refused path creates no folder — the c3 test asserts `exists(dirname(refused)) === false`.
- C-fill-cant-overwrite (c1): fill guarded by `=== undefined`; caller-supplied valid path preserved — case: overlay `log_path` canonical but non-builder path (e.g., `.spec/user/x.md`) stays (existing tests at l.191-adjacent cover; one added explicit assert in the fill case).
- C-utc-vs-local (c5): `logBasename` UTC prefix — case swaps `process.env.TZ` to force local≠UTC (Auckland when UTC hour ≥11, Pago_Pago otherwise) then asserts basename prefix === `new Date().toISOString().slice(0,10)`; deterministic for every wall-clock hour. `localToday` deleted — no local-date path remains (grep assertion inside the same file).
- C-doc-workspace-placeholder (c6): `[workspace]` replaced with real name only inside `workspaces/`; a `[workspace]` anywhere else stays literal → refused → test red. Case data covers every scanned file, so each file's examples are exercised.
- C-unservable-null (c8): `skillLogPath` null → no fill → `getRequiredOutputKeys` loop still flags `outputs.log_path` MISSING. Case: `draft('admin-mini-blueprint')` report asserts `missing_fields` key.
- C-batch-emitted-valid (c2/c5): `emitHandoffs` `laneCheck` + `validateHandoffSchema` on emitted file — existing `batch-scripts` "VALID" assertions plus the judge in `validateOutputPaths` cover the emitted handoff end-to-end.

## Affected docs (one line each)

Orchestrator: `mini-blueprint-plan.md`, `handoff-schema.md`, `input-resolution.md`, `invoke-contract.md`, `handoff-drafting.md`, `batching.md`, `halt.md`, `parallel.md`, `workspace-activation.md`, `orchestrator.md` — log_path examples/rules canonicalized or dropped to resolver-filled wording. Skills: `admin-mini-blueprint/SKILL.md`, `_template/SKILL.md`, `_shared/common-boilerplate.md`, `_shared/subroutines/logging/execution-log.md`, and SKILL/subroutine docs of arch-design-landing-wireframe, design-create-design-system, design-create-components, design-create-mockup, meta-create-blueprint, meta-create-skill, meta-update-skill-subroutines, test-audit-deliverable(+rules), test-audit-technical-seo, write-draft-landing-copy, cast-draft-changelog. `.claude/docs/architecture.md`, `learnings/LESSONS.md` (+ new history file).

## Design open questions answered

- Q5 placement: `validateOutputPaths` inside `validate-handoff-schema.ts`, exported; `.md`-only `.spec`-rooted values (rooted = `normalizePath` non-null); resolver throws first collected error mirroring `outputOverlayError`.
- Q6 fill point: in `draft()` after `applyUnresolvedProjectReporting` and after the `validateOutputPaths` throw, before `getRequiredOutputKeys`.
- Q7 test boundary: `handoff-resolver.test.ts` (fill/keep/refuse), `pretool-skill.test.ts` (dispatch refusal + no folder), `batch-scripts.test.ts` (basename, UTC, doc scan), `validate-handoff-schema.test.ts` (schema-level errors + every-registry-skill judges), `mini-blueprint-entry.test.ts` (runbook + resolved path).
- Q8 `localToday`: deleted; UTC via `toISOString().slice(0,10)` inside `logBasename`.

## Gaps / notes

- `docs/reference-index.md` names `docs/architecture.md`; the live file is `.claude/docs/architecture.md` (index drift, pre-existing — U2 fixes the log lines in the real file; index itself untouched, out of scope).
- `batch-lane fit`/`reconcile` retain `/.spec/orchestrator/logs` probe-only values (D12) — tolerated, never dispatched.
- `cast-draft-changelog` `run.json` outputs stay: non-`.md`, judge-skipped by design; folder `client-changelog/` is an unmatched-but-allowed `.spec` path (not malformed).
- No paid/model actions anywhere; readiness's recorded proofs stand (registry 96 skills scanned live this session: categories = administration, architecture, broadcasting, design, development, meta, testing, writing; 9 null-`outputType` admin skills incl. `admin-mini-blueprint`).

## Size / restart

Minutes-to-hours scale per unit; restart boundary = wave boundary (each unit's diff is self-contained; U4 is the sweep-of-record for anything missed).

## Implementation notes (2026-11-12)

- Wave regroup under the delegated-run rule: U3 (pretool-dispatch surface) cannot verify green inside wave 1 because its criterion-3 test runs against the judge U1 lands and its `mini-blueprint-entry` cases need U2's rewritten runbook; every unit in a wave starts from the same committed HEAD. Wave 1 = {U1, U2}; wave 2 = {U3, U4} (U4's only true prerequisite is U1, so it joins U3 rather than serializing). No criterion, scope or owned-path set changed — only when each unit runs.
- `akrogon config worktree_store = /home/ivan/.akrogon/worktrees/framework`; leaf worktree is `/home/ivan/.akrogon/worktrees/framework/resolver-log-path`; worker worktrees are `<store>/resolver-log-path-u<N>`.
- `implementation/report.md` is this pass's record file for count lines and kept output. No paid launches occur at all (design 5a): every command is local `bun`/`git`, so no count lines are owed beyond this note.

## Recorded red (plan.synthesis, tests committed 9314bf19b5 before product code)

- c1-fill `bun test ./.claude/hooks/tests/handoff-resolver.test.ts -t 'log_path'` — 4 fail / 3 pass: `logBasename is not a function` (builder absent) on the three fill cases; malformed overlay case red with `expected function to throw` (`.spec/testing/logs/run.md` admitted today). Caller-keep and unservable-MISSING pass today as intended. Captured in `implementation/check-c1-fill-*.log`.
- c2-judges `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t 'resolver-owned'` — 4 fail / 0 pass: `skillLogPath`/`logBasename` undefined; schema refusal case finds no judge error (`judge message in <empty>`). Captured in `implementation/check-c2-judges-*.log`.
- c5-batch `bun test ./.claude/hooks/tests/batch-scripts.test.ts -t 'basename|emits one VALID|doc log-path'` — 2 fail / 3 pass: UTC case red (`basename date is the UTC date` — local `date +%F` wins today); doc scan red listing 3 refused examples (`handoff-schema.md` missing-category path, `mini-blueprint-plan.md` `<date>-<slug>` templates). Captured in `implementation/check-c5-batch-*.log`.
- c3-dispatch `bun test ./.claude/hooks/tests/pretool-skill.test.ts -t 'malformed .spec .md'` — 1 fail: exit 0 admitted (worker ran; only a parent-missing warning emitted). The leaf defect reproduced live. Captured in `implementation/check-c3-dispatch-*.log`.
- c7-runbook `bun test ./.claude/hooks/tests/mini-blueprint-entry.test.ts` — 2 fail / 3 pass: runbook section lacks `resolver` (assertContains red); draft report shows `outputs.log_path` MISSING. Captured in `implementation/check-c7-runbook-*.log`.

No credential or env blockers: `env: []` in repo config; `akrogon status` shows no Missing lines. No operator action needed.
