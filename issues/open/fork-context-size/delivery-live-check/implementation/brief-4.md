# Brief 4 (U4): remaining paged-prompt fixture coverage

Leaf `delivery-live-check`, extends plan decision D7 (audit found more sites than the original list). Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/delivery-live-check-u4` (detached, at the lane HEAD after U1+U2 landed).

## 1. Goal

Every forked handoff completion driven by a test must carry `agent_transcript_path` pointing at a transcript whose first line is a paged prompt entry, so the delivery check (landing next, in U3) sees contract-correct input. This commit is fixture-only: no expectation changes, all green without the check.

The check will gate on `ctx.effortEvidence?.kind === 'fork'` inside `completeDispatch` — any call site supplying fork evidence, or any SubagentStop resolving a bound dispatch, needs the paged prompt. Call sites passing no `effortEvidence` and no bound agent are untouched.

## 2. Acceptance criteria

1. `subagent-stop-completion.test.ts`: the `runSubagentStop` calls at :545 (killed run), :568 (veto), :644 (3a drain), :675 and :691 (3b dedup) gain `agent_transcript_path` written via `writeVerifiedForkTranscript`. Leave :496 (duplicate stop after completion — dead before the check), :513 and :525 (ghost agents — no dispatch) unchanged.
2. `effort-failures.test.ts`: `writeTranscript` callers that feed `forkEvidence(<path>)` get a first paged prompt entry for `AGENT`/`SESSION` — use `forkPromptEntry` from `./harness/paged-prompt` (U2 helper). The `forkEvidence(null)` calls at :409 and :432 stay null: they exercise the missing-transcript failure, and their expectations change under U3, not here.
3. `effort-evidence-reconcile.test.ts:370`: the `writeForkTranscript` result feeding `completeDispatch` with fork evidence gets the prompt entry (matching `agentId: 'agent-reconcile-2'`).
4. `dispatch-outcome.test.ts`: audit every `completeDispatch` call — all dispatch seeds lack `agent_id` and all but :266 pass no `effortEvidence`, so the check cannot fire; leave unchanged and record that. The :266 deferral case (`fork evidence, transcriptPath: null`) intentionally stays null — its expectation changes under U3.
5. `step-commit-disposition.test.ts`: same audit — seeds lack `agent_id`, no fork evidence; record no change.
6. `.claude/skills/write-satellite-content/test/phase-close.test.ts:268` `forkTranscript`: prepend a paged prompt entry (via the harness helper or a local import of `paginate`, whichever the file's module layout supports).
7. Sweep once more: `grep -rn "forkTranscript\|stop_reason.*end_turn\|agent_transcript_path" .claude/ --include="*.test.ts" -l` and confirm no other writer feeding `completeDispatch`/`SubagentStop` remains unpaged.
8. All touched tests stay green without the check.

## 3. Read-first list

- `plan.md` D7; `implementation/brief-2.md` report context (U2's audit list and the four newly found files).
- `.claude/hooks/tests/harness/paged-prompt.ts` — the U2 helper (`forkPromptEntry`, `pagedPrompt`).
- `.claude/hooks/posttool/subagentstop-skill.ts` — the `agent_transcript_path` feed (:52-54).
- `.claude/hooks/tests/effort-failures.test.ts:140-175` — `assistantEntry`, `writeTranscript`, `forkEvidence`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `subagent-stop-completion.test.ts` (call-site additions only), `effort-failures.test.ts`, `effort-evidence-reconcile.test.ts`, `phase-close.test.ts`. Must land first: U2 (the `paged-prompt` helper). Shared test resource: none. Consumed by: U3 wires the check these fixtures feed.

## 5. Do-not, reasons and exceptions

- Do not change any assertion or expectation — U3 owns the expectation changes its wiring produces (dispatch-outcome :266, effort-failures `forkEvidence(null)` cases). If you find an expectation that only the check can satisfy, leave the test as is and note it for U3 in the report.
- Do not touch `skill-completion.ts`, `posttool-failure-skill.ts`, `subagentstop-skill.ts`, `context-delivery.ts` — U3's surface.
- Do not add the path to stops that resolve no dispatch (ghost agents) or that complete nothing (the duplicate stop).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

These exclusions exist because this unit must stay an inert fixture commit; the exceptions are named per item.

## 6. Ordered steps

Advisory size: about 4 files, under 16 turns.

1. Add `agent_transcript_path` to the five listed `subagent-stop-completion.test.ts` call sites.
2. Update `effort-failures.test.ts` `writeTranscript` (or its fork callers) with the prompt entry — prefer updating `writeTranscript` itself if every caller is fork-shaped, else add a fork-specific writer.
3. `effort-evidence-reconcile.test.ts` and `phase-close.test.ts` updates.
4. Audits (criteria 4, 5, 7).
5. Run the changed tests below, all green.

## 7. Commands

```sh
export AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1
bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts
bun test ./.claude/hooks/tests/effort-failures.test.ts
bun test ./.claude/hooks/tests/effort-evidence-reconcile.test.ts
bun test ./.claude/hooks/tests/dispatch-outcome.test.ts
bun test ./.claude/hooks/tests/step-commit-disposition.test.ts
bun test ./.claude/skills/write-satellite-content/test/phase-close.test.ts
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All green; commit on the detached HEAD as `test(delivery-live-check): remaining paged prompt fixtures (U4)` with `Test-Change:` trailers per existing test file changed, naming what was added and that no existing expectation changed. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
