# Brief 1: snapshot runner rewrite

## 1. Goal

Rewrite `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` as the dependency-free snapshot updater. Covers plan D1, D2, D3, D4, D5, D6, D7 and checklist step 1.

## 2. Numbered acceptance criteria

1. Runner imports only `node:` builtins, calls `git` and `bun install` as subprocesses, and `git grep -n '\.spec' -- .claude/skills/admin-factory-update/scripts` returns nothing.
2. Args: `--check`, `--overwrite`, one positional `<ref>` default `tamdomasource/release`. Legacy ignored by exact arity: `--confirm-unbumped <v>`, `--confirm-minor <v>`, `--major-decisions <v>`, `--origin <v>`, bare `--resume-paused-merge`. Any other `--*` exits 1. `--check` with `--overwrite` exits 1.
3. Step order exactly: remote check, fetch, resolve SHA, incoming-tree validation, unfinished-op check with abort exception, marker read, HEAD record, index check, dirty-owned check, collision check, local-edit comparison, checkout, install, marker write and stage, HEAD-unchanged check, commit. `--check` stops after local-edit comparison. Exits: 0 done or no-op, 2 stopped, 1 error.
4. Owned set, checks, abort, checkout, install, marker, commit, and `--check` output match section 4 verbatim.
5. `tsc` on the runner file passes with the repo strict flags.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (current file to replace, 928 lines)
- `package.json` keys `test:factory-update`, `skills:typecheck`
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` lines 1-80 (canonical URLs, git helper pattern to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `fixture-harness.ts` `gitTry`/`git` wrappers with explicit cwd and truncated stderr. Open the grounding index only if a path above is missing.

## 4. Change list and needed interfaces

One file: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (full rewrite, keep shebang `#!/usr/bin/env bun`).

Binding interfaces (copy, do not reinterpret):

- Remote: if `tamdomasource` absent, `git remote add tamdomasource https://github.com/Tamdoma/tamdoma-framework.git` and `git remote set-url --push tamdomasource no_push://tamdomasource`. If present at another fetch URL, exit 1.
- Fetch `tamdomasource`, resolve `<ref>` to 40-hex SHA via `git rev-parse`. Missing ref is exit 1.
- Incoming validation: `git ls-tree --name-only <sha>` must not contain top-level `.spec` or `issues`; else refusal exit 1.
- Unfinished-op: refuse when `.git/MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REBASE_HEAD` exist or `.git/rebase-merge`, `.git/rebase-apply` dirs exist, except: `MERGE_HEAD` content trimmed equals fetched SHA with no rebase or cherry-pick state means `git merge --abort` and continue. Abort failure is exit 1 with git output. `--check` never aborts; it reports.
- Marker: read `.claude/installed-release` (`<40-hex>\n`, tracked). Absent means first adoption: installed = incoming for every comparison, nothing retired removed.
- Record `HEAD` via `git rev-parse HEAD` before mutation checks.
- Index: `git diff --cached --quiet` must pass; else exit 1.
- Dirty-owned: `git status --porcelain=v1 -z --untracked-files=no -- <owned>` must be empty; else exit 1. Owned paths are top-level names from D4 passed as pathspecs.
- Collisions: `git status --porcelain=v1 -z --ignored --untracked-files=all -- <owned>` entries of kind untracked (`??`) or ignored (`!!`) against `git ls-tree -r -z --name-only <incoming>`; collision = equal path or either path is a `dir/` prefix of the other. Any collision is exit 1.
- Local edits: `git diff -z --name-only <installed> HEAD -- <owned> ':(exclude).claude/installed-release'`; non-empty without `--overwrite` prints the path list plus `Run /seed-issue with the diff, then rerun with --overwrite`, exit 2, nothing written beyond fetch and any abort.
- No-op: marker equals SHA and edit list empty exits 0 with zero commits.
- Checkout: `git checkout --no-overlay <sha> -- <owned>`.
- Install: `bun install --frozen-lockfile --ignore-scripts` when `git diff --quiet HEAD <incoming> -- bun.lock` exits 1 or `node_modules` absent. Failure prints `git restore --source=HEAD --staged --worktree -- <owned>` recovery, exit 1, marker not written.
- Marker write: `<sha>\n`, then `git add -- <owned> .claude/installed-release` (marker already under owned via `.claude` root; add explicitly). Verify `git rev-parse HEAD` still equals recorded HEAD; else exit 1.
- Commit: first line `framework: update to release <sha> (<n> files)` where n = staged file count, body lists overwritten edits under `--overwrite`. Print one done line with sha and count.
- `--check`: through local-edit comparison, prints `git diff --stat HEAD <incoming> -- <owned>` plus local-edit list, exit 0, fetch is the only write.

## 5. Do-not, reasons and exceptions

- Do not touch `test/`, docs, forwards, or `package.json`; later briefs own them. Reason: sequential workers share one worktree; cross-edits collide. Exception: none.
- Do not delete the old sibling scripts yet; brief 2 owns deletions so this runner still typechecks beside them. Reason: keeps the tree green between workers. Exception: none.
- Do not add imports beyond `node:` builtins. Reason: dependency-freedom is proven by running in a scratch consumer without `node_modules`. Exception: none.
- Do not reference any spec path or write reports or logs. Reason: design Q5 forbids it and C2 greps for it. Exception: none.
- Do not change locked step order or exit codes; return a mismatch with evidence to the plan author instead of changing scope or an interface. Reason: briefs are contracts. Exception: a revised brief from B authorizing that change.
- Restated: exclusions stay attached because later workers depend on this file landing clean and interface-exact; the only way to change scope is a revised brief from B.

## 6. Ordered steps

1. Read the current runner and harness git helpers (criteria 1-4). Note what to discard.
2. Write the new runner file per section 4 (criteria 1-4). Single file, small pure helpers, one git helper, no test needed beyond step 3 smoke.
3. Smoke on a scratch temp repo (not the worktree): init repo with `.claude/installed-release` at old sha, add `tamdomasource` pointing at a local dir, run `bun <runner> --check` and one refusal case; paste output. Proves criteria 2-4 before fixtures exist.
4. Run `git grep -n '\.spec' -- .claude/skills/admin-factory-update/scripts` (criterion 1) and `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <runner>` (criterion 5).

Advisory size: 1 file, under 8 turns (read, write, smoke, verify). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run with the leaf base only:

```bash
AKROGON_BASE=5234db4668636cd438d31e14199d17a2cd65e601 bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted checks for this brief (not substitutes): the `git grep` and `tsc` lines in step 4, plus `bun <runner> --help`-style manual runs on temp repos only.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted smoke output, grep output, and tsc result. No end-to-end artifact owed by this brief. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
