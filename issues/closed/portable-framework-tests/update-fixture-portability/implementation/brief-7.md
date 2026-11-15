# Brief 7: transition-five.fixtures.ts — shared clones, requirePinned, fixture release

Worktree: `/home/ivan/.akrogon/worktrees/framework/update-fixture-portability-u7`

## 1. Goal
Plan D4. Shared-object clones, `requirePinned` before the OLD_BASE checkout, `publishFixtureRelease`.

## 2. Acceptance criteria
- `bun .claude/skills/admin-factory-update/test/transition-five.fixtures.ts` exits 0 printing `transition-five-ok`.
- No `git clone` without `--shared`; no `publishRelease(` call remains; `requirePinned` runs before the OLD_BASE checkout.

## 3. Read-first list
- `.claude/skills/admin-factory-update/test/transition-five.fixtures.ts` whole file.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — exports `cloneSharedFramework`, `publishFixtureRelease`, `requirePinned`, `WORKTREE_ROOT` (replaces local `LIVE_ROOT`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owns: `.claude/skills/admin-factory-update/test/transition-five.fixtures.ts`. Requires landed: harness helpers (present at your HEAD).

Edits mirror transition-single:
- Imports: drop `publishRelease`; add `WORKTREE_ROOT, cloneSharedFramework, publishFixtureRelease, requirePinned`. Remove local `LIVE_ROOT` and `fileURLToPath` if unused; `GENESIS_RUNNER` resolves from `WORKTREE_ROOT`. Keep `liveFactory`/`LIVE_ROOT`-rooted cpSync paths but resolve them from `WORKTREE_ROOT`.
- Framework block: `cloneSharedFramework(frameworkDir, "HEAD")`, then `requirePinned(frameworkDir, [OLD_BASE])`, then `git(frameworkDir, ["checkout", "-qB", "main", OLD_BASE])`. The `cpSync` overlay of the live skill dirs, .gitignore wrap, and `commit -qm "framework transition release"` land on main unchanged.
- `publishRelease(frameworkDir)` → `publishFixtureRelease(frameworkDir)`.
- Consumer clone: add `"--shared"`.
- All else unchanged (old delta-scan run, old forward failure, new adoption run, forward run, assertions, rmSync).

## 5. Do-not, reasons and exceptions
- Do not touch `OLD_BASE`, `FORWARD_LINE`, the cpSync overlay set, or any assertion — locked transition semantics.
- `requirePinned` before the OLD_BASE checkout — on a shallow source the checkout would fatal first.
- Do not edit other files/helpers/tests — red planned test = mismatch to A.
- Do not run `bun run test:factory-update` — A owns the suite.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
Restated: locked constants/overlay/assertions, pin-check before old-base checkout, only the named command.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit per section 4.
3. Run the section-7 command (several minutes — old runner runs plus adoption; long shell timeout ~1200s or `akrogon run-check`).

Advisory size: 1 file, ~8 turns.

## 7. Commands
```
bun .claude/skills/admin-factory-update/test/transition-five.fixtures.ts
```
Keep through `akrogon run-check --name transition-five -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
`transition-five-ok` printed, exit 0. Commit with trailer: `Test-Change: .claude/skills/admin-factory-update/test/transition-five.fixtures.ts shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
