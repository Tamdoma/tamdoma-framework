# Brief U5 — approved saved revision

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/agent-content-extraction-u5` (all paths below are relative to it).

## 1. Goal

Approved saved revision: downstream reads the mirror, re-extraction diffs against it (plan D7 + Implementation notes 2026-10-08). Proves brief criterion 7.

## 2. Numbered acceptance criteria

- AC1: new `scripts/approved-page-data.js` with `save` (copy check-passed page-data files to `<data-root>/_approved/<relpath>`, offer runs under the offer data root) and `diff` (unified drift report naming files, exit 1 on drift, prints the `check-extracted-entries.js` rerun line; exit 0 silent-ish when clean).
- AC2: fixtures prove save round-trip (identical copy), drift diff (one changed value → exit 1, file named, rerun line printed), clean diff (exit 0), and offer-root mirroring.
- AC3: `content-extraction.md` Step 4 becomes "approve saved revision" (save after the post-extraction check passes; re-extraction diffs + reruns the check). Read the U1-landed Step 4 text first — U1 rewrote this region.
- AC4: `page-assembly.md` import steps read from `_approved/` (retarget lines only, no flow rewrite).
- AC5: `bun run test:approved-page-data` (new script, wired into `framework:verify:rest` beside U2's landed token) passes; one deliberate break (tamper a mirrored copy → diff red), then reverted.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 4, U1-landed text)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (data-import steps: "Import page data", route-projection consumption)
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` (verifier pattern to copy for the new fixture runner)
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (U2-landed; only to quote the exact rerun command line)
- Copy this pattern: `verify-extract-template-family-fixtures.ts` + `test/extract-template-family-fixtures/` layout.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: U1 (same-file Step 4 region), U2 (check CLI path for the rerun line + adjacent `package.json` token). Owned paths: `scripts/approved-page-data.js` (new), `scripts/verify-approved-page-data-fixtures.ts` (new), `test/approved-page-data/` (new fixture root), `content-extraction.md` Step 4 section, `page-assembly.md` import lines, `package.json` (one script + one token). Shared test resource: none.
Binding facts: mirror preserves relative paths; byte-equality is never gated (drift is reported, never auto-overwritten). Keep the unified diff small (per-file headers + changed lines; reuse `node:util` diff or a minimal line diff — no new dependency).

## 5. Do-not, reasons and exceptions

- Do not auto-overwrite the mirror on drift — drift is reported for a human/agent decision. Reason: approved means approved. Exception: none.
- Do not gate byte-equality anywhere — no identical-regeneration promise. Reason: locked design. Exception: none.
- Do not rewrite `page-assembly.md` flow — retarget input paths only. Reason: minimal diff. Exception: none.
- Do not touch U2's CLI, U4's kit, render, or spine surfaces. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Reasons restated: approval semantics and minimal diff protect review and siblings; the only exception path is a revised brief from A.

## 6. Ordered steps

1. Fixtures + verifier first (AC2): save/drift/clean/offer cases; run direct → red (no CLI yet).
2. `approved-page-data.js` (AC1): save + diff; verifier → green.
3. Doc edits (AC3–AC4).
4. `package.json` wiring + `bun run test:approved-page-data` green (AC5); deliberate-break red check, revert.
5. Run section-7 commands.
- Advisory size: 4 files/dirs + 2 doc sections, under 20 turns.

## 7. Commands

Run from the worktree, in order:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`
- `export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416` then `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted: `bun run test:approved-page-data`
- A runs criterion proof and every `checks` command separately; run only the above.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted command results. A commit changing an existing test file matched by `src/test-files.ts` ends its message with a `Test-Change: <exact path> <source and reason>` trailer per changed old test file. Commit only this chunk in the worktree; return the commit ID, changed-test output, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
