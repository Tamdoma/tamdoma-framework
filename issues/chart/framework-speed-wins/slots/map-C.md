# Map: framework-speed-wins (slot C)

## 1. Where the time goes (top 5 sinks)

Pause-adjusted (no `repo_pause`), per week over 14d (Nov 22–Dec 6) / 7d (Nov 29–Dec 6):

1. **`implement` + adhoc checks (L)**: `98.0`/`123.0 h/wk` (avg `55.7m`/`99.7m`, 45.3% of `271.8 h/wk` active leaf-hours); `30.0–31.8 h/wk` `adhoc_check` (`5,779–5,891/wk`). (`issues/timings.jsonl`, `issues/log.jsonl`)
2. **Review/repair/fix churn (L)**: `106.9`/`62.1 h/wk` (22.8%); `1.53` repair rounds/leaf (`1.07` review, `0.46` merge; 14d `rev->rep=274`, `rep->fix=227`). (`issues/log.jsonl`, `issues/chart/lean-scoreboard/baseline/fix-loop.md`)
3. **`plan.synthesis` (L)**: `62.3`/`63.0 h/wk` (avg `25.2m`/`22.8m`, 23.2%). (`issues/timings.jsonl`, `issues/log.jsonl`)
4. **Merge verify + `cheap` + flakes + waits (L)**: `merge` `56.6`/`23.7 h/wk`; `verify` `28.0` (`168/wk`, med `545s`) / `22.6 h/wk` (`102/wk`, med `687s`, `40/102` rescued, `25/102` final red). Leaf `cheap` `189–314/wk` (`40–51s`; `release-drop.test.ts` `43.5s` recursive `cheap`, cold `tsc` `23.1s` CPU). Blocked `check_start wait_ms` (`<1h`): `18.4 h/wk` (7d, 180 waits). (`issues/verify-runs.jsonl`, `issues/merge-attempts.jsonl`, `issues/timings.jsonl`, `package.json:192`)
5. **Client opening reads + serial capture/gate/satellite loops (W)**: `.claude/scoreboard/bench/results.jsonl` transcripts spend **28–31% of wall time** reading handoff/inputs (`page-brief` `31.4s/102.1s`, 16/29 turns, `1.39M cacheRead`; `seo-plan` `52.0s/189.0s`, 18/36 turns, `2.10M cacheRead`; `parallel-pages` `8.8s/78.6s`, 6 `Read`s for `16.3 KB`). `site-capture.ts`, `verification-gates.ts`, `run-gates.ts`, `review-variants.mjs`, `render-sites.ts`, `prepare-rendered-review.ts`, and `run-network.ts` loop serially.

## 2. Candidates (best first)

### C1 — Stop recursive `framework:verify:cheap` in `release-drop.test.ts` (L)
- **Changes**: `.claude/scoreboard/release-drop.test.ts:54-94`, `package.json` (`test:stop-census`, new core lane for detached consumer `cheap`).
- **Saved/wk**: **2.5–4.5 h/wk wall + 10–16 CPU-h/wk**. `test:stop-census` is `50.88s` solo (other 4 files `0.50s`) because line 86 spawns `framework:verify:cheap` recursively inside `cheap`, doubling CPU across `291–481` cheap+merge runs/wk (`~30s × 291..481`). `verify-area-collapse` keeps `test:stop-census` in `cheap`.
- **Quality**: `cheap` keeps ~1s `buildReleaseCommit` + `ls-tree` + `package.json` checks; detached consumer `cheap` moves to a V3-skippable `core` lane.
- **Cost**: Neutral (halves `cheap` CPU). **Size**: Small.
- **Risk/removal**: Stripped-tree cheap drift caught at merge core on `package.json`/`release-build.ts` edits.

### C2 — Cross-worktree incremental `tsc` cache (L)
- **Changes**: New `.claude/hooks/scripts/run-typecheck.ts`, `package.json` (`hooks:typecheck`, `skills:typecheck`, `fingerprint:typecheck`). Seeds `.temp/tsc/<name>.tsbuildinfo` (relative paths) from `${XDG_CACHE_HOME:-~/.cache}/tamdoma-tsc/` and runs `tsc --noEmit --incremental`.
- **Saved/wk**: **1.5–2.5 h/wk wall (with C1, `cheap` drops `40–51s -> ~10–15s`) + 2.0–2.8 CPU-h/wk**. Benchmarked across separate worktrees: `hooks:typecheck` `15.76s -> 3.62s` (4.4×; caught planted `TS2322` in `4.17s`); `skills:typecheck` `9.36s -> 2.59s` (3.6×). Saves `~19 CPU-s × 291–481/wk` + `0.6 h/wk` adhoc `tsc`.
- **Quality**: Same `tsc 5.9.3` + `tsconfig.*.json`; content-hashed invalidation.
- **Cost**: Neutral (~75% less typecheck CPU). **Size**: Small.
- **Risk/removal**: Corrupt `.tsbuildinfo` -> atomic temp+rename; auto-delete+cold-retry on crash.

