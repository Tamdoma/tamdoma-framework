# Design: kit-fixture-dispose

## Binding decisions, verbatim

Copied from chart `issues/chart/unnamed-verify-reds` and the two earlier records it carries. Each block is the fork's `## Taken` text as recorded.

### Signposts (forks/signposts.md), taken by the operator

Operator, 2026-11-09 (door pane t3k), verbatim: "1a | 2a | 3a | 4a | 5a - but you can spend money on tests if it's cheap | 7b | n1 what you recommend, I want to find those wins, do the tests | n2 yes, outside."

Operator, 2026-11-10 (door pane t3k), verbatim, answering the split round that asked question 6 and the reach conflict again: "1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed"

- 1: 1a. Remove a whole class of repeat failures first, then run time, then tokens.
- 2: 2a, confirmed 2026-11-10 as "this repo only". A finding that needs a change in akrogon is filed there as a seed (seed-issue) and is never charted in this session.
- 3: 3a. A fragile part may be replaced by a simpler one when its existing proofs still pass.
- 4: 4a. A guard goes with the part it guarded, and the leaf names what still catches the failure.
- 5: 5a with the operator's change: cheap paid tests are allowed, inside N1.
- 6: answered 2026-11-10 by split option 2b. A network still being built must be able to receive fixes. A live network stays as it is.
- 7: 7b. Every win found is charted.

Operator, 2026-11-11 (door pane t3k), verbatim, with the answer to round 2 of writer-checker-rule-source (its forks/transport.md): "Something to think about. Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?" Then, answering round 3 of that chart (its forks/check-reduction.md), question 1 option 1a: "1a | 2a | 3a | 4a | 5a"

- Direction for the rest of the session: a rule a chart touches must first earn its place under the operator's check-retirement decision of 2026-10-16 (issues/chart/agent-latitude/forks/check-retirement.md): a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.

How they bind this leaf: 1a ranks this repair (a repeat failure class). 3a allows replacing the fragile part when its existing proofs still pass. 4a lets a guard go only with the part it guarded. Every change to what a blocking check accepts is the operator's, so this leaf loosens no existing case. 2, 5, 6 and 7 do not apply: no akrogon change, no paid call and no network is touched.

### Flaky tests (issues/chart/verify-revisit/forks/cut-rules.md), A's picks under autopilot, 2026-10-24 (not operator words)

- Q5 5a: fix the cause or fold into a proven survivor; no quarantine, no reruns, no blanket timeout raise; explicit budgets allowed after the fixture shrinks (B3). Unnamed failures are classified per log in the flaky leaf. Leaf proof: mechanism removed, intact and broken cases give expected verdicts, aggregate verify green. The door reads the named tests across later merge runs as the chart outcome (C R4), not as a leaf criterion. Standing flaky reader moves to fork lanes-and-guard Q2 (C R5).

### Scope (forks/scope.md), A's pick under autopilot

A's pick under autopilot, 2026-11-11: `1a 2a 3a 4a 5a`. Not operator words.

Q2 — 2a. C1, C2, C3 and C4 become leaves.
- Reason: repeated evidence and a mechanism a log or the code shows. Signpost: class of repeat failures first.
- Rejected 2b: C5 and C7 have no proven cause, and C7 is four unrelated failures.
- Rejected 2c: C4 is a placed, independent teardown problem and the source of both `(unnamed)` entries on today's list.
- Binding: "leaf now" means a bounded outcome ready for planning, not a prescribed implementation. C1's leaf must attribute the `GET /` sender in a bounded local witness before a fix, keeps the planted-control proof effective, and does not ignore `GET /` without that attribution. No longer sleep for C3 and no larger default timeout for C4: each proves an intact and a broken witness with the faulty path gone. C5 and C7 stay recorded in Off route with test names and logs. The door reads them again in merge runs after C2 lands.

Correction by A under autopilot, 2026-11-11, to Q2. Not operator words. C1 is not a leaf of this chart. Reason: probe P3 (forks/repairs.md) attributed the `GET /` sender to `moshi-hook`, a user service outside this repo, and the only repo repair left changes what a blocking check accepts, which the operator decides. The proposal is carried to framework-check-review (forks/repairs.md Taken Q1). C2, C3 and C4 stay leaves. Q5's cut becomes one issue with three leaves.

Q5 — 5a. One issue, one leaf per cause.
- Reason: four different intact and broken witnesses and four different owning files. One leaf would make every cause wait for the least understood one.
- Rejected 5b.
- Binding: parallel where the plans keep separate write surfaces, never a mandatory schedule. A plan that changes a shared helper creates a real dependency. No shared naming wrapper or timeout helper as a prerequisite. Each leaf names its write surface and its intact and broken witness. A witness uses private resources and exercises the concurrency its mechanism needs (C2: overlapping browser lifetimes). Owning-suite evidence and the aggregate verify stay required, a standalone green witness is not enough.

