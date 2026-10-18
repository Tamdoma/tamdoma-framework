# Review A: pilot-trials

Initial check.review, slot A, 2026-10-16. Blind to B.

- Base `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14` (origin/main, unmoved after fetch).
- Reviewed head `7172629d3b30a2a2e025f863bbdc0dde02e7d342`. It is a trailer-only empty commit on `d6373b99b`, so the code equals the `akrogon verify` head.
- Inputs read: brief.md, design.md, plan.md (D1 to D19, N1 to N12), implementation/report.md, ponytail.md, the diff of `satellite-trial.ts`, `trial-segment-guard.ts`, the `runTrial` and `recordTrialSnapshot` part of `run-satellite-live-replay.ts`, AREA.md, and the final head probe's evidence.

## Verification evidence
- `akrogon verify` green on `d6373b99b` and `check cheap: 0` (report). No code changed since, so no rerun.
- Snapshot tracking: `check review-a-snapshot-tracked: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-review-a-snapshot-tracked-1792180376023-2711047.log`. 1 tracked file under `snapshot/` (the manifest). The manifest names 110 files, and all 110 local copies are gitignored.
- AREA.md paths: `check review-a-area-paths: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-review-a-area-paths-1792180393791-2716083.log`. The only path not found is `trial-receipt.json`, which is an output file name, not a pointer. No dead pointer.
- Documented behavior: the AREA.md line matches the CLI. The runner header and USAGE match `parseTrialArgs`. No other documented behavior changed.

## Fixes

### F-A1. The snapshot's files are not committed, so no trial runs from a fresh checkout
- Source: `fixtures/pilot-trials/snapshot/files/` holds `.spec/...` and `seo/satellite-network/...` paths, and `.gitignore:4` (`.spec/`) and `.git/info/exclude:18` (`seo/`, local to this clone) ignore all 110 of them. `git ls-tree HEAD` shows only `manifest.json`. new-rules-pilot runs this runner from its own worktree of main after merge (design: "new-rules-pilot runs both arms on this runner").
- Consequence today: `restoreSnapshot` throws `TrialSetupStop(.spec/config.md, snapshot-file-missing)` on any checkout but this lane worktree. Every trial exits 3 at setup. The live proofs passed only because the ignored copies sit in this worktree.
- Hits: criterion 1 (a trial "restores the frozen snapshot") and the design's frozen-input rule (recorded once, kept, never hand-patched). `akrogon verify` cannot catch it, because no test reads the committed snapshot.
- Fix: commit the 110 files (force-add, or store them under a path the ignore rules do not match and read from there), with no byte change, so the manifest shas still hold.

### F-A2. A Skill call cut off by the grace kill is labelled refused and makes the probe incomplete
- Source: the final head probe on `285d7aa34`, `.temp/pilot-trials/285d7aa34cba-probe-C7-20261016T184622250Z-ddb7de`. `end: grace-kill`, `incomplete_evidence: [{toolu_01F2yq2Tx8zYSLUEfpfRo5UP, no-block-line}]`. Its ledger line is `write-satellite-content`, content-verify, `admitted: false`, `outcome: refused`. Its capture dir has only `pretool-toolu_01F2yq2Tx8zYSLUEfpfRo5UP.json`, and the guard log did not deny it. The call was running when the session was killed.
- Consequence today: every defect probe ends by grace kill (N8), and the orchestrator is often mid-dispatch at that time. Such a probe is marked incomplete, and the design says an incomplete trial "does not count in a comparison". So new-rules-pilot loses probes, including the criterion 2 head proof itself, and the ledger reports a block that never happened.
- Hits: criterion 4 (each line is "admitted or blocked", and incomplete means a *blocked* call with zero or several block lines). The report lists this as F9 limitation, not fixed. It is a defect, not a limitation.
- Fix: in `collectAttempts`, a call with a pretool capture, no posttool capture, no block line and no guard deny, still open when the session ended by kill, gets its own outcome (for example `cut-off`). It is not refused, not in `incomplete_evidence` and not a round. Reproduction first from the recorded captures of that run.

## Nits
- N-A1. The final head probe's `rounds: 0` is an undercount (F8, fixed after that run). Deferred because criterion 2 judges outcome, not rounds, and criterion 4 is proved by unit cases. A rerun of the head probe after F-A2 would replace it.
- N-A2. Criterion 3's hash window covers only the end of the other run (report). Deferred because no trial writes outside its own evidence dir by construction (paths are rooted there). Evidence of a shared write path would promote it.
- N-A3. `settings_identity` is constant across trials and holds the init line, so two trials with drifting CLI versions differ only inside `init`. Deferred. A comparison tool reading only the shas would promote it.

## Verdict
fix (F-A1, F-A2).
