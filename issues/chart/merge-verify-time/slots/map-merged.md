# Merged map: merge-verify-time

Sources: map-A.md, map-B.md, map-C.md (blind). Tags name the slots whose own file states the point.

## Evidence

- E1 (A,B,C) Latest merge log: cheap 14.5 s, core 1215.8 s = lane rest-d. rest-d holds satellite-fixture-network 739.8 s + satellite-network 343.8 s (89%). Next lanes rest-b 255 s, rest-a 207 s, rest-c 192 s.
- E2 (A,B,C) Fixture-network run-1: 293.3 of 294.8 s in two chain steps, each one `chainRunBuild` (dev-source render + audited render with live lighthouse/blepsis).
- E3 (A,C) `chainRunBuild` runs 7 times per verify: fixture-network child run-1 x2, child run-2 x2 (outputs outside the D13 `mainRelSet`), `phases/chain-negative.ts` x1 (C), `site-design-chain.test.ts` x1 (150.0 s) and `site-nav-routes.test.ts` x1 (146.9 s) (A per-test times, C source count).
- E4 (A,B,C) Merge time stayed 21 min across the `--isolate` landing; isolation is not the regression.
- E5 (B,C) Cutover review-B F2 rejected `writeToolEvidence`'s invented scores (96/98/97/96) and a stub font that failed a real browser; the repair deleted the lighthouse pin so the audit falls back to live tools on every call.
- E6 (B,C) `renderSites({audit_evidence_dir})` and the audit's `lighthouse_recorded_output` / `contrast_recorded_output` / `exiftool_recorded_output` inputs (audit-core.ts) already replay recorded tool output; every other audit check still runs on the current dist. `lighthouse-floor.test.ts` already keeps a captured fixture with capture provenance (C).
- E7 (A) Pre-cutover baseline on this host: 41 green merge runs 2026-10-24..26, median 5.95 min, min 4.01 min (issues/verify-runs.jsonl).
- E8 (A) Measurement pending: live-tool share of one chain build (scratch worktree, wrapped binaries).

## System view (A,B,C agree)

- R1 proof escalation: review wants real evidence, the cheapest in-leaf fix is a live tool in the gate, nothing pushes back.
- R2 (C) shared-helper multiplication: one cost in `chainRunBuild` is paid 7 times; no caller owns the total.
- R3 queue: serial merge lane, slow verify, long queue, more rebases and reds, each red a full verify.
- Missing balancing loop: the leaf that adds cost runs only `cheap`; the full verify runs only in the shared lane, so the cost reaches no one who can act. Six prior speed charts were one-off corrections, a sawtooth.
- Sensors: per-script and per-step times exist in logs, nobody reads them (B,C); `tool_checks` prints "not run" while tools run live (A,B,C).
- Inputs: gate result depends on live browser tools and machine load, not only the tree (C).

## Options per fork

1. Chain audit evidence
   - recorded real capture with provenance, replayed (A,B,C). Cost: re-record when a bound input changes.
   - live tools, fewer repeats (rejected A,C): still a live browser in every merge.
   - fabricated outputs (rejected A,B,C): repeats F2.
   - (B) add a small current-build browser/font check beside the replay. (C) not needed when the recording is bound to identical inputs.
2. Staleness binding
   - bind to build input hashes + renderer + tool versions, refuse on mismatch naming the capture command (C pick; A "dist hash", same intent; B "bind provenance to fixture, renderer, tool and audit inputs").
   - drift checks only (rejected C): misses same-slug content change.
   - three package states recorded: site-1, site-2, site-2 repair (C).
3. Determinism run 2
   - drop chain steps from run 2 after proving no main step reads chain outputs (A,B,C). A: move chain steps out of the runner into their own test (no flag); B,C: filter in child run 2.
   - extend compare to chain (rejected B,C).
4. Duplicate builds (chain-negative, two bun tests)
   - leave, decide after measurement (B,C); share one build (A, if render cost stays high).
   - dev-source pass: remove if no consumer (C), prove consumers first.
5. Lanes
   - rebalance hand lists after the cost is gone (A,B,C). Pool scheduler rejected for now (A,C); merge-speed lanes fork (2026-10-20) kept the pool as the option "if the lists drift again".
6. Balancing loop
   - fail-closed chain replay plus a guard against live tools in merge paths (A,C); visible regression trigger, not a hard runtime cap (B,C); written target (B under 4 min, C under 5 min, A below measured baseline).
   - hard wall-clock cap (rejected A,B,C): flaky on a shared host.
   - per-script duration history (B suggests; A,C put it with akrogon, off route here).
7. Live proof outside the gate (C): named capture script outside every verify lane, run by the leaf that changes a bound input.

## Pitfalls

- Stale recording passes a changed build: input binding + deliberate-break refusal (A,B,C).
- Hand-patched recordings: capture command, re-record only (A,C).
- Run-2 or dev-pass removal hides a dependency: trace declared reads/writes, same compared-file count (B,C).
- Lane moves cause port/browser/CPU clashes: few moves, before/after merge log (A,B,C).
- Capture near a score floor frozen in as luck: keep margins visible in the manifest (C).

## Points where slots differ

- D-a: B wants an extra current-build browser/font check; A,C rely on input binding.
- D-b: target number: B under 4 min, C under 5 min, A below the measured 5.95 min median.
- D-c: run-2 chain removal: A moves the steps out of the runner, B,C filter inside child run 2.
- D-d: whether the guard is a separate cheap-stage test (C) or the fail-closed replay itself (A).
