# Leaf review, slot B: stop-refusal

2026-12-03, main 7277b65be1. Disagreements only. Checked and fine: `runningDispatches`, `deriveAgentTranscriptPath`, `launchResultTaskId`, `bindDispatchAgentInState`, `openDeclaredOutputWindow`, `preserveAttemptRecord`, the three payload files under `direct/payloads`, and the p10 transcript (shell `b8d6j46tp` has a `completed` notice before the handback call).

## L1. "The prompt's own `## Handoff` block" is not one block in 36 of 161 recorded forks

Design, States, binding line: "161 of 161 recorded handoff forks hold exactly one `log_path` there". Counted on the first user entry of every fixture fork transcript:

- 123 forks: one `## Handoff` heading, one `"log_path":` key in it.
- 36 forks: two `## Handoff` headings. The first holds no `"log_path":`, the second holds one. Example: `context-delivery/recordings/batch-slot/transcript.jsonl`.
- 2 forks: one heading with one key, plus a second `"log_path":` elsewhere in the prompt. Example: `mockup-bundle/recordings/mockups-prep/transcript.jsonl`.
- 10 forks: no `## Handoff` heading.

The 161 figure holds only as "exactly one `"log_path":` key across all `## Handoff` blocks". An implementer who reads the first block binds nothing for 36 forks. Criterion 3 then passes on a one-heading test prompt while those forks are never refused. The design has to state the rule in that form, and criterion 3 needs a two-heading recorded prompt as one of its inputs.

## L2. Design names the wrong callers of `inspectWorkerTranscript`, and the reader change reaches tests criterion 5 does not cover

Design, Owned surfaces: "check its callers (`buildForkEvidence`, `waitForForkComplete`)". Neither calls it. The callers are `infrastructure/absent-child-proof.ts:78` (the child judge behind `rejudgeSuspendedWorkerStop`, live and replay) and `scripts/recheck-completion.ts:412`.

The reader closes a launch only on `notice.status === 'completed'` (`effort-evidence.ts:639`, comment "terminal-signals Q1"). Widening that set inside the reader changes child proofs and replay verdicts. The tests that exercise those paths are `crashed-child-stop.test.ts`, `effort-evidence.test.ts` and `phase-advance-replays.test.ts`. Criterion 5 covers only tests "asserting an immediate NO_LOG or suspension on a single stop", so a verdict change there is outside what the leaf says it makes false.

Two further gaps in the same item:
- The reader has no TaskStop-result parse. "Extended to that closed set" hides a new parse, and no recording holds a TaskStop result or its shape for the test to use.
- No recording shows a notice with status `failed`, `killed` or `stopped`. Criterion 2 can prove those values only against text the test invents.

The design must either list those two callers and three test files as touched, or keep `inspectWorkerTranscript`'s verdicts fixed and apply the wider closed set only in the gate's own read of the notices.

## L3. "Context delivery already failed" has no home

Decision item 7 and criterion 4: a dispatch whose context delivery already failed is never refused. No dispatch field records that. The verdict is computed inside `completeDispatch` by `checkContextDelivery` on the child's first prompt (`skill-completion.ts`, the block before the outcome evaluator), which runs after the stop. At either exit nothing has "already failed".

Criterion 4's clause cannot be proven as written. The design needs one sentence saying the obligation check calls `checkContextDelivery` itself, at both exits, and what a thrown check does (completion treats a throw as failed delivery).

## L4. The plain-reply decision cannot be made "before `waitForForkComplete` waits"

Design, States, last line. The refusal requires a `terminal` verdict from `evaluateAgentStop`, and that verdict needs the handback offer. `subagentstop-skill.ts` resolves the offer, and on an `unknown` first read it calls `waitForForkComplete` and resolves again. An `unknown` offer judges `suspended` (`offer-unknown`).

Built as written, a stop whose transcript is mid-flush is judged before the wait, comes out `suspended`, and is never refused. Criterion 1 then holds only for transcripts that were already flushed. The line should say the decision follows the offer wait and precedes the second wait (the one before `completeDispatch`).

## L5. The log obligation is narrower in the brief than in completion

Brief criteria 1 and 2 say "declared log". Completion resolves the log from the worker's reply first (`resolveSkillLogPath`: a `Log: /.spec/...md` line), then the declared path, and `resolveExistingSkillLogPath` takes that resolved path as its first argument. The design says to share `resolveExistingSkillLogPath` but does not name where the reply text comes from at each exit (`last_assistant_message` at the stop, `tool_input.message` at the gate).

Case: a worker writes its log at the path it reports, which differs from the declared one. Completion passes it today. A check on the declared path alone refuses it twice. Either the design names the reply input, or the brief says this case is refused on purpose.

## Bottom line

L1 and L3 block the criteria as written: criterion 3 can pass while 36 of 161 recorded forks never bind, and criterion 4's context-delivery clause has nothing to read. L2 is a wrong reference that hides three test files the change can make false.
