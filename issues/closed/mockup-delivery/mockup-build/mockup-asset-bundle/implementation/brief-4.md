# Brief U4: record the criterion-1 mockup walk (real run + Playwright escape proof)

## 1. Goal

Plan D7 + brief done-criteria 1 and 8: write `.claude/workflow/scripts/record-mockup-bundle.ts` and `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs`, then run them once for real against the trusted consumer to produce committed recordings under `.claude/hooks/tests/fixtures/mockup-bundle/recordings/`.

The walk: a blueprint variant-mockup flow (two designs) — `mockups-prep` (`design-create-mockup`, route `variant-planner`), batch-lane `create` + `fit`, two `design-variant-batch` dispatches, `mockups-finalize` (`design-create-mockup`, route `variant-finalize`) — producing two delivery folders under one output dir. Each session launches with `launchSkillSession`, `skipPermissions: false`, `--allowedTools Skill`, Sonnet 5.5 medium (`LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'medium' }`), against the trusted consumer built by `createAcceptanceConsumer` (CONSUMER_ROOT).

## 2. Numbered acceptance criteria

- AC1 (criterion 1): Playwright spec loads each produced delivery folder's HTML twice — served at the review root and served at `/<slug>/<design>/` — and asserts every request for a photo resolves with 200 inside the folder and no request escapes it (exclude `/favicon.ico` 404s). The spec is consumer-local Playwright, headless chromium, `trace: on`, `video` off, reusing `serveStatic` from `.claude/skills/_shared/libraries/static-http.mjs`.
- AC2: committed recording layout mirrors `record-composition-spine.ts` output: `recordings/<stage>/session.json` (argv, cwd, session_id, dispatches, tier_check) + `transcript.jsonl` + hook-capture copies + `artifacts/` (handoffs, emitted variant files, assignments, manifest, batch-assignments, provenance.json); a top `README.md` names model, date, source revision, and the capture command.
- AC3: after each dispatch the recorder runs `checkChildTier` via the observed-pin idiom in `record-composition-spine.ts` (`tierCheck`) and fails the run on a tier mismatch; committed `session.json` carries the verdict.
- AC4: the recorder asserts the builder/assembler property inline: emitted variant HTML references only `assets/…` relative URLs for photos (a `../` escape or root-absolute/`http` photo ref fails the recording), `assets/provenance.json` exists and covers the staged files, and no `design-variant-batch` transcript shows a `Write` tool call to a binary-extension path (scan the transcript JSONL for tool_use `Write`/`Edit` entries and check `file_path` extensions against `integrations/lens/mockup-types.ts` keys minus `.html .css .js .mjs .json .vtt`, plus `.svg`).
- AC5: `--no-rebuild` flag reuses the existing consumer for reruns; a foreign-wipe guard like `record-composition-spine.ts`'s (`foreignWipe()`, `ForeignWipeError`, `MAX_FOREIGN_WIPE_RETRIES`) is carried over.
- AC6: runs to completion on this machine with `claude -p` (`skipPermissions:false`) — the recording actually lands on disk, not just compiles.

## 3. Read-first list

