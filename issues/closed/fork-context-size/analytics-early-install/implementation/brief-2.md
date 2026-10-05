# Brief 2 — arch-create-analytics-config declined-import + gate (unit B)

## 1. Goal

The `execute` route writes a valid `gtm-container-import.json` on the declined GTM branch through one narrow written step, and gate `analytics-apply-output` requires and verifies that file on declined+gtm runs. Plan decisions D4, D5, D6, D10, D11; brief criteria 3, 4, 5.

## 2. Numbered acceptance criteria

1. `SKILL.md` `routes.execute` = `[apply/execute-api-sequence, apply/declined-import]`; `context_loading.targets.subroutines` gains `apply/declined-import: { libraries: [libraries/goal-event-mapping.md] }` (mirroring `planning/generate-desired-state`); the subroutine catalog gains a `apply/declined-import` row. Do NOT edit `context-loading-coverage.md` — a later unit regenerates it.
2. New `subroutines/apply/declined-import.md` (frontmatter shape copied from `apply/execute-api-sequence.md`; required inputs `deliverable_dir`, `analytics_config_path`, `project_slug`; optional `offer_slug`) that, in order:
   - Reads `{deliverable_dir}/analytics-apply-branch.json` (schema `analytics-apply-branch-v1`): `decision`, `existing_targets.gtm_container_public_id`, `existing_targets.ga4_measurement_id`.
   - Reads `analytics_config_path`: `container.type`, `goals[]`, Clarity (`analytics.clarity.enabled`, fallback `clarity.enabled`, plus `project_id`).
   - Ends the entry as not applicable and logs it when `decision !== "declined"` or `container.type !== "gtm"`.
   - Rebuilds `gtm-desired-state.json`: reads and executes `_shared/subroutines/mapping/goal-to-gtm.md` inline with `goals` + the branch `ga4_measurement_id` (same pointer convention as `subroutines/planning/generate-desired-state.md` Step 1), then applies that file's Steps 3-5 (trigger refs, `__TRIGGER_REF__` validation, `_metadata.import_requirements = {applicable: true, clarity_enabled, clarity_project_id?, public_id}`) with `mode: "apply"`, `decision: "declined"`, `project_slug` from the branch/handoff.
   - Runs the serializer exactly as `output/write-deliverables.md` Step 4 prescribes: `node .claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js --desired-state {deliverable_dir}/gtm-desired-state.json --output {deliverable_dir}/gtm-container-import.json`; propagate `MISSING_IMPORT_INPUT` naming missing fields.
   - Appends one no-API-call note to `{deliverable_dir}/api-log.md` (write the file if absent).
   - States the exclusions in the doc: no rerun of decision subroutines or credential election, no fetch-docs, no rewrite of `analytics-config.yaml`/`client-side-tracking.md`/`implementation-guide.md`, never writes `outputs.json`.
   - `kit/contracts.md`: update only if its text contradicts the new step (e.g. the row saying the import is written by serialize-gtm-import.js stays true; adjust wording naming `write-deliverables` Step 4 as the only producer if it says that).
3. `scripts/verify-analytics-apply.js` (`declined` branch): read `{deliverable_dir}/analytics-config.yaml` with `require('js-yaml')`; `container.type === 'gtm'` requires `gtm-container-import.json` to exist and runs `node verify-gtm-import.js --deliverable-dir <d>` via `spawnSync(process.execPath, ...)`, propagating its exit; `ga4-direct` (or missing `container.type` treated as gtm) — missing config file on declined fails with `GTM_IMPORT_CONFIG_MISSING`. `offer-import` and `apply-elected` branches unchanged.
4. `verification-gates.json`: remove the `gtm-container-import` gate entry (it is redundant once analytics-apply-output runs verify-gtm-import.js); keep `analytics-apply-output` and `offer-import-verify` entries.
5. `scripts/fixtures/analytics-apply/`: new `declined-gtm-import-pass` (copy `scripts/fixtures/gtm-import/structural-pass/` whole — it already carries branch `decision: declined`, config `gtm`, desired state and the serializer-emitted import file); new `declined-gtm-missing-import-fail` (same minus `gtm-container-import.json`); `declined-pass` gains `analytics-config.yaml` with `container.type: ga4-direct`. Update the `--self-test` case list: `['declined-gtm-import-pass', 0]`, `['declined-gtm-missing-import-fail', 1]`; `declined-pass` stays expected 0.
6. New `test/declined-import.test.ts` (bun:test, pattern after `test/selftest-aggregation.test.ts`): fixture folder `test/fixtures/declined-import/` holds `analytics-config.yaml` variants (small `goals[]` list — `form_submission` is enough — Clarity disabled and enabled-with-project_id) and `analytics-apply-branch.json` (declined, `existing_targets.gtm_container_public_id: "GTM-TEST1234"`, `ga4_measurement_id: "G-TEST5678"`). For each variant the test performs the step's documented regeneration in code (build `gtm-desired-state.json` from config goals through the same mapping the doc names — mirror the minimal subset like `run-fixtures.ts` mirrors analyze-requirements — then Steps 3-5), runs the real `serialize-gtm-import.js`, then `verify-gtm-import.js` on the temp dir, asserting exit 0 plus: `exportFormatVersion` envelope, `containerVersion.container.publicId === "GTM-TEST1234"`, `measurementId` parameters contain `G-TEST5678`, zero `__PENDING` substrings in the file. A missing-`ga4_measurement_id` branch fixture asserts the serializer exits non-zero, names `MISSING_IMPORT_INPUT`, and leaves no output file. An enabled-Clarity variant asserts the Clarity tag/Constant survive with the populated project id. Type the test per hooks test style; `bun test ./.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` must pass (run it once yourself to confirm).

