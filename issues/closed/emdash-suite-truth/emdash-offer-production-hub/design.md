# Design: emdash-offer-production-hub

## Binding decisions, verbatim

Source: issues/chart/emdash-suite-truth/forks/signposts.md and forks/suite-fixes.md, A's picks under Full autopilot 2026-12-01 (operator door message: "Full autopilot mode, even the signposts"), not operator words.

### Signposts (applicable questions and picks)

1. How does a test file get into verify? 1a one directory-level script per skill test directory, placed in a verify lane, and the hand-listed subset scripts that copy that directory deleted · 1b keep hand lists and add a reachability guard with an allowlist · 1c add the missing scripts to a lane only.
   Taken 1a. The hand lists are the inflow of the unrun-test stock: every new file starts unreached, and `emdash-base-red` (2026-10-27) shows the drift returning after a one-off repair. A directory script reaches new files by construction and deletes copies; a guard keeps the copy and adds an allowlist, which is a second copy. Rejected 1b (code guarding a copy), 1c (drift returns). Dissent: C picked 1b.
2. How far does the lane fix reach? Taken 2a: the EmDash test directory these reports name; about 38 unreached files outside dev-build-emdash are recorded only. Rejected 2b (unhanded scope).
3. Verify cost limit? Taken 3a: new suites go in `framework:verify:core`, never `cheap`, placed after a measured runtime. A slow verify gets skipped, which reopens the loop. Rejected 3b (no limit), 3c (slow suites stay out of verify).
4. When a test and the product disagree, which is truth? Taken 4a: the current product contract (kit block-map, label catalogs, schema) unless evidence shows real client data regressed; tests read that source instead of hand-copied arrays; input fixtures follow the producer's shape. Rejected 4b (the old tests).
5. Fix shape? Taken 5a: fix at the owning boundary and remove the second copy: success is derived from the result, a missing required input halts with a typed error where it enters, a script finds what it needs from its own inputs, and the outcome check is fixed before any preflight step is added. Rejected 5b (patch the wrong copy).
6. Stale intake? Taken 6a: reproduce every report on main first; a report already fixed is closed with commit and run evidence; a red found on main that blocks the chart's outcome joins that chart. Rejected 6b.
7. Live limit? Taken 7a: no live outside changes; proofs use local runs, recorded output and read-only calls; read-only reads of local consumer checkouts allowed. Rejected 7b (live consumer runs).

### Suite fixes (Taken, whole)

- Q1 1a. The hubs serve the production twin and the compares stay strict. The leaf proves F3 first: the dev-minted token on the production twin, and a rebuild after the hub's source writes. If either needs a new mechanism, the leaf stops and reports it to the door. Proof runs the four offer files three times, once under load (B). Reason: F1 and F2 put the reds in the dev server, and the product never compares a dev server. Rejected 1b (bisect first; B dropped it on C's probe), 1c (loosening the compares weakens production parity gates).
- Q2 2a, decided: conversion side. The leaf's first step runs the gate on `startProductionEmDash`. The leaf also settles F4: if the static pass is false, the gate's coverage reading is fixed in the same leaf (same owner, same file). The leaf owns the `/tmp/bc-sp` fix in `spine.test.ts:12` (fresh `mintBrowserRuntime` plus paired `CDP_PROFILE_DIR`). A red that appears after the gate passes is reported as its own leaf. Rejected 2b (fixture now: could hide a conversion defect), 2c (relax the gate: a second contract).
- Q3 3a, cause first (F6). If no real path exports zero principals, the case and the dead skip branch in `scripts/import.ts` are deleted together. A product regression makes it its own leaf. Rejected 3b (changes product behavior to satisfy a test).
- Q4 4a. Cost criterion, structural: every file in the directory runs exactly once per verify. No wall-second cap (the shapes audit refuses a guessed cap). The leaf measures verify before and after on the same host and records both runs and the chosen `--parallel` value with its source in its implementation report, citing the akrogon verify row by `run` id; the numbers are information, not a gate. Rejected 4b (a sequential rest lane becomes the verify floor), 4c (subfolder split reintroduces a split list).
- Q5 three leaves: offer-flow production hub (Q1); consent gate (Q2, spine and route-fidelity, `/tmp/bc-sp`); directory lane (directory script, six subset scripts deleted, receipt self-test moved into a `*.test.ts`, Croatian label, import case per Q3, Q4), blocked by the first two. The lane leaf's first step is the F6 commit check; a product regression stops the leaf and the door opens it as its own leaf. Dissents: B 5a (four leaves), C 5c (label and import in the gate leaf).
- Q6 split. #947 closed 2026-12-01 on F5. #941's heading half is delivered by the same step; #941 stays open until the spine full run passes. Sources: the one completion owner is the issue `emdash-suite-truth`, so #941, #942 and #945 are in `sources` of all three leaves.

