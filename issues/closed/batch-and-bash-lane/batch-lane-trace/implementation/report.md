# Implementation report: batch-lane-trace (slot B)

Base: `d45be551ada54b2d95f87196f4ef8e0b94f25254`
Head: `2a46abcbd` (9 commits: 8 worker `wip:` + 1 B fix)
Branch: `batch-lane-trace`, worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace`

## Changed files and reasons

- `.claude/workflow/scripts/lib/session-trace.ts` (new): design-verbatim session/tier/gate/receipt module; `launchSkillSession` generalizes run-slot-scratch capture to N dispatches.
- `.claude/workflow/scripts/run-slot-scratch.ts`: delegates launch to the lib; same CLI, receipt, contrasting host tier.
- `.claude/workflow/scripts/check-slot-scratch-run.ts`: delegates transcript/tier checks to `checkChildTier`; same CLI, artifact, failure strings. Untested combination (non-contrasting argv plus tier-bad transcript) now reports the tier string first.
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (new): full lane driver (consumer build, seeds, prep, 5 concurrent single-slot sessions, finalize, 3 script gates, mutation, repair, receipt).
- `.claude/workflow/scripts/check-batch-lane-trace.ts` (new): D7 checker plus exported `BatchLaneTraceExtension`; stdout result, exit 0/1.
- `.claude/hooks/tests/check-batch-lane-trace.test.ts` (new): 1 pass + 12 negative fixtures (11 planned + `overlap-mismatch`).
- `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/posttool/subagentstop-skill.ts` (brief-4 authorized fix): shared fork-completion wait on the early-stop drain path; without it every forked dispatch recorded `unverified` and poisoned pooled siblings.
- `.claude/hooks/tests/effort-evidence.test.ts`: one regression test for the early-stop race.
- `.claude/hooks/checksums.json`: 1 new + 4 refreshed entries, surgical, all verified against `generateChecksum`.
- `package.json`: `trace:check-batch-lane` script.

B-direct edits after workers: pinned tier now parses the declared slot-skill frontmatter (worker had derived it from hook-observed evidence, which collapses the independent transcript-vs-declared-pin check); refreshed the stale `effort-evidence.test.ts` checksum entry plus trailing newline.

## Commands run with pasted results and artifact paths

- `bun run hooks:typecheck` — clean.
- `bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts` — 13 pass, 0 fail.
- `bun test ./.claude/hooks/tests/check-slot-scratch-run.test.ts` — 9 pass, 0 fail (unmodified).
- `bun test ./.claude/hooks/tests/effort-evidence.test.ts` — 35 pass, 0 fail.
- `bun run hooks:parity` — 17 pass, 0 fail. `bun run contracts:verify` — `contracts: ok` (2 pre-existing backlink-portfolio warnings).
- `bun run hooks:verify` — green end to end (typecheck, state-fixtures typecheck, selftest 0 fail, parity, library/mojibake scans, image-prop-wiring).
- Final live run at final HEAD (background, ~18 min wall):
  - `bun .claude/workflow/scripts/run-batch-lane-trace.ts`
  - output: `run-id: 2a46abc-20260926T191405Z`, `sessions: 8 overlap=2026-09-26T19:22:56.534Z..2026-09-26T19:25:41.039Z`, `gates: clean=pass mutated=fail(trace-svc01-loc1) rerun=pass`
- `bun .claude/workflow/scripts/check-batch-lane-trace.ts --receipt .temp/batch-lane-trace/2a46abc-20260926T191405Z/trace-receipt.json` — `{"pass":true,"failure":null}`, exit 0.
- `bun run trace:check-batch-lane -- --receipt .temp/batch-lane-trace/2a46abc-20260926T191405Z/trace-receipt.json` — `{"pass":true,"failure":null}`, exit 0.
- Receipt: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace/.temp/batch-lane-trace/2a46abc-20260926T191405Z/trace-receipt.json` (consumer kept beside it; 8/8 fork dispatches `verified` at opus-5-5/medium).

## Known limitations

- Execution uses five concurrent single-slot launcher sessions, not one 5-dispatch message: `claude -p` 2.1.280 runs one turn's Skill calls sequentially (B-verified pretool evidence), so single-session overlap is unmeasurable on this host. Recorded as a plan deviation for review; session-scoped slot claiming is trivially contention-free across sessions, so pool contention is not exercised. Pins, render mode, coverage and overlap are.
- Receipt paths are absolute; the checker verifies on the run machine. Revision check pins the run HEAD (`2a46abc`), so the recorded receipt fails `revision-mismatch` on later HEADs by design.
- Writer output varies by run; seeds are tuned so this run's clean baseline passed (40/40), not guaranteed on every future re-run.
- Live `run-slot-scratch` behavior unverified by its own harness; its shared helper got live proof from this trace's 8 sessions.

## Unverified criteria

None. C1-C9 all verified with the commands above; no doc was affected (D10).

## Repair round 1 (review-B F1; review-A nits)

- Before: `2a46abcbd` (reviewed head). After: `716dd57de` (1 worker `wip:` commit, brief-6).
- F1 closed: receipt `artifact_sha256` now binds 11 logs, 6 gate reports, 11 handoffs plus manifest/assignments/repairs/transcripts/mutation target (42 entries); missing artifacts fail loudly at assembly; trace hashing matches the checker byte-for-byte. Folded: startup env scrub (B-N2), session-label comments (A-N3), test-header count 11->12 (A-N2) with surgical checksum refresh. Left: A-N1/N4/N5, B-N1/N3 (non-blocking, recorded in reviews).
- Live re-run at repaired HEAD: run-id `716dd57-20260926T195601Z`, `sessions: 8 overlap=2026-09-26T20:09:17.116Z..2026-09-26T20:11:18.536Z`, `gates: clean=pass mutated=fail(trace-svc01-loc1) rerun=pass`; checker `{"pass":true,"failure":null}`, exit 0 (unchanged checker).
- Receipt: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace/.temp/batch-lane-trace/716dd57-20260926T195601Z/trace-receipt.json`.
- B confirmation: typecheck clean; checker tests 13/13; parity 17/17; contracts ok; 5 leaf checksums verify; worktree clean; no `issues/` files on the branch.
- Lesson recorded (B-N4): `learnings/history/2026-09-26-claude-p-serial-skill-fanout.md` plus active line in `learnings/LESSONS.md`, left for the operator to commit.
