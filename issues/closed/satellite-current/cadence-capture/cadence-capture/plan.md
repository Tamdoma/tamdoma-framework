# Plan — cadence-capture (slot A synthesis, debate: no)

## Decisions

- D1: New sibling driver `.claude/workflow/scripts/run-satellite-cadence-capture.ts`, not an
  extension of `run-satellite-update-replay.ts`. The replay seeds both things criterion 4
  names as failures — `seedNetworkConfigAlias` writes `network-config.json` (~:1605) and
  `seedCannedCycle` writes `canned-llm-output/*.json` (~:1675) — and runs a deploy path.
  The capture composes the same helpers but owns its stage table.
- D2: Declared local boundary = `network-human-gate` pending (live-replay's checkpoint
  vocabulary). No `per-site-domain-purchase`, `network-deploy` or `dev-cf-*` stage, script
  or session exists in the driver. Answers design open question one.
- D3: Engine-agnostic driver. The `admin-satellite-publish-cadence` SKILL.md inside the
  consumer decides the engine call; the driver never passes engine args. Its only
  engine-facing duty is `assertNoReplaySeams(controlRoot)`: fail by name if
  `network-config.json` exists under the control root or any `*.json` exists under the
  adjacent `canned-llm-output/` dir. A banned-file check, correct on both bases.
  The consumer's SKILL.md engine line is grepped into `verdict.engine_invocation` so the
  record self-describes which contract ran. Answers design open question two's
  "beside it" half and keeps the leaf correct on today's base (engine wants
  `--network-root`/`network-config.json`) and on the stacked base (cadence-inputs'
  `--network-id`/canonical `satellite-network-config.json`).
- D4: On today's base (`5319be650`) the run reaches `cadence` and records `refused`:
  the engine halts `MISSING_INPUT network config` because the canonical file is absent
  and the guard forbids the alias. That refusal is criterion 5's "today's verdict".
  Stacked on cadence-inputs the same binary runs committed end-to-end. No branching.
- D5: Approved-pool envelopes are seeded inline by the driver as synthetic inputs
  (two minimal files under the control root, registered in `synthetic-inputs.json` with
  `label: 'synthetic'`). Do not import `fixture-inputs.ts` — it exists only on the
  unmerged sibling branch; swap at stack time if both land.
- D6: `--dev-source` for the dist build in `live-equivalent`: it deliberately writes no
  build record, ledger entry or audit — the synthetic step then owns all three writes,
  labelled. Deploy is never invoked, not even under a seam.
- D7: Synthetic marking in ledger: `phase_log` rows carry
  `deliverables: ['synthetic-deploy/<site>']`; `event_type` is enum-locked by the schema
  (`force_reset|status_refresh|teardown_transition|handoff_marked|republish`) so it must
  stay unset. All other synthetic marks live in `synthetic-inputs.json`.
- D8: Real wall clock, no `DRIP_CADENCE_FIXTURE_NOW` — the run's clock is today's; the
  UTC timestamp is recorded in the verdict.
- D9: Session roles `setup | cadence | update` recorded per `SessionRecord` and grouped in
  the receipt (criterion 2). `setup` = content-build sessions, `cadence` = the single
  admin session, `update` = update-run sessions.
- D10: `--plant canned` / `--plant alias` dev flag: seeds the named banned file right after
  consumer materialization so the broken case is a one-command live proof (C4), not only
  a unit test.

## Read-first

- `.claude/workflow/scripts/run-satellite-update-replay.ts` — stage table, `runCadence`
  (:1659), `updateRunToGate` (:1697), `checkpoint`/`compareCheckpoints`, seed functions to
  NOT copy.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — exported drive helpers:
  `consumerPaths`, `bootstrapWorkspaceState`, `advanceOrdinary`, `advanceChecked`,
  `enterBlueprint`, `runBatchChunk`, `runGatePhase`, `skillPrompt`, `readPinnedTier`,
  `readWorkspacePhase`, `repoRel`, `releaseLease`, `writeAuditEvidence`.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer`,
  `applyConsumerEnv`, `scriptEnv`, `trap_preload_flag`.
- `.claude/workflow/scripts/lib/satellite-trial.ts` — `restoreSnapshot`, `checkLogin`.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `SessionRecord`.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `publishSnapshot`,
  `snapshotTreeHash`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` —
  `updateNetworkLedger`, `readNetworkLedger`.
