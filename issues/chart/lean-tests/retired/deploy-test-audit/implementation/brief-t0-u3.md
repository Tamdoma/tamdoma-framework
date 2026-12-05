# Brief: T0-U3 — pages-deploy network-deploy.test.ts (protected rescue audit + fixes)

## 1. Goal

Audit `.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` (R2 rescued, protected C-flag), produce its verdict-table section, and land the A5 cause fixes for its rescued cases. The file is protected: KEEP rows everywhere, no edits to the test file itself. You commit the cause fixes (helpers/product sources) in your worktree — this unit owns the file exclusively for the audit but the file itself stays byte-unchanged.

## 2. Numbered acceptance criteria

1. `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t0-u3.md` exists with exactly one `## file: .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts inventory: <n>` section (design says 25 cases/555 lines — enumerate from live source), header annotations `| resources: build server` (correct per your read) and `| scriptline: test:cf-pages-deploy`, one `- case:` line and one `code: KEEP` verdict row per case with reason `protected (C): guards <outcome>` — honest outcome naming per case.
2. A5 cause fixes for the rescued cases (rescue-pack):
   - `run-network failed log resolves FAILED through the dispatch-context reader` — rescued 1x, timeout=yes (2026-11-28).
   - `a site owing a deploy that is not in a deployable state is reported, not deployed` — rescued 1x, timeout=yes (2026-11-28).
   Per case, per plan D10: read the harness mechanism end to end, write the cause hypothesis, attempt forced reproduction in scratch (shape: `rsync -a --exclude=node_modules --exclude=.git` into `/home/ivan/.akrogon/scratch-deploy-audit-t0-u3/` + node_modules symlink + `git init` + base commit + `AKROGON_BASE=HEAD`; stress the resource; strip/override NODE_ENV in spawn env), record through `akrogon run-check --name rescue-u3-<n> -- <cmd>`. Unforceable after honest attempts: record attempts and reasoning — accepted outcome. Apply the minimal fix in the correct surface (helpers or product sources — never the protected test file), re-verify green, commit. Trailer rule: a commit carrying a test edit/deletion gets the one-line `Test-Change:` trailer generated exactly by the plan appendix "trailer generation script shape"; product-only commits carry none.
3. If a rescue cause genuinely lives inside the protected test file's own body: do not edit it; write the evidence and proposed edit in your report for A.
4. You may not touch any other unit's files (deploy-core x2, redeploy-reconcile, media-range, everything in T1/T2), package.json, fixtures, or `_helpers` shared modules without naming every consumer you checked in the commit message.
5. Green verification run of the affected lane after your fixes: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` green, recorded through run-check.

## 3. Read-first list

- Leaf plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` D4-D6, D9, D10, D13, D15.
- `implementation/rescue-pack.md` in the leaf folder.
- `.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` fully, plus its harness and the dispatch/run-network machinery it exercises (follow the imports into scripts and shared libraries).
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Write the verdict table by absolute path (outside any git tree — correct and intended).
- Edit and commit in your worktree: helper/product-source fixes only.
- You own: the audit of network-deploy.test.ts, the verdict table file, the fix surface the diagnosis lands on. Shared test resource: none. Consumed output: none. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.

## 5. Do-not, reasons and exceptions

- Never edit network-deploy.test.ts — protected byte-for-byte. Exception: none; in-file causes go to your report.
- No live or paid runs against Cloudflare or any outside service. Exception: none.
- No refactors or unrequested improvements; no fixture edits. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Standing exclusion: never `git stash`; second worktree of the base for base behavior. WIP replacement: commit, then `git reset --soft <creation commit>` before returning.
- Standing exclusion: unattended commands — no human waits, no poll/sleep loops, foreground runs with adequate timeouts, denials re-expressed inside grant and identity, no env file paths, undeclared values are mismatches. No exception.
- Do not stop processes by command-line pattern; `akrogon stop-run <run-id>`; report unkillable as stuck.

Restated: the reasons are protection integrity and shared-host safety; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Read the file and harness fully. Enumerate inventory. (criterion 1)
2. Write the verdict table. (criterion 1)
3. Diagnose both rescued cases; forced reproduction attempts in scratch; fix causes minimally in helpers/product; re-verify; commit. (criteria 2, 3)
4. Green verification run recorded. (criterion 5)
5. Report with diagnosis summaries and citations. (criterion 4)

Advisory size: one file audited (555 lines), two diagnoses, one to three commits, under 40 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` (timeout 1200), targeted `-t` forms for single cases. `./` prefix mandatory. Every recorded run through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Done when the verdict table exists complete, fixes committed, green run recorded, and your report pastes: inventory count, per-case diagnosis summaries with run-check citations, commit list, green-run citation, notes for A. Kept output through `akrogon run-check`; cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
