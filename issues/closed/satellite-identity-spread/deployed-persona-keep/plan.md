# Plan: deployed-persona-keep

Direct synthesis (`debate: no`): brief + locked design + live surfaces.

## Acceptance criteria (from brief)

1. An update run over a deployed site whose recorded persona differs from what the current pools would draw (different `editorial_identity` text and `business_name`) completes, and that site's `01-persona/persona.json` is byte-identical to its snapshot copy. On the base commit the same run halts `PLAN_DRIFT`.
2. An update run where the recorded persona's cell disagrees with the preview cell halts with a named error naming the site.
3. A fresh plan and a site without a snapshot still produce the same persona bytes as on the base commit.
4. In an update where a fresh site precedes a kept site in config order, the fresh site never draws the kept site's recorded identity id.
5. A kept site whose configured `business_name_override` differs from its recorded `business_name`, or whose recorded persona does not parse under the current persona schema, halts with a named error naming the site.

## Decisions

- D1. A site is "kept" iff it is affected, in update mode, and its `SiteDrawResult.snapshot` is set and `01-persona/persona.json` exists under `snapshot.tree_root` (`existsSync`). Same per-file coverage rule `checkDrift` already uses (`previous === null` → not covered). Fresh plans, snapshot-less sites and snapshot trees without `persona.json` draw exactly as today.
- D2. The keep decision runs in two places, split by what the cell check needs.
  (i) A kept-site pre-scan runs in `planSites` after the handed-off loop and before `previewSiteDraws`: `updateRun` (`(initialLedger.update_cycles ?? []).length > 0`, hoisted) + `affectedSet.has(siteId)` + `await currentSnapshot(networkId, siteId)` non-null + `existsSync(join(tree_root, '01-persona', 'persona.json'))`. Running before the preview means a kept site with a bad recorded persona halts naming it even when the same run would otherwise die inside the draw (a config change reseeds every `siteSeed`, so a config-driven criterion-5a scenario cannot survive the preview). Per kept site, in order:
  a. `loadPersona(join(tree_root, '01-persona', 'persona.json'))`; an `ArtifactLoadStop` is rethrown as `halt(error.code, siteId + ': ' + error.message)` so the named stop names the site (criterion 5b). Non-stop errors propagate.
  b. `business_name_override` guard: `site.business_name_override !== undefined && site.business_name_override !== recorded.business_name` → `halt('PLAN_KEPT_OVERRIDE_MISMATCH', siteId + ': configured business_name_override differs from the recorded persona business_name')` (criterion 5a).
  c. Record the kept persona + snapshot paths in a `keptPersonas` map; add `recorded.editorial_identity.identity_id` to `reservedIdentityIds` (before any fresh draw, criterion 4). Per-site failures get `planSiteId` tagged.
  (ii) The cell check stays in the config-order loop (it needs `draw.persona_cell`): for a kept site, recorded `persona_id` or `brand_archetype` diverging from the preview cell → `halt('PLAN_DRAW_MISMATCH', siteId + ': recorded persona cell disagrees with the shared draw preview')` (criterion 2). Same code as the drawn-site check; the error names the site. `draw.persona_cell` derives from `assignPersonaCell`, which does not consume `business_name_override` or identity text, so a name-only recorded divergence (criterion 1) never trips it.
- D3. In the config-order loop a kept site takes the recorded branch: `personaDoc` = the pre-scanned recorded persona; `personaTmpPath`/`personaLogTmpPath` state = snapshot `persona.json`/`persona-log.json` paths (log falls back to the live artifact path only when the snapshot lacks it — unreachable via `publishSnapshot`, which copies the whole site tree). No `generatePersona` call, no collision retry. The `identityBlacklist` in-loop push happens only when `identityPool.records` still contains the recorded id — a kept id absent from the pool stays reserved (nothing new draws it) but is never passed to `validateHandoff`, which halts `invalid_identity_blacklist` on non-pool ids; the same membership guard protects the drawn-site push trivially since fresh draws come from the pool. The archetype `blacklist` and `identityBlacklist` pushes stay in config order under the 2026-09-28 lesson (draw-state reproduction); the reservation only widens the post-draw retry set.
- D4. Answers to the design's open questions: (a) `personaDoc` feeds `renderSiteSchema` (`persona.business_name`, `_identity_binding_hash` over `persona_id`) and `planImageSlots` (`persona_id`) — for a kept site it must be the recorded persona or staged schema/slot bytes stop matching the snapshot. (b) The persona log is staged verbatim from the snapshot copy for a kept site; the existing temp-path→final-path patch is a no-op on those bytes (recorded logs already name the final artifact paths).
- D5. `checkDrift` is untouched: for kept sites staged persona bytes are the snapshot bytes, so the compare is trivially equal; all other staged files keep the real drift comparison.
- D6. Brief/design conflicts: none found. Note for review: a `runPlan` config change reseeds every `siteSeed` (`siteSeed(configHash, siteId)`), so a snapshot-covered site can never survive a config change — every redrawn artifact drifts first. The criterion-5a scenario therefore only arises when the recorded `business_name` diverges from an unchanged configured override (the T5a fixture), and criterion 5a's production reachability is limited to operators editing snapshots or recorded artifacts.

