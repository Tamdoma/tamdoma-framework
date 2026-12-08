# Worker brief X1 — deletion executor: the often-changed (T1) files

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-x1` (created detached at the lane HEAD named in the launch message). Prerequisites landed: all audit tables U1-U9 and objections O1-O4.

## 1. Goal

Plan D8 of leaf `site-build-test-audit`: carry out the final delete verdicts for the scope files below in one commit, with script-written `Test-Change:` trailers (D15, done-criterion A8).

## 2. Acceptance criteria

1. Scope files: `.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` (U1), `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` (U1), `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` (U3), `.claude/skills/dev-build-astro/test/buffalo-pages.test.ts` (U3), `.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` (U7), `.claude/skills/dev-build-astro/test/lead-trigger/e2e/extracted-gtm.spec.ts` (U6). The other often-changed files (composition-page-map, buffalo-snapshot, mobile-nav.spec, site-capture-by-unit) carry no delete verdict and stay untouched.
2. For each scope file, read its section in the verdict tables `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U*.md` (`## file: <path>` header). Delete verdicts are rows whose code is DUP, CAUGHT, TEXT, GONE or NOFAIL **after** the objection pass (a reversed row reads `code: KEEP`). Only those cases go.
3. Before deleting, re-verify: the table's `- case:` lines match the live file's cases (a mismatch for a row returns that row as a mismatch, never a blind delete); each DUP/CAUGHT catcher still exists in the live tree.
4. A file whose every case is a delete verdict is deleted whole with `git rm`. Otherwise remove exactly the delete-verdict cases, plus any import, helper or setup line in that same file that only the removed cases used. No other edits. A `test.each` row delete edits the array only (see the row's reason).
5. Every edited surviving file runs green after the edit with its pass count equal to the before count minus the removed cases: `akrogon run-check --name x-<short>-before -- bun test --isolate ./<path>` on the pristine file and `x-<short>-after` on the edited one. Zero-case node scripts and e2e specs use their own runner command from the table's `scriptline` (strip `NODE_ENV` for build spawns). Record both pass counts.
6. One commit for the unit, subject `test(lean-tests): site-build-test-audit X1 T1 deletions — <n> audit-verdicted cases removed across <m> files`. Its message ends with one trailer block written by a script (a python one-off reading `git diff --cached --name-status` and the verdict tables): one line per deleted or edited test file, `Test-Change: <exact repo path> <codes> — <n> cases removed per site-build-test-audit verdicts/<U>.md` (whole-file delete: `file deleted`). One trailer per line, never wrapped. No `Co-Authored-By` line.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/plan.md` D8, D9, D14, D15.
- The scope files' sections in the verdict tables.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Only the scope test files change. Owned paths: exactly the scope files.

## 5. Do-not, reasons and exceptions

- Never touch protected files `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`, `.claude/skills/dev-build-astro/test/section-reader.test.ts`, `.claude/skills/test-verify/test/site-capture-reuse.test.ts` (A4, byte-unchanged). No exception.
- Never edit `package.json`, fixture files, runner files or `verify-on-demand.txt`: the finalization unit owns them (D11-D13). No exception.
- Never change a KEEP case or an expectation inside a surviving case. No exception.
- Never run any `git stash` subcommand (all worktrees share one stash). To set work aside, make a WIP commit and before returning `git reset --soft <creation commit>` and make the single unit commit.
- Never `pkill`/`killall`/pattern-kill; use `akrogon stop-run <run-id>`.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in the foreground with an adequate timeout; a harness denial is re-expressed in-grant or returned as a mismatch with the denial text verbatim; no env file paths on command lines.
- Scope or format conflicts are mismatches with evidence; exception: a revised brief from A.
Reasons restated: protection rule, finalization ownership, verdict fidelity, shared stash, host-wide kills, unattended runs.

## 6. Ordered steps

1. Install deps if `node_modules` is missing: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Per scope file: before-run, re-verify, delete or edit, after-run.
3. Generate trailers by script, commit.

Advisory size: up to ~4 turns per file.

## 7. Commands

`bun test --isolate ./<path>` per file through `akrogon run-check`; runner commands from the table's scriptline for non-bun files. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Report per file: before/after pass counts, cases removed, whole-file or edited, run-check lines; the commit id; the trailer-generation command.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
