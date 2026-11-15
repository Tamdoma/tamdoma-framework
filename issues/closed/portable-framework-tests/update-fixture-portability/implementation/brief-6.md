# Brief 6: transition-single.fixtures.ts — shared clones, requirePinned, fixture release

Worktree: `/home/ivan/.akrogon/worktrees/framework/update-fixture-portability-u6`

## 1. Goal
Plan D4. Shared-object clones, `requirePinned` before the OLD_BASE checkout, `publishFixtureRelease`.

## 2. Acceptance criteria
- `bun .claude/skills/admin-factory-update/test/transition-single.fixtures.ts` exits 0 printing `transition-single-ok`.
- No `git clone` without `--shared`; no `publishRelease(` call remains; `requirePinned` runs before `checkout -qB main OLD_BASE`.

## 3. Read-first list
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` whole file.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — exports `cloneSharedFramework(frameworkDir, checkout)`, `publishFixtureRelease`, `requirePinned`, `WORKTREE_ROOT` (replaces local `LIVE_ROOT`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owns: `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts`. Requires landed: harness helpers (present at your HEAD).

Edits:
- Imports: drop `publishRelease`; add `WORKTREE_ROOT, cloneSharedFramework, publishFixtureRelease, requirePinned`. Remove local `LIVE_ROOT` and `fileURLToPath` import if unused; `GENESIS_RUNNER` resolves from `WORKTREE_ROOT` (live runner path stays resolved locally — file header NOTE stays accurate).
- Framework block: `git(tmpRoot, ["clone", "-q", LIVE_ROOT, frameworkDir])` + `checkout -qB main OLD_BASE` + config lines → `cloneSharedFramework(frameworkDir, OLD_BASE)` preceded by `requirePinned` — but `requirePinned` needs the clone to exist first. Order: `cloneSharedFramework(frameworkDir, "HEAD")` then `requirePinned(frameworkDir, [OLD_BASE])` then `git(frameworkDir, ["checkout", "-qB", "main", OLD_BASE])`. (checkout at OLD_BASE before the pin check would itself fail on a shallow source — pin first at HEAD, then re-checkout.)
  - Wait, simpler and equivalent: `cloneSharedFramework(frameworkDir, "HEAD")`, `requirePinned(frameworkDir, [OLD_BASE])`, then `git(frameworkDir, ["checkout", "-q", OLD_BASE])` leaves HEAD detached — but later `git commit -qm "framework transition release"` must land on `main` for `publishFixtureRelease` (it builds from `main`). So use `git(frameworkDir, ["checkout", "-qB", "main", OLD_BASE])` — resets main to OLD_BASE — after the pin check. The schema/.gitignore edits and `commit` then sit on main.
- `publishRelease(frameworkDir)` → `publishFixtureRelease(frameworkDir)`.
- Consumer clone: `git(path.dirname(consumerDir), ["clone", "-q", frameworkDir, consumerDir])` → add `"--shared"`.
- All else unchanged (schema edit, gitignore marker wrap, ssh wrapper dance, old/new runner runs, assertions, rmSync).

## 5. Do-not, reasons and exceptions
- Do not touch `OLD_BASE`, `CANONICAL_SSH`, the ssh wrapper flow, or any assertion — locked transition semantics.
- `requirePinned` must run before the `checkout -qB main OLD_BASE` — on a shallow source the checkout would fatal first and report FAIL, not SKIP.
- Do not edit other files/helpers/tests — red planned test = mismatch to A.
- Do not run `bun run test:factory-update` — A owns the suite.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
Restated: locked constants/assertions/ssh flow, pin-check before old-base checkout, only the named command.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit per section 4.
3. Run the section-7 command (several minutes — old dependency `bun install`, two runner passes; long shell timeout ~1200s or `akrogon run-check`).

Advisory size: 1 file, ~8 turns.

## 7. Commands
```
bun .claude/skills/admin-factory-update/test/transition-single.fixtures.ts
```
Keep through `akrogon run-check --name transition-single -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
`transition-single-ok` printed, exit 0. Commit with trailer: `Test-Change: .claude/skills/admin-factory-update/test/transition-single.fixtures.ts shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
