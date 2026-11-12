# Design: capture-observation-order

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

Q3 — 3b. The quiet window is replaced by an order proof, and the bound cases stay in the leaf.
- Reason: the repair changes the wait the bound tests use, so a leaf without them could call itself done without showing the bound still works. Signpost: class of repeat failures first. A moved from 3a to B's 3b.
- Rejected 3a: smaller, but leaves the bound unproven after the change.
- Binding: the fixed quiet window is removed. A width is left only after an order proof on the request-observation path that feeds `pending`. No wall-clock constant decides settle except the settle bound. Witness: a controlled delay of that observation past the old window is red against the old rule and green against the replacement, with `/a`, `/b` and `/loaded.txt` recorded at both widths.
- Binding, bounds: once a hung request is observed, the capture fails at its bound naming route, width and URL. With page work held blocked, the bound rejects without that page task finishing, with no unhandled rejection, and the barrier is cancelled. A request that never reached observation is not invented in the message. No existing case is weakened, the under-1800 ms assertion included, and the continued-ping case stays.
- Not promised: that the two live bound tests never go red again on a starved host. The door reads them in later merge runs.
- Open for the plan: which stream supplies the order. If the plan cannot show an order proof with a local witness, the leaf stops and reports. It ships no longer window.

Cut: one issue, three leaves, C2, C3 and C4, no dependency between them.

Consultant dissent: none standing. B's RR1 (authority for 1a) and RR2 (both Host forms) are adopted in Q1. B's F1 is adopted in Q2.

Excluded here: repairs Q1 (remote-image recorder, carried to framework-check-review for the operator), Q2 (owner: leaf `font-check-private-browser`), Q4 (owner: leaf `kit-fixture-dispose`).

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth, secret, model stage or outside call is involved. Everything runs on the local machine.
- Each test is the proof of one done-criterion. Criterion 1 is a bug-fix proof: the stalled-observation case is red against the rule before the leaf and green after.
- The cheapest sufficient test needs a real browser, because the fault is the order between the browser's request events and the page's answers. A small production change that exposes a seam for a controlled delay is allowed. No runner, pool or fixture factory is built.
- No existing case is loosened or deleted. Each guards a past regression of this capture. This is a constraint on the leaf, stated in the brief's What, not a done-criterion. (A,B)
- Criterion 2 is a statement about the code's shape and is judged by reading, together with criterion 1's red-before case.
- No number is added: no new wait, no larger default bound.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`: `captureRoute`, its inner `settle`, `settleQuietWindowMs`, the `pending` bookkeeping and the bound message.
- The capture settle cases in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. They run in `test:cf-workers-deploy`, a member of `framework:verify:core`.

Literal interfaces:

- `captureRoute` takes positional arguments with a default settle bound of 30,000 ms. `captureSite` passes `source.settleTimeout`.
- `pending` is filled on Playwright's `request` event and emptied on request finish, request failure and main-frame navigation. `context.route("**/*")` intercepts every request.
- The bound rejects through a race, with a message that names the route, the width and the unfinished request URLs.
- `observe.routeFetchCount` is the one existing observation hook. The test helper `captureTrace` in `deploy-core.test.ts` prints the `+Nms` event trace when a digest is missing.

Charting observations (forks/repairs.md):

- The red run of 2026-11-05: `load` at +60 ms, the next navigation at +164 ms, `/a?w=390` seen at +2099 ms. Page round-trips kept answering while request observation was late.
- P5 is evidence for the plan, not the witness of criterion 1. The leaf owes that witness through the production capture, red before and green after. (A,B)
- P5: stopping the network process of a private Chromium (`SIGSTOP` on the `network.mojom.NetworkService` process) reproduces that order on demand: the page answered hundreds of round-trips in 300 ms while Node saw no request. After resume, a marker request the page started later was observed after the earlier request, for fetch, image, stylesheet, script and XHR. With a chained `fetch('/a').then(() => fetch('/b'))`, a marker started when Node saw `/a` finish was never observed before `/b`, in 100 runs. Limits: one machine, one Chromium version, one frame, an idle host. Service workers, frames and requests the page starts later from style or layout were not measured.
- P6: the capture cases pass at the base, 23 cases, 39 s.

The order proof (Open for the plan):

- Open for the plan: which stream supplies the order. The fork's candidate is a marker request the page sends, fulfilled locally and observed through the same `request` path. P5 supports it for the measured kinds and does not choose it.
- A page round-trip does not order against request observation. The 2026-11-05 trace and P5 both show this, so a round-trip cannot be the proof.
- "No earlier request is still unseen" must not turn into "no later request can occur". The ping case keeps its present behavior.
- The settle bound must be able to reject while the order proof waits behind blocked page work, and must cancel it.
- If the plan cannot show an order proof with a local witness, the leaf stops and reports. It ships no longer wait and no second quiet time.

Witness shape (decision, from the fork):

- A controlled delay of request observation past the old 100 ms, with the page still answering. It is red against the rule before the leaf and green after, with `/a`, `/b` and `/loaded.txt` recorded at both widths. Open for the plan: where the delay is applied. P5's stop of a private browser's network process is one measured way. A seam in the capture is another. The report states which part of the path the chosen delay does not cover.
- Bound witnesses are controlled the same way: a request made to hang after it was observed, and page work held blocked by the test.
- The witness browser is private to the test. It never stops a process of a browser another test uses. Open for the plan: the capture cases today share `sharedCaptureBrowser`, so a witness that stops a browser process needs its own browser.

State this leaf changes, and who relies on it:

- The moment a width is left. Consumers: `captureSite` and through it the unchanged-output comparison, which reads the recorded responses and digests per route and width. Decision: nothing the order proof sends or receives enters that result (criterion 6).
- The time a capture takes per width. Today each width waits at least 100 ms after the last request. No consumer relies on that wait. No cost number is promised.
- The bound message. Consumers: the bound cases, which expect the route, the width and the hung URL. Decision: the message keeps naming only observed requests.

Exclusions and their owners:

- The live bound cases on a starved host: recorded in the chart's Off route, read by the chart door in later merge runs.
- No shared naming or timeout helper is added.
