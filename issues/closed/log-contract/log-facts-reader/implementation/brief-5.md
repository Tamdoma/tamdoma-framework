# Brief 5 (U5): live-proof driver and replay check

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/log-facts-reader-u5`

## 1. Goal

Write the done-criterion-7 machinery (plan D10, N4): a driver `.claude/workflow/scripts/run-log-facts-proof.ts` that rebuilds the trusted consumer, dispatches `test-context-probe-batch` through sonnet slot `meta-batch-slot-6` with `launchSkillSession(skipPermissions: false)`, and records evidence; a replay test `.claude/workflow/scripts/check-log-facts-proof.test.ts` that re-verifies recorded evidence without rerunning Claude Code. A runs the live driver after all leaf commits land — you write and dry-verify the code paths only.

## 2. Numbered acceptance criteria

1. `run-log-facts-proof.ts` (bun entrypoint, executable shebang): calls `createAcceptanceConsumer()` from `lib/context-acceptance-consumer.ts` (throws on dirty source tree — A runs it on the committed lane HEAD), writes a one-unit batch handoff under the consumer at `.temp/log-facts-proof/handoffs/proof-1.json` shaped like `slotHandoff()` in `run-context-acceptance.ts:255-268` (`$schema: handoff-v1`, `id`, `skill: 'test-context-probe-batch'`, `mode: 'direct'`, `inputs: {}`, `outputs: {log_path: '.temp/log-facts-proof/logs/2026-MM-DD-batch.md', deliverable_dir: '.temp/log-facts-proof/deliverables'}`, `work.items: [{unit_id: 'unit-1', unit_type: 'probe_unit'}]`, `user_confirmation: {proceed: true}` — log filename must carry the `YYYY-MM-DD-` prefix).
2. The driver launches `launchSkillSession({consumer: CONSUMER_ROOT, prompt, model: 'claude-sonnet-5-5', effort: 'low', skipPermissions: false})` where `prompt` is `'Invoke the Skill tool with skill "meta-batch-slot-6" and args ".temp/log-facts-proof/handoffs/proof-1.json". Then stop.'`
3. After the session, the driver locates the worker's log (the handoff's `outputs.log_path` under the consumer), runs `readLogFacts`/`parseLogFacts` on it with context built by `contextFromHandoff(handoff, 'test-context-probe-batch')` imported from the leaf's `.claude/hooks/infrastructure/log-facts.ts`, and asserts coverage + `units[0].unit_id === 'unit-1'` with `result === 'done'` — failure exits 1 naming what was recorded instead.
4. Evidence written to `<consumer>/.temp/log-facts-proof/evidence/`: `evidence.json` carrying `{argv, cwd, claude_version (from child transcript `version`), session_id, started_at/finished_at UTC, wall_seconds, dispatch: {skill, agent_id, tool_use_id, child_transcript_path}, log_path, log_sha256, facts (the parsed LogFacts), model: 'claude-sonnet-5-5', effort: 'medium' (the slot's pin), date}` plus a copy of the recorded log bytes (`log.md`) and the child transcript basename copy.
5. `check-log-facts-proof.test.ts` replays an evidence dir: verifies schema fields, `checkChildTier(record, transcript, {model: 'claude-sonnet-5-5', effort: 'medium'})` passes, the recorded `log_sha256` matches `log.md`, and `parseLogFacts(logBytes, contextFromHandoff(recordedHandoff, 'test-context-probe-batch'))` re-derives identical `facts`. Use a fixture evidence dir committed under `.claude/workflow/scripts/fixtures/log-facts-proof/` — build it with a synthetic child-transcript JSONL (the `launcher-proof` shape: entries with `type: 'assistant'`, `agentId`, `sessionId`, `version`, `effort: 'medium'`, `message.model: 'claude-sonnet-5-5'`) and a valid facts log.
6. `bun test ./.claude/workflow/scripts/check-log-facts-proof.test.ts` passes. `bun run hooks:typecheck` clean.
7. The driver's dry parts are verified: `--dry-run` flag prints the handoff and argv without launching (document it in the file header). Do NOT run a live `claude` session yourself.

## 3. Read-first list

- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `SkillLaunch`, `SessionRecord`, `checkChildTier`, `TranscriptEntry`)
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`, trust check)
- `.claude/workflow/scripts/run-context-acceptance.ts:255-268` (batch handoff shape), `:919-1010` (batch-slot scenario), `launchCase` at :1062 (skipPermissions usage)
- `.claude/workflow/scripts/check-context-acceptance.ts` head 60 (evidence schema + replay check conventions)
- `issues/chart/verifier-boundaries/slots/launcher-proof-2.1.292.md` at `/home/ivan/Work/infra/tamdoma/framework/` (the recorded argv shape, section "Command")
- `.claude/hooks/infrastructure/log-facts.ts` (`parseLogFacts`, `contextFromHandoff`; if absent, wait for A)
- `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe-batch/SKILL.md` (worker the proof dispatches; `batch.parent: test-context-probe`, `units: {probe_unit: scratch/pad}`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Two new files plus one fixture dir:

- `.claude/workflow/scripts/run-log-facts-proof.ts` — entrypoint; imports `createAcceptanceConsumer`, `CONSUMER_ROOT` from `./lib/context-acceptance-consumer`, `launchSkillSession`, `checkChildTier`-types from `./lib/session-trace`, `parseLogFacts`, `contextFromHandoff` from `../../hooks/infrastructure/log-facts`. `--dry-run` prints handoff + argv and exits 0.
- `.claude/workflow/scripts/check-log-facts-proof.test.ts` — replays `fixtures/log-facts-proof/` by default, `--evidence-dir` override for a live run's output.
- `.claude/workflow/scripts/fixtures/log-facts-proof/` — `evidence.json`, `log.md`, `child.jsonl`, `handoff.json` (the recorded handoff so the check can rebuild context deterministically).

The driver must not write inside the leaf's `.claude` tree — evidence lands under the consumer's `.temp/log-facts-proof/` and the run report in A's artifacts.

## 5. Do-not, reasons and exceptions

- Do NOT launch `claude` — no live model calls; A runs the driver on the committed tree.
- Do NOT touch `context-acceptance-consumer.ts`, `session-trace.ts`, `run-context-acceptance.ts` or any hook file — reuse as-is; a missing seam is a mismatch return.
- Do NOT write into `issues/` or the consumer's `.spec` state.
- Do NOT pin the proof to a specific Claude Code version — record `version` from the transcript; the 2.1.292 launch mode is proven upstream.
- Do NOT add the run to `package.json` scripts or checks — A wires nothing; the command line is the interface.

Reasons restated: the live call is A's proof step; your deliverable is correct machinery plus a replayable evidence schema.

## 6. Ordered steps

1. `check-log-facts-proof.test.ts` with committed fixture evidence (fails until driver+fixture exist — record fail-first).
2. `run-log-facts-proof.ts` per criteria 1-4 and `--dry-run`.
3. Fixture evidence under `fixtures/log-facts-proof/` — fabricate deterministically (fixed session/agent ids, one assistant entry with effort `medium`, model `claude-sonnet-5-5`, a `log.md` with valid facts frontmatter for `skill: test-context-probe-batch`, `units: [{unit_id: unit-1, result: done, outputs: [...]}]`, `coverage: complete`, `result: DONE`, `status: success`).
4. `bun test ./.claude/workflow/scripts/check-log-facts-proof.test.ts`, `bun run hooks:typecheck`, `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`.
5. Commit: `log-facts-reader U5: live-proof driver and evidence replay check`. New test file only — no trailer.

Advisory size: ~4 files, under 25 turns.

## 7. Commands

```
bun test ./.claude/workflow/scripts/check-log-facts-proof.test.ts
bun run hooks:typecheck
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify
bun .claude/workflow/scripts/run-log-facts-proof.ts --dry-run   # only after A confirms leaf HEAD carries the landed units; prints handoff+argv, exits 0
```

`bun install --frozen-lockfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
