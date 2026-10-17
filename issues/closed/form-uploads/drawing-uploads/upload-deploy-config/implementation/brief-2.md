# Worker brief 2 — shared r2-lifecycle library (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/upload-deploy-config-u2` (all edits and commits there). You are implementing wave-1 unit U2 of leaf `upload-deploy-config`. U1 owns `deploy-core.ts`/`contracts.ts`/`deploy-log.schema.json` — disjoint paths, lands in parallel.

## 1. Goal

Extract the labelled-rule parse + list/add/re-list machinery out of `.claude/skills/admin-emdash-fleet/scripts/run-setup.ts` into a new shared library `.claude/skills/dev-cf-workers-deploy/scripts/libraries/r2-lifecycle.ts`, so wave-2 unit U4 can reuse it for upload lifecycle rules. `run-setup.ts` imports the helpers back and keeps exporting `SetupRule` as an alias. Plan decision D5; part of done-criterion DC3.

## 2. Acceptance criteria

1. New file `.claude/skills/dev-cf-workers-deploy/scripts/libraries/r2-lifecycle.ts` exports `LabelledRule`, `R2Rule`, `parseLabelled`, `enabledRules`, `parseLockRules`, `parseLifecycleRules`, `ensureR2Rule` with the signatures in §4.
2. `run-setup.ts` imports every moved helper back from `r2-lifecycle.ts` (relative import across skills directories — check how other cross-skill imports work, e.g. grep for `"../..` in `run-setup.ts` imports; the deploy skill's libraries already import across roots — match that) and `export type SetupRule = R2Rule` (or a re-export alias) so existing callers/tests keep compiling.
3. `run-setup.ts` keeps its behavior identical — its `ensureRule` wrapper calls `ensureR2Rule` with the emdash-specific `addTail`, `parse`, `expected`, and `EMDASH_RESOURCE_CREATE_FAILED` as `failureCode`; no emdash logic moves.
4. All existing fleet tests stay green; deploy tests are unchanged and stay green (you change none of them).

## 3. Read-first list

- `.claude/skills/admin-emdash-fleet/scripts/run-setup.ts` — `:34-142` (today: `parseLabelled`, `enabledRules`, `parseLockRules`, `parseLifecycleRules`, `SetupRule`/`LabelledRule` types, `ensureRule` helper).
- `.claude/skills/admin-emdash-fleet/test/setup.test.ts` — existing callers of `parseLockRules`/`ensureRule`-driven flow (read enough to know the exact exports you must keep working).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/` — sibling library files (`wrangler-runner.ts` for the `WranglerRunner` type, `halt-codes.ts` for `HaltCode`); the new file lives here, import style matches.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own:

1. NEW `scripts/libraries/r2-lifecycle.ts` (under `dev-cf-workers-deploy`):
   ```ts
   export type LabelledRule = { name: string; enabled: boolean; prefix: string; detail: string };
   export type R2Rule = { name: string; prefix: string; days: number };
   export const parseLabelled: (stdout: string, detailLabel: "condition" | "action") => LabelledRule[];
   export const enabledRules: (rules: LabelledRule[], daysPattern: RegExp) => R2Rule[];
   export const parseLockRules: (stdout: string) => R2Rule[];
   export const parseLifecycleRules: (stdout: string) => R2Rule[];
   export const ensureR2Rule: (
     runner: WranglerRunner,
     kind: "lock" | "lifecycle",
     bucket: string,
     addTail: string[],
     parse: (stdout: string) => R2Rule[],
     expected: R2Rule,
     failureCode: HaltCode,
   ) => Promise<R2Rule>;
   ```
   `ensureR2Rule` holds the list → `wrangler r2 bucket <kind> add <bucket> <addTail...>` if absent → re-list → halt `failureCode` shape. Verify `WranglerRunner`/`HaltCode` import paths by reading `wrangler-runner.ts`/`halt-codes.ts` in your worktree.

2. `.claude/skills/admin-emdash-fleet/scripts/run-setup.ts`: delete the moved functions/types, import them back, keep `export type SetupRule = R2Rule` (or re-export), keep `ensureRule` as a thin wrapper around `ensureR2Rule` passing the emdash `addTail`/`parse`/`expected` and `EMDASH_RESOURCE_CREATE_FAILED`.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — fleet tests must stay green untouched.
- Do NOT change `EMDASH_RESOURCE_CREATE_FAILED` or any emdash behavior — this is a pure extraction; the only diff in run-setup.ts is the import-back and the `SetupRule` alias.
- Do NOT add lock/lifecycle logic for uploads — that's U4's call-site change in wave 2; you only publish the reusable helpers.
- Do NOT rename `WranglerRunner` or `HaltCode`; import them as-is.
- Mismatch instead of scope change: if `run-setup.ts`'s current shape differs from this brief (e.g. different function names, an already-shared helper), return the mismatch with the actual code — A will revise the brief.

Restated: tests locked, fleet behavior locked, uploads land in U4, return mismatches only.

## 6. Ordered steps

1. Read `run-setup.ts:34-142` and `setup.test.ts` enough to confirm the exact exports in use.
2. Read `wrangler-runner.ts` + `halt-codes.ts` for `WranglerRunner`/`HaltCode` import paths and shapes.
3. Write `r2-lifecycle.ts` with the §4 signatures.
4. Rewrite `run-setup.ts`: remove the moved code, add the import, keep `SetupRule` alias + `ensureRule` wrapper.
5. Run §7 commands; both suites green.

Size: ~2 files, under ~30 turns.

## 7. Commands

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'

# fleet tests must stay green:
akrogon run-check --name "u2-fleet" -- bun test --timeout=120000 ./.claude/skills/admin-emdash-fleet/test/

# deploy tests unchanged-green (they should still pass; only your new file exists):
akrogon run-check --name "u2-deploy" -- bun test --timeout=120000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "emdash|fleet|runSetup"

# typecheck:
akrogon run-check --name "u2-typecheck" -- bun run hooks:typecheck 2>&1 | tail -30 || true
```

If the fleet suite uses a different script name, find it in `package.json` `scripts` and cite that instead.

## 8. Done-when, evidence and report

Done when: `r2-lifecycle.ts` exists with §4's exports, `run-setup.ts` imports them back with `SetupRule` alias intact, fleet tests green, deploy tests untouched, typecheck clean, commits on the worktree HEAD with IDs returned. Cite `check <label>: <exit> <path>` lines.

Fill these four lines verbatim:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
