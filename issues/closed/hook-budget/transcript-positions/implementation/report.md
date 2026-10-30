# transcript-positions — implement A report

## Summary

Serial-solo implement of the leaf plan: transcript byte positions on dispatch
records and slot claims bound by dev/ino, a collect/apply split so reconciles
read only the appended tail outside the state lock, scoped refusals naming
`bun .claude/hooks/scripts/reconcile-transcript-positions.ts`, and the
bootstrap command that reconstructs position-less state once.

## Changed files and why

- `.claude/hooks/infrastructure/transcript-position.ts` (new): TranscriptPosition
  stamp/hold primitives, `readTranscriptTail` (complete lines only, mid-line
  stamp normalization, never consumes a half-written trailing line),
  `stampAdmissionPosition` (backward-window locate of the call's tool_use
  line), `firstLineOffsetWith` (inline-interval fallback locate).
- `.claude/hooks/infrastructure/hook-state-core.ts`: `transcript_path`,
  `admission_position`, `scan_position`, `denied_position`,
  `transcript_unavailable` on SkillDispatch; `transcript_path`,
  `scan_position` on SlotDispatch; `start_position` on
  PendingInlineCompletion; `TranscriptPosition` shared type.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `denialHits` pure
  line-scan (replaces `denialKindsForTranscript`'s file pass);
  `collectDeniedDispatches` bounded collect outside the lock;
  `reconcileDeniedDispatchesInState(state, collected)` apply signature;
  `recordNeedsPositionReconcile` + `TRANSCRIPT_RECONCILE_COMMAND`;
  `callingTranscriptPath`/`recordTranscriptPath` exported; `claimSlotDispatch`
  binds the resolved calling transcript (agent lane), stamps its own
  tool_use-line position, refuses unpositioned held claims and unpositioned
  cap counts naming the command; `openDeclaredOutputWindow` refuses same-key
  retries over unreconciled records naming the command (before the blueprint
  refusal, after the dead-session reclaim); admission stamps stored on new
  records via DispatchIdentity.
- `.claude/hooks/infrastructure/hook-state.ts`: re-exports.
- `.claude/hooks/pretool/declared-output-window.ts`: resolves the calling
  transcript and stamps the admission position outside the lock.
- `.claude/hooks/pretool/pretool-skill.ts`: `agent_id` into claimSlotDispatch;
  pending-inline reconcile passes `entry.start_position` to
  `findInlineInterval` and `buildInlineEvidence`.
- `.claude/hooks/posttool/posttool-skill.ts`: pending entry copies
  `dispatch.admission_position` (never the scan watermark); `null` for
  record-less dispatches.
- `.claude/hooks/infrastructure/effort-evidence.ts`:
  `findInlineInterval(path, id, startPosition?)` — positioned tail parse when
  the stamp holds, id-substring locate when it cannot; `parseTranscriptEntry`
  shared; `InlineObservationInput.startPosition`.
- `.claude/workflow/scripts/advance-phase.ts`: `decide(..., collected)`;
  `recordPositionHint` on every unfinished-record refusal naming the command;
  CLI collects before `withProgression` under `withLeaseLock`.
- `.claude/hooks/scripts/reconcile-transcript-positions.ts` (new): one
  mutation reconstructing admission/scan/denied positions for resolvable
  records, releasing ended claims, stamping live ones, copying record
  admission positions onto pending entries; unresolvable records marked
  `transcript_unavailable`; exits 0 on work, 2 when nothing needed it.
- Tests: `transcript-positions.test.ts` (new, 15 tests) +
  `harness/transcript-read-counter.ts`; updates across
  close-attempt-records, phase-advance-decisions, failure-path-close,
  phase-aware-residue, slot-dispatch, posttool-skill, effort-evidence,
  admission-tail-reads.

## Test corrections during implement (each in its own commit with Test-Change)

- `close-attempt-records.test.ts` — `dispatchRecord` seeds
  `transcript_path`/`scan_position` on the resolved calling transcript
  (agent-lane records bind the derived agent file).
- `effort-evidence.test.ts` — positioned tail bound now allows the one-byte
  line-boundary probe.
- `slot-dispatch.test.ts` — unpositioned record's `opened_at` moved inside
  the TTL (stale seeds were pruned before the refusal path).
- `transcript-positions.test.ts` — held claims inside the TTL, blueprint
  handoff written for the same-key refusal path, claim-stamp test carries
  the call's tool_use line; `let report` annotated for noImplicitAnyLet.
- `admission-tail-reads.test.ts` — sibling leaf's reclaim seeds carry a
  valid `scan_position` (unreadable case marks `transcript_unavailable`):
  under this leaf an unpositioned record correctly refuses naming the
  command before the blueprint path they test.

## Commands run (akrogon run-check receipts)

- `check tp-impl-2: 0` — transcript-positions.test.ts: 15/15 green.
- `check tp-impl-7: 0` — 8 touched files: 260 pass, 0 fail.
- `check tp-rebase-1: 1` — after rebase onto the sibling admission-reads
  merge: 278 pass, 4 fail (sibling seeds unpositioned — fixed by the
  admission-tail-reads seed correction).
- `check tp-rebase-2: 0` — admission-tail-reads.test.ts: 16/16 green.
- `check cheap: 0` — full cheap suite green (first run red on two
  noImplicitAnyLet errors in the new test file, fixed in 329db720a).
- `check tp-final-1: 0` — 12 files incl. sibling suites: 288 pass, 0 fail.
- `akrogon verify` on head 329db720a: **green** — receipt written.

## Refresh record

- Mid-pass refresh: `origin/main` gained the `admission-reads` leaf between
  the plan.synthesis base and implement. Rebased: prior base/head
  4561e7959c/9a9410147 → new base dbeb9a1de9 / head 37e402eba…329db720a.
  Conflict in `effort-evidence.ts` resolved keeping both
  `readTranscriptLinesBackward` (sibling) and `parseTranscriptEntry` (leaf).
  Sibling's lock-free `sessionTranscriptEnded` reclaim now coexists with the
  in-lock `recordNeedsPositionReconcile` refusal.
- check.fix refresh (2026-10-29): `origin/main` advanced to ff57722f3be05e.
  Rebased prior reviewed head 329db720a → handed-off head 860f6c498; two
  conflicts in `phase-advance-decisions.test.ts` resolved keeping both the
  upstream refusal-no-break block and the leaf's F1 repeated-close test and
  `collectDeniedDispatches` import. Prior reviewed base/head:
  dbeb9a1de9af/329db720af; handed-off base/head: ff57722f3be/860f6c498.

## check.fix pass (2026-10-29)

B repaired all nine review Fixes plus A-F1 in check.repair (commits and
evidence in review-B.md). One item handed to A: the F4 repair makes expired
claims prune before the position refusal, so `slot-dispatch.test.ts:1042`'s
`claimed_at: 1000` seed expired before reaching the refusal path. Corrected
to `Date.now()` (commit 860f6c498, Test-Change trailer citing the F4 repair
consequence): the test again exercises a live unpositioned claim and its
status-2 refusal naming the command. No assertion shape changed.

Proof after repair:
- `check tp-fix-redcheck: 0` — slot-dispatch.test.ts 40/0.
- `check tp-fix-planned: 0` — B's 10-file planned command, 303 pass / 0 fail
  on the rebased head.
- `akrogon verify` on 860f6c498: green.

## check.fix pass 2 — merge verification red (2026-10-29)

Merge attempt 88960f61 rejected the land run on the configured
`bun run framework:verify`. Rejected run base/head: ff57722f3be /
860f6c498; head unchanged through this pass (no commits, main unmoved).

Recorded failing output (merge's two full runs):
- run 66d3a51a: `chain-capture-refresh.test.ts:42` — expected
  `CHAIN_FONT_REFUSED`, got `connectOverCDP: Target page, context or
  browser has been closed` (ws 1006). Log: implementation/check-verify-1793268477118-107359.log.
- retry b491a825: `chain-capture-font-gate.test.ts:110` — expected
  `Unused Sans`, got `send: Target page, context or browser has been
  closed`. Log: implementation/check-verify-1793268794480-319302.log.

Reproducing command (narrowest failing child): `bun run test:satellite-network`.

- `check tp-merge-repro: 1` — red with 4 different font-gate cases, all
  browser-lifecycle failures: CDP session lost, `connect ECONNREFUSED`,
  `Target.getTargets` timeout (log
  implementation/check-tp-merge-repro-1793269183608-608324.log).
- `check tp-merge-retry: 0` — same command, same head, same args: 185/0
  green (log implementation/check-tp-merge-retry-1793269349390-798971.log).

Disposition: **inconsistent**. No touched file or plausible cause in the
leaf's diff (`.claude/workspaces/seo/satellite-network/` is outside it;
failures are Chromium/CDP lifecycle flake, varying case-to-case and
run-to-run). No repair needed and none made; the green rerun stands as the
reproducing command's result on head 860f6c498. No base-red filing — the
green retry excludes it, and the base's own verify log (reused run
bb9d37ba on ff57722f3be) already shows both font cases passing there.

