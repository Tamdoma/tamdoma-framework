# cut-rules merged notes (A, B, C)

## Q1 Target
- Execution only; queue wait excluded and recorded beside it (A,B,C).
- Measure: before/after full `framework:verify` on this host with revision and load context (A,B,C); plus lane seconds (A,B).
- Number: B proposes >=30% execution reduction vs a comparable baseline (~271 s from 387 s). C proposes one recorded run <=240 s and a 20-run median <=350 s from timings.jsonl. A: no fixed seconds; shapes audit refuses guessed caps; the criterion names the structural work removed plus a same-host before/after (A).
- Differ: whether a number is part of done. A's view: the number is an estimate shown to the operator (~4-4.5 min clean), done is the named removed work plus measured before/after.

## Q2 Cut license
- Allowed when duplicate (A,B,C), when the guarded code/process is gone (A,B,C), or when a named kept blocking check catches the same defect class, shown by a planted defect turning it red (A,B,C). Old leaf criterion proofs earn no permanent place (B,C).
- Replacement lands before the removal where needed (B,C). Audit bounded by lane-seconds, stop when target met (C).
- Rejected by all: delete by age, pass history, flake count, coverage or names; keep-everything.
- Pitfalls: survivor derived from the checker (A); hidden nested readers (B); runtime-read files losing their only witness (C); plant never committed (C).
- Open: B asks whether conventions themselves may retire (B default: tests only).

## Q3 Heavy real proofs
- Smallest real set per distinct boundary and failure mode, logic below the runner on output captured from a real run (A,B,C). B: no fixed "one smoke" quota (Lighthouse keeps real success, low-score and runner failure). C: smoke asserts pinned version and parses real output.
- Small production changes allowed only to expose a cheaper real seam, no unrelated refactor (B; A agrees).
- Open: what re-proves the full real matrix when a pinned tool is bumped (C).

## Q4 Trigger
- Every kept check blocks every merge; verify-gate 2a/2c stand; no nightly, no selection, no tree-hash cache (A,B,C). Moving between cheap/core/lanes is layout, not trigger (C).

## Q5 Flaky
- Fix the cause or fold into a proven survivor; no quarantine, no reruns, no timeout raises as the fix (A,B,C).
- Attribution of unnamed failures first (A,C); C: akrogon flaky naming the script, or classify per log by hand until then. B: classify per log.
- Done for a flake fix: mechanism removed, intact and broken cases give expected verdicts, aggregate verify green (B); green in next several merge runs from kept logs (C).

## Added questions
- Regrowth guard for new slow scripts (C) -> fork lanes-and-guard Q2.
- Lane rebalance and pole sharding in scope (C) -> fork lanes-and-guard Q1.
- Each script once across cheap+core asserted by verify-aliases (A,C).
