# Sub-brief: unit VN2 — audit verify-network.test.ts cases from line 5,426 onward

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u4
Dependencies: `node_modules` is not installed in the worker worktree. For any `bun test` invocation symlink it first: `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit/node_modules /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u4/node_modules` (read-only use; never mutate it). Inside plant scratch copies symlink the same target. If bun errors on the symlinked modules, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"` in your worktree instead and record it.

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u3
Dependencies: `node_modules` is not installed in the worker worktree. For any `bun test` invocation symlink it first: `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit/node_modules /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u3/node_modules` (read-only use; never mutate it). Inside plant scratch copies symlink the same target. If bun errors on the symlinked modules, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"` in your worktree instead and record it.

Worktree: see the header line A added below. Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D3-D9, D16 govern this unit.

## 1. Goal

Audit every test case of `.claude/skills/write-satellite-content/test/verify-network.test.ts` whose `test(` declaration starts at or after line 5,426 (the `describe('network copy review'` boundary — about 93 static titles at creation commit, through `script-outcome-sidecar`). Cases BEFORE that line belong to VN1 — do not verdict them. If the live file's describe structure has drifted from the creation-commit line numbers, the boundary is the `describe('network copy review'` block start, not the literal number. Produce the verdict table `implementation/verdicts/vn2.md` per the plan's D4/D5 format, with plant evidence where D7 requires. Verdicts only: no deletions, no test edits, no product edits, no commits.

## 2. Numbered acceptance criteria

1. Tier order inside the unit (D3): `verify-network.test.ts` is a T1 file; nothing precedes it in this unit. Record per-file whether `git log`/`akrogon flaky` shows the file red in the 30-day window since 2026-11-05.
2. Every case of every owned file enumerated: header `## file: <path> inventory: <n>` per file, `- case: <exact title>` inventory lines, `- verdict: <case> | code: <CODE> | reason: <one line>` rows.
3. Codes exactly from `DUP` `CAUGHT` `TEXT` `GONE` `NOFAIL` `KEEP` (D4). KEEP names the outcome the case guards.
4. Catcher rules (D6): catchers may be same-file cases, same-unit cases (any file in this unit), protected files (`batch-sentinel-instruction.test.ts`, `direction-instructions.test.ts`), cases inside `verify-network.test.ts` (leaf-wide exception), or the kept spines (`satellite-review-spine.test.ts`, `homepage-chain-spine.test.ts`). NEVER other cross-unit unprotected files. Citations terminate at KEEP/protected. Inadmissible-only catcher ⇒ KEEP with the note.
5. Every `DUP`/`CAUGHT` row carries `| catcher:` and `| plant:`; risk-marked delete rows (login/access, money/spend, data loss, outside service — here concretely ledger overwrite and evidence deletion paths) carry `| plant:`.
6. Plant discipline (D7): scratch root `/home/ivan/.akrogon/scratch-sat-content-audit-vn2` (rsync excluding node_modules/.git + symlink + `git init` + base commit). Candidate red under plant, catcher red under same plant, control green after revert. `bun test --isolate ./<path>` with `-t` for single cases. All runs through `akrogon run-check --name plant-vn2-<n> --` with citations in the rows. Batch planting where cases genuinely share one defect.
7. `| resources:` annotation per file header (browser/server/build) judged from evidence: annotate `build` for cases running render/build pipelines, `server` for cases binding a server, `browser` for browser launches; omit when none. This feeds verify-root-collapse's serial list.
8. Same-file cases outside your owned range are admissible catchers per criterion 4 (both ranges belong to this leaf).
9. No deletion, no edit of any test/fixture/product file or `package.json`, no commit. Verdict table write target: ABSOLUTE `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/verdicts/vn2.md` (never committed).

## 3. Read-first list

- The plan — decisions D3-D9, D16, wave partition entry for UA.
- The two owned files.
- `.claude/skills/write-satellite-content/scripts/` — the product sources your cases exercise (read the ones each case imports).
- The kept spines for CAUGHT judgments.
- `ponytail.md` in the implement-issue skill folder.
- `learnings/LESSONS.md` entries the plan names.

## 4. Change list and needed interfaces

- Writes: only the verdict table. Reads: the two files, harness, product sources, fixtures.
- Owned paths: verdicts for the two files only.
- Shared test resource: none — mkdtemp scratch roots, no fixed ports, no browser.
- Chunks that must land first: none (wave 1).
- Creation commit: 3bf85fb017dcd472fa0cf81415d9f756791540e2

## 5. Do-not, reasons and exceptions

- Do NOT delete or edit any test, fixture, product file or `package.json` line: execution belongs to X1/X2 after objections. Exception: none — return a mismatch.
- Do NOT write verdicts for files outside your two: double ownership corrupts the parser. Exception: none.
- Do NOT cite inadmissible catchers per criterion 4. Exception: none — KEEP with the note instead.
- Do NOT run `akrogon verify` or lane commands. Exception: none.
- Return a mismatch with evidence instead of changing scope or any interface; the exception is a revised brief from A authorizing the change.
- Standing exclusion: never run any `git stash` subcommand — every worktree shares one stash; use a second worktree of the base to check base behaviour. This unit commits nothing, so there is nothing to set aside.
- Standing exclusion: run every command unattended — no human waits, no poll/sleep loops, slow commands once in foreground with timeout above expected run time; re-express harness denials inside the same grant and identity, never around secrets/`.env`/grant rules; no permitted formulation ⇒ mismatch with denial verbatim; no env file paths on command lines. Reason: no human answers a seat's command and you read only this brief; there is no exception.
- These exclusions exist because deletion without objections bypasses review, double ownership corrupts the parser, inadmissible catchers prove nothing, lane commands hang the run, and human-waiting commands never get answered; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read plan decisions; enumerate every owned case exactly as titled; write headers and inventory lines.
2. Audit the files in the order section 1 names: read each case and the product source it exercises, check git log and flaky rows, verdict with reasons, name catchers where DUP/CAUGHT.
3. Run plant triplets for all DUP/CAUGHT/risk deletes, batching by genuine shared defect.
4. Annotate resources on the headers.
5. Write the table rows continuously to the absolute path as you go — never hold the whole table in memory until the end.
6. Fill the report lines.

Advisory size: 2 files, 3,967 lines, ~69 cases, under 90 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

- `bun test --isolate ./<path>` per owned file (exact paths in section 1).
- `bun test --isolate ./<path> -t '<exact title>'` for single-case plant runs.
- `akrogon flaky`; `git log --since=2026-11-05 --oneline -- <path>`.
- Every evidentiary run through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Table covers every case of every owned file with valid codes, non-blank reasons, catcher/plant fields where required; plant triplets recorded with run-check citations. Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