Excluded here: scope Q1 and Q4 (failure names and deleted logs, owner: the akrogon report Tamdoma/akrogon#134, filed), scope Q3 (assemble parity, owner: the framework-check-review chart).

### Repairs (forks/repairs.md), A's pick under autopilot

A's pick under autopilot, 2026-11-11: `1a 2a 3b 4d`, as printed in the round. Not operator words. The final shape was checked once by B (slots/repairs-final-check-B.md), and its one finding is adopted under Q2.

Q4 — 4d. Each test removes its own fixture folder.
- Reason: the short hook deadline no longer applies and no new number is added. Signpost silent, operator value: removing over adding.
- Rejected 4a: refuted by B-P2. Rejected 4b: removes a blocking guard without the operator. Rejected 4c: a larger hook budget and a longer hand-kept list.
- Binding: the aggregate `afterAll` in `local-dev.test.ts` is deleted. Each allocating test calls the fixture's `dispose` in its own `try/finally`, inside its existing 300,000 ms lifetime, so that a failed server start still disposes and a started server is stopped first. `cache-response.test.ts`, `worker-response.test.ts` and `teardown-timeout.test.ts` are unchanged.
- Binding, witness: a parent runs an isolated child test with the real helper and no installs, and finds no root after success, an ordinary failure and a start rejection. A child without the per-case dispose passes its own assertion and the parent's leftover check is red.
- Not claimed: cleanup after a test timeout or a forced kill.
- Recorded only, for framework-check-review: the library's process-exit removal does not run under `bun test`, and the other two files' hooks with their guard.

Cut: one issue, three leaves, C2, C3 and C4, no dependency between them.

Consultant dissent: none standing. B's RR1 (authority for 1a) and RR2 (both Host forms) are adopted in Q1. B's F1 is adopted in Q2.

Excluded here: repairs Q1 (remote-image recorder, carried to framework-check-review for the operator), Q2 (owner: leaf `font-check-private-browser`), Q3 (owner: leaf `capture-observation-order`).

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth, secret, model stage or outside call is involved. Everything runs on the local machine.
- Each test is the proof of one done-criterion. Criterion 1 is new behavior with one deliberate break: the same child without the removal leaves its folder and the leftover check reports it.
- The cheapest sufficient test is a parent that runs a child test process with the real fixture library and no installs, then looks for leftover folders. It is cheap because it installs nothing, and it is at the real boundary because the fault is about what survives the end of a `bun test` process. It uses the repo's existing test runner and a temporary directory inside the test. No machinery is built.
- Criterion 4 is one recorded run, named in the implementation report with its command and listing. It adds no permanent test, because a permanent one would repeat three installs on every verify run.
- No existing guard is deleted or changed. `teardown-timeout.test.ts` stays as it is, and the local-dev cases keep their expectations. This is a constraint on the leaf, stated in the brief's What, not a done-criterion. (A,B)
- No number is added: no hook timeout, no larger default.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`: the module-scope `roots` list, the `afterAll`, the `fixture()` helper and the three tests that call it.
- One new test file in the same folder for criterion 1. The folder runs in `test:emdash-kit` (`bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/`), a member of `framework:verify:rest-a`.

Literal interfaces:

- `createFixtureRoot(sourceDir, { installs })` in `.claude/skills/_shared/libraries/fixture-install/index.mjs` returns `{ root, fixtureDir, dispose }`. `dispose` is a synchronous recursive removal and is safe to call twice.
- `startLocalEmDash({ projectPath, port, localId, host })` returns a server with `origin` and `stop()`.
- The three allocating tests each have a 300,000 ms lifetime: `startLocalEmDash resolves after listen on 127.0.0.1 and localhost`, `startLocalEmDash rejects a start that dies before listen`, `startLocalEmDash listens on the requested origin when the project already has a server`.

Charting observations (forks/repairs.md):

- B-P2: with the repo's pinned Bun (`1.4.3-canary.1+620b50f6a`) the library's process-exit removal left every folder under `bun test`, `bun test --isolate` and `bun test --isolate --parallel=2`, on exit 0 and on a module throw. A direct script removed its folder.
- B-P3: with the same Bun, a `dispose` in the test's own `finally` left no folder after a pass and after a throw inside `try`. An empty `finally` left the folder.
- In both probes the fixture folders were created under the child's `TMPDIR`.
- P6: the two test files pass at the base, 11 cases, 64 s.

State this leaf changes, and who relies on it:

- Fixture folders are removed inside each test instead of after all tests.
  - Nothing later in the file reads a folder after its test ends: each allocating test creates its own through `fixture()`.
  - The third allocating test starts two servers and stops only the second in its `finally`. Open for the plan: whether the second `startLocalEmDash` on the same project ends the first. If it does not, the test stops both before the folder is removed (criterion 3).
  - The rejecting-start test has no `finally` today. Decision: its folder is removed in a `finally` too, so a start rejection and a failed expectation both remove it.
- The module-scope `roots` list and the `afterAll` go away. No other file imports from `local-dev.test.ts`.
- `teardown-timeout.test.ts` scans only `cache-response.test.ts` and `worker-response.test.ts`. It does not read `local-dev.test.ts`, so it is not affected.

Exclusions and their owners:

- The `afterAll` hooks of `cache-response.test.ts` and `worker-response.test.ts` and their guard: unchanged, recorded for the framework-check-review chart, where the operator decides removals. `worker-response.test.ts` also awaits `mf.dispose` in its hook.
- The library's process-exit registration and its comment: unchanged, recorded for the same chart.
- Cleanup after a test timeout or a forced kill: not claimed.
- No shared naming or timeout helper is added.
