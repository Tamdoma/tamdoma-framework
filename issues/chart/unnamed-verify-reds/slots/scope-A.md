# Fork notes A: scope

Slot A, 2026-11-11. Written before reading scope-B.md.

## Q1 Where the missing names get fixed

- Pick 1a: a report to akrogon, nothing built here. Reason: the log already names the script (`<script> | Exited with code <n>`) and the assertion. One reader is missing. One change there covers this repo's 112 custom scripts and every other repo. Cost: the flaky list stays unnamed until akrogon acts, which this chart cannot schedule.
- Rejected 1b (a repo leaf for clearer failure lines): the lines are already clear to a person. A line shaped for akrogon's one regex ties 51 files to another tool's parser, and `test:remote-image` shows the trap: its planted control prints a `[FAIL]` line in green runs.
- Rejected 1c (rewrite as `bun test`): rewrites 112 scripts to change a string. Signposts rank class removal first, and this removes nothing a reader fix does not.
- Evidence: better-than-training, akrogon `src/flaky.ts` `failedTests` and `src/verify.ts` `knownRedReceipt`, read 2026-11-11. better-than-training, 14 red logs read from `issues/closed/*/evidence.tar.zst` 2026-11-11 (map-A section 2). operator, signposts Taken 2: "this repo only. Seed the issue into akrogon if needed".
- Pitfalls: the report must say names are equality keys in the merge gate, so a bare script name as a fallback could still let two different failures in one script cover each other. Removed by writing that into the report. The report must name the planted-control trap. Removed the same way.
- Question the fork does not ask: none.

## Q2 Which causes become leaves now

- Pick 2a: C1 to C4. Reason: each has two or more flips and a mechanism a log or the code shows, so a leaf can prove the mechanism removed. Cost: C5 and C7 keep flaking until they recur with evidence.
- Rejected 2b: C5 and C7 have no proven cause. A leaf told to "find and fix" a failure that does not reproduce invites a raised timeout, which the lock forbids. B's own map says no ready contract exists for them.
- Rejected 2c: C4 is small, its cause is placed, and it is the only source of `(unnamed)`.
- Evidence: better-than-training, flip dates from akrogon's `flips` over `issues/verify-runs.jsonl`, run 2026-11-11: C1 8, C2 13, C3 13, C4 2. practitioner, Martin Fowler, "Eradicating Non-Determinism in Tests", 2011-04-14, https://martinfowler.com/articles/nonDeterminism.html, read 2026-11-11: quarantine a flaky test with a cap and fix it soon, and never use bare sleeps, poll against a generous timeout. The operator's lock (verify-revisit cut-rules Q5) contradicts the quarantine half: fix or fold, never quarantine. The polling half agrees with the lock.
- Pitfalls: C5 was seen in the same red run as a C2 connect failure, so it may share the browser cause. Removed by recording C5 with that note and reading the named tests after the C2 leaf lands, which the lock already makes the door's job.
- Question the fork does not ask: whether C7's autoplay failure (`browser_already_running`) is the same shared-browser class as C2. Not proven. Recorded with C7.

## Q3 Assemble parity (C6)

- Pick 3a: recorded for framework-check-review. Reason: the clean fix retires a blocking check's whole-repo comparison. The operator decides every change to what blocks, and that chart is where those decisions are asked. Cost: one flip so far, it may flake again before then.
- Rejected 3b: a leaf here could only raise the 60 s bound, a blanket raise the lock forbids, or retire the check without the operator.
- Rejected 3c: parking the whole chart for a one-flip test holds four ready repairs.
- Evidence: better-than-training, map-B F13 N6 (61,291 ms against 60,000 ms). operator, signposts Taken 2026-11-11: "the operator decides every change to what blocks".
- Pitfalls: the note gets lost between charts. Removed by writing it into framework-check-review's intake at this chart's handoff.

## Q4 The deleted logs

- Pick 4a: nothing here. Reason: the deletion was deliberate, all 35 predate it, and logs since then resolve. Restoring 1.1 million deleted lines to shorten a display is the opposite of the signposts. Cost: the 35 stay `(log gone)` forever.
- Rejected 4b: see reason.
- Evidence: better-than-training, `git show --stat aac40283de` (5,130 files, 2026-10-27), read 2026-11-11.
- Pitfalls: a later evidence cleanup repeats it. Removed by the report line: a receipt should keep its failure names when evidence is retired.

## Q5 How the leaves are cut

- Pick 5a: one issue, one leaf per cause, parallel. Reason: the four causes share no files and each is proven alone. Cost: four merges instead of one.
- Rejected 5b: one leaf would hold four unrelated proofs, and one hard cause (C3) would hold the three easy ones.
- Evidence: better-than-training, owning files per cause (map-merged, Open causes): `remote-image/run.js`, `capture-chain-evidence.ts`, `unchanged-output.ts`, `emdash-kit/local-dev.test.ts`.
- Pitfalls: none found.
