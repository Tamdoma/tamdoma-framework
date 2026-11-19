# Brief 1: accept rule in ia-plan.ts (U1)

## 1. Goal

`check-page-plan.ts` accepts `home` plus exactly one `city/*` page on route `/` with `page_role: gbp_landing_page`, at any office count. Every other merge rule is unchanged. Plan decisions D1, D2.

## 2. Numbered acceptance criteria

1. The planned test `[mo-c1]` in `.claude/hooks/tests/ia-spine.test.ts` passes. It is red on the creation commit with `MERGE_REFUSED /: home, city/buffalo may not share a route`.
2. The whole `ia-spine.test.ts` file passes (132 tests). The recorded IA runs pass unchanged.
3. The planned test is A's. You write and edit no test. A planned test that stays red once your code is correct is a mismatch you return, never a test fix.

## 3. Read-first list

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:347-382`: `isLanding`, `routeKey` use, `pageProblems` and its local `sharingAllowed`.
- `.claude/hooks/tests/ia-spine.test.ts`, the `[mo-c1]` test (search `mo-c1`).
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- File: `.claude/skills/arch-create-ia/scripts/ia-plan.ts`, inside `pageProblems` only.
- `sharingAllowed` takes the `PlanEntry` (signature `(entry: PlanEntry): boolean`) and reads `entry.pages ?? []` itself. The `.filter` near line 379 passes the entry.
- Add one accept branch. It holds when all of these are true: `routeKey(entry.route) === '/'`, `isLanding(entry)`, the pages are exactly two, one is `home`, and exactly one matches `/^city\/[^/]+$/`. No office count.
- Keep the two existing branches as written (D2): `pages.length <= 1`, the one-service same-level branch, and the `cityPages.length === 1 && sameSet(pages, ['home', cityPages[0]!])` branch.
- `routeKey` and `isLanding` already exist in the file. Reuse them. The `city/<c>` regex already appears in `pageProblems` as `cityPages`. Reuse that pattern rather than adding a module-level helper.
- Owned path: `.claude/skills/arch-create-ia/scripts/ia-plan.ts`. Shared test resource: none (the ia-spine recordings are read-only). Must land first: the test commit `f874bcf9a` (already on the creation commit).
- Worktree: `/home/ivan/.akrogon/worktrees/framework/multi-office-home-u1`, created at `f874bcf9ac024876a56ef4c9b70fe6546155b3cc`.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. Tests are locked after planning. Exception: none for workers. Return a mismatch.
- Do not touch `mergeProblems`, `geoProblems`, `entryProblems` or navigation checks. The plan (D3) observed they need no change. Exception: a revised brief from A.
- Do not edit `contracts.md`. Another unit owns it.
- Do not add comments, docstrings or refactors outside `pageProblems`. The diff must stay minimal.
- Never run any `git stash` subcommand. Every worktree shares one stash. To check base behaviour use a second worktree of the base. To set work aside, make a WIP commit, and before returning `git reset --soft f874bcf9ac024876a56ef4c9b70fe6546155b3cc` and make the one returned commit.
- Never stop a process by command-line pattern (`pkill -f`, `killall`). Use `akrogon stop-run <run-id>`.

Reasons restated: tests are A's proof, other functions are out of scope by plan D3, contracts.md is unit 2's path, the stash is shared, and pattern kills hit other leaves. A mismatch with evidence goes back to A; only a revised brief widens scope.

## 6. Ordered steps

1. In the worktree run `bun install --frozen-lockfile --backend=copyfile`.
2. Run the targeted test and see it red (criterion 1).
3. Edit `pageProblems` in `ia-plan.ts` per section 4.
4. Run the targeted test green (criterion 1), then the whole file (criterion 2).
5. Run `bunx biome lint .claude/skills/arch-create-ia/scripts/ia-plan.ts` and `bun run skills:typecheck`.
6. Commit once: `fix(arch-create-ia): / may hold one office landing beside home at any office count`. No co-author line.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-mo-c1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "mo-c1"`
- `akrogon run-check --name u1-ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`
- `akrogon run-check --name u1-lint -- bunx biome lint .claude/skills/arch-create-ia/scripts/ia-plan.ts`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

Done when criteria 1 and 2 are green on your commit, lint and typecheck exit 0, and one commit holds the change. Cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
