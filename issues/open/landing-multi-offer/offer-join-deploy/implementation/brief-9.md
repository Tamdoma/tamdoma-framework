# Brief U9: Deploy test consolidation

## 1. Goal

Prove hub check, mode, join flows, gate wiring, and live-commit recording in one test file. Covers AC1-AC3, AC7-AC11.

## 2. Numbered acceptance criteria

1. `deploy-core.test.ts` hub tests: one pass plus one failure per part (recorded hub, repo id, worker script, worker domains including domain on another Worker, liveness routes), each naming the failed part.
2. Mode tests: no recorded hub means create, recorded passing hub means join, recorded failing hub halts `HUB_CHECK_FAILED`; missing receipt never selects create.
3. Handoff tests: absent `offer_slug` runs create unchanged (existing tests pass); extension-phase handoff with `deploy_action` prep or bring_up plus `offer_slug` runs join.
4. Join prep tests: wrangler.jsonc and hub fields byte-identical after prep; candidate sha plus prep_at recorded; branch-head fallback when `live_commit_sha` absent; `FORM_INTAKE_MISSING` names missing artifact.
5. Join bring_up tests with `installLiveBringUpStubs`: stub saw no `wrangler deploy`, trigger, repo-connection, or `triggerBuild` call; timeout case; moved-head `JOIN_HEAD_MOVED` case; success records `live_commit_sha` with deployment id and limit note.
6. Join go-live tests: stub saw no DNS, certificate, custom-domain, or redirect call; all-routes pass writes `completed_at`; one 500 fails with no `completed_at`.
7. Create go-live tests: review-on records review-off sha as `live_commit_sha`; gate builds that sha.
8. Gate wiring tests: `compareSites` verdicts for the U3 fixture pairs load through the same declared-additions reader join prep uses; URL-capture equals dist-capture.
9. All tests use typed fixtures or `satisfies`, never `as unknown`; real `Bun.spawn` captured at module top for build tests; `bun test` paths use `./` prefix.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (createFixture l.734, installLiveBringUpStubs l.538)
- U1 `contracts.ts`, U2 `hub-check.ts`, U3 `unchanged-output.ts`, U4 `deploy-core.ts` (call the real functions, stub only REST/fetch/spawn boundaries)
- `learnings/history/2026-09-18-as-unknown-cast-test-fixtures.md`, `2026-09-18-real-subprocess-spawn-capture.md`, `2026-09-13-bun-test-path-needs-dot-slash.md`

## 4. Change list and needed interfaces

Prerequisites: U1, U2, U3, U4 landed.
Owns: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` only. Reads U3 fixtures and U5 offers.yaml shape but does not edit them.
Consumes: hub check, mode, gate, join branches. Produces: proof for AC1-AC3, AC7-AC11.

Interfaces: same HubCheckResult, GateResult, DeclaredAdditions, evidence shapes from U1-U4. Stub `cf-rest` and GitHub responses plus fetch; test parsing, not auth.

## 5. Do-not, reasons and exceptions

- Do not edit libraries or schemas; U1-U4 own them and already landed. Reason: single-writer. Exception: a one-line test-only helper inside the test file.
- Do not use `as unknown` casts. Reason: hides contract drift. Exception: none.
- Do not run the real join; A owns AC13 after the suite. Reason: slow-run scope. Exception: none.
- Do not weaken an existing test to fit new code; fix the test setup or return a mismatch. Reason: create flow must stay green. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in the one test file for the reasons above; any library fix needed is a mismatch to A.

## 6. Ordered steps

1. Hub plus mode tests for criteria 1-2: derive part names and halt strings before code; show fail-first on one part.
2. Handoff tests for criterion 3: absent means create, extension-phase means join.
3. Join prep plus bring_up plus go-live tests for criteria 4-6: forbidden-call assertions via stub record, timeout, moved-head, 500 cases.
4. Create go-live plus gate wiring for criteria 7-8: sha source, declared-additions reader, URL-capture equality.
5. Full criteria 9 hygiene pass: typed fixtures, realSpawn, ./ prefix.
6. Run section 7 command plus the targeted `bun test ./.../deploy-core.test.ts` and report both.

Advisory size: about 1 large file and under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-9 hold, section 7 plus targeted bun test pass, one commit holds only the test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
