# Leaf review: skills-typecheck, slot D

HEAD 10d79e7a75, tsc 5.9.3, 2026-11-14. Evidence is measured today in the main checkout with a scratch copy of the design config unless marked. No repo file or draft edited.

Five disagreements. Everything else passes my read, including the items in "Checked, no change" at the end.

## F1. skill-type-fixes criterion 4 leaves the cheapest suppression open: the non-null `!`

Evidence: 24 of the 76 errors are TS18048 ("possibly undefined"), 23 of them in `dev-cf-workers-setup/scripts/setup-core.ts` (for example `smoke` at line 561, three times). A postfix `!` clears each one with no check and no type change. Criterion 4 bans `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `as unknown as` and "`any` type annotation". It does not ban `!`, and "`any` type annotation" does not cover `as any` or `<any>`. The design's fix rule forbids both in prose, but the criterion is what the checker enforces. `biome.json` has no `noNonNullAssertion` or `noExplicitAny` rule (grep: no match), so no check catches either.

Change, brief criterion 4: "The leaf's diff adds no `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `as unknown as`, non-null assertion (`!`), or `any` in any position (annotation, cast or type argument) in the files it changes."

## F2. skills-typecheck-switch criterion 4: `Applied ... by <commit>` cannot be written correctly in the same diff

Evidence: the criterion fixes the form `Applied <YYYY-MM-DD> by <commit>: ...` "in the same diff". A commit cannot hold its own hash, and a hash of an earlier commit on the branch goes stale because the merge turn rebases the branch (`merge-issue/SKILL.md`, the merge turn paragraph: "rebases the holder's branch onto the fetched `<remote>/<default_branch>`"). The lesson rule allows `<file:line or commit>` (`learn-issues/lesson-rule.md`, Retire). Both existing `Applied` lines in `learnings/history/` use the file form.

Change, brief criterion 4: replace `by <commit>` with the file form, for example "ends with `Applied <YYYY-MM-DD> by package.json skills:typecheck and tsconfig.skills.json include: skills:typecheck runs tsc -p tsconfig.skills.json, whose include covers every .claude/skills/**/*.ts script`".

## F3. skills-typecheck-switch straggler rule: "more than a handful" makes the implementer guess, and the stop has no named exit

Evidence: design, Owned surfaces, Straggler errors: "more than a handful of errors or a behavior-changing fix, the leaf stops and reports it as new intake". No number. No statement of what state the leaf ends in. Criterion 1 (`bun run skills:typecheck` exits 0) cannot pass while stragglers stand, so a stop is a red criterion.

Change, design: "The leaf fixes stragglers when they are at most 5 errors in at most 2 files and no fix adds a branch, throw or default. Otherwise it fixes none, ends the pass `failed` under the red-criterion exit with the error list in the report, and the door charts a fix leaf that this leaf is then blocked by." The numbers are my proposal. Any stated bound removes the guess.

## F4. skill-type-fixes design: the `@babel/traverse` "Open for the plan" has a measured answer

Evidence: I installed `@types/babel__traverse@7.28.0` in a scratch folder and pointed the design config at it with `paths` (repo `@babel/types` 7.29.0 mapped too, so one copy). The TS7016 goes and one new error appears: `verify-secret-env-index-shared.ts(119,5): TS2322`, the hand-written `BabelPath` type (declared near the top of the file) is not assignable from `NodePath<CallExpression>` in the `CallExpression` visitor. Total stays 76. So the cast at line 44 compiles and the call site needs a change. The package requires `@babel/types ^7.28.2`, which the lockfile's 7.29.0 satisfies. With a second `@babel/types` copy the file fails differently (TS2345, `ParseResult<File>` not assignable to `Node`), which I saw before mapping the copy.

Change, design, the `verify-secret-env-index-shared.ts` bullet: replace the open question with "Measured 2026-11-14 (scratch install): the install replaces TS7016 with TS2322 at the `CallExpression` visitor, because the local `BabelPath` type does not accept `NodePath<CallExpression>`. The fix types the visitor parameter with the package's `NodePath`. `bun.lock` must keep a single `@babel/types` entry after `bun add -d`." Add to criterion 3: "and `bun.lock` holds one `@babel/types` version".

## F5. skill-type-fixes design: the exclusion sentence contradicts the program for import-reached files

Evidence: Exclusions with owners says test files and the dev-build-astro `kit/` folder are "out of the program by the settled rule; their errors are not this leaf's". `--listFilesOnly` on the design config shows 5 such files in the program by import: `dev-build-emdash/test/helpers/index.ts` (imported by `dev-build-emdash/scripts/spine.ts`) and `dev-build-astro/kit/emdash/{schema-slug,adapters,local-dev,worker-redirects}.ts`. They have 0 errors today. If one errors at the leaf's base, criterion 1 makes it this leaf's, and the exclusion sentence says the opposite.

Change, design: append to that exclusion "except files the program reaches by import (2026-11-14: `dev-build-emdash/test/helpers/index.ts` and four `dev-build-astro/kit/emdash/` libraries, 0 errors), which criterion 1 covers".

## Checked, no change

- skill-type-fixes criterion 2 passes on the design config today: both intake files listed, 0 `dev-build-astro/kit/**/pattern-*`, 0 `*.test.ts`.
- skill-type-fixes criterion 1 count: 76 errors in 19 files, same as the brief.
- No criterion names a test file, an assertion, a test count or `bun run framework:verify`. Switch criterion 3 runs `bun run test:redirect-continuity` directly, which is a member script and not the `merge_checks` command.
- Switch criterion 2 (planted error, not committed) is fulfillable: a new file under `scripts/` is inside `include` and outside every `exclude` glob.
- Switch criterion 4 preconditions exist at HEAD: the LESSONS.md line is committed (`git show HEAD:learnings/LESSONS.md`, 1 match) and the history file is tracked.
- The devDependency reaches consumers: `admin-factory-update/scripts/root-files.ts` `DEP_GROUPS` merges `devDependencies`.
- Readiness proofs cover the pre-existing parts each leaf relies on (registry, program membership, the surviving fixtures check, the chain strings).
