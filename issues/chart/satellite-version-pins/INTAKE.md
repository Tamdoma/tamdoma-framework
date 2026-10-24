# Intake: satellite-version-pins

## Scope

Destination: host-side scripts honor each site's pinned renderer version, so networks pinned to older renderers can be reviewed, upgraded and rebuilt without a new renderer.

- #360 rendered-review repairs propose modules outside the site's pinned renderer
- #365 networks built before profiles cannot upgrade because seed-source duplicates stay protected
- #370 favicon checks compare against the current version instead of the version that emits the icon link
- #374 a rerun halts on an assignment left by an unfinished earlier upgrade

## Provenance

- GitHub: Tamdoma/tamdoma-framework#360
- GitHub: Tamdoma/tamdoma-framework#365
- GitHub: Tamdoma/tamdoma-framework#370
- GitHub: Tamdoma/tamdoma-framework#374
- Operator: 2026-10-22 door message

## Source: Tamdoma/tamdoma-framework#360

# Rendered-review repairs propose renderer 1.9.x modules for sites pinned to 1.8.7, so every apply-review-repair.ts call halts VARIANT_ASSIGNMENT_INVALID

Source: Tamdoma/tamdoma-framework#360
URL: https://github.com/Tamdoma/tamdoma-framework/issues/360

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Blueprint satellite-network-v2, network `metro-pain-clifton-2026-q4`, phase `network-review-verify`, framework release `47d21200660cfdf2e212a2ef6497377f1cfd8938` (RENDERER_VERSION 1.9.1). All 10 sites are built and pinned to renderer 1.8.7 (`07-build/build-record.json`).

Rendered review r2 (`test-rendered-satellite-batch`, rendered-satellite-review route) emitted assignment findings proposing modules that exist only in 1.9.x: `hero-band` (sites 4/5/6/9), `two-col-left` (1/4/8), `cards` (2/3/9), footer `centered` (5/8) and `cta` (7). The verify gate (`test-audit-satellite-network` rendered-review-verify, `verify-rendered-review.ts`) accepted them into `08-review/repairs.json` (`repairs=10`).

The repair batch then ran `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts` per site. Every call exited 1:

```
HALT VARIANT_ASSIGNMENT_INVALID site=<id> slot=<s> module=<m> not in renderer module table (renderer 1.8.7)
```

The 1.8.7 table has hero {lede, split, plain}, columns {single, two-col}, footer {single-line, grid}: 3 x 2 = 6 main pairs, so a 10-site network pinned to 1.8.7 cannot reach a collision-free main assignment at all.

Log: `.spec/testing/logs/test-rendered-satellite-batch/2026-10-21-rendered-repair-r1-b1.md`

## Location

satellite-network-v2, network-rendered-review -> network-review-verify -> repair lane (`test-rendered-satellite-batch` rendered-repair, `apply-review-repair.ts`).

## Reproduction

1. Build a satellite network on an older renderer (here 1.8.7), then update the framework so RENDERER_VERSION is 1.9.1.
2. Run the rendered review and the review-verify gate.
3. Dispatch the repair batch from `repairs.json`.

Every repair whose proposed module exists only in 1.9.x halts. Seen on 9 of 10 sites in one run.

## Expected behavior

Repair proposals that the pinned renderer can apply, or a gate that rejects proposals outside the pinned table, or the review lane directing a renderer_upgrade when the pinned table cannot satisfy the distinctness rule.

## Urgency

Blocks `network-review-verify` for any network pinned to an older renderer: no repair can land, so the phase cannot close. Workaround: none confirmed. Upgrading the network to 1.9.1 via `run-sites.ts --upgrade` is the intended path.

## Suspected cause

The review subroutine `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:88-90` lists the 1.9.x module names (hero-lede, hero-split, hero-plain, hero-band; single, two-col, two-col-left, cards; footer single-line, grid, centered, cta) with no reference to the site's pinned renderer. `verify-rendered-review.ts` only checks that a site's proposals do not conflict with each other (~line 264), not that they exist in the site's pinned table. `apply-review-repair.ts` (~line 167) resolves the pinned version with `resolveRendererVersion` and loads that version's table, so it rejects them.
Whose view: both.
Files read: `rendered-satellite-review.md`, `apply-review-repair.ts`, `render-sites.ts` (resolveRendererVersion), `variant-assignment.ts`, `verify-rendered-review.ts` (grep only).
Not inspected: whether review-prep passes the pinned version or module table to the reviewer in the batch handoff.
Related reports: Tamdoma/tamdoma-framework#350 (closed, same network; another case of current-version assumptions breaking pinned sites, different mechanism). Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-19` (limit 30), "apply-review-repair" (limit 10), "module table pinned" (limit 10).

