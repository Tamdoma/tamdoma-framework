# Scope

## Question

Q1. Where do the missing failure names get fixed?

- 1a A report to akrogon, which reads the logs. Nothing is built in this repo.
- 1b The report, plus one leaf here that makes the custom test scripts print a clearer failure line.
- 1c The custom test scripts are rewritten as `bun test` files, the one format akrogon reads today.

Q2. Which open causes become leaves now? The causes are C1 to C7 in slots/map-merged.md.

- 2a C1 to C4: the causes with two or more flips and a mechanism a log or the code already shows.
- 2b C1 to C4, plus C5 and C7 as leaves that first find the cause.
- 2c Only the three with the most flips: C1, C2, C3.

Q3. Where does assemble parity (C6) go? It ran 61.3 s against a 60 s bound, and the clean fix is to retire its whole-repo comparison, which changes what blocks.

- 3a Recorded for the framework-check-review chart, later in this session, where the operator decides removals.
- 3b A leaf here.
- 3c This chart waits for the operator.

Q4. What happens with the 35 `(log gone)` entries? Their logs were deleted on purpose on 2026-10-27 (aac40283de).

- 4a Nothing here. The report to akrogon says old receipts lose their names when evidence is retired.
- 4b The deleted packs are restored.

Q5. How are the leaves cut?

- 5a One issue, one leaf per cause, all parallel.
- 5b One leaf for all causes.

### Carries

- Signposts (forks/signposts.md `## Taken`): class of repeat failures first, then run time, then tokens. This repo only: a finding that needs a change in akrogon is filed there as a report and never charted here. A guard goes with the part it guarded. The operator decides every change to what blocks.
- verify-revisit cut-rules Q5 (issues/chart/verify-revisit/forks/cut-rules.md): fix the cause or fold into a proven survivor. No quarantine, no reruns, no blanket timeout raise. Leaf proof: mechanism removed, intact and broken cases give expected verdicts, aggregate verify green. The door reads the named tests across later merge runs as the chart outcome, not as a leaf criterion.
- Map: slots/map-merged.md, with slots/map-A.md and slots/map-B.md.

## Findings

Full exchange: slots/scope-A.md, slots/scope-B.md, slots/scope-merged.md, slots/scope-rebuttal-B.md. Map: slots/map-merged.md.

Q1
- better-than-training, akrogon `src/flaky.ts` `failedTests`, read 2026-11-11 (A,B): the reader keeps only `bun test` lines `(fail) <name>`. No match reads `(no test name)`. Changed the question: the log already names script and assertion, one reader is missing.
- better-than-training, akrogon `src/verify.ts` `knownRedReceipt`, read 2026-11-11 (A,B): a red head passes when every failed name also failed on the base. Two different unnamed failures share one placeholder and cover each other. Changed the report from a display gap to a merge-check gap.
- better-than-training, red logs (A: 14 from current archives. B: map-B appendix V37, V40, V57, V66, V72), read 2026-11-11: the logs hold the Playwright title, the remote-image `GET /` assertion and the variant-parity fixture failure.
- better-than-training, `.claude/skills/dev-build-astro/test/remote-image/proxy-control.js`, read 2026-11-11 (A,B): it runs `run.js` expecting a failure and echoes its `[FAIL]` line into every log, green ones included.
- operator, signposts Taken, 2026-11-10: "this repo only. Seed the issue into akrogon if needed".
- "Fixed names" has three meanings (B Q1a): raw diagnostics (this repo, already present), the flaky display (akrogon), safe head and base comparison (akrogon). This chart delivers none of the akrogon two.

Q2
- better-than-training, akrogon `flips` over `issues/verify-runs.jsonl`, run 2026-11-11 (A): C1 8, C2 13, C3 13, C4 2.
- better-than-training, source per cause, read 2026-11-11 (B E5, A rechecked C2 and C4): `capture-chain-evidence.ts` `assertSiteFonts` quits and launches a browser it does not own. `unchanged-output.ts` `captureRoute` plus the 2026-11-05 trace (map-B V70) shows first-width requests arriving after the next navigation began. `local-dev.test.ts` `afterAll` has no deadline of its own and `teardown-timeout.test.ts` does not cover that file.
- C1's sender is unknown (A,B). Probe P1 (below) measured Node `fetch` only.
- practitioner, Martin Fowler, "Eradicating Non-Determinism in Tests", 2011-04-14, https://martinfowler.com/articles/nonDeterminism.html, read 2026-11-11 (A): quarantine with a cap, never bare sleeps, poll against a generous timeout. The quarantine half contradicts the standing lock (verify-revisit cut-rules Q5) and is not used.
- The two `(unnamed)` entries on today's list are C4. Recovered logs hold other unnamed hook failures: meta-content coverage, phase-capture, satellite-live-replay, slot-render, review-phase-placement, favicon-e2e (B rebuttal RB1, map-B V12-V13, V19-V21, V25, V27, V30-V31, V59, V64).
- C5 was seen in the same red run as a C2 connect failure (A). Co-occurrence is not cause (B E6).

Q3
- better-than-training, `body-binding.test.ts` criterion 4, read 2026-11-11 (B E8): checks out the historical framework and runs old and current assembly. 61,291 ms against 60,000 ms on 2026-11-08 (map-B V74). No replacement-equivalence proof exists.
- operator, signposts Taken, 2026-11-11: "the operator decides every change to what blocks".

Q4
- better-than-training, `git show --stat aac40283de`, 2026-10-27, read 2026-11-11 (A,B): 5,130 files, "drop closed-leaf evidence files and packs". All 35 verify entries and 1 cheap entry predate it. B recovered all 36 from Git history (map-B V01-V36).

