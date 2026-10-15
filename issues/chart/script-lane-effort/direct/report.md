# Report: fork-only-effort-pin (direct)

Base 53a93507b89424e4944dbd2e598c2748d3634c34. Head 3bbc65b06 (repair round 1). Serial-solo, no workers.

B reviewed base 28d1f011c and head 2be7b5245 (`slots/review-B-1.md`, ready). Refreshes since then are listed under Landing.

## Commits
1. 05bc34bf8 `test(effort-guard)`: tests first. Fixture `context: fork` on pinned fixtures in 9 files, new cases in effort-guard, pretool-skill and posttool-skill. One `Test-Change:` trailer per changed test file.
2. 2be7b5245 `fix(effort-guard)`: code.
3. 3bbc65b06 `test(effort-guard)`: repair round 1, `context: fork` on the pinned fixtures in `slot-dispatch.test.ts` (`writeSkill`) and `write-satellite-content/test/phase-close.test.ts` (`skillMd`). One `Test-Change:` trailer each, same source as commit 1. My literal-pattern search missed both because they build the frontmatter by string concatenation.

After the rebases commits 1 and 2 are 5fe2bda63 and bfa637743.

## Changed files
- `.claude/hooks/infrastructure/skill-registry.ts`: `getSkillEffortPin` returns null unless `context: fork` (Taken Q2). New `isInlineSkill`, true only for readable non-fork frontmatter, so unreadable fails closed (Taken Q1).
- `.claude/hooks/infrastructure/effort-guard.ts`: `EvaluateInput.pinRequired`. A null pin blocks only when required, else allows with no further checks.
- `.claude/hooks/pretool/pretool-skill.ts`: `GuardContext.pinRequired`, `!isInlineSkill(skill)`, forced true for a slot dispatch with a handoff. Fix line unchanged.
- Tests: see plan.md. No doc names the old rule. `.claude/workflow/effort-pins/dev-extract-batch.md` cites only `slot-worker-pin-mismatch`, still true.

## Done-criteria proof
| # | Proof | Red on base code (05bc34bf8 tests, base code) | Green on 2be7b5245 |
|---|---|---|---|
| 1 | pretool-skill "admits a shipped inline skill that has no effort pin" (real `admin-factory-update/SKILL.md`); effort-guard "missing pin on an inline skill allows" | red: `[BLOCK][effort-pin-missing]` | green |
| 2 | pretool-skill "refuses the same skill made a fork with no effort pin"; effort-guard "missing pin blocks" | green (unchanged rule) | green |
| 3 | pretool-skill "refuses a slot dispatch whose worker is inline with no effort pin"; existing slot mismatch case | green (unchanged rule) | green. Deliberate break (pinRequired from worker context) turned it red, then restored |
| 4 | pretool-skill "ignores a stray effort on an inline skill" under `CLAUDE_CODE_EFFORT_LEVEL=high`; posttool-skill "inline skill with a stray effort opens no pending inline completion" | red: `[BLOCK][effort-override-mismatch]`, pending entry opened | green |
| 5 | existing override, cap, host floor, allow-detail and slot cases on now-fork fixtures; effort-guard model/cap/override units | green | green |

## Commands
- Targeted, 19 files (18 with effort fixtures plus effort-guard): `bun test --timeout=60000 --isolate --parallel=8 <files>`.
  - Base code before fixture change, 18 files: 341 pass, 0 fail.
  - Probe, getter change alone: 55 fail in 9 files (fixtures pinned without fork). This is why the fixtures changed.
  - Tests commit on base code: 380 pass, 4 fail (the 4 red cases above), 8.0 s.
  - Head 2be7b5245: 384 pass, 0 fail, 8.9 s.
- `bun run hooks:typecheck`: exit 0.
- `bun run framework:verify:cheap` (the `checks` command): exit 1 only from `test:schema-version-bumps` needing `AKROGON_BASE`. Rerun with `AKROGON_BASE=28d1f011c…` exit 0, `unbumped_paths: []`. Wall 45 s. `akrogon verify` sets the base at landing.
- `akrogon verify --holder <chart>/direct`: see Landing.

## Landing
1. Refresh 1: base 28d1f011c to efb654cb7, head 2be7b5245 to 0a4fd4fe7, clean rebase.
2. Verify 1 on 0a4fd4fe7: exit 1, wall 83 s, log `direct/check-verify-1792098495284-3413156.log`. `hooks:selftest` failed 3 cases in `.claude/hooks/tests/slot-dispatch.test.ts`: "spawn slot dispatch allowed writes record", "spawn second dispatch same slot session blocked naming slot", "mixed-group claims admit to the session cap and refuse the next with no record". Cause: its `writeSkill` fixture pins effort without `context: fork`, so the fork-only reader returns no pin. Counts as repair round 1.
3. After verify 1 the worktree directory was gone. akrogon reconcile's orphan sweep removed it (filed as https://github.com/Tamdoma/akrogon/issues/94). The branch survived. Recreated with `git worktree add`, deps reinstalled (`bun install --frozen-lockfile`, 619 packages).
4. Refresh 2: base efb654cb7 to 53a93507b, head 0a4fd4fe7 to bfa637743, clean rebase.
5. Repair round 1 (commit 3). Targeted 19 files plus slot-dispatch and phase-close: 401 pass, 0 fail, 8.3 s. The 5 other `write-satellite-content` tests whose fixtures pin effort without fork: 87 pass, 0 fail (they do not read the pin).
6. B re-check of repair round 1 (`slots/review-B-2.md`): repair diff and both trailers accepted. Only F1 was open: verify 2 pending.
7. Verify 2: `akrogon verify --holder <chart>/direct`, run from the worktree, base 53a93507b, head 3bbc65b06aa272572764b9ec1e0600712948c788. Exit 0, wall 554 s, `verify merge 3bbc65b06…: green`, log `direct/check-verify-1792099394915-1277000.log`. Rejected run for comparison: same command, base efb654cb7, head 0a4fd4fe7, exit 1 (item 2). The worktree was still present after the run.

## Limits
- Unreadable-frontmatter fail-closed has no dedicated test. It is a Taken binding, not a done-criterion.