## Read-first

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` persona draw (lines ~763–870), `checkDrift`, `peerState`, `AffectedPlanState`, staged persona/persona-log byte patching.
- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws`, `SiteDrawResult.snapshot`/`persona_cell` (lines ~450–780).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — `generatePersona`, `assignPersonaCell`, `selectEditorialIdentity`, identity seed/blacklist mechanics.
- `.claude/skills/arch-define-entity/scripts/persona-contract.ts` + `data/persona.schema.json` — `loadPersona`/`parsePersona` stops.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `currentSnapshot`, `deployedSnapshotRoot`, tree layout.
- `learnings/history/2026-09-28-seed-fed-blacklist-breaks-replan.md` — widen reservation only post-draw.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `setupNetwork`, `publishAll`, `pushCycle`, `planError`, `lastPlanEntry`, `writeJson`, `artifactBytes`, trailing-peer/1.0.0-peer tests.

## Interfaces

All existing: `loadPersona`, `ArtifactLoadStop`, `SiteDrawResult.snapshot.tree_root`, `deployedSnapshotRoot`. New halt code: `PLAN_KEPT_OVERRIDE_MISMATCH`. Reused: `PLAN_DRAW_MISMATCH`, `PERSONA_*` load stops (rethrown named with the site).

## Checklist — Wave 1 (serial-solo)

Single unit; all owned paths disjoint-trivial since there is one unit.

- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — tests T1–T5 (below), committed on this branch before product code.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — D2(i) kept pre-scan after the handed-off loop (~35 lines, imports `currentSnapshot`, hoists `updateRun`), D2(ii)/D3 kept branch in the persona step (~25 lines), kept-id pool-membership guard for `identityBlacklist`.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — one line: snapshot-covered personas stage from the recorded snapshot after a cell check, recorded identity ids reserve before fresh draws, override conflict halts `PLAN_KEPT_OVERRIDE_MISMATCH`.

Docs affected: `SKILL.md` (above) only; no agent or human guide claims the old redraw behavior.

## Verification — criterion → observation

- C1 → T1 `deployed snapshot keeps a recorded persona through the update run`: before = recorded persona edited (`business_name` replaced site-tree-wide, `editorial_identity` text rewritten, `identity_id` kept), snapshot published; after = update run completes and `site-1/01-persona/persona.json` equals the snapshot bytes. Catches: redraw regressing to pool output. Proof: `akrogon run-check --name 'deployed-persona-keep-t1' -- bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'deployed snapshot keeps a recorded persona through the update run'`. Size: minutes. Rerun: any change to `network-plan.ts` persona staging or `checkDrift`.
- C2 → T2 `kept site whose recorded cell disagrees with the preview halts naming the site`: recorded `persona_id` mutated, snapshot published → run halts `PLAN_DRAW_MISMATCH` naming `site-1`. Catches: silent acceptance of a recorded cell the config can no longer produce. Proof: `akrogon run-check --name 'deployed-persona-keep-t2' -- bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'recorded cell disagrees'`. Size: minutes. Rerun: pre-scan or cell-check changes.
- C3 → existing tests (no new case): `a trailing 1.1.0 peer reserves its identity and a 1.0.0 peer contributes nothing` asserts a snapshot-less replanned site reproduces its persona byte-identically across the run and a rerun; `two-city network …` covers the fresh-plan bytes. Proof: the same test file run under criterion-test command `deployed-persona-keep-t3` with pattern `trailing 1.1.0 peer`. Size: minutes. Rerun: persona draw changes.
- C4 → T3 `update where a fresh site precedes a kept site never draws the kept identity`: two open sites, only `site-2` snapshot-published with its recorded `identity_id` stamped to the deterministic pick `selectEditorialIdentity` gives site-1 under an empty blacklist (config hash → `siteSeed`, same seeding as `generatePersona`); after the run `site-1`'s drawn id differs and `site-2`'s persona equals its snapshot bytes. Red on base: `site-2` redraws and `checkDrift` halts `PLAN_DRIFT`. Proof: `akrogon run-check --name 'deployed-persona-keep-t4' -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'never draws the kept'`. Size: minutes. Rerun: reservation or retry changes.
- C5a → T4 `kept site whose business_name_override differs from the recorded business_name halts`: site-1 is planned with `business_name_override: 'Operator Fixture Name'`; the recorded name is then renamed site-tree-wide to `'Recorded Fixture Name'` and the snapshot published (config and seeds untouched — a config edit reseeds every draw, D6) → run halts `PLAN_KEPT_OVERRIDE_MISMATCH` naming `site-1`. Proof: `akrogon run-check --name 'deployed-persona-keep-t5a' -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'business_name_override differs'`. Size: minutes. Rerun: override-guard changes.
- C5b → T5 `kept site whose recorded persona does not parse halts naming the site`: schema-invalid `persona.json` (`{_schema_version:'1.1.0'}` missing required fields) published in the snapshot → run halts a named `PERSONA_INVALID` error naming `site-1`. Proof: `akrogon run-check --name 'deployed-persona-keep-t5b' -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'recorded persona does not parse'`. Size: minutes. Rerun: kept-load changes.

