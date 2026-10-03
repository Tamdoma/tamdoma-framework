# Sub-brief U4: phase-flow verdict pass

## 1. Goal

Judge every assertion/scenario in your owned test files per plan decisions D3–D6, apply keep-repairs, replacements and deletions inside owned paths only, and write the verdict table. Plan IDs: D1, D3, D4, D5, D6, D9 (you never touch `package.json` or `checksums.json`).

## 2. Acceptance criteria

1. `verdicts/u4.md` exists in your worktree root: one row per assertion/scenario group per owned file — `id | file | verdict (keep|merge/replace|advisory|delete|open) | guarded guarantee | evidence | surviving/replacement proof path | seeded-break result`.
2. Every `keep` names the guarantee; every `merge`/`replace`/`advisory` names a surviving proof inside your owned paths (or a `*.test.ts` you create); every `delete` records why no guarantee is guarded.
3. Every removed/replaced/advisory check has an added-or-kept proof that fails on a seeded break of the guarded behavior and passes without it — run once, record result.
4. `keep` verdicts get the cheapest-level repair (assert behavior, not incidental output).
5. Missing-evidence rows stay `open`; their files byte-identical.
6. `bun test --isolate ./.claude/hooks/tests` passes after your edits.
7. Only files in your owned list are created/modified/deleted.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-hooks/plan.md` (D1–D11)
- `.claude/hooks/AREA.md`, `.claude/hooks/README.md`
- `.claude/hooks/tests/harness/{index.ts,run-hook.ts,spec-sandbox-preload.ts,temp-project-root.ts,state-fixtures.ts}`, root `bunfig.toml`
- `.claude/hooks/infrastructure/{phase-actor.ts,phase-precondition.ts}` and `.claude/workflow/` contracts — sources under test.

## 4. Owned paths and changes

Test files (each `*.test.ts` under `.claude/hooks/tests/`):
`phase-actor`, `phase-precondition`, `phase-decomposition-rules`, `validate-phase-sequence`, `phase-advance-replays`, `dispatch-outcome`, `slot-dispatch`, `slot-render`, `step-commit`, `step-commit-disposition`, `walk-receipt`

New `*.test.ts` you create and `verdicts/u4.md` at worktree root are yours. Fixture dirs your tests consume: confirm per file; if a consumed fixture under `tests/fixtures/` is shared with tests you do not own, do not edit it — record a deferred row for U12. Nothing must land before you.

## 5. Do-not, reasons and exceptions

- No edits to `package.json`, `bunfig.toml`, `checksums.json`, `tests/harness/`, or unowned files — owned by U12 or other units; exception: none, record deferred rows.
- No hook source edits outside `tests/` — this leaf judges tests; exception: none.
- `advisory` only where a named person consumes the signal; name them. Inside test files prefer keep/merge-or-replace/delete/open.
- Needs in unowned files = mismatch return with evidence, not an edit. Exception: revised brief from A.
- Restated: owned-paths and no-source-edits are hard boundaries; escape is a deferred row to U12 or a mismatch return.

## 6. Ordered steps

1. Read each owned file fully; judge per D4 (real guarantee breaking — required behavior, security, money/spend, data — would this catch it?).
2. Write `verdicts/u4.md`; `open` where evidence is missing.
3. Apply keep-repairs/replacements; seed a break per removed/replaced check; record fail/pass.
4. Check `package.json` for script-named owned files before deleting (record deferred rows for U12).
5. Run changed tests; fix failures inside owned files.
6. Commit one commit; return the report.

Advisory size: ~11 files, under 60 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c` then from worktree root: `bun test --isolate ./.claude/hooks/tests` (scope with file args while iterating).

## 8. Done-when, evidence and report

Commit; return commit ID, verdict path, seeded-break results, outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
