# Plan: update-replay (synthesis, debate off)

Direct synthesis from brief.md + design.md (state.yaml `debate: "no"`). No positions or rebuttals exist.

## Notes for review (no scope conflict)

- Line citations in brief/design drifted at this HEAD: canned-ideation read is now `run-drip-cadence.ts` `llmIdeate` (~line 584, `canned-llm-output/<promptHash>.json`), not :432-435; `@playwright/test` is `package.json:139`, not :124. Mechanism verified live; design wins on substance.
- Design "Excluded here: Any producer change" is amended in-design by the 2026-09-29 speed override: small defects found by the replay are fixed in this branch with a test and recorded in `implementation/report.md`. D10 follows the amendment.
- Browser policy allows the E2E only via a `test:e2e*` package script (`.claude/hooks/infrastructure/browser-policy.ts`, `playwright-package-script` allowance) plus `npx playwright install`. Match live-replay's landed invocation exactly after the implement-time merge.

## Decisions

- D1: One script `.claude/workflow/scripts/run-satellite-update-replay.ts` + package script. Stage resume from evidence-dir checkpoints; after a failure the run resumes from the failed stage, never restarts from scratch.
- D2: Reuse live-replay's `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `seedFixtureNetwork`, `readTrapHits`) via implement-time merge of main. No copy. `createReplayConsumer` refuses a dirty tree.
- D3: One `installOfflineCloudflare` call per run (zone per site, one Worker per site with no deployment, 200 liveness per hostname). Its `bin_dir` goes first on PATH; its preload joins `BUN_OPTIONS` beside the trap preload (`--preload <trap> --preload <seam>`). Criterion 8 mutates only via `setOfflineControls`.
- D4: Every worker session launches through `launchSkillSession` (`session-trace.ts`); no `ANTHROPIC_API_KEY` anywhere. Receipt records `gate_authorization: { kind: 'operator_launched_test_run', started_at, revision }`.
- D5: Checkpoint JSON (design `Checkpoint` interface) written before and after the first build, each cadence, each v2 run, the reject and the re-entered run. `intended_sites` is read before the operation starts (cadence: processed sites; else `affectedSites` from plan-script/update-cycle). One offline check pass reports every failure before any rebuild.
- D6: Canned ideation seeded as `canned-llm-output/<promptHash>.json` files (the `llmIdeate` mechanism: `prompt_template` + `prompt_hash` must match) to emit the criterion-4 six-idea mix on cycle 1.
- D7: Renderer-stability check runs `renderers/<version>/render.js` on a temp copy of site-2's inputs (never on consumer site roots); current-code mutation happens only in the consumer checkout. Temp roots via `mkdtempSync`, never guessable `tmpdir()` names.
- D8: Live step uses a second one-site network in the consumer, real `wrangler` 4.54.0, no offline preload. Kill shim is an executable `wrangler` first on PATH (chmod 0755 after write) that runs the real binary and kills its parent when `versions deploy` exits 0. Cleanup runs `wrangler delete --name <worker>` and records output; cleanup failure fails the run.
- D9: Gates pass only through the real scripts: approve `resolve-gate.ts <network_id>`, re-entry via `--from-recorded-intent <network_id>`, reject `resolve-gate.ts <network_id> <reason> <siteIds...>`. The replay never writes a checkpoint, gate result, envelope, purchase log or ledger entry itself. Every step starts at operator entry points (`/admin-satellite-publish-cadence`, approve/reject, `enter-blueprint.ts` exactly as each receipt says).
- D10: Small producer defects found by the run are fixed in-branch with a test + `implementation/report.md` entry; a gate check unsatisfiable at fixture scale (or verdict depends on arbitrary measurement point) is calibrated to intent in-branch with a test. Only a defect needing a design change stops the run.
- D11: Receipt names each criterion with its evidence file under `.temp/satellite-update-replay/<revision>/`. Any failed check exits non-zero naming the criterion.

## Read-first

