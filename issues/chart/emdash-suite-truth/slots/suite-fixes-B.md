# Fork notes, slot B: suite-fixes

Evidence tiers: T1 = I ran it, T2 = I read the code or git history, T3 = inferred. All dated 2026-12-01 on HEAD 01b06a57e2. No file edited, so no fix was tried.

## Q1 offer-flow reds

- Pick: 1b, with 1a as the expected result for the `PREVIEW_MISMATCH` half. R3 is two different gates with two different causes, so one rule does not cover both yet. Cost: one bisect (about 2.5 min per step) before the fix shape is fixed.
- Rejected:
  - 1a as a blanket: right for `PREVIEW_MISMATCH`, unproven for `FIRST_OFFER_CHANGED`. Building every hub also adds build time to about 100 tests in four files.
  - 1c: both compares are product gates that protect live offers. Loosening them hides real changes to a running offer.
- Evidence:
  - T2 `PREVIEW_MISMATCH` comes from `comparePages` in `scripts/add-offer.ts` `previewCompare`. It compares the EmDash preview served by `astro dev` (`test/helpers/offer-hub.ts` `launchHub` → `startLocalEmDash`, which spawns `astro dev`) against an approved `astro build` dist (`test/helpers/offer-hub-publish.ts` header). `c1278f3458` (2026-11-28) made scripts compare by module content fingerprint. Dev modules and built modules cannot have equal fingerprints. Test harness outdated, product correct.
  - T2 `FIRST_OFFER_CHANGED` comes from `compareSites` in `dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`. It compares the same dev server before and after the second offer. The changed asset is `/src/styles/app.css`, a dev-only URL. The fixture uses Tailwind v4 with automatic source detection (`fixture/src/styles/app.css` is `@import "tailwindcss"`), so new source files can change the CSS in dev. The diff also says `normalized markup differs`, which CSS scanning does not explain.
  - T2 That compare (`6b0484d1b1`) predates the last green state (chart `emdash-base-red`, 2026-10-27). 27 commits touched the capture, compare and hub code since then, including four `capture-sw-settle` commits on 2026-11-29.
  - T1 `add-offer.test.ts` failed different cases in the full run and the solo run. `add-offer-sitemap.test.ts` failed under load and passed alone in 29 s.
- What decides the cause: for `FIRST_OFFER_CHANGED`, `git bisect run bun test --isolate <add-offer.test.ts>` between the `emdash-base-red` merge and HEAD, plus a diff of the two captured `app.css` bodies and the two HTML bodies from the evidence dir. I cannot show it now: it needs a worktree with its own install, and the test deletes its scratch.
- Pitfalls:
  - A production-built hub changes what the tests prove about the dev path. Removed by stating in the leaf which real flow each compare guards (a real hub is a deployed production build).
  - `startProductionEmDash` exists in `kit/emdash/local-dev.ts`. Reuse it. A new serve helper would be machinery.
  - The flake may be load on Tailwind's rescan, not the compare. Removed by the leaf's proof running the four files three times, once under load.
- Question the fork does not ask: does a real `add-offer` run ever capture a dev server? If not, the dev-server hub is a harness-only state and the tests should not model it.

## Q2 script-execution gate

- Pick: 2a, and by reading the code the rule lands on "fixture is stale". Cost: one static-build gate run to confirm.
- Rejected:
  - 2b now: probably the right end state, but it skips the one check that rules out a conversion defect.
  - 2c: the gate is the product contract (signpost 4a). Relaxing it for converted sites creates a second contract.
