# Plan: window-caller-identity

Debate off (`debate: "no"`); synthesized directly from brief and locked design. No brief/design conflicts found.

## Decisions

- **D1 — Identity parsed once at the stdin boundary.** `HookStdinData` gains `agentId: string | null` and `agentType: string | null`, populated in `hookStdinData()` (`hook-logger.ts:137`) via the existing `firstString` helper over `raw.agent_id`/`raw.agentId` and `raw.agent_type`/`raw.agentType`; absent or empty resolves to `null`. Unlike `session_id`, a malformed agent field does not throw: unparseable identity degrades to `null` (main caller), which is fail-closed under D2.
- **D2 — Admission requires window AND non-empty agentId.** In `validateWritePath` (`validate-orchestrator-work.ts:296`), the skill-output branch admits only when `caller.agentId` is a non-empty string and `matchDeclaredOutputWindow(normalizedPath)` is true. Signature: `validateOrchestratorWork(toolName, toolInput, caller: WriteCaller = { agentId: null })`. The default keeps every existing caller compiling and means main session — fail-closed, no call-site churn beyond the new assertions.
- **D3 — Block message gains `caller=`.** `formatBlockMessage(filePath, type, caller)` emits `caller` in the meta and appends `caller=<main|agent_id>` before `owning_route=none` in the returned line: `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=<p> type=<t> windows=<list|none> caller=<main|agent_id> owning_route=none`. `caller.agentId ?? 'main'`.
- **D4 — `index.ts` threads identity and gains the capture wire.** `preWriteValidation(filePath, content, context)` extends its context param with `caller?: WriteCaller`; the stdin branch passes `{ caller: { agentId: stdinResult.data.agentId } }` into `validateOrchestratorWork('Write', { file_path: filePath }, caller)`. Manual argv invocation has no stdin, so caller defaults to main. Add `captureHookStdin('pretool-write', stdinResult.data.raw)` in the same stdin branch — permanent env-gated wire, same pattern as `pretool-skill.ts:38` (design's first option; no throwaway hook needed).
- **D5 — Live capture gates the rule (done-criterion 1).** Scratch consumer at `.temp/live-consumer/` (not shipped), modeled on `issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md`: `settings.json` registers `PreToolUse` `Write|Edit` → `bun <worktree>/.claude/hooks/index.ts` plus the Skill hooks from that consumer so a dispatch opens a window; one `context: fork` test skill writing inside its declared `deliverable_dir`; handoff fixture; `.spec/config.md` + copied schemas. Run `TAMDOMA_CAPTURE_HOOK_STDIN=1` under `claude -p` and interactive (tmux) `claude`; capture the forked worker's Write PreToolUse stdin and one main-session Write stdin per mode. **Halt gate:** if the worker Write stdin lacks `agent_id` in either mode, stop and report the captured shape; do not ship the rule. Strip `tool_input.content` and any business content; commit four fixtures under `.claude/hooks/tests/fixtures/window-caller-identity/` (`worker-print.json`, `worker-interactive.json`, `main-print.json`, `main-interactive.json`).
- **D6 — Tests extend `declared-output-window.test.ts`.** It already owns the window state harness (`openDeclaredOutputWindow`, `clearStateArtifacts`, `runWriteLane`). `runWriteLane` gains an optional `agentId` written into the stdin JSON; existing in-window allow assertions pass `agent_id`/`{ agentId: 'test-agent-1' }`; the baseline block-message assertion gains `caller=main`. New cases per done-criterion 4: worker inside window admitted; worker outside every window blocked with `caller=<id>`; main inside a live window blocked with `caller=main`; main with no window blocked; orchestrator-owned path (`.spec/orchestrator/state.md`) still allowed. Parse coverage: spawn `bun -e` piping each committed fixture through `readHookStdinJson`, asserting `agentId`/`agentType`/`sessionId` on the worker fixture and `null` identity on the main fixture.
- **D7 — Edit lane needs no separate work.** Edit routes through the same `preWriteValidation` → `validateOrchestratorWork('Write', ...)` coercion; the `runWriteLane('Edit', ...)` in-window cases carry `agent_id` the same way.
- **D8 — Checksums regenerate last.** After all hook-tree edits, run `bun .claude/hooks/scripts/generate-checksums.ts` as the final write (LESSONS.md 2026-09-13).
- **D9 — No dispatch-record matching.** Admission checks presence of `agent_id` only, never equality with the dispatch's bound id (carried lock: in `-p` mode the worker writes before the receipt binds). Window coverage, TTL, and completion hooks are untouched.

## Read-first

- `.claude/hooks/validation/validate-orchestrator-work.ts` — `validateWritePath` :296, `formatBlockMessage` :247, `validateOrchestratorWork` :322
- `.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData` :137, `firstString` :96
- `.claude/hooks/types/index.ts` — `HookStdinData` :15
- `.claude/hooks/index.ts` — `preWriteValidation` :131, stdin branch :200
- `.claude/hooks/posttool/dispatch-costs.ts` — `captureHookStdin` :15
- `.claude/hooks/pretool/pretool-skill.ts` — capture wiring precedent :38
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `matchDeclaredOutputWindow` :341, `listDeclaredOutputWindowHandoffPaths` :362
- `.claude/hooks/tests/declared-output-window.test.ts` — `runWriteLane` :177, verdict matrix
- `issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` — consumer layout and capture procedure
- `.claude/hooks/tests/fixtures/subagent-stop-completion/run-a-subagentstop.json` — real `agent_id`/`agent_type` shape
- `learnings/LESSONS.md`

## Interfaces

```ts
// types/index.ts
interface HookStdinData { /* existing */ agentId: string | null; agentType: string | null; }

// validate-orchestrator-work.ts
export interface WriteCaller { agentId: string | null }
function validateWritePath(filePath: string, caller: WriteCaller): OrchestratorWorkResult
function formatBlockMessage(filePath: string, outputType: string, caller: WriteCaller): string
export function validateOrchestratorWork(toolName: string, toolInput: ToolInput, caller?: WriteCaller): OrchestratorWorkResult

// index.ts
function preWriteValidation(filePath: string, content: string, context?: { previousState?: string; caller?: WriteCaller }): { allowed: boolean; results: any[] }
```

## Ordered checklist

1. `.claude/hooks/index.ts` — add `captureHookStdin('pretool-write', stdinResult.data.raw)`; extend `preWriteValidation` context with `caller` and pass it to `validateOrchestratorWork`. (Criteria 1, 3)
2. Live capture per D5 → four fixtures under `.claude/hooks/tests/fixtures/window-caller-identity/`; halt on missing `agent_id`. (Criterion 1)
3. `.claude/hooks/types/index.ts` + `.claude/hooks/infrastructure/hook-logger.ts` — `agentId`/`agentType` fields. (Criterion 2)
4. `.claude/hooks/validation/validate-orchestrator-work.ts` — `WriteCaller`, admission rule, `caller=` in message; update the header comment's "never caller identity" line to state admission requires a non-empty `agent_id`. (Criterion 3)
5. `.claude/hooks/tests/declared-output-window.test.ts` — `runWriteLane` agentId option, updated assertions, new verdict cases, fixture parse test. (Criterion 4)
6. `bun .claude/hooks/scripts/generate-checksums.ts` — last write to the hook tree.
7. `bun run hooks:parity && bun run contracts:verify`. (Criterion 5)

## Verification

- `bun test ./.claude/hooks/tests/declared-output-window.test.ts` (`./` prefix required, LESSONS.md 2026-09-13)
- `bun run hooks:typecheck`
- `bun run hooks:parity && bun run contracts:verify`
- Fixtures committed and show `agent_id` on worker Write stdin, absent on main stdin, both modes.

## Operator actions

None. The design names no credentials; `TAMDOMA_CAPTURE_HOOK_STDIN` is a debug flag, not a secret.

## Implementation notes

2026-09-19:
- `live-run.md` capture evidence is an issue artifact: written under the leaf folder in the registered checkout, never the worktree `issues/` tree (LESSONS.md 2026-09-13 leaf-artifacts-authoritative-checkout).
- The `captureHookStdin('pretool-write', ...)` call sits in the `index.ts` stdin branch immediately after the `stdinResult.ok` check, before toolName routing, matching `pretool-skill.ts:38`.
- `caller.agentId || 'main'` renders the message field, so a direct `{ agentId: '' }` caller also reports `main`.
