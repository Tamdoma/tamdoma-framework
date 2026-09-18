# Brief 3: orchestrator-write BLOCK lists active windows + owning_route=none

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/forms-declaration-route`

## 1. Goal

The orchestrator-write BLOCK message lists the handoff paths of active declared-output windows and asserts no single owning route (plan D5, notes N1/N4). Then regenerate `.claude/hooks/checksums.json` as the last write to the hook tree (D7).

## 2. Numbered acceptance criteria

1. `hook-state-tracking.ts` exports `listDeclaredOutputWindowHandoffPaths(now: number = Date.now()): string[]` — live windows' `handoff_path` values, sorted; expired entries pruned via `pruneExpiredDeclaredOutputWindows` first (same discipline as `matchDeclaredOutputWindow`).
2. `hook-state.ts` re-exports `listDeclaredOutputWindowHandoffPaths` alongside `matchDeclaredOutputWindow`.
3. `formatBlockMessage` in `validate-orchestrator-work.ts` (:246-256) emits meta `{path, type, declared_output_windows: string[], owning_route: 'none'}` and returns exactly:
   `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=<p> type=<t> windows=<comma-joined|none> owning_route=none`
   `owning_route=none` is constant — the function only runs after `matchDeclaredOutputWindow` returned false.
4. `declared-output-window.test.ts`: the verbatim assertion at :407 is updated to the new message (`windows=none owning_route=none` for the no-window case), and a new case opens a window then blocks a different path, asserting the message contains the open handoff path and `owning_route=none`.
5. `bun test ./.claude/hooks/tests/declared-output-window.test.ts` passes (the `./` prefix is required — bare path is a name filter that runs zero tests).
6. `.claude/hooks/checksums.json` regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` AFTER all other hook-tree edits in this brief — it must be the last write.

## 3. Read-first list

- `.claude/hooks/validation/validate-orchestrator-work.ts` — `formatBlockMessage` (:246-256), `validateWritePath` (:296-315), existing `matchDeclaredOutputWindow` import (:44).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `openDeclaredOutputWindow`, `pruneExpiredDeclaredOutputWindows`, `matchDeclaredOutputWindow` (:24-90); add the new function next to them.
- `.claude/hooks/infrastructure/hook-state.ts` — facade export list (:72-90).
- `.claude/hooks/tests/declared-output-window.test.ts` — verbatim assertion (:400-430) and `openDeclaredOutputWindow` fixture usage (:385-400, :430-460).
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

```ts
// hook-state-tracking.ts — new export, beside matchDeclaredOutputWindow
export function listDeclaredOutputWindowHandoffPaths(now: number = Date.now()): string[] {
  const windows = readHookState(true).active_declared_output_windows || {};
  const expiredKeys: string[] = [];
  const paths: string[] = [];
  for (const [key, window] of Object.entries(windows)) {
    if (window.expires_at <= now) { expiredKeys.push(key); continue; }
    paths.push(window.handoff_path);
  }
  if (expiredKeys.length > 0) pruneExpiredDeclaredOutputWindows(expiredKeys, now);
  return paths.sort();
}
```

`formatBlockMessage(filePath, outputType)` gains the windows list internally (call the new function; no signature change needed at the call site). Meta: replace `declared_output_window: 'none-matched'` with `declared_output_windows: <paths>` and `owning_route: 'none'`. Message: append ` windows=${paths.length ? paths.join(',') : 'none'} owning_route=none`.

## 5. Do-not, reasons and exceptions

- Do NOT change `matchDeclaredOutputWindow`, `windowCoversPath`, or the allow path — only the block message and the new listing helper.
- Do NOT change the `[tamdoma][BLOCK][orchestrator-write]` prefix or `path=`/`type=` fields — parity fixtures match on BLOCKED semantics.
- Do NOT edit any other validator, test file, blueprint, or skill file — other units own those.
- Do NOT write anything under `issues/` in the worktree.
- Do NOT regenerate checksums before the last hook edit — stale checksums are a known failure mode (lesson 2026-09-13).
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions keep the diff to the message surface and its test; only a revised brief from B authorizes otherwise.

## 6. Ordered steps

1. Read the read-first files. (criteria 1-4)
2. Add `listDeclaredOutputWindowHandoffPaths` to `hook-state-tracking.ts`; re-export in `hook-state.ts`. (criteria 1-2)
3. Update `formatBlockMessage` per criterion 3. (criterion 3)
4. Update the :407 assertion and add the windows-listing case per criterion 4. (criterion 4)
5. Run `bun test ./.claude/hooks/tests/declared-output-window.test.ts`; paste results. (criterion 5)
6. Run the section-7 command; paste results.
7. Regenerate `.claude/hooks/checksums.json` last. (criterion 6)

Advisory size: 4 files, under 20 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`, plus `bun test ./.claude/hooks/tests/declared-output-window.test.ts` as the derived changed test.

## 8. Done-when, evidence and report

All six criteria hold; test output and section-7 output pasted; checksums regenerated last.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
