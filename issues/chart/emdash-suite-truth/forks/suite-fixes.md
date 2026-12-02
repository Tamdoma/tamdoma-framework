# Suite fixes and lane shape

## Question

Q1. The ten offer-flow reds (`add-offer`, `end-offer`, `add-offer-publish`: `FIRST_OFFER_CHANGED ... /src/styles/app.css`, `PREVIEW_MISMATCH navigation, scripts`) and the load flake in `add-offer-sitemap`: which side changes? 1a the offer hubs and captures compare production-built output, so dev-server churn cannot enter the compare, and `comparePages` stays strict · 1b one leaf finds the cause first under a stated rule: equal served bytes for the first offer after a second offer is added, or the capture excludes a named varying input with its reason · 1c loosen `comparePages` / `unchanged-output` to ignore dev-server scripts and CSS.

Q2. The `script-execution` gate red in `spine.test.ts` and `route-fidelity.test.ts` (`containerGlobal=false loaderRequest=false`, consent_update dispatch): which side changes? 2a decision rule: run the gate on a fresh static build of the same fixture; static passes and converted fails → conversion defect fixed in the product; both fail → the fixture's analytics inputs are brought to the current contract · 2b update the fixture now · 2c relax the gate for converted sites.

Q3. `import.test.ts` "media-less package skips mapping with principals []" now receives one principal: 3a find whether any real path still exports a zero-principal package; if yes build the case through it, if no delete the case citing the commit that changed the behavior · 3b make `fill-local.ts` skip the PUT when there is no media.

Q4. Where does the directory script run? 4a its own top-level entry in `framework:verify:core`, replacing the two subset entries, with bun's in-file parallelism set from a quiet-machine measurement · 4b appended to one sequential `framework:verify:rest-*` lane · 4c split by subfolder into two or three directory scripts.

Q5. Leaf split: 5a four leaves — stale expectations (Croatian label reads the catalog; import case per Q3), consent gate (spine, route-fidelity, and the `crawl-compare.test.ts` root-routes case if it shares the cause), offer flows (Q1 plus the sitemap flake), directory lane (blocked by the other three) · 5b five leaves, one per red family plus the lane · 5c three leaves (greens, offer harness, lane).

Q6. #941 (spine heading loss) and #947 (island uid noise): 6a stay open as `sources` of the consent-gate leaf, closed by its spine-green criterion · 6b close now as delivered on the current evidence.

### Carries

- Locks: forks/signposts.md `## Taken` (1a directory script, subsets deleted, no guard; 2a EmDash directory only; 3a core lane only, measured; 4a product contract is truth unless client data regressed, tests read the source; 5a owning boundary; 6a reproduce first, reds blocking the outcome join; 7a no live outside changes).
- Map: slots/map-merged.md.
- No operator corrections.

## Findings

Round: blind notes slots/suite-fixes-A.md, -B.md, -C.md; merged slots/suite-fixes-merged.md; rebuttals slots/suite-fixes-rebuttal-B.md, -C.md. Door checks 2026-12-01 on HEAD 01b06a57e2.

