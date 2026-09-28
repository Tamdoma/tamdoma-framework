# Brief 5: scratch runner, slot checker, checker tests, live run

## 1. Goal

Plan D10 plus leaf criteria 6 and 7: prove a slot invoked from a contrasting session still runs children at `claude-opus-5-5` / `medium`, with a checker that rejects bad evidence.

## 2. Numbered acceptance criteria

1. `run-slot-scratch.ts --consumer <dir>` spawns the scratch `claude -p` run and writes `.temp/opus-effort-pins/run-receipt.json` with the shape in section 4.
2. `check-slot-scratch-run.ts --receipt <path> --child <path>` reads the supplied child path directly, writes `.temp/opus-effort-pins/slot-scratch-run.json` with the shape in section 4, and exits 0 only when every child assistant entry shows `message.model` = `claude-opus-5-5` and `effort` = `medium`.
3. Checker fixture tests fail (non-zero) for: unrelated child transcript; zero assistant requests; assistant entry with no `effort`; receipt argv without contrasting `--model`/`--effort`. A passing fixture exits 0.
4. The live scratch run invokes `meta-batch-slot-1` from a `--model sonnet --effort high` session; the artifact shows `pass: true` with at least one assistant entry.
5. Changed-test command below passes.

## 3. Read-first list

- `issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` (read only: consumer layout, `TAMDOMA_CAPTURE_HOOK_STDIN=1` captures under `.temp/hook-capture/`, `claude -p` receipt shape)
- This brief's section 4 (binding shapes and rules)
- `.claude/skills/meta-batch-slot-1/SKILL.md` (the slot under test)
- `tsconfig.hooks.json` (new workflow scripts are typechecked; tests are excluded)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Grep target before designing the parser: find the hook-stdin capture writer (`captureHookStdin` or `hook-capture`) and the real capture file names for PreToolUse(Skill) and SubagentStop payloads.

## 4. Change list and needed interfaces

New files: `.claude/workflow/scripts/run-slot-scratch.ts`, `.claude/workflow/scripts/check-slot-scratch-run.ts`, `.claude/hooks/tests/check-slot-scratch-run.test.ts`. Nothing else changes.

Receipt `.temp/opus-effort-pins/run-receipt.json`: `{ argv: string[], cwd: string, session_id: string, slot: "meta-batch-slot-1", worker: string, handoff_path: string, tool_use_id: string, agent_id: string, child_transcript_path: string }`. The runner spawns `TAMDOMA_CAPTURE_HOOK_STDIN=1 claude -p --output-format json --model sonnet --effort high '<invoke meta-batch-slot-1 with a handoff naming test-live-batch>' --dangerously-skip-permissions` in the consumer dir, takes `session_id` from the JSON result, `tool_use_id` from the captured PreToolUse(Skill) payload, and `agent_id` plus `child_transcript_path` from the captured SubagentStop payload (`agent_id`, `agent_transcript_path`).

Checker CLI: `bun .claude/workflow/scripts/check-slot-scratch-run.ts --receipt <path> --child <path>`. It reads `--child` directly and requires it to equal `receipt.child_transcript_path`; every child entry `agentId` must equal `receipt.agent_id` and `sessionId` must equal `receipt.session_id` (`unrelated-child`); `argv` must contain `--model <m>` with m not `claude-opus-5-5` and `--effort <e>` with e not `medium` (`no-contrasting-session`); the child must have at least one assistant entry (`no-assistant-requests`); every assistant entry must carry `effort` (`effort-missing`) with `message.model` = `claude-opus-5-5` and `effort` = `medium` (`model-mismatch`/`effort-mismatch`). Export a pure `checkSlotScratchRun(receipt, child)` returning `{ pass, failure }` plus a CLI `main()` mapping failure to non-zero exit. Child transcript entries are JSONL objects; ground the field paths (`agentId`, `sessionId`, `message.model`, `effort`) in the precedent doc and real capture files, not guesses.

Artifact `.temp/opus-effort-pins/slot-scratch-run.json`: `{ receipt_path, argv, session_id, agent_id, slot: "meta-batch-slot-1", worker, child_transcript_path, host_version, assistant_entries: [{ model, effort, version }], pass: boolean, failure: string | null }`.

Consumer `.temp/opus-effort-pins-live/`: copy `.claude/` from the worktree, add fixture worker `.claude/skills/test-live-batch/SKILL.md` (`context: fork`, `agent: general-purpose`, `background: true`, `batch:` key, `claude-opus-5-5`/`medium`, reads handoff, writes `outputs.log_path`), plus a handoff naming it. `.temp/` is gitignored; never commit these paths.

## 5. Do-not, reasons and exceptions

- Do not guess the transcript or capture JSON schema. Ground every field path in the precedent doc or a real capture file. If reality diverges from section 4, stop and return a mismatch with the observed payload shape. Exception: a revised brief from B.
- Do not commit anything under `.temp/`. It is gitignored scratch. Exception: none.
- Do not touch hooks, slots, workers, pins, or the verifier. Exception: none.
- Do not derive the child path; the checker reads `--child` directly. Exception: none.
- Do not change scope. Return a mismatch with evidence instead. Exception: a revised brief from B authorizing that change.
- Reasons restated: parsing stays truthful, scratch stays uncommitted, ownership stays clean, scope stays locked unless B revises the brief.

## 6. Ordered steps

1. Read the precedent and locate the capture writer; record the real payload field names (criteria 1, 2).
2. Write the checker (pure function plus CLI), then the checker fixtures; run the targeted file red then green (criterion 3).
3. Write the runner (criterion 1).
4. Build the consumer, run the runner, run the checker against the receipt and the receipt's child path, confirm `pass: true` with at least one assistant entry (criterion 4).
5. Run the section 7 command (criterion 5).

Targeted file: `bun test --isolate ./.claude/hooks/tests/check-slot-scratch-run.test.ts` (note the `./` prefix).

Advisory size: about 3 files plus one live run, under 20 turns. The live `claude -p` call can take minutes; use a generous bash timeout.

## 7. Commands

Run from the worktree root:

`AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

plus the targeted test file in step 2 and the two scripts in step 4 for evidence only.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Paste the red/green runs, both script invocations with results, the artifact content (paths and IDs may be trimmed, keep `pass`, counts, and every `assistant_entries` model/effort pair), and the section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
