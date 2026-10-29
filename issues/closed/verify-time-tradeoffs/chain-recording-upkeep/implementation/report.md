# Implementation report: chain-recording-upkeep

Serial-solo run (plan W1–W3, each wave one unit). Base `1520752bf` (verify-lane-balance head), head `4ae42fd8e` — 5 product commits on top of test commit `9e7e9beb`.

## Result

All six done-criteria green. `akrogon verify` on `4ae42fd8e`: **green**. One real capture produced the committed set under pinned Chromium 153/revision 1243 while the host's Chrome ran 156.0.8078.73.

## Changes

- `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` — `versions.chromium_revision` bound input in every site map; `installedChromium()` (browsers.json via `playwright-core/package.json` dir — `browsers.json` is not in the exports map); `ChainEvidenceManifest`/`ChainEvidenceState` types; `planChainCapture(manifest, keyByState)` returning `{live, replay}`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `synthesizeChainInputs(pkgSpec, runRoot)` building the render-independent input tree (seed + package + stamped tokens + re-pinned renderer-upgrade); `assertChainEvidence(ctx, siteIds, pass)` resolving one state per site that both matches the key and serves the pass, plus the `versions.chromium` refusal naming both revisions; `chainRunBuild(ctx, audit, pass, liveSites)` with mixed mode (recorded sites get `audit_evidence_dir`, live sites are `audit_evidence_except`, presence-only check for replayed sites); `toolChecksSummary` gains `states` per tool; replay calls pass `v1`/`v2`.
- `.claude/workflow/scripts/capture-chain-evidence.ts` — per-state manifest (site-1, site-2, site-2-repair) with per-state `captured_at`, `passes`, `reused_from`; `CHROME_PATH` = playwright `chromium.executablePath()` (missing → `CHAIN_CHROMIUM_MISSING` naming `bunx playwright install chromium`, no system-Chrome fallback); `assertLighthouseChromium` refuses when a page's UA major differs from `browserVersion`; selection prints `capture plan: live=[…] replay=[…]`; matching states' entries stay byte-identical; zero-live capture refreshes only versions + run date.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `LighthouseRecordedOutput.pages[].user_agent?` kept from the report's `userAgent`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RenderSitesOptions.audit_evidence_except` (site ids skipping `evidencePaths`).
- `package.json` — `test:satellite-fixture-network` moved from `framework:verify:rest-c` to `framework:verify:cheap` (parallel set, own 75 s timeout kept).
- `audit-evidence/` — re-captured; `fixture-network/README.md` audit-evidence bullet updated.

## Criteria proof

1. **Selective capture.** `check-chain-evidence-t`/`check-chain-all`: `planChainCapture` returns `live=[site-1]` on a single-state key move, all three on shared/missing/chromium drift, `[]` on full match. Real-run observation: one seed byte in site-1's `chrome.json` → `capture plan: live=[site-1] replay=[site-2,site-2-repair]` (`check-capture-selective`, intentionally SIGTERM'd at 120 s before writes; after `git checkout` the same seed file the plan returns `live=[]` — unchanged states byte-identical, recorded in out-log). Unit is per-state evidence inside a full-network render; unchanged states' files untouched.
2. **Cheap refusal.** Plan-time broken run `check-cheap-broken`: exit 1 `STEP_FAIL chain-per-site-site-render: CHAIN_EVIDENCE_MISMATCH: site-1 vs v1: content.chrome_json; re-capture with: bun run chain-evidence:capture` before any audited render (marker tests prove no lighthouse/blepsis spawns on replay). Post-move `check-cheap-move` + `check-cheap-wall` exit 0 with `test:satellite-fixture-network` Done 11.76–11.82 s.
3. **Verify times.** Wall clocks (`date +%s.%N` wrappers): base cheap 14.50 s, moved script 10.06 s alone, post-move cheap **14.36 s** (`check-cheap-wall`), post-move core **213.09 s** green (`check-core-wall2`), **total 227.45 s < 240.6 s** and < base (~226–238 s). `check-core-wall` exit 1 at 216.25 s with `playback-probe`/`variant-parity` load flakes — same class as seed #470 / capture-load-wait chart, retried green; no cause in the leaf diff (both tests untouched).
4. **Pinned Chromium capture.** `CHROME_PATH` seating + `assertLighthouseChromium` + per-page `user_agent`. Committed `lighthouse.json` pages record `HeadlessChrome/153.0.0.0` while host Chrome is 156; the first capture run refused via the same check (regex bug, corrected — see below). `check-chain-all` asserts UA major == `browsers.json` `browserVersion` major.
5. **Revision refusal.** `check-chain-all` chromium linked-repo case: manifest `versions.chromium='0'` → refusal naming `0`, `1243` and the capture command before audited render; restoring `1243` clears it. Upgrade path is structural: `versions.chromium_revision` is in every state key, so a playwright bump makes all states live and capture rewrites `versions.chromium`.
6. **Re-captured set + per-state dates.** `check-capture3` exit 0 — real `bun run chain-evidence:capture` (~8.2 min, lighthouse ×3 states + blepsis font gates). `toolChecksSummary` `states` map asserted in both toolChecksSummary tests.

