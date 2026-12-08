# Sub-brief: unit VN1 — audit verify-network.test.ts cases before line 5,426

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u1
Dependencies: `node_modules` is not installed in the worker worktree. For any `bun test` invocation symlink it first: `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit/node_modules /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u1/node_modules` (read-only use; never mutate it). Inside plant scratch copies symlink the same target. If bun errors on the symlinked modules, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"` in your worktree instead and record it.

Worktree: see the header line A added below. Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D3-D9, D16, D19 govern this unit.

## 1. Goal

Audit every test case of `.claude/skills/write-satellite-content/test/verify-network.test.ts` whose `test(` declaration starts before line 5,426 (the `describe('network copy review'` boundary — the file's cases in source order BEFORE that line; about 115 static titles at creation commit). Produce the verdict table `implementation/verdicts/vn1.md` with a verdict per case, per the plan's D4/D5 format, with plant evidence where D7 requires. This unit writes the verdict table only: no deletions, no test edits, no product edits, no commits in the worker worktree.

## 2. Numbered acceptance criteria

1. Every case in the owned range is enumerated in the table: header `## file: .claude/skills/write-satellite-content/test/verify-network.test.ts inventory: <n>` (n = live count you enumerate in the owned range), one `- case: <exact test title>` line per case, then one `- verdict: <case title> | code: <CODE> | reason: <one line>` row per case.
2. Codes are exactly one of `DUP` `CAUGHT` `TEXT` `GONE` `NOFAIL` `KEEP` (D4). Delete verdicts are the first five minus KEEP; KEEP names the outcome the case guards.
3. Every `DUP`/`CAUGHT` row carries `| catcher: <path>` (naming file path, with the case title in the reason) and `| plant: <run-check log path>`; every delete row for a case you mark `| risk: <area>` (login/access, money/spend, data loss, outside service) carries `| plant:` too. For this leaf: ledger overwrite and evidence deletion paths are the data-loss surface; no case touches real money or a real outside service — everything replays committed fixtures.
4. Catcher rules (D6): a catcher may be (a) a case in the same file — including cases outside your owned range, since both ranges belong to this leaf — (b) a case in a protected file (`batch-sentinel-instruction.test.ts`, `direction-instructions.test.ts`), or (c) a case in a kept spine (`satellite-review-spine.test.ts` in `.claude/hooks/tests/`, `homepage-chain-spine.test.ts` in `.claude/workspaces/seo/satellite-network/test/`). NEVER a case in any other file. The cited case must itself be KEEP or protected — a citation never chains through another delete. A case whose only catcher is an unprotected file outside this list stays KEEP with the note in its reason.
5. Plant discipline (D7): for each DUP/CAUGHT and risk delete, plant the real defect in a scratch copy at `/home/ivan/.akrogon/scratch-sat-content-audit-vn1` (rsync the leaf worktree excluding node_modules and .git, symlink node_modules, `git init` + one base commit), run the deleted-candidate case RED under the plant with `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t '<exact title>'`, run the named catcher RED under the same plant, then `git checkout -- .` and control-GREEN the candidate. Batch planting: several cases sharing one genuine defect share one plant. Prefer one defect per cohesive defect cluster — these cases spawn pipeline stages and cost tens of seconds each. All runs through `akrogon run-check --name plant-vn1-<n> -- <cmd>`; cite the printed `check <label>: <exit> <path>` lines in the table.
6. Tier ordering inside the unit (D3): `verify-network.test.ts` is a T1 file; nothing precedes it in this unit. Record per-file whether `git log`/`akrogon flaky` shows the file red in the 30-day window (never-red is part of the T1 predicate).
7. The `| resources:` annotation: annotate the file header line with `resources: build` if its cases run build-like render pipelines (verify-network spawns pipeline stages in-process and child bun processes — judge and record what you observe), `server`/`browser` only if actually started. This feeds verify-root-collapse's serial list.
8. No deletion, no edit of any test or product file, no `package.json` edit, no commit. The only write target is the verdict table at the ABSOLUTE path `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/verdicts/vn1.md` (outside git, never committed).

## 3. Read-first list

- The plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` — decisions D3-D9, D16, D19 and the wave partition entry for VN1.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the file under audit, lines 1-5,425.
- `.claude/skills/write-satellite-content/test/run-in-process.ts`, `direction-fixture.ts`, `live-plan-run.ts` — harnesses the cases use.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `assemble-page.ts`, `finalize-network.ts`, `prepare-briefs.ts`, `content-weaver-contract.ts` — product sources the cases exercise.
- `.claude/hooks/tests/satellite-review-spine.test.ts` and `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — the kept spines, needed for CAUGHT verdicts.
- `ponytail.md` in the implement-issue skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `learnings/LESSONS.md` entries the plan names: `bun test` needs the `./` prefix; no `git stash`; NODE_ENV leak into spawned builds (strip NODE_ENV from spawn envs in plant runs); plants must target a state a checker can verify.

## 4. Change list and needed interfaces

- Writes: only the verdict table absolute path above. Reads: the whole owned range plus whatever product sources and fixtures the cases exercise.
- Owned range: `test(` declarations starting before line 5,426 of verify-network.test.ts. Cases at or after that line belong to VN2 — do not verdict them. If the live file's describe structure has drifted from the creation-commit line numbers, the range boundary is the `describe('network copy review'` block start, not the literal number.
- Shared test resource: none — cases run in mkdtemp scratch roots, no fixed ports, no browser. Plants run in your own scratch root.
- Chunks that must land first: none (wave 1).
- Creation commit: ccd69959f17c25194411d31356cafd09923beb47

## 5. Do-not, reasons and exceptions

- Do NOT delete or edit any test, fixture, product file or `package.json` line: execution belongs to the X1/X2 executors after objections; a verdict edited directly would bypass the objection pass. Exception: none — return a mismatch instead.
- Do NOT write verdicts for cases outside the owned range: VN2 owns them; double verdicts corrupt the completeness parser. Exception: none.
- Do NOT cite catchers in other leaf files (assemble-page.test.ts, prepare-briefs.test.ts, etc.): they are unprotected files outside this unit and the D6 rule makes them inadmissible except same-file cases, protected files and the two spines. Exception: none — a case whose only catcher is such a file stays KEEP with the note.
- Do NOT run `akrogon verify` or any merge/lane command: those are A's; workers run only the targeted commands section 7 names. Exception: none.
- Return a mismatch with evidence instead of changing scope or any interface; the exception is a revised brief from A authorizing the change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. Since this unit commits nothing, there is nothing to set aside.
- Standing exclusion: run every command unattended — no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity (simpler single command, the configured runner, your own read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command and you read only this brief; there is no exception.
- These exclusions exist because the audit's reviewability depends on the verdict table being the unit's only output, because double ownership corrupts the parser, because inadmissible catchers prove nothing, and because lane commands and human-waiting commands hang or corrupt the run; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read the plan decisions and the file's owned range. Enumerate every case in the range exactly as titled. Write the table header and `- case:` inventory lines first.
2. Read each case and the product source it exercises. Check `git log --since=2026-11-05` and `akrogon flaky` for the file's history rows.
3. Verdict each case per D4 with a one-line reason. For DUP/CAUGHT, name the catcher per criterion 4.
4. For each DUP/CAUGHT and risk delete, run the plant triplet (candidate red, catcher red, control green) per criterion 5, in batches where cases genuinely share one defect. Cite run-check log paths in the rows.
5. Annotate the header line with resources.
6. Fill the report lines at the end of this brief.

Advisory size: about 115 cases in one file, under 120 turns (inventory + verdict batches + plant runs); work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` (whole owned file, only for control/context runs).
- `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t '<exact title>'` for single-case plant runs.
- `akrogon flaky` for rescue rows; `git log --since=2026-11-05 --oneline -- <path>` for history.
- Every evidentiary run through `akrogon run-check --name <label> -- <cmd>`.
- A runs criterion proof and checks separately; you never run them.

## 8. Done-when, evidence and report

The table covers every owned case with valid codes, non-blank reasons, catcher/plant fields where required; plant triplets are recorded with run-check citations. Report back with the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