- Evidence:
  - T2 The gate grants consent for `external_cmp` with `window.dispatchEvent(new CustomEvent('consent_update', ...))` (`dev-build-astro/scripts/verify-script-execution.js`, the grant expression, added by `5004d6e54a` on 2026-10-29).
  - T2 The fixture's bridge listens on `document`: `document.addEventListener('consent_update', ...)` in `test/fixture/src/layouts/BaseLayout.astro` and `src/pages/404.astro`, written 2026-09-30 to 2026-10-01. An event dispatched on `window` never reaches a `document` listener.
  - T2 The fixture declares `consent.mode: external_cmp`, `default: denied` (`test/fixture/inputs/analytics-config.yaml`). `fixture-simple-banner` uses `simple_banner`, which takes the click path and passes (C's map).
  - T3 The bridge is hand-written source in the fixture, so the static build carries the same listener and should fail the same way.
  - Not explained: the failure reads `loaderRequest=false`, while the fixture's GTM loader snippet is inline and unconditional. The listener mismatch may not be the whole cause.
- What decides the cause: run `gate-script-execution.ts` against a static build of the fixture. Both fail → fixture. I cannot show the fix now, because the tests copy the fixture from the repo and I may not edit it. The decisive single-file run is `route-fidelity.test.ts` (48 s) after the listener moves to `window`.
- Pitfalls:
  - Fixing only the listener may expose the next red in the spine (#941). Removed by the leaf's done criterion being the spine green end to end.
  - The fixture bridge is a hand copy of a contract the gate owns. Removed by the fixture taking its bridge from the kit's own consent source, if one exists.
- Question the fork does not ask: where is the `external_cmp` bridge contract written for real sites? I found no doc that names `window` or `document`. If only the gate's self-test states it, a client site can make the same mistake.

## Q3 import principals

- Pick: 3a, but cause first. Cost: one bisect of `import.test.ts` (130 s per step) over five commits.
- Rejected: 3b. It changes product behavior to satisfy a test before anyone knows the test is right.
- Evidence:
  - T1 `import.test.ts` "media-less package skips mapping with principals [] recorded" receives one principal id. Solo run, 8 pass 1 fail.
  - T2 `fill-local.ts` `cfc1c00923` is dated 2026-10-01. That is before the 2026-10-27 green state, so it cannot alone be the cause of a red that appeared later.
  - T2 Five commits touched fill, export and import code since 2026-10-27: `e9227d5538`, `8d301a8efc` (bucket collections, one rest handler), `03747dc2b6`, `dc3a59e6c9`, `1a717d1ba3`.
  - T2 `principals` is read from the package's analyze plan (`scripts/import.ts`, `firstPlan["principals"]`). The test asserts the import receipt, so the change is in what the export writes.
- Pitfalls: deleting the case removes the only proof of the no-mapping branch (`mappedAnalyzeArgv` null). Removed by 3a's first step: if no real path produces zero principals, that branch in `import.ts` is dead and goes with the test.
- Question the fork does not ask: if the zero-principal branch is dead, does the leaf delete the branch in `import.ts` too? I say yes, in the same leaf.

## Q4 lane placement

- Pick: 4a. Cost: one quiet-machine measurement, and core gains one heavy parallel entry.
- Rejected:
  - 4b: adds 10 to 30 minutes to one sequential lane, which becomes the floor of verify (baseline 383 s).
  - 4c: keeps directory membership only if files move into folders. That is churn for a speed gain 4a already gets.
- Evidence:
  - T1 Sequential `--isolate` run: 1919 s under load.
  - T2 C's run: 584 s with `--parallel=4` under load.
  - T2 `rerun-named-failures.ts` accepts a directory script and rejects one holding `&&`.
- Pitfalls:
  - In-file parallelism plus 13 sibling core entries recreates the load that breaks `add-offer-sitemap`. Removed by the lane leaf's proof being one full `bun run framework:verify`, not the script alone.
  - `spine.test.ts` shares `/tmp/bc-sp` (C's map). Removed by the spine minting its own runtime dir, as `route-fidelity` does, before the lane leaf.
  - A parallel number tuned on one machine fails on a slower one. Removed by recording the measurement and its source beside the number.
- Question the fork does not ask: what verify wall time is acceptable after the change? Without a stated bound, "measured" has nothing to be measured against.

## Q5 leaf split

- Pick: 5a, with one condition: the import case sits in the stale-expectations leaf only if Q3's first step shows the test is outdated. If it is a product change, it becomes its own leaf. Cost: four leaves, the lane leaf blocked by three.
- Rejected:
  - 5b: a one-assertion label leaf is not worth a full leaf lifecycle.
  - 5c: "greens" mixes the consent gate with stale expectations. They have different owners (dev-build-astro gate contract vs emdash tests) and different proof.
- Evidence: T1 the four families fail independently in solo runs. T2 C alone reports the `crawl-compare.test.ts` root-routes red. It was not in my 14, so its cause is unknown to me.
- Pitfalls:
  - The consent leaf's spine-green criterion can pull in #941 as new work. Removed by a rule in the leaf: a red that appears after the gate passes is reported and becomes its own leaf.
  - Fix leaves run in parallel on shared fixtures (`test/fixture` is used by all four). Removed by naming the fixture files each leaf may change.
- Question the fork does not ask: which leaf owns the `/tmp/bc-sp` fix and the receipt self-test move? Both are prerequisites of the lane leaf.

## Q6 #941 and #947

- Pick: 6a. Cost: two reports stay open a little longer.
- Rejected: 6b. #941 is not observable today, and not observable is not fixed. #947's own report sets an end-to-end criterion (crawl-compare exits 0 on an island page), which only the spine run reaches.
- Evidence: T1 solo `spine.test.ts` stops at `stage "conversion" failed` with `script-execution: FAIL`, and the log has no crawl-compare line. T2 uid strip present in `scripts/lib/normalize.ts` rule 6 (`b9f25bd1b7`). T1 unit `normalize` and `compare` green.
- Pitfalls: the spine fixture may hold no island in a nav, so a green spine would not prove #947. Removed by the leaf checking that the fixture page under compare carries an `astro-island` (the report names `ProbeCounter.svelte` in `MobileNav.astro`).
- Question the fork does not ask: none.
