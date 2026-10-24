# Leaf review: disagreements B

2026-10-19. Paths below are relative to the supplied draft tree unless they name destination code. The recorded Q2 dissent is already explicit in Taken. These findings concern implementable contracts under that decision.

## LR1: Task-ID matching is binding, not an open choice

`legacy-shell-notice/design.md` asks whether to match the receipt task ID, while its copied Q1 decision requires that match whenever the launch result records one. Criterion 2 has no conflicting-task-ID case, so an implementation can satisfy its listed negatives while violating the binding rule.

Exact change: replace the open question with mandatory task-ID matching when present, leaving only the extraction method open. Add a refusal case where worker, session and tool-use ID match but the notice task ID differs from the launch receipt. Also make the positive require the correlated successful ending handback result, and retain refusal for a failed result or later attributed worker activity.

Evidence: `operator`, terminal-signals `## Taken` Q1, 2026-10-19. `operator`, preserved p10 fork recording rows 17, 26 and 33–34, captured 2026-10-17 and inspected 2026-10-19: the receipt records `b8d6j46tp`, the notice repeats it, and the final result succeeds. `better-than-training`, c71f316ec `inspectWorkerTranscript` and `buildForkEvidence`, inspected 2026-10-19: finding a successful handback somewhere and verifying the ending entry are separate obligations.

## LR2: The handback criterion would accept p12 too early

`handback-offer-evidence/brief.md` criterion 2 says the stop after successful handback is terminal. In p12 the fork's first stop after handback remains suspended because its child resumed. Also, a stop can precede the first offer evidence, so not every pre-handback suspension can truthfully report that handback was offered.

Exact change: qualify the missing-handback reason with offer evidence effective at the judged stop. Require terminality only when all shell, child, later-start and arrival conditions also pass. Explicitly preserve p12's suspension after the fork's handback while its child is resumed, followed by completion only at the later qualifying worker stop. Define the transcript boundary used for offer resolution and add a negative proving that later offer or countermand evidence cannot rewrite an earlier held stop.

Evidence: `operator`, dispatch-records terminal-evidence Taken and p12 recording, 2026-10-17. `better-than-training`, c71f316ec `fork-terminal-stop.test.ts`, test “p12: a stop while its background child is mid-run suspends; completion follows the child and grandchild terminal stops”, inspected 2026-10-19: replay event 21 is suspended after handback, child event 22 is terminal, and worker event 24 completes. `operator`, terminal-signals Taken Q2, 2026-10-19, retains those other terminal conditions.

## LR3: The named replay helper does not supply the recorded transcript evidence

Both designs describe the existing fork-terminal-stop fixtures and runner as carrying their proof unchanged. Its `replay` helper currently manufactures the worker transcript, rewrites the session ID and redirects only the worker's transcript path. Child stop paths still name the original capture location. The new offer reader runs before dispatch binding, including for those children. Missing child transcripts would therefore suspend their ledger stops and prevent the promised parent completions. A manufactured worker transcript also cannot prove offer extraction from the real recording.

Exact change: give `handback-offer-evidence` explicit ownership of adapting the existing fixture helper to supply preserved worker and child recordings at readable local paths, with matching recorded session identities and evidence bounded to the judged stop. Do not rewrite recorded transcript content or present the synthetic transcript helper as the host-stage proof. State how the real CLI proof receives the same evidence. This is adaptation of existing test fixtures, not a new runner or a prerequisite product leaf.

Evidence: `better-than-training`, c71f316ec `fork-terminal-stop.test.ts::replay`, `ReplayOpts` and `seedForkedBinding`, inspected 2026-10-19. `better-than-training`, `subagentstop-skill.ts::handleSubagentStop`, inspected 2026-10-19: it records every agent's stop before resolving a dispatch. `operator`, standing-design recorded-output rule, read 2026-10-19, requires real consumers over preserved real host outputs.

## LR4: Other ledger replay consumers still assume a handback report

The handback leaf names `replaySuspended` but leaves `replayDeferred` and `replayForkCompletion` without an owner for the changed no-handback state. Both ledger branches currently select only `ledger.handback?.message`. Their effort inputs obtain the final assistant message only from `dispatch.suspended_stop`, which a terminal live completion need not have. Newly accepted auto workers can consequently lose the report used by HALT/failed checks or lack the final message needed to rebuild effort when replaying a deferred or failed completion.

Exact change: include these ledger-backed replay branches in `handback-offer-evidence` ownership. Preserve and select the judged stop's final report and arrival evidence when no handback is owed, including terminal stops that never created `suspended_stop`. Add criteria that such ledger records can rebuild effort on replay and that HALT/failed final reports remain refused in each affected replay branch. Keep pre-ledger handback-free replay excluded as already recorded.

Evidence: `better-than-training`, c71f316ec `recheck-completion.ts::replayDeferred`, `replayForkCompletion`, `workerTranscript` and `subagentstop-skill.ts::handleSubagentStop`, inspected 2026-10-19. `operator`, terminal-signals Taken Q2, 2026-10-19, requires the no-handback final assistant message to feed HALT and failed checks. `operator`, shapes `## Leaf files`, read 2026-10-19, requires consumers of changed preconditions to have an owner or an explicit plan question.

## LR5: Offer and countermand attribution needs the session too

The handback design says only entries carrying the worker's agentId count. It does not require the selected sessionId, and its attribution negatives cover message kind and isMeta only. A foreign-session countermand carrying the same agent ID could therefore withdraw this attempt's real offer under the stated architecture.

Exact change: require both selected sessionId and agentId for every offer and countermand source. Define attribution failure as unknown under Taken, and add a consequential negative where foreign-session evidence cannot withdraw the selected worker's offer or permit completion.

Evidence: `operator`, terminal-signals Taken Q2, 2026-10-19, makes failed attribution unknown. `operator`, preserved p10 and p12 offer attachments and reminder entries, captured 2026-10-17 and inspected 2026-10-19, carry both sessionId and agentId. `better-than-training`, c71f316ec `buildForkEvidence`, inspected 2026-10-19, already attributes assistant evidence to both identifiers.
