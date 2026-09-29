# Implementation report: update-replay (slot B)

Base `b88dbad71`, lane head `d8a0159d4` at report time (pre-rebase; see review-B.md for the rebased head).

## Changed files and reasons

- `.claude/workflow/scripts/run-satellite-update-replay.ts` (new, ~3000 lines) — the replay driver: CLI + stage resume, consumer setup, offline-seam wiring, first build, checkpoints/peer checks, cycle 1/2/3, renderer stability, reject/re-enter, offline reconcile, live step, final receipt. Built by U3 (core), U4 (cycles), U5 via watcher branch (live + receipt), B (R1/R2/R3 merge fixes, run fixes 1-2).
- `.claude/workflow/scripts/run-satellite-update-replay.test.ts` (new) — 26 driver unit tests (checkpoint compare, cadence clock, live config, page contract, receipt rows).
- `.claude/workflow/scripts/fixtures/satellite-update-replay/` (new) — 5 canned ideation files (U1), `wrangler-kill-shim` (0755), `fixtures-verify.test.ts` (17 tests).
- `.claude/workflow/scripts/lib/satellite-live-wrangler.ts` (new, U5) — live-wrangler invocation helper.
- `.claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs` (new, U2) — live-URL text assert + trace.
- `package.json` — `test:e2e:satellite-update-replay` + `replay:satellite-update` lines (U2).
- `.claude/workspaces/seo/satellite-network/runbook.md` — Update-Loop Replay section (U2).
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` — R-B per-site canned fallback `<hash>.<site_id>.json` (D10 test-seam fix; prod path untouched).
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` — T13 fail-first test for R-B.

## Commands run with results

- Wave 1 picks (U1 `9b8c40a1e`, U2 `7b9e925ce`, U3 `ee2ff653a`): lane `hooks:parity` 17/0 + `contracts:verify` ok after each; U1/U3 unit tests green in worker worktrees (17/17, 8/8). U3's lane test was red only on the then-unmerged consumer module; green after the origin/main merge.
- Origin/main merge `2ccf4eb1b` (live-replay + chrome-peer-dedupe): one package.json conflict, resolved keeping both e2e lines. Post-merge: driver tests 8/8, fixtures 17/17, parity/contracts ok. `hooks:typecheck` flagged 2 lines in U1's test; B repaired (commit `0b9e662f5`), typecheck clean.
- R-B `71d89ea64`: `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` → `drip fixture smoke: ok`; fail-first proven (T13 fails with R-B stashed, passes with it).
- U4 `6915ef228` (relaunch after first attempt produced zero edits in 47 min; B answered its B1-B4 parent question with verified engine reads): typecheck clean, driver tests 12/12, parity/contracts ok.
- U5 merge `53789fc5a` (watcher branch `update-replay-u5`, commit `c7388668b`): clean auto-merge. B then landed R1 (evidence paths to U4 names), R2 (runLiveCycle via runCadence + updateRunToGate + shared purchase helper), R3 (live `network_comparison_min_sites: 1` — approve requires `pass` but a 1-site audit reports `skipped`), commit `90d01ba85`: typecheck clean, 25/25, parity/contracts ok.
- Run fix 1 `8dd9bc72c`: `quarter_length_days: 0` rejected by schema (integer >= 1); replaced with per-tag `DRIP_CADENCE_FIXTURE_NOW` clock + `cadenceNowFor` test (26/26).
- Run fix 2 `d8a0159d4`: plan drew max-roll 12 articles vs 11 group-matched (config-hash-sensitive draw); hosting label `cf-replay-offline-2` draws a feasible mix, verified by direct in-consumer plan probe (exit 0; 11/11 variant labels pass, only the base name fails).

## Run state (red at merge)

Three attempts, evidence `.temp/satellite-update-replay/90d01ba858669760d8f81e9a8f9a002da8afa836/` (lane worktree; consumer at `<evidence>/consumer`):

1. AC1 first-build `SATELLITE_CONFIG_INVALID quarter_length_days` → run fix 1, resumed `--from-stage seed`.
2. AC1 first-build `PAGE_RECORD_GROUP_CAPACITY need 12 have 11` → run fix 2, consumer network state reset (ledger + network dirs; consumer/seam kept), resumed `--from-stage seed`.
3. AC1 first-build content-writing batch dispatch blocked: `[tamdoma][BLOCK][slot-worker-pin-mismatch] worker pin claude-sonnet-5-5/high differs from slot pin claude-opus-5-5/medium`. Evidence: pretool capture `<evidence>/consumer/.temp/hook-capture/pretool-toolu_01Q5KqaRAudpBe5WbKP5nzTT.json`, session transcript `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework-issues-worktrees-update-replay--temp-satellite-update-replay-90d01ba858669760d8f81e9a8f9a002da8afa836-consumer/a9388a35-b4a4-4f5d-aaa2-ca721e5e2a87.jsonl`. Cause: sonnet-writer-pins flipped `write-satellite-batch` to Sonnet/high while the ten `meta-batch-slot-N` skills still pin Opus/medium; the effort-guard hook blocks the dispatch. Producer defect needing the owning lane's pin decision — recorded, not fixed here (out of D10 scope: 10 lane-wide manifests + contract).

Resume after the pin fix: `bun .claude/workflow/scripts/run-satellite-update-replay.ts --from-stage first-build --evidence-dir .temp/satellite-update-replay/90d01ba858669760d8f81e9a8f9a002da8afa836` (from the lane worktree at the merge commit; consumer rebuilds only if HEAD moved).

## Known limitations

- R-B seam, N6 config alias, N7→clock control, run-fix-2 label draw, R3 min-sites calibration: all D10/speed-override calibrations, each with a test or probe; see plan.md N1-N8.
- #21 chrome collisions (if the run hits them) belong to chrome-peer-dedupe (operator order, plan N5).
- Live step (AC9) never executed here: needs operator `--hosting-config/--hosting-label/--hostname` plus consumer `.env` secrets; verified by construction only (env assembly, skip row, E2E spec loopback proof).

## Unverified criteria

- AC1-AC8, AC10-AC11: blocked behind the run's failure 3 (first-build batch dispatch). Unit/typecheck/parity/contracts evidence is green; end-to-end proof is not.
- AC9 execution: operator-side (hostname + secrets), explicitly out of this seat.
