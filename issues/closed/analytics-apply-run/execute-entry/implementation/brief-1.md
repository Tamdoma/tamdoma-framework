# Brief U1: receiving procedure `apply/execute-run` + skill wiring

Worktree: `/home/ivan/.akrogon/worktrees/framework/execute-entry-u1` (detached at 52564594f). `bun install --frozen-lockfile --backend=copyfile` before running tests.

## 1. Goal

Replace the `execute` route's two listed procedures with one receiving
procedure so the execute handoff carries only dispatch-time values
(brief done-criterion 1; plan D1, D3, D4, D5, D8, D9, D10). On the base
the route is `[apply/execute-api-sequence, apply/declined-import]`, so
`resolveEffectiveInputManifest` unions `desired_state`,
`workspace_path`, `container_path` into required inputs and every real
execute handoff is rejected.

## 2. Numbered acceptance criteria

1. `routes.execute` in `SKILL.md` is exactly `['apply/execute-run']`
   and `subroutines/apply/execute-run.md` exists, declaring only
   `deliverable_dir (type: path)`, `analytics_config_path (type: path)`,
   `project_slug (type: string)`, `mode (type: string)` as required
   inputs (`offer_slug` optional for parity).
2. `apply/execute-run` reads `{deliverable_dir}/analytics-apply-branch.json`
   first. `decision: apply-elected` → before any credential/token/API
   step it loads `{deliverable_dir}/gtm-desired-state.json` and halts
   `DESIRED_STATE_MISMATCH` naming both values when
   `desired_state.measurement_id` differs from
   `branch.existing_targets.ga4_measurement_id`; then runs
   `api/resolve-target`, `api/workspace-resolver`,
   `apply/execute-api-sequence` in that order, passing each output to
   the next inside the run, then writes `outputs.json` from
   `kit/templates/outputs.json.j2`. `decision: declined` → checks the
   config and public IDs and runs `apply/declined-import` inline (zero
   API calls). Any other decision halts
   `BRANCH_DECISION_UNSUPPORTED` naming the value.
3. `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`
   is green end to end (the criterion-1 handoff case committed at
   planning plus the flipped route assertions below).
4. `bun .claude/hooks/tests/scan-context-loading.ts` exits 0 after
   regenerating `.claude/hooks/tests/context-loading-coverage.md`
   (`apply/execute-run` appears with its mapped library; run the
   scanner, not hand edits).

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/SKILL.md` (routes map
  ~line 176, context_loading ~line 58, catalog ~line 209, Phase 5
  ~line 365)
- `subroutines/apply/declined-import.md`, `subroutines/apply/execute-api-sequence.md`,
  `subroutines/api/resolve-target.md`, `subroutines/api/workspace-resolver.md` — the
  four internal procedures the new one calls; their contracts are unchanged
- `.claude/skills/arch-create-analytics-config/kit/templates/outputs.json.j2` — outputs.json shape
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` §Branch Artifact — `analytics-apply-branch.json` schema
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — the committed C1 test + the two assertion flips below
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (no other unit touches them):

- NEW `subroutines/apply/execute-run.md` — write it in the existing
  subroutine style (frontmatter `name`, `parent_skill`, `version: "1.0.0"`,
  `description`, `inputs.required`, `outputs_written`, `outputs`).
  `outputs_written` paths: `[deliverable_dir]/gtm-container-import.json`,
  `[deliverable_dir]/outputs.json`, `[deliverable_dir]/api-log.md`
  (declined arm writes the first and third; apply arm the second and
  third — mark conditionality in `description` text like
  `page-assembly-finalize.md` does).
  Body contract:
  - Step 0: read `{deliverable_dir}/analytics-apply-branch.json`
    (missing → `HALT: ANALYTICS_APPLY_BRANCH_MISSING` naming the path).
  - `decision == 'apply-elected'`:
    a. First check, before any credential/token/API step: load
       `{deliverable_dir}/gtm-desired-state.json` (missing/unparseable →
       `HALT: DESIRED_STATE_UNREADABLE` naming the path); compare
       `desired_state.measurement_id` to
       `branch.existing_targets.ga4_measurement_id`; unequal or
       null/empty artifact side → `HALT: DESIRED_STATE_MISMATCH:
       {deliverable_dir}/gtm-desired-state.json measurement_id
       {value} != analytics-apply-branch.json existing_targets.ga4_measurement_id
       {value}`.
    b. Run `api/resolve-target` with `mode` (handoff), `api_mode`
       (branch), `target_mode` (branch), and `existing_targets` public
       IDs (gtm_container_public_id, ga4_measurement_id, ga4_property_id)
       → `container_path`, `public_container_id`, `property_name`,
       `measurement_id`.
    c. Run `api/workspace-resolver` with `container_path`, `mode`,
       `api_mode` → `workspace_path`, `workspace_id`.
    d. Run `apply/execute-api-sequence` with `desired_state` (the loaded
       object), `workspace_path`, `container_path`, `property_name` →
       `created_resources`, `published_version`, `api_log`.
    e. Write `{deliverable_dir}/outputs.json` through
       `kit/templates/outputs.json.j2` (populate container, property,
       data_stream, workspace, version, created arrays, conversions) and
       append an apply note to `api-log.md`.
  - `decision == 'declined'`: run `apply/declined-import` inline with
    `deliverable_dir`, `analytics_config_path`, `project_slug`,
    `offer_slug`; zero API calls; it rebuilds desired state and
    serializes `gtm-container-import.json`.
  - Any other `decision` value → `HALT: BRANCH_DECISION_UNSUPPORTED:
    analytics-apply-branch.json decision {value}`.
  - Rerun note: `resolve-target`'s `ALREADY_CONFIGURED` guard and
    create-or-skip keep a partial-apply rerun on the same workspace.