Cheap gate: `checks.cheap` (`akrogon guard own-modules` + `framework:verify:cheap` incl. `test:satellite-network-plan`) at implement end per the configured runner.

## Implementation notes

- 2026-10-21 check.repair: include `temperament` in the recorded-versus-preview cell comparison, required by brief criterion 2's complete-cell agreement (review-A F1); retain the existing named-error behavior.

## Recorded red evidence (plan.synthesis)

- T1: `check deployed-persona-keep-t1: <exit> <log>` — expected red on base via `PLAN_DRIFT` on `persona.json`.
- T2: expected red on base via `PLAN_DRIFT` (not `PLAN_DRAW_MISMATCH`).
- T3(C4): expected red on base via site-1 drawing `keptId` (`identity_id !== keptId` assertion fails) or site-2 `PLAN_DRIFT`.
- T4(C5a): expected red on base via `PLAN_DRIFT` (no `PLAN_KEPT_OVERRIDE_MISMATCH` exists).
- T5(C5b): expected red on base via `PLAN_DRIFT` (no `PERSONA_INVALID` halt exists).

Filled in beside each criterion below after the red runs.

### Red run results

- T1: `check deployed-persona-keep-t1: 1 implementation/check-deployed-persona-keep-t1-1792584595938-3450300.log` — `HALT: PLAN_DRIFT: site-1: 01-persona/persona.json: site-1: file content changed`.
- T2: `check deployed-persona-keep-t2: 1 implementation/check-deployed-persona-keep-t2-1792584599428-3450509.log` — `PLAN_DRIFT` (no `PLAN_DRAW_MISMATCH` for recorded cells exists on base).
- T3/C4 (first fixture): `check deployed-persona-keep-t4: 1 implementation/check-deployed-persona-keep-t4-1792584599482-3450511.log` — `PLAN_DRIFT: site-2` on the redrawn kept persona; fixture upgraded to the predicted-pick stamp.
- T3/C4 (final fixture): `check deployed-persona-keep-t4: 1 implementation/check-deployed-persona-keep-t4-1792584803130-3611246.log` — `PLAN_DRIFT: site-2` on the stamped recorded persona.
- T4/C5a (first fixture, config rewrite): `check deployed-persona-keep-t5a: 1 implementation/check-deployed-persona-keep-t5a-1792584603044-3450856.log` — `PAGE_RECORD_GROUP_CAPACITY`: a config rewrite reseeds every draw and dies in the preview before any persona logic; fixture replaced with recorded-name divergence.
- T4/C5a (final fixture): `check deployed-persona-keep-t5a: 1 implementation/check-deployed-persona-keep-t5a-1792584803142-3611249.log` — `PLAN_DRIFT: site-1` on the renamed recorded persona.
- T5/C5b: `check deployed-persona-keep-t5b: 1 implementation/check-deployed-persona-keep-t5b-1792584602994-3450858.log` — `PLAN_DRIFT` (no `PERSONA_INVALID` naming halt exists on base).
