# Merged notes: fork scope

Merged by A, 2026-11-11, from slots/scope-A.md and slots/scope-B.md. Tags cite a line that slot wrote.

## Q1 Where the missing names get fixed

- 1a report to akrogon, nothing built here (A,B). Reason: the log already names script and assertion, one reader is missing (A,B). Cost: this chart cannot promise that akrogon shows every name (A,B).
- 1b a repo leaf for clearer lines: rejected (A,B). It only helps if it imitates the one format the reader accepts (B). If a cause leaf finds a diagnostic that is really missing, it improves it inside that cause (B).
- 1c rewrite as `bun test`: rejected (A,B). Does not cover lint, guards, spawn failures or signals, and Bun itself prints `(unnamed)` (B).
- Evidence: operator, signposts Taken 2 (A,B). better-than-training, akrogon `flaky.ts` `failedTests` and `verify.ts` `knownRedReceipt`, read 2026-11-11 (A,B). better-than-training, the red logs (A: 14 from current archives. B: appendix V37, V40, V57, V66, V72).
- Pitfalls: a parser of every FAIL line names planted controls. Removed by the report naming the control child and the harness's final verdict (A,B). Two unnamed failures cover each other at merge. Removed by the report stating it with a head and base counterexample (A,B).
- Open question (B): "fixed names" has three meanings: raw diagnostics, the flaky display, safe head and base comparison. Record each owner. The chart does not claim all three.

## Q2 Which causes become leaves now

- 2a C1 to C4 (A,B). C2 is the clearest class cut. C3 has a trace that disproves the quiet-window assumption. C4 places a teardown the two-file guard misses (B).
- 2b rejected (A,B): C5 and C7 have no proven cause. C7 is four unrelated failures (B).
- 2c rejected (A,B): C4 is the only source of `(unnamed)` (A,B).
- Evidence: flip counts from akrogon's `flips`, run 2026-11-11 (A). Code and traces per cause (B E5). practitioner, Fowler 2011, read 2026-11-11: quarantine with a cap, never bare sleeps. The lock contradicts the quarantine half (A).
- Pitfalls: C3 gets a longer sleep or C4 a larger timeout. Removed by an intact and a broken witness and the faulty path gone (A,B). C5 drops out of sight. Removed by keeping its two test names and logs as open observations and reading them after C2 lands (A,B).
- Differ: C1. B: its sender is unknown, so it is a leaf for diagnosis first. Require who sent it (sender, Host, parent) in a bounded local witness before any fix. Do not whitelist `GET /`. A: holds a probe (below) that a proxied request never arrives as `GET /`. This goes to the repairs fork, not this one.
- Open question (B): "leaf now" means a bounded outcome ready for planning, not a prescribed implementation.

## Q3 Assemble parity

- 3a carried to framework-check-review (A,B). Carry the log, the test, the guarded outcome, a valid variation, the candidate survivor and the open proof (B). Retirement is a candidate, not an established fix (B).
- 3b, 3c rejected (A,B).

## Q4 Deleted logs

- 4a nothing here, one report line (A,B). The report separates the deliberate deletion in this repo from its consequence: old receipts depend on kept log bytes (B). Count: 35 verify entries and 1 cheap entry (B).
- 4b rejected (A,B).

## Q5 Leaf cut

- 5a one issue, one leaf per cause (A,B). Parallel where plans keep separate files (B). Not a mandatory schedule: if a plan changes a shared browser helper, that creates a dependency (B).
- 5b rejected (A,B).
- Pitfall (B): several proof runs at once can disturb each other through the shared browser until C2 lands. Each leaf proves its witness in isolation.
- Pitfall (B): no shared naming wrapper or timeout helper as a prerequisite.

## New evidence since the notes (A)

Probe P1, 2026-11-11, free, local, Node v26.13.0, scratch folder deleted after the run. A recording proxy on 127.0.0.1 port 0, a child process with the same proxy environment `run.js` sets (`HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY=''`, `NODE_USE_ENV_PROXY=1`) fetching an http URL, an https URL and the proxy's own port, then one plain request to the port from a process without that environment. Recorded from the child: `GET http://example.invalid/a.png`, `CONNECT example.invalid:443`, `GET http://127.0.0.1:<port>/direct`. Recorded from the plain request: `GET /`. Limit: Node's `fetch` only. It does not say who sent the two `GET /` in the red logs.
