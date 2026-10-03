# Implementation report: join-draft-stage

Base: `7be93fcc01e10d10577fb37c3fcd437803f92866` (AKROGON_BASE)
Head: `6b960d812` on branch `join-draft-stage`

## Changed files and reasons

- `test/deploy-core.test.ts` (+262/−2, commit `7407daa8d`) — fail-first `describe("join draft stage")` with the six criterion test groups; `joinProjectConfig` gained a `runtime: "emdash"` override with a schema-valid `worker.emdash`; `JoinFetchOptions`/`installJoinFetch` gained `routeErrors`; `runJoinDraftBringUp` helper injects `join_stage` into the parsed handoff; `writeJoinFixture` overrides widened to `Parameters<typeof joinProjectConfig>[0]`.
- `SKILL.md` (+5/−1, commit `ff639cee4`) — `join_stage` optional input row (enum `[draft]`) and one Join Mode sentence.
- `deploy-core.ts`, `contracts.ts`, `deploy-handoff.schema.json`, `deploy-log.schema.json` (+45/−15, commit `6b960d812`) — implementation: `join_stage?: "draft"` on `BringUpHandoff` and `JoinBringUpEvidence`; schema const `"draft"` on the bring_up branch and the join bring_up evidence variant; `routeStatus` gained optional `detail`; `JoinRouteStatus` gained `detail?`; `joinRouteStatusFails` now takes `"required" | "optional" | "draft"`; `fetchJoinRouteStatuses` gained optional `draftRoutes` param (default `[]`) and captures fetch error messages into `detail` for the status entry, the `join_route_check_failed` warning and `failed_routes`; `runJoinBringUp` opens with the two `INVALID_HANDOFF` guards (non-draft value, non-emdash runtime) before prep evidence, head checks and the deployment poll; `runBringUp` halts `INVALID_HANDOFF` when `join_stage` is set without `offer_slug` before `joinContextFor` runs any fetch.
- Plan deviation recorded in `plan.md` Implementation notes: draft membership passes as a `draftRoutes` param, not a `JoinRoutes` field — `joinRoutesFor`/`applyEmittedOptional`/`runJoinGoLive` are byte-identical, so prep and go-live cannot drift.

## Commands run (lane)

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 247 pass / 0 fail, 3m03s. Covers criteria 1-6.
- `bun run hooks:parity && bun run contracts:verify` (test and test_changed, `AKROGON_BASE` exported) — parity 17 pass / 0 fail; `contracts: ok` with pre-existing `test-audit-backlink-portfolio` warnings unrelated to this diff. Wall ~seconds.
- `bun run hooks:selftest` — 2059 pass / 0 fail, 1m29s.

## Fail-first evidence (worker worktree, before implementation)

`bun test -t "draft"` on the wave-1 commit: 6 fail / 2 pass. AC1 `CUSTOM_DOMAIN_HTTP_FAILED` (joining 404s in `required`); AC2 no `-> 200` failure (old rule accepts); AC4a/b/c resolved instead of `INVALID_HANDOFF`; AC6 `failed_routes` carried `-> 0` without the error message. AC3 and AC5 were green on base as designed (regression pins). After U3: 8 pass / 0 fail on the same filter; `-t "join"` 55 pass; full file 247 pass.

## Criterion map

| # | Proof | Result |
|---|-------|--------|
| 1 | `join draft bring_up passes with joining routes at 404 and records join_stage` | pass — evidence `join_stage: "draft"`, 11 statuses, schema-valid |
| 2 | `join draft bring_up fails a joining route answering 200` | pass — `CUSTOM_DOMAIN_HTTP_FAILED` names `.../offer-b -> 200` |
| 3 | `join draft bring_up still fails a running route answering 404` | pass — names `.../offer-a -> 404` |
| 4 | three tests: no `offer_slug` (a), non-emdash config (b), `join_stage: "live"` (c, both schema and runtime arms); each asserts 0 `listDeployments` calls and empty fetch log | pass |
| 5 | `join bring_up without join_stage keeps 200-only checks` + all pre-existing join tests unchanged | pass |
| 6 | `join draft bring_up records socket hangup detail on an unreachable running route` | pass — `failed_routes`, evidence entry `status: 0` + `detail`, and `join_route_check_failed` warning all carry URL and message |
| 7 | all `checks` commands above | pass |

## Known limitations

- A draft-stage 404 does not separate a draft entry from a missing route file or entry binding; redirects are followed as today (locked design, recorded in plan.md).
- `test:migrate-deploy-workers:typecheck` reports 3 errors in `dev-cf-pages-deploy/scripts/shutdown-core.ts`, untouched by this leaf (pre-existing on base); the leaf's touched files typecheck clean under it.
- Consumer wiring (emdash-offer-join add-offer passing `join_stage: "draft"`) is out of scope per design; it lands at that leaf's check.fix.

## Unverified criteria

None.

## check.fix — merge-check repair (2026-10-03)

Input: `review-B.md` merge entry — `framework:verify` (merge_checks verify) exited 2 in `skills:typecheck` with `TS2307 markdown-it` plus implicit-any cascade in `dev-render-satellite/scripts/render-page.ts`, a file outside the leaf diff, on rebased head `a3599069854e69443dff3b748269de74cba453e9` (base `b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423`).

Cause: the leaf worktree had never run `bun install`; `markdown-it` is declared in `package.json`/`bun.lock` but `node_modules/markdown-it` was absent. tsc ran via the bunx cache and reported unresolvable imports cascading into implicit-any errors — the known mechanism recorded in `learnings/history/2026-09-30-missing-deps-poison-tsc-baseline.md`.

Repair: `bun install` in the leaf worktree (599 packages, no tracked-file changes, no commit). No code change; B's repaired head `a35990698` stands unchanged.

Proof after repair: `bun run framework:verify` completed every stage including `skills:typecheck` (`Done in 1.91s`, zero TS errors), the leaf's `test:cf-workers-deploy` suite, and `satellite-shutdown-proof` (`SHUTDOWN_PROOF PASS`); log: `implementation/checkfix-merge-verify.log`. All `checks` were green on this head in `review-B-merge-check-*.log`; unchanged evidence reused per proof order since no tracked file changed in this pass.
