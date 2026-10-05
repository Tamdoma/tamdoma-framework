# Brief 2 (U2): paged prompts in fork transcript fixtures

Leaf `delivery-live-check`, plan decision D7. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/delivery-live-check-u2` (detached at 35c323d87, the lane HEAD after U1 landed — note U1's `context-delivery.ts` is already present but nothing imports it yet).

## 1. Goal

Make every fork transcript fixture that reaches `completeDispatch` carry a first `user` entry whose content is a valid ten-fingerprint paged prompt, so the new delivery check (landing in the next unit) sees contract-correct input. No behavior changes today: this commit must keep the whole suite green without the check.

## 2. Acceptance criteria

1. New shared helper `.claude/hooks/tests/harness/paged-prompt.ts` exports `pagedPrompt(buildText?: string): string` (builds via the real `paginate` from `../../skills/_shared/scripts/context-pages`, joins pages with `\n`, wraps with a short prefix line and suffix line mimicking SKILL.md frontmatter/body placement) and `forkPromptEntry(agentId: string, sessionId: string, buildText?: string): Record<string, unknown>` (a `type: 'user'`, `isSidechain: true`, `agentId`, `sessionId`, `message: { role: 'user', content: <prompt string> }` entry).
2. Every fork transcript written for a dispatch that completes through `completeDispatch` (SubagentStop or held-stop drain) has the prompt entry as its first line. Update: `subagent-stop-completion.test.ts` `writeForkTranscript` (:303, so `writeVerifiedForkTranscript` inherits it), `session-lease-replay.test.ts` `writeVerifiedForkTranscript` (:288), `phase-advance-replays.test.ts` `forkTranscript` (:1747).
3. Audit and fix or document: `satellite-live-replay-batch-phase.test.ts` (:220 — its `agent_transcript_path: '/tmp/agent-1.jsonl'` points at a nonexistent file; determine whether that path reaches `completeDispatch` in the replay and either write a real paged transcript under the test temp dir or record why it cannot reach the check), `effort-evidence.test.ts` (:334, :571 — verify these never call `completeDispatch`; leave untouched and say so), `check-batch-lane-trace.test.ts` and `check-slot-scratch-run.test.ts` (audit whether they drive SubagentStop into `completeDispatch`; fix or document).
4. All updated test files still pass — the check does not exist yet, so green proves the prompt fixtures are inert additions.

## 3. Read-first list

- `plan.md` D7 (binding audit list).
- `.claude/skills/_shared/scripts/context-pages.ts` — `paginate` (tests may import it directly; precedent `context-pages.test.ts:31`, `context-page-cli.test.ts:7`).
- `.claude/hooks/tests/harness/` — existing helper home (run-hook.ts, state-fixtures.ts); put the new helper there.
- `.claude/hooks/tests/subagent-stop-completion.test.ts:303-323` — the writer to extend.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` tests `2b/2c/2d` (:420-495) — the forked flows the transcripts feed.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/harness/paged-prompt.ts` (new), `subagent-stop-completion.test.ts`, `session-lease-replay.test.ts`, `phase-advance-replays.test.ts`, `satellite-live-replay-batch-phase.test.ts` (audit; edit only if its path reaches `completeDispatch`). Must land first: none (the checker module landed in U1 but is not imported here). Shared test resource: none. Consumed by: U3's new tests reuse `forkPromptEntry`.

## 5. Do-not, reasons and exceptions

- Do not change any assertion, dispatch flow, or evidence expectation — these are fixture updates only; the check does not exist yet so nothing should move.
- Do not delete or rewrite existing transcript builders; prepend the entry.
- Do not touch `skill-completion.ts` or `posttool-failure-skill.ts` — U3's surface.
- Do not make the helper depend on the new checker module — it must build prompts from `paginate` alone, so fixture construction cannot share a bug with the checker.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

These exclusions exist because this unit must be a pure fixture commit that cannot change behavior; the exceptions are named per item.

## 6. Ordered steps

Advisory size: about 5 files, under 20 turns.

1. Write `harness/paged-prompt.ts`.
2. Update the three writers (prepend one prompt line).
3. Audit the four listed files; fix only paths proven to reach `completeDispatch`.
4. Run the changed tests below and confirm all green.

## 7. Commands

```sh
export AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1
bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts
bun test ./.claude/hooks/tests/session-lease-replay.test.ts
bun test ./.claude/hooks/tests/phase-advance-replays.test.ts
bun test ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts
bun test ./.claude/hooks/tests/effort-evidence.test.ts
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All changed/audited test files pass unchanged; commit on the detached HEAD as `test(delivery-live-check): paged prompts in fork fixtures (U2)` with a `Test-Change:` trailer per existing test file changed, naming what was added and that no existing expectation changed (harness helper is a new file, no trailer). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