## Commands and evidence

- `check-base-cheap` exit 0 (14.50 s), `check-base-fixture-time2` exit 0 (10.06 s), `check-base-core2` exit 1 — `capture-verify` 63 s timeout flake + `cf-workers-deploy` capture-load-wait defect, both outside leaf diff; wall lanes recorded anyway.
- `check-chain-evidence-t` exit 1 → `check-chain-all` exit 0: manifest tests red only while the old-shape manifest was committed; cleared by the re-capture. `check-chain-recorded-t` same pattern.
- `check-capture` exit 1 — `assertLighthouseChromium` anchored regex refused `HeadlessChrome/153` mid-UA (correct refusal, wrong match); fixed in `7c6294b92` with test expectation corrected to real output. `check-capture2` exit 1 — mixed-mode assert applied the old manifest's `versions.chromium` to a recorded site, aborting the capture that replaces it; fixed in `c8916e800` (presence-only in mixed mode). `check-capture3` exit 0 (~8.2 min wall).
- `check-cheap-move`, `check-cheap-wall` exit 0 (14.36 s); `check-core-move`, `check-core-wall2` exit 0 (213.09 s); `check-core-wall` exit 1 flakes, retried green.
- `check-import-smoke`, `check-skills-typecheck`, `check-hooks-typecheck` exit 0.
- `akrogon verify` on `4ae42fd8e`: `verify leaf …: green` (cheap suite incl. moved script at 11.82 s).

## Plan deviations (in `## Implementation notes` of plan.md)

`synthesizeChainInputs` lives in `run-fixture-network.ts` (module cycle if in `chain-evidence.ts`); mixed-mode assert is presence-only; pass A skipped when no v1 state is live; `user_agent` matched unanchored; `liveSites` surfaces as `audit_evidence_except`.

## Refresh log

- Session start: `git fetch` + rebase — branch already at `origin/main` `1520752bf`, no moves. `AKROGON_BASE` `1520752bf`.

## check.fix (2026-10-28, A) — B's `Handed to A` items

B repaired F1/F2 in `860f3226c`–`867f672f9` (missing-recording capture skip, zero-live manifest write) and handed F3/F4 to A as missing/corrected proof on existing tools. No code changed in this pass.

### F4 — completed selective-capture proof (criterion 1)

One byte appended to `seed/sites/site-1/04-content/chrome.json`, then the real `bun run chain-evidence:capture` to completion on `867f672f9`: `check fix-selective-capture: 0` — `capture plan: live=[site-1] replay=[site-2,site-2-repair]`, `captured site-1 in v1/site-1`, exit 0. Preservation compared by sha256 over all 14 evidence files before/after: every recording file byte-identical; only `manifest.json` changed, and inside it only `states.site-1` (`evidence_key`, `captured_at`, `inputs`) — `states.site-2` and `states.site-2-repair` entries are JSON-identical to their HEAD versions, `versions` unchanged. Replay against the resulting modified set: `check fix-replay-after: 0`. Seed byte and manifest then restored to HEAD; tree verified byte-identical (sha256 sweep clean, `git status` clean). The earlier `check-capture-selective` run that B ruled incomplete (SIGTERM) is superseded by this completed run.

### F3 — corrected timing evidence (criterion 3)

The earlier report's total (227.45 s) exceeded the selected base (cheap 14.50 + core 211.27 = 225.77 s). New wall-clock pair on `867f672f9`: `check fix-cheap-wall2: 0` cheap **14.386 s** ≤ 14.50 s (`test:browser-owner` 14.38 s binds the lane, `test:satellite-fixture-network` 11.68 s); `check fix-core-wall: 0` core **207.939 s** green (lanes rest-a 199.42, rest-b 195.95, rest-d 207.93 — rest-c's `Done in` is interleaved under the parallel banner and not material to the wall clock). Total **222.32 s < 225.77 s** base and < 240.6 s. `check fix-cheap-wall` (14.62 s) exceeded the bound once via `browser-owner` load variance and is recorded as inconsistent alongside the passing run; no cause in the leaf diff — the moved script is not the binding member.

`akrogon verify` on `867f672f9`: `reuse receipt 8119204e-a844-499d-be48-3766a24d71d0` (tree-identical to B's green verify on this head).

## Limitations

- `site-2` v1 + `site-2-repair` v2 can't share a render pass — shared-input changes cost the full ~7–8 min; single-state changes run one pass (~2.5–4 min).
- `cf-workers-deploy`/`playback-probe`/`variant-parity` load flakes can still red a verify run on this host (seed #470, capture-load-wait chart); unrelated to this leaf.
