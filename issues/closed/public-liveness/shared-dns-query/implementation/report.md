# Implementation report: shared-dns-query

## Refreshes

- Pre-unit: fetched origin; branch already on `origin/main` `a64b41c5bb` (AKROGON_BASE `a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e`), committed, no rebase needed.
- Post-unit: origin/main moved to `49522eb576`; rebased cleanly (5/5), new AKROGON_BASE `49522eb576e7aedfced58b544b271d7a11df258e`, prior head `abaa575941` → new head `dda007a09e`.

## Units (delegated, one wave of 2)

### U1 — Workers readiness onto `queryDns` (worker commit `30b6d20145`, landed as `d33b57fb37`)

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`: `createPublicAddressResolver` calls `cloudflareTransport().queryDns` once per resolver (`types: [1,28]`, `perRequestCapMs: 30000`, injected fetcher). Outcomes map to `a`/`aaaa` per D1: `addresses` → list, `nxdomain`/`no-answer` → `[]` no error, `failure` → `[]` + error joined `"; "`. `fetchDohAddresses`, `DohAnswer`, `DohResponse`, `ReadinessFetch` deleted.
- Worker run: `check u1-readiness-tests: 0` (422/0). A rerun on lane: `check u1-landed-readiness: 0` (422/0).
- Limitation noted by worker: dual-type failure errors join in settle order, not fixed a-then-aaaa; `"; "` shape preserved. Cast `fetcher as typeof fetch` matches transport's own pattern (Bun `preconnect`).

### U2 — EmDash go-live onto `queryDns` + lesson retirement (landed as `dda007a09e`)

- `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts`: `dohIp`/`DOH_BASE`/`DohAnswer` deleted; `resolveGoLiveAddress` runs `queryDns` (Cloudflare only, `types: [1]`, 30 s cap, `fetchImpl`); `GO_LIVE_DNS_FAILED` on `failure` outcome (host + error) and absent positive (no type-A record). Worker left changes uncommitted on a test mismatch (below); A applied the diff to the lane and committed.
- `learnings/LESSONS.md`: line removed. `learnings/history/2026-10-02-dns-answer-record-types.md`: `Applied 2026-11-12 by .../transport.ts:78` appended.
- Worker runs: `check u2-golive-tests: 1` (31 pass, 1 fail — AC1 mismatch), `check u2-route-cli-tests: 0` (21/0).

## A's test correction (planned-test exception)

- AC1 in `go-live-checks.test.ts` asserted `type=A` in DoH URLs, matching the deleted `dohIp`. The shared contract emits `type=1` (`DohQueryInput.types: number[]`). Corrected the one assertion; committed `0aeeb7cf12` with `Test-Change` trailer. On the lane the file then passed whole: `check u2-landed-golive: 0` (53/0).

## Proof results on head `dda007a09e` (base `49522eb576`)

| Criterion | Command | Result |
|---|---|---|
| 1 readiness verdicts/observations | `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | `check c1-readiness-suite: 0` — 422 pass, 0 fail (52.97 s) |
| 2 CNAME-first pin + DNS failure codes | `bun test .claude/skills/dev-build-emdash/test/go-live-checks.test.ts .claude/skills/dev-build-emdash/test/route-cli.test.ts` | `check c2-golive-suite: 0` — 53 pass, 0 fail (13.97 s) |
| 3 no DoH outside cf-transport | grep `application/dns-json` and `.Answer`/`.Status` outside tests/fixtures/cf-transport | `check c3-no-doh-outside-transport: 0` — no matches |
| 4 lesson retired | grep LESSONS.md absent + history `Applied` tail | `check c4-lesson-retired: 0` |

`akrogon verify` on `dda007a09e`: **green** (full checks suite, receipt written).

## Changed files

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` (U1)
- `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts` (U2)
- `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts` (plan tests T1–T3 + AC1 correction)
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` (stub fix, plan D4)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (plan test T4)
- `learnings/LESSONS.md`, `learnings/history/2026-10-02-dns-answer-record-types.md` (retirement)

## Known limitations

- Error wording changed per brief allowance: HTTP status is now wrapped in the `failure` outcome text ("DoH query failed with status 500"), and the old "has no Answer array"/"has no A/AAAA data" details are replaced by "holds no type-A record".
- `resolveGoLiveAddress` gains a 30 s cap the old unbounded `fetchImpl` lacked (D3, recorded at planning).
- NXDOMAIN (Status 3) now maps to "no type-A record" rather than "has no Answer array"; code unchanged (`GO_LIVE_DNS_FAILED`).

Unverified criteria: none.

## check.fix, 2026-11-12 — red merge rerun

- Recorded command and failing output (review-B.md, merge verify `8b8d4ce6`): `bun run framework:verify` on rejected run base `94d8065ab3f9aa31fa654de67feabb5ded8bfb3f`, head `90c634004ca5a566df3af2cce4735128f874cff7`; red at `motion-probe.spec.ts:79` `reveal: data-animate below the fold becomes visible after scroll` (`Expected true / Received false`, 1 failed, 11 did not run).
- Reproducing command (narrowest red): `bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`.
- Refresh: branch already on `origin/main` `94d8065ab3`; no rebase.
- Rerun: `akrogon run-check --name motion-probe-repro -- bun .claude/skills/test-audit-design-impeccable/test/motion-probe/run.js` → `check motion-probe-repro: 0` (all 12 playwright cases, 5 probe pages compared ok) on head `90c634004c`, base `94d8065ab3`. Green — no repair needed; flaky browser assertion, leaf diff has no causal surface (criterion: none of the leaf's files feed motion fixtures).
- `akrogon verify` rerun on committed head `90c634004c`: **green**.
- Done-criterion proofs unchanged since their green runs on this leaf; no test, helper, fixture, config or lockfile changed in this pass. Wall time: repro ~40 s (size: minutes in plan).