- `issues/open/satellite-update-loop/update-replay/brief.md`, `design.md`
- `issues/open/satellite-network-simplify/satellite-route/live-replay/design.md`, `plan.md` (shared-module contract, E2E pattern)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`, `TraceReceipt`)
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (seam API)
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (`llmIdeate` canned path)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`affectedSites`, `CycleSite`, `UpdateCycle`)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (ledger reads)
- `.claude/skills/_shared/libraries/tree-hash.ts` (`treeHash`/`treeHashSync`)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`
- `.claude/workflow/scripts/enter-blueprint.ts`, `.claude/workspaces/seo/satellite-network/runbook.md`
- `learnings/LESSONS.md`: 2026-09-29 bare-consumer-missing-deps, 2026-09-13 fixture-shim-chmod-path-spawn, 2026-09-22 predictable-tmpfile-symlink, 2026-09-23 leaf-path-hardcoded-in-script, 2026-09-26 surgical-checksum-on-drifted-base, 2026-09-26 design-amendment-after-plan-missed

## Needed interfaces (consume, do not change)

- `ReplayConsumer`, `createReplayConsumer(evidenceDir)`, `seedFixtureNetwork(consumer, config)`, `readTrapHits(consumer)` (live-replay, post-merge)
- `launchSkillSession({consumer, prompt, model, effort})`, `checkChildTier`, `TraceReceipt<E>`, `SessionRecord` (session-trace.ts)
- `installOfflineCloudflare(root, world, controls)`, `setOfflineControls`, `readOfflineWorkers`, `readOfflineCalls`, `OfflineWorld`, `OfflineControls` (offline-cloudflare/index.ts)
- `treeHash(path, exclusions)`, `treeHashSync` (tree-hash.ts); `affectedSites(ledger, config)` (update-cycle.ts); `readNetworkLedger`, `readSatelliteConfig` (satellite-ledger.ts)
- `run-drip-cadence.ts --network-root <root> --apply`; canned files at `<networkRoot>/../canned-llm-output/<promptHash>.json`
- Approve CLI: `resolve-gate.ts <network_id> [--max-network-spend N --max-account-spend M]` and `--from-recorded-intent <network_id>`; reject CLI: `resolve-gate.ts <network_id> <reason> <siteIds...>`
- `enter-blueprint.ts <blueprint> [--bind k=v] [--at <phase>]`; satellite-network-v2 re-enters at `review-prep`
- `renderers/<version>/render.js` (dev-render-satellite); Playwright spec args (live URL, expected text, trace to evidence dir)

## Acceptance criteria (brief 1-11, condensed)

