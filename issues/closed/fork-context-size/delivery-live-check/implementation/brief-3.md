# Brief 3 (U3): wire the delivery check into completion and failure paths

Leaf `delivery-live-check`, plan decisions D4-D6, D8 plus the expectation changes U4 leaves behind. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/delivery-live-check-u3` (detached, at the lane HEAD after U1+U2+U4 landed: 16426ce0b).

## 1. Goal

Wire `checkContextDelivery` into `completeDispatch` so a forked handoff run whose delivered context is broken records a failure, skips gates and progression, and releases its slot; and make `posttool-failure-skill.ts` keep the actual Skill error text (with conditional allow-rule/trust naming) through both PostToolUseFailure branches.

## 2. Acceptance criteria

1. A forked handoff completion whose child first prompt passes the check completes exactly as today (log recorded, gates run, progression proceeds).
2. A forked handoff completion whose prompt fails the check records `dispatch.failure_evidence` starting `context-delivery <reason>`, skips verification gates, commit and progression, and still runs `finalizeDispatchRecord` (window closed, claimed slot released). This holds for the SubagentStop path and the held-stop drain path in `posttool-skill.ts`.
3. A `deliveryEvidence` failure takes precedence in the recorded evidence over the killed-run text when the run also has no log.
4. PostToolUseFailure keeps the actual error text as `failure_evidence` on both branches (agent-bound records it; no-agent passes it as `ctx.skillFailure` which overrides computed evidence). The text gains a `permissions.allow` (`Bash(bun:*)`) mention only when it shows a permission refusal (`permission check failed` or `requires approval`), and a workspace-trust mention only when it shows an untrusted-workspace message; plain errors like `spawn ENOENT` record verbatim.
5. An error thrown inside the checker becomes `check-error` evidence, a recorded failure, never a pass — including through the SubagentStop outer catch (the check itself is wrapped inside `completeDispatch`).
5b. The gate keys on `ctx.effortEvidence?.kind === 'fork'` (the only carrier of `transcriptPath`), not `dispatch.agent_id` alone — the sync PostToolUse path and agent-bound-but-evidence-less calls must not fire it. U4 leaves two expectation changes this wiring produces: `dispatch-outcome.test.ts` :266 asserts `failure_evidence` undefined and must now expect `context-delivery transcript-unreadable` (deferred progression record still lands); `effort-failures.test.ts` `forkEvidence(null)` cases (e.g. :409, :432) that assert `failure_evidence`-adjacent state must expect the same reason while keeping their deferral/killed assertions.
6. The check finishes inside the hook timeout: assert a failing-check SubagentStop exits in well under 8s (the configured timeout) — no timing assertion tighter than that.
7. Deliberate break (plan D8): comment out the order verification in `context-delivery.ts`, run `context-delivery.test.ts`, record the swapped-pages test going red, restore. Paste before/after in the report.

## 3. Read-first list

- `plan.md` D4-D6, Interfaces (`checkContextDelivery` signature, `skillFailure` ctx field, `classifySkillFailureText`).
- `.claude/hooks/infrastructure/context-delivery.ts` — the landed U1 module.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` (:89), `CompleteDispatchContext` (:67-80; add `skillFailure?: string`), `isHandoffSkill`/`closeSkillDeclaredOutputWindow` (:102-103), killed-run branch (:113-123), evidence evaluator (:126-165), `recordDispatchSkillFailure` (:206), `finalizeDispatchRecord` (:312-326).
- `.claude/hooks/posttool/posttool-failure-skill.ts` — `extractFailureText` (:14-30), agent-bound branch (:58-66), no-agent `completeDispatch` call (:68-81).
- `.claude/hooks/posttool/subagentstop-skill.ts` — the warning-only catch (:93-96) the check must be inside of, i.e. wrapped in `completeDispatch`.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — `runPosttoolFailure` (:215), test `2h` (:578), the paged fixtures U2 added; claim shape for `meta-batch-slot` dispatches (`claimSlotDispatch` fires for `isSlotSkillName` in pretool-skill).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `claimSlotDispatch` (:192), `releaseSlotDispatch` (:219), `isSlotSkillName` (:165).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/posttool/posttool-failure-skill.ts`, `.claude/hooks/tests/subagent-stop-completion.test.ts`. Must land first: U1 (checker module) and U2 (paged fixtures). Shared test resource: the `.temp` spec sandbox per test run (existing harness). Consumes: `checkContextDelivery`, `DeliveryVerdict`, `DELIVERY_REASONS`; `forkPromptEntry`/`pagedPrompt` harness helpers.

Wiring (D4): in `completeDispatch`, after the `isHandoffSkill` line and `closeSkillDeclaredOutputWindow`, compute `deliveryEvidence`:

```ts
let deliveryEvidence: string | null = null;
if (dispatch !== null && dispatch.agent_id !== undefined && isHandoffSkill) {
  const forkInput = ctx.effortEvidence?.kind === 'fork' ? ctx.effortEvidence : null;
  try {
    const verdict = checkContextDelivery({ transcriptPath: forkInput?.transcriptPath ?? null, agentId: forkInput?.agentId ?? dispatch.agent_id ?? null });
    if (verdict.status === 'fail') deliveryEvidence = verdict.evidence;
  } catch (error) {
    deliveryEvidence = `context-delivery check-error (${(error as Error).message})`;
  }
}
```

Gate (D4, corrected): `dispatch !== null && isHandoffSkill && ctx.effortEvidence?.kind === 'fork'` — `dispatch.agent_id` alone must not trigger it. Then: `verificationGatesFailed` requires `deliveryEvidence === null && ctx.skillFailure === undefined` added to the existing condition; `failureEvidence` becomes `deliveryEvidence ?? ctx.skillFailure ?? <existing chain>`; the killed-run branch records `deliveryEvidence ?? ctx.skillFailure ?? <killed text>`. In `posttool-failure-skill.ts`: `const evidence = classifySkillFailureText(extractFailureText(raw));` feed both branches; pass `skillFailure: evidence` on the no-agent `completeDispatch` call.

## 5. Do-not, reasons and exceptions

- Do not add a new hook event, a retry, or a rebuild-at-completion — locked out by design.
- Do not skip the check for positional skills or inline completions (`dispatch.agent_id` undefined covers both; positional skills carry no page lines).
- Do not widen `classifySkillFailureText` beyond the two conditional suffixes — criterion 5 allows naming only what the error text shows.
- Do not change existing test expectations except where an updated fixture or the new failure class demands it; cite the brief outcome as the source (the contract now requires the check).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

These exclusions exist because the design fixes the check's home, scope and failure handling; the exceptions are named per item.

## 6. Ordered steps

Advisory size: 3 files, under 20 turns.

1. Extend `subagent-stop-completion.test.ts` first (test-first): (a) forked handoff completion with a `persisted` prompt → `failure_evidence` `context-delivery persisted …`, no step commits, window closed; (b) same via a missing/unreadable `agent_transcript_path` → `context-delivery transcript-unreadable`; (c) PostToolUseFailure no-agent branch with `tool_response: { error: '<permission refusal text>' }` → evidence keeps the text and names `permissions.allow`; with `spawn ENOENT` → verbatim text, no suffix; (d) PostToolUseFailure on a claimed `meta-batch-slot-N` dispatch → `slot_dispatches` occupancy cleared and evidence kept (both branches if reachable: unbound releases on failure completion; bound releases on the completing SubagentStop); (e) held-stop drain path failure (stop held, then receipt drains → evidence recorded); (f) good paged transcript still progresses (criterion 1, covers existing fixtures end to end).
2. Implement the skill-completion and posttool-failure wiring.
3. Deliberate-break proof (criterion 7), then restore.
4. Run the changed tests below, all green.

## 7. Commands

```sh
export AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1
bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts
bun test ./.claude/hooks/tests/context-delivery.test.ts
bun run hooks:parity && bun run contracts:verify
bun run hooks:selftest
```

## 8. Done-when, evidence and report

All acceptance criteria pass including the deliberate-break red/green; `hooks:selftest` green from the unit worktree; commit on the detached HEAD as `feat(delivery-live-check): live delivery check in completion (U3)` with a `Test-Change:` trailer for `subagent-stop-completion.test.ts` naming the added cases and that no existing expectation changed. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
