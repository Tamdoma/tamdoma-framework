# Design: pruned-child-sibling-path

## Binding decisions, verbatim

Map finding, shared opening map `issues/chart/satellite-slugs/slots/map-merged.md` (A,B), confirmed by fresh A on the live surface 2026-10-26: "#394: derive the sibling path from the worker transcript, no directory search fallback." Reason: Claude Code keeps every subagent transcript of a session flat in `<session>/subagents/` (the reporter's directory listing shows the children beside the worker), and both branches of `workerTranscript` return that worker transcript, so the sibling path is exact. Rejected: searching the session folder for `agent-<child>.jsonl` (hides a wrong path and widens what counts as proof); changing `deriveAgentTranscriptPath` itself (its other callers pass a main-session transcript and are correct).

Operator locks, scope every chart this session and the handed list: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation: no model, outside or live stage. Every criterion is deterministic and proven by the existing own test `.claude/hooks/tests/pruned-child-replay.test.ts`, run through its current suite, with temporary-directory transcripts laid out as Claude Code writes them. Criterion 1 is the bug fix and shows red on the base. No machinery is built.

Held disagreement carried from `issues/chart/lens-gallery-restyle/CHART.md` and repeated in this chart's leaf review F1 (`issues/chart/recheck-child-paths/slots/leaf-review-B.md`): B reads the operator lock as no automated tests at all; A keeps no live or model runs, own deterministic tests allowed, as in the earlier handed leaves of this session. (A)

## Leaf architecture

Owned surfaces:
- `.claude/hooks/scripts/recheck-completion.ts` `proveAbsentChildTerminal`: the child path becomes the sibling of `parentTranscriptPath` (rename the parameter to say it is the worker transcript). The refusal reasons keep their wording; the `sessionId` argument stays for `resolveHandbackOffer` and `inspectWorkerTranscript`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: a sibling-path helper beside `deriveAgentTranscriptPath`, so the subagent folder layout is written in one place, exported through `hook-state.ts` like its neighbour.
- `.claude/hooks/tests/pruned-child-replay.test.ts`: its worker transcript moves to `<root>/<session>/subagents/agent-<worker>.jsonl`, and `childTranscriptPath` (today a copy of the doubled layout with a "Mirrors deriveAgentTranscriptPath" comment) writes the sibling path. That copied layout is the false expectation that let the bug pass; it is replaced, not kept.

Changed preconditions and their consumers:
- `RecoveredChildProof.transcript_path` now holds the sibling path. Consumers: `replayDeferred`, `replaySuspended` and `replayForkCompletion` in `recheck-completion.ts` pass the proofs to `completeDispatchResult`; `recordEffortEvidence` in `.claude/hooks/posttool/skill-completion.ts` copies `ctx.recovered_children` onto the evidence record, which `.claude/hooks/infrastructure/effort-evidence.ts` writes. Each carries the path as opaque proof data and is unchanged; only the value changes. The test's proof-path and sha256 assertions read the same value. (A,B)
- `rejudgeLatestWorkerStop` keeps passing `workerTranscript(...).transcriptPath` for both the offer re-resolution and the child judge; the offer call already treats it as the worker transcript and is unchanged.

Exclusions: `deriveAgentTranscriptPath` behaviour and its callers `callingTranscriptPath` (`hook-state-tracking.ts`) and `posttool-taskstop-skill.ts`, which pass a main-session transcript; no reported failure. Hand-editing `.hook-state.json` in a consumer (forged evidence). Releasing the fix to consumers through `framework:update` (normal release flow).
