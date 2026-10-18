# Report: phase-capture

## Changed files and reasons

- `.claude/workflow/scripts/lib/phase-capture.ts` (new): `captureStage` builds a stage's handoff from the real `handoff-resolver.ts draft` CLI inside the consumer, stages recorded upstream artifacts (`stageArtifacts`, `<consumer>` token substitution), applies recorded operator values via `--overlay`, and launches through `launchSkillSession` only when `report.status === 'RESOLVED'`. Generic capture helpers moved here from `capture-shared.ts` so both live in one place.
- `.claude/workflow/scripts/lib/session-trace.ts`: `runSession` now persists the raw claude result JSON to `<consumer>/.temp/hook-capture/result-<session_id>.json`. Root cause of a real defect found mid-implement: stdout went to a temp file in 40ebcc105, so the `Bun.spawn` stdout-tee captured nothing and `claude-result.json`/`total_cost_usd` came out empty.
- `scripts/capture-shared.ts`: re-exports the moved helpers (`export * from phase-capture`); keeps driver-name-prefixed `fail`/`log`/`CaptureError`, replay-test strip list, `runSession`, `recordSession`, cleanup helpers. `runSession` reads the new durable result file (`claudeResultFor`) instead of the dead tee.
- `scripts/capture-landing.ts`: migrated onto `captureStage`; dropped `researchHandoff`/`writerHandoff`/`verifyHandoff`/`sessionSpecs` literals. Cases `research` and `prep-missing` added. Stopped stages record `draft-report.json`, `operator-values.json`, `stop.json`; `meta.json` gains `blueprint`, per-session `phase` + `operator_values`, and `stopped` for early ends; `wireframe_path_note` dropped from new metas.
- `scripts/operator-values/<case>/<stage>.json` (10 files): committed `UserOverlay` records, `{date}`/`{case}` placeholders expanded at run. No `copy-prep` file names `wireframe_path` (no producer on this base; `landing-copy-sequence` owns the fix).
- `landing/prep-missing/`: recorded durable MISSING stop (no session).
- `landing/research/`: recorded real `write-research-voc` session through the resolver draft.
- `capture-landing.ts` doc header rewritten for the new machinery.

## Refresh

Rebased `phase-capture` onto `origin/main` (`bfa6c4fbb` → `4df23a318`), no conflicts; `AKROGON_BASE` = `4df23a318952ac59dec0a1922c55e7e4eec6666c`. Base and committed head: `4df23a318` → `d3d52634788dcc7ba5a2b62a0c2bc6ffe332cfe7`.

## Commands and results

- `bun test ./.claude/hooks/tests/phase-capture.test.ts` — 3 pass. `check phase-capture-machinery: 0` (latest run on rebased head).
- `bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts` — 7 pass. `check capture-failure-layouts: 0`.
- `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` — 3 pass. `check capture-failure-mode: 0` (after the `PARENT` binding fix; earlier red was leaf-caused).
- `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` — 135 pass. `check client-voice-spine: 0`.
- `bun test --isolate landing-writer-voice, landing-writer-context, local-area-facts` — 18 pass. `check landing-writer-tests: 0`.
- `bun run hooks:typecheck` — clean.
- `capture-landing.ts --case prep-missing` — `check capture-prep-missing: 0`; recorded `draft-report.json` MISSING on `wireframe_path`, no session (180 ms).
- `capture-landing.ts --case research` — `check capture-research: 0`; real session 371 s wall, `$1.48`; meta carries `capture_command`, `source_revision`, `recorded_at`, `session_id`, `blueprint`, `phase`, `operator_values`.
- `akrogon verify` — `verify leaf d3d52634788dcc7ba5a2b62a0c2bc6ffe332cfe7: green` (`cheap` receipt 0).

## Done-criteria

1. Research phase drafts through the resolver and records a real session — proven by `landing/research/` (meta + `draft-report.json` RESOLVED + session/transcript/captures). ✅
2. MISSING/AMBIGUOUS stops before launch naming fields — proven by `landing/prep-missing/` (`wireframe_path` named, no `session.json`) and the two machinery cases. ✅
3. Required keys only from draft or operator values — proven by the provenance assertions in `phase-capture.test.ts` and recorded `draft-report.json`/`operator-values.json` per stage. ✅
4. Existing landing recordings and replays keep results — `landing/happy` untouched; `client-voice-spine` + `landing-writer-*` + `capture-failure-*` green. ✅

## check.fix repairs (review-B F1, F2)

- **F1 (durable omitted-operator-value case):** new case `prep-omitted-value` (`capture-landing.ts` CASES/CASE_PIN/staging branches + `operator-values/prep-omitted-value/copy-prep.json`, a `prep-missing` copy minus `cta_goal`), commits `8fe96fe55` + `961c33add`. `check capture-prep-omitted-value: 0` recorded `landing/prep-omitted-value/`: `draft-report.json` MISSING naming `cta_goal` (and the historical `wireframe_path`), `stop.json`, `operator-values.json`, no session; `landing/prep-missing/` preserved. The omitted-value stop is durable beyond the producer fix.
- **F2 (behavioral deliberate-break):** `check deliberate-break-red-2: 1` — while `captureStage` returned `status: 'resolved'` for a stopped draft, `phase-capture.test.ts` failed on assertions (`Expected "stopped", Received "resolved"`, 2 fail / 1 pass); restored, `check deliberate-break-green: 0` (3 pass) on the committed code. An earlier gate inversion (`check deliberate-break-red: 1`) is also kept; its failures were thrown `CaptureError`s rather than assertions, so it is not the cited evidence.
- Reruns after the driver edit: `check fix-rerun: 0` (phase-capture + capture-failure-layouts + capture-failure-mode, 13 pass); `check cheap: 0`; `verify leaf 961c33adde8eb77883b240b9ea46b8056c7413f7: green`.

## Known limitations

- `happy`, `stop`, `neutral`, `no-voc`, `no-voc-approved` are not re-run on this base: their `copy-prep` drafts stop MISSING on `wireframe_path` until `landing-copy-sequence`/`receiving-contract-draft` land; their overlay files exist for those re-captures.
- `capture-research.ts` carries its own stdout-tee copy (`claude-result.json` will be empty there); not migrated, per design exclusion of sibling capture drivers.
- Handoff `id`s are resolver UUIDs and `verified_inputs` no longer appears (ignored by admission per `handoff-schema.md:176`).

## Unverified criteria

None.
