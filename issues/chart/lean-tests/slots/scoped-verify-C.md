# scoped-verify — consultant C

## Picks

- **Q1 — Pick (a), with one small out-of-merge smoke**: Delete every test case and custom runner in `framework:verify` that builds a site (`astro build`, emdash conversion, whole-site satellite render), boots a dev/preview server, wrangler/workerd, or drives a browser — kept spines included. Keep fast (<1 s) in-process port-0 mock HTTP doubles (`forks/scoped-verify.md:12`). Replace every P1–P11 or risk-area only-catcher in the same diff, proven red under a plant. Keep one tiny on-demand/pre-release smoke outside merge verify (see Challenge).
- **Q2 — Pick (a), framework-side now, with two guardrails**: Run `framework:verify:cheap` on every merge, then let `.claude/hooks/scripts/run-verify-stages.ts` pick only the touched area lanes from `AKROGON_BASE` (already exported by `/home/ivan/Work/infra/akrogon/src/run-check.ts:430` via `src/verify.ts:1355`). Guardrail 1: when `HEAD === AKROGON_BASE` (akrogon base-compare pass, `akrogon/src/verify.ts:1368`) or diff is empty/failed/unset, run all lanes so base-compare never skips lanes and falsely blames a leaf. Guardrail 2: scan literal repo-path/spawned-script edges (`verify-area-lanes/implementation/classify-heavy.ts:356-397`) alongside TS imports (`renderer-sweep-gate.ts:127-251`), because **184 files** under `.claude/skills/` call other skills via spawned CLIs, JSON schemas, kits, or `.md` reads without a TS `import`. Reject (b) (V3 is a hash cache + long ledger wait, not diff-scoping) and (c) (too coarse: `seo` bundles unrelated backlink, technical-seo, and satellite skills).
- **Q3 — Re-cut cleanly under fresh slugs**: Stop and retire `slow-case-cut-landed` (already started, `plan.synthesis` only), `slow-case-cut-emdash`, `slow-case-cut-satellite`, `verify-area-lanes` (`check.review`), V2 `emdash-shared-setup`, V3 `verify-lane-ledger`, and `rejects-swap-rest` (blocked on V2 and `slow-case-cut-*`, `issues/open/framework-speed-wins/rejects-swap-rest/state.yaml:14-15`; `.rejects` inflation only hits heavy promises, `learnings/LESSONS.md:3`). Replace with four area heavy+slow cuts (`cut-heavy-emdash`, `cut-heavy-astro-deploy`, `cut-heavy-satellite`, `cut-heavy-hooks`) plus one new `verify-scoped-collapse` superseding `verify-area-collapse` (contracts lock) to wire flat light area lanes + the Q2 scope gate + wiring/size/proof brakes + `#1015` rerun fix.

## Challenge the operator

- **Strongest case against Q1 (a) (last 30 days, 2026-11-06..2026-12-06, 912 merge runs, 388 final reds, 168 red→fix→green pairs)**: Real build/server/workerd/browser tests caught **5–6 real product defects** (~1–2/week) that small-input tests would have missed:
  1. `verify-form-delivery.ts` Playwright route lag causing false `submit_timeout` blocking launches (`de0263e88b`, 2026-11-13).
  2. `startLocalEmDash` crashing under Node/Playwright with `Bun.sleep is not a function` (`d12017a6a2`, 2026-11-19; Bun unit tests stayed green).
  3. Real `workerd` throwing HTTP 500 on mutated `env.ASSETS` headers and path-derived ETags (`learnings/history/2026-11-28-workerd-asset-etag-per-file-path.md:16`, `2026-11-25-miniflare-dispatchfetch-under-bun.md`; JS `Response` mocks miss live Cloudflare Worker 500s).
  4. Fresh-clone `.env.production`/`SITE` build failure (`5ae10d54`, 2026-11-29) and `NODE_ENV=test` leaking a 36 KB dev Svelte runtime into production Astro builds (`learnings/history/2026-12-01-node-env-test-leaks-into-builds.md:5`) — broken fresh-clone deploys or dev JS bundles shipped to client sites.
  5. Multi-frame Chrome CDP service-worker race in `unchanged-output.ts` causing false deploy halts (`b3ea2a1b63`, 2026-12-06).