Q5
- better-than-training, owning files read 2026-11-11 (A,B E12): C1 `remote-image/run.js` and `proxy-control.js`. C2 `capture-chain-evidence.ts` and the font and refresh tests. C3 `unchanged-output.ts` and the capture cases in `deploy-core.test.ts`. C4 emdash-kit `local-dev.test.ts`. Different today. A plan that alters a shared helper changes that.

Probe P1 (A, free, local, 2026-11-11, Node v26.13.0)
- Command: a recording HTTP server on 127.0.0.1 port 0, and a child `node` process with the proxy environment `run.js` sets (`HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY=''`, `NODE_USE_ENV_PROXY=1`) calling `fetch` on an http URL, an https URL and the server's own port. Then one plain request to the port from a process without that environment.
- Identity: the local user, no key.
- Result: from the child `GET http://example.invalid/a.png`, `CONNECT example.invalid:443`, `GET http://127.0.0.1:<port>/direct`. From the plain request `GET /`.
- Cleanup: the scratch folder was deleted after the run.
- Limits: Node's `fetch` only. It does not test another HTTP client or request construction inside the build, and it does not say who sent the two `GET /` in the red logs (B rebuttal RB2).

Slots: A and B both picked 1a 2a 3a 4a 5a blind. B's rebuttal (slots/scope-rebuttal-B.md) holds three corrections to the merged notes, all adopted in Taken. No disagreement remains.

## Taken

A's pick under autopilot, 2026-11-11: `1a 2a 3a 4a 5a`. Not operator words.

Q1 — 1a. One report to akrogon, nothing built here.
- Reason: the log already names the script and the assertion. One fix in the reader covers the 112 custom scripts. Signpost: this repo only, an akrogon finding is filed as a report.
- Rejected 1b: a clearer line helps only if 51 files copy the one format the reader accepts. A cause leaf that finds a diagnostic really missing improves it inside that cause.
- Rejected 1c: rewrites 112 scripts, does not cover lint, guard, spawn or signal failures, and Bun prints `(unnamed)` itself.
- Binding: the report covers (1) the reader accepts one failure format, (2) the planted control in `test:remote-image`, with the control child and the harness's final verdict, (3) placeholder names cover each other at merge, with a head and base counterexample, filed as a merge-check defect, (4) a receipt loses its failure names when evidence is retired: 35 verify entries and 1 cheap entry, the deletion in this repo was deliberate and is not blamed on akrogon. The chart does not promise akrogon's display or its merge comparison.

Q2 — 2a. C1, C2, C3 and C4 become leaves.
- Reason: repeated evidence and a mechanism a log or the code shows. Signpost: class of repeat failures first.
- Rejected 2b: C5 and C7 have no proven cause, and C7 is four unrelated failures.
- Rejected 2c: C4 is a placed, independent teardown problem and the source of both `(unnamed)` entries on today's list.
- Binding: "leaf now" means a bounded outcome ready for planning, not a prescribed implementation. C1's leaf must attribute the `GET /` sender in a bounded local witness before a fix, keeps the planted-control proof effective, and does not ignore `GET /` without that attribution. No longer sleep for C3 and no larger default timeout for C4: each proves an intact and a broken witness with the faulty path gone. C5 and C7 stay recorded in Off route with test names and logs. The door reads them again in merge runs after C2 lands.

Q3 — 3a. C6 is carried to framework-check-review.
- Reason: the candidate fix changes what blocks. Signpost: the operator decides every change to what blocks.
- Rejected 3b: a leaf here could only raise the bound or remove the check without the operator.
- Rejected 3c: no approval is needed for C1 to C4.
- Binding: the carry holds the log (map-B V74), the test, the guarded outcome, a valid variation, the candidate survivor and the open proof. Retirement is a candidate, not an established fix.

Q4 — 4a. Nothing here, one report line.
- Reason: the deletion was deliberate and restoring it does not stop the next retirement losing names.
- Rejected 4b.

Q5 — 5a. One issue, one leaf per cause.
- Reason: four different intact and broken witnesses and four different owning files. One leaf would make every cause wait for the least understood one.
- Rejected 5b.
- Binding: parallel where the plans keep separate write surfaces, never a mandatory schedule. A plan that changes a shared helper creates a real dependency. No shared naming wrapper or timeout helper as a prerequisite. Each leaf names its write surface and its intact and broken witness. A witness uses private resources and exercises the concurrency its mechanism needs (C2: overlapping browser lifetimes). Owning-suite evidence and the aggregate verify stay required, a standalone green witness is not enough.

```text
5a                          5b
issue                       issue
 ├─ C1 remote-image          └─ one work order
 ├─ C2 font browser              C1 + C2 + C3 + C4
 ├─ C3 capture settle
 └─ C4 kit teardown
```

Consultant dissent: none standing. B's three rebuttal corrections (RB1 current display versus all unnamed causes, RB2 the limit of probe P1, RB3 isolation is not serial proof) are adopted above.

Correction by A under autopilot, 2026-11-11, to Q2. Not operator words. C1 is not a leaf of this chart. Reason: probe P3 (forks/repairs.md) attributed the `GET /` sender to `moshi-hook`, a user service outside this repo, and the only repo repair left changes what a blocking check accepts, which the operator decides. The proposal is carried to framework-check-review (forks/repairs.md Taken Q1). C2, C3 and C4 stay leaves. Q5's cut becomes one issue with three leaves.