## Design deviations recorded in plan.md Implementation notes

- `admission_positions` map replaced by `dispatch.admission_position` (the
  record is the single store; posttool copies it onto the pending entry).
- Admission-time `scan_position` = end of the call's tool_use line, not
  transcript EOF — a pre-appended denial stays inside the resume window.
- Same-key refusal covers non-blueprint unfinished records too.

## Proof mapping

| Criterion | Proof |
|---|---|
| 1 same verdicts, bounded reads | transcript-positions.test.ts (tail-bounded, mid-line, half-line, shrink/replace), all existing reconcile cases green |
| 2 stored positions | scan/admission/denied positions stamped and advanced in apply; claim stamp test |
| 3 incomplete lines | half-line test: position never advances, resolves on completion |
| 4 shrink/replacement | dev/ino invalidation tests, stale offset never resolves |
| 5 blocking scope | same-key retry, claim collision, cap-count refusals naming the command; unpositioned record never opened by reconciles |
| 6 bootstrap command | `reconcile-transcript-positions.ts` end-to-end test: records, claims, pending entries, unresolvable marking, exit codes |
| 7 pending-inline interval | posttool `start_position` tests; findInlineInterval positioned/fallback tests |
| 8 test-commit red-first | tp-red-4 / tp-red-final logs recorded in plan.md; deliberate-break notes beside conditions |

