# Review A: batch-lane-trace (check.review)

- Base: `d45be551ada54b2d95f87196f4ef8e0b94f25254`
- Reviewed head: `2a46abcbdc36a7f14fd9e9afd90486471d32b624` (branch tip, worktree clean)
- Debate artifacts: none (`debate: no`, expected)

## Verification evidence

- `bun run hooks:typecheck` — clean.
- `bun run hooks:parity` — 17 pass, 0 fail (also re-verified at repaired head `716dd57`).
- `bun run contracts:verify` — `contracts: ok` (5 warnings in `test-audit-backlink-portfolio` files untouched by this diff; report said 2, warnings are advisory and pre-existing).
- `bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts` — 13 pass, 0 fail (1 pass fixture + 12 negatives, each asserting exit code and failure name).
- `bun test ./.claude/hooks/tests/check-slot-scratch-run.test.ts ./.claude/hooks/tests/effort-evidence.test.ts` — 44 pass, 0 fail.
- Live receipt `.temp/batch-lane-trace/2a46abc-20260926T191405Z/trace-receipt.json` inspected: `label: live`, `source_revision` = reviewed HEAD, 8 sessions (prep, 5 slots, finalize, repair), all 8 dispatches `meta-batch-slot-*`/`write-content` with handoff paths; measured overlap 19:22:56.534Z→19:25:41.039Z (max dispatched < min stopped across all five slot events); gates = clean accepted, mutated rejected naming only `trace-svc01-loc1`, rerun accepted; 23 artifact hashes. Consistent with report.
- No `AREA.md` in the diff; the three index-named AREA files do not list any touched path. No `.md` file in the diff at all, so no documented behavior changed (D10 holds).
- `pinned_tier` read from `meta-batch-slot-1/SKILL.md` frontmatter (`claude-opus-5-5`/`medium`), so the checker compares child transcripts against the declared pin — correct per the B-fix rationale.

## Findings

### Nits

- N1: `checkChildTier` takes `transcript: { path; entries }` instead of the design-verbatim `transcriptPath: string`. Semantics and failure strings are preserved; signature deviation only.
- N2: `check-batch-lane-trace.test.ts` header says "11 negative fixtures" but there are 12 (the extra `overlap-mismatch` case the report itself documents). Stale comment.
- N3: `run-batch-lane-trace.ts` inline comment labels the finalize session "Session 3" and the repair "Session 4" while the receipt records 8 sessions. Labeling only, no behavior.
- N4: `GateRecord.repairs_sha256` is written but the checker never compares it against a re-read of `repairs_path` (file freshness is covered by `artifact_sha256`, which includes all three envelopes; `gate_handoff_id` binding is checked). Redundant field, harmless.
- N5: `checkSlotScratchRun` now evaluates tier checks before the `no-contrasting-session` check, so a receipt failing both reports the tier failure first. Reported honestly; both failure strings survive and all 9 existing tests pass unchanged.

### Notes (not findings)

- Plan-deviation for 5 concurrent single-slot sessions (brief-5) is real and honest: the recorded receipt shows genuine simultaneity (~2m44s of full 5-way overlap). Pool contention across one session is not exercised; that is authorized and disclosed.
- Brief-4 hook fix is minimal and correct: `waitForForkComplete` moved verbatim from `subagentstop-skill.ts` into `effort-evidence.ts` and reused on the PostToolUse early-stop drain; regression test simulates a mid-wait end_turn flush via a spawned appender (the only way around the blocking `Atomics.wait`).
- Checker logic reviewed: coverage = no duplicates + set-equality against manifest units; `stale-gate-evidence` binds envelopes to gate handoff ids; `repair-scope` re-reads the repair handoff file.

## Verdict: nits

All blocking checks green, C1–C9 evidenced, receipt verified on this machine at the reviewed HEAD. Nits are documentation/comment-level and do not open repair.

---

## Re-check after check.fix round 1

