# Brief 2 — validate-phase-sequence minimal .claude (leaf fixture-flakes, unit U2, plan D2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/fixture-flakes-u2` (detached at leaf HEAD 74043da38). Edit and commit only there.

## 1. Goal

The `beforeAll` in `.claude/hooks/tests/validate-phase-sequence.test.ts` currently `cpSync`s six whole subtrees of the real `.claude` (105.7 MiB; `.claude/skills` alone is 99 MB). Replace it with a minimal private skeleton so the committed byte-cap guard passes and all cases still prove the same validator behavior.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts` fully green (24 tests), every existing assertion preserved.
2. The committed guard "the shared .claude fixture materializes a minimal private tree" passes (<25 MiB of real copied bytes under `tempRoot/.claude`, symlinks skipped).
3. Deliberate-break evidence (never committed): plant `fs.cpSync(path.join(sourceRoot,'.claude','skills'), path.join(tempRoot,'.claude','skills'), {recursive:true})` back into the setup → guard red; paste the red line, revert.
4. No test reads a missing fixture path: anything a case needs exists under `tempRoot/.claude` (real dir for written paths, symlink or real copy for read paths — your judgment, but see the D2 split below and justify any deviation in the report).

## 3. Read-first list

- Your file: `.claude/hooks/tests/validate-phase-sequence.test.ts` (all of it — three describes + the top-level invalid-selection test).
- `/.claude/hooks/tests/harness/temp-project-root.ts` — sets `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` to `tempRoot`.
- `/.claude/hooks/infrastructure/paths.ts` and `/.claude/skills/_shared/libraries/repo-paths/index.ts` — what `claudeDir()`/`specPath()` resolve.
- `/.claude/hooks/validation/validate-phase-sequence.ts` and `/.claude/hooks/infrastructure/phase-actor.ts` `parseBlueprintPhases` — the surfaces actually read.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

D2 split (deviations need a reason in the report):

- Real copies (small): `.claude/extensions`, `.claude/schemas`, `.claude/workflow/.spec-template`, `.claude/workflow/templates`.
- `.claude/workspaces/`: `resetRepo` deletes and rebuilds `workspaces/global` and `workspaces/website` skeletons and writes `manifest.yaml`/`blueprints/mini-workspace.md` there, so per-test writes land in real dirs. The missing piece is the real *package content* (blueprints the validators parse: `global/fixture-extension-proof`, `website/local-business-website`, and `seo/satellite-network-v2` used by `activateSeoState`). Copy blueprint files per test-need: `workspaces/<ws>/manifest.yaml` and `workspaces/<ws>/blueprints/<name>.md` for the named ones, or copy the small `workspaces/{global,website}` dirs wholly if that is simpler (they are 20 K and 336 K) — but `seo` (3.6 M) stays copied only inside `activateSeoState` as today.
- `.claude/skills/`: real directory containing per-skill entries. Named skills the cases touch: `test-verify`, `dev-build-astro`, `dev-assemble-batch`, `write-satellite-content`, `write-satellite-batch`, and `write-content`. `write-content` must be a real (empty) dir because `resetRepo` writes its `SKILL.md`. The rest can be symlinks into `sourceRoot/.claude/skills/<name>` — if any validator enumerates the skills dir and a symlink breaks it, copy just that skill dir (check size first) and say why.
- Symlinks must be re-created inside `resetRepo` (it `rm`s `.claude` wholesale), e.g. a small `seedClaude()`/`seedSkills()` helper called from both `beforeAll` and `resetRepo`.
- `activateSeoState` keeps its `cpSync` of `workspaces/seo`.
- The `phase-sequence-done-log` describe's own `beforeAll` copies `workspaces/website` + `skills/dev-build-astro`; adjust to the same mechanism.

## 5. Do-not

- Do not edit any file outside `.claude/hooks/tests/validate-phase-sequence.test.ts`. Mismatch otherwise.
- Do not weaken/remove assertions, including the committed guard. A red existing case means the fixture missed a read surface — fix the fixture, or return a mismatch with the failing evidence.
- Do not write into `sourceRoot` (the real checkout) through symlinks; every path a test writes must be a real dir under `tempRoot`. Verify `git -C /home/ivan/Work/infra/tamdoma/framework status --porcelain` shows nothing new from your run.
- Do not commit the deliberate break.

Restated: one owned file, all cases green, guard green, no writes outside `tempRoot`; deviations in the report, not in scope creep.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/fixture-flakes-u2 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Restructure setup per section 4.
3. `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts` — all green (acceptance 1–2).
4. Deliberate break per acceptance 3, record, revert.
5. Commit with trailer `Test-Change: .claude/hooks/tests/validate-phase-sequence.test.ts leaf fixture-flakes plan D2: minimal .claude skeleton (symlinked skills, scoped copies) replacing 105 MiB cpSync`. Report the commit id.

Advisory: 1 file, ~20 turns; most cost is discovering which read surfaces the validators touch — run the file early and often.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Tests: `bun test ./.claude/hooks/tests/validate-phase-sequence.test.ts`
- Keep output only via `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

24 tests pass on the skeleton; guard passes; file run wall time pasted; deliberate-break red line pasted (reverted); commit id reported; worktree clean, real checkout untouched.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
