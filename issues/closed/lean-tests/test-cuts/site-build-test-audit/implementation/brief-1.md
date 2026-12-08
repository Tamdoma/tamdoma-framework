# Worker brief U1 — audit: analytics family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u1` (created detached at lane HEAD `4445b4bcc47df2290d6b272ee114ac7881db6fc8`, no prerequisite chunks).

## 1. Goal

Audit every test case in the analytics family and write its verdict table, per plan.md decisions D4, D5, D6, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U1.md` exists and covers every case of these 4 files (owned paths, 2,145 lines, ~88 cases):
  - `.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` (1208 lines, T1 often-changed 15x — audit this file FIRST)
  - `.claude/skills/arch-create-analytics-config/test/click-selector.test.ts` (336 lines)
  - `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` (395 lines)
  - `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` (206 lines, T1 6x)
- Every inventory case has exactly one verdict row with a valid code and a non-blank one-line reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant: <run-check log path>` evidence produced by a real plant in a scratch copy.
- Runner verdict sections `## runner:` exist for `arch-create-analytics-config/test/run-fixtures.ts` (the `test:consent-jurisdiction` runner), `scripts/verify-analytics-apply.js` (`test:analytics-apply-gate`), `scripts/verify-gtm-import.js` (`test:gtm-import-gate`), each with code and reason.
- File headers carry `| resources: browser|server|build` where applicable and `| scriptline: <script name>` naming the verify line each file feeds (`test:analytics-config` dirscan, `test:open-event-items`).

## 3. Read-first list

- The leaf design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/design.md` — cut-rule/flaky/fixtures/wiring verbatim sections.
- The leaf plan `plan.md` (same folder) — D4-D8, D13, D14 are binding on you.
- `.claude/skills/dev-build-emdash/test/spine.test.ts` — NOT your area; instead read what end-to-end coverage exists for analytics: check `.claude/hooks/tests/` and the leaf family for kept end-to-end tests before any CAUGHT verdict.
- `learnings/LESSONS.md` (in your worktree) — esp. 2026-09-13 (`bun test` needs `./` prefix), 2026-10-16 (no git stash), 2026-11-01 (plants must target verifiable state), 2026-12-01 (NODE_ENV leak into builds).
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

You change nothing in the worktree. You write exactly one file: the verdict table (absolute path above, outside git). Table format per plan D5:

```
## file: <repo path> inventory: <n> [| resources: ...] [| scriptline: test:...]
- case: <exact test title>
...
- verdict: <case title> | code: <DUP|CAUGHT|TEXT|GONE|NOFAIL|KEEP> | reason: <one line>[ | catcher: <path>][ | risk: yes][ | plant: <run-check log path>]
- batch-objection: (leave blank — objection pass fills)
- batch-answer: (leave blank)
```

For files with zero delete verdicts, still enumerate every case row. Runner sections: `## runner: <script-or-file>` then `- verdict: runner | code: <CODE> | reason: <one line>`. Verdict codes: DUP = duplicate of a named test; CAUGHT = a kept end-to-end test catches the same defect; TEXT = all asserts are text checks on framework files; GONE = tests a deleted part; NOFAIL = cannot fail; KEEP = kept, naming the outcome it guards. DUP/CAUGHT rows name the catcher (same file, same unit, protected file, or spine outside every audit leaf — cross-unit/cross-leaf catchers are forbidden, D14).

Plants (D6): required for every DUP/CAUGHT delete and every delete marked `| risk: yes` (login/access, money/spend, data loss, outside service). Procedure: `rsync -a --exclude=node_modules --exclude=.git <your worktree>/ /home/ivan/.akrogon/scratch-sbta-U1/` then `ln -s <worktree>/node_modules` inside it, `git init` + one base commit. Apply the defect, run the deleted-candidate file red, run the named catcher red under the same defect, revert with `git checkout -- .` and run the candidate control green. Every run through `akrogon run-check --name plant-<short>-<n> -- <cmd>`. `bun test --isolate ./<path>` with the `./` prefix mandatory.

## 5. Do-not, reasons and exceptions

- Never edit or delete any file in the worktree: you are the audit unit; executors delete later. No exception.
- Never commit: your output is the table only. No exception.
- Never run `git stash` (shared stash can lift sibling workers' edits; the reason is cross-worktree corruption, no exception). To inspect base behavior use your worktree as-is — the lane HEAD is the base.
- Never run `pkill`/`killall`/pattern kills — they hit other leaves' workers; use `akrogon stop-run <run-id>`.
- Return a mismatch with evidence instead of changing scope, a verdict format, or these rules; the exception is a revised brief from A.
- Run commands unattended: no prompts, no poll/sleep loops; slow commands run once in the foreground with the tool timeout above their expected time. Re-express harness denials inside the same grant; when impossible, return a mismatch with the denial verbatim. No env file paths on command lines; an undeclared needed value is a mismatch.
- Restated: you write the table and plant evidence only; everything else is a mismatch return.

## 6. Ordered steps

1. Read design.md fork sections and plan.md D1-D20.
2. For each owned file, T1 members first: read the file whole, read the product source it exercises, enumerate its live cases exactly as written (`grep '^test('`/source read), check `git log --since=2026-11-05 --follow --oneline -- <file>` and `git log` history for real-defect catches.
3. Decide each verdict. For risk-area judgment mark `| risk: yes` on rows touching login/access, money/spend, data loss, outside services.
4. Run required plants in the scratch copy; record run-check log paths.
5. Write the runner verdicts after reading each runner and its product surface.
6. Fill the table completely, then self-check: every inventory case has a row; every DUP/CAUGHT has catcher+plant.

Advisory size: 4 files, 3 runners, up to ~40 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

Targeted commands you may run: `bun test --isolate ./.claude/skills/arch-create-analytics-config/test/<file>` per file inside scratch or worktree for inventory/plant purposes; `akrogon run-check` wrapping every evidence-producing run. Never run `akrogon verify` or whole lanes.

## 8. Done-when, evidence and report

Done when: the table exists complete per section 2, all required plants recorded with red/red/control-green triplets. Report in your return:

Changed files and reasons: <paths and why — expected: only the verdict table>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