### C3 — Remove Bun `expect().rejects` 50–100× spin in heavy tests (L)
- **Changes**: Replace `await expect(<heavyPromise>).rejects` with `try/catch` helper across 32 heavy/browser/build test files (`chain-capture-private-browser.test.ts:314,337,407,421,483,500`, `dev-cf-workers-deploy/test/deploy-core.test.ts` 169×, `dev-cf-pages-deploy/test/deploy-core.test.ts` 33×, `page-measure.test.ts` 7×, `network-plan.test.ts` 4×, `dev-build-emdash/test/{import,first-boot,end-offer}.test.ts`) + static `cheap` ban (retires `LESSONS.md:14`).
- **Saved/wk**: **3.5–6.5 h/wk wall & CPU**. `LESSONS.md:14` proved `105–128s -> 0.9s`; `chain-capture-private-browser.test.ts` runs `105.6s` solo (`113s` in merge) with 6 `.rejects` calls (`~2–2.5m × 102–168` merges/wk).
- **Quality**: Identical error assertions; helper fails if resolved. **Cost**: Neutral (cuts spin-loop CPU driving load avg 25). **Size**: Small–Medium.
- **Risk/removal**: Regrowth -> permanently blocked by static `cheap` check.

### C4 — Inline handoff JSON + declared `reads` in `context-build.ts` (W)
- **Changes**: `.claude/skills/_shared/scripts/context-build.ts:155,310-327` (drops `handoffText`; only `design-variant-batch` uses `batch.inject.create`), `batch.inject` on the other 6 batch skills (`write-batch`, `write-satellite-batch`, `arch-template-build-batch`, `design-compose-batch`, `dev-extract-batch`, `test-rendered-satellite-batch`), plus budgeted input inlining on prep/plan routes.
- **Saved/wk**: **~12–22m/walk (~3–6 h/wk at 15–20 walks/wk)**. Transcripts prove `8.8s` (6 `Read`s, `16.3 KB`) per `parallel-pages` worker, `31.4s` (16 turns) in `page-brief`, and `52.0s` (18 turns) in `seo-plan` reading handoff/inputs first.
- **Quality**: Same files under `checkFit` and path-scope; `pretool-read.ts`/`posttool-read.ts` require no `Read`.
- **Cost**: **Lower (~15–30% tokens, ~$3–$8/walk)** via 4–12 fewer `50K–120K`-token `cacheRead` turns/dispatch. **Size**: Medium.
- **Risk/removal**: 280 KB `checkFit` cap -> strict byte budget (16 KB/file, text-only; skipped paths remain listed).

### C5 — Parallelize serial browser-capture & verification-gate loops (L + W)
- **Changes**: `finished-site-review/site-capture.ts:1024,1036,1169` (4-page pool, shared browser), `review-variants.mjs:139,229` (2–4 contexts, shared browser), `.claude/hooks/infrastructure/verification-gates.ts:603,801` and `dev-build-emdash/scripts/run-gates.ts:16,126,162` (bounded async `spawn` replacing serial `spawnSync` on read-only dist gates).
- **Saved/wk**: **1.5–3.0 h/wk (L) + 1–2 h/wk (W)**. `test:meta-content-coverage:unit` takes `273.7s` (`site-capture` `151s+`); 2.5–3× faster capture + ~2× faster `run-gates.ts` saves `~2.5–4m`/affected merge and `~3–6m`/walk.
- **Quality**: Sorted deterministic manifests/output; isolated CDP contexts and read-only gates. **Cost**: Neutral. **Size**: Medium.
- **Risk/removal**: Host load -> `TAMDOMA_CAPTURE_CONCURRENCY` cap (default 4 pages / 2 variants; 1 override).

### C6 — Bounded per-site concurrency in satellite render, capture, deploy (L + W)
- **Changes**: `dev-render-satellite/scripts/render-sites.ts:931`, `prepare-rendered-review.ts:741,750`, `dev-cf-pages-deploy/scripts/run-network.ts:177,201` (concurrency `3–4`, ordered ledger/log writes).
- **Saved/wk**: **1.5–3.0 h/wk (L) + ~10–25m per 6–15 site network (W)**. Speeds `one-client-link-e2e.test.ts` (`84.7s`), `test:satellite-network` (`410s`), `test:render-satellite` (`159s`), `test:audit-satellite-network:unit` (`199–369s`), and real network builds/deploys ~2.5–3×.
- **Quality**: Per-site `siteArtifactRoot` isolation; locked ledger writes in `config.sites` order. **Cost**: Neutral. **Size**: Medium.
- **Risk/removal**: Cloudflare rate limits -> deploy concurrency `3` (`TAMDOMA_SITE_CONCURRENCY`) with existing backoff.

