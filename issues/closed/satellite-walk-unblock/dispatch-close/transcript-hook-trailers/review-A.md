# Review A: transcript-hook-trailers

Base: `96998448691a551a577187c5fa1bb36202e498c9` (`AKROGON_BASE`). Reviewed head: `72bfb6e2cd4424e224f8eb6c9546d985bcd8fb73` (2 commits).

## Scope reviewed

- `git diff $AKROGON_BASE...HEAD` over `.claude/hooks/infrastructure/effort-evidence.ts`, `.claude/hooks/tests/pruned-child-replay.test.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts` against plan D1–D5, brief criteria 1–4, design exclusions.

## Verification evidence

- `check trailer-c1: 0` — `implementation/check-trailer-c1-1793516156097-832431.log` (was red on base with the brief's exact refusal, `check-trailer-c1-1793515904581-663599.log`).
- `check trailer-c2: 0` — `implementation/check-trailer-c2-1793516158984-833598.log`.
- `check trailer-c3: 0` — `implementation/check-trailer-c3-1793516159288-833706.log` (both rows).
- `check trailer-c4: 0`, `check trailer-c4b: 0` — `check-trailer-c4-1793516161743-834312.log`, `check-trailer-c4b-1793516161983-834599.log`.
- `akrogon verify` green on `72bfb6e2cd` per report and command receipt.
- Violation demos T0/T1 in plan.md evidence log: each guard case shown red under a deliberate break, edits discarded before the test commit — satisfies the fail-before/pass-after and deliberate-break requirements.

## Findings

No Fix.

Checked paths of concern:

- Predicate scope: `isHookTrailer` requires `entry.type === 'attachment'`, object `attachment`, string `attachment.type` starting `hook_` — exactly the design's correction wording (shape at effort-evidence attachment guard; fixture `combined-parent.jsonl:20` `hook_success`). Non-`hook_` attachment (`deferred_tools_delta`) and plain user entry still decide — pinned by `trailer-c3` rows.
- Selection: reverse walk over `attributed` only; unattributed attachments never entered `attributed` before or after — consistent with the brief's attribution note. All-trailer tail yields `last` undefined → `terminal` null, same refusal as base.
- `handbackMessage` unchanged in derivation (`terminal.shape === 'handback'`), so the worker lane `legacyTerminalEvidence` (`recheck-completion.ts:375`) inherits the fix with no caller edit — matches D2/D5 and criterion 4's "refusals otherwise unchanged" (c4b keeps the identical refusal string).
- Launches, notices, `isHandbackResult` correlation, `resolveHandbackOffer`, `buildForkEvidence`/`lastEntryClosesRun` untouched — confirmed by diff; c4b's violation-demo refusal shift to `effort still unverified` is recorded in plan.md as a known limitation, not a behavioral gap.
- Sibling-leaf boundary: #514 supersession and `rejudgeLatestWorkerStop`/`evaluateAgentStopBefore` untouched per design exclusion.
- Tests compare with criteria at the real boundary (spawned `recheck-completion.ts` over seeded state/transcripts), no mocks of the unit under test; planned commands match plan.md verbatim; `Test-Change` trailers present on the test commit naming each changed test file.
- AREA.md files in diff: none. Documentation: no doc page describes the terminal rule — no documented behavior changed; the rule's only description is the updated code comment.

## Verdict

`ready`
