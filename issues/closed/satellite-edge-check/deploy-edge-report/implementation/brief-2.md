# Sub-brief U2 — deploy-edge-report: the edge-check module

Leaf: deploy-edge-report. You implement unit U2 of the plan. Creation commit: 6707b96437 (your worktree HEAD).

## 1. Goal

Create the new validation subroutine `.claude/skills/dev-cf-pages-deploy/subroutines/validation/edge-check/index.ts` owning the edge check and its skip rule, plus its doc `.claude/skills/dev-cf-pages-deploy/subroutines/validation/edge-check.md`, and export the existing `queryAddresses` from the liveness module. Plan decisions D1, D2, D4, D5, D8 (the `edgeFailureSummary` formatter).

## 2. Numbered acceptance criteria

1. `subroutines/validation/edge-check/index.ts` exports `checkEdge(input, deps)` and `edgeFailureSummary(edge)`, exactly matching the planned test file `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/edge-check.test.ts` (already on your checkout, committed red-first). Read that test file first — it is the exact behavioral contract. Key semantics:

   - Input: `{ domain, apexAddresses, config, skipLiveness?, dryRun? }`; deps are the same `LivenessDeps` seam style liveness uses (`doh`, `pinned`, `fetch`, `sleep` as applicable — read liveness for the exact type).
   - Skip rule first, before any network work: `skipLiveness` → `{ skipped: true, reason: "operator requested liveness follow-up" }` (verbatim liveness string, and it takes precedence over dry run); then `dryRun` → `{ skipped: true, reason: "dry-run" }`. A skipped check makes zero DoH calls. Never a fake pass.
   - Two probes run side by side (Promise.all): the http probe requests `http://<domain>/` pinned to each of `apexAddresses` in turn (failover inside the probe); the www probe first resolves `www.<domain>` with exactly ONE `queryAddresses` call (types `[1]` = `PAGE_DNS_TYPES`, resolvers `RESOLVERS`, cap from `liveness_check_timeout_seconds`, the probe's signal passed through — never the settle loop), then requests `https://www.<domain>/` pinned to the resolved addresses.
   - Each probe runs under one shared `AbortSignal.timeout` derived from `config.infrastructure.liveness_check_timeout_seconds` across its DoH round and its address requests (the test asserts both failover calls carry the identical signal object).
   - A probe passes when status is 301 or 308 AND `new URL(location, requestUrl).href === "https://<domain>/"`. Exact compare: 302 fails, 301 to another host fails, 301 to `https://<domain>/home` fails.
   - Records: `{ url, pass: true|false, status_code, location }` for a response (location is the raw header or null); `{ url, pass: false, unresolved }` when resolution yields no address — `unresolved` preserves per-resolver detail (the test asserts it contains "cloudflare-dns.com", "dns.google" and "NXDOMAIN" for that outcome; reuse the same detail text shape liveness builds from query outcomes); `{ url, pass: false, error }` when every pinned request throws — record the last error's message text. An empty address list records `error` with the text `no settled address answered <url>`.
   - Never throws for a request outcome; the catch wraps exactly the DoH round and the pinned requests.
   - An unresolved www attempts no www request.
   - Unread response bodies are cancelled in a cleanup try/catch (the url-smoke pattern — the test asserts both probe bodies get cancelled).
   - The www DoH round costs exactly one `doh` call even when unresolved (the test counts).

2. `edgeFailureSummary(edge)` returns null for skipped or all-passing edges; otherwise joins failing probes with `; ` in probe order http-then-www, each rendered as `http <status_code>` / `www <status_code>` plus ` to <location>` when a Location header is present, `http unresolved` / `www unresolved` for the unresolved shape, or `http error` / `www error` for the error shape. Exact strings are pinned by the test.

3. `liveness/index.ts` gains `export` on `queryAddresses` with zero behavior change (visibility only). Read how `queryAddresses` is written today; export it unchanged.

4. `subroutines/validation/edge-check.md` documents the subroutine in the style of `subroutines/validation/liveness.md` and `url-smoke.md`: what the check is, the skip rule and its exact reasons, the pass rule, the three record shapes, the never-throw guarantee, the `edgeFailureSummary` contract.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/edge-check.test.ts` — the exact contract, read it in full first
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — `queryAddresses` (the function to export), `LivenessDeps`/`DohDeps`, `RESOLVERS`, `PAGE_DNS_TYPES`, how per-resolver detail text is built, the timeout config access
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` — the failover-across-addresses pattern, body-cancel hygiene, shared timeout signal pattern
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md` and `url-smoke.md` — doc style to copy
- `.claude/skills/_shared/libraries/cf-transport/` — the `pinned`/`queryDns` seam types
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns exactly: `.claude/skills/dev-cf-pages-deploy/subroutines/validation/edge-check/index.ts` (new), `.claude/skills/dev-cf-pages-deploy/subroutines/validation/edge-check.md` (new), `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (one-word export change only).
- Chunks that must land first: none. NOTE: `contracts.ts` does NOT yet hold `EdgeCheck` in your worktree (a parallel worker adds it). TypeScript type imports resolve at merge time; bun strips types at runtime, so import the type the way url-smoke imports `DeployLog` and do not work around its absence — the unit tests must pass at runtime today.
- No shared test resource.
- The test file exists on your checkout already (committed red-first); do not edit any test.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that stays red once your implementation is correct is a mismatch returned to the plan author, never a test fix. Reason: tests are locked after planning. Exception: none.
- Do not change anything in `liveness/index.ts` beyond adding the `export` keyword to `queryAddresses` — the smallest diff, since every other caller's behavior must stay byte-identical. Exception: none.
- Do not use the settle loop (`settleAddresses`) for the www lookup — the brief locks one capped round with resolver detail. Exception: none.
- Do not throw, halt or use `halt()` for any probe outcome; every outcome is data. Exception: none. (Do not import halt at all.)
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from the plan author authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 6707b96437` and make the unit's returned commit once, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed value that is not declared is a mismatch. Reason: no human answers a seat's command. No exception.

## 6. Ordered steps

1. Read the test file in full; derive the exact input shape, record keys, strings and call-count assertions.
2. Read `queryAddresses` in liveness and the url-smoke probe patterns.
3. Write `edge-check/index.ts` (criteria 1-2) and the export in liveness (criterion 3).
4. Run the targeted command below until green.
5. Write `edge-check.md` (criterion 4).
6. Run the regression command for liveness and url-smoke.
7. Commit only the owned files.

Advisory size: 3 files, under 20 turns.

## 7. Commands

Targeted (must end green):
```
akrogon run-check --name u2-edge -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/edge-check.test.ts
```
Regression (must stay green):
```
akrogon run-check --name u2-regression -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts
```
Install dependencies in your worktree first if tests fail to resolve imports: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Done when: the targeted command is green, the regression command is green, the doc exists, one commit on top of 6707b96437 in your worktree. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line; at most a short excerpt pasted in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
