# Lock corrections: #794

## Question

1. Should every deploy and setup action remove the log at `log_path` when it starts, beside the lock's removal in `writeFailure`? 1a yes (recommended); 1b lock as written.
2. When a deploy action halts, should `writeFailure` leave a FAILED facts log instead of no log? 2a yes (recommended); 2b no log, only the error file, as locked.
3. `teardown-core.ts` also writes a bare DONE log file: 3a record only (recommended); 3b add it to the #794 leaf.

### Carries

- Lock: forks/decision-794.md `## Taken` (signpost 2a: lands as decided; a mistake found is fixed by A as a dated correction under the operator's door words 2026-11-20, "The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart.").
- Map: slots/map-A.md, map-B.md, map-D.md, map-merged.md (M5, M6, M8, M10), map-rebuttal-B.md, map-rebuttal-D.md.

## Findings

- Q1 (A F2, B F2, D F5; merged M5): every action catch calls `writeFailure` only for `DeployHalt` (`runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive` in `dev-cf-workers-deploy/scripts/deploy-core.ts`); `runSetup` in `dev-cf-workers-setup/scripts/setup-core.ts` writes only for `SetupHalt`/`DeployHalt`. Plain errors (`libraries/json-schema.ts` `assertValidSchema` via every `writeJsonAtomic`/`writeYamlAtomic`; `libraries/unchanged-output.ts` "command failed" via `buildAtCommit`; fs errors; `UnresolvedLogFacts`) and a killed process (20-minute build poll against a 10-minute agent shell) never reach it, so an earlier DONE log stays on a rerun and completion reads it as success. Tier better-than-training, inspected 2026-11-21.
- Q2 (D Q1 and rebuttal M8, checked by A 2026-11-21): `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult` returns `NO_LOG` ("killed run: no log on disk") in its missing-log branch before `recordSkillHalt` (line 409) runs, so a deploy halt with no log drops its halt record and is triaged as a killed run; the halt code lives only in `workers-deploy-error.json`. Buffalo proof handoff `a5a62a6c` still told the agent "If the script halts, write a FAILED log as usual". The same lock makes setup log `result: FAILED`. FAILED is safe for readers: pretool log collision fires only on done or partial; `validate-phase-sequence.ts` `currentPhaseDoneLogPath` skips FAILED; `completeDispatchResult` maps FAILED to `LOG_RESULT_FAILED` (B F3, D F7).
- Q3 (D F9): `admin-satellite-network-decommission/scripts/teardown-core.ts` `writeFrameworkLog` writes `DONE\nLog: <archive>` plus a summary to `outputs.log_path` with no frontmatter (array-join form; the intake grep for `DONE\n` missed it). The lock's "Not in scope" line says teardown "writes no log file".
- M6 (not asked, record only): `runJoinGoLive` writes DONE then halts `CUSTOM_DOMAIN_HTTP_FAILED`; no await sits between them and `writeFailure` replaces the log (D rebuttal). B prefers moving `writeDone` below the halt.

## Taken

A's picks under full autopilot, 2026-11-21, not operator words:

- 1a. Each exported action (`runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive`, setup `runSetup`) removes the file at `log_path` (`rm` with `force`) at the start of its try, after the handoff resolved and before any fallible work; the lock's removal in `writeFailure` stays. Reason: the only step that covers crashes, kills and plain errors, which the lock's second case ("a failed rerun on the same log path would keep an earlier run's DONE log") names but its mechanic reaches only for halts (A,B,D). Rejected 1b. A malformed handoff with no trusted path deletes nothing (B).
- 2a. `writeFailure` removes the log, writes `workers-deploy-error.json` as today, then writes a FAILED facts log through `writeLogFacts` (`skill: dev-cf-workers-deploy`, `outcome: FAILED`, `coverage: {kind: "complete"}`, empty units, inventory and local_plans; body `HALT: <code>: <message>`, `Phase: <phase>`, `Error: <error-file path>`). Reason: a halt then keeps its halt record in completion with no agent edit, and deploy matches setup under the same lock (signposts 2a and 4a: fix the producer of the wrong state). Both Done-when lines hold: no halt leaves a DONE log. Rejected 2b: halts stay triaged as killed runs. Standing dissent: B (the operator explicitly chose "no log, only the error file"; surfacing the halt code deserves its own decision).
- 3a. Record only, named in the pass-end line for the operator. Reason: the lock puts teardown out of scope and autopilot imports nothing new. Rejected 3b. Standing dissent: D (a seed, since a chart-only finding has no reader after the chart closes).
- Not changed: `runJoinGoLive` keeps the lock's order (A,D); B's move is recorded only.

Correction 2026-11-21, A's under the operator's door words 2026-11-20 and signpost 2a, not operator words: forks/decision-794.md's "Done when" stands; its "What ships" item 1 third bullet gains the start-of-action removal (1a) and its `writeFailure` writes a FAILED facts log after the error file (2a); its test line "A failing rerun now leaves no log, only the error file" reads "A failing rerun leaves a FAILED log and the error file, never a DONE log". Its "Not in scope" claim that `teardown-core.ts` writes no log file is wrong (3a): teardown stays out of scope.

Correction 2026-11-21, A (slots/final-check-B.md, slots/final-check-D.md; mechanisms made exact, no pick changed):

- Pick 1a: the removal runs as soon as the handoff parses and its `log_path` resolves, before the action-kind check (`requirePrepHandoff` and siblings), so a valid handoff sent to the wrong action keeps no earlier DONE; an unreadable or schema-invalid handoff deletes nothing (B). In `writeDone` the earlier `workers-deploy-error.json` is removed before the facts log is written, so publishing DONE is the last fallible step (B).
- Pick 2a: the FAILED body's first line is `HALT: ${error.message}` (`DeployHalt` already prefixes the code), as setup's catch writes it (B, D C1). The rerun test reads: a handled halt leaves a FAILED log and the current error file; a plain error or an interruption before publication leaves no DONE log (B).
