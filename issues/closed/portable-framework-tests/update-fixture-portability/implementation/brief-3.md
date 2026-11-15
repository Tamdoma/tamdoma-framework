# Brief 3: release-strip.fixtures.ts — SectionSkip + workflowStep split

Worktree: `/home/ivan/.akrogon/worktrees/framework/update-fixture-portability-u3`

## 1. Goal
Plan D5. `section` gains a represented SKIP result; `workflowStep` splits into a marker-gated shape half and an always-running builder half.

## 2. Acceptance criteria
- `bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts` in the worktree prints `PASS release-strip`, `PASS workflow-shape`, `PASS builder-check`, `PASS installed-copy-removed`, `PASS hand-deleted-copy`, `release-strip-ok` (worktree has no marker → shape runs and passes on the real workflow).
- `section` prints `SKIP <name>: <reason>` (stdout) when the callback throws an error with `name === "SectionSkip"` and does not count it as a failure.
- `workflowShape` throws `SectionSkip` before reading the workflow file when `.claude/installed-release` exists at `WORKTREE_ROOT`; without the marker, a missing workflow file throws a named Error (FAIL, not SKIP); assertions on the workflow are unchanged, checked against `EXPECTED_RUN = "bun " + BUILDER_REL`.
- `builderCheck` runs in every shape (own `section`), runs the `EXPECTED_RUN` literal via `sh -c` in the disposable repo, keeps every existing builder assertion (release contents, parents, bot identity, no-op second run, clean tree).

## 3. Read-first list
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` whole file (~250 lines): `section` runner ~line 47, `workflowStep` ~line 100.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `MARKER`, `WORKTREE_ROOT` exports.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces
Owns: `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts`. Depends on nothing (no imports from the new harness helpers). No shared test resource.

- Add `class SectionSkip extends Error { constructor(m){super(m); this.name="SectionSkip";} }` near `section`.
- `section` catch: `if (error instanceof Error && error.name === "SectionSkip") { stdout "SKIP " + name + ": " + message.slice(0,300); return; }` before the existing FAIL push.
- New const `EXPECTED_RUN = "bun " + BUILDER_REL` near the other consts.
- `workflowShape()`: first line `if (existsSync(path.join(WORKTREE_ROOT, MARKER))) throw new SectionSkip("installed consumer: " + WORKFLOW_REL + " is not part of the installed release");` then `if (!existsSync(workflowAbs)) throw new Error(WORKFLOW_REL + " missing in a framework checkout");` then the existing yaml/step/run assertions with `EXPECTED_RUN`.
- `builderCheck()`: same disposable-repo body as before minus the yaml parse; the workflow file copied into the disposable repo is now written inline (`writeFile(repo, WORKFLOW_REL, "name: release branch" + NL)` — WORKTREE_ROOT may not hold it); `runStep` executes `EXPECTED_RUN`.
- Call sites: `section("workflow-shape", workflowShape);` and `section("builder-check", builderCheck);` replace `section("workflow-step", workflowStep);`. Remove `workflowStep`.
- Header comment updated for the split.

## 5. Do-not, reasons and exceptions
- Do not touch `releaseStrip`, `installedCopyRemoved`, `handDeletedCopy` — unchanged behavior. Exception: none.
- The marker check must precede the workflow read — a stale workflow copy in an installed consumer must not be read. Exception: none; it is the criterion.
- Do not import `FixtureSkip` or runner code — `SectionSkip` is local and section-level; the runner never sees it. 
- Do not edit any other file or test.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
Restated: unchanged sibling sections, marker-before-read ordering, local SectionSkip only, no other edits.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `release-strip.fixtures.ts` per section 4.
3. Run section-7 command; all sections green in the worktree shape.

Advisory size: 1 file, ~8 turns.

## 7. Commands
```
bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts
```
Keep it through `akrogon run-check --name release-strip-local -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report
Command green with all five sections PASS in the worktree; commit the one file with a `Test-Change: .claude/skills/admin-factory-update/test/release-strip.fixtures.ts split workflow-step into marker-gated shape + always-run builder halves, SectionSkip added; no existing expectation weakened` trailer (the file is a fixture under the test path rule).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
