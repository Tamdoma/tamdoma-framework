# Implementation report — recorded-fit-pages

Serial-solo run (plan holds one unit in one wave). Base `eaa9450f89`, head `ce0774c7f`.

## Refresh

- 2026-11-02: fetched origin; base `0b6eeb61` → `eaa9450f89` (rebase clean,
  test commit replayed). Head after implementation `696a95a20`.

## Changed files

- `.claude/skills/_shared/scripts/site-draws.ts` — new exports
  `dilutorDigestCount`, `isPlanRecorded`, `recordedFitSites`, `fitPageSelection`
  (D1–D8); draw path's inline count closure refactored to `dilutorDigestCount`
  (byte-identical formula); header line names the recorded-vs-drawn split.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` —
  `boundFitInput` swaps `previewSiteDraws` for `fitPageSelection` (D8); header.
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — header only;
  inherits the binding through `boundFitInput` (D8).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` —
  `!updateRun` gate asserts `pagesHash` over
  `isPlanRecorded(ledger) ? recordedFitSites(...) : preview.sites` (D12); no
  second draw on the fresh path.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` —
  `parityGate` swaps to `fitPageSelection` (D11); `drawReport`/
  `evidenceVerdict`/`factsVerdict` now read the recorded page set under the
  marker.
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` —
  `loadSwapContext` builds the fit binding through `fitPageSelection` with the
  `drawSeedHash` update-cycle-seed rule (D10); one selection call replaces the
  inline sitemap→`SiteDrawResult` cast plus second `loadSitemap` pass.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` —
  header line names the fit page set's recorded/drawn split (doc line only;
  `pagesHash` fields unchanged).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` —
  `writeLedger` stages `PLAN_COMPLETED_ENTRY`; `deployedEntry` merge-not-replace
  (D9 restage missed at planning — Implementation notes).
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`
  — post-plan `writeAllEligible` refit before the byte-stability rerun (D9).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` —
  `dilutor-fit-assert` chain step removes the draw-bound eligibility and
  re-seeds through `execDilutorFit` before asserting (D9 refit at step level;
  the assert helper itself unchanged so the staged-judgment test keeps
  asserting its own staged file).

## Proofs

- Criterion tests (criteria 1–5): `bun test --isolate
  ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts` —
  9/9 pass on `ce0774c7f` (`check leaf-tests: 0
  implementation/check-leaf-tests-1793656374732-1037829.log`; earlier green
  `check recorded-fit-pages-tests: 0
  implementation/check-recorded-fit-pages-tests-1793655854298-993923.log`;
  the red run is `check-recorded-fit-pages-tests-1793655466572-954573.log`, 7
  fail / 2 pass pre-change).
- Touched-suite sweep: `bun test --isolate` over `write-satellite-content/test/`,
  `arch-discover-providers/test/`, `arch-plan-satellite-network/test/`,
  `run-fixture-network.test.ts` — 868 pass / 0 fail on head.
- Restaged suites on committed head (`check restaged-suites: 0
  implementation/check-restaged-suites-1793655886131-995152.log`, 276/276).
- Fixture chain: `bun .claude/workspaces/seo/satellite-network/test/
  run-fixture-network.ts` — all suites PASS including RUN 2 determinism
  (327 files, 0 mismatches).
- `akrogon verify` on `ce0774c7f`: green (`cheap` cover set).

## Criterion → evidence

- C1 recorded fit input + freeze/check OK on undersized pools: criterion-1 test
  (preview lists recorded pages, recorded-seed counts, `--check` OK).
- C2 openers past PLAN_FIT_STALE: criterion-2 test (both `main` exits 0).
- C3 halt naming site+file / unplanned ledger draws / failed replan stays
  recorded / `--check` OK: criterion-3a, 3a2, 3b, 3c, 3d tests.
- C4 topic-facts binds recorded pages: criterion-4 test.
- C5 fresh plan still refuses a stale fit: criterion-5 test +
  `network-plan.test.ts` byte-identity suite (61 tests incl. the two D9-
  restaged rerun tests).

## Red-check handling

