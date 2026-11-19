# Review A: synthetic-turn-evidence

- Base: `bba2d70e53` (origin/main at implement refresh)
- Reviewed head: `785582d1f0` (test `085dc194f4` + fix `785582d1f`)
- Range: `git diff origin/main...HEAD` — 2 files, +161/-3, exactly the plan's owned paths.

## Judged against plan, brief, design

- D1 implemented as planned: `collectObserved` filters `message.model === "<synthetic>"` into `real`; `assistantMessages: real.length`. Both callers (`buildForkEvidence`, `buildInlineEvidence`) reach evidence through it; nothing else filters.
- Locked design holds: `classifyEvidence`, `readTranscriptEntries`, `inspectWorkerTranscript` untouched; `satellite-trial.ts` `assistantUsage` untouched. Attribution and completeness still computed on unfiltered entries — an unattributed synthetic in a fork transcript remains `unattributed-entries` (unchanged rule).
- `mismatchReason` order unchanged; effort-leg `reason` now correctly reports `effort-mismatch` once the synthetic entry no longer trips the model check first (the plan's `c2-base` log recorded the old ordering).
- Criteria: C1 red at base (`c1-red`) → green on head (`c1-verified`); C2 green both sides + over-skip break `c2-break` red on all four cases; C3 closed legs red at base (`c3-red`) → green, open leg green both sides; C4 new case `synth-c4` green + foreclosed read-strip break `c4-break` red; existing `ended-c*` cases green on head (`c4-ended-existing`).
- Proof commands in `implementation/report.md` match plan.md's map verbatim; every cited `check <label>: 0 <log>` file exists under `implementation/`.
- `akrogon verify` green on `785582d1f` (receipt printed `verify leaf 785582d1f00739080da0f98d679a3337e6f48699: green`).
- Tests: additions only, no existing expectation changed; `Test-Change` trailer on the test commit names the file and that fact (B judges trailer against source). No test mocks the unit; smallest real boundary (JSONL through the product builders).
- Doc rule: the changed behavior is documented only by the module header; the diff updates it (one added sentence) and no other page describes evidence counting — verified by grep for `collectObserved`/`classifyEvidence`/`assistant_messages` across `.claude/docs/`, `docs/`, `AREA.md` files. No dead pointers introduced.
- `learnings/LESSONS.md`: no line added or removed; the leaf claims no lesson application.
- Grants/count lines: none required; no covered launches; `check-*.log` set matches the report's cited runs.
- Recorded edge (plan + report): an all-synthetic fork transcript is `no-model-request` only when `lastAssistantMessage` equals the synthetic text, else `unverified` — a consequence of locked decision B (zero real requests), not a defect.

## Findings

None. No Fix, no Nit, no operator actions, no reusable lesson found.

## Verdict

ready