- **Strongest case against Q2 (a) (last 30 days)**: **0** defects reached `main` from an unrun other-blueprint test (full verify ran on every merge; `2026-11-20-capture-inputs-stranded-by-stamped-page-plan.md` reached `main` and burned 2 paid captures because *no* test checked capture inputs, while `2026-11-12-changed-halt-message-sibling-test.md` was same-skill). However, **6** merge reds crossed skills via spawned CLIs, `.md`, or schemas (`status-facts`, `flatten-variant-optional`, `provider-site-citations`, `photo-gate-holds-reply`, `brief-direction-kinds`, `page-data-derivation`) — pure TS import closure alone would miss them unless Guardrail 2 scans path/spawn edges.
- **Does this change the pick?** Keep Q1 (a) and Q2 (a) for every merge: those 5–6 catches/month currently cost **64.2%** of logged test work, **100%** of core's 849 s critical path, and most of the 70 rerun rescues. Smallest shape to keep those catches at **0 s merge cost**: add Guardrail 2 to Q2 (a), and keep **one tiny nightly / pre-release smoke** outside `framework:verify` (1 thin Astro build, 1 workerd check, 1 EmDash/satellite smoke — ~1–2 min once before release, never per merge).

## Audit (latest green land: `524d4f7e`, sha `0841e3243b`, `rejects-swap-landed`)

Full first-leg log: `issues/open/framework-speed-wins/rejects-swap-landed/implementation/check-verify-1796573963125-1646549.log` (post-`emdash-trim-area`, identical non-`issues/` code to HEAD; +5.8 s 1-test rerun). Land totals: **real host CPU 9,343 s** (2h 35m 43s, systemd `akrogon-run-2ddbe4b8.scope`, +3.4 s rerun; peak 35.9 GB), **wall 898 s** (14m 58s; `verify-runs.jsonl`: 903.9 s + 5.8 s rerun; cheap 48.9 s, core 849.0 s). Total logged test+runner work: **10,494.9 s** (8,608.4 s across 12,129 bun cases + 1,886.5 s custom runners). Excludes fast <1 s port-0 mock doubles and framework git-release tests (`test:factory-update` 365.5 s, `release-drop.test.ts` 45.0 s).

| Scope (blueprint / skill / workspace) | Files | Runners | Heavy cases | Log s |
|---|---:|---:|---:|---:|
| blueprints (`.claude/workspaces/*/blueprints/`) | 0 | 0 | 0 | 0.0 |
| skill: `dev-build-emdash` | 27 | 0 | 167 | 2,133.1 |
| skill: `dev-build-astro` | 11 | 10 | 76 | 1,311.1 |
| skill: `dev-render-satellite` (`sweep-gate` skipped at 0.9 s) | 33 | 1 | 231 | 719.3 |
| skill: `_shared` (`page-measure`, `form-delivery`, `check-site-design`, `browser-owner`, `satellite-site-capture`) | 13 | 0 | 176 | 664.5 |
| workspace: `seo/satellite-network` | 8 | 1 | 38 | 413.2 |
| skill: `test-verify` (`site-capture*`, `storefront-*`, `text-contrast-reuse`) | 5 | 0 | 39 | 386.7 |
| skill: `test-audit-satellite-network` (`run-fixtures.ts`) | 0 | 1 | 0 | 325.5 |
| skill: `test-audit-design-impeccable` (`motion-probe`, `playback-probe`, `variant-review`) | 6 | 2 | 12 | 290.5 |
| hooks (`.claude/hooks/tests/`: `page-data-build-entry`, spines, `build-routes`, isolation) | 11 | 0 | 76 | 231.6 |
| skill: `dev-cf-workers-deploy` (`emdash-build-site`, `deploy-core` heavy cases, Miniflare) | 4 | 0 | 44 | 142.2 |
| skill: `arch-plan-satellite-network` (`one-client-link-e2e.test.ts`, 6-site `render.js`) | 1 | 0 | 1 | 117.9 |
| skill: `dev-lens-connector` (`selection-rendered.test.ts`) + `workflow/scripts/e2e` (3 unwired) | 4 | 0 | 1 | 2.0 |
| **Total heavy (build / server / wrangler-workerd / browser)** | **123** | **15** | **861** | **6,737.6** |

- **Share**: **64.2%** of logged test+runner work (`6,737.6 / 10,494.9 s`) and **100%** of core's 849.0 s wall critical path (`test:emdash-conversion` = 849.02 s). Per-case CPU is not logged (`verify-fixture-builds/slots/map-merged.md:29`), so real CPU share tracks logged work (~60–65%, ~5,600–6,100 of 9,343 CPU-s).

## Kept spines and P1–P11 / risk-area only-catchers removed by Q1

