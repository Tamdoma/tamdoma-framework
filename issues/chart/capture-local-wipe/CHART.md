# Chart: Tamdoma/tamdoma-framework

## Destination

A successful fresh capture-local.ts run commits a recording that keeps its steps' snapshots/ and review/, and a failed run leaves the checkout's recording unchanged, so local-recording-tie-rerecord's grant N3 can run once this leaf merges.

Route: lifecycle

## Forks taken

- [driver-survey](forks/driver-survey.md): only capture-local.ts has the wipe-after-write order; capture-website.ts is safe
- [settled](forks/settled.md): one leaf on capture-local.ts, staging in the case dir

## Open forks

none

## Fog

none

## Off route

none

## Pending steps

none

## Mode record

- mode 2026-11-20T13:27:43Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0e9b501e-7e6a-4dda-bc1c-a05691f1e8b8.jsonl: attended; forks answered by A under the operator decision relayed by t1xw ("operator decision (delegated to the watch)"); B t2ks

## Usage

operator wait 1.1 min, operator turns 2; A=9615, B=9627 output (outcome done)

## Handoff review

- Leaf capture-local-keeps-step-output (issues/open/area-facts-rerecord/), blocked-by none (local-capture-inputs-stamped already merged). Slot B review slots/leaf-review-B.md: D1 to D8 taken (A,B); D5's code-text check replaced by a reviewing-seat reading of review(). No held disagreement.
- Driver survey: only capture-local.ts writes into its committed recording during a run; capture-website.ts confirmed safe (writeRecording removes then writes snapshots from run.snapshots and review from the stage dir), so repeats-move-to-verify's rewrite capture is not affected.
- Steps on main: local-recording-tie-rerecord blocked-by now also names capture-local-keeps-step-output; its readiness.yaml grants hold N3 (one --case local invocation from S1, at most 7 sessions, --evidence-root outside the run-check TMPDIR, effective once capture-local-keeps-step-output merges, other stop_line terms unchanged).
- Checks: akrogon pull and preflight exit 0, no slug collision, no matching seed, readiness presence check [], akrogon status validates both leaves.

## Steps on main 2026-11-20 (local re-record order)

- Source: INTAKE.md `## Source: operator relay t1xw 2026-11-20 (local re-record order)`. Fork: [rerecord-order](forks/rerecord-order.md).
- local-recording-tie-rerecord: blocked-by adds review-pin-test; readiness.yaml grants hold N4 (one --case local from S1, at most 7 sessions, --evidence-root outside the run-check TMPDIR, effective once review-pin-test merges, other stop_line terms unchanged); brief gains criterion 4 and design owns removing the walk exemption.
- review-pin-test: brief criterion 3, design re-record set and correction line, plan D9, W7, grant count lines, criterion-3 boundary and R1, and readiness grant operations no longer include capture-local.ts or local/recording; the criterion-3 walk skips local/recording by one named exemption.
- akrogon status validates both.

Handed off 2026-11-20
