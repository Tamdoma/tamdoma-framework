# Implementation report: skills-typecheck-switch

Mode: serial-solo (one unit, one wave; A implemented directly, no workers).

Base: 5ea2048d4a2170ef7393c92f84f90259ecc8f613. Head: eed335d93c4167be6e943fc0d6d91d1b911dfc72. Refresh: `git fetch origin` + `git rebase origin/main` → branch already up to date; main unchanged, no refresh moved the branch.

## Changed files (commit eed335d93c)

- `package.json`: `skills:typecheck` → `tsc --noEmit -p tsconfig.skills.json` (D1); deleted `test:migrate-deploy-workers:typecheck`, `test:redirect-continuity:tsc`, `ahrefs:typecheck` (D2); `test:redirect-continuity` → `bun run --sequential --no-exit-on-error test:redirect-continuity:fixtures` (D3); removed `test:migrate-deploy-workers:typecheck` from `framework:verify:rest-d` (D2).
- `tsconfig.ahrefs.json`: deleted (D2).
- `learnings/LESSONS.md`: removed the 2026-11-13 line naming the fixed-list history file (D4).
- `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`: appended `Applied 2026-11-14 by package.json (skills:typecheck): skills:typecheck runs tsc -p tsconfig.skills.json, whose include covers every .claude/skills/**/*.ts script` (D4). Same diff as the line removal.

Test commit `50c88e9e86` (planning): `.claude/hooks/tests/skills-typecheck-switch.test.ts`.

## Done-criterion proofs

1. `skills:typecheck` is `tsc --noEmit -p tsconfig.skills.json`, exits 0 on leaf head.
   - `akrogon run-check --name skills-typecheck-switch-test -- bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts` → `check skills-typecheck-switch-test: 0` on `eed335d93c`, 4 pass.
   - `akrogon run-check --name skills-typecheck-green -- bun run skills:typecheck` → `check skills-typecheck-green: 0` on `eed335d93c` (4–5 s).
2. Probe: created `.claude/skills/write-content/scripts/skills-typecheck-probe.ts` holding `const n: number = "not a number"` with no list or tsconfig edit.
   - `akrogon run-check --name skills-typecheck-probe-red -- bun run skills:typecheck` → `check skills-typecheck-probe-red: 2`, diagnostic `.claude/skills/write-content/scripts/skills-typecheck-probe.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'` names the file.
   - Deleted the probe; `akrogon run-check --name skills-typecheck-probe-restored -- bun run skills:typecheck` → `check skills-typecheck-probe-restored: 0`. Probe file is not in the diff (`git status` clean).
3. Deletions + `test:redirect-continuity` exits 0.
   - `check skills-typecheck-switch-test: 0` — all three names absent as scripts and in every script body; `tsconfig.ahrefs.json` absent; `framework:verify:rest-d` member removed; `test:redirect-continuity` runs only `:fixtures`; `framework:verify:rest-b` still names `test:redirect-continuity`.
   - `akrogon run-check --name redirect-continuity -- bun run test:redirect-continuity` → `check redirect-continuity: 0` on `eed335d93c` (fixtures: 62 passed, 0 failed).
4. Lesson retirement: `check skills-typecheck-switch-test: 0` — LESSONS.md no longer names the history file; history file ends with the Applied line. Same-diff confirmed by `git diff 5ea2048d4a...eed335d93c` containing both files in commit `eed335d93c`.

## Checks

- `akrogon verify` on committed head `eed335d93c` → `verify leaf eed335d93c4167be6e943fc0d6d91d1b911dfc72: green` (configured `cheap` chain: install + `akrogon guard own-modules` + `bun run framework:verify:cheap`, which includes the new whole-tree `skills:typecheck`).

## Grants / env

No grants, no paid launches, no env values consumed. `akrogon status` printed no `Missing:` lines.

## check.fix: red merge ending repair

Rejected run: merge verification `2c47a8fd-3f17-4498-b337-0fd2a4729533` (attempt `81129807-4bd3-473c-8201-87343518f0a7`), command `bun run framework:verify`, exit 1, on base `5ea2048d4a2170ef7393c92f84f90259ecc8f613`, head `eed335d93c4167be6e943fc0d6d91d1b911dfc72`. Failing output: `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names` reported `missingNames: [test:redirect-continuity:tsc, test:migrate-deploy-workers:typecheck]` — the test's lost-coverage loop treated the two approved deletions as lost (recorded in `review-B.md`, `Handed to A`).

Reproducing command (narrowest, per review-B): `AKROGON_BASE=5ea2048d4a2170ef7393c92f84f90259ecc8f613 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts -t "framework:verify closure preserves fast steps, base verify files and base verify names"`.
- Red on rejected head `eed335d93c`: `check verify-aliases-repro: 1 implementation/check-verify-aliases-repro-1794653728088-4064482.log` (same missingNames output).

Repair (commit `61e4de2de`, `Test-Change:` trailer citing the merge-run output): `verify-aliases.test.ts` gains `retiredUnderSkillsTypecheck` — a deleted base `tsc` step is exempt from `missingNames` only while `skills:typecheck` is exactly `tsc --noEmit -p tsconfig.skills.json` and remains a `framework:verify` step, and the tsconfig's `include` globs cover every surviving file the retired step named. Protection kept: removing `skills:typecheck` from the closure or narrowing its include re-lists the retired name; a deleted step whose surviving files fall outside the include still surfaces.

- Green rerun on `61e4de2de`: `check verify-aliases-repro-fixed: 0 implementation/check-verify-aliases-repro-fixed-1794653739352-4065574.log` (narrow command).
- Whole file green: `check verify-aliases-full: 0 implementation/check-verify-aliases-full-1794653779498-4077976.log`, 30 pass / 0 fail.
- Static criterion test rerun (test file changed is a sibling, ours unchanged but rerun for safety): `check skills-typecheck-switch-test-rerun: 0 implementation/check-skills-typecheck-switch-test-rerun-1794653747694-4066472.log`, 4 pass.
- `akrogon verify` on committed head `61e4de2de` → `verify leaf 61e4de2de191d4fce0d2ac89483f499280590db3: green`.
- Refresh after repair: fetch + rebase → main unchanged at `5ea2048d4a2170ef7393c92f84f90259ecc8f613`; base `5ea2048d4a2170ef7393c92f84f90259ecc8f613`, new head `61e4de2de191d4fce0d2ac89483f499280590db3`. Earlier green proofs (`skills:typecheck`, probe, redirect-continuity) stand: their inputs (package.json, tsconfigs, learnings files) did not change in `61e4de2de`.

## Limitations

- Criterion 2's probe is a recorded manual run (standing-design interpretation), not a committed test — the probe file is intentionally absent from the diff.
- The 4 `test/live` roots of the deleted `test:migrate-deploy-workers:typecheck` and the excluded test/fixture categories now sit outside type checking under the operator-approved rule (design N4 correction); no replacement check added.
