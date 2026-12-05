# Brief: T1-U6 — pages-deploy shutdown-core + factory-update liveness + fixture-harness-proof (+ protected runner verdict)

## 1. Goal

Audit the test files listed below and produce their verdict-table sections with plant evidence. You do NOT apply deletions: the executor wave (X1) applies them after the objection pass finalizes the tables — verdicts stay reversible until then. Your worktree commits nothing. This is a T1 audit unit: files are unprotected and your verdicts are real.

Files:
- `.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts` (design: 401 lines, 14 cases)
- `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` (design: 226 lines, 11 cases)
- `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` (design: 219 lines, 14 cases)

Correct paths if needed — locate the files first.

## 2. Numbered acceptance criteria

1. `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t1-u6.md` exists with one `## file:` section per file, each with a correct inventory count enumerated from the live source (not the design's counts — loops count each generated variant as its own inventory line, titled `<loop title> :: <variant>`), header annotations `| resources: <shared resources or none>` and `| scriptline: <package.json script name or manual-command for zero-line files>`, one `- case: <exact title>` line per case and one `- verdict: <title> | code: <CODE> | reason: <one line>` row per case.
3. Runner verdict (plan D13/D9): `.claude/skills/admin-factory-update/test/run-fixtures.ts` is protected — its verdict is forced KEEP and the file stays byte-unchanged. Record the row anyway (`## file: .claude/skills/admin-factory-update/test/run-fixtures.ts inventory: 1`, case title `run-fixtures.ts runner-body`, `code: KEEP`, reason naming the protection).
2. Verdict codes per plan D6: KEEP (reason names the concrete outcome guarded), DUP (requires `| catcher: <exact test title>` of the still-green test that fails on the defect this case plants, and the catcher must be in this same file, your own unit's files, an unowned hooks-area spine, or a C-protected file per plan D14 — never a file owned by another unit or leaf, never a live/N1-waiting file), CAUGHT (same catcher rules), TEXT (tautological or text-echo assertion), GONE (surface removed), NOFAIL (case cannot fail: no assertion, unconditional pass). Keep-verdict reasons name the outcome honestly after reading the case.
3. Plant discipline per plan D15/D8: every DUP verdict's catcher demonstration is planted in a scratch copy (`rsync -a --exclude=node_modules --exclude=.git` of the worktree into `/home/ivan/.akrogon/scratch-deploy-audit-t1-u6/` + node_modules symlink + `git init` + base commit + `AKROGON_BASE=HEAD` on recorded runs there), the red output recorded through `akrogon run-check`. Deletions of risk-area cases (destructive deploy protection, account-mismatch/spend protection, login/access checks, money/spend accounting, data loss, outside-service calls) additionally require a planted defect showing the full lane run goes red without the case — otherwise the case stays. All plant runs strip or override NODE_ENV in the spawn env (lesson 2026-12-01).
4. You commit nothing anywhere in the worktree — no edits at all. Plant work happens in the scratch copy only.
5. No edits outside your file list. No `package.json` edits (F1 owns them). No fixture byte edits (F1 owns them). No edits to any `run-fixtures.ts` body — runner verdicts are rows in your table, nothing more.
6. Files with zero `test()` calls (flat scripts) are enumerated as one case titled `<basename> script-body` per plan D20, verdict reasoning over what the body actually asserts.

## 3. Read-first list

- Leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` — D4, D5 (your unit row), D6, D8, D13, D14, D15, D20 and the implementation notes.
- Your files fully, plus the harnesses and shared helpers they import.
- The product surfaces under test where needed to judge GONE/TEXT honestly.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t1-u6.md` by absolute path (outside any git tree — correct and intended; create `verdicts/` if missing).
- You own: the verdict table only (audit authority over the listed files). Shared test resource: any `_helpers`/shared module also imported by files outside your list — edits there need every consumer named in the commit message, and prefer not editing at all. Consumed output: none. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.

## 5. Do-not, reasons and exceptions

- No live or paid runs: never execute lanes hitting Cloudflare, DataForSEO, PageSpeed or any outside service; `live` directories are off-limits (plan N6). Exception: none.
- Do not delete a case whose verdict row is missing its required plant evidence — a deletion without its proof is the leaf's core defect. Exception: none.
- Do not write verdict rows for cases you have not read. Exception: none.
- No refactors, no unrequested improvements, no edits to protected files (the three C-flagged deploy tests, factory-update `run-fixtures.ts`). Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing it.
- Standing exclusion: never `git stash` — shared across worktrees; use a second worktree of the base for base behavior. WIP replacement: commit, then `git reset --soft <creation commit>` and make the unit's returned commit(s) before returning.
- Standing exclusion: unattended commands — no human waits, no poll/sleep loops, slow runs once in foreground with timeout above expected run time, denials re-expressed inside the same grant and identity, no env file paths on command lines, undeclared values are mismatches. No exception.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>`, report unkillable runs as stuck.

Restated: the reasons are deletion legitimacy, protection integrity and shared-host safety; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Read your files and harnesses fully. Enumerate inventories per file. (criterion 1)
2. Write verdict rows per case. Where a delete verdict needs a catcher or plant, do the plant work before writing the row. (criteria 2, 3)
3. Final: `git status` in the worktree is untouched; report with counts, plant citations, delete-verdict list. 

Advisory size: 3 files audited (~850 lines), plants as needed, under 35 turns.

## 7. Commands

- `bun test --isolate ./<path>` per file (`./` prefix mandatory), targeted `-t '<exact title>'` for single cases, each recorded through `akrogon run-check --name t1-u6-<n> -- <cmd>`. Timeouts: foreground, set above expected run time.

## 8. Done-when, evidence and report

Done when the verdict table exists complete with plant evidence, the worktree is untouched, and your report pastes: per-file inventory counts, counts of verdicts per code, plant-evidence citations, the delete-verdict list, notes for A. Kept output through `akrogon run-check`; cite `check <label>: <exit> <path>` lines; `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## A revision (2026-12-05, resumed pass) — overrides earlier lines where they conflict

- Paths above were corrected against the live tree; the authoritative file list is plan.md's unit row plus the design list. Your worktree is the path A gives at launch, created at lane head `c690412e7d3a4277e825099fe1d0ad21d63c3bee` (not 28b9329ceb).
- Runner verdicts (plan D13) go in a `## runner: <repo path>` section of your table (not `## file:`), one row `- verdict: <basename> runner-body | code: <CODE> | reason: <one line>` using only the fixed codes KEEP/DUP/CAUGHT/TEXT/GONE/NOFAIL. There is no REMOVE code. A runner whose package.json line is owned by another leaf (plan D12: `test:cf-domain-purchase:fixtures`, the `verify-connector-fixtures.ts` segment of `test:lens-connector`) can still get a delete verdict only if F1 can carry it out without editing that line; otherwise KEEP with the ownership named.
- Plant evidence per plan D6, cited in the row as `| plant: <log> + <log> + <log>`: (a) the delete candidate red under the plant, (b) the named catcher red under the same plant, (c) the candidate green on the reverted scratch base. Required for every DUP/CAUGHT delete and every `| risk: yes` delete. A "full lane goes red" run is not required beyond that.
- Plan reference numbers in this brief: verdict codes are D4, the table format is D5, plants are D6, catcher limits are D14, zero-case files are D20.
- Ponytail is at `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