- **Kept spines removed whole (3 + sweep)**: `dev-build-emdash/test/spine.test.ts:8,18` (129.0 s) → fast JSON/template conversion + route-map test; `dev-build-astro/test/thin-build.test.ts:41,521` (6.7 s) → `build-entry.ts` derivation/thin-form check without `astro build`; `satellite-network/test/run-fixture-network.ts:851` (33.5 s) → fast stage-wiring + single-page `render-page` check; `dev-render-satellite/test/record-expectations.ts` (sweep) → manual/release check on `renderers/` bumps.
- **Kept spines trimmed to fast replay stages only (4)**: drop `astro build` in `hooks/tests/schema-spine.test.ts:373` (stages 8–9), `composition-spine.test.ts:1643` (stages 11–12), `csp-spine.test.ts:236` (stage 4; stage 6 already stubs `cloudflare:workers`), `media-intake-spine.test.ts:1464` (stage 6) → feed tiny pre-built HTML/header fixtures into each post-build gate. All other kept spines (`ia`, `client-voice`, `backlink-audit`, `technical-seo`, `unit-outcome`, `satellite-review`, `extract-template-family`, `family-membership`, `homepage-chain`, `factory-update`) survive Q1.
- **P1–P11 & risk-area only-catchers**: P1–P9 are untouched (fast hook/settings tests). Removed only-catchers needing fast replacements: **P11** `dev-render-satellite/test/text-gate.test.ts` (34.8 s) + emdash `static-parity`/`add-offer-sitemap` noindex checks → direct `gateNetworkText` routing test + robots/sitemap emitter unit tests; **login/access & Worker contract** `upload-review-rejection.test.ts`, `worker-response.test.ts`, `media-range.test.ts`, `deploy-core.test.ts` Wrangler-bundle case → call Worker `fetch(req, fakeEnv)` in-process with an immutable-header `Response` wrapper (like `csp-spine.test.ts:26`); **data loss** `removal-persistence.test.ts`, `add-offer.test.ts` (`RECEIPT_DRIFT`/`ENTRY_ID_CONFLICT`), `export.test.ts`, `first-boot.test.ts` rollback → port-0 sub-second mock EmDash REST API; **outside services** `verify-form-delivery.test.ts` (73.8 s), `consent-ad-signals.test.ts` (29.0 s), `emdash-build-site.test.ts` (82.5 s) → synthetic event-stream classifier, JS consent state-machine test, and `buildEmdashProject` env/argv unit test with stubbed spawn.

## Q2 framework-side and impact on V2, V3, `verify-area-lanes`, `verify-area-collapse`

- **Framework-side only? Yes.** Implemented inside `.claude/hooks/scripts/run-verify-stages.ts` using `AKROGON_BASE` (already exported by akrogon), with Guardrails 1 & 2 above; `framework:rerun` works unchanged; `decideSlow` (`akrogon/src/verify.ts:578`) may emit harmless `merge-slow` notices on full-fallback runs.
- **Impact**: **V2** (`emdash-shared-setup`, `verify-fixture-builds/CHART.md:5`) → retire (no emdash builds left to share). **V3** (`verify-lane-ledger` + `verify-lane-skip`, `verify-input-cache/CHART.md:5`) → retire for framework (diff scoping replaces input-hash caching with no ledger wait). **`verify-area-lanes`** (`check.review`) → stop & retire (builds the now-empty `framework:core-heavy` chain). **`verify-area-collapse`** (`plan.synthesis`) → supersede under a fresh slug (`verify-scoped-collapse`), because its locked brief mandates `framework:core-heavy` (`brief.md:7,34,46-48`).

## Wrong facts in `forks/scoped-verify.md`

1. `forks/scoped-verify.md:35` names `.claude/hooks/scripts/renderer-sweep-gate.ts` — file does not exist; real path is `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` (`package.json:229`).
2. `forks/scoped-verify.md:19,36` calls all three `slow-case-cut-*` leaves unstarted — `issues/open/lean-tests/test-trim/slow-case-cut-landed/state.yaml:9-10` is already started (`busy_since.A: 2026-12-06T16:20:19.508Z`, active worktree).
3. `forks/scoped-verify.md:36` lists `verify-area-lanes (check.fix)` — `issues/open/lean-tests/test-trim/verify-area-lanes/state.yaml:2,8-9` is in `check.review` (`busy_since.B: 2026-12-06T16:27:15.627Z`).
4. `forks/scoped-verify.md:16` describes V3 as "The same scoping, built by the akrogon door" — V3 (`issues/open/verify-input-cache/verify-lane-ledger/brief.md:5-11`) is a framework-side input-hash cache + shadow ledger, not diff-scoping and not an akrogon code change.
5. `forks/scoped-verify.md:15` assumes `renderer-sweep-gate.ts`'s import closure needs no extra edges and works on every merge run — it traces TS imports only (missing 184 cross-skill spawn/data/doc refs) and `git diff $AKROGON_BASE HEAD` is empty on akrogon base-compare passes (`akrogon/src/verify.ts:1368`). Also no blueprint folder holds tests (`.claude/workspaces/*/blueprints/` = 0 test files).
