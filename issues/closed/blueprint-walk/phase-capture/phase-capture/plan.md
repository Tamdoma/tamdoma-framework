# Plan: phase-capture

## Decisions

- D1 (location, answers "where the shared entry lives"): new module `.claude/workflow/scripts/lib/phase-capture.ts`, beside `session-trace.ts` (`launchSkillSession`). Fixture drivers import it via the same `workflow/scripts/lib` path they already use, so no cross-fixture relative path exists. Helpers that are generic and currently duplicated between `capture-shared.ts` and `capture-landing.ts` move there and `capture-shared.ts` re-exports them so all existing drivers and `capture-failure-*.test.ts` imports keep working: `writeSpecRoots`, `writeWorkspaceState`, `blueprintPhases`, `seedHookState`, `releaseSessionLease`, `validateHandoff`, `captureClaudeStdout`, `copyReplacing`, `CONSUMER_TOKEN`, `record`, `restore`, `frontmatterFile`, `declaredPin`, `readTranscript`, `spawnBun`/`runBun`, `writeJson`/`writeText`, `abs`, `today`.
- D2 (answers "how operator values enter the draft"): the entry takes the case's expanded `UserOverlay` object, writes it to a per-stage `.temp/` JSON in the consumer, and spawns the real CLI `bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill> --mode blueprint --blueprint <bp> --phase <phase> --workspace <ws> --project <p> --overlay <file>` in the consumer (`cwd=consumer.root`, `env=consumer.env`). The resolver's own paths (existing handoff, blueprint phase `inputs:`, `skill-dependencies.yaml` canonical paths) resolve first-class; operator values carry only what a run-time operator would supply (objective, route, free-text inputs, handoff paths, outputs). `--existing-handoff`/`--delta-scope`/`--state` unused.
- D3 (answers "how upstream recorded artifacts are staged"): `StageSpec.stageArtifacts: {from: <abs path>, to: <consumer-rel>}[]` copies into the consumer before the draft via `copyReplacing` with `<consumer>` → `consumer.root` substitution, so a recorded file's stored token resolves to the live consumer. Case setup (business folder, campaign brief, workspace reset) stays driver-owned in `resetCase`.
- D4 (launch gate): launch only when `report.status === 'RESOLVED'` (design: AMBIGUOUS ranks before MISSING, so "not MISSING" is wrong). On MISSING or AMBIGUOUS the stage stops: no handoff file is written, no session starts; the driver records `draft-report.json`, `operator-values.json` and `stop.json` under the stage dir and `stopped` in `meta.json`.
- D5 (answers "which ask-user values the happy case records"): committed `UserOverlay` JSON files under `scripts/operator-values/<case>/<stage>.json` with `{date}`/`{project}`/`{case}`/`{workspace}`/`{business}`/`{ws_rel}`/`{handoff_dir}` placeholders expanded at run time. Research carries `objective`, `route`, `outputs` only (`business_data_path` resolves via `canonical_paths`, `shared_business_mode: exact`). copy-prep/copy-execution carry `objective`, `route`, the four campaign inputs, `output_path`, `outputs`, plus per-case approval inputs (`neutral_draft_approval`, `no_customer_words_approval`); no case may name `wireframe_path` (on this base it has no producer or canonical path, so it is exactly the MISSING field; `landing-copy-sequence` owns the real fix). copy-verify carries `objective`, `route`, `phase_handoff_path`, `previous_phase_handoff_path`, `proper_noun_evidence_path` and `outputs.log_path` (`business_data_path` resolves canonically).
- D6 (recording layout): stage dirs gain `draft-report.json` (the full resolver report) and `operator-values.json` (the expanded overlay used). `meta.json` adds `blueprint`, per-session `phase`, and `stopped: {phase, status, unresolved_fields}` when a stage stops early; `wireframe_path_note` is dropped from new metas. `landing/happy` recordings are not touched by this leaf.
- D7 (state before draft): `captureStage` idempotently calls `writeSpecRoots` + `writeWorkspaceState` (extended with `bindings` writing `blueprint_bindings`) for the stage's phase before the resolver runs, because `loadEffectiveBlueprintContext`/`readEffectivePhaseSnapshot` draft from on-disk workspace state and `project_binding: offer_slug` resolves from `blueprint_bindings`.
- D8 (scope): `capture-landing.ts` migrates onto `captureStage` and drops its hand-built `researchHandoff`/`writerHandoff`/`verifyHandoff`/`sessionSpecs` literals. `capture-research.ts`, `capture-website.ts`, `capture-verify.ts`, `capture-review.ts`, `capture-local.ts`, `capture-stage-4-pitch.ts` are not migrated in this leaf (design exclusion: existing capture scripts keep working). The website `composition-maps-prep`/`composition-maps-finalize` phases pass through the same `captureStage` signature, satisfying the "website composition phase by name" requirement without touching `capture-website.ts`.
- D9 (cases): add `research` (one stage, `info-gathering-research`) and `prep-missing` (one stage, `copy-prep`, seeds `.spec/shared/business/voc/research.md` from `landing/happy/01-research/research-after.md` via `stageArtifacts`) to `capture-landing.ts`. The happy/stop/neutral/no-voc case definitions keep their stage lists but are not re-run here; their overlay files exist for the consumer leaves that land producer fixes. Handoff IDs become resolver UUIDs and `verified_inputs` disappears (ignored by admission, `handoff-schema.md:176`); both are noted, not restored.
- D10 (fallback shape note for review): brief's "existing session launcher and consumer" means `launchSkillSession` + `createReplayConsumer`, unchanged.