- AC1: Consumer via shared module; all domains mode `existing`; one offline-seam install, PATH + `BUN_OPTIONS` wired; sessions via shared launcher, no API key; first build entry-to-`live` for every site via `adoptExistingZone`, snapshot per site, no cycle entry closed; end state: `readTrapHits` empty, `readOfflineCalls` no unmatched.
- AC2: Receipt has `gate_authorization` operator-launch record; gates passed only by real approve/reject scripts; replay writes no checkpoint/gate/envelope/purchase/ledger artifact.
- AC3: Peer preservation per the checkpoint rules incl. cadence-only fields, handed-off site untouched, cycle-2 cadence with cycle-1 fully closed.
- AC4: Cycle-1 six-idea mix; receipt shows sitemap tail, shared-page unit, choice unit in 3 bodies + both plan files, `SOURCE_MISSING`, approve accepted, `live -> deploying -> live` via `versions upload` + `versions deploy`, entry `deployed`.
- AC5: Cycle-2 same positional idea ids under new cycle id; edited-body idea rejected `SOURCE_CHANGED`, sibling ideas apply.
- AC6: Old-pin dist hashes equal across current-code change; cycle-2 build records keep recorded `renderer_version`.
- AC7: Reject restores site-2 artifacts/ledger/`discarded`; receipt says `reenter: review-prep`; re-entered review covers restored captures (`p2_coverage` names restored hash); `--from-recorded-intent` approve; site-1 deploys and closes.
- AC8: `kill_parent_after: 'versions deploy'` leaves `deploying` + `deploy_pending.json`; rerun completes with no second upload/deploy, same tagged version/history; 503-after-activation rerun with 200 completes.
- AC9: Live step once per revision on `--hosting-config/--hosting-label/--hostname`: adopt, publish, cycle, redeploy with real wrangler; kill-shim failure then rerun completes without second upload/deploy; Playwright asserts refreshed text + trace; Worker deleted and recorded.
- AC10: Run command + `.temp/satellite-update-replay/<revision>/` committed before the run; receipt names each criterion with evidence file; failures exit non-zero naming the criterion.
- AC11: `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Ordered checklist (file -> criterion)

1. Merge main once live-replay has merged; verify `satellite-replay-consumer.ts` signatures + `tests/e2e/` pattern match this plan -> AC1 AC9
2. `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/*.json` (cycle-1 six-idea mix, cycle-2 reuse ids) -> AC4 AC5
3. `.claude/workflow/scripts/fixtures/satellite-update-replay/wrangler-kill-shim` (exec bit, parent-kill after `versions deploy` exit 0) -> AC9
4. `run-satellite-update-replay.ts`: CLI (`--evidence-dir` default `.temp/satellite-update-replay/<revision>`, `--hosting-config`, `--hosting-label`, `--hostname`, `--from-stage`), consumer setup + offline install + first build -> AC1
5. Same script: `gate_authorization` receipt field, gate invocations only via real scripts -> AC2
6. Same script: checkpoint write/compare + peer-preservation checks, handed-off marking before cycle 1 -> AC3
7. Same script: cycle-1 run + receipt assertions (sitemap, units, choice URL, `SOURCE_MISSING`, redeploy transitions, `deployed`) -> AC4
8. Same script: pre-cycle-2 body edit, `SOURCE_CHANGED` rejection + sibling-apply assertions -> AC5
9. Same script: renderer-stability temp-copy double render + `renderer_version` assertions -> AC6
10. Same script: reject + restore assertions, `reenter: review-prep`, re-entered review `p2_coverage` + `--from-recorded-intent` approve -> AC7
11. Same script: offline reconciliation via `setOfflineControls` only (`kill_parent_after`, 503, normal) + rerun assertions -> AC8
12. Same script: live step (adopt, publish, cycle, redeploy, kill-shim rerun, Playwright invoke, `wrangler delete`) -> AC9
13. `.claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs` (live URL + expected text args, refreshed-text assert, trace to evidence dir) + `test:e2e:satellite-update-replay` package script -> AC9
14. Run-command package script + runbook update-loop section (command + evidence location), committed before the run -> AC10
15. `implementation/report.md` entries for every in-branch defect fix / calibration -> D10
16. `bun run hooks:typecheck`, `bun run hooks:verify` green -> AC11

## Docs affected

- Human: `.claude/workspaces/seo/satellite-network/runbook.md` gains the update-loop section (run command + evidence location).
- Agent docs: none affected.

## Concrete verification

- `bun run hooks:typecheck` and `bun run hooks:verify` pass (AC11).
- Committed-before-run: run-command script, E2E script + `@playwright/test` pin, runbook lines land in one commit; run reads `<revision>` from it; no source edit follows (AC10).
- Full offline run exits 0; receipt names AC1-AC8 + AC10 with evidence files; `readTrapHits` empty; `readOfflineCalls` has no unmatched call (AC1).
- Peer check: before/after checkpoints per operation; out-of-set sites byte-identical outside `09-maintenance/`, maintenance + ledger entry unchanged; handed-off site has no cycle entry and no write outside `09-maintenance/` (AC3).
- Cycle receipts show: new page at sitemap tail, one shared-page unit, choice URL in 3 bodies + both plan files, `SOURCE_MISSING`, approve, `live -> deploying -> live`, `deployed` (AC4); `SOURCE_CHANGED` on edited body with siblings applied (AC5).
- Old-pin double-render dist hashes equal; recorded `renderer_version` kept (AC6). Reject restores `tree_hash` + pre-reject maintenance, `discarded`; re-entry covers restored captures; intent-approve closes site-1 (AC7).
- Offline reruns complete with no second upload/deploy; worker version + deployment history identical before/after (AC8).
- Live step (once per revision, operator hostname): real wrangler only, no seam preload; kill-shim rerun completes without second upload/deploy; Playwright trace exists and spec passed; `wrangler delete` output recorded (AC9).
- Each negative (unmatched call, trap hit, peer byte change, accepted-fault gate, second upload on rerun, cleanup failure) exits non-zero naming its criterion (AC10).

## Open limitation

The replay proves the fixture network path at one HEAD, not arbitrary production networks; the live step runs once per revision on an operator-owned hostname and is not part of automated verification.

## Dependency

Implement merges main once live-replay has merged (shared module + E2E pattern); the passing run additionally requires cadence-apply and update-discard merged (state.yaml `blocked-by`).

## Credentials

Design names no fixed secret variable: the live step reads the two names from the chosen `cf_hosting_pool[]` entry's `account_id_env`/`api_token_env` (brief Needs example: `CF_PAGES_A_ACCOUNT_ID`, `CF_PAGES_A_API_TOKEN`). No plan-time env check applies; the operator supplies those values in the consumer's gitignored `.env` at run time. The hostname is not a secret.

## Implementation notes (2026-09-29, B)

Constraints found from live-replay's landed (unmerged) implementation, read at `issues/worktrees/live-replay/`. Each refines a locked decision; none changes one.

- N1 refines D3/D4 (preload composition): the landed `satellite-replay-consumer.ts` keeps `BUN_OPTIONS` out of session env entirely (the claude CLI is a bun-compiled binary; inheriting the trap preload would trap its own subscription API calls). The trap preload travels on `ReplayConsumer.trap_preload_flag` and applies only to driver-spawned bun script subprocesses via `scriptEnv(consumer)`. The seam preload composes there: script-spawn `BUN_OPTIONS` is `<trap_preload_flag> --preload=<seam.preload_path>`, and seam `bin_dir` goes first on PATH in both script-spawn and session-inherited env (the wrangler shim must resolve inside sessions). If a run proves session-spawned scripts escape the seam, the D10 calibration candidate is seam-only `BUN_OPTIONS` in session env.
- N2 refines D2 (seed call): landed `seedFixtureNetwork(consumer, config?, options?)` takes an optional config defaulting to the fixture-network control config. The script passes explicit transformed configs (offline: every domain mode `existing`; live: one site + copied hosting entry).
- N3 refines D8/spec (E2E pattern): mirror live-replay's landed spec contract: env vars for evidence dir + JSON contract file, package script `playwright test <spec> --trace=on --output=<evidence>/e2e`, invoked via `npm run`, browser installed in the consumer with `playwright install chromium`.
- N4 refines AC3 (handed-off site): `admin-satellite-mark-handoff` is session-only (no script). The script marks site-4 `handed_off` with one `launchSkillSession` running `/admin-satellite-mark-handoff <network_id> site-4` after the first build reaches live; the replay itself still writes no ledger artifact.
- N5 (operator 2026-09-29): #21 chrome collisions are owned by leaf chrome-peer-dedupe. If the replay hits them, the run records them in `implementation/report.md` and fixes nothing here.
- N6 (B 2026-09-29, from U4 B3): no producer writes the `network-config.json` the cadence engine requires beside the ledger. The script byte-copies the seeded `satellite-network-config.json` to `network-config.json` in the control root once before cycle 1. A config alias, not a producer artifact.
- N7 (B 2026-09-29, superseded by run fix 1): quarter_length_days 0 violates the config schema (integer >= 1). Cycle eligibility is instead driven per cadence run by DRIP_CADENCE_FIXTURE_NOW (engine-supported clock; cycle-1/live 2026-01-15, cycle-2 +91d, cycle-3 +182d). The quarter length stays at the fixture default.
- N8 (B 2026-09-29, from U4 B2): canned ideation is global per network while cycles need per-site membership, so `llmIdeate` now prefers `<promptHash>.<site_id>.json` and falls back to `<promptHash>.json` (D10 test-seam fix, commit `71d89ea64`, proven by T13 fail-first in `run-fixture.ts`). Cycle stages seed per-site files; empty `suggestions: []` files keep a live site processed but out of the cycle.
