# Brief 1: join-draft-stage U1 — fail-first draft-stage tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/join-draft-stage-u1`

## 1. Goal

Extend `test/deploy-core.test.ts` so every leaf done-criterion for `join_stage: "draft"` has a failing-then-passing proof. Most new tests fail RED on the current code; record that output. Plan decisions D2-D7 are your read-only context; you own only the test file.

## 2. Numbered acceptance criteria

Copy the leaf criteria into tests:

- AC1 (criterion 1): a draft-stage join bring-up on an emdash config with joining routes at 404 and all other routes at 200 passes; `workers-bring-up.json` records `join_stage: "draft"` and every route status, and validates against `deploy-log.schema.json`. RED on current code (`CUSTOM_DOMAIN_HTTP_FAILED`, because joining routes sit in `required`).
- AC2 (criterion 2): same setup but `/offer-b` answers 200 → `CUSTOM_DOMAIN_HTTP_FAILED` naming that URL and status. RED on current code (old code accepts 200).
- AC3 (criterion 3): draft-stage run where `/offer-a` answers 404 → `CUSTOM_DOMAIN_HTTP_FAILED` naming that URL. PASS on current code (already fails as required); stays green after the fix — proves the draft rule does not leak to non-joining routes.
- AC4 (criterion 4): `INVALID_HANDOFF` before any deployment poll or route fetch — (a) `runBringUp` on a bring_up handoff with `join_stage` and no `offer_slug`; (b) `runJoinBringUp` with `join_stage: "draft"` on the default non-emdash `joinProjectConfig` context; (c) `join_stage: "live"` — schema rejects (`validateWithSchema(deployHandoffSchema, handoff)` false) and `runJoinBringUp` halts `INVALID_HANDOFF`. For each arm assert zero route/API fetches: `installJoinFetch` request log empty and/or a counting `listDeployments` wrapper called 0 times. AC4a, AC4b and the runJoinBringUp arm of AC4c are RED on current code.
- AC5 (criterion 5): no `join_stage` + emdash config + joining routes at 404 → `CUSTOM_DOMAIN_HTTP_FAILED`; the written `workers-bring-up.json` has no `join_stage` key (`"join_stage" in evidence` false). RED on current code only in its second arm after the schema lands; the halt itself is green today — keep both assertions.
- AC6 (criterion 6): `routeErrors: { "/offer-a": "socket hangup" }` → `CUSTOM_DOMAIN_HTTP_FAILED`; the thrown `DeployHalt`'s `context.failed_routes` contains the `/offer-a` URL and `socket hangup`; the `workers-bring-up.json` entry for that URL has `status: 0` and `detail` containing `socket hangup`; a captured `console.warn` `join_route_check_failed` line carries `url`, `status` and `detail`. RED on current code (catch swallows the message).

## 3. Read-first list

- `test/deploy-core.test.ts`: `joinProjectConfig` :5716, `writeJoinOffers` :5790, `writeJoinFixture` :5818, `JoinFetchOptions`/`installJoinFetch` :5882-5954, `joinCfClient`/`joinGithubClient`/`passingHubCheck` :5965-5998, `joinPhaseContexts`/`readHandoff`/`runJoinPhases` :6501-6537, reserved-offer join tests :6483-6645.
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` :74-81 — `reserveOffer({variants:["a"]})` gives offer-b routes `["/offer-b","/offer-b/v/a","/offer-b/disclaimer","/offer-b/thank-you"]` and optional `["/offer-b/privacy"]`; offer-a routes `["/offer-a","/offer-a/v/a","/offer-a/disclaimer","/offer-a/thank-you"]` and optional `["/offer-a/privacy"]`. Bring-up checks only `canonical_host` (`www.example.test`): 9 required + 2 optional = 11 route_statuses.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runBringUp` :2546, `runJoinBringUp` :1714, `fetchJoinRouteStatuses` :1470 (current shapes you test against).
- `data/project-deploy.schema.json` :46-97 — `worker.emdash` required-member shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` only.

Changes:
- `joinProjectConfig` overrides gain `runtime?: "emdash"`; when set, `worker` gains `runtime: "emdash"` and `emdash: { d1_database_name: "fixture-db", media_bucket_name: "fixture-media", session_kv_title: "fixture-kv", placement: { mode: "smart" }, site_url: "https://www.example.test", bun_version: "1.0.0", alert_inbox: "alerts@example.test" }`. `persistLiveCommit` schema-validates the config on write, so the emdash object must be complete.
- `JoinFetchOptions` gains `routeErrors?: Record<string, string>`; in `installJoinFetch`'s `https://` branch, `throw new Error(routeErrors[pathname])` before the `routeStatuses` lookup.
- A small `runJoinDraftBringUp` helper mirroring the bring-up half of `runJoinPhases`: writes `workers-prep.json` (candidate_sha `b×40`, prep_at, emitted_optional_routes), installs fetch, stubs `Bun.sleep`, builds the join context via `joinPhaseContexts(fixture, candidateSha, [{id:"dep-join-1",created_on:"2999-01-01T00:00:00.000Z"}])`, then calls `runJoinBringUp` with the parsed handoff. To inject `join_stage`, edit the parsed object as `{ inputs: Record<string, unknown> }` — never `as unknown` (lesson 2026-09-18). `readHandoff` returns the `BringUpHandoff` type; a `join_stage` field is added to the type by unit 3 — write `const handoff = await readHandoff(fixture.bringUpHandoffPath) as { inputs: Record<string, unknown>; outputs: object }; handoff.inputs.join_stage = "draft";` style so the test compiles before and after that type lands.
- New `describe("join draft stage")` block (or plain tests beside the join tests) after the reserved-offer join tests, using `createFixture` + `writeJoinFixture` + `reserveJoinOffers`, matching how `runJoinPhases` callers are written.

## 5. Do-not, reasons and exceptions

- Do not edit `scripts/`, `data/`, or `contracts.ts` — unit 3 owns them; touching them here breaks fail-first.
- Do not modify existing join tests — criterion 5 requires them unchanged.
- Do not weaken an assertion to make a RED test green; the red output is the deliverable evidence.
- If a criterion cannot be expressed in this file (e.g. a helper blocks the needed handoff shape), return a mismatch naming the blocker and the smallest correction — do not change scope yourself. The exception is a revised brief from A authorizing the change.
- Reasons restated: implementation files belong to unit 3 so the red state is provable; existing tests are the regression pin; a mismatch is the only sanctioned scope change.

## 6. Ordered steps

1. Read the plan context and test helpers listed above; run `bun install` in the worktree if `node_modules` is absent (test deps are already in the repo's package.json; do not add any).
2. Add the `joinProjectConfig` runtime override, `routeErrors` fetch option, and `runJoinDraftBringUp` helper (AC support).
3. Write the AC1 test; run it (`bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "draft"` or equivalent filter) and confirm it fails with `CUSTOM_DOMAIN_HTTP_FAILED`. Save the output.
4. Write AC2, AC3, AC4a-c, AC5, AC6 tests; run the same filter and record which pass and which fail on current code.
5. Run the full file once if feasible; if it is too long, run the join tests via `-t join` and note that in the report.
6. Commit the test file alone with message like `join-draft-stage: draft-stage bring-up tests (fail-first)` and return the report.

Advisory size: 1 file, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7be93fcc01e10d10577fb37c3fcd437803f92866`.

For step-level red/green evidence also run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t <filter>`.

## 8. Done-when, evidence and report

Done when: the six AC test groups exist, RED/PASS status on current code recorded for each, `test_changed` output pasted, one commit on the detached HEAD. Report any helper the file needed that already exists and got reused.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
