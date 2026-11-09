# Design: ended-child-shell-evidence

## Binding decisions, verbatim

From issues/chart/ended-child-launches/forks/ended-launches.md, Taken (A's pick under full autopilot, 2026-11-08):

- Q1: H. A harness-ended child's background Bash launch with no completed notice counts terminal for absent-child recovery when the worker stop's recorded host `background_tasks` snapshot is present and lists no task with that launch's host task id. Any snapshot entry carrying that task id keeps refusing, because the snapshot lists in-flight tasks only. An absent snapshot (undefined) keeps refusing, naming the missing snapshot. A launch whose host task id was not recorded keeps refusing. Agent launches keep refusing. Reason: the host's own task registry is the one liveness authority the live path already uses (`hook-state-tracking.ts:1842-1847`), so no second authority, command or waiver is added (signposts 5a, 6a). Rejected: E (the docs say a background subagent's command outlives its final response), a completed-notice-only rule, a retire command, process scans and output-file reads. Standing consultant dissent: none. B accepts H conditional on p2 (rebuttal Q1).
- Q2: the rule lives in recheck-completion's absent-child recovery. proveAbsentChildTerminal receives the stored snapshot it already has in scope at `:404`. inspectWorkerTranscript returns each open launch's kind and host task id alongside the existing labels, with no change to its terminal logic, and its worker caller (`:482`) is unchanged. The live path is unchanged. Rejected: clearing launches inside the shared inspector, changing the live path. Dissent: none.
- Q3: only `ended` children. An `end_turn` or handback child with an uncollected Bash keeps refusing. Reason: signpost 2a, the reported failure. Rejected: widening to success-shaped endings. Dissent: none.
- Binding avoidance mechanisms: an absent snapshot never counts as "nothing in flight". Timestamp, resume, unknown-offer and attribution refusals stay. No transcript edit or manufactured notice.

Session signposts (issues/chart/ended-child-launches/forks/signposts.md, A's picks): 5a remove the failure class at its source; 6a a halt names its fix, no waiver flags; 4a no new repair commands. Excluded here: 1a, 2a beyond Q3, 3a (no spend), 7a (order only).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Each criterion is proven by the cheapest sufficient test: hand-written transcript and hook-state fixtures driven through the real `recheck-completion.ts` CLI, using the existing helpers in `.claude/hooks/tests/pruned-child-replay.test.ts` (childTranscriptLines, seedScenario with `suspendedFields.background_tasks`, which spreads into `dispatch.suspended_stop`; seedSuspendedWorker declares `suspendedFields` but does not write it, runRecheck) (A,B). No machinery is built, and no model or outside call is made.
- The snapshot shape in fixtures follows the observed host payload (`{"id":"<bash task id>","type":"shell","status":"running"}`, observation p1 in the fork). The fixtures are labelled hand-written.
- New behavior shows one deliberate break turning a test red: criterion 1's positive case fails when the snapshot lookup is removed.
- No vanity tests: one case per criterion clause, beside the existing ended-c* and criterion-2 rows.
- Criterion 4 is proven by the existing pruned-child replay and fork-terminal-stop suites passing unchanged on the leaf's head; no new case is added for it (A,B).

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/effort-evidence.ts` inspectWorkerTranscript: additionally return the open launches as typed records (kind `bash` or `agent`, label, host task id or null). The existing `launches: string[]` stays for its callers. Terminal selection and notice closure are unchanged.
- `.claude/hooks/scripts/recheck-completion.ts`: rejudgeLatestWorkerStop passes the snapshot it already reads (`tasks`, from `dispatch.suspended_stop?.background_tasks ?? source.held?.background_tasks`) into the child judge closure. proveAbsentChildTerminal takes it as a parameter. When the child's terminal shape is `ended`, it drops each open Bash launch whose host task id is non-null and absent from a present snapshot, then applies the existing refusals to what remains. For any other terminal shape, the existing launch refusal applies unchanged. A refusal for an absent snapshot names it, for example "worker stop recorded no background_tasks snapshot".
- Tests: `.claude/hooks/tests/pruned-child-replay.test.ts`. Add an ended-with-Bash variant, if one does not exist, from the existing launch-bash and ended branches.

Consumers of changed state:
- legacyTerminalEvidence (recheck-completion, worker terminal evidence, the `:482` caller) reads `inspection.launches`. It must keep refusing the worker's own open launches exactly as today. Adding a field leaves it unchanged.
- evaluateAgentStopBefore (`hook-state-tracking.ts`) calls the child judge only through the closure recheck-completion supplies. Its own shell rule (`launched_shells` against `stop.background_tasks`) is unchanged.

Exclusions: no change to the live SubagentStop path, advance-phase, hook-state writers, or the accepted stop-reason set (#466). No operator command. Paths under `issues/` are not touched.

Open for the plan: whether `source.held?.background_tasks` (a held stop) is the same snapshot shape as `suspended_stop.background_tasks` in every caller of rejudgeLatestWorkerStop (`:548`, `:654`, `:720`). Confirm before relying on it.
