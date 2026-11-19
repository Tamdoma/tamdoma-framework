# Worker brief: schema-producer-gate installed-consumer skip (plan U2, D2–D4)

## 1. Goal

In `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, give the gate an installed-consumer skip (plan D2–D4, brief item 2). A consumer repo holds no framework objects, so its `origin/HEAD` is a meaningless base; the updater's marker `.claude/installed-release` is the installed signal.

## 2. Numbered acceptance criteria

1. With no `--base`, `AKROGON_BASE` empty/absent/blank, and `.claude/installed-release` a regular file: exit 0 and one JSON object on stdout `{skipped: true, reason: <string containing ".claude/installed-release">, unbumped_paths: []}`. This check runs before `origin/HEAD` is looked up. The marker's content is never read (empty or malformed marker cannot crash).
2. Malformed arguments stay `UsageError` exit 1 even with the marker present (arg validation first, unchanged). A marker that is not a regular file (directory, symlink-to-missing) leaves today's resolution untouched: `--base` → `AKROGON_BASE` → `origin/HEAD` → `UsageError`.
3. `--base` and non-blank `AKROGON_BASE` beat the marker: an unbumped schema change still exits 1 `SchemaVersionBumpRequired`.
4. The planned tests already on the branch pass unchanged: `bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` prints all 28 `*-ok` lines including `schema-gate-marker-skip-no-base`, `schema-gate-marker-skip-origin-head`, `schema-gate-marker-skip-blank-env`, `schema-gate-marker-malformed`, `schema-gate-marker-directory`, `schema-gate-marker-flag-base`, `schema-gate-marker-env-base`, plus `bun test --isolate ./.claude/hooks/tests/verify-history-free.test.ts` (its gate legs use the real gate through symlinks).

The tests are already committed (`b3e30d14b`); a worker writes and edits no test. A planned test that stays red once the code is correct is a mismatch.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — the whole file; `resolveBase` (lines ~172-189) and `import.meta.main` (~195-225) are the edit sites.
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` — `runGate` env discipline and the new marker cases for exact expectations.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- Updater interface (read only, never imported into the gate's hot path): `MARKER_PATH = ".claude/installed-release"` in `scripts/run-factory-update.ts:15`.

## 4. Change list and needed interfaces

One file: `schema-producer-gate.ts`.

- Import `lstatSync` from `node:fs` (alongside `readFileSync`).
- Add after `BaseSelection` (near line 37):

```ts
// The updater's marker. A consumer whose snapshot carry installed-release
// holds no producer refs, so without an explicit base the gate skips.
type BaseResolution =
  | { readonly kind: "base"; readonly base: BaseSelection }
  | { readonly kind: "skip"; readonly reason: string };

const INSTALLED_RELEASE_MARKER = ".claude/installed-release";
```

- New helper before `resolveBase`:

```ts
const installedConsumer = (cwd: string): boolean => {
  try {
    return lstatSync(resolve(cwd, INSTALLED_RELEASE_MARKER)).isFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
};
```

- `resolveBase` returns `BaseResolution` and gains the marker check after the trimmed `AKROGON_BASE` lookup and before `hasOriginHead(cwd)`:

```ts
  if (installedConsumer(cwd)) {
    return { kind: "skip", reason: "installed consumer: " + INSTALLED_RELEASE_MARKER + " is a regular file and no base was supplied" };
  }
```

Each existing return wraps as `{ kind: "base", base: <old value> }`; the `UsageError` throws are unchanged.

- `import.meta.main`: branch on `resolution.kind === "skip"` → `process.stdout.write` the skip JSON (`{skipped: true, reason, unbumped_paths: []}`, `JSON.stringify(..., null, 2)` + `\n`); on `"base"` run `runProducerGate(process.cwd(), { base: resolution.base })` inside the existing try, everything else unchanged.

No other file. Owned paths: `schema-producer-gate.ts` only. Shared test resource: none. Prereqs: none. Worktree creation commit: `b3e30d14b` (leaf HEAD at wave start).

## 5. Do-not, reasons and exceptions

- Do not change `runProducerGate`, `captureProducerSnapshot`, `hasOriginHead`, `USAGE`, or the error JSON — behavior outside the skip is pinned by the 21 pre-existing fixture cases.
- Do not read the marker's content — the design locks content-blindness; `lstatSync` only.
- Do not use `existsSync`/`statSync` — they follow symlinks; `lstatSync` is what makes a symlinked marker count as "not a regular file" per the locked design.
- Do not broaden the skip (never trigger on the marker's *absence* of content, never skip when any base source is supplied).
- Do not edit any test. A red planned test after correct code is a mismatch returned to A with evidence.
- Never run `git stash`; shared across all worktrees. To set work aside: WIP-commit it, then before returning `git reset --soft b3e30d14b` and make the unit's one returned commit so A's cherry-pick carries all the work.
- Exception to every do-not: a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `schema-producer-gate.ts` fully (criteria 1–3).
2. Apply the section-4 edit (criteria 1–3). ~35 added lines, one file.
3. `bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` — all 28 `*-ok` lines (criterion 4).
4. `bun test --isolate ./.claude/hooks/tests/verify-history-free.test.ts` — 2 pass (criterion 4; ~35 s, sets a consumer scratch; its suite leg already passes at base, the gate legs turn green here).
5. Commit the single file on the detached HEAD with message `feat(verify-history-free): installed-consumer marker skip in schema-producer-gate` (no Test-Change trailer — no test file touched).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`
- `bun test --isolate ./.claude/hooks/tests/verify-history-free.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 28 fixture `*-ok` lines print; consumer test shows `2 pass 0 fail`; commit id of the single-file commit returned with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