- F1 Shared cause. The offer hubs (`test/helpers/offer-hub.ts` `startLocalEmDash`) and the converted-site script gate (`scripts/gate-script-execution.ts:119`) serve `astro dev`. The compares and crawl-compare hold production-built output. `startProductionEmDash` (`dev-build-astro/kit/emdash/local-dev.ts:234`) is the existing production twin. A real add-offer authenticates with `EMDASH_TOKEN` (`scripts/add-offer.ts` `TOKEN_ENV`) against a deployed build, never a dev server (A, B, C).
- F2 Offer reds. Direct probe: the only HTML diff is Vite's dev `<script type="module">` wrapper for `app.css` changing hash between captures (C, T1). B dropped 1b on that evidence. `add-offer-sitemap.test.ts` failed alone once (C) and passed alone once (B), so it is intermittent (B).
- F3 Hub token. `/_emdash/api/setup/dev-bypass` returns 403 outside dev (`node_modules/emdash/dist/astro/routes/api/setup/dev-bypass.mjs:64`). The production twin persists state in the same `<project>/.wrangler/state` D1 that fill-local seeds (`local-dev.ts:227`), and the hub mints its token on a dev start today (`offer-hub.ts:175`). Door reading, unproven: a token minted on that dev start stays valid on the production twin, so no new token path is needed. The hub also writes route and redirect files mid-test, which a built server serves only after a rebuild (C).
- F4 Gate. Static fixture build passes the gate, converted fails alone (C, T1), so the conversion side changes. B withdrew the fixture-branch prediction. Open inside the gate: the gate dispatches `consent_update` on `window` (`verify-script-execution.js` grant), the fixture bridge listens on `document` (`test/fixture/src/layouts/BaseLayout.astro`), and the static run still reports bridge coverage. Either the static pass is a false pass or the gate reads coverage another way (B). C: the loader is inline and unconditional, so the listener does not decide `loaderRequest`.
- F5 Spine compare is real. `scripts/spine.ts` header: stage 1 "conversion" runs write-profile, build-seed, fill-local, crawl-compare, run-gates and export, "all real"; recordings replay only in stages 2 and 4. The spine run logged `[run-gates] emdash-compare: pass`, and the spine fixture carries `ProbeCounter` in `test/fixture/src/components/MobileNav.astro`. So crawl-compare passed headings and navigation on an island page with fresh output. This answers B's recorded-mode objection.
- F6 Import. `cfc1c00923` (2026-10-01) predates the 2026-10-27 green state, so the changing commit is among `e9227d5538`, `8d301a8efc`, `03747dc2b6`, `dc3a59e6c9`, `1a717d1ba3` or a package bump (B; C agrees).
- F7 Lane. Directory alone: 584 s at `--parallel=4` under load (C), 1919 s sequential under load (B). Verify baseline 383 s normal (issues/verify-runs.jsonl 2026-11-30). B and C both ask for a stated wall-time bound.

## Taken

A's picks under Full autopilot, 2026-12-01.

