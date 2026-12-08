# Sub-brief U5 — thin-build trim

Worktree: /home/ivan/.akrogon/worktrees/framework/site-build-spine-trim-u5. Creation commit: 2b138838597f56d5968d624f2b8914faf46267af.

## 1. Goal

Trim `thin-build.test.ts` per plan decision D9: drop the Chromium stacking case, keep the four static-HTML member cases. You own exactly:

- `.claude/skills/dev-build-astro/test/thin-build.test.ts`

No fixtures, no other files.

## 2. Numbered acceptance criteria

1. The Chromium stacking case (`thin rendering: stacked notes share one surface` describe, including its playwright/browser machinery if no other case uses it) is removed; the four static-HTML member cases (full/single/empty/prose) are kept byte-for-byte as assertions. After-run green via junit; normalized testcase diff vs `implementation/baseline/thin-build.xml` (5 cases) shows exactly the one dropped case.
2. If the drop leaves unused imports/helpers (playwright chromium import, browser launch helpers), remove exactly the dead machinery the drop orphaned — nothing more. If any other test file imports those helpers, do NOT remove shared machinery — check with git grep first; `.claude/skills/dev-build-astro/test/` sibling tests may share helpers.
3. Planted red recorded: remove one item from the full-faq fixture copy inside the test's temp construction in place (edit test data temporarily — no: plant it on the fixture input the test consumes, in place, restore after) → thin-marker assertion red. Concretely: temporarily edit the fixture/input the `full member` case consumes so one faq item is missing, run the file red, capture output, `git checkout` restore. Capture through `akrogon run-check --name u5-red-thin`.
4. No file added or edited outside the owned test file.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/test/thin-build.test.ts` (whole file)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/baseline/thin-build.xml`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/ledger-u4.md` — pattern for a small ledger (completed sibling)

## 4. Change list and needed interfaces

The drop reason for the ledger: the Chromium case asserts visual stacking (padding collapse, computed colors) — rendering cosmetics, not a pipeline verdict (R-DETAIL-adjacent); the thin-state mechanism is fully exercised by the static dist markers the same build emits in the four kept cases.

Ledger file: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/ledger-u5.md` — KEEP/DROP lines, the dead-machinery list with grep proof nothing else imports it, planted-red log path, junit diff result. Copy the after junit XML into the leaf implementation folder.

## 5. Do-not, reasons and exceptions

- Do not write new test files or permanent tests. Exception: none.
- Do not edit outside the owned file. Exception: none.
- Do not weaken the four kept cases. Exception: none — unexplained red is a mismatch return.
- Never `git stash`; commit WIP and squash with `git reset --soft <creation commit>` before returning. Reason: one stash shared across all worktrees.
- Unattended commands only: no human waits, no poll loops, slow commands once in the foreground with timeout above expected run time. Harness denials re-expressed inside the same grant only; no permitted formulation is a mismatch with the denial verbatim. Reason: no human answers a seat's command.
- Mismatch instead of scope change; exception is a revised brief from A.
- Planted-red mutations are temporary edits restored immediately after capture — never committed.

Restated: the four kept cases and other files are untouchable; the only escape is a mismatch return to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read the file and baseline XML.
2. Run the untrimmed file once green to confirm your environment: `bun test --isolate ./.claude/skills/dev-build-astro/test/thin-build.test.ts` through run-check.
3. Remove the Chromium case; grep for orphaned helpers/imports; remove only what the drop orphaned and nothing else references.
4. Run green + junit: `bun test --isolate --reporter=junit --reporter-outfile=<path> ./.claude/skills/dev-build-astro/test/thin-build.test.ts` through run-check; normalized diff vs baseline = exactly the dropped case. Copy XML to leaf implementation folder (criterion 1).
5. Planted red per criterion 3; capture; restore.
6. Write ledger-u5.md; `git reset --soft` + single commit ending with `Test-Change: .claude/skills/dev-build-astro/test/thin-build.test.ts leaf plan D9 chromium-case drop` trailer. Fill report lines.

Advisory size: 1 file, under 30 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/dev-build-astro/test/thin-build.test.ts` (junit variant for the after-run)
- All evidence through `akrogon run-check`; never `akrogon verify`.

## 8. Done-when, evidence and report

Done when all criteria hold with run-check citations, ledger written, one commit carries everything.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
