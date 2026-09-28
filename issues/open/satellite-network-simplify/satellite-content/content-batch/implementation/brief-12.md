# Brief 12: live C3 lane run (AC13)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Run one prep, worker, finalize, and verify pass on the fixture network through the C3 lane with real session prose, one seeded fault, a one-page repair, and a passing rerun (plan D14; AC13).

## 2. Numbered acceptance criteria

- AC12.1 The run operates on a tmp copy of `.claude/workspaces/seo/satellite-network/test/fixture-network/`; the checked-in tree is byte-clean afterward (`git status` shows no modification there).
- AC12.2 You act as the batch worker: write real prose bodies plus evidence drafts (with anchor judgments) for the copied network's pages, run the real `assemble-page.ts` per page, and fix flagged paragraphs in-session until clean or refused.
- AC12.3 One seeded fault in one page yields a `repairs.json` naming only that page, a one-page repair, and a passing verify rerun.
- AC12.4 A report at `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-content/content-batch/implementation/live-run-AC13.md` lists every command run with pasted results and every artifact path.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D14 with the implementation notes, `.claude/skills/write-satellite-batch/SKILL.md` (your worker contract)
- The four script CLIs (`prepare-briefs`, `assemble-page`, `finalize-network`, `verify-network`) and `.claude/skills/_shared/scripts/batch-lane.ts` (create, sync, repair)
- Pattern to copy: the unit 4-7 tmp-fixture runs (same scripts, real invocation instead of fixtures).

## 4. Change list and needed interfaces

- No repo code changes are expected; all lane artifacts live under tmp. If a script defect blocks the run, return a mismatch with evidence instead of editing.
- Forewarned staging (2026-09-27): the checked-in `fixture-network/00-network/` holds only citations, operator-ranking, and observation files: no `pools/` dir and no `providers.json`. Since prep gates on the pool smell (missing pool files fail) and needs `providers_path`, stage minimal clean network pools plus a `providers.json` and any other required prep inputs in the tmp copy and list every staged file in the report. Staging in tmp is expected; do not add these files to the repo.
- Report path (leaf folder, outside the worktree): `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-content/content-batch/implementation/live-run-AC13.md`.
- Seed the fault as banned prose in exactly one page body after a first clean pass (or before verify, with the repairs file as proof of isolation).

## 5. Do-not, reasons and exceptions

- Do not write to the checked-in fixture tree or live `.spec`; the run is hermetic by plan. Exception: none.
- Do not edit repo code to fit the run; a blocker is a mismatch with evidence. Exception: none.
- Do not fake prose or repair evidence; the worker output must be real session output through the real scripts. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: hermeticity, code freeze, and real-invocation integrity stay intact unless B revises this brief.

## 6. Ordered steps

1. Copy the fixture network to tmp; run prep; confirm briefs, manifest, assignments, handoffs.
2. Act as worker per the batch SKILL (AC12.2); run finalize; run verify; confirm the seeded fault isolates to one page in `repairs.json` (AC12.3).
3. Run the one-page repair plus finalize and verify rerun to clean; write the report (AC12.4); run the section 7 command.

Advisory size: one report plus lane artifacts, under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC12.1-AC12.4 hold with the report filed at the section 4 path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
