# Leaf review B: capture-local-keeps-step-output

Slot B, 2026-11-20. Disagreements only. Read at main `b130ccd36b`, no runs. Short paths: `S` = `.claude/hooks/tests/fixtures/client-voice-spine/scripts`, `CL` = `S/capture-local.ts`.

## Disagreements

### D1. "Wipe before S1" does not keep the 6b3455b5a property, and the design leaves it open

- Evidence: `6b3455b5a` removed `fs.rmSync(captureCase.recording, ...)` from `freshState` and put it after the step loop (`CL:669`). Wiping before S1 is that removed line put back. design.md Kept property says it is valid "only if the old recording is restored when the run fails". A restore runs only in the catch (`CL:660-665`). A run that is killed or interrupted runs no catch.
- The interrupted run is the one case `--from` exists for (see D2). So under this shape the resumable run is exactly the run that leaves the checkout wiped.
- Staging in the case dir keeps the property for a thrown step and for a kill, with nothing to restore.
- Change in design.md Kept property: "The leaf stages step output outside the committed recording and writes the recording only after the last step. Wipe before S1 is rejected: a killed run cannot restore." brief.md What, second bullet: drop "for example wiping before S1, or".

### D2. Resume: the design names the wrong folder, and criterion 3 names a run that cannot be resumed

- Evidence: `main` always calls `cleanup(EVIDENCE_ROOT, evidenceDir)` in its `finally` (`CL:702`), and `cleanup` removes the case dir (`S/capture-shared.ts:223`). The case dir holds the consumer and `run-state.json` (`statePath`, and `resumedState` at `CL:602-606` fails without both). `local/README.md` `## Restart boundaries` says the same: "`--from` works only after a run that was interrupted before cleanup ran".
- So a run that failed by a thrown step cannot be resumed. Only `failure-<case>-<stamp>` survives it. design.md Resume says "the evidence folder survives a failed run", which is true only for that failure folder.
- Consequence: staged output must live in the case dir (`evidenceDir`), beside the consumer and `run-state.json`. Staged in the failure folder, no resume would find it. `freshState` already clears the case dir at start (`CL:595`), so no stale stage carries over.
- Change in design.md Resume: "Staged output lives in the case dir, which an interrupted run leaves intact and `cleanup` removes." brief.md criterion 3: "A fake run resumed `--from S<n>` on the case dir an interrupted run left (run state and consumer intact) finds the staged output of the steps before n, and its successful end commits a recording holding them."

### D3. Criterion 3 misses stale files on a resumed success

- Evidence: today the wipe runs only when `from === 1` (`CL:669`). A resumed run writes over the old committed recording, and `writeRecording` removes only the `NN-` session folders (`CL:621`). With staging, a resumed run's stage holds every step's output, so the end can replace the recording whole for any `from`.
- Consequence: if the leaf keeps the `from === 1` condition, a resumed success mixes old `snapshots/` or `review/` files with new ones, and criterion 3 as written still passes.
- Change: add to criterion 3 "and no file from the prior recording that the run did not write".

### D4. Failure evidence loses the step output under staging, and criterion 2 does not ask for it

- Evidence: on a thrown step, the catch writes `writeRecording(dest, ...)` into the failure folder, which holds sessions, `scripts.json`, `snapshots/hashes.json` and `meta.json` only (`CL:618-645`). Today the snapshots of the completed steps are left in the checkout. With staging in the case dir, `cleanup` deletes them.
- Consequence: after a paid run that fails at S5, the S4 unit specs are gone. Those are what the last two blocker reports were diagnosed from.
- Change in brief.md criterion 2: "and the failure evidence under the evidence root holds the completed sessions and the step output staged before the throw".

### D5. Criterion 1: the review half cannot be met by a stand-in unless the design names the seam

- Evidence: `review()` (`CL:503-546`) is one function that builds `reviewDir` from `state.recording`, launches a paid session in the middle (`runSession`, `CL:527`) and writes eight entries around it. There is no "review path" a stand-in step can call. A stand-in that writes its own `review/` folder proves nothing about where the real `review()` writes.
- Change in design.md Test seam: "`snapshot()` and `review()` take their destination from one function of the run state. The stand-in steps call `snapshot()` and that function. The test also fails if `capture-local.ts` holds any other write under `state.recording` before the last step." If the second sentence is judged a text match, drop it and add a reviewer reading of `review()` to criterion 1.

### D6. Criterion 1 and 2: the red run on base cannot be observed as written

- Evidence: `capture` and `CASES` are not exported (`CL:590`, `CL:648`), and `EVIDENCE_ROOT` is a module variable set only in `main` (`CL:90`, `CL:690`). On base the test fails at import.
- Change in criterion 1: "With the seam and the test in place and the write order still as on the base commit, the same run ends without them."
- On the design's open point: criterion 2 is red on base too, as long as a stand-in step before the throwing one calls `snapshot()`. `snapshot()` removes and rewrites the folder in the prior recording at once (`CL:213-214`).

### D7. A consumer the design misses: `capture-failure-layouts.test.ts`

- Evidence: `.claude/hooks/tests/capture-failure-layouts.test.ts:7` imports `writeRecording` and `failureDir` from `capture-local.ts`, and its case at `:199` calls `writeRecording` with a hand-built run state and checks the failure folder layout. design.md Owned lists "`writeRecording` and the RunState fields they share" and one new test file only.
- Consequence: a new RunState field or a changed `writeRecording` signature, and D4's extra failure content, change that test's input or expectation, which is outside the owned surfaces.
- Change in design.md Owned: add that test file, for the local case only.

### D8. Driver survey: the conclusion holds, the scope is too narrow

- Evidence: the operator asked for "the other capture-*.ts drivers". forks/driver-survey.md covers only the eight under `S`. There are twelve more capture drivers in the repo.
- I read the recording-removal site of each. None removes a recording after writing into it during the run:
  - `ia-spine/scripts/capture-ia.ts:411-417`, `capture-wireframes.ts:456-469`, `capture-seo-planning.ts:223-230`, `capture-phrases.ts:271-274`, `capture-reads.ts:311-314` and `composition-spine/scripts/capture-landing-composition.ts:403-408` stage in `runDir` under the evidence root, then remove the fixture folder and copy.
  - `composition-spine/scripts/capture-finalize.ts:174` removes then writes whole.
  - `backlink-audit-spine/scripts/capture-audit.ts:748` and `capture-review.ts:385`, and `writer-proof/scripts/capture-writer-proof.ts:147` and `:214`, remove the recording before the run starts. They do not have this defect. A failed run of these leaves no recording, which is a different property and not this leaf's.
  - `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts:193-194` removes two subfolders after the run and writes them from `runDir`.
  - `capture-font-catalog.ts`, `capture-page-inventory-ingest.ts` and `capture-chain-evidence.ts` have no recording wipe after an in-run write.
- Change: add these lines to forks/driver-survey.md Findings. "Only capture-local.ts has the order" stays true.

## Checked, no disagreement

- `blocked-by: []` is right. The producer is merged on main.
- The survey's eight entries match the code at the cited lines.
- Staging beside the consumer does not put files inside it: the consumer root is `<evidenceDir>/consumer` (`ia-spine/scripts/capture-phrases.ts:264`), and `run-state.json` already sits beside it.
- A seam that passes the case table, evidence root and recording folder as arguments changes nothing a real run does, as long as `main` passes today's values.