- `.claude/workflow/scripts/record-composition-spine.ts` — copy its skeleton wholesale: `seedSpec`, `materializeLiveFixture`, `setWorkspacePhase`, `resetSessionState`, `foreignWipe`, `tierCheck`, `copyTranscript`, `copyCapture`, `runBatchDispatches`, `plannerMeta`, `runFit`, `runCreate`, `main` with `--no-rebuild`.
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`), `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`).
- `.claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs` — env-contract + `serveStatic` + watch() idiom to copy.
- `.claude/skills/design-create-mockup/SKILL.md` (:145 routes `variant-planner`/`variant-finalize`, inputs :25-70), `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` (required inputs, manifest/batch writes, new Step 10.5 staging), `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` (inputs `assignments_path`, `output_path`, `master_handoff_path`).
- `.claude/workspaces/website/blueprints/local-business-website.md` phases table (:60-100) — phase names `mockups-prep`, `mockups`, `mockups-finalize` for `setWorkspacePhase`.
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (`runPhotoIntake`) and `.claude/hooks/tests/media-intake-spine.test.ts` (sharp-generated fixtures idiom).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New files:

- `.claude/workflow/scripts/record-mockup-bundle.ts` — orchestrates: rebuild consumer (`createAcceptanceConsumer({...})` unless `--no-rebuild`); seed `.spec` (mirror `seedSpec`, workspace `mockup`, blueprint `local-business-website`); seed minimal inputs under a scratch dir: `design-system/tokens.yaml` (minimal but real tokens incl. `primitive.typography.client_fonts` empty client fonts is fine if the schema allows), `content/*.md` (two short pages of real prose), `ia/ia.md`, `brand/` logo; seed `.spec/shared/business/media/photos/` with two sharp-generated photos + one `logo.svg` or `logo.png` under a `logos/` segment (check `isLogoPath`); run `runPhotoIntake(CONSUMER)`; write the prep handoff (mode `blueprint`, skill `design-create-mockup`, route `variant-planner`, phase `mockups-prep`, scope `prep`, `variant_count: 2`, `media_path: '/.spec/shared/business/media/web/photos/'`, `brand_assets_path`, `output_path` = the mockups dir, `master_handoff_path` is `$ARGUMENTS` semantics — pass the handoff's own path); `launchSkillSession` it; then `runFit` + `runCreate` against the planner's `manifest.yaml`/`_batch-assignments.yaml` with skill `design-variant-batch`; dispatch each emitted handoff; then the finalize handoff (route `variant-finalize`, phase `mockups-finalize`, inputs `assignments_path` → `<output>/_variant-assignments.yaml` or whatever the planner actually writes, `output_path`, `master_handoff_path`); then run the Playwright spec via `Bun.spawnSync(['npx','playwright','test', spec, '--trace=on', '--output=<evidence>'], {env: {...process.env, MOCKUP_BUNDLE_WALK_JSON, MOCKUP_BUNDLE_PROOF_DIR}})`; write recordings + README under `fixtures/mockup-bundle/recordings/` LAST (after the walk, so a clean-tree check stays true if you adopt that ordering — note: `createAcceptanceConsumer` requires a clean worktree, so the recordings are written after the consumer exists).
- `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs` — env contract `MOCKUP_BUNDLE_WALK_JSON` = `{ folders: [{name, dir_abs}], prefix: '/<slug>/<design>/' }`: for each folder, serve `dir_abs`'s PARENT at root (folder name in URL) and serve a staging root containing `<slug>/<design>/<folder>`; assert page loads, every `request` to a photo/asset URL resolves inside the folder (status 200), no request escapes the folder (tolerate only `/favicon.ico` 404), and `assets/provenance.json` parses with every `files[]` entry's sha256 matching the delivered bytes.
- `.claude/hooks/tests/fixtures/mockup-bundle/README.md` — capture metadata; `recordings/<stage>/` tree.

Do NOT add a package.json script — the record script invokes playwright directly.

## 5. Do-not, reasons and exceptions

- Do not hand-patch transcripts or HTML after capture: recordings are evidence; a failed walk is fixed at the source and re-recorded.
- Do not relax the checkChildTier or allowedTools contract: the trusted-consumer proof depends on it.
- Do not create a new consumer path or write the trust store: `createAcceptanceConsumer` + CONSUMER_ROOT only.
- Do not run the optimizer inside the skill session by hand-editing the pool afterward: prep's staging call must produce the bundle.
- Do not add the Playwright run to `bun run hooks:selftest`: the spec runs at recording time; selftest replays the committed log.
- Budget: each `claude -p` dispatch can run minutes; total walk may take 15-40 min. Run long commands in the background and poll the log rather than blocking tool calls. If a dispatch fails on infrastructure (not instruction content), retry once after `resetSessionState`.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Restated: recordings stay honest, trust boundaries stay put, long runs are managed not abandoned, disputes return as mismatch.

## 6. Ordered steps

1. Write `record-mockup-bundle.ts` + `mockup-bundle.spec.mjs` (advisory: ~2 files).
2. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` then build the consumer (`createAcceptanceConsumer` needs a clean worktree — run it before committing nothing or after; simplest: run the record script first, commit code + recordings together).
3. Run `bun .claude/workflow/scripts/record-mockup-bundle.ts` (background, poll log). If the walk fails on a doc gap (e.g., planner needs an input you didn't seed), fix the seed, not the skill.
4. Verify committed artifacts per AC2–AC4, run the spec's replay assertions once more manually, run the §7 commands.
5. Commit on detached HEAD (`test: record mockup bundle walk with prefix escape proof`).

Advisory size: about 3-4 files plus recordings, under 40 turns.

## 7. Commands

- Targeted: `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` (regression only — the staging module the walk exercises)
- Changed tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'` with `AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5`

## 8. Done-when, evidence and report

`fixtures/mockup-bundle/recordings/` holds session.json + transcripts + captures + artifacts for prep, both builder dispatches, and finalize; the spec's request log shows zero escapes at both mount points; README names model/date/revision/command; §7 commands exit 0; one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
