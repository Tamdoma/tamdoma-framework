# Brief 4: bun-pin-drop.fixtures.ts — shared clones, requirePinned, fixture release

Worktree: `/home/ivan/.akrogon/worktrees/framework/update-fixture-portability-u4`

## 1. Goal
Plan D4. The fixture builds its framework repo and consumer through shared-object clones, publishes through `publishFixtureRelease` (RELEASE_DROPS + RESERVED_PATHS), and skips with a named `FixtureSkip` when a pinned commit is absent.

## 2. Acceptance criteria
- `bun .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts` exits 0 printing `bun-pin-drop-ok` in this worktree (full history available).
- No `git clone` without `--shared`; no `publishRelease(` call remains in the file; the `cat-file -t PUBLISHED_RELEASE` probe is gone, replaced by `requirePinned`.
- Header states: full framework history is this fixture's supported environment.

## 3. Read-first list
- `.claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts` whole file.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — committed new exports: `cloneSharedFramework(frameworkDir, checkout)`, `cloneShared(src, dest)`, `publishFixtureRelease(dir)`, `requirePinned(dir, commits)`, `FixtureSkip`. `configRepo` inside `cloneSharedFramework` already sets user.email/user.name/commit.gpgsign.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owns: `.claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts`. Requires landed: `cloneSharedFramework`, `publishFixtureRelease`, `requirePinned` in `fixture-harness.ts` (present at your HEAD).

Edits:
- Imports: drop `publishRelease`; add `cloneSharedFramework`, `publishFixtureRelease`, `requirePinned` to the `fixture-harness` import list.
- Header comment: add a line that this fixture requires full framework history (a shallow checkout reports SKIP).
- Framework clone block: replace `git(tmpRoot, ["clone", "-q", WORKTREE_ROOT, frameworkDir]);` + the three `git config` lines + the `cat-file`/`throw` probe + `update-ref refs/heads/release` + `checkout -qB main HEAD` with:
  - `requirePinned` must run on a repo dir — the pinned objects live in WORKTREE_ROOT's store which the shared clone borrows, so run `requirePinned(frameworkDir, [PUBLISHED_RELEASE, RELEASE_GENESIS])` AFTER `cloneSharedFramework(frameworkDir, "HEAD")` (the clone itself always succeeds; the check is the first thing that can throw).
  - Then `git(frameworkDir, ["update-ref", "refs/heads/release", PUBLISHED_RELEASE]);` unchanged.
  - Drop the `checkout -qB main HEAD` line — `cloneSharedFramework(…, "HEAD")` already made main = source HEAD.
- `publishRelease(frameworkDir)` → `publishFixtureRelease(frameworkDir)` (keep the `leafRelease === publishedRelease` guard).
- Consumer clone: `git(tmpRoot, ["clone", "-q", frameworkDir, consumerDir]);` → `git(tmpRoot, ["clone", "-q", "--shared", frameworkDir, consumerDir]);` (shared resolves objects through frameworkDir's alternates → live root's store).
- Everything else (install, marker commit, runner, assertions, `rmSync(tmpRoot)`) unchanged.

## 5. Do-not, reasons and exceptions
- Do not touch `PUBLISHED_RELEASE`/`RELEASE_GENESIS` constants or any assertion — locked criterion semantics.
- Do not add a checkout where none is needed beyond what `cloneSharedFramework` does — `--no-checkout` applies only where no checkout is needed (plan).
- Do not edit other files, helpers or tests — a red proof test is a mismatch to A.
- Do not run `bun run test:factory-update` — A owns the suite.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
Restated: locked constants/assertions, helper does the clone+checkout, no other edits, only the named command.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit per section 4.
3. Run the section-7 command (takes several minutes — real `bun install` of the framework lockfile, runner update, ffmpeg download; run via `akrogon run-check` which has no tool timeout, or set a long shell timeout ~1200s).

Advisory size: 1 file, ~6 turns.

## 7. Commands
```
bun .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts
```
Keep through `akrogon run-check --name bun-pin-drop -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
`bun-pin-drop-ok` printed, exit 0. Commit the file with trailer: `Test-Change: .claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
