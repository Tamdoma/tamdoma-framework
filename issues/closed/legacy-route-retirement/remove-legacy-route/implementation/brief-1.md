# Brief 1: core deletions, wrapper, resume, lib helpers, package

## 1. Goal

Delete the legacy route's core files and shrink the wrapper to its three
kept resolvers. Plan decisions D2, D4; checklist C1.1-C1.4, C1.6,
C1.10-C1.12, C6.8.

## 2. Numbered acceptance criteria

1. Gone from disk: `.claude/skills/dev-anonymize-dom/`,
   `.claude/workspaces/seo/blueprints/satellite-network.md`,
   `.claude/workspaces/seo/satellite-network/phase-input-map.json`,
   `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`,
   `.claude/hooks/tests/force-reset.test.ts`.
2. `package.json` has no `test:legacy-scoped-style` script and no mention
   of it in `framework:verify:core`.
3. `orchestrator-wrapper.ts` exports only the image-bootstrap,
   content-weave and ia resolvers (`build*` + `resolve*` + types) plus
   the CLI with exactly those three commands. No phase handling
   (`loadPhaseInputMap`, `resolvePhaseInputPath`, `phaseInputPaths`,
   `decidePhaseRun`, `PHASE_COMPLETION_SITE_STATE`), no Astro resolver,
   no `SatelliteNetworkOrchestratorWrapper`, no `StatusDebouncer`, no
   `readNetworkConcurrencyCap`. Usage string names the three commands.
4. `admin-satellite-resume/SKILL.md` offers no force-reset mode and no
   `--from-phase`: drop the flag input, force-reset description and
   process steps, the reset Must-Not line; step 7 regenerates STATUS
   through `cast-satellite-status-report`.
5. `canForceResetSiteState` (`site-state.ts:39`) and `forceResetLockPath`
   (`network-paths.ts:28-29`) deleted; their cases removed from
   `hooks/tests/site-state.test.ts` (~88-93) and
   `hooks/tests/network-paths.test.ts` (~27,38).
6. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`
- `.claude/skills/admin-satellite-resume/SKILL.md`
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts`
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`
- `package.json` (`test:legacy-scoped-style`, `framework:verify:core`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `handoffInputResolvers` dispatch table;
  keep its shape with three entries.

## 4. Change list and needed interfaces

- `git rm -r` the five paths in criterion 1 (file deletions via git).
- Rewrite `orchestrator-wrapper.ts` by deleting the D2-named code;
  kept signatures stay byte-identical
  (`buildImageBootstrapHandoffInputs`, `resolveImageBootstrapHandoffInputs`,
  `buildContentWeaveHandoffInputs`, `resolveContentWeaveHandoffInputs`,
  `buildIaHandoffInputs`, `resolveIaHandoffInputs`, input types, `main`).
- Edit `admin-satellite-resume/SKILL.md`, `site-state.ts`,
  `network-paths.ts`, the two lib tests, `package.json`.
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not touch the shutdown keep-set
  (`_shared/libraries/build-record.ts`, deploy preflight/index.ts,
  deploy `libraries/{ledger,paths,contracts}.ts`, `satellite-ledger.ts`,
  `ledger.schema.json`, shutdown fixtures): another unit verifies it
  byte-unchanged; any edit breaks criterion 4.
- Do not edit files owned by other briefs (audit, content, deploy
  helpers/tests, fixture runner, blueprint test, runbook, scanners):
  ownership keeps cherry-picks conflict-free.
- Do not reword unrelated docs: scope is this brief only.
- Mismatch rule: if the plan conflicts with live code, stop and return
  a mismatch naming the conflict, the actual code, and the smallest
  brief correction instead of changing scope. Exception: a revised
  brief from B authorizing the change.
- Reasons restated: keep-set edits break C4; cross-unit edits cause
  pick conflicts; scope changes need B. Exception: revised brief.

## 6. Ordered steps

1. `bun install` in the worktree root (criterion 6 setup).
2. Delete the five paths (criterion 1); verify with `ls` that each is
   gone (red: paths exist; green: gone).
3. Rewrite the wrapper (criterion 3); `grep` the deleted export names
   to prove absence and import the module with bun to prove it loads.
4. Rewrite the resume SKILL (criterion 4); `grep -i force-reset`
   and `grep -- --from-phase` on the file return nothing.
5. Delete the two helpers + test cases (criterion 5).
6. Edit `package.json` (criterion 2).
7. Run the section 7 command (criterion 6).

Advisory: about 12 files, under 40 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results. Commit only
this chunk in the worktree (`git add -A` the owned paths, one commit)
and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