## Known limitations

- A call id that never appears in the transcript stamps `scan_position` at
  EOF (safe: only later lines can decide it); the backward locate is one
  64KB window in the common case.
- Unresolvable records marked `transcript_unavailable` keep the pre-position
  verdicts: `collect` rescans their transcript from byte 0 until a position
  holds (bounded after the first scan).
- `admission_positions` is a record field, not a state map (noted above).


## 2026-10-29 check.repair B handoff

- Reviewed head: `329db720af9a15d9b54854091f4174b0a83af9fe`.
- Handoff base: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`.
- Handoff head: `6de1ab0e958f4d7ef0d80a4cfebce92f835b1860`. No refresh/rebase in check.repair.
- Product fixes F1–F9 and duplicate A-F1 are committed separately, with red-before/green-after reproductions. The dated check.repair section in `review-B.md` lists every commit and kept receipt.
- Current planned run: 295 pass / 1 fail. The only failure is the original slot-dispatch live-collision test seeded with `claimed_at: 1000`, which is expired under the repaired TTL behavior. Test correction is handed to A under the skill's exception. No original assertion/fixture was changed by B.
- Final `akrogon verify` on `6de1ab0e958f4d7ef0d80a4cfebce92f835b1860` is green. This configured-check receipt does not clear the red planned proof. No merge checks were run.
- Next phase requested: `check.fix` for the original test correction and current proof rerun. See `review-B.md`, `Handed to A`.


## 2026-10-29 red merge handoff to check.fix

Attempt: `88960f61-140a-4eeb-b579-3a1419f1b4d6`.
Rejected base: `ff57722f3be05ed151c1a18a588079aba23ac9cd`.
Rejected head: `860f6c498ef230727713ebeac7f4b5901044c940`.

Merge verification `bun run framework:verify` failed twice in `test:satellite-network` font/browser cases. Initial log: `implementation/check-verify-1793268477118-107359.log` (expected `CHAIN_FONT_REFUSED`, browser closed during CDP connection). Retry log: `implementation/check-verify-1793268794480-319302.log` (expected `Unused Sans`, browser closed during send). Both runs were on the unchanged rejected head. The base comparison reused green verify `bb9d37ba-8a2a-42ed-8373-4a973cb253be`; both named cases pass on the compared base, so known-red returned 1 and no waiver applies.

A's reproducing command is the narrow failed child `bun run test:satellite-network` via `akrogon run-check`, not the entire merge suite. Its script is `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`. See the latest merge section of `review-B.md` for exact failure names, excerpts, commands, run IDs and base log. This pass made no code changes or commits, and no push occurred. Destination requested: check.fix.
