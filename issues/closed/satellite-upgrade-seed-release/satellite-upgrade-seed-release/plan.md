# Plan: satellite-upgrade-seed-release

Source of truth: `brief.md` + `design.md` in this folder (debate `no`; direct synthesis). All owned code is in the worktree `/home/ivan/.akrogon/worktrees/framework/satellite-upgrade-seed-release` on branch `satellite-upgrade-seed-release`.

## Read-first

- `design.md` (this folder) — verbatim chart bindings (upgrade-recovery Q2 2a, split), leaf architecture, lesson reference.
- `brief.md` (this folder) — three done-criteria.
- `issues/chart/satellite-version-pins/forks/upgrade-recovery.md` — Q2 2a verbatim decision text (one shared predicate; built+target+listed+seed is releasable; halt names the upgrade route).
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `ensureNetworkAssignments` (`:546`); the two `protectedFlag` definitions at `:756` (pair dimensions) and `:856` (profile dimension); keeper/release loop `:763-797`; profile duplicate block `:860-880`; step-5 writes `:945-990`; step doc comment `:531-544`.
- `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — `ensureNetworkAssignments pre-pass` describe (`:590`); helpers `siteRoot`, `writeAssignment`, `writeSitemapSeed`, `writeBuildRecord`, `seedTargetAt`, `runPrepass`, `validSlots`; constants `CURRENT_VERSION`, `POOL`, `validSlots`.
- `.claude/skills/dev-render-satellite/test/profile-assignment.test.ts` — `siteRoot` variant writing personas via `personaIdFor(mode)` (`:55-75`) — needed only if profile-mode fixtures are used (not planned).
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `runPhotoGate` prepass call (`:452-467`) before `prepareSite` (`:208`, invoked `:514/:533`); placements schema `site_id`+entry groups (`:565-589`).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — prepass call (`:483-496`) and upgrade pinning (`:149-160`).
- `learnings/LESSONS.md` — 2026-09-29 "an occupancy scan grouped by a field a later step mutates reads the pre-mutation value": step 3 groups by `plannedVersion` after steps 1-2; keep that order.

## Decisions

- **D1 — One shared protection predicate, hoisted.** Define once, before the `plannedVersions` group loop (the predicate reads only `SitePlan` fields set in step 1), replacing both `protectedFlag` definitions verbatim:

  ```ts
  const protectedHolder = (plan: SitePlan): boolean =>
    plan.built
      ? !(plan.isTarget && plan.upgradeListed && plan.file?.source === "seed")
      : plan.file?.source === "review" || plan.file?.source === "fixture";
  ```

  A built `source=seed` site that is both a render target and upgrade-listed is releasable (Q2 2a); every other holder — review/fixture records, built sites outside the selected targets (unlisted targets and listed non-targets alike), unbuilt non-seeds — stays protected exactly as today. Same-version upgrades qualify because `upgradeListed` carries no version comparison. Unbuilt seeds stay unprotected (the `!built` branch keeps the old `review|fixture` rule, unchanged).
- **D2 — Step ordering unchanged.** The pair/property dedupe keeps running per `plannedVersion` group after steps 1-2 (the 2026-09-29 lesson: the scan must read post-migration pairs). Only the predicate inside the loop changes; nothing else in steps 1-4 moves.
- **D3 — Halt message names the upgrade route.** Both surviving two-protected-holders halts (`VARIANT_ASSIGNMENT_INVALID`, pair dims and profile dim) append `; request renderer_upgrade covering the colliding sites`, unconditionally. The criterion requires the route named; a conditional on `input.upgrade` would drop the guidance exactly when the operator needs it (no upgrade was requested, or the listed sites are not seed targets). The message keeps naming the first two colliding sites, the dimension, the value and the renderer version.
- **D4 — Photo gate tolerance confirmed ("Open for the plan").** The photo gate's preview and placement inputs tolerate a changed pair on a built site: `runPhotoGate` runs `ensureNetworkAssignments` (with `renderer_upgrade`) before `prepareSite`, and `prepareSite` spawns the frozen bundle's `prepare` mode which reads the rewritten `variant-assignment.json` from disk at prepare time. Placement inputs are site-scoped `{site_id, entries}` and never reference variant slots; `readSitemapRows` predates the prepass and reads sitemaps only. No consumer of pair values exists in the gate — nothing to change there.
- **D5 — Proof boundary is the prepass, not full renders.** Standing-design interpretation for this leaf: every criterion is proven by `bun:test` tests calling `ensureNetworkAssignments` on hand-built network fixtures in temp roots. "Rendered under a renderer_upgrade" is observed as the prepass contract `renderSites` consumes — the same call `render-sites.ts:483` and `photo-gate.ts:452` make with the same arguments. No new machinery; existing test helpers (`seedTargetAt`, `writeBuildRecord`, `siteRoot`, `runPrepass`) cover fixture needs. New tests extend `variant-assignment.test.ts` only.
- **D6 — Step-2 halts unchanged.** The `VARIANT_PROFILE_UNKNOWN` and dropped-module halts in step 2 keep their existing `built || source !== 'seed'` protection: they guard file validity, not duplicate release, and Q1 (accepting any file version on upgrade) is explicitly excluded to the sibling leaf `satellite-upgrade-recovery`.
- **D7 — No env, no blockers.** The design names no credentials; `akrogon status` shows no `Missing:` env names (`env_names: []`).

## Interfaces

- `ensureNetworkAssignments(input)` — the single owned surface; signature unchanged (`networkId`, `configSiteIds`, `targets[]`, `siteRootFor`, `upgrade?`, `currentVersion?`).
- `SitePlan` — unchanged; the predicate reads `built`, `isTarget`, `upgradeListed`, `file.source` as the design names.
- Callers (read-only): `render-sites.ts` `renderSites`, `photo-gate.ts` `runPhotoGate` — no signature change, no caller edits.
- Test helpers reused: `siteRoot`, `writeAssignment`, `writeSitemapSeed`, `writeBuildRecord`, `seedTargetAt`, `runPrepass` (its `siteRootFor` covers targets only; tests needing non-target roots call `ensureNetworkAssignments` directly with a root map).

## Acceptance criteria → proof map

| # | Criterion (brief) | Test | Proof command | Observation proving it | Size / rerun |
|---|---|---|---|---|---|
| 1 | Built seed sites sharing hero×columns pairs, header_nav×footer pairs and profiles reach distinct values under `renderer_upgrade` listing them, at the pinned version and a newer version: no halt, one holder keeps each collision, losers redraw, uncollided dimensions keep values. | `built seed targets release colliding pairs and profiles under renderer_upgrade, same and newer version` | `akrogon run-check --name c1 -- bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts -t "built seed targets release"` | `ensureNetworkAssignments` returns without halt; lowest-id keeper files are byte-identical while losers' files change to distinct pairs/profiles; `hierarchy` and non-collided pair dims unchanged; a non-colliding listed site's file is byte-identical. Run twice: `to_version: CURRENT` and `to_version: CURRENT` with files/records planted at `OLD` (upgrade from the pinned version). Shown red at base: `VARIANT_ASSIGNMENT_INVALID protected sites s-1 and s-2 share the hero x columns pair hero-plain|two-col` (`check c1` log). | seconds; rerun when the protection predicate or step-3/4 release code changes |
| 2 | Review/fixture holders, built holders outside selected targets and untouched peers never lose a pair/profile to releasable targets and win collisions; untouched peers keep file bytes; existing target migration, missing-profile allocation and unbuilt seed release still work; two protected holders sharing a pair/profile still halt `VARIANT_ASSIGNMENT_INVALID` naming both sites and the `renderer_upgrade` route. | `protected holders win and keep bytes against releasable upgrade targets; upgrade-listed protected collision halts naming renderer_upgrade` | `akrogon run-check --name c2 -- bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts -t "protected holders win"` | A review-source listed target's file is byte-identical while its seed-target collider redraws; an unlisted built target and an upgrade-listed non-target keep their pairs (bytes untouched) while their colliding listed targets redraw; the rerun writes `[]`. Then a fixture with two listed review-source targets sharing a pair halts `VARIANT_ASSIGNMENT_INVALID` whose message names both sites and `renderer_upgrade`. Existing green coverage for "still work": `net-pp-a`/`net-pp-b` (target migration), `resolveVariantAssignment` profile draw + `net-pp-a` file (missing-profile allocation), `net-pp-f`/`net-pp-g` (unbuilt seed release), `net-pp-h` (protected halt, no upgrade). Shown red at base: holders lose to `plan.built`-protected targets only via halt — the seed-vs-review fixture halts `protected sites r-1 and x-2`, and the listed-review collision never reaches its assertion. Shown red at base: `VARIANT_ASSIGNMENT_INVALID protected sites r-1 and x-2 share the hero x columns pair hero-plain|single` (`check c2` log). | seconds; rerun when the predicate, keeper rule or halt text changes |
| 3 | Insufficient hero×columns or header_nav×footer capacity halts `VARIANT_SPREAD_EXHAUSTED`, insufficient eligible profile capacity halts `VARIANT_PROFILE_SPREAD_EXHAUSTED`, each before any assignment write; a rerun with the same upgrade after success writes no assignment file. | `released built seed targets count as uncovered: pair pool full halts VARIANT_SPREAD_EXHAUSTED; eligible profile capacity exhausted halts VARIANT_PROFILE_SPREAD_EXHAUSTED; upgrade rerun writes nothing` | `akrogon run-check --name c3 -- bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts -t "released built seed"` | Pair pool saturated by review holders plus two released targets → `VARIANT_SPREAD_EXHAUSTED` with every planted file byte-identical after the halt (no write). Eligible profile capacity saturated (occupied dark-capable profiles) plus two released dark targets → `VARIANT_PROFILE_SPREAD_EXHAUSTED` with files byte-identical. A successful upgrade rerun returns `[]` (folded into the c1/c2 assertions). Shown red at base: the pair fixture halts `VARIANT_ASSIGNMENT_INVALID` (protected collision) instead of `VARIANT_SPREAD_EXHAUSTED` — the released targets never become uncovered (`check c3` log). | seconds; rerun when capacity checks or the predicate change |

No criterion needs `merge_checks`; the brief names no whole-suite run. All proofs run through `bun test` on existing machinery — no new proof machinery.

## File/criterion checklist

One unit; serial-solo run (single wave of one unit — implement-issue A implements directly, no workers).

**W1/U1** — all owned surfaces, criteria 1-3:

Test-side edits (committed first):
- `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts`, inside `describe("ensureNetworkAssignments pre-pass")`:
  - `built seed targets release colliding pairs and profiles under renderer_upgrade, same and newer version` (c1): four built seed targets with records at `CURRENT` sharing planted pairs (both dims) and profiles + a fifth non-colliding site; run `runPrepass` with `upgrade { to_version: CURRENT, site_ids: all five }`; assert keepers byte-identical, losers redistributed, rerun `[]`. Repeat with files/records planted at `OLD` (same assertions plus `renderer_version: CURRENT` migration).
  - `protected holders win and keep bytes against releasable upgrade targets; upgrade-listed protected collision halts naming renderer_upgrade` (c2): review-source listed target vs seed listed target (seed redraws, review untouched); unlisted built seed target vs listed seed target (unlisted keeps, listed redraws); upgrade-listed built non-target vs listed target (non-target keeps bytes, target redraws); rerun `[]`. Then two listed review-source targets sharing a pair → `VARIANT_ASSIGNMENT_INVALID` naming both ids and `renderer_upgrade`.
  - `released built seed targets count as uncovered: pair pool full halts VARIANT_SPREAD_EXHAUSTED; eligible profile capacity exhausted halts VARIANT_PROFILE_SPREAD_EXHAUSTED; upgrade rerun writes nothing` (c3): all main+chrome pairs held by review records, two colliding listed seed targets → `VARIANT_SPREAD_EXHAUSTED`, planted files byte-identical. Dark-capable profiles occupied by distinct-pair review records, two dark-persona colliding listed seed targets → `VARIANT_PROFILE_SPREAD_EXHAUSTED`, files byte-identical (persona written via a local `personaIdFor`-style helper or inline hash probe — the test file has no persona writer today, so add a minimal `writePersona(root, personaId)` and probe an id whose `siteThemeModeForId` is `dark`).

Product-side edits (committed after the tests):
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`:
  - Hoist `protectedHolder` (D1) before the `plannedVersions` loop; replace the pair-dim `protectedFlag` (`:756`) and the profile-dim `protectedFlag` (`:856`) call sites with it.
  - Append `; request renderer_upgrade covering the colliding sites` to both `VARIANT_ASSIGNMENT_INVALID` protected-collision halts (D3).
  - Update the step-3 doc comment (`:540-542`) to state the rule: protected = built or review/fixture source, except a built `source=seed` site that is both a render target and upgrade-listed is releasable; keeper rule unchanged.

Shared test resources: none (each fixture builds temp roots; the frozen renderer tables and pools are read-only). Depends on nothing; all three criteria land in one diff of two files.

Docs checklist: `.claude/skills/dev-render-satellite/SKILL.md` does not document the protection rule (checked: it documents the render flow and the `renderer_upgrade_path` intent at command level only) — no edit; the step-3 doc comment in `variant-assignment.ts` carries the rule. No agent doc affected.

## Blockers

None. `akrogon status` shows no `Missing:` env names; no `produces`, `grants` or live/paid operations.

## Notes for review

- Design `Open for the plan` answered at D4: photo gate inputs tolerate the changed pair — no consumer of slot values exists before `prepareSite`, which reads the rewritten file.
- Preserved limitation: a listed review/fixture record still cannot be released (Q2 2a keeps it protected); a network whose colliding holders are review-sourced stays halted — by binding.
- Step-2 `built || source !== 'seed'` halts deliberately unchanged (D6): they guard file validity on upgrade, a sibling leaf owns that axis.
