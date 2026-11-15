# Brief 5: project-wrangler.fixtures.ts — shared clones, requirePinned, fixture release

Worktree: `/home/ivan/.akrogon/worktrees/framework/update-fixture-portability-u5`

## 1. Goal
Plan D4. Same conversion as bun-pin-drop: shared-object clones, `requirePinned` skip, `publishFixtureRelease`.

## 2. Acceptance criteria
- `bun .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` exits 0 printing `project-wrangler-ok version=4.54.0`.
- No `git clone` without `--shared`; no `publishRelease(` call remains; `requirePinned` runs before the old-base reset.

## 3. Read-first list
- `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` whole file.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — exports `cloneSharedFramework`, `publishFixtureRelease`, `requirePinned`. The file also defines `WORKTREE_ROOT` — replace the local `LIVE_ROOT` constant with the harness import (same value).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owns: `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts`. Requires landed: harness helpers (present at your HEAD).

Edits:
- Imports: currently `CANONICAL_URL, DUMMY_ORIGIN, git, publishRelease`. New: `CANONICAL_URL, DUMMY_ORIGIN, WORKTREE_ROOT, cloneSharedFramework, git, publishFixtureRelease, requirePinned`. Remove the local `LIVE_ROOT` const and its `fileURLToPath` import if now unused (keep `GENESIS_RUNNER` but build it from `WORKTREE_ROOT` — it must resolve inside the CLONED frameworkDir? No: keep exactly as today, resolving from the live root, since the genesis runner script must be the live one; only `LIVE_ROOT`→`WORKTREE_ROOT` rename).
- Framework clone block → `cloneSharedFramework(frameworkDir, "HEAD")` then `requirePinned(frameworkDir, [OLD_BASE])` (the clone always succeeds; the check is the first possible throw). Drop the `checkout -qB main HEAD` and the three config lines — the helper does them.
- `publishRelease(frameworkDir)` → `publishFixtureRelease(frameworkDir)`.
- Consumer clone: `git(path.dirname(consumerDir), ["clone", "-q", frameworkDir, consumerDir])` → add `"--shared"`.
- All else unchanged (OLD_BASE reset, remotes, insteadOf, genesis run, wrangler probe, rmSync).

## 5. Do-not, reasons and exceptions
- Do not touch `OLD_BASE`, the wrangler probe, or assertions — locked.
- Do not edit other files/helpers/tests — red planned test = mismatch to A.
- Do not run `bun run test:factory-update` — A owns the suite.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
Restated: locked constants/probes/assertions, helper does clone+checkout, only the named command.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit per section 4.
3. Run the section-7 command (several minutes — real installs and a wrangler download; long shell timeout ~1200s or `akrogon run-check`).

Advisory size: 1 file, ~6 turns.

## 7. Commands
```
bun .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts
```
Keep through `akrogon run-check --name project-wrangler -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
`project-wrangler-ok` printed, exit 0. Commit with trailer: `Test-Change: .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts shared-clone source, pinned-commit skip, reserved-drop release; no criterion assertions changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
