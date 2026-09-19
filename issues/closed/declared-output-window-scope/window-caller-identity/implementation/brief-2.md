# Brief 2: Caller identity parsing, admission rule, and tests

## 1. Goal

Parse `agent_id`/`agent_type` into typed nullable `HookStdinData` fields, admit a skill-output Write only when a live declared-output window covers the path AND the caller carries a non-empty `agentId`, and extend the block message with `caller=`. Plan decisions D1, D2, D3, D6, D7, D8, D9. Brief-1 already landed the `captureHookStdin` wire in `index.ts` and the four fixtures under `.claude/hooks/tests/fixtures/window-caller-identity/`.

## 2. Numbered acceptance criteria

1. `HookStdinData` has `agentId: string | null` and `agentType: string | null`; `hookStdinData()` populates them via `firstString` over `raw.agent_id`/`raw.agentId` and `raw.agent_type`/`raw.agentType`; absent or empty → `null`; malformed does not throw.
2. `validateOrchestratorWork(toolName, toolInput, caller?: WriteCaller)` with `WriteCaller = { agentId: string | null }`, default `{ agentId: null }`. A skill-output Write is admitted only when `caller.agentId` is a non-empty string AND `matchDeclaredOutputWindow(normalizedPath)` is true. Every block message includes `caller=<main|agent_id>` and `windows=<list|none>`; `caller.agentId || 'main'` renders the field.
3. `index.ts` stdin branch passes `{ caller: { agentId: stdinResult.data.agentId } }` through `preWriteValidation`'s context into `validateOrchestratorWork`; manual argv invocation defaults to main.
4. `.claude/hooks/tests/declared-output-window.test.ts` covers: worker write with agentId inside window admitted; worker write outside every window blocked with `caller=<id>` in the message; main-session write inside a live window blocked with `caller=main`; main-session write with no window blocked; orchestrator-owned path (`.spec/orchestrator/state.md`) still allowed. Existing in-window allow assertions pass an agentId; the baseline block-message assertion gains `caller=main`.
5. A parse test spawns `bun -e` piping `worker-print.json` and `main-print.json` through `readHookStdinJson`, asserting `agentId`/`agentType`/`sessionId` on the worker fixture and `agentId === null` on the main fixture.
6. `bun .claude/hooks/scripts/generate-checksums.ts` runs as the last write to the hook tree.

## 3. Read-first list

- `.claude/hooks/validation/validate-orchestrator-work.ts` — `validateWritePath` :296, `formatBlockMessage` :247, `validateOrchestratorWork` :322, header comment :24
- `.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData` :137, `firstString` :96
- `.claude/hooks/types/index.ts` — `HookStdinData` :15
- `.claude/hooks/index.ts` — `preWriteValidation` :131, stdin branch :200 (brief-1's capture call is already there)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `matchDeclaredOutputWindow` :341
- `.claude/hooks/tests/declared-output-window.test.ts` — `runWriteLane` :177, `authority()` helper, verdict matrix
- `.claude/hooks/tests/fixtures/window-caller-identity/` — brief-1's four fixtures
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

```ts
// types/index.ts — extend HookStdinData
agentId: string | null;
agentType: string | null;

// hook-logger.ts hookStdinData() — add to the returned object
agentId: firstString([data.agent_id, data.agentId]) || null,
agentType: firstString([data.agent_type, data.agentType]) || null,

// validate-orchestrator-work.ts
export interface WriteCaller { agentId: string | null }
function validateWritePath(filePath: string, caller: WriteCaller): OrchestratorWorkResult
function formatBlockMessage(filePath: string, outputType: string, caller: WriteCaller): string
export function validateOrchestratorWork(toolName: string, toolInput: ToolInput, caller: WriteCaller = { agentId: null }): OrchestratorWorkResult
```

- `validateWritePath`: in the `skillCheck.blocked` branch, admit only when `caller.agentId` is a non-empty string AND `matchDeclaredOutputWindow(...)`; otherwise `formatBlockMessage(filePath, skillCheck.type!, caller)`.
- `formatBlockMessage`: add `caller: caller.agentId || 'main'` to the emit meta and `caller=${caller.agentId || 'main'}` in the returned line before `owning_route=none`.
- Header comment: replace "This is path-scoped authority, never caller identity." with a line stating admission requires a live window AND a non-empty `agent_id`.
- `index.ts`: `preWriteValidation` context gains `caller?: WriteCaller`; pass `context.caller` to `validateOrchestratorWork`; stdin branch calls `preWriteValidation(filePath, content, { caller: { agentId: stdinResult.data.agentId } })`. Import the `WriteCaller` type.
- `declared-output-window.test.ts`: `runWriteLane(toolName, filePath, agentId?)` adds `agent_id` to the stdin JSON when provided; update existing in-window allow calls to pass `'test-agent-1'` (or `{ agentId: 'test-agent-1' }` for direct `validateOrchestratorWork` calls); update the baseline block-message expectation to include `caller=main`; add the criterion-4 cases and the criterion-5 parse test.
- `checksums.json`: regenerate last.

## 5. Do-not, reasons and exceptions

- Do not match `agent_id` against dispatch records — plan D9: in `-p` mode the worker writes before the receipt binds; presence is the whole rule.
- Do not change `declared-output-window.ts`, `windowCoversPath`, TTL, completion hooks, or Bash guard allow-lists — locked exclusions.
- Do not make `caller` a required parameter — the default `{ agentId: null }` keeps existing callers compiling and means main (fail-closed).
- Do not throw on malformed `agent_id` — degrade to `null` (main), which is fail-closed; a throw would crash the hook on unexpected host shapes.
- Do not touch the canonical-log carve-out in `decideSkillOutputPath` — it returns before the window check and stays caller-independent.
- Do not commit — B commits after this unit.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions keep the diff inside the locked design; the only exception is a revised brief.

## 6. Ordered steps

1. Write the failing tests first in `declared-output-window.test.ts` (criteria 4, 5): worker-inside-window allowed, worker-outside blocked with `caller=`, main-inside-window blocked with `caller=main`, main-no-window blocked, orchestrator-owned allowed, fixture parse test. Run `bun test ./.claude/hooks/tests/declared-output-window.test.ts` — new cases red.
2. `types/index.ts` + `hook-logger.ts` (criterion 1).
3. `validate-orchestrator-work.ts` (criterion 2): `WriteCaller`, admission rule, `caller=` in meta and message, header comment line.
4. `index.ts` (criterion 3): context `caller`, stdin branch threading.
5. Update existing assertions (criterion 4): `runWriteLane` agentId option; in-window allows pass an id; baseline message gains `caller=main`. Run the file — green.
6. `bun .claude/hooks/scripts/generate-checksums.ts` (criterion 6) — last write.
7. Run the section-7 command plus `bun run hooks:typecheck`; paste results.

Advisory size: about 6 files, under 40 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/window-caller-identity && AKROGON_BASE=2eb1853642f01131b633efaa1c8d46a9b0d9360c bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when: all criteria green with pasted `bun test ./.claude/hooks/tests/declared-output-window.test.ts`, `bun run hooks:typecheck`, and section-7 output; checksums regenerated after the last hook edit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
