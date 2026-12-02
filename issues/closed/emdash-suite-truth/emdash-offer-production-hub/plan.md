# Plan: emdash-offer-production-hub

Serial-solo: every wave holds exactly one unit (U2 depends on U1, and U1's three helper files import each other and share the hub-start shape), so implement-issue's rule has A implement this plan itself with no workers.

## Read-first paths

- `brief.md`, `design.md` in this leaf folder
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts` (the harness center)
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-publish.ts` (`waitForRestart`, `recaptureBefore`, `hubLog`)
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` (`startEndHub`, overlay, cold-Vite warmup)
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (`startProductionEmDash` / `startLocalEmDash`, reused unchanged)
- `.claude/skills/dev-build-emdash/test/add-offer.test.ts`, `add-offer-publish.test.ts`, `add-offer-sitemap.test.ts`, `end-offer.test.ts`
- `.claude/skills/dev-build-emdash/scripts/add-offer.ts` (`compareSites`/`comparePages`/`servedChecks`, unchanged)
- `learnings/LESSONS.md` — relevant lines: `bun test <path>` needs a `./` prefix (2026-09-13); never wrap browser-heavy promises in `expect().rejects` (2026-11-21, pre-existing usage in end-offer.test.ts stays untouched)
- `issues/chart/emdash-suite-truth/forks/suite-fixes.md` (F1–F3, F7, taken picks)

## Proof state at planning (the leaf's two stop-rule questions, answered)

Both questions the design left open for the plan were proved at planning in this pass, on the leaf worktree HEAD 01b06a57e2, free and local, identity local user shell, with `akrogon run-check` logs kept under `implementation/`:

- **Token survival (F3), proven.** A token minted with `dev-bypass?token=1` on one `astro dev` start authenticates with 200 against the production twin over the shared `<project>/.wrangler/state`, survives a twin restart, and stays valid after a rebuild (`check-f3-probe-full-1796117263044-2575338.log`, `check-f3-probe7-runtime-redirect-1796119453284-2700753.log`). The hub keeps exactly one dev start per hub for minting; no new token path.
- **Rebuild cost, proven small.** `astro build` + `wrangler dev` start ≈ 7–10 s on this host; the dev mint start ≈ 4 s (`check-f3-probe-full-…`, `check-f3-probe2-staleness-1796118118296-2630707.log`). One rebuild per write point stays far inside the 900 s test timeouts. The rebuild-after-writes half of the design's stop condition does not fire.
- **No stale serving across rebuild.** After a source write, rebuild and restart on the same port serve the new bytes (`check-f3-probe2-staleness-…`); runtime DB changes (redirect write) are live without any rebuild, so end-offer needs no restart at all (`check-f3-probe7-runtime-redirect-…`).
- **Byte stability across rebuilds.** The first offer's served HTML and every `/_astro/` asset hash are identical across a rebuild+restart with no source change (`check-f3-probe6-byte-stability-1796119388824-2696692.log`), so `compareSites` compares like for like.
- **Unclaimed hub shape.** `astro build` fails on a project never filled because converted pages import `src/emdash/entry-ids.json`, which fill-local writes; the build succeeds after fill-local. A fresh `localId` on a filled project gives a booted twin whose `/_emdash/api/setup/admin` POST answers 400 INVALID_JSON (not SETUP_COMPLETE), the exact shape `runAddOfferCheck` refuses as SETUP_NOT_COMPLETE (`check-f3-probe3-unclaimed-1796118744169-2667800.log`, `check-f3-probe4-fresh-id-1796119274936-2692685.log`, `check-f3-probe5-setup-admin-1796119307093-2694285.log`). Public `/` answers 500 on the unclaimed twin; the refusal test never reads public pages, so that is not a harness defect.

## Interface changes

`OfferHub` gains `restart: () => Promise<string>` and keeps `{origin, token, projectDir, evidenceDir, deployEvidenceDir, workspace, compositionMaps, stop}` unchanged. `restart()` stops the production twin, starts it again on the same port with the same `localId` (one `startProductionEmDash` call, which rebuilds), and returns the live token — unchanged by design, since the token row persists in `.wrangler/state`; the return shape honors the design's "returns the live token" so callers need no new knowledge. The port must not change: asset and canonical URLs are baked into the build at the origin the first start bound, and a changed port would change served bytes and break every compare. `freePort()` is called once per hub, at first start; `restart` reuses it.

`waitForRestart(origin)` and `recaptureBefore(hub, …)` in `offer-hub-publish.ts` are deleted. `recaptureBefore`'s sole reason was the dev server's per-start `/@vite/client` bytes; the built server never changes under the receipt's pre-write captures, so the schema mode's `captures_before` stays valid across the restart — production parity itself is the fix. `hubLog(projectDir)` becomes a read of `<projectDir>/.emdash/wrangler-dev.log` (build output plus worker runtime logs), replacing the `bunx astro dev logs` spawn.

## Decisions

- **D1 — hub start shape.** `startOfferHub` runs: `prepareHub()` → one `startLocalEmDash` dev start whose only job is minting the token through `dev-bypass?token=1` (the one dev-only route in the leaf; it is a real EmDash API token stored in D1, never a mock) → dev stop → `startProductionEmDash` on the free port → return the hub with `restart` bound over that port and localId. The dev start is cheap (~4 s) because the seed is already applied. `launchHub` becomes production-only: dev start, mint and stop live in a small minting step shared by `startOfferHub` and `startEndHub`.
- **D2 — token is minted once per hub and never refreshed.** All callers keep using `hub.token` / `process.env["EMDASH_TOKEN"]` after restarts; proven valid (see proof state). Any test red that traces to token invalidity after restart is a leaf stop per the design, not a new token path.
- **D3 — restart member replaces waitForRestart.** Deleted from `offer-hub-publish.ts`; the two callers (`add-offer-publish.test.ts:170`, `add-offer-sitemap.test.ts:23`) call `await hub.restart()` (or `publishHub.hub.restart()`), ignoring the returned token where they already hold it.
- **D4 — recaptureBefore deleted with no replacement.** Callers delete its invocation; the receipt's `captures_before` is used as written.
- **D5 — hubLog reads `.emdash/wrangler-dev.log`.** Same signature `hubLog(projectDir): string`.
- **D6 — startEndHub drops the cold-Vite warmup.** The final `captureSite` pass over every route (the workaround for a cold Vite dev server loading different assets on first browser visit) is deleted. The per-overlay-route fetch assertions (200 checks on the disclaimer, privacy and variant routes) are kept: they validate harness construction for ~30 ms, they are not dev-specific. Overlay files are written before the hub start as today, so they are inside the first production build.
- **D7 — startUnclaimedHub.** Same new start shape (D1's dev mint start still runs; the token it mints is simply never used), but launched under a fresh `localId` as today, so the twin boots on an empty database and setup is unclaimed. Fill-local's fill exists in the project state of the `emdash-src` id only — correct, since `fill-local` also writes the source files (`entry-ids.json`) the build needs; a conversion without fill-local cannot build at all (probe3).
- **D8 — end-offer needs no restart anywhere.** Redirects and unpublish are runtime DB mutations on a built server (probe7: live immediately, even on a warmed route). `off_site`'s worker table is proven through `startKitWorker` bundling `src/worker.ts` fresh per test, unchanged.
- **D9 — approved static side unchanged.** `buildApprovedDist`, `makeChangedDist` and the planted static pages in `startPublishHub` are untouched: the approved side of the preview compare is the static build exactly as before.
- **D10 — no test-file edit beyond the restart call sites.** `add-offer.test.ts` and `end-offer.test.ts` need zero line changes: they never restart the hub. In `add-offer-publish.test.ts` the SERVED_CHECK_FAILED test's poll loop that waits for the edited `variants.ts` heading to appear is replaced by `await publishHub.hub.restart()` after the write (the built server cannot hot-reload); the write's revert in `finally` stays as-is with no second restart — it is the file's last test and the hub is torn down after it.
- **D11 — serial-solo execution.** Single workerless implementation pass: the helper files form one interdependent unit and the two call-site edits depend on its interface; nothing parallelizes.
- **D12 — credential check.** The design names no credentials; `EMDASH_TOKEN` is minted per hub at runtime, not an input. Nothing to check against `akrogon status` Missing lines.

### Decisions against the design's "Open for the plan" questions

1. *Does a token minted once on the dev start authenticate against the production twin and survive restarts?* Yes — proven (probe1/probe2/probe7). D1/D2 stand; no stop.
2. *Does one rebuild per write point keep the run inside the existing test timeouts?* Yes — rebuild+restart measured 7–10 s; worst file (`add-offer-publish`) pays one restart for the routes write plus one for the variants edit, under 30 s extra against a 900 s ceiling (probe2/probe6). No stop.

## Checked conditions per decision

Each condition the done-criterion states that a decision could reachably break, its case or traced reason:

1. **C1 — first offer byte-equality across captures (criterion 1, compareSites).** Reachable breaks: (a) asset/canonical URLs change because `restart` rebinds a new port — D1 pins the port; a violation shows as FIRST_OFFER_CHANGED inside the existing flow test's own compare, which is the criterion proof itself, no extra case needed; (b) stale cache across rebuild — probe2 measured live freshness before planning, and the publish flow's servedChecks compare would catch staleness as a false PASS risk, not a failure; the traceable protection is that the served-checks test that intentionally changes the running variant (add-offer-publish) asserts SERVED_CHECK_FAILED names the variant route — a positive control: if the twin served stale content after rebuild, that test fails red, so the suite cannot green while caching hides changes. This positive control exists in the current test file and stays.
2. **C2 — token validity across restart.** The sitemap and publish flows authenticate after `restart()`; an invalid token fails every authed call, failing the tests red — covered by the criterion proof itself.
3. **C3 — parallel run does not corrupt shared state.** Hubs allocate disjoint tmpdirs and free ports; the only race is `freePort` bind-time contention, accepted as rare and visible (a bind failure is a test error, never a silent pass). The `--parallel` green run is the criterion's own proof form.
4. **C4 — restart actually rebuilds.** `restart` is one call to `startProductionEmDash`, which always runs `astro build` before serving; a restart that skipped the build would fail the variants-marker test (add-offer-publish, positive control above) red. Covered.

No test expectation depends on wall time, so no time injection is needed.

## Wave checklist

### Wave 1 — U1: hub helpers on the production twin

Owned paths:
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts` — D1 start shape, mint-once token, `restart` member, production `launchHub`
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-publish.ts` — delete `waitForRestart` and `recaptureBefore`, `hubLog` reads `.emdash/wrangler-dev.log` (D3/D4/D5)
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` — drop cold-Vite warmup capture, keep overlay 200-checks (D6), same start shape through shared minting/launch

Shared test resource: none. Depends on: nothing.

### Wave 2 — U2: call-site edits in the two restarting test files

Owned paths:
- `.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts` — restart call site, drop recaptureBefore, variants-marker restart (D3/D4/D10)
- `.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts` — restart call site (D3)

Depends on U1 (the `restart` interface). `add-offer.test.ts` and `end-offer.test.ts` are intentionally untouched.

Docs: no agent or human doc is affected — no doc references the hub internals (`docs/reference-index.md` and the dev-build-emdash skill carry no mention of offer-hub, waitForRestart or the dev serving mode).

## Verification of done-criterion 1

The criterion, verbatim: *adding a second offer leaves the first offer's served pages equal under the existing unchanged-output compare, ending an offer and publishing pass their existing compares, and the add-offer preview compare passes against the approved build — the repo's offer-flow tests pass three runs in a row on the leaf head, one of them with the four offer-flow files run side by side with --parallel; own-test form, a bug fix, so the same tests are shown red on the base first.*

Observation: the real boundary is the four test files end to end; state before: at base they capture a dev server (red); state after: they capture the production build (green). The product failure it catches: any dev-server artifact re-entering the compares, plus regressions in the compare gates themselves. Commands:

- **Base red first** — the harness being fixed is test-side, so base here is the leaf head *before* the harness commit: implementation runs this command first thing, before any helper edit, and records the red:
  `bun test --isolate ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/end-offer.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts`
  Expected: red in add-offer/end-offer/add-offer-publish (FIRST_OFFER_CHANGED / PREVIEW_MISMATCH class). `add-offer-sitemap` is intermittent per F2; if it passes on base, its red evidence is the charting record (suite-fixes.md F2: failed alone once, passed alone once). Both outcomes and the evidence citation are recorded in implementation/report.md.
  Size: tens of minutes sequential. Rerun trigger: once.
- **Head green, serial** (three consecutive runs, each through `akrogon run-check`):
  same command as above, expected green, three times in a row.
  Size: tens of minutes per run serial (est. 30–60 min total per run dominated by Playwright captures; measured in implementation).
- **Head green, parallel** (one of the three runs may count if it is the parallel one; run separately regardless):
  `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/end-offer.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts ./.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts`
  What the parallel form proves that a smaller run cannot: the sitemap red was the dev server and not resource contention — four files' dev servers, builds and browsers side by side was exactly the load shape under which the intermittent red appeared. This is the design's "under load" reading.
  Rerun trigger: any change to the hub helpers, capture libraries or compare code; wording-only changes need no rerun.

No whole-suite or merge_checks requirement is added; none is named in the brief.

## New tests written at planning

None. This is a bug fix whose proof is the red-to-green transition of the existing offer-flow tests — the own-test form the brief names. No done-criterion requires a test that does not already exist; the positive controls (C1b, C4) already live inside `add-offer-publish.test.ts` and survive unchanged. Nothing is committed test-first because no test is new or modified in a way that changes what it asserts — the two call-site edits in wave 2 keep the same assertions and are part of the harness change itself. The base-red run above is recorded before the harness change lands.

## Implementation notes

Dated 2026-12-01, recorded at implement end:

1. **D1 refined — no second dev boot at all.** fill-local already boots astro dev and mints a dev-bypass admin token during conversion, so minting again with a second dev boot doubled the dev boots per hub start, and a boot under load missed its 240 s deadline twice (`check-final-parallel-green-1796133351544-394728.log`, `check-final2-serial-3-1796135657160-928602.log` — the second inside fill-local's own boot, proving the flake is not the mint's). fill-local gained an opt-in `--token-out <path>` writing the token it already mints into the throwaway project (mode 0600); `prepareHub` reads it back. `mintDevToken` never shipped. The token-survival premise is unchanged: same dev-bypass token row, same `.wrangler/state` database, same proven survival across restarts.
2. **D9 corrected — buildApprovedDist lost its dev-era `is:inline` rewrite.** The rewrite forced the approved side to serve raw script source text; in production the emdash side serves the compiled inline bundle, so the module-graph fingerprints could never match — the preview compare was structurally red, proven by captured chunk bytes (approved `ProbeCounter` 547 bytes raw-imports shape vs compiled 412/360 bytes). With the rewrite removed both sides compile identically and the compare passes. The compare scripts themselves are unchanged; only the harness's approved-build preparation dropped a workaround that existed for dev serving.
3. **NODE_ENV leak.** `bun test` exports `NODE_ENV=test` into the harness process; inherited into `astro build`, vite reads it as development mode and svelte compiles a dev client graph (36 kB `client.*.js` with legacy-mount exports vs 26 kB production), so the approved bytes differed from production bytes. `buildApprovedDist` now spawns the build with NODE_ENV unset — matching `startProductionEmDash`, which already forced `NODE_ENV=production` for exactly this reason (its comment cites the mechanism).
4. **Product bug fixed in the kit — cache purge on workerd `--local`.** `POST /_emdash/api/content/<slug>` answered 500 on the production twin although the entry landed: the invalidation path calls `cache.purge` from `cloudflare:workers`, which workerd in `--local` mode does not implement. `cache-provider.ts` now tolerates a runtime without `cache.purge` (logs once per invalidation, continues); purge rejections still pass through unchanged. Fail-before/pass-after evidence: red 500 in `capture-probe-publish-debug` era runs, green in every validation run.
5. **Deadline errors carry the log tail.** Scratch projects are deleted right after a failed hub start, so `see .astro/dev.log` was dead evidence. `startLocalEmDash` and `startProductionEmDash` now append the log tail to the thrown error.
6. **2026-12-01, F4 proof.** The standing-design line requiring a fail-first test in the owning code's tests adds the missing-method case to the existing EmDash kit cache-provider test. Refresh the existing crawl-compare proof because conversion copies the changed provider into that build.
