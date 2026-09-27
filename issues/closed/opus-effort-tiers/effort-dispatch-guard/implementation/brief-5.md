# Brief 5: hook integration tests

## 1. Goal

Extend the real-hook fixture tests to prove blocks, evidence records, inline deferral, and slot release. Covers plan D9 and steps 22-26.

## 2. Numbered acceptance criteria

1. `pretool-skill.test.ts` runs the real hook on fixture payloads: exit 2 for env mismatch, lower cap fixture, below-floor transcript entry, and slot/worker mismatch; each appends a decision record with `decision: block`, reason, `slot_claimed: false`, and leaves no `SlotDispatch`. Matching pinned dispatch and non-framework skill exit 0.
2. `subagent-stop-completion.test.ts` appends exactly one evidence record per run and releases the slot in every case: verified fork, multi-block verified fork, effort mismatch, missing/lagging transcript as `unverified` with deferred progression, killed worker with no log, mismatch with passing ordinary gates, early-stop drain, TaskStop derived or `unverified`.
3. `posttool-skill.test.ts` proves inline deferral: PostToolUse stores `pending_inline_completions` instead of completing, multi round trip reconciles to `verified` with one `completeDispatch`, repeat reconcile does nothing, operator-prompt boundary closes, zero-entry is `no-model-request`, never-closed stays pending.
4. `slot-dispatch.test.ts` and `pretool-skill-baseline.json` slot cases use pinned fixtures and a running-version transcript, keeping `allowed_slot_dispatch_writes_record` green.
5. `hook-runtime-overhead.test.ts` and `enforcement-parity.test.ts` stay green.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/tests/pretool-skill.test.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/tests/subagent-stop-completion.test.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`
- Pattern to copy: spawn real hook with `CLAUDE_PROJECT_DIR` plus `TAMDOMA_TEST_SPEC_ROOT` on a temp root, as in `pretool-skill.test.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit only:

- `.claude/hooks/tests/pretool-skill.test.ts`
- `.claude/hooks/tests/subagent-stop-completion.test.ts`
- `.claude/hooks/tests/posttool-skill.test.ts`
- `.claude/hooks/tests/slot-dispatch.test.ts`
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`

Binding facts:

- Fixture skills carry their own `model: claude-opus-5-5` and `effort: medium` frontmatter so tests pass independent of `opus-effort-pins`.
- Pretool fixtures need `transcript_path` pointing at a fixture JSONL with an assistant entry holding the test `tool_use_id` at `version: 2.1.280`, except the below-floor case at `2.1.276` and the unknown case with no matching entry.
- Env override tests set `CLAUDE_CODE_EFFORT_LEVEL` in the spawned env only.
- Cap tests write a fixture `.claude/settings.local.json` with `maxEffortLevel` in the temp root only.
- Slot mismatch test uses a worker fixture pinned `low` against a slot pinned `medium`.
- Evidence assertions read `specPath("orchestrator","effort-evidence.jsonl")` under the temp spec root and parse one JSON line per run. Decision assertions read `effort-guard-decisions.jsonl` the same way.
- Slot release assertion: temp hook state has no `slot_dispatches` entry for the test session after each completion path.
- Baseline fixture: update only the slot cases around `allowed_slot_dispatch_writes_record` and `meta-batch-slot-1 → write-batch` to add pins and transcript; do not reformat the whole file.

## 5. Do-not, reasons and exceptions

- Do not mock the state layer. Reason: plan requires real temp hook-state files. Exception: none.
- Do not run hooks against the checkout cwd. Reason: destroys the worktree. Exception: none; always use temp roots with `TAMDOMA_TEST_SPEC_ROOT`.
- Do not edit source modules to make tests pass by weakening checks. Reason: tests prove the locked design. Exception: return a mismatch with the failing output and the smallest source correction.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no mocked state, no checkout-cwd hook runs, no weakening source edits, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Extend `pretool-skill.test.ts` block/allow cases first, watch new cases fail, then fix fixtures only. File plus AC1.
2. Extend `subagent-stop-completion.test.ts` completion paths. File plus AC2.
3. Extend `posttool-skill.test.ts` inline deferral cases. File plus AC3.
4. Update `slot-dispatch.test.ts` fixtures and baseline slot cases. Files plus AC4.
5. Run the five targeted test files plus overhead and parity. Advisory size: 5 files, under 20 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun test ./.claude/hooks/tests/pretool-skill.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts
bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts ./.claude/hooks/tests/enforcement-parity.test.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted output. List each new case name and its file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
