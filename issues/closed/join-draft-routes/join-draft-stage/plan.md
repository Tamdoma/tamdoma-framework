# Plan: join-draft-stage

Add optional bring_up handoff input `join_stage: "draft"` to join bring-up: each joining offer route must answer exactly 404; every other join-set route keeps today's rule. Valid only on a join bring_up bound by `offer_slug` whose project config has `worker.runtime: emdash`; any other use halts `INVALID_HANDOFF` before any deployment poll or route fetch. Debate off (`debate: no`); this plan is direct synthesis of brief + locked design.

## Decisions

- D1 — Contract surface. `BringUpHandoff.inputs` gains `join_stage?: "draft"` in `scripts/libraries/contracts.ts` (~line 287). `data/deploy-handoff.schema.json` bring_up `then.properties` gains `"join_stage": { "const": "draft" }` (the `unevaluatedProperties: false` branch then rejects bad values at parse, satisfying criterion 4c's schema arm).
- D2 — Guard placement. `runBringUp` (deploy-core.ts:2546) halts `INVALID_HANDOFF` when `handoff.inputs.join_stage !== undefined && offerSlug === undefined`, immediately after `requireBringUpHandoff` and before `joinContextFor` runs `runHubCheck` fetches (criterion 4a). `runJoinBringUp` (deploy-core.ts:1714) opens with the two remaining guards — `join_stage !== "draft"` and `join.config.worker.runtime !== "emdash"` — halting `INVALID_HANDOFF` phase `validation/join-bring-up`, before `readJoinPrepEvidence`, `assertCandidateIsHead` and `pollJoinDeployment` (criteria 4b, 4c runtime arm). The typed signature keeps `offerSlug: string`, so the absent-slug check lives only in `runBringUp`.
- D3 — Route expectation model. `JoinRoutes` gains `draft: string[]`. `joinRoutesFor` returns `draft: []` and `applyEmittedOptional` passes `draft` through, so join prep and go-live are byte-for-byte unchanged. In `runJoinBringUp`, when `join_stage === "draft"` the draft member is the joining offer's `entry.routes` (`offerEntryFor(offers, offerSlug, ...)`), which stay inside `required` (normalization keeps `applyEmittedOptional`'s filter correct since emitted set vs optional set is untouched). `fetchJoinRouteStatuses` tags each check `required | optional | draft`; `joinRouteStatusFails` becomes expectation-aware: draft fails unless status is exactly 404. Retry loop (5 attempts, 15s) and redirects-followed fetch are unchanged.
- D4 — Network error detail. `JoinRouteStatus` gains `detail?: string`. The `catch` in `fetchJoinRouteStatuses` stores `error instanceof Error ? error.message : String(error)` per attempt; a final status-0 entry carries the last message. The `join_route_check_failed` warning adds `detail`, and `CUSTOM_DOMAIN_HTTP_FAILED`'s `failed_routes` string keeps `url -> status` plus ` detail` when present (criterion 6). `routeStatus` $def in `deploy-log.schema.json` adds `"detail": { "type": "string" }`.
- D5 — Evidence. `JoinBringUpEvidence` gains `join_stage?: "draft"`; `runJoinBringUp` writes `...(joinStage === undefined ? {} : { join_stage: joinStage })`. The join bring_up variant in `deploy-log.schema.json` (~:207-223) adds `"join_stage": { "const": "draft" }`, not required.
- D6 — Fixture. `joinProjectConfig` overrides gain `runtime?: "emdash"`, adding `runtime: "emdash"` plus a schema-valid `worker.emdash` object (d1_database_name, media_bucket_name, session_kv_title, placement `{mode:"smart"}`, site_url, bun_version, alert_inbox) — needed because `persistLiveCommit` validates the config on the non-dry-run write. `JoinFetchOptions` gains `routeErrors?: Record<string, string>`; `installJoinFetch` throws `new Error(routeErrors[pathname])` for those pathnames.
- D7 — Docs. SKILL.md frontmatter optional-inputs gains `join_stage` (enum `[draft]`, bring_up-only, join-only) next to `offer_slug` (:145), and the Join Mode paragraph (:206) gains one line: draft stage requires exactly 404 on the joining offer's routes and is emdash-only. `subroutines/phases/bring-up.md` and `kit/quickref.md` list no per-action optional inputs (not even `offer_slug`), so they get no edit.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — JoinRouteStatus :1286; joinRoutesFor/applyEmittedOptional :1442-1468; fetchJoinRouteStatuses :1470-1500; runJoinBringUp :1714-1770; runJoinGoLive :1772-1810; requireBringUpHandoff :191; runBringUp :2546.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — BringUpHandoff :281-290.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — bring_up branch :106-120.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — join bring_up :206-224; routeStatus $def :239.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — joinProjectConfig :5716; writeJoinOffers :5790; writeJoinFixture :5818; JoinFetchOptions/installJoinFetch :5882-5954; joinPhaseContexts/readHandoff/runJoinPhases :6501-6537; reserved-offer join tests :6483-6645.
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — buildEntry :74-81 (offer routes/optional_routes shape).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — inputs :95-148; Join Mode :206.
- `issues/config.yaml` — checks block.

## Waves

### Wave 1 — fail-first tests and docs (parallel)

