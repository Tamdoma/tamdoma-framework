# Sub-brief 1: dedup package.json verify entries

## 1. Goal

Remove the two duplicate test reaches from `package.json` `framework:verify*` entries so each alias and each Bun test file runs once across cheap+core (plan D4, D5; leaf brief criterion 1).

## 2. Numbered acceptance criteria

1. `framework:verify:rest-b`'s member list no longer contains `test:backlink-promotion-map` (it stays in `framework:verify:cheap`, which keeps it as the leaf gate).
2. `hooks:selftest`'s body carries `--path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts` (cwd-relative form, no `./` prefix, `=` form). The `test:backlink-audit-spine` cheap entry is untouched — it is the single kept reach.
3. `bun test ./.claude/hooks/tests/verify-aliases.test.ts` from the worktree root passes the three already-written tests: `no executable check alias is reached twice across cheap+core`, `no test file is reached twice across cheap+core scripts`, `hooks:selftest leaves the spine file to its cheap alias via --path-ignore-patterns`. You write and edit no test.

## 3. Read-first list

- `package.json` — the two script bodies to edit (lines for `hooks:selftest` and `framework:verify:rest-b`).
- `.claude/hooks/tests/verify-aliases.test.ts` — the tests above are already committed red; read them only to confirm what they assert.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `package.json` only.
- Must land first: nothing (wave 1).
- Shared test resource: none.
- Edits:
  - `hooks:selftest`: insert `--path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts` into the `bun test` invocation (before the `./.claude/hooks/tests` path arg; flag placement anywhere before the path works).
  - `framework:verify:rest-b`: delete `test:backlink-promotion-map` from the sequential member list. Leave every other member and ordering alone.

## 5. Do-not, reasons and exceptions

- Do not touch any test file or `.claude/guides/testing.md` — tests are locked and the doc is another unit's path. Return a mismatch instead.
- Do not reorder or rename rest-b members — lane layout is verify-lanes-rebalance's scope.
- Do not add a `./` prefix or absolute path to the ignore pattern — bun matches cwd-relative; a prefixed pattern silently matches nothing.
- Do not run `bun install` inside a `sh -c 'bun install ...'` nested in the selftest line — setup already ran in the worktree.
- If the tests above still fail after your correct edit, return a mismatch with the output; do not patch the tests.

Restated: scope is `package.json` script bodies only; any needed test or doc change is a mismatch back to A, never an edit here.

## 6. Ordered steps

1. Read `package.json`; edit `hooks:selftest` and `framework:verify:rest-b` (criteria 1–2).
2. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree (deps not yet installed there).
3. Run `akrogon run-check --name u1-dedup -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` (criterion 3). The `testing.md` test in that file is expected to stay red — it belongs to the sibling unit; only the three named tests must pass.
4. Commit `package.json` alone with a clear message.

Advisory size: 1 file, under 10 turns.

## 7. Commands

`akrogon run-check --name u1-dedup -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` — success = the three tests in criterion 3 pass (the file's `testing.md` test may still fail; that is not yours).

## 8. Done-when, evidence and report

Done when criteria 1–3 hold on your commit. Keep output via `akrogon run-check` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
