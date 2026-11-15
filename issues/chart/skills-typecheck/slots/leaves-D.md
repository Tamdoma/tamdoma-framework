# backlog-and-leaves Q2 blind notes: slot D

HEAD 10d79e7a75, tsc 5.9.3, 2026-11-14. "Measured" means run today in the main checkout. The error set comes from a scratch copy of check-shape's Taken config (absolute paths, `typeRoots` at the repo's `node_modules/@types`). No tracked file edited.

## Pick

Two leaves, the second blocked by the first.

### L1 `skill-type-fixes` (no change to what blocks)

Owns:
- `tsconfig.skills.json` rewritten to check-shape's Taken config. No script runs this file today (map M7), so the edit blocks nothing.
- devDependency `@types/babel__traverse` in `package.json` and `bun.lock`.
- Source fixes for the 75 real errors in 18 files (E1), in three independent units that fit one wave:
  - U1 `dev-cf-workers-setup`: `setup-core.ts` (30), `libraries/cf-setup.ts` (1).
  - U2 `_shared`: `batch-lane.ts` (11), `inject-context.ts` (7), `inject-schema-facts.ts` (4), `check-site-design.ts` (1), plus the `@babel/traverse` importer after the install.
  - U3 the other 12 files (22 errors), `integrations/_internal/registry.ts` (3) among them.

Done-criteria the destination can already prove:
- `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` exits 0 in the leaf worktree.
- `bun run framework:verify` green. 16 of the 19 files are named by existing tests (E5), so behavior changes show there.
- The diff adds no `any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck` (one grep over the diff). Casts only at parsed outside shapes.
- `package.json` `skills:typecheck` is unchanged.

### L2 `skills-typecheck-switch` (the approved change to what blocks), blocked by L1

Owns:
- `package.json`: `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json`. `test:migrate-deploy-workers:typecheck`, `test:redirect-continuity:tsc` and `ahrefs:typecheck` are deleted. `framework:verify:rest-d` loses its `test:migrate-deploy-workers:typecheck` member. `test:redirect-continuity` loses its `:tsc` member (E4).
- `tsconfig.ahrefs.json` deleted.
- Any error that landed on main between L1 and L2.
- Lesson retirement: the LESSONS.md 2026-11-13 line and `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`.

Done-criteria:
- `bun run skills:typecheck` exits 0.
- Planted error proof: a new `.ts` file with a type error under `.claude/skills/<skill>/scripts/` makes `bun run skills:typecheck` exit non-zero, and removing it restores 0. Recorded in the implementation report, file not committed.
- `tsc -p tsconfig.skills.json --listFilesOnly` shows `arch-create-ia/scripts/check-keyword-duplicates.ts` and `write-content/scripts/map-unit-types.ts` (the two intake files), and no path under `dev-build-astro/kit/` except by import.
- `grep` for the three deleted script names and `tsconfig.ahrefs` in `package.json` returns nothing.
- `bun run framework:verify` green.
- The lesson line and history file are gone, named in the leaf's retirement criterion (map M14).

Reason: L1 is large and touches behavior in dispatch-critical files. L2 is about ten lines and is the only part that changes what blocks. Keeping them apart means L2 can be reverted alone if the widened check misbehaves, without losing 75 fixes. It also gives L1 a real exit-code proof without touching the blocking chain. The dependency is real: L2 is red until L1 is on main.

Cost: one more leaf lifecycle. A window between the two merges in which a new error can land (P1).

## Rejected

- One leaf. The blocking change would wait behind the full review of 19 behavior-touching files, and a revert of the switch would revert the fixes too. It also keeps the `package.json` list line, changed by 10 commits since 2026-11-01 (E6), inside a long-lived leaf.
- Cluster fix leaves plus a wiring leaf (three or four leaves). The three clusters share no file and no dependency, so they are units of one wave, not leaves. Splitting them triples plan, check and merge runs for 76 errors and lengthens the window before the switch.
- Switch first with fixes after. Cheap goes red for every open leaf until the fixes land.

## Evidence

