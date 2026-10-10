# Review A: selected-check — check.review

Base `5cb74c3c6`, reviewed head `581ebe617` (2 commits, 3 files).

## Diff judged

- `run-test-changed.ts`: `NON_CHANGE_PREFIXES` (`issues/`, `learnings/`) applied after `normalizeRepoPath` inside `selectScripts`; empty effective set → `selected: []`; select-all (`selected.length === leafScriptNames(scripts).length`) → `bun run framework:verify:core`; partial selection prints per-script ` <- <paths>` / `(always)`; `Selection` gains `changed`/`causes`. Matches plan D2/D3.
- `run-test-changed.test.ts`: 5 new cases + one authorized expectation update (empty set → nothing, per brief criterion 5a and the design's explicit "empty changed set selects nothing"). Matches D4/D5.
- `video-intake-optimizer.ts`: `binaryPath` containment check pins `require_.resolve(pkg)` inside this checkout's `node_modules`. In-branch repair under brief scope (B): no lock/acceptance change — it enforces the file's already-declared D4 "project-local binaries only" contract; fail-first evidence (C8 red before, green after) recorded in report.md.

## Criteria verification (independent)

- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` — 13 pass (rerun at head).
- Empty/issues exclusion, alias run, cause printing, unowned guard — all covered by tests at the real CLI boundary (`runSelector` spawns the actual script in a fixture git repo).
- Select-all proof is honest: the `alias` fixture proves the alias path because `test:all` (reachable from `framework:verify`, absent from `framework:verify:core`) never executes — a sequential leaf expansion would have run it.
- Live evidence: select-all 468s and owned-folder 6.3s recorded with wall times; `framework:verify:core` header + `--parallel` line present in the real log.
- `tsc -p tsconfig.hooks.json` clean; unowned failure path unchanged.

## checks on final head

- parity 23 pass; contracts `contracts: ok` (24 warnings identical at base); test_changed (guard+parity+contracts) exit 0; selftest green rerun 3491 pass 0 fail, 276s (evidence `selftest-review.log`).

## Red dispositions re-verified

- `test:motion-probe` red inside both select-all runs and identically red at base `5cb74c3c6` (`base-motion-probe.log`, same MISMATCH) — base defect, correctly propagated by the selector; not a leaf check.
- `test:cf-workers-deploy` run-1 red under loadavg ~58, green at base and green on leaf rerun (352 pass) — load flake.
- Selftest run-1 size-fit `git init` failures — same flake class; pass standalone and in the final green run.
- Stray worktree edits produced by suite runs (context-loading-coverage.md, SKILL.md, __pycache__) were restored; tree clean at head.

## Doc surface

`test:changed`/`run-test-changed` referenced nowhere outside the two owned files (grep clean); no AREA.md in the diff; `.claude/workflow/AREA.md` still accurate (selector is a script detail, not an area surface). No documented behavior changed.

## Notes

- `issues/` exclusion is anchored after normalization; `git diff --name-only`/`ls-files` emit canonical paths so `..` spellings cannot reach the filter — no evasion path today.
- Nit-level observations: none carried.

## Verdict

`ready` — no Fix, no Nit, all five done-criteria evidenced, all `checks` green on the reviewed head.
