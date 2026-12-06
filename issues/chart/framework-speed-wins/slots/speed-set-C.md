# Fork notes: speed-set (slot C)

## Ownership audit (live leaves & `CHART.md`)

`map-merged.md` missed three live owners and one closed chart:
- **C1**: `shared-workflow-trim-area` (`design.md:240`, `implement`) owns `release-drop.test.ts`; `verify-area-collapse` + `verify-lane-ledger` touch `test:stop-census`.
- **C2**: unowned in logic; touches `package.json` (`blocked-by: verify-area-collapse`).
- **C3**: `satellite-chain-trim-area` (`chain-capture-private-browser.test.ts`), `deploy-trim-area` (`deploy-core.test.ts` ×2), `satellite-render-trim-area` (`page-measure.test.ts`), `emdash-trim-area` (`import/first-boot/end-offer.test.ts`), `satellite-plan-trim-area` (`network-plan.test.ts`).
- **C7**: `deploy-trim-area` (`deploy-core.test.ts`, `merge`), `emdash-trim-area` + `verify-area-lanes` (`add-offer-sitemap.test.ts`).
- **C8**: `satellite-plan-trim-area` (`network-plan.test.ts`), `emdash-trim-area` + `emdash-shared-setup` (`emdash-kit/local-dev*.test.ts`, though `emdash-shared-setup/design.md:43` excludes `startLocalEmDash`), `lean-astro-lane` (`stops.md` Q1 may delete `lighthouse-floor`).
- **B3**: `verify-lane-ledger` (`plan.synthesis`) + `verify-area-lanes` own `run-verify-stages.ts`; `hook-cli-trim-area` owns `run-with-root-state-guard.test.ts`.
- **Walk charts**: `lean-batch-context` (`pending map`) owns **C4, B2**; `lean-website-blueprint` (`pending map`) owns **B4**; `lean-astro-lane` owns `run-gates.ts` (**C5**). **Gap**: `lean-walk-control/CHART.md` closed all forks (`Open forks: none`, `leaves` taken) and owns **B5, B6** *plus* `verification-gates.ts` in **C5** (`lean-astro-lane/CHART.md` Off route). Unowned: **C5 capture/variant pools**, **C6**, **D1**, **D2**.

## Q1: Test-loop leaves
- **Pick**: **(b) + C2 (+ B3 per Q4)**: hand off **C1, C2, C3, C7, B3** `blocked-by` their live owners; defer **C8**. C1+C2 cut `cheap` (V3 never skips `cheap`, `lane-cache.md:1`); C3+C7 cut heavy-chain CPU and 25% of rescues + 4 ejections/wk. Cost: 5 small leaves, 0 tokens.
- **Rejected**: **(a)** builds C8 before trims/V2/V3/`lean-astro-lane` settle its files; **(c)** leaves 40–51s recursive `cheap` and 105s `.rejects` spins running through every `lean-*` leaf.
- **Evidence**: C1 `50.88s` solo (49/49 `cheap` logs, D); C2 `15.8->3.6s` & `9.4->2.6s` cross-worktree (C); C3 `chain-capture-private-browser.test.ts` `105.6s` solo with 6 `.rejects` (`LESSONS.md:14`); C7 10+10 failures in 7d (`verify-runs.jsonl`).
- **Pitfalls**: `shared-workflow-trim-area` may cut `release-drop.test.ts:54-94` -> check merged diff before starting C1; time C3 files first so only proven-slow `.rejects` change.
- **Missed**: C2 belongs with C1 (un-skippable by V3).

## Q2: Walk-side candidates
- **Pick**: **(a)** minus D1/D2: route **C4, B2** -> `lean-batch-context`, **B4** -> `lean-website-blueprint`, `run-gates.ts` -> `lean-astro-lane`; chart **C5 (capture/variant pools)** and **C6** here; hold **B5, B6, `verification-gates.ts`** for post-`lean-walk-control` (closed forks). Drop **D1** (`1–3m/wk`) and **D2** (`1–2m/wk`).
- **Rejected**: **(b)** collides with handed charts; **(c)** strands unowned C5/C6 wins helping both L and W.
- **Evidence**: `CHART.md` audit; `test:meta-content-coverage:unit` `273.7s`, `test:satellite-network` `410s`, `one-client-link-e2e` `84.7s` (`deploy-trim-area` log).
- **Pitfalls**: Saved manifests exclude navigation (`map-D.md:42`) -> require paired full-run timing; cap Pages deploy concurrency at 3 for API limits.
- **Missed**: `lean-walk-control` has no open forks, so silent `INTAKE.md` routing drops B5/B6/`verification-gates.ts`.

## Q3: Seat count (B1)
- **Pick**: **(b)** wait for C1, C3, and V3 (or K1).
- **Rejected**: **(a)** `max_active` dropped 7->4 on Dec 2 (`0cf036cc`) at load 25; land holds stall `1.37` seat-h/verify-h (`18.4–37.3 h/wk`), so 6 seats today worsens waits/contention.
- **Evidence**: `issues/timings.jsonl`, `map-B.md` S4, `INTAKE.md`.
- **Pitfalls**: Drift -> auto-trigger once `cheap <15s` and median verify `<6m`.

## Q4: Verify deadline (B3 vs K2)
- **Pick**: **(a)** B3 in `run-verify-stages.ts` (`blocked-by: verify-lane-ledger`) + K2 to akrogon.
- **Rejected**: **(b)** K2 alone kills the whole verify without naming the hung lane or saving sibling results.
- **Evidence**: `b940066b` ran `289.9m` (`verify-runs.jsonl`), stalling seats `17.6h` (`map-B.md` B3).
- **Pitfalls**: False kills -> bound `>=45m` (`2.5×` slowest honest run) + env override.

## Done-criteria (leaves handed off here)
- **C1**: `release-drop.test.ts` stops spawning `framework:verify:cheap` in `cheap`; paired `cheap` wall drops `>50%`, CPU `>40%`; planted scoreboard leak in `release-build.ts` fails both `cheap` and core consumer lane.
- **C2**: `run-typecheck.ts` seeds `.temp/tsc/*.tsbuildinfo` cross-worktree; warm `hooks:typecheck`+`skills:typecheck` drop `>=3×`; planted TS error exits non-zero identically to cold `tsc`.
- **C3**: Heavy `.rejects` replaced in proven-slow files + static `cheap` ban; `chain-capture-private-browser.test.ts` drops `>=30s`; planted resolving promise fails helper and planted `.rejects` fails `cheap`.
- **C7**: `deploy-core.test.ts:11178` & `add-offer-sitemap.test.ts` pass `20/20` under CPU contention; planted broken settle merge / missing sitemap entry fails deterministically.
- **B3**: `run-verify-stages.ts` kills any lane past deadline, exits non-zero naming it, finishes siblings; proven with 200ms deadline on sleeping lane + normal lanes green.
- **C5 (pools)**: Bounded pool in `site-capture.ts` & `review-variants.mjs`; paired `site-capture-by-unit.test.ts` & variant audit drop `>=40%`; manifest/tile hashes identical and planted defect caught.
- **C6**: Bounded per-site pool (`3–4`) in `render-sites.ts`, `prepare-rendered-review.ts`, `run-network.ts`; paired 6-site `one-client-link-e2e` drops `>=35%`; ordered ledger/artifacts identical and planted site halt fails closed.