- Q1 1a. The hubs serve the production twin and the compares stay strict. The leaf proves F3 first: the dev-minted token on the production twin, and a rebuild after the hub's source writes. If either needs a new mechanism, the leaf stops and reports it to the door. Proof runs the four offer files three times, once under load (B). Reason: F1 and F2 put the reds in the dev server, and the product never compares a dev server. Dissent: none after B dropped 1b.
- Q2 2a, decided: conversion side. The leaf's first step runs the gate on `startProductionEmDash`. The leaf also settles F4: if the static pass is false, the gate's coverage reading is fixed in the same leaf (same owner, same file). The leaf owns the `/tmp/bc-sp` fix in `spine.test.ts:12` (fresh `mintBrowserRuntime` plus paired `CDP_PROFILE_DIR`). A red that appears after the gate passes is reported as its own leaf.
- Q3 3a, cause first (F6). If no real path exports zero principals, the case and the dead skip branch in `scripts/import.ts` are deleted together. A product regression makes it its own leaf.
- Q4 4a. Cost criterion, structural: every file in the directory runs exactly once per verify (today some run twice through subset scripts and about 55 never run). No wall-second cap: the shapes audit refuses a guessed cap, and the only real number (584 s at `--parallel=4` under load, F7) was not taken on a quiet machine. The leaf measures verify before and after on the same host and records both runs and the chosen `--parallel` value with its source in its implementation report, citing the akrogon verify row by `run` id; the numbers are information for the operator, not a gate.
- Q5 three leaves, A's shape: offer-flow production hub (Q1); consent gate (Q2, spine and route-fidelity, `/tmp/bc-sp`, source #941); directory lane (directory script, six subset scripts deleted, receipt self-test moved into a `*.test.ts`, Croatian label `acceptance-labels.test.ts:88` with sources #942 and #945, import case per Q3, Q4 bound), blocked by the first two. The lane leaf's first step is the F6 commit check; a product regression stops the leaf and the door opens it as its own leaf. Reason: the label and import fixes live in the same directory and the lane's whole-directory green proves them, so they cost no extra merge verify (C's cost point) and stay out of the gate leaf (B's owner point). The root-routes `crawl-compare.test.ts` case is covered by the lane's full-verify proof (C). Dissents: B 5a, C 5c.
- Q6 split. #947 closes now on F5. #941's heading half is delivered by the same step. #941 stays a source of the consent-gate leaf because its expected behavior is the spine full run passing (C; B's consistency point met by naming both halves). B withdrew the 6a dissent after the final-shape check.

### Final-shape check (2026-12-01)

slots/suite-fixes-final-check-B.md, -C.md. Corrected above: the Q4 bound was 600 s with no exit and wrote to issues/verify-runs.jsonl, an akrogon-written log with no parallel field (B D1-D3, C 1-2); Q5 now names #942 and #945 as lane sources and the Q3 regression exit (C 3-4).

A's correction at leaf writing (2026-12-01): the interim 900 s cap was removed because the shapes audit refuses a guessed wall-second cap. Sources: the one completion owner is the issue `emdash-suite-truth`, so #941, #942 and #945 go into `sources` of all three leaves (shapes `## Leaf files`), and the identities close when the last leaf lands.

## Charting proofs

Budget: n 0, m 0. No paid call; every observation below is free and local, on HEAD 01b06a57e2, 2026-12-01, identity: local user shell, no secret.

- P1 wiring check reads package.json. Command `bun run test:wiring-checks`. Result 365 pass, 0 fail, 1.9 s. Cleanup none. Limits: shows the checker runs green today; does not show it refuses a file run twice, which is the lane leaf's own proof.
- P2 rerun title path. Read `.claude/hooks/scripts/rerun-named-failures.ts` `bunTestScript`, `scriptsForTitle`, `main`: a title resolves only to scripts reachable from `framework:verify` whose command is one `bun test` with no `&&`, `||`, `;` or `|`; flags starting `-` (so `--parallel=N`) are skipped when reading paths; `(script) <name>` skips the `&&` check. Cleanup none. Limits: code read, not a run; the lane leaf runs it.
- P3 production twin exists and serves an EmDash project. Read `startProductionEmDash` in `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (astro build with NODE_ENV=production, `wrangler dev --local` over `<project>/.wrangler/state`); its users `crawl-compare.ts` and `static-parity.test.ts` were not among the 14 directory failures in B's and C's 2026-12-01 runs. Limits: does not prove token survival across servers or rebuild cost (offer leaf's first step, with stop rule).
- P4 dev-bypass is dev-only. Read `node_modules/emdash/dist/astro/routes/api/setup/dev-bypass.mjs` line with `if (!import.meta.env.DEV) return apiError("FORBIDDEN", ...)`. Limits: code read of the installed emdash version only.
- P5 bridge contract. Read `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` `external_cmp` row ("a bridge that listens on `window`") and `fixtures/script-execution-gate/external-cmp-pass/dist/index.html` (`window.addEventListener('consent_update', ...)`); `external-cmp-bridge-fail` has no listener. Limits: does not show why the static EmDash fixture passes today (gate leaf's open question).
- P6 spine conversion stage is real. Command `akrogon run-check --holder .../direct --name spine-947 -- timeout 570 bun test --isolate --timeout=560000 ./.claude/skills/dev-build-emdash/test/spine.test.ts`; log `direct/check-spine-947-1796115558083-2483349.log`: `emdash-compare: pass`, `script-execution: FAIL`, 16 pass 1 fail in run-gates. Limits: stages 2 to 4 not reached.
