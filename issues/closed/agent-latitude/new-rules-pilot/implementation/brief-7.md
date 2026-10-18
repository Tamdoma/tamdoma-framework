# Brief 7: U-REP repair, input checks before the first write

## 1. Goal
D5 says a pilot step that cannot show it reads its inputs before its first write keeps an existence check inside its own script, before that write. U-REP's `implementation/reader-order.md` marks two steps ORDER NOT SHOWN: network-plan and content-finalize. This unit moves the input checks of those two scripts ahead of their first write, so a missing input stops the step before it writes anything. It changes no output, code or shape otherwise.

## 2. Numbered acceptance criteria
1. content-finalize (`.claude/skills/write-satellite-content/scripts/finalize-network.ts` `main`, about 366-430):
   - The config (`readSatelliteConfig`) and the ledger (`readNetworkLedger`) are read before the `batch-lane sync` call (now at about :376).
   - For every affected site, the inputs the write loop needs are read and checked before the sync call and before any site's first write: `loadSite`, and, for a site with work, `loadLinkPlan` and `loadDilutors`. A site skipped today (no evidence and no selected pages, the `continue` at about :392) stays skipped and needs no link plan.
   - The write loop then uses the values already loaded. The same codes fire (`EVIDENCE_MISSING`, `LINK_PLAN_MISSING`, `DILUTORS_*`, `SITEMAP_*`), only earlier.
   - If the selected-page check needs the manifest status that sync writes, keep that check where it is and say why in your report.
   - Reads that depend on the site's own writes (choice files, page bodies in the update-cycle slice) stay where they are.
2. network-plan (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`):
   - The sitemap pool existence check (`POOL_PATH_MISSING`, now inside `generateSitemap` at `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:274-278`) runs for every affected site before the first write. The first write today is the persona temp file at `arch-define-entity/scripts/generate-persona.ts:433`, called from `network-plan.ts` `drawPersona` (about :849-864).
   - Reuse the existing check (export it if needed). Do not write a second copy of it.
   - The ledger slug write (about :1012) and the snapshot reads stay as they are. Snapshot files are optional (null when absent) and the ledger write is the designed slug record.
3. Existing suites stay green: `bun run test:satellite-content`, `bun run test:satellite-network-plan`, `bun run test:satellite-anatomy`, `bun test ./.claude/skills/write-satellite-content/test/expected-work.test.ts ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts`, and `bun run skills:typecheck`.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/reader-order.md` sections 1 and 4
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/plan.md` D5, D9, D10
- `finalize-network.ts` 60-200 and 366-460; `network-plan.ts` 660-900; `generate-sitemap.ts` 240-290
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned paths: `finalize-network.ts`, `network-plan.ts`, and `generate-sitemap.ts` (an export only, if needed).
- Worktree: `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot-u7`, detached at `8cc3daf15`. Commit there.
- Prerequisites: U-LOAD and U-REP, which have landed.
- Shared test resource: none. Live trials run from `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot`, so do not touch that worktree.

## 5. Do-not, reasons and exceptions
- Do not edit or add any test. A test that goes red is a mismatch you return with the case name and assertion. Tests are locked after planning.
- Do not change any output file, shape, serialization or error code. This unit only moves reads earlier.
- Do not touch the R1 non-pilot skills listed in `reader-order.md`. The plan only asks to list them.
- Do not touch the leaf worktree. Trials need it clean.
- Do not open, print or write `.env` or `.env.*` files.

Reasons and exceptions restated: tests are A's, the scope is read order only, R1 is report-only, the leaf worktree is in use, and env files are never read. There are no exceptions.

## 6. Ordered steps
1. finalize-network: hoist the config, ledger and per-site loads (criterion 1). Run the satellite-content suite and expected-work.
2. network-plan: run the pool check before the first write (criterion 2). Run the network-plan and anatomy suites.
3. Run `skills:typecheck`. Commit with a plain message and no co-author line.

Advisory size: 3 files, under 20 turns.

## 7. Commands
Through `akrogon run-check --name <label> -- <cmd>` from the worker worktree, after the install:
- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- the commands in criterion 3, one per run-check.

## 8. Done-when, evidence and report
Done when criteria 1 to 3 hold with cited check lines, and your commit sits on the detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
