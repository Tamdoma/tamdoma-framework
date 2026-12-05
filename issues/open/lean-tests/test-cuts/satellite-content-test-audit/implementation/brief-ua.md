# Sub-brief: unit UA — audit brief-preparation core

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u3
Dependencies: `node_modules` is not installed in the worker worktree. For any `bun test` invocation symlink it first: `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit/node_modules /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u3/node_modules` (read-only use; never mutate it). Inside plant scratch copies symlink the same target. If bun errors on the symlinked modules, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"` in your worktree instead and record it.

Worktree: see the header line A added below. Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D3-D9, D16 govern this unit.

## 1. Goal

Audit every test case of two files: `prepare-briefs.test.ts` (T1, 3,702 lines, 67 design-count cases) and `prepare-briefs-live-plan.test.ts` (T2, 265 lines, 2 cases), both under `.claude/skills/write-satellite-content/test/`. Produce the verdict table `implementation/verdicts/ua.md` per the plan's D4/D5 format, with plant evidence where D7 requires. Verdicts only: no deletions, no test edits, no product edits, no commits.

## 2. Numbered acceptance criteria

1. Tier order inside the unit (D3): `prepare-briefs.test.ts` is T1, `prepare-briefs-live-plan.test.ts` is T2 — audit prepare-briefs first. Record per-file whether `git log`/`akrogan flaky` shows the file red in the 30-day window since 2026-11-05.
2. Every case of both files enumerated: header `## file: <path> inventory: <n>` per file, `- case: <exact title>` inventory lines, `- verdict: <case> | code: <CODE> | reason: <one line>` rows.
3. Codes exactly from `DUP` `CAUGHT` `TEXT` `GONE` `NOFAIL` `KEEP` (D4). KEEP names the outcome the case guards.
4. Catcher rules (D6): catchers may be same-file cases, same-unit cases (the other file in this unit), protected files (`batch-sentinel-instruction.test.ts`, `direction-instructions.test.ts`), cases inside `verify-network.test.ts` (leaf-wide exception), or the kept spines (`satellite-review-spine.test.ts`, `homepage-chain-spine.test.ts`). NEVER other cross-unit unprotected files. Citations terminate at KEEP/protected. Inadmissible-only catcher ⇒ KEEP with the note.
5. Every `DUP`/`CAUGHT` row carries `| catcher:` and `| plant:`; risk-marked delete rows (login/access, money/spend, data loss, outside service — here concretely ledger overwrite and evidence deletion paths) carry `| plant:`.
6. Plant discipline (D7): scratch root `/home/ivan/.akrogon/scratch-sat-content-audit-ua` (rsync excluding node_modules/.git + symlink + `git init` + base commit). Candidate red under plant, catcher red under same plant, control green after revert. `bun test --isolate ./<path>` with `-t` for single cases. All runs through `akrogon run-check --name plant-ua-<n> --` with citations in the rows. Batch planting where cases genuinely share one defect.
7. `| resources:` annotation per file header. Note: `live-plan-run.ts` harness runs real init/providers/pools/network-plan plus real prepare-briefs inside a synthesized repo root — judge server/build annotations from what you observe.
8. Both files share the `live-plan-run.ts` harness (prepare-briefs-live-plan extracted it) — cross-file catcher citations INSIDE this unit are admissible per criterion 4.
9. No deletion, no edit of any test/fixture/product file or `package.json`, no commit. Verdict table write target: ABSOLUTE `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/verdicts/ua.md` (never committed).

## 3. Read-first list

- The plan — decisions D3-D9, D16, wave partition entry for UA.
- The two owned files.
- `.claude/skills/write-satellite-content/test/live-plan-run.ts` — the shared harness.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — the product source.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — the seedRun/execNetworkPlan machinery the harness reuses.
- The kept spines for CAUGHT judgments.
- `ponytail.md` in the implement-issue skill folder.
- `learnings/LESSONS.md` entries the plan names.

## 4. Change list and needed interfaces

- Writes: only the verdict table. Reads: the two files, harness, product sources, fixtures.
- Owned paths: verdicts for the two files only.
- Shared test resource: none — mkdtemp scratch roots, no fixed ports, no browser.
- Chunks that must land first: none (wave 1).
- Creation commit: ccd69959f17c25194411d31356cafd09923beb47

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

1. Read plan decisions; enumerate both files' cases exactly as titled; write headers and inventory lines.
2. Audit `prepare-briefs.test.ts` (T1) fully: read each case and the product source it exercises, check git log and flaky rows, verdict with reasons, name catchers where DUP/CAUGHT.
3. Run plant triplets for all DUP/CAUGHT/risk deletes, batching by genuine shared defect.
4. Audit `prepare-briefs-live-plan.test.ts` the same way.
5. Annotate resources on the headers.
6. Fill the report lines.

Advisory size: 2 files, 3,967 lines, ~69 cases, under 90 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

- `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` and the live-plan equivalent.
- `bun test --isolate ./<path> -t '<exact title>'` for single-case plant runs.
- `akrogon flaky`; `git log --since=2026-11-05 --oneline -- <path>`.
- Every evidentiary run through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Table covers every case of both files with valid codes, non-blank reasons, catcher/plant fields where required; plant triplets recorded with run-check citations. Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
