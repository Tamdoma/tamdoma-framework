# Brief 3: join-draft-stage U3 — draft-stage implementation

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/join-draft-stage-u3` (created at the lane head after wave 1 lands; the test file there already contains the failing draft-stage tests).

## 1. Goal

Make the wave-1 draft-stage tests pass by implementing `join_stage: "draft"` on join bring-up. Plan decisions D1-D6. Smallest diff; existing behavior unchanged for every caller without `join_stage`.

## 2. Numbered acceptance criteria

- AC1: all tests in `test/deploy-core.test.ts` pass, including the wave-1 draft-stage tests and every pre-existing test.
- AC2: `runBringUp` halts `INVALID_HANDOFF` before `joinContextFor` when the bring_up handoff has `join_stage` but no `offer_slug`.
- AC3: `runJoinBringUp` halts `INVALID_HANDOFF` (phase `validation/join-bring-up`) before `readJoinPrepEvidence`/head checks/`pollJoinDeployment` when `join_stage !== "draft"` or `join.config.worker.runtime !== "emdash"`. The join_stage === undefined path is byte-for-byte today's flow.
- AC4: draft-stage route checks fail unless each joining offer `entry.routes` route answers exactly 404; other required routes still need 200, un-emitted optional 200-or-404. Retry loop (5 attempts, 15 s) and redirect-following fetch unchanged.
- AC5: a fetch throw yields `route_statuses` entry `{ url, status: 0, detail: <error.message> }`; the `join_route_check_failed` warning includes `detail`; `CUSTOM_DOMAIN_HTTP_FAILED`'s `failed_routes` carries URL, status and detail.
- AC6: `workers-bring-up.json` records `join_stage: "draft"` when set and validates against `deploy-log.schema.json`; absent `join_stage` writes no key.
- AC7: `deploy-handoff.schema.json` bring_up branch accepts `join_stage: "draft"` and rejects any other `join_stage` value (schema arm of criterion 4c).
- AC8: `bun run test:migrate-deploy-workers:typecheck`-style typecheck cleanliness for the touched files is preserved (the repo check below covers it via contracts:verify? — verify with `bunx tsc` only if the repo check does not).

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: `JoinRouteStatus` :1286, `JoinBringUpEvidence` :1300-1314, `joinRoutesFor`/`joinRouteStatusFails`/`applyEmittedOptional` :1429-1468, `fetchJoinRouteStatuses` :1470-1500, `runJoinBringUp` :1714-1770, `runJoinGoLive` :1772-1810, `runBringUp` :2546-2560, `offerSlugOf` :1284, `OfferEntry` :1318.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`: `BringUpHandoff` :281-290.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`: bring_up `then` :109-121 (`unevaluatedProperties: false` means only the listed keys pass).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`: join bring_up variant :206-224, `routeStatus` $def :239-246 (both `additionalProperties: false` — new fields must be declared).
- `test/deploy-core.test.ts`: the wave-1 `join draft stage` tests and `joinProjectConfig`/`installJoinFetch` — read them as the contract.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `data/deploy-handoff.schema.json`, `data/deploy-log.schema.json`. Must land first: wave-1 test file (already on the lane). Shared resources: none.

Concretely:
- `contracts.ts`: `BringUpHandoff.inputs` += `join_stage?: "draft"`.
- `deploy-handoff.schema.json` bring_up `then.properties`: += `"join_stage": { "const": "draft" }`.
- `deploy-log.schema.json`: join bring_up `properties` += `"join_stage": { "const": "draft" }` (not in `required`); `routeStatus` properties += `"detail": { "type": "string" }`.
- `deploy-core.ts`:
  - `JoinRouteStatus` = `{ url: string; status: number; detail?: string }`.
  - `JoinBringUpEvidence` += `join_stage?: "draft"`.
  - `runBringUp`: after `const offerSlug = offerSlugOf(handoff.inputs);` add the AC2 guard halting `INVALID_HANDOFF` phase `phases/bring-up`.
  - `runJoinBringUp`: first lines — `const joinStage = handoff.inputs.join_stage;` then `if (joinStage !== undefined && joinStage !== "draft") halt("INVALID_HANDOFF", "join_stage is only \"draft\"", "validation/join-bring-up", { join_stage: String(joinStage) });` and `if (joinStage === "draft" && join.config.worker.runtime !== "emdash") halt("INVALID_HANDOFF", "join_stage draft requires an emdash worker runtime", "validation/join-bring-up", {});` before `readJoinPrepEvidence`. (Exact messages are yours; keep codes and phases.)
  - Draft route membership: derive `const draftRoutes = joinStage === "draft" ? offerEntryFor(await readJoinOffersFile(...), offerSlug, ...).routes.map(normalizeRoute) : []` — reuse the `offers` read already in `runJoinBringUp`; pass `draftRoutes` into `fetchJoinRouteStatuses` as a new optional last param (`draftRoutes: string[] = []`), keeping `JoinRoutes` and `applyEmittedOptional` unchanged so prep/go-live stay identical. Inside, compute `expectation` per check (`draft` when the normalized route is in the set, else `optional`/`required`), and make `joinRouteStatusFails` take the expectation: draft fails unless status === 404.
  - `fetchJoinRouteStatuses`: capture `detail = error instanceof Error ? error.message : String(error)` in the catch; include `detail` in the status entry and the `join_route_check_failed` warn payload when set.
  - Evidence: `...(joinStage === undefined ? {} : { join_stage: joinStage })`.
  - `CUSTOM_DOMAIN_HTTP_FAILED` `failed_routes` line: `url -> status` plus ` (${detail})` when present.
- Do NOT touch `runJoinGoLive`, `runJoinPrep`, `pollJoinDeployment`, `assertCandidateIsHead`, or `persistLiveCommit`.

## 5. Do-not, reasons and exceptions

- Do not add `redirect: "manual"` or any new fetch option — the operator decision narrowed 2a to the existing default-redirect fetch.
- Do not widen `join_stage` to other values, other deploy_actions, or go-live — locked design.
- Do not move joining routes into `optional_routes` or touch `emittedOptionalRoutes`/`compareSites` — excluded by design.
- Do not edit the test file — it is unit 1's landed contract; a failing test that disagrees with your read is a mismatch return, not a test edit.
- Do not add callers, retries, timers, or broad catches.
- If the wave-1 tests encode an interface different from section 4 (e.g. they call `fetchJoinRouteStatuses` differently), follow the tests and note the deviation in your report — the test contract wins over this prose; anything beyond both is a mismatch return with evidence. The exception is a revised brief from A authorizing that change.
- Reasons restated: locked design forecloses alternate checks; test file ownership keeps red/green honest; a mismatch is the only sanctioned scope change.

## 6. Ordered steps

1. `bun install` if needed; run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "draft"` and record the failing set (red evidence baseline).
2. Edit `contracts.ts`, `deploy-handoff.schema.json`, `deploy-log.schema.json` (AC6, AC7 surface).
3. Edit `deploy-core.ts` per section 4 (AC2-AC5).
4. Re-run the `-t "draft"` filter; then run the whole file once (`bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, long — several minutes; use the `-t join` filter first for iteration).
5. Run the commands below; commit per file or one commit `join-draft-stage: draft join_stage bring-up check`; return the report with the commit id(s).

Advisory size: 4 files, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7be93fcc01e10d10577fb37c3fcd437803f92866`.

Iteration: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "draft"` then the full file.

## 8. Done-when, evidence and report

Done when: the whole `deploy-core.test.ts` file is green, `test_changed` output pasted, commits on the detached HEAD. Report any deviation from section 4 the tests required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