## Read-first

- `.claude/hooks/infrastructure/handoff-resolver.ts` (draft, report statuses `:1033`, CLI `:1149`, overlay `validateUserOverlayShape` `:600`, missing/ambiguous `:933`+)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `ReplayConsumer.env`)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (shared helpers to move)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` (driver to migrate)
- `.claude/workflow/skill-dependencies.yaml` (`business_data_path`, `voc_research_path` canonical entries)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (phase names, `project_binding: offer_slug`)
- `.claude/hooks/validation/validate-handoff-schema.ts` (`getRequiredOutputKeys`)
- `.claude/hooks/tests/capture-failure-layouts.test.ts` (driver export surface that must keep compiling)

## Interfaces

```ts
// .claude/workflow/scripts/lib/phase-capture.ts
export interface CaptureTarget { workspace: string; blueprint: string; bindings?: Record<string, string> }
export interface StagedArtifact { from: string; to: string }            // from abs, to consumer-rel
export interface StageSpec {
  label: string; skill: string; phase: string; project?: string;
  handoffRel: string; operatorValues: UserOverlay; stageArtifacts: StagedArtifact[];
}
export interface CaptureStageResult {
  status: 'resolved' | 'stopped';
  report: ResolverReport;
  session?: SessionOutcome-ish;   // dispatch/cost/wall/claude_result as capture-shared's SessionOutcome
}
export function captureStage(
  consumer: ReplayConsumer, target: CaptureTarget, spec: StageSpec,
  deps?: { launch?: typeof launchSkillSession; draft?: (report input) => ResolverReport },
): CaptureStageResult;
```

`captureStage` order: `writeSpecRoots`/`writeWorkspaceState` (with `bindings`) → `stageArtifacts` copies → write expanded overlay JSON under `.temp/` → resolver subprocess → gate → write `draft_handoff` to `handoffRel` → `validateHandoff` → `seedHookState` → `releaseSessionLease` → prompt `Invoke the Skill tool with skill "<skill>" and args "/<handoffRel>". Then stop.` → launch → one-dispatch + `checkChildTier` assertions → return.

## Checklist (waves; serial-solo: each wave holds one unit)

### Wave 1 — U1: `phase-capture.ts` entry + helper move

Owns: `.claude/workflow/scripts/lib/phase-capture.ts` (new), `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (moved symbols re-exported), `.claude/hooks/tests/phase-capture.test.ts` (committed, green after this unit).

Criteria: the three machinery tests pass against the real resolver subprocess; `bun run hooks:typecheck` clean; existing `capture-shared` consumers still typecheck.

### Wave 2 — U2: migrate `capture-landing.ts` + operator-values files + stop recording

Owns: `capture-landing.ts`, new `scripts/operator-values/{research,prep-missing,happy,stop,neutral,no-voc,no-voc-approved}/*.json`, `capture-failure-layouts.test.ts` compatibility (kept exports `failureDir`, `writeRecording`).

