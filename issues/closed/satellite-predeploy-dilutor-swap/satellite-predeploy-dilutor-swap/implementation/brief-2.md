# Sub-brief 2: deploy close path (plan W1.U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-predeploy-dilutor-swap-u2

## 1. Goal

Plan decision D10 (deploy arm): `maybeHashIdenticalUpdate` in `deploy-core.ts` reads the cycle baseline through `cycleBaseline()`; `null` (never-deployed entry) returns `null` before the hash compare so a first deploy always runs the real versions-upload + activate path. Depends on sub-brief 1's `cycleBaseline` export, already landed on the branch.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts -t "no-baseline"` passes: `openCycle:'none'` fixture deploys once (one `versions upload`, one `versions deploy`), snapshot publishes, entry closes `deployed`.
2. The full file `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` stays green — flat-form `openCycle:'same'`/`'older'` behavior unchanged.

The planned test and fixture extension are committed; you write and edit no test or fixture.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — `maybeHashIdenticalUpdate` (~line 410-440).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `cycleBaseline` on the branch tip.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` — `openCycle:'none'` emits `{baseline:'none'}`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `deploy-core.ts` `maybeHashIdenticalUpdate`: after `openEntry === null` check, replace `openEntry.site.baseline_dist_tree_hash !== distHash` with `const baseline = cycleBaseline(openEntry.site); if (baseline === null || baseline.dist_tree_hash !== distHash) return null;`. Add `cycleBaseline` to the existing `update-cycle` import.
- Nothing else: `finishActivatedDeploy`/`run-network.ts`/`closeCycleSite` are unchanged — the ledger write already validates under sub-brief 1's schema union and `closeCycleSite` closes the none-baseline entry at first deploy.

Owned path: `deploy-core.ts` only.

## 5. Do-not, reasons and exceptions

- Do not touch the fixture or test files — locked.
- Do not change `closeCycleSite`, `run-network.ts`, or snapshot code — closing is already the existing finish path (plan: "close at first deploy via existing finish path").
- Do not add a versions call or any new code path — the whole change is the null-baseline early return.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. These exclusions stand because the design fixes the deploy path as "existing finish path" and only the hash-identical shortcut needed the baseline read.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Apply the one-import + few-line change in `maybeHashIdenticalUpdate` (criterion 1).
3. Run the targeted test, then the whole file (criteria 1-2).

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts -t "no-baseline"`
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when both commands pass on your committed head. Commit `deploy-core.ts` alone; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
