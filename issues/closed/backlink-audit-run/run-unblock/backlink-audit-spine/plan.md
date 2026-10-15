# Plan: backlink-audit-spine

## Decisions

D1. One capture case, `analysis-happy`. The capture driver `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` builds one `createReplayConsumer` into a fresh `mkdtemp` evidence dir (refuses dirty tree), seeds `seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/` from `kit/fixtures/pull-slice` (raw target CSVs, competitor folder, manifest.json plus `toxicity_window_days: 90` and `disavow_justification { status: "justified", actor: "capture", rationale: "fixture seed" }`, exactly the coverage-unavailable-guard seed), writes `.spec/orchestrator/state.md` (`workspace: seo`), clears any session lease, writes a `mode: "direct"`, `route: "analysis"`, `scope: "analysis"` handoff under `.temp/backlink-spine-capture/`, and runs one real `claude -p` session through `launchSkillSession` with prompt `Invoke the Skill tool with skill "test-audit-backlink-portfolio" and args "<handoff rel>". Then stop.` (LAUNCH = `claude-sonnet-5-5`, medium, `skipPermissions: false`, no `allowedTools` → Skill-only grant, same as coverage-guard).

D2. Recording layout: `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/` holds `input/` (the seeded run tree pre-session), `output/` (run-tree diff after the session, byte-equal seeded files skipped — the coverage-guard `recordStageEvidence` walk), `session.json`, `transcript-child.jsonl`, `handoff.json`, `captures/pretool-*.json|posttool-*.json|subagentstop-*.json`, `meta.json`. Agent-written files carry the consumer path replaced by `<consumer>` on copy (capture-landing `copyReplacing`). `unit-outcomes.json` and `unit-outcomes.json.lock` are hook ledger noise, not audit artifacts: excluded from the recording.

D3. `meta.json` carries criterion-3 provenance verbatim: `capture_command`, `source` (skill dispatch, route analysis, pull-slice seed), `revision` (consumer.revision = framework HEAD), `recorded_at`, `claude_version`, parent `LAUNCH` (model, effort), `consumer_root` tokenized, session id, wall_ms, cost. Criterion 3's model/effort fields are the launch parent plus the skill pin checked by `checkChildTier`.

D4. Replay module `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts` exports `loadRecording()` (input/output/session/meta readers), `seedRun()` (copies `input/` into `mkdtemp` run root), `AGENT_OUTPUTS`/`DETERMINISTIC_OUTPUTS` classification, and `overlayOutputs()` (copies recorded agent files into the run root). Deterministic set re-run for real: `rebuild-analysis-inputs.ts` (classification.csv, cluster.csv, analysis/shares.json, analysis/clustered-anchors.json), `service-page-coverage.ts` (analysis/coverage-findings.json, default pack root so `unavailable_reason` is the deterministic relative path `.spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test`), `check-analysis-completion.ts` (the gate). Everything else in `output/` is agent-written and overlaid.

D5. Spine test `.claude/hooks/tests/backlink-audit-spine.test.ts` (selftest-discovered): seed → run `bun <repo>/scripts/rebuild-analysis-inputs.ts --manifest <run>/manifest.json` → assert `input/analysis/clustered-anchors.json` byte-equality with the recorded rebuild (proves the recorded deterministic stage reruns identically) → run `bun <repo>/scripts/service-page-coverage.ts --manifest <run>/manifest.json` → overlay every recorded `output/` file except the four deterministic-owned paths → verify `findings.json` spine: `schema_version: 1`, `run_id`/`site_slug` match manifest, `anchor_clusters` deep-equal the fresh `clustered-anchors.json`, `coverage_findings` deep-equal the fresh coverage run output, `run_diff.baseline === true` → run `check-analysis-completion.ts --run-root <run>` → exit 0. Session evidence asserted: one dispatch, skill `test-audit-backlink-portfolio`, `checkChildTier` against the skill's declared pin (`claude-opus-5-5`/`medium`), transcript contains `rebuild-analysis-inputs.ts` and `service-page-coverage.ts` tokens.

D6. Deliberate-break cases in the same test file, each rebuilding the tmp run fresh:
- `recorded-note-sha-mismatch`: flip one hex char in `analysis/validation-pass-1-team.json` `report_sha256` → completion check red, output names `validation-pass-1-team.json` (agent output vs deterministic report it cites).
- `recorded-note-missing`: delete `pass-2-note-client.md` → red, names `pass-2-note-client.md` (stage: validation/review notes).
- `rebuild-refusal`: corrupt seeded `raw/backlinks.csv` header → `rebuild-analysis-inputs.ts` exits nonzero naming the file; completion check is never reached; test asserts stage name `rebuild` in the failure.
- `coverage-refusal`: delete `cluster.csv` after rebuild → `service-page-coverage.ts` exits nonzero with `MISSING_CLUSTER_CSV` naming the path; stage name `service-page-coverage` asserted.

D7. No network/model in the spine test: all script spawns run under the worktree env with `SATELLITE_REPLAY_TRAP_LOG` unset and no preload; the test asserts it never spawns `claude` (it reads transcripts, never replays processes). The scripts involved take no network path.

D8. Serial-solo run: the plan's waves each hold one unit (W2 depends on W1's scripts and recordings contract; recordings land inside W2's live run). implement-issue's rule applies — A implements directly, no workers.

D9. Credentials: none required. Design names no env values; `akrogon status` shows no `Missing:` lines; the captured `claude -p` session uses the operator's local Claude Code login (grant already recorded in state.yaml proofs).

## Read-first list

- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/capture.ts` — the exact capture precedent (seed, handoff shape, recordStageEvidence diff walk, trust cleanup).
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/whole-skill-analysis/` — recorded run shape this plan mirrors.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts` — `<consumer>` path tokenization, meta.json provenance fields, absence check.
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` — replay helper shape.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer`, trust, stripped env.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `checkChildTier`, capture files.
- `.claude/skills/test-audit-backlink-portfolio/scripts/check-analysis-completion.ts` — the exit gate contract.
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` (`rebuild`, `writeTargetOutputs`) — deterministic rebuild surface.
- `.claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts` — coverage entry, refusal codes.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` — stage order the recorded session executes.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/` — seed slice + PROVENANCE.

## Interfaces needed

- `createReplayConsumer(evidenceDir, { root })` → `ReplayConsumer` — exists.
- `launchSkillSession({ consumer, prompt, model, effort, skipPermissions })` → `SessionRecord` — exists.
- `checkChildTier(dispatch, transcript, { model, effort })` → `TierCheck` — exists.
- `extractFrontmatter` — exists.
- New exports in `replay.ts`: `loadRecording`, `seedRun`, `overlayOutputs`, `AGENT_OUTPUTS`, `DETERMINISTIC_OUTPUTS`, `runScript`.

## Waves

Wave 1 — U1: `scripts/capture-audit.ts` + `replay.ts` + `backlink-audit-spine.test.ts`. Writes `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts`, `.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts`, `.claude/hooks/tests/backlink-audit-spine.test.ts`. Owns all three paths. No shared test resource. Depends on nothing (the test file is already committed from this pass).

Wave 2 — U2: live capture + recordings. Runs `bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` once on the clean committed tree, commits `recordings/analysis-happy/` (requires W1's script and a clean tree for `createReplayConsumer`). Owns `.claude/hooks/tests/fixtures/backlink-audit-spine/recordings/`. Shared live resource: the operator Claude Code login on this machine — serial only, no other live capture may run concurrently.

## Criterion → proof map

1. Known good — `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` green on committed recordings (rebuild + coverage + completion check run for real; agent files replayed). Size: seconds. Rerun trigger: any change under `fixtures/backlink-audit-spine/` or the named scripts. Caught failure: any stage whose output diverges or whose check refuses.
2. Deliberate break — same command; the four mutation tests assert red + named stage. Caught failure: an agent output inconsistent with the deterministic artifact it cites, or a broken deterministic stage. Size: seconds.
3. Provenance — `meta.json` fields asserted in the test (capture_command, source, revision == consumer HEAD at capture, recorded_at date, model/effort pins); capture cleanup asserted by the driver's own absence check (consumer dir gone, no trust keys under evidence root — same `removeTrustKey` + `jq` check as the precedent). Caught failure: unrecorded provenance or leaked consumer/trust entries. Size: seconds for the test; the live capture itself is minutes (prior run: ~9 min for the whole-analysis stage).
4. No model/network — structural: the test file spawns only `bun` on named repo scripts and `mkdtemp` IO; asserted by the test's own scope (it is selftest-discovered, so `bun run hooks:selftest` covers it). Size: seconds. Rerun trigger: selftest.
5. Repair scope — enforced by process: any live-capture failure in another leaf's stage is fixed in-branch only if no locked decision/acceptance changes and no feature is added, with a fail-first test in that code's own tests; otherwise the leaf ends failed naming the stage. Final validity: the committed recordings plus spine test green at the final commit.

## Test-file changes in this pass

New file `.claude/hooks/tests/backlink-audit-spine.test.ts` (committed as `d7e93b2a4`, before product code), plus its import `fixtures/backlink-audit-spine/replay.ts` and the no-network preload `fixtures/backlink-audit-spine/scripts/no-network.ts`.

Intended red, observed 2026-10-14: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` → 10 fail / 0 pass, all on the missing recording — `ENOENT` under `fixtures/backlink-audit-spine/recordings/analysis-happy/` (meta.json, session.json, transcript-child.jsonl, input/, output/). `bun run hooks:selftest`: 3754 pass, the same 10 spine reds, nothing else. `bun run hooks:typecheck`: clean.

## Doc checklist

- `.claude/hooks/tests/fixtures/backlink-audit-spine/README.md` — new, one paragraph: what the fixture proves and how to re-capture. (Fixture dirs carry READMEs, e.g. coverage-unavailable-guard.)
- `docs/` and agent docs: no change — no agent or human doc describes this test surface; chart stage table already names `backlink-audit-spine` as owner of stages 1 and 8 recordings.
- `package.json`: no change — the spine test is selftest-discovered; no `test:backlink-*` leaf script is added (the brief's proof names `bun test` directly).

## Open limitation (preserved)

The recordings prove the analysis pipeline end-to-end on the scrubbed slice with unavailable coverage and no prior pack; they do not prove competitor-pulled benchmark segmentation, a populated prior-pack diff, or promotion — those belong to their own leaves' re-recording rule.

## Implementation notes (2026-10-14)

- `unit-outcomes.json` / `.lock` are recorded inside `output/` (evidence completeness) but excluded from replay overlay; plan D2's "excluded from the recording" read as excluded from overlay.
- The run seed includes `raw/competitors/` (coverage-guard's `SEED_FILES` predated competitor folders in the slice).
- Capture's `input/` records the seeded manifest including the two added setup fields (`toxicity_window_days`, `disavow_justification`).
- `--shared-pack-root` is passed at capture (`shared_pack_root` handoff input) so the recorded `coverage-findings.json` `unavailable_reason` is a deterministic relative literal the spine test reproduces.
- `capture-audit.ts` asserts the recorded run passes `check-analysis-completion.ts` inside the consumer before recording.
- The phase gate required one `Test-Change:` trailer per added fixture/test path; commit `9e5463a95` carries them.