## Source: Tamdoma/tamdoma-framework#365

# Satellite networks built before the network-assignment prepass can never re-render a site: ensureNetworkAssignments halts VARIANT_ASSIGNMENT_INVALID "protected sites share pair" on every render

Source: Tamdoma/tamdoma-framework#365
URL: https://github.com/Tamdoma/tamdoma-framework/issues/365

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

In blueprint satellite-network-v2, network `metro-pain-clifton-2026-q4` (the network #321 was filed from), every render halts:

`VARIANT_ASSIGNMENT_INVALID protected sites X and Y share the hero x columns|header_nav x footer pair ... on renderer V`

All 10 sites are built (`07-build/build-record.json` exists) and carry the photo-gate seeded `07-build/variant-assignment.json` files described in #321, so they share pairs. Example: `nav-minimal|single-line` is held by sites 1, 3, 4, 6 and 8.

- `apply-review-repair.ts` for one site halts even when that site's new pair is unique, because other untouched built sites still share pairs.
- `run-sites.ts --upgrade <file>` with all 10 site ids listed also halts, because migration keeps each file's slots and the duplicates move into the `to_version` group.

Still present after updating to release 620d7d54f (RENDERER_VERSION 1.10.2).

## Location

dev-render-satellite: `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` (`ensureNetworkAssignments`), reached from `render-sites.ts` (network build and upgrade) and `apply-review-repair.ts` (rendered-review repairs). Network is stuck at phase `network-review-verify`.

## Reproduction

1. Have a satellite network whose sites were built before the network-assignment prepass and share (hero, columns) or (header_nav, footer) pairs.
2. Run any single-site repair through `apply-review-repair.ts`, or `run-sites.ts --upgrade` listing every site.
3. Every run halts `VARIANT_ASSIGNMENT_INVALID ... protected sites ... share ...`.

Frequency: every run.

## Expected behavior

A network built before the prepass can reach distinct pairs through a supported route (repair, upgrade or reseed) instead of halting on every render.

## Urgency

Blocks the whole network: rendered-review repairs cannot apply, so network-review-verify cannot pass and the network cannot reach human gate or deploy. Workaround: hand-edit every site's `07-build/variant-assignment.json` to distinct pairs (and distinct profiles on 1.10.x), then run the upgrade render for all sites. This bypasses the repair script.

## Suspected cause

Supported hypothesis: `ensureNetworkAssignments` step 3 (`variant-assignment.ts` ~756-778) marks a site protected when it is built or its source is `review`/`fixture`, groups every config site (not only render targets) by planned version, and halts when 2 or more protected sites hold the same pair. Only unprotected (unbuilt seed) losers are released. Contributing condition: networks built before the prepass already hold duplicate pairs on built sites, and no route releases a built site's pair, so every render scans those untouched duplicates and halts. The new profile dimension has the same rule (~869-873, "share profile ... on renderer"), so 1.10.x networks hit the same deadlock on profiles.

Whose view: both.

Files read: `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` (doc comment ~540-569, step 1 ~583-665, step 3 ~756-790, profile dedupe ~856-880), as installed in the consumer repo by the framework updater.

Not inspected: whether a reseed or operator-intent route outside `render-sites.ts` / `apply-review-repair.ts` can release built pairs. Such a route would disprove "no supported route".

Related reports: Tamdoma/tamdoma-framework#321 (cause of the shared pairs, closed "delivered by network-assignment-prepass"; the fix does not cover already-built duplicates). Tamdoma/tamdoma-framework#360 (repairs propose modules from the wrong renderer, a separate halt on the same repair path). Searched Tamdoma/tamdoma-framework, state all, limit 10-20: "protected sites share", "VARIANT_ASSIGNMENT_INVALID", "ensureNetworkAssignments", "variant-assignment", and @me since 2026-10-20.

## Source: Tamdoma/tamdoma-framework#370

# Satellite audit halts ICON_LINK_TARGET_MISSING (/favicon.png missing) for sites pinned to an older renderer that have no favicon record after a framework update raises RENDERER_VERSION

Source: Tamdoma/tamdoma-framework#370
URL: https://github.com/Tamdoma/tamdoma-framework/issues/370

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Blueprint `satellite-network-v2`, network `apollo-house-nyc-2026-q4`, phase network-build, framework release `620d7d54fd7ef03e0682a673e0a6b655518484f1` (`RENDERER_VERSION` 1.10.2, `render-sites.ts:72`).

The network-build handoff pinned all 10 sites to renderer 1.9.1 through `renderer-upgrade-1.9.1.json` (`{"to_version":"1.9.1","site_ids":[site-1..site-10]}`). Sites 1-5 had `07-build/favicon-assignment.json` from earlier runs when 1.9.1 was the current renderer. Sites 6-10 had no favicon record.

Sites 1-5 built and passed audit. Site-6 audit halted:

```
ICON_LINK_TARGET_MISSING site-6/07-build/dist/.../index.html links /favicon.png, resolved to a missing file
```

The frozen 1.9.1 bundle emits the favicon link (`renderers/1.9.1/render.js` contains `favicon.png`), but no favicon PNG was planned or written for site-6.

## Location

`.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` `planFavicons`, called from `render-sites.ts:452` and `photo-gate.ts:478`; audit check `ICON_LINK_TARGET_MISSING`.

## Reproduction

1. Have a network where some sites already have `07-build/favicon-assignment.json` and others do not.
2. Update the framework so `RENDERER_VERSION` rises past the renderer the network was built on.
3. Pin all sites to the older renderer with a `renderer_upgrade` file and run photo-gate, then network-build.
4. Sites without a favicon record fail audit with `ICON_LINK_TARGET_MISSING`.

Seen once, deterministic from the code path.

## Expected behavior

A site pinned to a renderer whose bundle emits the favicon link gets a favicon planned and written, or the pin is refused before the build starts.

## Urgency

Blocks network-build for every site with no favicon record. Workaround: write `renderer-upgrade-1.10.2.json` for all sites, point the handoff `renderer_upgrade_path` at it, rerun `photo-gate.ts --reply keep --upgrade <file>`, rebuild. This forces the whole network onto the newest renderer, which can bring new layout changes and checks.

## Suspected cause

`planFavicons` (`favicon-assign.ts:160-172`) builds its target set only from sites whose resolved renderer equals `currentVersion`, so a site pinned to 1.9.1 with no record gets no favicon plan. `photo-gate.ts:510-517` skips favicon verification and PNG commit for non-current renderers, with the comment "older pinned bundles emit no favicon reference". That assumption is false for 1.9.1, whose bundle does emit `/favicon.png`. The #350 fix covers pinned sites that already hold a favicon record, not pinned sites with none.

Whose view: both.

Files read: `favicon-assign.ts:150-185`, `photo-gate.ts:500-520`, `render-sites.ts:72,452` (grep), `renderers/1.9.1/render.js` (grep for `favicon.png`). All in the consumer's installed framework copy at release 620d7d54, not the destination source.

Not inspected: the #350 change itself, the audit check source, which older renderer versions emit the favicon link.

Related reports: Tamdoma/tamdoma-framework#350 (closed, same trigger, but covers sites with an existing favicon record); #215 (closed, original favicon feature). Searched Tamdoma/tamdoma-framework, states all: "ICON_LINK_TARGET_MISSING" (limit 10, none), "favicon" (limit 15), "favicon pinned renderer" (limit 10), plus @me since 2026-10-20 (limit 30).

## Source: Tamdoma/tamdoma-framework#374

# Satellite network-build rerun halts VARIANT_ASSIGNMENT_INVALID for never-rendered sites after a halted renderer upgrade, when the rerun targets a newer renderer than the halted run

Source: Tamdoma/tamdoma-framework#374
URL: https://github.com/Tamdoma/tamdoma-framework/issues/374

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

Network sanara-lodi-2026-q4, 10 sites, all built at renderer 1.9.1. Rework 4 of network-build ran with a renderer_upgrade pin to 1.10.2 for sites 1-10. It halted `NETWORK_BUILD_FAILED site=site-6 audit: bioidentical-hormone-providers-ranked:performance` (#372). By then all 10 sites' `07-build/variant-assignment.json` had `renderer_version: "1.10.2"`. Sites 1-6 were rebuilt and their `build-record.json` says 1.10.2. Sites 7-10 were never rendered, so their `build-record.json` still says 1.9.1.

The next network-build ran with a renderer_upgrade pin to a newer renderer (here a locally frozen 1.10.3-local carrying the #372 font-preload fix) for sites 1-10. It halted before any render with `VARIANT_ASSIGNMENT_INVALID`: "variant-assignment.json renderer_version 1.10.2 matches neither upgrade target 1.10.3-local nor build record version 1.9.1" for sites 7-10. The run also wrote no failed network-build ledger entry.

## Location

`.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`, `ensureNetworkAssignments` (upgrade branch around lines 650-663, migration step around 684-705), called from `render-sites.ts:483` before any site renders. Blueprint satellite-network-v2, phase network-build.

## Reproduction

1. Network with sites built at renderer A.
2. Run network-build with a renderer_upgrade pin to B for all sites, and have it halt on an audit for a site in the middle (any audit failure).
3. Rerun network-build with a renderer_upgrade pin to C (C != B, e.g. the release that fixes the halt in step 2).
4. Every site after the halting site fails `VARIANT_ASSIGNMENT_INVALID`. Seen once, deterministic from the code.

## Expected behavior

A halted upgrade leaves every site in a state that a later upgrade (to the same or a newer renderer) can take. Or the run records a failed entry that names the stuck sites and how to recover.

## Urgency

Blocks the whole network-build. The natural recovery after a renderer bug halts an upgrade (wait for the fixed renderer, upgrade to it) hits this every time. Workaround: rerun with the original pin B (which may re-hit the original failure), or hand-edit `renderer_version` in the stuck sites' variant-assignment.json to the new target. The second is only safe when B and C have identical modules.json and profiles.json, as they did here.

## Suspected cause

`ensureNetworkAssignments` plans and migrates (writes) every listed site's variant-assignment.json to the upgrade target before any site renders. The build record changes only when that site renders. A halt partway through leaves never-rendered sites with file = B and record = A. The upgrade branch accepts a file only when `file.renderer_version === toVersion` or `=== buildRecordVersion(siteRoot)`, so B matches neither C nor A. Contributing condition: the file write is not tied to a completed render, and the version check has no notion of an earlier, unfinished upgrade.
View: agent.
Files read: `variant-assignment.ts` 625-720 (installed consumer copy from release 620d7d54, not the destination source), the 4 site variant-assignment.json and build-record.json files.
Not inspected: where the failed ledger entry should be written for halts raised inside `ensureNetworkAssignments`, so the missing ledger entry is only observed, not traced.
Related reports: #365 (same halt code, different check: protected-site pair), #360 (same code, repair proposals for 1.8.7 sites), #326 (same code, photo gate after renderer_upgrade, closed), #372 (the audit failure that caused the halted upgrade here). Searched Tamdoma/tamdoma-framework, all states: my reports since 2026-10-20 (limit 30), "renderer upgrade variant-assignment" (limit 10), "VARIANT_ASSIGNMENT_INVALID" (limit 10).

## Source: operator 2026-10-22 door message

/chart-issues Look at the newly pulled issues. Use slot B as a consultant, categorize them, consolidate them and find the best, most elegant solutions that don't bloat the code. Elegance, simplicity and scalability. I give you full permissions to work on autopilot.

## Agent findings

Base: main `6a8e5a85b`. Maps and rebuttal: `issues/chart/hook-evidence-integrity/slots/map-merged.md`, `map-B.md`, `map-rebuttal-B.md`.

- The host prepass (`.claude/skills/dev-render-satellite/scripts/render-sites.ts:483` `ensureNetworkAssignments`), `photo-gate.ts`, `favicon-assign.ts` and `apply-review-repair.ts` run current source, so fixes here reach networks pinned to older renderers. (A)
- #360: review-prep hands each site's pinned module table to the reviewer. `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:90,92` stops hard-coding module names. `verify-rendered-review.ts` rejects proposals outside the pinned table through the existing validator (`variant-assignment.ts:171`). (A,B)
- #370: every frozen bundle from 1.7.0 onward emits `/favicon.png`, and 1.0.0-1.6.3 do not. The comment at `photo-gate.ts:510-511` is wrong. One `FAVICON_MIN_VERSION` predicate shared by `favicon-assign.ts:168-170`, `:226` and `photo-gate.ts:510-517` replaces the `=== currentVersion` checks. (A,B)
- #374: `variant-assignment.ts:638` branches on upgrade intent, `:652-662` halts on a third version state, and `:668` onward validates slots and profile against the target table. Deleting the halt lets a file at an unfinished earlier upgrade migrate like any other. Keep invalid-profile and module rejection, and record prepass halts in network-build failure accounting. (A,B after rebuttal B4)
- #365: `protectedFlag` (`variant-assignment.ts:756`) protects built seed-source sites against duplicate release, and profile duplicate protection repeats at `:856-873`. Both dimensions must release only the selected upgrade targets, keeping review and fixture records and untouched sites' occupancy. The halt names the upgrade route. (A,B after rebuttal B5)

## Source: operator 2026-10-23 door message

yes, fix the mechanism first, then test it, and then continue charting until we're done with all the issues. Full autopilot. Use slot b as the consultant all the time.