- Prior reviewed head: `2a46abcbdc36a7f14fd9e9afd90486471d32b624`. Repaired head: `716dd57de0786789de5e8e1d7c07a7c41a9d5a75` (1 commit, brief-6).
- Repair scope: trace script + test header + checksum only; checker and hooks untouched.

### Verified on the repair diff

- B-F1 closed: re-read receipt `716dd57-20260926T195601Z` — `artifact_sha256` now has 42 entries (11 logs incl. prep/finalize/5 slot/repair/gate logs, 6 gate reports, 11 handoffs incl. all three gate handoffs, 8 transcripts, 3 repairs envelopes); all exist on disk and all 42 sha256 values re-verify on this machine.
- Loud-missing: `artifactPaths` filter replaced by an explicit `bound artifact missing` fail; batch/repair `log_path` absence fails at parse, not at hash time.
- Buffer hashing: `sha256File` now digests raw buffers like the checker (my earlier receipt re-hash used binary reads and matched all 42).
- Env scrub moved to `main()` startup, covering every child including `launchSkillSession` sessions.
- A-N2/N3 folded: test header now says 12 negatives; session-label comments corrected (7, 8).
- Fresh live run at repaired HEAD: 8 sessions, overlap 20:09:17.116Z–20:11:18.536Z, gates clean/mutated-fail(trace-svc01-loc1)/rerun-pass. `source_revision` = repaired HEAD.
- Re-ran at `716dd57`: `bun run hooks:typecheck` clean; checker test 13/13; parity 17/17.
- Lesson recorded in authoritative checkout: `learnings/LESSONS.md` active line + `history/2026-09-26-claude-p-serial-skill-fanout.md` (B-N4).

### No new defects introduced

The diff is confined to the trace driver, its test header and the checksum entry. Nothing in the repair touches launchChildTier, the checker logic, or hook code.

### Standing nits (unchanged)

A-N1 (checkChildTier signature vs design block, same as B-N3), A-N4 (unused `repairs_sha256` field), A-N5 (tier-vs-contrast ordering in `checkSlotScratchRun`), B-N1 (never-written unit latent gap). All non-blocking.

## Re-check verdict: ready

F1 fixed with live evidence at the repaired head; no repair-introduced defects; earlier findings confirmed closed.

---

## Merge evidence (slot A, phase=merge)

- Rebase target: `origin/main` = `bded793848795b6835926cec7cfee922ebacc9e3` (fresh fetch).
- Prior reviewed head: `716dd57de0786789de5e8e1d7c07a7c41a9d5a75`. Resolved head: `86e5fcff0`.
- Old base (pre-refresh AKROGON_BASE): `d45be551ada54b2d95f87196f4ef8e0b94f25254`; refreshed: `bded793`.
- `git range-diff d45be55..716dd57 bded793..86e5fcff`: all 10 commits replay 1:1; deltas only in `checksums.json` hunks (index tail entries from `phase-advance`/`research-pools` merges) and the `posttool-skill.ts` resolution below.
- Conflicts resolved keeping both true sides:
  1. `checksums.json` (3 hunks): union of index entries; leaf-side values kept for files this branch touched; `posttool-skill.ts` and `effort-evidence.test.ts` entries recomputed against the merged file contents (`71fa4aa…`, `f3dac5d…`).
  2. `posttool-skill.ts`: kept upstream `bind.status === 'bound'` gate + `bind.record` completion (blueprint-bind safety), with our `waitForForkComplete` early-stop wait inserted inside the `held` branch — the two are orthogonal.
- Checks at `86e5fcff0`: `hooks:parity` 17/17 (plain and `AKROGON_BASE`-set `test_changed` invocation); `contracts:verify` ok (7 advisory warnings, all in `test-audit-backlink-portfolio` files untouched by this leaf); `hooks:typecheck` clean; `hooks:selftest` 1862 pass / 0 fail.
- Advisory: none blocking; contract warnings are pre-existing upstream content.