- E1 (measured). Taken config: 76 errors in 19 files, 627 program files (519 skill `.ts`). 75 real plus 1 TS7016 for `@babel/traverse`. Per file: `setup-core.ts` 30, `batch-lane.ts` 11, `inject-context.ts` 7, `inject-schema-facts.ts` 4, `network-plan.ts` 3, `write-profile.ts` 3, `predeploy-dilutor-swap.ts` 3, `integrations/_internal/registry.ts` 3, `extract-template-family.ts` 2, and one each in `verify-variant-parity.ts`, `add-offer.ts`, `cf-setup.ts`, `verify-secret-env-index-shared.ts`, `check-site-design.ts`, `record-prior-list.ts`, `record-prior-upload.ts`, `score-diffusion-curve.ts`, `dilutor-opener.ts`, `regenerate-fixture.ts`. By code: TS18048 24, TS2345 13, TS2339 12, TS2322 7.
- E2 (measured, `issues/log.jsonl`). The fork's ordering constraint is stale. `deployed-dilutor-swap` merged 2026-11-14T01:17:37Z and `predeploy-topic-stock-refresh` merged 2026-11-14T01:42:40Z. Both are under `issues/closed/`. The two dilutor scripts still fail (4 errors) on main after that merge.
- E3 (measured, `akrogon status`, `git worktree list`, diff against merge-base). One open leaf: `website-url-blocks/emdash-routes`, phase implement. Its 101 changed files include one failing file, `dev-build-emdash/scripts/write-profile.ts`. Its hunks are at lines 60 and 419 to 534. The 3 errors are at lines 142, 143 and 171. It changes no `package.json` and no `tsconfig*.json`. `block-changes` is merged.
- E4 (measured, grep over the repo outside `issues/` and `node_modules`). The scripts that go are named only in `package.json`: `test:migrate-deploy-workers:typecheck` by `framework:verify:rest-d` (line 226), `test:redirect-continuity:tsc` by `test:redirect-continuity` (line 41), `ahrefs:typecheck` by nothing. `skills:typecheck` is named by `framework:verify:cheap` (line 181) and `.claude/skills/AREA.md:7`, whose sentence stays true. No test, hook or doc names the others.
- E5 (measured, grep of `*.test.ts` for each file name). 16 of the 19 failing files are named by at least one test file. `batch-lane.ts` 27, `inject-context.ts` 23, `network-plan.ts` 13, `write-profile.ts` 12, `registry.ts` 12. Zero: `verify-variant-parity.ts`, `cf-setup.ts`, `verify-secret-env-index-shared.ts`. `setup-core.ts` holds 30 errors and is named by 2 test files.
- E6 (measured, `git log -G'skills:typecheck' --since=2026-11-01 -- package.json`). 10 commits changed the list line in 14 days.
- E7 (from check-shape Taken, not re-measured). `@types/babel__traverse` export shape is untested until installed. `tsconfig.skills.json` reaches consumers through the release apply.

## Pitfalls and what removes each

- P1. A new error lands between L1 and L2. Removed by L2 owning it explicitly and by filing L2 with L1 so it starts when L1 merges. L1's config edit also gives every open leaf a command to run before then.
- P2. A TS18048 fix adds a branch that changes behavior, worst in `setup-core.ts` (30 errors, 2 test files) and the three files with no test. Removed by the rule "no silent fallback: an undefined that cannot happen throws with context, one that can happen keeps today's behavior", and by the checker reading those four files' diffs line by line. Not removed by tests for the three untested files.
- P3. `batch-lane.ts` and `inject-context.ts` run on every skill dispatch. A wrong fix breaks all blueprints. Removed in part by their 27 and 23 test files in `framework:verify`. U2 gets the strongest worker.
- P4. `emdash-routes` and L1 both edit `write-profile.ts`. Different regions (E3), so the rebase is mechanical. Removed by no blocked-by: whichever merges second rebases. A blocked-by here would stall L1 on an unrelated epic.
- P5. `@types/babel__traverse` clashes with the cast at line 44 of the importer. Removed by U2 running the config after install, with a one-line edit to that file as the fallback.
- P6. L1 installs a devDependency, so `bun.lock` changes. Consumers merge `package.json` by key (map M13). Low risk, named so the plan lists `bun.lock`.
- P7. The planted-error proof file gets committed. Removed by the criterion saying the file is not in the diff.

## Questions the fork does not ask

- Q-a. The fork text still orders the switch after `deployed-dilutor-swap`. That leaf is merged (E2). Strike the sentence, or it becomes a blocked-by on a closed leaf.
- Q-b. Who fixes `integrations/_internal/registry.ts`? It is outside `.claude/skills` and fails only by import. I put it in L1 U3 because L2 cannot go green without it.
- Q-c. Does L1's brief need the operator's 4a line? No: it changes no blocking chain. L2 carries the "D3 yes" approval and the 41-file correction already recorded in check-shape Taken.
