# Sub-brief 1: verbatim data-file claim resolution (plan U1, D1)

## 1. Goal

Every page-map `data_file` claim resolves verbatim: the `_approved` rewrite is removed from `route-pairing.ts`. Plan decision D1; lock #774 D1.

## 2. Acceptance criteria

- A claim `src/data/_approved/pages/x.json` reads that file; a claim `src/data/pages/404.json` reads that file even when `src/data/_approved/` exists (no mirror probe).
- One file claimed by two routes still halts `PAIRING_AMBIGUOUS_ROUTE`; a claimed file that does not exist still halts `PAIRING_UNMATCHED_FILE`; skip reasons (`.ts`, `_*`, `shared/`) unchanged.
- The new hook test `claims resolve verbatim: an approved-mirror page and a finalize status page pair side by side` in `page-map-data-pairing.test.ts` passes its pairing half (its unclassified half needs U2's `home` key; see step note).
- New fixtures `pass-verbatim-status-mirror` and `halt-pairing-ambiguous` advance: the halt fixture passes; the pass fixture no longer halts `PAIRING_UNMATCHED_FILE` on `src/data/_approved/pages/404.json` (it may still fail on the unclassified `home` key until U2 lands — see commands).

## 3. Read-first list

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` — the file you edit
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types.ts` — `RenderCoverageHalt`, `SkippedFile`
- Reference: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` — the same file with this exact change applied; copy its shape
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` only.

- Delete `APPROVED_SEGMENT`, `resolveClaimPath`, `hasApprovedSegment`, the `mirrorRoot`/`mirrorExists` probe, and the now-unused `existsSync` import (keep it only if still referenced — check).
- `const resolved = join(projectPath, entry.data_file);` verbatim, with the Buffalo comment about claims recording the file each page imports.
- Keep `SRC_DATA_PREFIX` (used by `skipReason`), the `seen` ambiguity guard, skip reasons, and both halt codes unchanged.
- Add no fallback, no new behavior beyond this.

Chunk prerequisites: none. Shared test resources: none. Worker worktree commit: `223d5281b84c2a381e05bf6c74c9c77dad23431d`.

## 5. Do-not, reasons and exceptions

- Do not edit `data-extractor.ts`, `coverage-core.ts`, `INDEX.md`, fixtures, or any test file — other units own them; a planned test that stays red after your change is a mismatch returned to A, never a test fix.
- Do not add `src/data/_approved` handling anywhere else; verbatim means no rewrite, no probing.
- Never run any `git stash` subcommand — all worktrees share one stash and a pop can lift a sibling's edit. To check base behavior use a second worktree of the base. To set work aside, commit it, then `git reset --soft 223d5281b84c2a381e05bf6c74c9c77dad23431d` before making your final single commit.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A authorizing it.

Reasons restated: one claim = one real path keeps pairing honest (the page map already records the imported file); the mirror probe caused the reported `PAIRING_UNMATCHED_FILE` on status pages.

## 6. Ordered steps

1. Read `route-pairing.ts` and the Buffalo reference file.
2. Apply the verbatim-resolution edit (criteria 1-3).
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree (deps are not installed there).
4. Run the targeted commands in section 7; record results.
5. Commit only `route-pairing.ts` as one commit; return the commit id.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts` — expect the verbatim test to pass its pairing asserts. Note: this test also asserts zero unclassified fields, which needs U2's `home` classification landing on the lane; if it still fails on `unclassified` only (not a halt), report that as expected-pending, not a mismatch.
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-ambiguous` — expect PASS.
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-missing-file` — expect PASS (kept halt).
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page` — expect PASS.

## 8. Done-when, evidence and report

`route-pairing.ts` resolves claims verbatim, section-7 commands show the results above, one commit holds the diff. Report commit id, files changed, test output (kept via `akrogon run-check --name <label> -- <cmd>` citing its `check <label>: <exit> <path>` line), limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
