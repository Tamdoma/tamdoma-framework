# Brief 1 — W1U1: delete `.claude/browser-core/`, move replay specs, drop dead scripts

## 1. Goal

Remove the deleted upstream surface (plan D16): `.claude/browser-core/` (46 tracked files) goes, the two satellite replay Playwright specs move to `.claude/workflow/scripts/e2e/`, `browser-core:test*` scripts and `.gitignore:40-42` go, `test:e2e:satellite-*` scripts repoint to the moved specs.

## 2. Numbered acceptance criteria

1. `.claude/browser-core/` no longer exists; `git ls-files .claude/browser-core` returns nothing (46 files deleted with `git rm -r`).
2. `.claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs` and `satellite-update-replay.spec.mjs` exist as `git mv` renames; the live spec's import `'../../../skills/_shared/libraries/static-http.mjs'` is unchanged and resolves (same `.claude/` depth — verified).
3. `package.json` has no `browser-core:test` or `browser-core:test-render`; `test:e2e:satellite-live-replay` and `test:e2e:satellite-update-replay` run `playwright test .claude/workflow/scripts/e2e/<spec>` with the same `--trace=on --output` flags; `node -e "JSON.parse(...)"` parses.
4. `.gitignore` lines 40-42 (`.claude/browser-core/node_modules/`, `test-results/`, `playwright-report/`) are gone.
5. `git status` clean after commit; `git grep -n 'browser-core' package.json .gitignore` empty.
6. No new test needed — this is deletion + rename + config; evidence is the command outputs.

## 3. Read-first list

- `package.json:18-26` (scripts block), `.gitignore:38-44`
- `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs:18` (the static-http import)
- `find .claude/browser-core/tests -type f` — only `tests/e2e/*.spec.mjs` move; `tests/README.md`, `tests/helpers/`, `tests/integration/` delete with the tree.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- `git rm -r .claude/browser-core` (46 tracked files).
- `git mv .claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs .claude/workflow/scripts/e2e/` and same for update. Create the `e2e/` dir.
- Edit `package.json`: delete `"browser-core:test"` and `"browser-core:test-render"` lines; change the two `test:e2e:satellite-*` spec paths to `.claude/workflow/scripts/e2e/<name>.spec.mjs`. Keep surrounding scripts untouched.
- Edit `.gitignore`: remove the three `.claude/browser-core/` lines.

Interfaces: none exported. Downstream validators that read deleted files (`pack-registry.test.ts`, `browser-default-chain.ts`) are owned by wave-2 units — do not touch them.

## 5. Do-not, reasons and exceptions

- Do NOT touch `package.json` scripts other than the four named — wave-mates and other leafs' lines must not move.
- Do NOT edit the spec contents — the static-http import already resolves at the new location; any `browser-core` string inside would belong to W1U3 but these specs have none (verified).
- Do NOT create forwarding stubs, wrappers, or a compatibility `browser-core` path — forwarding is foreclosed by the design (5a).
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.
- Restating: only the delete/move/script edits above; no stubs, no extra edits, no content edits to specs; conflicts come back as a mismatch.

## 6. Ordered steps

1. `git mv` both specs into `.claude/workflow/scripts/e2e/` (mkdir first). (AC2)
2. `git rm -r .claude/browser-core`. (AC1)
3. Edit `package.json` scripts. (AC3) Parse-check with `node -e "JSON.parse(require('fs').readFileSync('package.json'))"`.
4. Edit `.gitignore`. (AC4)
5. Verify: `git ls-files .claude/browser-core | wc -l` = 0; `git grep -n 'browser-core' package.json .gitignore` empty; `node --check` both moved specs; `test -f .claude/skills/_shared/libraries/static-http.mjs` and the import resolves from the new path.
6. Commit as one commit. No test-file trailer needed unless a test file is edited (moved specs are renames — include `Test-Change: .claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs moved to .claude/workflow/scripts/e2e/ <git mv, content unchanged>` and same for update spec only if your commit registers them as changed test files; renames count as changes, include the trailer to be safe).

Advisory size: ~5 files/globs, under 25 turns.

## 7. Commands

Changed-test command (run it, it must pass):
```
AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a && bun run hooks:parity && bun run contracts:verify
```
Plus your own verification commands from step 5. Do not run `bun run hooks:selftest` — it is A's proof and expected red mid-wave (other units' validator files still reference the deleted tree).

## 8. Done-when, evidence and report

AC1-5 all hold with pasted outputs; commit ID returned. Worktree path: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/blepsis-link-u1` (created detached at HEAD; run `bun install --frozen-lockfile` there first).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
