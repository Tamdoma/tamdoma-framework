# Sub-brief 4 — list-crawl check.fix F1: resolve the --list path once

## 1. Goal

Repair review finding F1 (review-B.md): in `integrations/seo-spider/commands/pull.ts`, resolve the caller's `--list` argument once and use that single absolute path for both validation and the upload handed to `executeCrawlAndFetch`.

## 2. Acceptance criteria

- `pull.ts` resolves `ctx.args['list']` with `path.resolve(...)` so a caller-relative path binds to the caller's `process.cwd()` — matching `fs.statSync`'s semantics — and the resolved absolute path feeds `statSync` AND the `listPath` passed to `executeCrawlAndFetch`. No trim: a padded basename is a legal filename preserved verbatim (F3's contract).
- Bug on the pre-repair head: validation resolved `listArg` against `process.cwd()` while `scpUpload` spawns `scp` with `cwd: repoRoot()` — a caller in a different directory could validate `exports/urls.txt` in its cwd and upload `exports/urls.txt` under the project root (wrong file, or a confusing "missing" refusal).
- The committed reproduction test `pull --list validates and uploads the caller-relative list path` (currently red) turns green; all refusal tests and the C1 list-pull test stay green.

## 3. Read-first

- `integrations/seo-spider/commands/pull.ts` — the `listArg` block (~line 16).
- `integrations/seo-spider/shared.ts` — `scpUpload` spawn `cwd: repoRoot()` (~line 460) is why the raw arg is unsafe.
- `integrations/tests/seo-spider.test.ts` — the committed reproduction test; locked, do not edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `integrations/seo-spider/commands/pull.ts` only.
- Must land first: nothing (sibling repair touches `shared.ts`, disjoint).
- Worker worktree created at lane HEAD `fad9918f18` — contains B's F2/F4 repairs and both new red test commits.

## 5. Do-not, reasons and exceptions

- Do not touch `shared.ts`, README, or any test file — locked.
- Do not trim the arg — F3 preserves padded basenames verbatim; `path.resolve` alone is the fix.
- Keep the existing refusal order and messages; only the path resolution changes.
- Never run any `git stash` subcommand — every worktree shares one stash; to set work aside commit WIP then `git reset --soft fad9918f18` and make one returned commit.
- Return a mismatch with evidence rather than changing scope.

Restated: pull.ts only; `path.resolve` once; no trim; no test edits; no stash; one returned commit; mismatches go back to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. In the `listArg` block, compute `const listPath = typeof listArg === 'string' ? path.resolve(listArg) : undefined` (import `path` from `node:path`).
3. Confirm the reproduction test's trace: bare `process.cwd()`-relative arg → absolute path; existing tests unchanged in behavior.
4. Run section 7 commands; iterate to green.
5. Commit ONE commit `fix(list-crawl): resolve --list path once for validation and upload` on detached HEAD.

Advisory size: 1 file, ~3 lines, under 12 turns.

## 7. Commands

```bash
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name f1-relative-path-green -- bun test --isolate integrations/tests/seo-spider.test.ts -t 'pull --list validates and uploads the caller-relative list path'
akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/consumer-tooling/seo-spider-list/list-crawl --name f1-suite -- bun test --isolate integrations/tests/seo-spider.test.ts
```

Both must be green (cite the `check` lines). Never run `akrogon verify`.

## 8. Done-when, evidence and report

Green commands, one clean commit. Then fill and return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