- `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` (sibling branch,
  post-merge) — template for the synthetic assembly and `synthetic-inputs.json` format.
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` — the cadence entry contract.
- `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/` — committed restore source.

## Interfaces

Driver exports (tested): `assertNoReplaySeams(controlRoot)`, `STAGES` (`{name, guard}[]`),
`LOCAL_BOUNDARY`, `SESSION_ROLES`, `CAPTURE_MACHINERY`, `syntheticLedgerUpdate(ledger,
siteId, distHash, iso)`, `buildVerdict(input)`.

`CAPTURE_MACHINERY` = `TRIAL_MACHINERY` plus the capture driver and its own test file —
deleted inside the consumer so no proof machinery rides into sessions.

## Stage table

`--from-stage` resume like update-replay; `run-state.json` per stage carries
`{stage, status, sessions: SessionRecord[]}` so a crashed run reloads sessions. A stage
error marks `failed`, skips later stages, and `final` always runs so a blocked run still
produces verdict + receipt; nonzero exit after `final`.

1. `materialize` — `createReplayConsumer` (evidence `<evidence>/consumer`),
   `applyConsumerEnv`, delete `CAPTURE_MACHINERY` + every `.env*` under consumer root,
   `restoreSnapshot` from `fixtures/pilot-trials/snapshot/`, `checkLogin`.
   `assertNoReplaySeams` (`guard: true`). Seed approved-pool envelopes (D5).
   Optional `--plant` seeds the banned file after this stage's guard, before stage 2.
2. `content-build` — `bootstrapWorkspaceState`, `advanceOrdinary(foundation-init→
   network-research)`, `network-plan` script, `advanceOrdinary(→content-prep)`, session
   `content-prep` (setup), `advanceChecked(--manifest→content-batch)`, `runBatchChunk`
   (setup), `advanceOrdinary(→content-finalize)`, session `content-finalize` (setup),
   `advanceOrdinary(content-review→content-verify)`, `runGatePhase` content-verify.
   Playwright/chromium install + `writeAuditEvidence` before the gate if the gate needs
   captures (mirror update-replay ordering).
3. `live-equivalent` — `run-sites --dev-source`; per site `writeBuildRecord`
   (`dist_tree_hash`), `publishSnapshot` (`snapshot.meta.revision =
   buildRecordFileHash` as deploy-core does); `updateNetworkLedger` via
   `syntheticLedgerUpdate` (sites `live`, `drip_state: pending`, domains `configured`,
   network `live`, labelled `09-deploy` rows); refresh `config_hash` through the ledger
   helper so the canonical engine's equality check passes post-merge. Write
   `synthetic-inputs.json`: every added/rewritten path with `reason` + `label`.
4. `cadence` — checkpoint `before-cadence` (intended = all four sites), re-run
   `assertNoReplaySeams`, launch `admin-satellite-publish-cadence` args `''` (role
   `cadence`), `releaseLease`, checkpoint `after-cadence`,
   `compareCheckpoints(before, after, 'cadence')` recorded (out-of-set writes are
   evidence, logged not enforced). Copy to `evidence/cycle/`: `ledger.json` before+after,
   `drip-cadence.log.jsonl` tail, per-site `05-content/drip-suggestions.json`, open
   `update_cycles` block, `STATUS.html`. Receipt `cadence_outcome`: `committed` with
   `cycle_id` + members, or `refused` with the engine error line.
5. `update-run` — `enterBlueprint`, init script, `advanceOrdinary(foundation-init→
   network-research)`, session `network-research` (update; objective mirrors
   update-replay's replay prompt — finalize providers/pools from recorded outputs, no
   WebSearch; build inputs from the consumer's live handoff schema, not hardcoded keys),
   `advanceChecked(--manifest→network-plan)`, `network-plan`, `advanceOrdinary(→
   content-prep)`, session `content-prep` (update), `advanceChecked(--manifest→
   content-batch)`, batch (update), `advanceOrdinary(→content-finalize)`, session
   `content-finalize` (update), `advanceOrdinary(→content-verify)`, `runGatePhase`
   content-verify, `runGatePhase` photo-gate. Copy to `evidence/update-plan/`:
   `ledger.json`, sitemap diffs (appended pages), `link-plan.json`,
   `pool-observations.json`, per-site `drip-suggestions.json` (swaps), workspace-state.
6. `final` — assert `readWorkspacePhase` pending `network-human-gate`; `readTrapHits`
   (expect 0); cross-check `captureSessionIds` vs recorded sessions. Write
   `verdict.json` + `verdict.md` `{revision, date, command, engine_invocation,
   cadence_outcome, update_outcome, boundary, synthetic_files, sessions_by_role,
   trap_hits}` and `run-receipt.json` (sessions grouped by role with argv/cwd/
   session_jsonl/dispatches/hook_tier, checkpoint pairs, stage statuses).

## Files

- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — driver (new).
- `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` — committed red at
  `b75706893` (new).
- `package.json` — `"replay:satellite-cadence": "bun .claude/workflow/scripts/
  run-satellite-cadence-capture.ts"` beside `replay:satellite-update`; not added to
  `framework:verify` aggregates (live capture, not a fixture).