Depends on U1 (the entry). Criteria: stages run through `captureStage` only; no hand-built required inputs remain; `draft-report.json`/`operator-values.json`/`stop.json` recorded; `bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts` and `./.claude/hooks/tests/capture-failure-mode.test.ts` stay green.

### Wave 3 — U3: record `landing/research` (live session) and `landing/prep-missing` (MISSING stop)

Owns: `landing/research/` and `landing/prep-missing/` recording dirs.

Depends on U2. Criteria: `--case research` produces meta (command, revision, date, session_id, blueprint, phase, operator values rel) + session evidence; `--case prep-missing` produces a stop recording naming `wireframe_path` MISSING and no `session.json`.

## Acceptance criteria → tests/evidence

Brief criterion 1 (research phase captures a real session through the resolver with full meta):
- Observation boundary: the recorded `landing/research/meta.json` + `01-research/` files.
- Before/after: before — no `landing/research` dir; after — meta carries `capture_command`, `source_revision`, `recorded_at`, `session_id` (via `sessions[0]`), `blueprint`, `phase`, `operator_values`; `handoff.json` is the resolver draft with `business_data_path: /.spec/shared/business/`.
- Failure it catches: machinery that launches without a RESOLVED draft, or a meta missing required fields.
- Command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts --case research`, then `jq` assertions on `landing/research/meta.json` and `01-research/handoff.json`.
- Size: minutes (real session, ~5.5 min for the prior run). Rerun trigger: capture machinery, resolver, or `write-research-voc` pin changes.
- Machinery proof: `phase-capture.test.ts` resolved case (written red: `Cannot find module '../workflow/scripts/lib/phase-capture'`, `check phase-capture-test-red: 1`).

Brief criterion 2 (MISSING/AMBIGUOUS stops before launch, naming fields):
- Boundary: `captureStage` result + the absence of a handoff file and launch calls; committed `landing/prep-missing/`.
- Before/after: before — stage dir absent; after — `draft-report.json` reports `MISSING` with `missing_fields[].key` including `wireframe_path`, `stop.json`/`meta.stopped` name it, no `session.json`.
- Failure it catches: a launch on a non-RESOLVED draft, or a stop that swallows the field names.
- Commands: `bun test ./.claude/hooks/tests/phase-capture.test.ts` (MISSING + synthetic-AMBIGUOUS cases); `bun ... capture-landing.ts --case prep-missing` then `jq` on `landing/prep-missing/`; size: seconds (test), seconds (capture, no session). Rerun: resolver or overlay semantics change.

Brief criterion 3 (required keys only from draft or recorded operator values):
- Boundary: the provenance assertion inside the resolved machinery test — every `handoff.inputs` key maps to a `resolved_fields` entry or an `operator-values.json` key, and operator-supplied keys show `source: user_overlay` with matching values; plus recorded `draft-report.json` + `operator-values.json` per stage.
- Failure it catches: a stage smuggling a literal into a required input (the `wireframe_path = campaign brief` bug shape).
- Command: `bun test ./.claude/hooks/tests/phase-capture.test.ts`; size seconds; rerun on resolver or entry change.

Brief criterion 4 (existing landing recordings and replays keep results):
- Boundary: replay suites reading `landing/happy` etc. — `client-voice-spine.test.ts` landing block, `landing-writer-*.test.ts`, `capture-failure-*.test.ts`.
- Before/after: before — green; after — still green (no committed landing recording file changes in this leaf).
- Command: `bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/capture-failure-layouts.test.ts ./.claude/hooks/tests/capture-failure-mode.test.ts`; size minutes; rerun on any capture-shared or landing fixture change.

Leaf check command (cheap gate): `akrogon run-check --name 'cheap' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify:cheap'\'''` — rerun when any touched file changes.

## Doc lines

- `capture-landing.ts` header comment rewritten (new cases, resolver-driven stages).
- No human doc affected: `docs/reference-index.md` lines unchanged; no SKILL.md changed.

## Operator-blockers

None. `akrogon status phase-capture` lists no `Missing:` env names; the design names no credentials. The launch grant in `readiness.yaml` (`claude -p` via `launchSkillSession` argv) covers the recorded live session.
