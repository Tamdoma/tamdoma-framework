# suite-fixes merged notes (A, B, C)

Tags name the seats whose own notes state the line. Door checks added 2026-12-01 are tagged (A, door check).

## Shared finding across Q1 and Q2

- The offer hubs (`test/helpers/offer-hub.ts` `startLocalEmDash`) and the converted-site script gate (`scripts/gate-script-execution.ts` `startLocalEmDash`, line 119) both serve `astro dev`, while `comparePages` and crawl-compare now hold production-built output, and `kit/emdash/local-dev.ts` already has the production twin `startProductionEmDash` used by `crawl-compare.ts` and `static-parity.test.ts` (A, C; B for the hub). A real add-offer or launch targets a production build (A, B unasked question, C unasked question).

## Q1 offer-flow reds

- 1a hubs serve the production build, compares stay strict (A, C). Cost: one build per hub start, shared per file (C: `add-offer-publish.test.ts` already shares one hub).
- 1b find the cause first: bisect `FIRST_OFFER_CHANGED` from the emdash-base-red merge to HEAD (B). B accepts 1a for the `PREVIEW_MISMATCH` half.
- 1c rejected by all (weakens production parity gates).
- Evidence: `add-offer-sitemap.test.ts` fails alone with `FIRST_OFFER_CHANGED ... /src/styles/app.css`, so R5 is not a load flake (C, T1; B saw it pass alone once). Direct probe: `/spring-sale` HTML equal length, the only diff is Vite's dev `<script type="module">` wrapper for `app.css` changing hash between captures (C, T1). `c1278f3458` compares scripts by module fingerprint, so dev and built modules never match (B).
- Pitfalls: hub mints its token through `/_emdash/api/setup/dev-bypass` and writes route/redirect files mid-test; whether `wrangler dev --local` serves dev-bypass, and rebuilding after source writes, must be settled (C). A production hub changes what the tests prove about the dev path; the leaf states which real flow each compare guards (B). Reuse `startProductionEmDash`, no new serve helper (A, B, C).

## Q2 script-execution gate

- 2a decision rule (A, B, C). C ran it: static fixture build passes the gate today (exit 0, `containerGlobal: true`, `loaderRequest: true`, external_cmp grant by consent_update dispatch), converted `route-fidelity.test.ts` fails alone. So the product branch applies: the fixture's analytics inputs are not the cause (C, T1).
- B read a `window` dispatch vs `document` listener mismatch in the fixture bridge (`BaseLayout.astro`) and predicted the fixture branch; C's static pass contradicts it for the static build (B, T2 vs C, T1).
- C: in plain fetch, the converted dev server serves `gtm.js` and the loader; CSP identical to the passing simple-banner fixture. Cause inside the browser run on the converted site not yet found.
- Pitfalls: shared `/tmp/bc-sp` in `spine.test.ts:12` (C, B); a fixed gate may expose the next spine red (B), removed by the spine-green criterion with any new red reported as its own leaf.

## Q3 import principals

- 3a (A, B, C). B: `cfc1c00923` (2026-10-01) predates the 2026-10-27 green state, so it is not alone the cause; five later commits touched fill/export/import (`e9227d5538`, `8d301a8efc`, `03747dc2b6`, `dc3a59e6c9`, `1a717d1ba3`); find the changing commit first. If no real path exports zero principals, delete the case and the dead skip branch in `scripts/import.ts` together (B, C).

## Q4 lane placement

- 4a (A, B, C). Directory script stays one pure `bun test` command; receipt self-test moves into a `*.test.ts` (B, C); `rerun-named-failures.ts` rejects `&&` (B, C). Proof is one full `bun run framework:verify` (B). Both B and C ask for a stated wall-time bound.

## Q5 leaf split

- 5a four leaves (A, B; B: import becomes its own leaf only if it turns out to be a product change).
- 5c three leaves, label and import folded into the gate leaf (C).
- R6 root-routes `crawl-compare.test.ts` case passes alone (C, T1): not a red family; the lane leaf's full-verify proof covers it under load (C).

## Q6 #941 and #947

- Door check (A): `verify-emdash-compare.ts` gates on the crawl-compare report, and the spine runs `crawl-compare` before `run-gates` (`scripts/spine.ts` steps); A's run log shows `[run-gates] emdash-compare: pass`. The spine fixture carries `ProbeCounter` in `test/fixture/src/components/MobileNav.astro`. So crawl-compare passed headings and navigation on an island page inside the real spine run (C right, B's "no crawl-compare line" wrong).
- Split: close #947 now; #941 stays a source of the gate leaf because its expected behavior names the spine full run passing (C). 6a for both (B, A before the check).

## Differences

- Q1: 1a (A, C) vs 1b (B).
- Q5: 5a (A, B) vs 5c (C).
- Q6: split (C, door check) vs 6a (B).
