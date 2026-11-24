# Brief 5: U5 — package.json script + zod dependency (plan D5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/reference-apply-port-u5`, created detached at commit `7594fb2fb9`.

## 1. Goal

Declare `zod` and add the `SK/test/` runner script so criterion 4 holds: one `package.json` script runs `bun test` on `.claude/skills/arch-create-analytics-config/test/`, exits 0, and is listed in `framework:verify:cheap`; `bun install --frozen-lockfile` succeeds after `bun.lock` is updated.

## 2. Acceptance criteria

1. `package.json` `dependencies` gains `"zod": "^4.6.5"` (matches the top-level `zod` the lockfile already resolves).
2. `package.json` `scripts` gains `"test:analytics-config": "bun test --isolate ./.claude/skills/arch-create-analytics-config/test/"` and `framework:verify:cheap` lists `test:analytics-config` in its script list.
3. `bun.lock` updated by `bun install` (never hand-edited); `bun install --frozen-lockfile` exits 0 afterward.
4. `bun run test:analytics-config` exits 0 and runs the test files in that directory (the port landed `apply-gtm-api.test.ts` on your HEAD).
5. One commit contains `package.json` and `bun.lock` only.

## 3. Read-first list

- Leaf `plan.md` (D5): `/home/ivan/Work/infra/tamdoma/framework/issues/open/analytics-apply-port/reference-apply-port/plan.md`.
- `package.json` — the `scripts` block; `framework:verify:cheap` is the long `bun run --parallel` line.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `package.json`, `bun.lock` only.

`apply-gtm-api.ts` imports `zod` (`import { z } from "zod"`) and `skills:typecheck` covers `.claude/skills/**/*.ts` — that is why zod is a dependency, not devDependency.

Steps: edit `package.json` (two additions, sorted in place per the file's existing ordering — `zod` goes alphabetically in `dependencies` after `yaml`? no: follow the file's current sort; `test:analytics-config` sorts near the other `test:*` entries; append the name at the end of the `framework:verify:cheap` list or beside the analytics names, matching the list's existing grouping), then `bun install`, then verify.

Must land first: U1's `SK/test/apply-gtm-api.test.ts` (present on your creation commit).

## 5. Do-not, reasons and exceptions

- Do not hand-edit `bun.lock` — it is generated; only `bun install` writes it.
- Do not add any other dependency or script — scope is exactly criterion 4.
- Do not reorder or rewrite unrelated `package.json` lines — smallest diff.
- Do not run `git stash` — worktrees share one stash; set work aside as a WIP commit, and before returning `git reset --soft 7594fb2fb9` and commit once.
- Write no test and edit no test file.
- Return a mismatch if `bun install` changes `bun.lock` beyond the zod entry and its resolution, or if the new script is red for a reason outside `package.json`.

## 6. Ordered steps

1. Add `"zod": "^4.6.5"` to `dependencies`; add the `test:analytics-config` script; add its name to `framework:verify:cheap`.
2. `bun install` (updates `bun.lock`), then `bun install --frozen-lockfile`.
3. `akrogon run-check --name u5-sk-tests -- bun run test:analytics-config`.
4. `akrogon run-check --name u5-decl -- bash -c 'grep -q "\"zod\"" package.json && grep -q "test:analytics-config" package.json && grep -o "framework:verify:cheap.*test:analytics-config" package.json && echo PASS'`.
5. Commit `package.json` and `bun.lock` once: `feat(analytics-apply): declare zod and add analytics-config test script`.
6. Report per section 8.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```
akrogon run-check --name u5-sk-tests -- bun run test:analytics-config
akrogon run-check --name u5-decl -- bash -c '<the grep assertion above>'
```

No other test command is named; run none.

## 8. Done-when, evidence and report

Done when both checks exit 0, `bun install --frozen-lockfile` exits 0, the new script runs the directory's tests green, and the commit ID is returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
