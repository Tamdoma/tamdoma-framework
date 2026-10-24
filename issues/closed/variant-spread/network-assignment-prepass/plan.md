# Plan: network-assignment-prepass

Brief and design agree; no conflict note. Design names no credentials; `akrogon status` shows no `Missing:` lines.

## Decisions

- **D1 — The pre-pass is `ensureNetworkAssignments`, extended in place.** `variant-assignment.ts` already owns the network writer both callers need; the bundle only reads files, so no freeze is touched. Signature gains `upgrade?: { to_version: string; site_ids: string[] }` and `currentVersion: string`. `targets[].rendererVersion` carries the caller-resolved version per site (the `resolveRendererVersion` result, or `RENDERER_VERSION` under `--dev-source`). Return value (written site ids) is unchanged.
- **D2 — Plan-then-write order, verbatim from the design.** Every step computes in memory; no file is created, rewritten or deleted before step 5.
  1. *Resolve and parse.* For every target: `built` = `07-build/build-record.json` exists; its `renderer_version` is read as raw JSON only for upgrade-listed sites. Every existing target file is strictly parsed by `parseVariantAssignment`. Planned version per site:
     - unbuilt target: `resolvedVersion`; the file's own version only has to parse;
     - built target, not upgrade-listed: file version must equal `resolvedVersion` (the build record's pin), else `VARIANT_ASSIGNMENT_INVALID` — this is the bundle check moved upstream, and it is criterion 4's "as today" leg;
     - built target, upgrade-listed: file version must equal `to_version` (kept: the failed-upgrade state of criterion 4) or the record's `renderer_version` (migrated to `to_version`); anything else halts `VARIANT_ASSIGNMENT_INVALID`;
     - non-target config site: tolerant read only (raw JSON, no table validation); planned = `upgrade.to_version` when upgrade-listed under the same file@to|file@record rule, else the file's own version. Non-targets are never written.
  2. *Migrate and validate.* Every site whose planned version differs from its file version validates all five slots against the planned version's frozen table. A module the target table dropped: unbuilt `seed` target → mark re-spread (file joins the uncovered set); `review`/`fixture` or built target → `VARIANT_ASSIGNMENT_INVALID` naming site, slot, module. Non-targets: tolerated, no halt.
  3. *Duplicate release* per (planned version, pair) for both (hero, columns) and (header_nav, footer): ≥2 protected holders → `VARIANT_ASSIGNMENT_INVALID` naming two sites; protected + unprotected holders → the unprotected release; unprotected-only ties → lowest site id keeps, the rest release. Protected = built or `source` `review`|`fixture`; unprotected = unbuilt `seed`. A release applies only to a target's planned write (a non-target loser stays on disk; see Open limitation).
  4. *Capacity and spread* per planned-version group: occupancy = every planned pair (protected and surviving unprotected, target or not); uncovered = every config site holding no planned pair (missing file, released target, re-spread target); `assignNetworkPairs` over sorted uncovered ids; the capacity check counts every uncovered config site (M10: subset builds keep today's accounting).
  5. *Writes, targets only.* Migrated files first (slots preserved, version bumped), then uncovered targets get `seededAssignment` base + spread overrides with `source: "seed"`, identical bytes to today's spread write.
- **D3 — `renderSites` rewires.** `ensureNetworkAssignments` gains `upgrade` and `currentVersion: RENDERER_VERSION`; under `dev_source` no upgrade is passed (dev pins the running tree anyway). The `RENDERER_VERSION_UNAVAILABLE` catch around the call stays: a site resolved to a version with no frozen dir still falls through to `versionDirFor`, which halts per-site with site context (answers the design's open question — yes, it still holds). `migrateVariantAssignment` and its in-loop call are deleted; its `VARIANT_ASSIGNMENT_INVALID` message shape moves into the pre-pass.
- **D4 — `runPhotoGate` rewires.** `PhotoGateInput` gains `renderer_upgrade?: { to_version: string; site_ids: string[] }`; `parseArgs` gains `--upgrade <file>` parsed exactly as `run-sites.ts` (exists, `{to_version, site_ids[]}` shape, else usage exit 2); the usage string gains the flag. `resolveRendererVersion` gets `upgrade` so resolution matches network-build. The `PHOTO_RENDERER_UNSUPPORTED` check stays where it is (plans loop) — it is a pre-write support check, and the pre-pass runs right after the plans loop, before folders/request/`prepareSite`: same inputs as `renderSites` (`configSiteIds` sorted, `siteRootFor` → `siteArtifactRoot`, targets = plans). `VariantAssignmentHalt` is wrapped into `PhotoGateHalt` keeping the code, so the CLI prints `HALT <code>` like its other halts. The omission halt: with `reply === "done"`, each affected site that has no placements group and holds a `06-images/photos.json` with non-empty `entries` halts `PHOTO_PLACEMENT_INVALID` naming the site, checked after target-id validation and before `buildPhotosDoc`, so no `photos.json` is written. `reply === "skip"` is exempt (skip intentionally clears).
- **D5 — "Built" means `07-build/build-record.json` exists.** Nothing else counts: no ledger receipt (the pre-pass never reads the ledger; criterion 4's state is file-plus-record only). Answers the design's first open question.
- **D6 — Subset-build capacity accounting is unchanged (M10).** Every uncovered config site draws, targets or not.
- **D7 — Proof shape.** All criterion proofs run the real `runPhotoGate`/`renderSites` entry points on the fixture network; the unit file covers the pre-pass mechanics at its own boundary. Module tables come from the shipped `modules.json`, never hand-copied lists. The missing-module legs mutate `renderers/<v>/modules.json` inside a `linkOrSandboxClaude` sandboxed run root (the established `injectRendererVersion` pattern), and the planted `to_version` is `RENDERER_VERSION` read live.

## Read-first

- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `ensureNetworkAssignments`, `assignNetworkPairs`, `recordedPairSlots`, `parseVariantAssignment`, `seededAssignment`, `loadVariantModuleTable`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `resolveRendererVersion`, `migrateVariantAssignment`, `renderSites`, `versionDirFor`, `RENDERER_VERSION`
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `runPhotoGate`, `prepareSite`, `parseArgs`, `PhotoGateHalt`
- `.claude/skills/dev-render-satellite/scripts/run-sites.ts` — `--upgrade` parsing to mirror
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadPhotos` stale check, `resolveVariantAssignment` call
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`, `test/render-fixture-run.ts`, `test/photo-gate.test.ts`, `test/run-render-sites.test.ts`, `test/variant-assignment.test.ts` — fixture patterns, sandbox lanes, SEED clone
- `learnings/LESSONS.md` + `learnings/history/2026-09-29-occupancy-scan-before-version-migration.md` — migrate before any occupancy scan
- `issues/chart/satellite-layout-spread/slots/map-merged.md` — M2, M3, M4, M7, M10, M11, R1–R5

## Needed interfaces

- `ensureNetworkAssignments({ networkId, configSiteIds, targets: [{siteId, siteRoot, rendererVersion}], siteRootFor, upgrade?, currentVersion }): Promise<string[]>` in `variant-assignment.ts`.
- `resolveRendererVersion({ siteRoot, siteId, upgrade })` (render-sites.ts) reused by the gate.
- `parseBuildRecord` shape: tests plant `{ _schema_version, site_id, renderer_version, site_url, dist_tree_hash, input_hashes{10 keys}, built_at }`.
- `assignNetworkPairs(sortedIds, networkSeed, firstIds, secondIds, occupied, poolLabel)` unchanged — tests compute predicted draws through it.
- `linkOrSandboxClaude(ctx, REPO, ["dev-render-satellite"])` + `injectRendererVersion(runRoot, CURRENT, OLD)` (render-fixture-run.ts) for module-drop legs.

## Checklist

Agent docs (one line each):

1. `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — add `renderer_upgrade` to optional inputs; CLI gains `--upgrade <file>`; procedure states the pre-pass runs before prepare; add the `PHOTO_PLACEMENT_INVALID` omission halt and `VARIANT_ASSIGNMENT_INVALID` to the halts list.
2. `.claude/skills/dev-render-satellite/SKILL.md` — photo-gate row: add `renderer_upgrade` input; the gate now runs the shared network pre-pass (assignments exist before prepare).
3. `.claude/skills/dev-render-satellite/subroutines/phases/run.md` — step text: migration moved into the shared pre-pass (drop the per-site migrate note if stated); no interface change.
4. `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — usage string gains `--upgrade <file>`.

Human docs: none affected (no human-facing doc names these flags today).

Code:

5. `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — D1+D2.
6. `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — D3.
7. `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — D4.
8. `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — T-A unit cases.
9. `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — T-B criterion legs (site-5 clone helper local to the file).
10. `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — new lanes `--stale-recover`, `--module-drop <mode>` and `--spread-upgrade` driving gate+renderSites legs.
11. `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — T-C criterion legs invoking those lanes.

## Units (serial-solo: every unit depends on the previous one's interface)

- **W1 U1 — pre-pass + render-sites.** Owns `scripts/variant-assignment.ts`, `scripts/render-sites.ts`. Criterion surface: 2 (built-site semantics), 3 (build-side), 5 (renderSites leg).
- **W2 U2 — photo-gate.** Owns `scripts/photo-gate.ts` (+ its usage text). Depends on U1's new signature. Criterion surface: 1–6 gate legs.
- **W3 U3 — docs.** Owns `subroutines/phases/photo-gate.md`, `SKILL.md`, `subroutines/phases/run.md`. Documents U1+U2.

## Verification

Each criterion's proof names the real boundary, state change, the failure it catches, and the observing command. All new tests are committed red before product code.

- **C1 (fresh 5-site network).** Boundary: `runPhotoGate` then `renderSites --dev-source` on a cloned root. State: every site gains a version-correct assignment file; pair sets are unique; gate files byte-equal the dev-source `renderSites` files; `written` names no `variant-assignment.json`; a second gate run writes nothing. Catches #321 (lone-seed collision) and gate/build divergence. Test: `photo-gate.test.ts` "pre-pass: fresh network spreads pairs, files equal renderSites output, prepare writes none, rerun stable". Command: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`. Size: minutes (fixture build once + ~10 prepare/render calls). Rerun: any change to the pre-pass, `prepareSite`, or fixture network shape. Red on base: `written` contains `07-build/variant-assignment.json` (the bundle writes lone seeds today).
- **C2 (duplicate release).** Boundary: `runPhotoGate`. State: unbuilt `seed` file sharing a recorded pair is rewritten to a free pair; built / `review` / `fixture` files unchanged; lowest site id keeps; two protected sites sharing a pair halt `VARIANT_ASSIGNMENT_INVALID` naming both with zero writes. Catches silent duplicate pairs (#321's existing-state half). Test: `photo-gate.test.ts` "pre-pass releases duplicate unbuilt seeds and halts on protected duplicates". Same command. Red on base: today's spread leaves planted duplicate files untouched, so "rewritten" and "halt" assertions fail.
- **C3 (stale version + missing module).** Boundary: `runPhotoGate --reply done` then real `renderSites`. State: unbuilt site's file migrates to the resolved version; `_content_hashes` equal edited bodies; `renderSites` passes the bundle `PHOTO_PLACEMENT_STALE` check. Missing target module: unbuilt `seed` re-spreads; `review` unbuilt and built+upgrade halt `VARIANT_ASSIGNMENT_INVALID` naming the module. Tests: `run-render-sites.test.ts` "stale assignment recovers through gate and build" (`--stale-recover` lane) and "missing module: seed re-spreads, review and built halt" (`--module-drop` lanes, sandboxed). Command: `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`. Size: minutes (real renders). Rerun: pre-pass migration, photo-gate, or `loadPhotos` changes. Red on base: gate halts `VARIANT_ASSIGNMENT_INVALID` on the stale file (#326) — the completed-run assertion fails.
- **C4 (failed-upgrade state).** Boundary: `runPhotoGate` with and without `renderer_upgrade`. State: built site, file already at `to_version` beside an older build record completes `--reply done` with upgrade; the same run without upgrade halts `VARIANT_ASSIGNMENT_INVALID`. Test: `photo-gate.test.ts` "upgrade pin completes on migrated file; without upgrade halts". Command: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`. Red on base: `renderer_upgrade` field does not exist, so the file-vs-resolved mismatch halts both legs — the completed leg fails.
- **C5 (occupancy after migration).** Boundary: `runPhotoGate` and `renderSites` with an upgrade file. State: a new site with no file is never drawn the pair the upgraded site's migrated assignment holds. Tests: `run-render-sites.test.ts` `--spread-upgrade` lane (renderSites leg: upgrade-listed peer pinned at the exact pair the new site would draw) and `photo-gate.test.ts` gate leg (planted pair = the new site's seeded pick). Commands: `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` and `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`. Red on base: pre-migration occupancy lets the new site draw the planted pair — the distinct-pair assertion fails. This is the 2026-09-29 occupancy lesson's case.
- **C6 (omission halt).** Boundary: second `runPhotoGate --reply done` omitting a site that holds non-empty `photos.json`. State: halt `PHOTO_PLACEMENT_INVALID` naming the site; both `photos.json` files byte-unchanged. Test: `photo-gate.test.ts` "done reply omitting a placed site halts naming it and writes nothing". Command: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`. Red on base: the site is silently erased today (entries default to `[]`), so the expected halt is absent.

No criterion needs machinery that does not exist: `bun test`, `spawnSync` CLI, `linkOrSandboxClaude`, `injectRendererVersion`, `buildFixtureSites`, `cloneFixtureSites`/`SEED` are all in-tree.

## Red-on-base evidence

Tests committed before product code in `f97c96176` (this worktree branch).

- `check prepass-variant-assignment: 1 issues/open/variant-spread/network-assignment-prepass/implementation/check-prepass-variant-assignment-1792581802470-2116740.log` — 24 pass / 6 fail; every new `ensureNetworkAssignments pre-pass` case fails (`upgrade` is not part of the signature, `written` stays empty where migration is expected, no halt on built-mismatch or protected duplicates).
- `check prepass-photo-gate: 1 issues/open/variant-spread/network-assignment-prepass/implementation/check-prepass-photo-gate-1792581808992-2116971.log` — 8 pass / 5 fail; C1 fails on `chromePairs.size` 4 vs 5 (lone-seed collision reproducing #321), C2 on `released.source` never changing, C4 on `renderer_version` staying 1.7.0 and on `PhotoGateHalt` where `renderer_upgrade` is ignored, C5 on `expected halt` for the planted pair, C6 on the absent `PHOTO_PLACEMENT_INVALID`.
- `check prepass-render-sites: 1 issues/open/variant-spread/network-assignment-prepass/implementation/check-prepass-render-sites-1792581840737-2118729.log` — 12 pass / 3 fail; stale-recover exits `gate-initial` `VARIANT_ASSIGNMENT_INVALID` (#326 reproduced), module-drop halts `VARIANT_ASSIGNMENT_INVALID` at prepare, spread-upgrade draws `hero-plain|single` for site-4 = the planted upgraded pair.

## Open limitation

A duplicate pair lost by a non-target unbuilt seed site is detected but not rewritten (non-targets never write). It heals on any later run that includes the site as a target; the collision is occupied in the interim so no new site draws it. This matches the brief's "releases ... on unbuilt sites" scoped to affected sites.
