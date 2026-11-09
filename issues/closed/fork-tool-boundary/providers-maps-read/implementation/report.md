# Implementation report — providers-maps-read

Seat: A (implement + check.fix). Base at implement start: `5468ef7e2a`. Branch refreshed once: prior base `5468ef7e2a` → new base `bfcf2bbdde` (merge-base), prior head `fd418d06` → rebased head `082d1e1c3c`; final committed head `a8983604fb`. Prior reviewed base/head: `5468ef7e2a` / `6ce5b959` (B's review) with B's repair landing at `fd418d06`. Handed-off base/head: `bfcf2bbdde` / `a8983604fb`.

## Changed files and reasons

Product:
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — `MapsRead` type; `assertMapsReadConsistent` (record↔field bindings: profile binds all three Google fields to `read.url`, rating null only at count 0, no_listing binds all-null); `assertMapsReads` halting `PROVIDER_MAPS_READ_MISSING`/`PROVIDER_MAPS_READ_INVALID`; read-only `--check` CLI mode (0 `OK providers.json`, 3 `MISSING provider-observations.json`/`MISSING maps_read <n>`, 4 `MISSING`/`STALE providers.json`, 1 `HALT:` verbatim, 2 usage); persisted `<output-dir>/operator-ranking.json` fallback shared by both build modes (B/F3).
- `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json`, `schemas/providers.schema.json`, `arch-differentiate-satellite-anatomy/data/providers.schema.json` — `mapsRead` def `{url, observed_at (YYYY-MM-DD pattern), outcome profile|no_listing}` + optional-or-null `maps_read` field (legacy files stay schema-valid; A/F3).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` — `maps_read` on the reader type; `drawable = order` minus `no_listing` (drives provider_review draws and `topn_list.providers`); null-criterion exemption for `no_listing` and count-0 profile reads; evidence-membership check follows the ranking criterion so override dossiers keep `no_listing` evidence (B/F2); pool-size and slug-collision checks run on `drawable`.

Instructions/docs:
- `subroutines/discovery/search-providers.md` — step 6 is the sequential headed-blepsis Maps read (single batch `launch --headed`, any `browser_already_running` halts `PROVIDER_MAPS_READ_FAILED` with occupied-profile repair, `stop` per provider, `quit` only for the browser this invocation launched; B/F1+N1), `maps_read` outcome binding rules, failed-state halt list.
- `SKILL.md` — step 2 dual preflight (`build-providers.ts --check` before `build-pools.ts --check`), verbatim routing for exits 1/3/4/0; refresh path never runs the provider check; steps 3–5 match the pools-only route; checklist + subroutine table updated.
- `subroutines/finalize/build-providers-file.md` — new halt codes + `--check` note + persisted-ranking behavior.
- `kit/quickref.md` — dual preflight, read-outcome rule, halt table, quick checks.
- `arch-differentiate-satellite-anatomy/SKILL.md` + `kit/quickref.md` — drawable-order wording (B/F6).

Tests/fixtures (all covered by Test-Change trailers):
- `test/build-providers.test.ts` — schema record cases, per-clause `MAPS_READ_*` refusal cases, `--check` resume-route cases, B's persisted-ranking and date-shape reproductions; the malformed-read-URL case isolates `maps_read.url` alone (check.fix).
- `test/fixtures/observations-{two-cities,client-trails,null-client,under-min}.json` — synthetic `maps_read` records; Aurora Budget Plumbing is `no_listing`; null-client fixture client is count-0 profile keeping `CLIENT_NOT_RANKABLE`.
- `arch-differentiate-satellite-anatomy/test/maps-read.test.ts` — draw-outcome cases + B's override-evidence reproduction.
- `readable-outbound-links` fixtures + e2e — read URLs reuse the original pretty GBP forms; `provider_context` + claim-binding source_urls regenerated; AC5.2 expectation restored to `PROVIDERS_GBP_INVALID` (check.fix).
- `workspaces/seo/satellite-network/test/fixture-network{,-bookstore}/00-network/provider-observations.json` — synthetic records keep `execProviderBuild` and replay `--print-plan` green.

## Worker returns (folded)

- U1 `235354569e`: contract + check mode landed; deviations flagged (read-before-GBP order, GBP-form-only source check, `hasRankableRating`) — first reverted and third corrected at wave merge; the order deviation itself reverted at check.fix per B/F4.
- U2 `577364ddb3`: mismatch reported on the count-0 draw case (order-tail placement vs AC2); resolved by correcting the test oracle to `topn_list.providers` membership; `nullCriterionAllowed` shape corrected.
- U3 `ecfc8f665b`: docs unit, faithful; one `quit`-per-provider wording fixed by A.

## Commands run (this leaf, Shared-context order)

Targeted runs on the committed head `a8983604fb` (post-rebase, post-ordering-fix) — all under `akrogon run-check`, logs under `implementation/`:

- `check order-fix: 0` — `bun test --isolate build-providers.test.ts readable-outbound-links-e2e.test.ts`, 77 pass (ordering restoration + restored AC5.2 expectation).
- `check deliberate-break: 1` — `bun test --isolate build-providers.test.ts -t 'review-city observation with'` with the `PROVIDER_MAPS_READ_MISSING` throw temporarily disabled (`if (false && ...)`) — both missing-record cases red as designed (design's required deliberate break).
- `check deliberate-break-restore: 0` — same command after restoring the throw — 2 pass, break confirmed as the failing gate.
- `check maps-read-halts: 0` — `bun test --isolate build-providers.test.ts -t 'provider-observations.schema|maps_read contract|google_business_profile'`, 31 pass.
- `check providers-check: 0` — `bun test --isolate build-providers.test.ts -t 'build-providers --check'`, 9 pass.
- `check sitemap-reads: 0` — `bun test --isolate maps-read.test.ts`, 4 pass.
- `check provider-discovery: 0` — `bun run test:provider-discovery`, 138 pass.
- `check fixture-network: 0` — `bun run test:satellite-fixture-network`.
- `check satellite-content: 0` — `bun test --isolate ./.claude/skills/write-satellite-content/test/` (plan's exact scope), 785 pass.
- `check satellite-network: 0` — `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` (plan's exact scope), 193 pass.
- `check replay-print-plan: 0` — `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`, 8 pass.
- `check maps-instructions: 0` — planned grep over `search-providers.md` (D7 text present, no personal-browser tool named).
- `akrogon verify` — green receipt on `a8983604fb`.

B's repair-pass runs (`maps-schema`, `maps-read-halts`, `providers-check`, `maps-instructions`, `provider-discovery`, `sitemap-reads`, `fixture-network`, `satellite-network`, `satellite-content`, `replay-print-plan` on `fd418d06`) are recorded in `review-B.md` and remain valid for surfaces the ordering fix did not touch; the fix's own reruns above supersede where inputs changed.

## Proof-command corrections

Planned vs executed, under plan.synthesis's equivalence rule (superset coverage of the same cases in the same file/runner, or literal-plan commands):

- `maps-read-halts`: plan named `-t 'maps_read contract|google_business_profile'`; implement ran the whole `build-providers.test.ts` (65 cases superset). Current head reran the combined schema+contract+GBP filter (31 cases, superset of the planned regex) — same oracles, same runner.
- `providers-check`: plan named `-t 'build-providers --check'`; implement's first run used `-t 'check-mode'` which matched 0 tests (wrong regex, not a skip) then `-t 'build-providers --check'` literally — 8→9 cases after B's additions.
- `satellite-content`/`satellite-network`: plan named `bun run test:...` scripts (broader suites); current runs use the plan's literal `bun test --isolate <dir>` scope — both green either way.
- `maps-schema`: plan named the schema+contract filter; folded into the combined `maps-read-halts` run (same file, same cases).
- One proof row's name in the plan (`fixture-network`) used `test:satellite-fixture-network` — executed verbatim.
- `replay-print-plan`: plan named `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` — executed verbatim (the earlier `test:satellite-replay-plan` script name does not exist; that failed attempt is in `check-replay-print-plan-1794179601296`).

## Deliberate-break record

Design required one deliberate break turning a criterion case red. Executed on the committed implementation: disabling the `PROVIDER_MAPS_READ_MISSING` throw turns both `a review-city observation with {absent,null} maps_read` cases red (`check deliberate-break: 1`, log above); restoring it returns green (`check deliberate-break-restore: 0`). This proves the missing-record gate is what those cases catch — the plan-time red run (`criterion-tests-red`, 52 fail) showed schema absence, not gate absence, so this recording replaces it as the break evidence (B/F5).

## Known limitations

- No live Maps read was executed this leaf (readiness `grants: []`; the p3b headed probe in `readiness.yaml` already proved the path on 2026-11-08). Instruction surface verified textually + by machinery tests.
- `runCheck` builds the dossier before testing `providers.json` existence — a build-halting observation set reports the halt (exit 1) rather than 4; routing still correct.
- `geo.json` in the readable-outbound-links fixture tree keeps `maps_read`-less fields — unreferenced by the suites; left for a future normalization pass.
- `MISSING maps_read <n>` counts observations, not unique providers.

## Unverified criteria

None. Criteria 1–5 have green proof on the committed head: record schema+contract cases (2,3), halt-before-rank cases (2), preflight exit routing + CLI evidence (4), instruction text + grep (1), full skill suite (5).

## Merge-red repair (attempt 42e30a7b-c25b-47dd-ad96-0f5ec87cd041)

Rejected merge verify, recorded by B in `review-B.md` §merge B:

- Attempt `42e30a7b-c25b-47dd-ad96-0f5ec87cd041`; rejected verify run `cddc60b1-b7bb-4b7a-bf60-82dacae2dae9`; receipt command `bun run framework:verify`, exit 1; land runner `akrogon verify --attempt 42e30a7b-c25b-47dd-ad96-0f5ec87cd041`.
- Base `bfcf2bbdde8489366d5d89617893def8edd168b8`; rejected head `a8983604fb2c991f1bd99013562afdf51ded7738`. Kept log `implementation/check-verify-1794181663290-2996580.log`.
- No rebase occurred in the repair: `1b2e102296` has the rejected head as its parent. Final head `1b2e102296c5411922dc535bbc85c0c6816f9884`, same base.

### M1 — recorder fixture never reached the mocked repair path (leaf-caused, repaired)

Red on the rejected head, B's exact reproducer:

```sh
akrogon run-check --name merge-recorder-repro -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'B-F3: a three-handoff copy repair'
```

`check merge-recorder-repro: 1 implementation/check-merge-recorder-repro-1794181838009-3561828.log` — `CLAIM_BINDING_WRONG_PROVIDER: 356` instead of `UNEXPECTED_PAID_LAUNCH`. Cause: the leaf's sourced-profile fixture change gives fixture-network providers a `google_business_profile` value and maps-bound `source_url`s, so synthesized bindings take the `googleForm` credit path, which requires a link to that profile URL. The test's `normalizeRecordedAttribution` still injected `per maps.example` host credit, so the claim gate rejected the copied recorded content before the run reached the asserted session refusal.

Repair commit `1b2e102296c5411922dc535bbc85c0c6816f9884` (`Test-Change: .claude/hooks/tests/fixture-weave-recorder-repair.test.ts merge-red M1: update recorded-fixture attribution to the current sourced-profile credit contract`): the helper reads the copied `provider-observations.json` and emits the contract's existing shared Source line (`Source: [Name](gbp), YYYY-MM-DD`) for each provider whose rating or review count prints on the page — the credit form that also covers table rows, where `pageLinkSpans` never registers anchors (table-cell `state.src` is the whole row line, so `span.src === token.content` never matches). `maps.example` host text is kept so fact-kind bindings still credit by `namesHost`. The expected error, event sequence, and byte-equality assertions are unchanged.

Green reruns of the same reproducer:

- `check merge-recorder-repro: 0 implementation/check-merge-recorder-repro-1794182277774-3880549.log` — 7/7 pass, B-F3 included.
- `check merge-recorder-suite: 0 implementation/check-merge-recorder-suite-1794182310718-3902195.log` — 16/16 across both recorder files.
- `check merge-fixture-network: 0 implementation/check-merge-fixture-network-1794182326675-3924372.log` — unchanged real fixture network still green (contract/boundary/negative/pools/rendered-pairs PASS).
- `check recheck2-recorder-current: 0 implementation/check-recheck2-recorder-current-1794182526626-4088904.log` — B's own rerun on the final head: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/fixture-weave-recorder.test.ts ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`, 16/16.
- `check cheap: 0 implementation/check-cheap-1794182383094-3967790.log` on `1b2e102296`; `akrogon verify` green on `1b2e102296c5411922dc535bbc85c0c6816f9884`.

### M2 — remote-image unit (withdrawn by B as expected negative-control output)

Original merge output flagged `test:remote-image | [FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` under command `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`.

Narrow retry on the rejected head: `akrogon run-check --name merge-remote-image-repro -- bun run test:remote-image` → `check merge-remote-image-repro: 0 implementation/check-merge-remote-image-repro-1794181843085-3565588.log`. The suite exits 0: proxy-control deliberately injects a build-time image fetch, requires the child to exit 1, and prints that child's failure output; the normal proof then reports `[PASS] no network attempts during build`. B confirmed in `check recheck2-b-original-remote: 0 implementation/check-recheck2-b-original-remote-1794182489971-4072010.log` and `check recheck2-b-exits: 0 implementation/check-recheck2-b-exits-1794182450479-4042635.log`, and withdrew M2: the flagged line is the negative control's expected output, not a failed unit. No product repair, no base-red issue.