Restart boundaries (slow-run rule): the six stages; `run-state.json` + checkpoints make
each independently resumable via `--from-stage`.

## Waves

Serial-solo: one unit owns all owned paths; no workers. `implement-issue` A implements.

## Criteria → evidence

| # | Criterion | Observation that proves it | Command | Size | Rerun trigger |
|---|-----------|----------------------------|---------|------|---------------|
| 1 | Runs alone, stops at boundary, no purchase/DNS/deploy; replays unchanged | `verdict.boundary === 'network-human-gate'` + `run-receipt` stage table; `trap_hits: 0`; diff contains no `run-satellite-live-replay.ts`/`run-satellite-update-replay.ts` lines; unit test asserts no deploy/purchase/CF names in `STAGES` | `bun run replay:satellite-cadence` + `bun test run-satellite-cadence-capture.test.ts` | hours (live sessions) | driver or stage table change |
| 2 | Setup vs cadence separated; synthetic step labelled | `run-receipt.json` `sessions` grouped under `setup`/`cadence`/`update`; `synthetic-inputs.json` lists every live-equivalent write with `label: 'synthetic'` | inspect receipt after run; unit test `SESSION_ROLES` + `syntheticLedgerUpdate` | seconds (unit) / in-run | role or label change |
| 3 | argv/transcript/tier/cost, proposal/refusal, update plan, before+after files | `run-receipt.json` per-session fields + `evidence/cycle/` + `evidence/update-plan/` + checkpoint pairs | inspect evidence dirs after run | in-run | evidence schema change |
| 4 | Canned file or alias fails by name before any launch | unit: planted file names itself in the throw; live: `--plant canned` run exits nonzero at materialize with zero sessions in run-state | `bun run replay:satellite-cadence -- --plant canned` | minutes (consumer only) | guard change |
| 5 | Today's verdict with revision/date/command | `verdict.json` fields + `engine_invocation` + `cadence_outcome.kind` | inspect `verdict.json` after run | in-run | verdict shape change |

## Criterion tests (written this pass)

`.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` — `assertNoReplaySeams`
(C4), stage order + `LOCAL_BOUNDARY` + no deploy/purchase names (C1), machinery list
exists (C1 consumer-cleanliness), `SESSION_ROLES` (C2), `syntheticLedgerUpdate` (C2/3),
`buildVerdict` shape (C5). C3's checkpoint mechanics are already proven by
`run-satellite-update-replay.test.ts` `compareCheckpoints` cases; the live run's
`evidence/cycle` + `evidence/update-plan` + `run-receipt.json` are the in-run proof.

Intended red, recorded:

```text
$ akrogon run-check --name cadence-capture-tests -- bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts
error: Cannot find module './run-satellite-cadence-capture' from
  '.../.claude/workflow/scripts/run-satellite-cadence-capture.test.ts'
check cadence-capture-tests: 1 .../implementation/check-cadence-capture-tests-1792310826898-1852194.log
```

Committed `b75706893` on branch `cadence-capture` before any product code.
(First run also failed on missing `node_modules`; `bun install` fixed the environment —
not a product failure.)

## Risks