## 3. Read-first

- `.claude/skills/arch-create-analytics-config/SKILL.md` (routes :171-180, context targets :49-66, catalog ~205-220)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (integrations keys :118-120, branch artifact fields :260-279)
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` (goal-to-gtm invoke :46-60, Steps 3-5 :76-146, `import_requirements` :113-146)
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` (Step 4 :79-93)
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`, `verify-gtm-import.js` tail (self-test + spawn patterns ~1083-1185), `fixtures/analytics-apply/`, `fixtures/gtm-import/structural-pass/`
- `.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts` (test pattern), `kit/contracts.md:315`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): `.claude/skills/arch-create-analytics-config/**`.

Interfaces (existing, do not create):
- `analytics-apply-branch.json`: `{ decision, mode, api_mode, existing_targets: { gtm_container_public_id, ga4_measurement_id, ga4_property_id } }`.
- `serialize-gtm-import.js`: refuses missing `measurement_id`/`public_id`/enabled-Clarity `clarity_project_id` with `MISSING_IMPORT_INPUT` and removes any prior output.
- `verify-gtm-import.js --deliverable-dir` exit codes 0/1; reads branch+config+desired-state+import itself.
- `js-yaml` is already a dependency (used by `verify-gtm-import.js`).

Lands in wave 1; no prerequisites; sibling unit edits `.claude/skills/dev-build-astro/**` only. Shared test resource: none.

## 5. Do-not

- Do not touch `dev-build-astro`, blueprints, `.claude/hooks/**`, `context-loading-coverage.md`, or `skill-dependencies.yaml` — other units/regeneration own those.
- Do not edit `execute-api-sequence.md`, `write-deliverables.md`, `generate-desired-state.md`, `check-credentials.md` bodies beyond what the criteria name; do not change the `gtm-desired-state.json.j2` template or `goal-to-gtm.md`.
- Do not rerun or reference decision subroutines, `api/fetch-docs`, or `outputs.json` in the new step.
- Do not add fixtures under `issues/`; leaf artifacts live in the leaf folder, code lives in the worktree.
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief from me authorizing it.

## 6. Ordered steps

1. `subroutines/apply/declined-import.md` new doc per criterion 2 (acceptance: file exists, frontmatter inputs declared, all exclusion sentences present).
2. `SKILL.md`: route list, context target, catalog row (criterion 1).
3. `verify-analytics-apply.js` declined-branch change (criterion 3).
4. `verification-gates.json`: remove the `gtm-container-import` entry (criterion 4).
5. Fixtures + self-test list (criterion 5).
6. `test/declined-import.test.ts` + `test/fixtures/declined-import/` (criterion 6); run it once.
7. `kit/contracts.md` drift check.
8. Run the changed-tests command below; commit one commit.

Advisory size: ~9 files, under 45 turns.

## 7. Commands

```
AKROGON_BASE=e3b3d39b425db79e46ac39ae9f2be6ec26b20e12 bun run hooks:parity && bun run contracts:verify
```

(run inside your worktree; deps already installed)

## 8. Done-when

All criteria observable in the diff; your new test and the changed-tests command exit 0; one commit on detached HEAD. If a new commit changes an existing file matched by `.claude/workflow/scripts/src/test-files.ts` (or wherever that path rule lives — locate it), end the commit message with `Test-Change: <exact path> <reason>` trailer lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
