# Sub-brief U3: handoff verdict pass

## 1. Goal

Judge every assertion/scenario in your owned test files per plan decisions D3–D6, apply keep-repairs, replacements and deletions inside owned paths only, and write the verdict table. Plan IDs: D1, D3, D4, D5, D6, D9 (you never touch `package.json` or `checksums.json`).

## 2. Acceptance criteria

1. `verdicts/u3.md` exists in your worktree root with one row per assertion/scenario group per owned file: `id | file | verdict (keep|merge/replace|advisory|delete|open) | guarded guarantee | evidence | surviving/replacement proof path | seeded-break result`.
2. Every `keep` verdict names the guarantee it catches; every `merge`/`replace`/`advisory` row names its surviving or replacement proof inside your owned paths (or a new `*.test.ts` you create); every `delete` row records why no guarantee is guarded.
3. For every check you remove, replace or make advisory, a test you add or keep fails on a seeded break of the guarded behavior and passes without it — run once against a seeded break and record in the row.
4. `keep` verdicts get the cheapest-level repair (assert behavior, not incidental output).
5. Rows with missing evidence stay `open`; their files are left byte-identical.
6. `bun test --isolate ./.claude/hooks/tests` passes from the worktree root after your edits.
7. You create, modify or delete only files inside your owned list below.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-hooks/plan.md` (D1–D11, Verification table)
- `.claude/hooks/AREA.md`, `.claude/hooks/README.md`
- `.claude/hooks/tests/harness/{index.ts,run-hook.ts,spec-sandbox-preload.ts,temp-project-root.ts,state-fixtures.ts}` and root `bunfig.toml`
- `.claude/hooks/infrastructure/handoff.ts`, `handoff-resolver.ts`, `handoff-route.ts` — sources under test; existing pattern to copy: `handoff.test.ts` in-process harness calls.

## 4. Owned paths and changes

Test files (each `*.test.ts` under `.claude/hooks/tests/`):
`handoff`, `handoff-resolver`, `handoff-route`, `validate-handoff-fixtures`, `validate-handoff-schema`, `validate-handoff-schema-at-most-one`, `validate-handoff-schema-landing`, `deliverable-verification`
Plus `fixtures/technical-seo-crawl/` (consumed by `validate-handoff-schema.test.ts`).

New test files you create (prefer extending an existing owned file) and `verdicts/u3.md` at worktree root are yours. Needed interfaces: `bun:test`, preload sandbox, `harness/state-fixtures.ts`. `validate-handoff-schema.test.ts` is ~6.7k lines — judge by scenario groups, not line-by-line; where near-duplicate groups share a guarantee, a single verdict row may cover the group and merge/delete applies per row. Nothing must land before you.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json`, `bunfig.toml`, `checksums.json`, `tests/harness/`, or files outside your owned list: owned by U12 or other units. Exception: none — record a deferred row naming U12.
- Do not change hook source under `.claude/hooks/` outside `tests/` (including `infrastructure/handoff*.ts` and `scripts/validate-handoff.ts`): this leaf judges tests. Exception: none.
- `advisory` only where a named person consumes the signal; name them.
- If an owned file needs a change in an unowned file, return a mismatch with evidence instead of editing it. The exception is a revised brief from A.
- Restated: owned-paths and no-source-edits are hard boundaries because parallel units share worktree conventions; the only escape is a deferred row to U12 or a mismatch return.

## 6. Ordered steps

1. Read each owned file fully (chunk `validate-handoff-schema.test.ts`). For each scenario/group, answer D4: if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?
2. Write `verdicts/u3.md` rows; `open` where evidence is missing.
3. Apply keep-repairs and replacements; seed a break per removed/replaced check, run the surviving proof, record fail/pass.
4. File deletions need no package.json edit unless script-named (check `package.json`); record deferred rows for U12 otherwise.
5. Run the changed-tests command; fix failures inside owned files.
6. Commit one commit; return the report per section 8.

Advisory size: ~8 files (one very large), under 60 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c` then from the worktree root: `bun test --isolate ./.claude/hooks/tests` (scope with file args while iterating). Full run at the end.

## 8. Done-when, evidence and report

Commit your work; return: commit ID, verdict-file path, seeded-break results, command outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
