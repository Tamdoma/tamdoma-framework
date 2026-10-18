# Intake: stray-rule-loading

## Scope
One stale or unrelated file in the enforcement rules folder never blocks every Skill call, while a missing or broken registered rule still blocks.

Split from framework-update-clean on 2026-10-17 by A under autopilot (not an operator answer). B showed that the four rule files #283 names were deleted before the release genesis, so release-history retirement in framework-update-clean cannot remove them, and loading only registered rules changes what blocks, which the operator decides (agent-latitude check-retirement 2a). Records: [forks-merged](../framework-update-clean/slots/forks-merged.md), [forks-rebuttal-B](../framework-update-clean/slots/forks-rebuttal-B.md).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#283
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#283
# framework:update never deletes files removed upstream; stale enforcement rules block every Skill call

Source: Tamdoma/tamdoma-framework#283
URL: https://github.com/Tamdoma/tamdoma-framework/issues/283

Unverified intake.

## Observation
`bun run framework:update` copies release files but never deletes files that upstream removed. In a consumer repo, about 40 stale framework files stayed behind after updating to release `25048091e6a1cf237acd91baa88b9d5c2293351b`.

Four of them broke the hooks: `broadcaster-config.ts`, `haiku-model-guard.ts`, `library-injection.ts` and `spawn-gate.ts` in `.claude/hooks/infrastructure/enforcement/rules/`. Upstream deleted them (commits `ae818f5cc`, `bc1542c9c`), but they remained locally. `loadRules` in `.claude/hooks/infrastructure/enforcement/engine.ts` (around line 76) loads every `.ts` in `rules/` and fails on any id missing from `RULE_PRIORITIES`, so every Skill call was blocked with:

`[pretool-skill] Enforcement error, blocking: Rule file broadcaster-config.ts exports unregistered rule id 'broadcaster-config'`

Other leftovers in `.claude/hooks` (for example `checksums.json`, `pretool-task.ts`, old tests) also differ from release but did not block anything.

## Location
`bun run framework:update` (snapshot updater) and `.claude/hooks/infrastructure/enforcement/engine.ts` `loadRules`.

## Reproduction
Start from a consumer repo on an older release that has those 4 rule files, run `bun run framework:update` to the release above, then invoke any Skill. Blocks every time.

## Expected behavior
Files removed upstream are removed from the consumer repo by the update.

## Urgency
Blocks all Skill calls after an update. Workaround: manually `git rm` the 4 stale rule files. The other stale files stay unless found by hand.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Systems map by A and B at ef896529d, 2026-10-17: [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md). Fork notes: [forks-A](../framework-update-clean/slots/forks-A.md), [forks-B](../framework-update-clean/slots/forks-B.md), [forks-merged](../framework-update-clean/slots/forks-merged.md), rebuttal [B](../framework-update-clean/slots/forks-rebuttal-B.md).
- #283 (A,B): the updater removes installed-owned files missing upstream (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:404-412`), while markerless adoption plans no removal (`:197`, `:368-384`, `:755`), the same mechanism as #255. Paths absent from both the installed and incoming trees never enter the owned set (`:325`), so the affected consumer's marker and shipped tuples are checked before #283 counts as a full match (B, rebuttal R4). The four rule files #283 names do not exist at HEAD (A).
- The four rules #283 names are absent from every published release tree from genesis `b8026b2b4` (2026-09-18) to the release tip. They were deleted on main by `ae818f5cc` (2026-06-08) and `bc1542c9c` (2026-09-13), both before genesis (B rebuttal R1, A checked with `git ls-tree` at genesis and `git merge-base --is-ancestor`).