U1 `test/deploy-core.test.ts` — draft-stage tests + fixture support:
- Extend `joinProjectConfig` overrides with `runtime?: "emdash"` (D6); extend `JoinFetchOptions`/`installJoinFetch` with `routeErrors` (D6); small `runJoinDraftBringUp` helper mirroring `runJoinPhases`'s bring-up half that injects `join_stage` into the handoff JSON (typed-safe: edit the parsed object as `{ inputs: Record<string, unknown> }`, never `as unknown`).
- C1 test: emdash join, `join_stage: "draft"`, joining routes (`/offer-b`, `/offer-b/v/a`, `/offer-b/disclaimer`, `/offer-b/thank-you`) answer 404, all others 200 → bring-up passes; evidence `join_stage === "draft"`, `route_statuses` cover every URL with its status, `validateWithSchema(deployLogSchema, evidence)` true. Fails on current code (offer-b routes sit in `required`).
- C2 test: same but `/offer-b` answers 200 → `CUSTOM_DOMAIN_HTTP_FAILED`, `failed_routes` names `https://www.example.test/offer-b` and status 200.
- C3 test: `/offer-a` answers 404 (and a variant answering 500) under draft stage → `CUSTOM_DOMAIN_HTTP_FAILED` naming that URL.
- C4a test: `runBringUp` on a bring_up handoff carrying `join_stage` and no `offer_slug` → `INVALID_HANDOFF`; `installJoinFetch` request log empty (no poll, no route fetch).
- C4b test: `runJoinBringUp` with `join_stage: "draft"` on the default (non-emdash) `joinProjectConfig` context → `INVALID_HANDOFF`; a counting `listDeployments` wrapper records 0 calls and the fetch log is empty.
- C4c test: handoff with `join_stage: "live"` → `validateWithSchema(deployHandoffSchema, handoff)` false and `runBringUp`/`runJoinBringUp` halts `INVALID_HANDOFF` pre-poll (0 `listDeployments` calls).
- C5 test: no `join_stage`, joining routes answer 404 on the emdash config → `CUSTOM_DOMAIN_HTTP_FAILED`; evidence has no `join_stage` key.
- C6 test: `routeErrors: { "/offer-a": "socket hangup" }` → `CUSTOM_DOMAIN_HTTP_FAILED`; `failed_routes` contains the URL and `socket hangup`; the evidence entry carries `status: 0` and `detail` containing `socket hangup`; captured `console.warn` `join_route_check_failed` line carries `url`, `status` and `detail`.
- Regression pin: existing join bring_up/go-live tests run unchanged (no edits to them).

U2 `SKILL.md` — frontmatter `join_stage` optional key + one Join Mode line (D7). No other doc files touched; state in report that `bring-up.md`/`quickref.md` carry no bring_up optional-input list.

### Wave 2 — implementation

U3 `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `data/deploy-handoff.schema.json`, `data/deploy-log.schema.json` — D1-D5 as decided above. Turns U1 red tests green; keeps every pre-existing test green.

Dependency: U3 lands after U1 because the design requires criterion 1 demonstrably red on current code before the fix (fail-first). U1 and U2 share no files and no test resource, so they run in parallel.

## Affected docs

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — one input row and one join-mode line.
- No other agent or human doc lists bring_up inputs or join route rules: `subroutines/phases/bring-up.md`, `subroutines/phases/go-live.md`, `kit/quickref.md`, and `dev-build-emdash` docs stay untouched.

## Criterion → proof map

| # | Criterion | Proof | Command | Size | Catches | Rerun when |
|---|---|---|---|---|---|---|
| 1 | Draft bring-up passes, evidence records join_stage + statuses | C1 test | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | minutes | missing draft rule or evidence field | deploy-core.ts, schemas, test file change |
| 2 | Joining route 200 halts | C2 test | same | minutes | 404-only rule not enforced | same |
| 3 | Other route 404/500 halts | C3 test | same | minutes | draft rule leaking to non-joining routes | same |
| 4 | INVALID_HANDOFF arms a/b/c + schema reject | C4a/b/c tests | same | minutes | validation late, misplaced or missing | same + contracts.ts |
| 5 | Absent join_stage keeps 200-required rule; existing tests unchanged | C5 test + full-file run | same | minutes | unconditional draft rule regression | same |
| 6 | Network error keeps URL + message in warning and failure detail | C6 test | same | minutes | `status 0` losing the error message | same + deploy-log.schema.json |
| 7 | Every `checks` command passes | parity, contracts, test, test_changed (with `AKROGON_BASE`), selftest | `bun run hooks:parity`; `bun run contracts:verify`; `bun run hooks:parity && bun run contracts:verify`; `: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify`; `bun run hooks:selftest` | minutes each; selftest unknown | schema/contract drift across the framework | after all units land |

`test_changed` exports `AKROGON_BASE` from the akrogon dispatch environment; if it is unset in the worker shell, set it to `origin/main` and run the flagged command once. No `merge_checks` run here — the leaf adds none the brief does not name.

## Open limitation (kept, per design)

A 404 cannot separate a draft entry from a missing route file or entry binding, and redirects are followed so a redirect ending in 404 also counts. Rendering is proven by add-offer's preview compare before publish; `join_stage` consumers belong to emdash-offer-join at its check.fix.

## Notes

- No credentials required (brief: "none"; `akrogon status` shows no `Missing:` lines).
- Restart boundaries: none needed; every proof is an idempotent `bun` command on the worktree.
- Brief vs design: no conflicts found.

## Implementation notes

- 2026-10-02: D3 refined — draft membership passes to `fetchJoinRouteStatuses` as an optional `draftRoutes: string[]` param instead of a `JoinRoutes.draft` field. Smaller diff: `JoinRoutes`/`applyEmittedOptional`/`joinRoutesFor` stay byte-identical, so join prep and go-live cannot drift.
