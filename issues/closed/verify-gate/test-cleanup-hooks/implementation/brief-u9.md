# Sub-brief U9: harness/meta verdict pass

## 1. Goal

Judge every assertion/scenario in your owned test files per plan decisions D3–D6, apply keep-repairs, replacements and deletions inside owned paths only, and write the verdict table. Plan IDs: D1, D3, D4, D5, D6, D9 (you never touch `package.json` or `checksums.json`).

## 2. Acceptance criteria

1. `verdicts/u9.md` exists in your worktree root: one row per assertion/scenario group per owned file — `id | file | verdict | guarded guarantee | evidence | surviving/replacement proof path | seeded-break result`.
2. Every `keep` names the guarantee; every `merge`/`replace`/`advisory` names a surviving proof inside your owned paths (or a `*.test.ts` you create); every `delete` records why no guarantee is guarded.
3. Every removed/replaced/advisory check has an added-or-kept proof failing on a seeded break and passing without it — run once, record.
4. `keep` verdicts get the cheapest-level repair.
5. Missing-evidence rows stay `open`; files byte-identical.
6. `bun test --isolate ./.claude/hooks/tests` passes after your edits.
7. Only owned files are created/modified/deleted.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-hooks/plan.md` (D1–D11)
- `.claude/hooks/AREA.md`, `.claude/hooks/README.md`
- `.claude/hooks/tests/harness/{index.ts,run-hook.ts,spec-sandbox-preload.ts,temp-project-root.ts,state-fixtures.ts}`, root `bunfig.toml`
- `.claude/hooks/scripts/{scan-skill-shape.ts,scan-section-shape-alignment.ts,run-with-root-state-guard.ts,generate-checksums.ts}` — sources under test.

## 4. Owned paths and changes

Test files (each `*.test.ts` under `.claude/hooks/tests/`):
`scan-skill-shape`, `scan-section-shape-alignment`, `hook-syntax`, `hooks-selftest-hermeticity`, `spec-sandbox-paths`, `temp-project-root`, `state-fixtures`, `fork-scratch`, `checksum-utils`, `hash-canonical`, `git-ops`, `run-with-root-state-guard`
Plus `fixtures/spec-root-probe.ts` (shared consumer `hooks-selftest-hermeticity` is yours; `spec-sandbox-paths` is also yours).
Non-`*.test.ts` loose files in scope for verdict rows only (edit per verdict): none — the scanner scripts and `scan-assertion-inventory.ts`/`context-loading-coverage.md`/`checksums.json` verdicts belong to U12; do not touch them.
`hooks-selftest-hermeticity` may spawn `bun`/`git` — follow the git-negative-scratch lesson (2026-09-30): scratch outside any Git repo.

New `*.test.ts` you create and `verdicts/u9.md` at worktree root are yours. Nothing must land before you.

## 5. Do-not, reasons and exceptions

- No edits to `package.json`, `bunfig.toml`, `checksums.json`, `tests/harness/*.ts`, `tests/scan-*.ts`, `tests/context-loading-coverage.md`, `tests/test-satellite-network-paths.ts` — owned by U12; exception: none, record deferred rows.
- No hook source edits outside `tests/` — this leaf judges tests; exception: none.
- `advisory` only where a named person consumes the signal; name them.
- Needs in unowned files = mismatch return with evidence. Exception: revised brief from A.
- Restated: owned-paths and no-source-edits are hard boundaries; escape is a deferred row to U12 or a mismatch return.

## 6. Ordered steps

1. Read each owned file fully; judge per D4.
2. Write `verdicts/u9.md`; `open` where evidence is missing.
3. Apply keep-repairs/replacements; seed a break per removed/replaced check; record fail/pass.
4. Check `package.json` before deleting a script-named file (deferred rows to U12).
5. Run changed tests; fix failures inside owned files.
6. Commit one commit; return the report.

Advisory size: ~12 files, under 60 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c` then from worktree root: `bun test --isolate ./.claude/hooks/tests` (scope with file args while iterating).

## 8. Done-when, evidence and report

Commit; return commit ID, verdict path, seeded-break results, outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
