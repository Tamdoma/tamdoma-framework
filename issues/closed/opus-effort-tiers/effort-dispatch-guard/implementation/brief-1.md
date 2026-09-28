# Brief 1: pure guard infra plus unit tests

## 1. Goal

Create the pure guard rules, read-only settings reader, and transcript host lookup. Covers plan D1, D3, D4, D9 and steps 1-3, 18-19.

## 2. Numbered acceptance criteria

1. `effort-guard.ts` exports `EFFORT_ORDER`, `HOST_VERSION_FLOOR="2.1.280"`, `evaluateDispatch`, `classifyEvidence`, and a semver tuple comparator. Verified by `effort-guard.test.ts`.
2. `evaluateDispatch` blocks exactly these with the named reason: env override differs from pin, lowest readable cap below pin, running version below floor, running version unknown, model excluded by effective list, slot pin differs from worker pin, pin missing. Equal cap, higher cap, matching env, at-floor and above-floor versions, included model, and unreadable sources allow. Verified by literal-input unit tests.
3. `effort-settings.ts` reads `CLAUDE_CODE_EFFORT_LEVEL`, user/project/local settings, OS managed file plus `managed-settings.d/*.json`, and never writes. Unreadable sources always include `--settings`, server-managed, MDM, org cap. Verified by unit tests with temp dirs.
4. `transcript-host.ts` finds the running version as the `version` of the assistant entry whose `message.content` holds the given `tool_use_id`, filtered by `session_id`. Trailing versionless metadata ignored. Resumed-session older entries never substitute. Missing entry returns `unknown`. Verified by `transcript-host.test.ts` with fixture JSONL.
5. `bun run hooks:typecheck` passes for the new files.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/frontmatter-utils.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/paths.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/tests/skill-effort-pins.test.ts`
- Pattern to copy: pure module with literal-input `bun:test`, no fs inside `evaluateDispatch`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Create only:

- `.claude/hooks/infrastructure/effort-guard.ts`
- `.claude/hooks/infrastructure/effort-settings.ts`
- `.claude/hooks/infrastructure/transcript-host.ts`
- `.claude/hooks/tests/effort-guard.test.ts`
- `.claude/hooks/tests/transcript-host.test.ts`

Binding interfaces:

```ts
type GuardReason = "host-version-below-floor" | "host-version-unknown" | "effort-override-mismatch" | "effort-cap-below-pin" | "model-not-available" | "slot-worker-pin-mismatch" | "effort-pin-missing";
type EvaluateInput = { pin: { model: string; effort: string } | null; slotPin?: { model: string; effort: string } | null; envOverride: string | null; caps: Array<{ source: string; level: string }>; runningVersion: string | null; availableModels: { managed: string[] | null; user: string[] | null } };
type EvaluateResult = { allow: true } | { allow: false; reason: GuardReason; detail: string };
const EFFORT_ORDER = ["low","medium","high","xhigh","max"];
const HOST_VERSION_FLOOR = "2.1.280";
function compareVersions(a: string, b: string): number;
function evaluateDispatch(input: EvaluateInput): EvaluateResult;
function classifyEvidence(expected: { model: string; effort: string }, observed: { models: string[]; efforts: string[]; hookEffortLevel: string | null; hostVersions: string[]; complete: boolean; assistantMessages: number }): "verified" | "mismatch" | "unverified" | "no-model-request";
```

- Model allow: effective list includes pinned id or alias resolving to it. Managed list applies alone when present. No readable list allows.
- Effort compare uses index in `EFFORT_ORDER`. Lowest cap applies.
- Version compare uses numeric tuples, never string suffix.
- `transcript-host.ts`: `findRunningVersion(transcriptPath: string, sessionId: string, toolUseId: string, opts?: { waitMs?: number }): string | "unknown"`. Sync read with short poll up to 3000 ms. Only assistant entries with `sessionId` match and a `tool_use` block with matching `id` count.
- `effort-settings.ts`: `readEffortSettings(projectDir: string): { envOverride: string | null; caps: Array<{ source: string; level: string }>; availableModels: { managed: string[] | null; user: string[] | null }; unreadableSources: string[] }`. Managed paths: Linux `/etc/claude-code/managed-settings.json` plus `managed-settings.d/*.json`, macOS `/Library/Application Support/ClaudeCode/`, Windows `C:\Program Files\ClaudeCode\`. Missing files are skipped, not errors.

## 5. Do-not, reasons and exceptions

- Do not touch hook entrypoints, state, completion, CLIs, or checksums. Reason: later units own them and parallel edits collide. Exception: none.
- Do not write to any settings file. Reason: design forbids it. Exception: temp fixture files under `os.tmpdir()` in tests.
- Do not import the contracts-verify oracle. Reason: owned by `opus-effort-pins`. Exception: none.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction, wait for a revised brief.
- Restated: no entrypoint/state/CLI/checksum edits, no settings writes outside temp fixtures, no oracle import, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Write `effort-guard.test.ts` cases for criterion 2 first, watch them fail (no module). File plus AC2.
2. Implement `effort-guard.ts` to green. File plus AC1, AC2.
3. Write `transcript-host.test.ts` cases for criterion 4 first (trailing metadata, resumed old/new both directions, missing entry). File plus AC4.
4. Implement `transcript-host.ts` to green. File plus AC4.
5. Implement `effort-settings.ts` with temp-dir tests inline in `effort-guard.test.ts` or a small block in `transcript-host.test.ts`. File plus AC3.
6. Run typecheck and the two test files. Advisory size: 5 files, under 20 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-guard.test.ts ./.claude/hooks/tests/transcript-host.test.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted command output. Report the five files and why each changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
