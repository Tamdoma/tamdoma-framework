# Design: capture-local-keeps-step-output

## Binding decisions, verbatim

### Operator decision relayed by watch t1xw, 2026-11-20 (issues/chart/capture-local-wipe/INTAKE.md)

"(1) chart a driver-fix leaf so the success-path wipe keeps what the steps wrote (leaf picks the shape, e.g. wipe before S1, or stage snapshots/review in the evidence dir and copy at the end), with a free test that a fake successful fresh run keeps snapshots/ and review/, and check capture-stage-4-pitch.ts:224 and the other capture-*.ts drivers for the same wipe-after-write order; add the leaf to local-recording-tie-rerecord's blocked-by."

Reason: the paid capture ran 7 of 7 sessions and the recording lost its step output on success. Foreclosed: none named; the shape is the leaf's.

### Taken (A, under the relayed delegation): driver survey (issues/chart/capture-local-wipe/forks/driver-survey.md)

Only `capture-local.ts` writes into its committed recording during a run. capture-stage-4-pitch.ts (:224), capture-landing.ts, capture-research.ts and capture-website.ts `writeRecording` remove the folder and then write it whole from the consumer and run state. capture-review.ts and capture-verify.ts stage in the evidence root and copy at the end. capture-topic-facts.ts removes nothing. So the leaf changes only capture-local.ts.

### Kept property from 6b3455b5a

A failed run leaves the checkout's committed recording as it was. The leaf stages step output outside the committed recording and writes the recording only after the last step. Wipe before S1 is rejected: a killed run runs no catch and cannot restore (A,B).

<standing design: /home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md>

Current interpretation: no live run and no paid call. Proof is the leaf's own offline test, red on base for criterion 1 and green at head.

## Leaf architecture

- Owned: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts` (`snapshot`, `review`, `capture`, `freshState`, `resumedState`, `writeRecording` and the RunState fields they share), one new test file under `.claude/hooks/tests/` for the fake runs, and `.claude/hooks/tests/capture-failure-layouts.test.ts` for its local-case input and expectation only (it imports `writeRecording` and `failureDir`) (A,B).
- Today's failure path (charting read): `snapshot()` and `review()` write into `state.recording`, the committed folder, during the run, so a failed fresh run already replaces the `snapshots/s<n>/` and `review/` folders it reached in the checkout. Staging fixes this too. Open for the plan: whether the test for criterion 2 shows that today's base also fails it.
- Resume: `resumedState` reads `RunState` from `statePath(evidenceDir)`. `main` always runs `cleanup(EVIDENCE_ROOT, evidenceDir)` in its `finally`, which removes the case dir (`capture-shared.ts` `cleanupEvidence`), so only an interrupted run can be resumed (`local/README.md` `## Restart boundaries`). Staged output lives in the case dir, which an interrupted run leaves intact, `cleanup` removes and `freshState` clears at start (A,B). The catch copies the stage into the failure folder with the sessions, so a thrown run keeps its step output as evidence (A,B).
- Test seam: `capture()` and `CASES` are not exported, `EVIDENCE_ROOT` is set only in `main`, and the steps launch `claude -p` sessions. `snapshot()` and `review()` take their destination from one function of the run state; the stand-in steps call `snapshot()` and that function (A,B). `capture()` takes the case table, evidence root and recording folder as arguments, and `main` passes today's values, so a real run does not change (A,B). Open for the plan: the stand-in consumer.
- Consumers of the committed recording: the replays that read `local/recording/` and `local/sab-recording/` (`client-voice-spine.test.ts` and siblings). Their recorded files stay unchanged by this leaf.
- Excluded: every other capture driver, the recordings themselves, `capture-shared.ts`, the write-content scripts.
