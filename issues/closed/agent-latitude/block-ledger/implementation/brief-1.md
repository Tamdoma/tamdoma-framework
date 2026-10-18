# Brief 1: U1 ledger writer and test-run marker

## 1. Goal
Add the one ledger writer that hooks and contracts-verify share (plan D1, D2 resolution half, D9). Wave 1, no prerequisite. U2 (hook block sites) and U3 (contracts-verify) import it next.

## 2. Acceptance criteria
1. `.claude/hooks/infrastructure/block-ledger.ts` exists and exports exactly the interface in section 4.
2. `appendLedgerLine(root, entry)` appends one JSON line to `<git common dir of root>/tamdoma-blocks.jsonl`, with `ts` (ISO-8601, `new Date().toISOString()`) and `test_run` (`process.env.TAMDOMA_TEST_RUN` or null, empty string counts as null) added to the entry fields.
3. The common dir is resolved with `git -C <root> rev-parse --path-format=absolute --git-common-dir`, once per process per root (a module-level `Map<string, ...>` cache).
4. It never throws. A root outside git, a failing `git` call or a failing append returns `{ ok: false, path, error }`, where `path` is null if resolution failed and `error` carries the underlying message (for an append to a directory it must contain `EISDIR`, which `fs.appendFileSync`'s error message does).
5. `.claude/hooks/tests/harness/spec-sandbox-preload.ts` sets `process.env.TAMDOMA_TEST_RUN ??= 'bun-test';` so every `bun test` process and its children mark their lines.
6. `bun run hooks:typecheck` passes.

The planned tests in `.claude/hooks/tests/block-ledger.test.ts` need U2 and U3 too, so they stay red after this unit. Do not run or edit them.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/infrastructure/hook-logger.ts` (style of small infrastructure modules)
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`
- `.claude/hooks/tests/block-ledger.test.ts` (read only, to see the line shape the tests read back)

## 4. Change list and interfaces
New file `.claude/hooks/infrastructure/block-ledger.ts`:
```ts
export const LEDGER_FILE = 'tamdoma-blocks.jsonl';
export const TEST_RUN_ENV = 'TAMDOMA_TEST_RUN';
export interface HookBlockRecord {
  rule: string; code: string;
  skill: string | null; session: string | null; attempt: string | null;
  file: string | null; diagnostic: string;
}
export type LedgerEntry =
  | ({ source: 'hook' } & HookBlockRecord)
  | { source: 'contracts-verify'; kind: string; file: string | null; sha: string };
export type LedgerWrite = { ok: true; path: string } | { ok: false; path: string | null; error: string };
export function appendLedgerLine(root: string, entry: LedgerEntry): LedgerWrite;
```
Line written: `JSON.stringify({ ts, ...entry, test_run }) + '\n'`.
Use `spawnSync('git', [...], { encoding: 'utf8' })` from `child_process`; a non-zero status is a failure with stderr in `error`. Import nothing from `paths.ts` (import cycle, plan D2).

Edit `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: one line, `process.env.TAMDOMA_TEST_RUN ??= 'bun-test';`, near the top after the imports. This is test harness, not a test case, and is owned by this unit in the plan.

Owned paths: the two files above. No shared test resource. Lands before U2 and U3.

## 5. Do-not, reasons and exceptions
- Do not edit any `*.test.ts` file. Planned tests are locked. Exception: none for workers. A wrong planned test is a mismatch returned to A.
- Do not add a reader, rotation or locking. Nothing reads the ledger (design). Exception: none.
- Do not throw from `appendLedgerLine`. Callers must still refuse on failure (plan D5). Exception: none.
- Do not touch hook block sites or contracts-verify. They belong to U2 and U3. Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing the interface. Exception: a revised brief from A.

Reasons restated: locked tests, no ledger reader by design, a throwing writer would turn a block into a crash, and other units own the call sites. Exceptions only through a revised brief from A.

## 6. Ordered steps
1. Write `block-ledger.ts` (criteria 1 to 4).
2. Add the preload line (criterion 5).
3. Run typecheck (criterion 6). Commit both files with message `feat(block-ledger): common-dir ledger writer and test-run marker`.

Advisory size: 2 files, under 10 turns.

## 7. Commands
Run `bun install --frozen-lockfile --backend=copyfile` once in your worktree first.
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when and report
Criteria 1 to 6 met, one commit, typecheck log cited by its `check u1-typecheck: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