- R1: Good case cannot pass on this base (canonical config absent, alias banned).
  `refused` + named missing input is the honest verdict; clean run lands when stacked on
  cadence-inputs. Never seed the alias to force green — that is C4's named failure.
- R2: `network-research` update-session inputs may have shifted on the canonical engine;
  build them from the consumer's live handoff schema at run time.
- R3: `--dev-source` dists differ from frozen-bundle output; the synthetic label covers
  the fiction, and `snapshot.meta.revision` must equal `buildRecordFileHash` exactly as
  deploy-core sets it.
- R4: Credential/env: none required (`env_names: []`; `checkLogin` only verifies the
  operator's Claude login inside the run). No `produces`/`grants` used.

## Docs affected

None — the capture is proof machinery under `.claude/workflow/scripts/`; no agent or
human doc describes it. `package.json` script line is the only registry touch.

## Implementation notes

2026-10-18 check.repair B: retain full control-root and site-tree contents before and after each post-materialization stage, including failed stages, under attempt-specific evidence directories; brief done-criterion 3 requires every touched ledger and site file before and after, which hash-only replay checkpoints do not retain.

2026-10-18: driver import strategy — reuse `run-satellite-live-replay.ts` exports for the
phase drive and `run-satellite-update-replay.ts` exports for checkpoint/receipt
machinery; where a needed helper is private in one and exported in the other, the
exported one wins. `ReplayCtx.seam` is satisfied with a throwing stub so no seam call
can silently pass. The synthetic ledger update writes through `updateNetworkLedger`
where transition rules allow; the `planned → live` jump the real deploy performs is
done by `publishSnapshot`/`updateNetworkLedger` exactly as the sibling proof
`run-real-inputs.ts` does it (raw ledger write through the ledger lib), not by
hand-editing JSON.

2026-10-18: the mid-pass rebase landed cadence-inputs on main (canonical
`--network-id` engine, `network-config.json` alias gone, inline
`banned_outbound_domains`, reseeded snapshot content). D4's "today's
verdict = refused on MISSING_INPUT network config" held only on the
pre-rebase base; on the new base the committed path can run, and the
verdict records whichever outcome the real engine produces.

2026-10-18 live result (live-2 evidence dir): cadence `refused` — the
real engine halts `MISSING_INPUT: site-2: no topic_hub group` because
run-drip-cadence.ts classifies every non-`partner_business` site as
`article`; a `review_or_comparison` sitemap carries no `topic_hub`
group. The capture records a real engine defect, not a data gap; the
committed path stays unexercised until the site-type classification is
fixed upstream. `update-run` still ran on the refused cadence:
foundation-init's designed NO_UPDATE_TARGET halt, verdict
`no_update_target`; boundary `review-prep`.

2026-10-18: `update-run` runs whatever `cadence` produced — no skip-on-refused. A
refused cadence leaves no open cycle, and `init.ts` HALTs `NO_UPDATE_TARGET`
(every site terminal) inside `stageUpdateRun`'s `enterBlueprint`+init step; the
driver records that designed halt as `update_outcome.kind = 'no_update_target'`,
keeps the stage `completed`, and reports the pre-update workspace phase as the
verdict boundary (`enterBlueprint` rewinds the live pointer before the halt).
Resume support: an attempt counter in `run-state.json` versions session log names
(`-rN`), `stageContentBuild` and `stageUpdateRun` skip completed substeps by the
workspace phase, `runBatchPhase` re-dispatches only handoffs whose declared log
lacks a DONE result, and the batch dispatch holds the session lease for the
whole launch because the forked worker's agent_id binds only at Skill posttool.

2026-10-18: the synthetic live-equivalent drip state is derived, not uniform.
Sites the engine can draft (partner_business, or any site whose sitemap has a
topic_hub group) stay `pending`; sites it cannot (the recorded upstream
classification refusal on review_or_comparison/local_qa sitemaps) enter the
ledger `paused` — the designed operator state for a live site whose drip is
not requested. Paused sites still enter the cycle as typed_empty bundles and
flip active on commit; the pause is labelled in synthetic-inputs.json with
the upstream defect as its reason. This resolves B's handed-off F1 proof
without weakening C1, moving the boundary, or touching the product engine.