### Findings these decisions rest on (forks/suite-fixes.md `## Findings`)

- F1 The offer hubs and the converted-site script gate serve `astro dev`; the compares and crawl-compare hold production-built output; `startProductionEmDash` (`dev-build-astro/kit/emdash/local-dev.ts`) is the existing production twin; a real add-offer uses `EMDASH_TOKEN` against a deployed build.
- F3 `/_emdash/api/setup/dev-bypass` returns 403 outside dev (`node_modules/emdash/dist/astro/routes/api/setup/dev-bypass.mjs`); the production twin persists state in the same `<project>/.wrangler/state` D1 fill-local seeds; door reading, unproven: a token minted on a dev start stays valid on the production twin.
- F4 The gate dispatches `consent_update` on `window`; the fixture bridge listens on `document`; the static run still reports bridge coverage.
- F5 Spine stage 1 runs crawl-compare for real before run-gates; recordings replay only in stages 2 and 4.
- F6 The import principal change came after 2026-10-27, among `e9227d5538`, `8d301a8efc`, `03747dc2b6`, `dc3a59e6c9`, `1a717d1ba3` or a package bump.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the offer reds are a proven bug in the test harness, so the bug-fix line applies (red on base, green on head). No new machinery: the hub reuses `startProductionEmDash` and the existing fill-local seeding; a new serve helper, a new token route or a second capture mode is machinery and is out of scope. No auth mock: the hub uses a real EmDash API token. The "under load" run names what a smaller test cannot prove: that the sitemap red was the dev server and not resource contention. Exclusions binding here: the consent gate (leaf `emdash-consent-gate`), lane placement and subset scripts (leaf `emdash-directory-lane`), label and import cases (leaf `emdash-directory-lane`).

## Leaf architecture

Owned surfaces: `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts`, `offer-hub-publish.ts` (`waitForRestart`, `recaptureBefore`, `hubLog`), `offer-hub-end.ts` (`startEndHub`, its own `dev-bypass` mint and cold-Vite warmup) (B,C), and the offer-flow test files that start or restart a hub (`add-offer`, `end-offer`, `add-offer-publish`, `add-offer-sitemap`) only where they call the hub.

Not owned, unchanged: `comparePages` and `previewCompare` in `scripts/add-offer.ts`; `compareSites` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`; `startProductionEmDash` and `startLocalEmDash` in `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (reused as they are; a change there needs its own leaf).

Interfaces: the hub keeps `{origin, token, projectDir, evidenceDir, deployEvidenceDir, workspace, compositionMaps, stop}`. `waitForRestart(origin)` cannot rebuild a server it holds only by origin, so it is replaced by a hub member that stops, rebuilds and restarts the production twin and returns the live token; its callers (`add-offer-sitemap` and other route-writing cases) change to call it (B). This is a test-helper change, not new machinery.

State the change alters:
- Token. Today `offer-hub.ts`, `offer-hub-end.ts` and `waitForRestart` mint from `GET /_emdash/api/setup/dev-bypass?token=1` on the dev server, a fresh token after each restart (B). That route returns 403 when `import.meta.env.DEV` is false (emdash `dist/astro/routes/api/setup/dev-bypass.mjs`). The production twin persists D1 under the same `<project>/.wrangler/state` that fill-local seeds (`startProductionEmDash` header), and API tokens are rows in `_emdash_api_tokens`. fill-local's own token stays in memory (`scripts/fill-local.ts` header), so the hub needs one dev start of its own to mint (B). Open for the plan, proved first: a token minted once on that dev start authenticates against the production twin and survives its restarts over the same state. If it does not, stop the leaf and report to the door; do not build a new token path.
- Source writes mid-test. The hub writes route and redirect files during a test; a built server serves them only after the restart member above rebuilds. Consumers: the offer flows in `scripts/add-offer.ts` and `scripts/end-offer.ts` read the served site after those writes. Open for the plan: whether one rebuild per write point keeps the run inside the existing test timeouts; if not, stop and report.
- Build cost (B). Per hub start: one dev start to mint, stop, one `astro build`, one production start; one more build per restart. Files that already share one hub across cases (`add-offer-publish`) keep sharing it.
- Logs. `hubLog` reads `bunx astro dev logs`; the production twin writes `.emdash/wrangler-dev.log` (C).