Two reds appeared mid-implementation with causes inside the leaf's diff, both
repaired as D9 restage (verify-network `writeLedger` marker; e2e-runner post-
plan refit) — no retry/known-red path needed. `akrogon verify` initial run red
on `test:satellite-fixture-network` (`dilutor-fit-assert` saw the draw-bound
artifact post-plan); repaired by the step-level refit above and re-verified
green.

## Limitations

- D13 preserved: a recorded site binds exactly its recorded `sitemap.pages`;
  pending appended pages never enter the fit page list.
- Q2 (build-pools recorded mode/citation append), Q3 and home-title alignment
  stay excluded per the brief.
- `loadSwapContext` carries sitemaps only for drawn/recorded sites; a blocked
  draw-branch site crashes later in `predeploy-dilutor-swap`'s
  `sitemaps.get()!` exactly as today's `loadSitemap` throw did — same
  failure shape, no new halt added (unchanged scope).

## check.fix repairs (2026-11-02)

### F1 — criterion-1 byte-preservation case (commit `ce0774c7f`)

Added `inputBytes`/`expectSameBytes` to `recorded-fit-pages.test.ts`: the
criterion-1 test snapshots config, every configured sitemap and the complete
pools tree (paths + bytes) before `--preview` and asserts them unchanged
after `--freeze` + `--check`. Deliberate-break evidence: a temporary product
edit appending `' '` to the loaded sitemap inside `recordedFitSites` turned
the case red (`seo/satellite-network/recorded-fit-2026-11/site-1/03-ia/
sitemap.json bytes changed`), then reverted to green. Committed with a
`Test-Change:` trailer citing review-B F1; no existing expectation changed.

### F2 — proof-command correction

Old command: `bun test --isolate .claude/skills/...` (plan.md mapping rows
and Verification items 1–2).
New command: `bun test --isolate ./.claude/skills/...` (leading `./`).
Reason: Bun 1.4.4 treats the bare `.claude/...` argument as a name filter,
matching no test files (exit 1 before running any test); the `./` prefix
makes it a path. Old runs that produced green logs used the `./` form
interactively, so the recorded evidence was real — only the plan's written
command was wrong.
Equivalence guard: identical test files, flags (`--isolate`) and `-t`
filters — same tests and cases run; the criterion file's sabotage reds
already on record (marker-last → 3c; skip-sitemap → 3a/3a2; live-seed → 1;
order → 1/3c/3d/4; plus the F1 input-mutation break above) confirm a
deliberate break still fails under the corrected invocation.
Corrected commands run on `ce0774c7f`:
- `akrogon run-check --name leaf-tests -- bun test --isolate
  ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts`
  → `check leaf-tests: 0
  implementation/check-leaf-tests-1793656374732-1037829.log` (9 pass, 0 fail,
  174 expects).
- `akrogon run-check --name leaf-suites -- bun test --isolate <the eleven
  planned suites>` → `check leaf-suites: 0
  implementation/check-leaf-suites-1793656390660-1037941.log` (164 pass,
  0 fail).

plan.md's five `bun test --isolate` occurrences updated to the `./` form.

## check.fix after red merge (2026-11-02)

Rejected merge attempt `78fbf2ef-4935-4a46-9cb9-15a1b8a09bf8`, base
`eaa9450f89`, rejected head `ce0774c7f`. Recorded failing output (run
`a333e1b2`): `test:remote-image` → `[FAIL] no network attempts during build:
GET /; GET /`; earlier run `c83529b7` instead failed the hooks
capture-failure-mode case (passed on retry — inconsistent).

Reproducing command (narrowest failing): `node
.claude/skills/dev-build-astro/test/remote-image/run.js`.
Rerun on the unchanged rejected head `ce0774c7f` through run-check:
`check remote-image-repro: 0
implementation/check-remote-image-repro-1793657216989-1439071.log` — all
assertions pass. Companion proxy-control leg also green standalone: `check
remote-image-proxy: 0
implementation/check-remote-image-proxy-1793657220835-1439342.log` (its
`CONNECT cdn.shopify.com` line is the deliberate negative control, also
present in green base logs).

Green rerun → no repair needed per the red-merge rule; the failure was a
transient network attempt under the parallel suite, not this leaf's diff
(no remote-image code, fixture or runner touched). No commit required.
