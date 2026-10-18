# review-A — fresh-bringup

- Base: `ea05f1d589a86c7b1484d3b76748860281b58b64`
- Reviewed head: `33be7e31b5338693693104d0301cc9fa6f88c0ac`
- Verdict: **nits**

## Verification evidence

- `akrogon verify` green receipt on `33be7e31b` (`verify cheap: 0`, check-cheap-1792335808751-3870896.log).
- Live proof `check fresh-bringup-live-6: 0` — 10/10 assertions, all cleanup steps `done` with absence reads (`implementation/live-report.json`, `live-launch.json`).
- Unit proofs re-run this pass: `check impl-c1-c3-deploy-core: 0` (3/3), `check impl-c2-c4-launch: 0` (37/37).
- `Test-Change:` trailers in range: `c36478bdf`, `20168e59a`, `33be7e31b` — each cites the plan criterion or the real live output it corrects against. Judged valid.
- Report `implementation/report.md` runs the tests `plan.md` names through the cited commands; no planned test skipped or filtered.

## Review against decisions

- D1 wiring: `runEmdashBringUp` resolves `config.builds.repo_connection_uuid ?? connectRepository`, `firstBuildToken`, persisted-or-created production trigger; each persists only when new; rerun creates neither. `auditEmdashTriggers` reduced to preview-delete. Launch proves the gate before `runBringUp`, so the no-trigger-before-gate order holds; readiness (`assertEmdashSetupReachable`, gated headers + `redirect: manual`) runs before any Builds write.
- D2: `checkLiveness` takes `fetch` + `redirect: "manual"`; 3xx fails `LIVENESS_HTTP_ERROR`.
- D3: liveness moved into `runLaunch` between verified import and `closeGate`; bring-up emits `liveness_check: {skipped: true, reason: "emdash_launch_post_import"}`; `launchJson.liveness` recorded.
- D4: `BringUpDependencies.fetch` passed into the readiness probe; launch-core passes `fetchImpl`.
- D5: `persistConfigSyncSmoke` exported; `runLaunch` re-reads then writes `go_live.config_sync_smoke` — live evidence shows post-persistence values (`config_declared`/`disable_after_config_sync`), correct.
- D6/D7: script shape and constraints hold; no new halt codes; `liveness_routes` semantics unchanged.
- `recovery.*` fields are write-failure evidence only (no delete consumer), so recording a pre-existing trigger is descriptive, not a deletion queue.
- `EMDASH_LIVENESS_TIMEOUT_MS/ATTEMPTS` exports used by launch-core; constants kept.
- `assertEmdashSetupReachable` retries only transport throws (3×, 15s), completed responses judged immediately — redirects and denials stay fail-closed.

Docs (`deploy-skill` wiring row, `emdash-launch` launch row, emdash bring_up note) match the changed behavior; no dead pointers found.

## Findings

### N1 — `redirect: "manual"` in shared `checkLiveness` can halt static go-live reruns

`checkLiveness` is shared across runtimes. A static site whose configured `liveness_routes` entry legitimately redirects (e.g. `/` -> `/en/` or apex->www) now halts `LIVENESS_HTTP_ERROR` where the same launch previously passed. Deferred: no consumer deploy.yaml today configures a redirecting liveness route, and the new posture is the leaf's intended fail-closed sensor per the design's "redirect is failure" rule. Promotes to a Fix with a real consumer config whose liveness route serves a valid redirect before canonical host cutover.

### N2 — `fillLocal` in the live script duplicates a slice of `fill-local.ts`

The script reimplements the local dev-bypass seed + entry-id recording (~40 lines) instead of calling `fill-local.ts`. Deferred: `fill-local` requires `.emdash/seed.json` + media plan from `build-seed` (the pre-converted kit lacks them) and asserts deployed `wrangler.jsonc` unchanged (the script's inert deploy mutates it), so the tool does not run on this fixture. Promotes to a Fix if a second live proof needs the same fill.
