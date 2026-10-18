# Brief 7 — U7: landing composition capture driver (wave 3)

Worktree: /home/ivan/.akrogon/worktrees/framework/landing-composition-u7 (detached at leaf HEAD)

## 1. Goal

Plan D8: `capture-landing-composition.ts` records the real three-stage landing composition walk into `recordings/landing/` so the replay describe in `composition-spine.test.ts` (the `landing recording` block, already in the tree) goes green. Done-criterion 2.

You write the driver only; A runs the live capture afterward.

## 2. Acceptance criteria

- New file `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts`, runnable as `bun <script>` with optional `--evidence-root`.
- It records `recordings/landing/{meta.json, prep/, compose/, finalize/}` satisfying every assertion in `composition-spine.test.ts:1510-1570`:
  - `meta.json`: `consumed_copy_recording: 'client-voice-spine/landing/happy'`, `blueprint: 'landing-pages/advertising-landing-page'`, `workspace: 'landing-pages'` (plus the sibling-style `capture_command`, `source_revision`, `recorded_at`, `claude_version`, `sessions[]`).
  - `prep/draft-report.json` status RESOLVED; `prep/output/plan.yaml` with `custom_pages.pages: [{slug:'landing-page', url:'/offer-a', content_file:'landing-page.md'}]`, `template_types.count: 0`, `secondary_pages.pages` = `[disclaimer, privacy-policy]`.
  - `compose/output/custom/landing-page.json` with `page: '/offer-a'`, `$schema: 'composition-v1'`, non-empty `sections`.
  - `finalize/draft-report.json` RESOLVED, `inputs.landing_copy_path` set, `ia_path` absent; `finalize/output/_composition-notes.md` (Family Assignment YES, Candidate Bindings YES, action checks YES), `_vocabulary-manifest.json`.
  - `prep/`, `compose/`, `finalize/` each hold `session.json` + `transcript-child.jsonl` + `captures/` the existing `loadSession`/`transcriptEntries`/`checkChildTier` replay helpers consume — one dispatch each at `design-create-compositions` / `design-compose-batch` / `design-create-compositions`.
- Consumer seeding: `TARGET = { workspace: 'landing-pages', blueprint: 'advertising-landing-page', bindings: { offer_slug: 'offer-a' } }`, `PROJECT = 'offer-a'`; strip the `composition-spine` fixture dir and its test from the consumer (STRIP pattern from `capture-finalize.ts`).
- Prep stage (`captureStage`, phase `composition-maps-prep`): stageArtifacts — `client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/` → `.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/offer-a/` (copy dir contents, incl. `prep/`); `declared-surfaces/recordings/components/output/component-library/_component-map.json` → `.spec/workspaces/landing-pages/deliverables/design/components/offer-a/_component-map.json` (verify the real filename under `declared-surfaces/recordings/`; if the map lives at a different path use it and note it). Overlay: objective, `inputs.output_path: '/.spec/workspaces/landing-pages/deliverables/design/compositions/offer-a/'`, `outputs: {deliverable_dir, log_path}`; pre-create the output_path dir (overlay path check).
- Compose stage: NOT `captureStage` — the batch handoff is authored by `batch-lane create`, never the resolver. Run `bun .claude/skills/_shared/scripts/batch-lane.ts create <consumer>/<out_dir>/manifest.yaml <consumer>/<out_dir>/_batch-assignments.yaml <consumer>/<handoff_dir> <id-prefix> 1 <objective-file> <log-dir> composition-maps design-compose-batch`, then for the emitted handoff JSON: `validateHandoff(consumer,'design-compose-batch',handoffRel)`, `seedHookState`, `releaseSessionLease`, `launchSkillSession`, `checkChildTier` — mirror `capture-landing.ts`'s `runDirectStage` flow minus its resolver draft. Then `batch-lane sync` per the website prep doc's sync step (find it in `batch-lane.ts` usage/comments). One dispatch expected; more than one `work.items` item means the planner wrote extra units — that is a driver-visible defect to record as a failure, not a session to replay.
- Finalize stage (`captureStage`, phase `composition-maps-finalize`): stage `declared-surfaces/recordings/design-system/output/tokens.yaml` → `.spec/workspaces/landing-pages/deliverables/design/systems/offer-a/tokens.yaml`; same overlay shape as `capture-finalize.ts` minus `component_root` (the staged map is all `needs-creation`; bind nothing).
- Driver halts (`fail(...)`) naming the stage when a draft is not RESOLVED, a session dispatches the wrong skill, plan.yaml/manifest/composition files are absent after their stage, or `_composition-notes.md` lacks the three YES lines — the recording is evidence, not decoration. On failure it keeps partial evidence under `<evidence-root>/failure-*` like `capture-landing.ts`.
- `meta.json` written last; the recording tree lands under `recordings/landing/` regardless of where the consumer lived.

## 3. Read-first

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts` — the closest driver (copy its imports, `record`, `writeJson`, `writeStopped` shapes).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` — `runDirectStage` (no-draft session launch), `TARGET.bindings`, landing seeding, cleanup/absence check.
- `.claude/workflow/scripts/lib/phase-capture.ts` — `captureStage`, `StageSpec`, `CaptureTarget.bindings`.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `create`/`sync` usage comments at the top of file.
- `.claude/hooks/tests/composition-spine.test.ts:1510-1570` — the exact assertions.
- `declared-surfaces/recordings/` — verify actual map/tokens paths.
- `ponytail.md` at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md.

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` (new file only).

- Reuse `capture-shared.ts` helpers (imported from `../../client-voice-spine/scripts/capture-shared` like capture-finalize does); add nothing to phase-capture.ts.
- The compose session needs `session.json`/`transcript-child.jsonl`/`captures/` recorded the same way `capture-finalize.ts`'s `writeRecording` does — factor that copy per stage dir, do not refactor the shared lib.

## 5. Do-not

- Do not run the live capture (A does; no `claude` sessions from the worker).
- Do not edit tests, helpers, or any other file.
- Do not invent a `batch-lane` flag — use the usage comment's argv shape.
- Mismatch path: return a mismatch with evidence to the plan author; the exception is a revised brief from A.

## 6. Ordered steps

1. Verify staged-source paths exist (`client-voice-spine/landing/happy/...landing-page-copy/month-end-close-review/`, `declared-surfaces/recordings/**/_component-map.json`, `declared-surfaces/recordings/**/tokens.yaml`).
2. Driver skeleton: imports, TARGET, STRIP, seed, cleanup, `main` (AC1, AC5).
3. Prep spec + `captureStage` + record (AC3, AC2 prep asserts).
4. Compose flow (AC4).
5. Finalize spec + record + meta (AC6, AC7).
6. `bunx tsc --noEmit --strict` the file (or `bun run hooks:typecheck` scope that covers fixtures); dry-check `bun <script> --help`-style usage exit.

Advisory: 1 file (~350 lines), under 20 turns.

## 7. Commands

- The repo's hooks typecheck on the new file.
- `bun test ./.claude/hooks/tests/composition-spine.test.ts` — the landing describe stays red until A's recording; everything else must stay green.

## 8. Done-when / report

Driver compiles, stages the right paths, and its failure modes name the stage. Commit with a `feat(landing-composition):`-style message.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