### C7 — Fix top 2 live merge-verify flakes (L)
- **Changes**: `dev-cf-workers-deploy/test/deploy-core.test.ts:11155-11179` (fire settle bound after page records pending `/sw.js`, not server receipt; failed twice today on `technical-seo-spine`, 10× rescued in 7d = 25% of rescues) and `dev-build-emdash/test/add-offer-sitemap.test.ts` / `helpers/offer-hub-publish.ts` (6× rescued + 4× final-red in 7d).
- **Saved/wk**: **2.5–4.0 h/wk** (4 ejections × ~40m verify+repair+re-verify + 16 reruns + lower `wait_ms`).
- **Quality**: Same assertions, deterministic triggers. **Cost**: **Lower** (~4 fewer `check.repair` turns/wk). **Size**: Small.
- **Risk/removal**: Next flake -> `#189` rescue-seed flags repeats.

### C8 — Snapshot & parallelize kept non-emdash recovery/deadline tests (L)
- **Changes**: (1) `network-plan.test.ts:4710-4788` (`replan c10`, `101.4s`): snapshot pre-rerun dir once (instead of 35 serial setup+plan cycles) and run 34 isolated SIGKILL probes at concurrency 6–8 (`101s -> ~14s`); (2) `emdash-kit/local-dev*.test.ts` (`245.3s`, 93% of `test:emdash-kit`, outside V2): replace hardcoded `>30s` sleep and 11 `astro dev` starts with stub-server deadline/restart proofs + 1 real `astro dev` smoke; (3) `lighthouse-floor.test.ts:789` (`32.4s`): short FCP wait on `NO_FCP` (if kept).
- **Saved/wk**: **2.5–4.5 h/wk post-V3 (6–8 h/wk today)** off serial heavy chain (`~3.5–5m`/affected merge).
- **Quality**: All 34 SIGKILL probes, deadline cleanup, and real `NO_FCP` preserved. **Cost**: Neutral. **Size**: Small–Medium.
- **Risk/removal**: Sequence after `satellite-plan-trim-area` and `lean-astro-lane` `stops` Q1.

## 3. Forks

- **F1 (C4)**: (a) 7 batch skills only, vs (b) also budgeted handoff + `inputs` on prep/plan routes.
- **F2 (C2)**: (a) Cross-worktree `tsc --incremental` (`tsc 5.9.3`, 4×), vs (b) `tsgo` (~10× cold, prerelease drift).
- **F3 (C1)**: (a) Move detached-clone `cheap` to V3-skippable `core` lane, vs (b) static release-manifest wiring check.
- **F4 (C5/C6)**: (a) Concurrency on in W and L, vs (b) `concurrency=1` under `AKROGON_RUN`.

## 4. For the akrogon door

- Re-enable merge batching: `0/794` attempts since Nov 1 batched `>1` leaf (`issues/merge-attempts.jsonl`).
- Unblock leaf `cheap`/adhoc checks during merge verify: `18.4 h/wk` (7d, `<1h`) in `check_start wait_ms` (`issues/timings.jsonl`).
- Replace `CPUQuota` with host-wide test-worker budget (35–45+ Bun workers thrash 32 threads).
- Audit `implement: inline` (`98 -> 123 h/wk`, med `18m -> 100m`) and `rebuttal` bounce (`62–107 h/wk`).

## 5. Rejected ideas

- **Drop `--isolate` on small `hooks:selftest` files**: 50 `<300ms` files ran `1.01s` (`--isolate --parallel=8`) vs `1.45s` shared.
- **Standalone `inject-context.ts` 10× `!` cache**: `0.83–0.88s`/dispatch (~45s/walk); too small standalone.
- **Delete `posttool-read.ts` (28ms/Read)**: already retired by `lean-walk-control`.
- **Parallelize `verify-lighthouse-floor.js`**: concurrent Chromium skews perf scores; `lean-astro-lane` may drop it.
- **Parallelize `local-business-website.md` phases**: conflicts with `lean-walk-control`'s single-position tuple.
- **Optimize `setup` (`bun install --backend=copyfile`)**: `0.9–1.2s` avg (`0.07–0.16 h/wk`).
- **Test trims, static emdash fixture sharing, lane cache, `CPUQuota`**: owned/decided (`lean-tests`, V2, V3, V1).