- `SKILL.md`:
  - `routes.execute` → `[apply/execute-run]` (remove both old entries).
  - `context_loading.targets.subroutines`: add
    `apply/execute-run: {libraries: [libraries/goal-event-mapping.md]}`
    (its declined arm rebuilds via `_shared/mapping/goal-to-gtm`). Keep
    `apply/declined-import` mapped — it stays a callable step.
  - Subroutines catalog: insert a row for `apply/execute-run` (rows are
    sorted by id; it goes after `apply/execute-api-sequence`, before
    `apply/offer-import`) and reword the `apply/declined-import` row's
    `use when` to name `apply/execute-run` on the declined branch.
  - Phase 5 text (~line 363): replace the three `Execute:` lines so the
    execute route runs `subroutines/apply/execute-run.md`, which loads
    the branch artifact, applies the desired-state/branch check, then
    runs resolve-target → workspace-resolver → execute-api-sequence
    internally (declined branch runs declined-import inside the same
    procedure).
- `subroutines/apply/declined-import.md`: change only the `When to Use`
  bullet "Landing blueprint `analytics-apply-execute` phase, route
  `execute`, second entry" → it is called by `apply/execute-run` on the
  declined branch. Frontmatter unchanged (its `deliverable_dir` type is
  owned by leaf declared-type-binding; do not touch it).
- `.claude/hooks/tests/analytics-config-contracts.test.ts`: flip two
  existing assertions only —
  `expect(executeEntries.includes('apply/declined-import'))` →
  `expect(executeEntries).toEqual(['apply/execute-run'])` and move
  `apply/declined-import` into `FORBIDDEN_EXECUTE_TARGETS` (it is now
  called inside the procedure, not a route entry). Do not touch the new
  criterion-1 test.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerate with
  `bun .claude/hooks/tests/scan-context-loading.ts` (writes the file;
  do not hand-edit).

Prerequisite: none. A sibling plan unit (U3) writes the live runner later.

## 5. Do-not, reasons and exceptions

- Do NOT add `deliverable_dir`/`project_slug` to blueprint `inputs:` —
  the orchestrator supplies them at dispatch (plan D2).
- Do NOT edit `api/resolve-target.md`, `api/workspace-resolver.md`,
  `apply/execute-api-sequence.md` or their frontmatter inputs — internal
  procedures keep their real required fields; `target_mode` stays in
  `resolve-target` (preflight-inputs owns its retirement).
- Do NOT edit `declined-import.md` frontmatter or `verification-gates.json`
  — `declared-type-binding` owns those type declarations.
- Do NOT write or extend any test beyond the two flipped assertions
  named above; a wrong or red planned test is a mismatch back to A.
- Do NOT run `akrogon verify` or `checks` — A owns those.
- Do NOT edit the three website blueprints — owned by U2 in the same wave.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A.

Restated: scope and interfaces stay exactly as listed; any conflict is
evidence for a mismatch return, not a unilateral change.

## 6. Ordered steps

1. Read `SKILL.md`, `declined-import.md`, `execute-api-sequence.md`,
   `resolve-target.md`, `workspace-resolver.md`, `outputs.json.j2`,
   `kit/contracts.md` branch-artifact section. (AC2)
2. Write `subroutines/apply/execute-run.md` per section 4. (AC1, AC2)
3. Edit `SKILL.md`: route, context_loading, catalog row, Phase 5 text.
   (AC1)
4. Reword `declined-import.md` `When to Use` bullet only. (AC2)
5. Flip the two contract assertions; run
   `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`
   → green (AC3). If the criterion-1 case stays red with your files
   correct, return a mismatch, do not edit the test.
6. Run `bun .claude/hooks/tests/scan-context-loading.ts` (regenerates
   coverage) then `bun .claude/hooks/tests/scan-context-loading.ts --check`
   exits 0. (AC4)
7. Commit per section 8, return the report.

Advisory: ~6 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`
- `bun .claude/hooks/tests/scan-context-loading.ts` (regenerate) and
  `bun .claude/hooks/tests/scan-context-loading.ts --check`

## 8. Done-when, evidence and report

Green: both commands above exit 0; `git status` clean inside your
worktree after commit. Commit on your detached HEAD with message
`feat(execute-entry): one receiving procedure for the execute route`
and, because the commit changes an existing file matched by
`src/test-files.ts` (`analytics-config-contracts.test.ts`), a
`Test-Change:` trailer naming the exact path and what was flipped
(existing expectations changed to the single-entry route).
Return: commit ID + the four fill-in lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
