# Intake: satellite-design-lane

## Scope

Satellite network-homepage-design lane: design units cannot dispatch, close, or consume the right inputs because the same fact (artifact path, attempt identity, renderer target, directions contract, client-link placement, contact form presence) has two authorities that drift. Destination: framework repo, one standalone issue, parallel leaves.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#429
- GitHub: Tamdoma/tamdoma-framework#439
- GitHub: Tamdoma/tamdoma-framework#433
- GitHub: Tamdoma/tamdoma-framework#432
- GitHub: Tamdoma/tamdoma-framework#427
- GitHub: Tamdoma/tamdoma-framework#431
- GitHub: Tamdoma/tamdoma-framework#436
- GitHub: Tamdoma/tamdoma-framework#440
- GitHub: Tamdoma/tamdoma-framework#434
- Operator: chart-framework door pane wA:pMT, 2026-10-27T19:03Z (autopilot switch-on, handed list = the 29 freshly pulled framework seeds)

## Source: Tamdoma/tamdoma-framework#429

# network-homepage-design cannot close after a site redesign: unit-outcomes looks for the design output under a doubled network path ("/seo/…/<net>/seo/…/<net>/site-2/…")

Source: Tamdoma/tamdoma-framework#429
URL: https://github.com/Tamdoma/tamdoma-framework/issues/429

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

After a successful `design-satellite-homepage` redesign dispatch for site-2, `advance-phase --from network-homepage-design --manifest seo/satellite-network/ayang-pbn-2026-q4/00-network/homepage-design-manifest.yaml` refuses with `manifest coverage incomplete for phase network-homepage-design: missing unit outputs: site-2`.

The worker log has `result: DONE`, unit `site-2` `result: done`, and outputs listed as repo-relative paths (`seo/satellite-network/ayang-pbn-2026-q4/site-2/05-design-system/site-design/manifest.json`, …). The package exists, and `check-site-design.ts seo/satellite-network/ayang-pbn-2026-q4/site-2` exits 0.

In `00-network/unit-outcomes.json` the unit is `disposition: "unresolved"` with evidence `missing: ["/seo/satellite-network/ayang-pbn-2026-q4/seo/satellite-network/ayang-pbn-2026-q4/site-2/05-design-system/site-design/manifest.json"]`. The network folder appears twice. Every design and display-copy unit recorded in this phase shows the same doubled path and is `unresolved`.

## Location

`.claude/skills/_shared/scripts/unit-outcomes.ts` `unitPathOf` (~line 240, called at ~492), fed by handoffs from `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`. Phase `network-homepage-design` of blueprint `satellite-network-v2`. Framework release 8e87f3ad9b7ebaea7f81d44e797eda0889e08967, Linux.

## Reproduction

1. On a network whose sites are already built, write `00-network/homepage-design-request.json` with `operator_named_sites: ["site-2"]`.
2. Run `design-prep.ts ayang-pbn-2026-q4`. It emits `homepage-design-handoffs/site-2.json`, whose `work.items[0].path` is `seo/satellite-network/ayang-pbn-2026-q4/site-2/05-design-system/site-design/manifest.json` (repo-relative, no leading slash). The manifest unit path is `site-2/05-design-system/site-design/manifest.json` and `output_dir` is `/seo/satellite-network/ayang-pbn-2026-q4`.
3. Dispatch the handoff. The worker logs `done`.
4. Run `record-design-step.ts --step design --site site-2 --revision 2`, then `advance-phase.ts --from network-homepage-design --manifest …`.
5. advance-phase refuses with `missing unit outputs: site-2`.

Seen once, on network ayang-pbn-2026-q4, on every unit of the phase.

## Expected behavior

A unit whose declared output exists and whose log reports `done` resolves `complete`, so the documented phase close succeeds.

## Urgency

The design phase cannot close by its documented path after any site design dispatch, so network-build is blocked. No verified workaround.

## Suspected cause

Agent view. `unitPathOf` returns a path unchanged only when `resolvePath(normalized) === normalized`, which means it must be absolute. Otherwise it prefixes the manifest `output_dir` key (`/seo/satellite-network/ayang-pbn-2026-q4`). Its comment says `work.items[]` paths arrive "already rebased under output_dir". design-prep instead writes them repo-relative without a leading slash, so they are not absolute and get rebased a second time. That gives the doubled path, which `artifactRevisionFor` reports as missing.
Files read: unit-outcomes.ts (`unitPathOf`, `artifactRevisionFor`, `fileBytes`), advance-phase.ts (`checkManifestRule`), design-prep.ts (`Handoff.work.items`, manifest writer), the site-2 handoff, the worker log and unit-outcomes.json. All are the installed framework copies in the consumer repo.
Not inspected: whether other lanes' handoffs use the leading-slash form `unitPathOf` expects. Not tested: a site-2 handoff with a leading-slash path.
Related reports: Tamdoma/tamdoma-framework#413 (closed): same refusal in the same phase, but the cause there was a directory unit path (EISDIR). Here the unit path is a file and the path is doubled. Tamdoma/tamdoma-framework#390 (closed): the same `unresolved` symptom from an `output_dir` with a trailing slash, which is a different spelling. Searched Tamdoma/tamdoma-framework, all states, for "unit-outcomes unresolved" (limit 8), "design-prep work.items path" (limit 8), and the account's reports since 2026-10-25 (limit 20).

## Source: Tamdoma/tamdoma-framework#439

# network-homepage-design repair units record "complete" but never read current: input_revision hashes the handoff item spec_path, the re-check hashes the manifest's output_dir-relative spec_path

Source: Tamdoma/tamdoma-framework#439
URL: https://github.com/Tamdoma/tamdoma-framework/issues/439

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On network cvva-pbn-2026-q4 (release 8e87f3ad9, Linux, bun 1.4.3), with a local fix for #429 applied, 7 site-design repair dispatches (revision 2) were recorded in `00-network/unit-outcomes.json` under request `sha256:6e6dd70…` as `disposition: "complete"`. `advance-phase.ts --from network-homepage-design --manifest seo/satellite-network/cvva-pbn-2026-q4/00-network/homepage-design-manifest.yaml` still refused with `manifest coverage incomplete … missing unit outputs: site-10, site-2, site-4, site-5, site-6, site-7, site-9`.

`readOutcomes()` returns `current: false`, `revisions_current: false` for each of them. Every path in `artifact_revision` still rehashes to its stored value, the request id equals `requestIdFor(manifest)`, and the spec and manifest files were not modified after recording. So the mismatch is in `input_revision`.

## Location

`.claude/skills/_shared/scripts/unit-outcomes.ts`: `evaluateUnits` computes `input_revision: inputRevisionFor(unitId, inputPathsOf(unit), review)` with `unit = { ...manifestUnit, ...item }` (~line 489, ~542). `revisionsMatch` recomputes it with `inputPathsOf(manifestUnit)` from the manifest index (~line 665). The handoffs come from `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`.

## Reproduction

1. Run `design-prep.ts <net>` so it emits site handoffs. Each `work.items[0].spec_path` is repo-relative (`seo/satellite-network/<net>/00-network/homepage-design-specs/site-4.yaml`). The manifest unit's `spec_path` is output_dir-relative (`00-network/homepage-design-specs/site-4.yaml`), and the manifest `output_dir` is `/seo/satellite-network/<net>`.
2. Dispatch a site handoff. The worker logs `done`, and the unit is recorded `complete`.
3. Call `unfinishedUnits()` or run `advance-phase`. The unit is still listed as missing.

Seen on all 7 units of one dispatch round.

## Expected behavior

A unit recorded `complete` whose artifacts and inputs are unchanged reads `current`, so the phase close passes.

## Urgency

network-homepage-design cannot close through advance-phase for any design or repair dispatch, even once #429 is fixed. Workaround used: re-run design-prep, which emits zero handoffs, then `enter-blueprint.ts satellite-network-v2 --bind network_id=<net> --at network-build`.

## Suspected cause

The two sides hash different input path strings. At record time the item's repo-relative `spec_path` overrides the manifest's. That path resolves to the real spec file, so both the path string and the file hash enter `input_revision`. At re-check time `inputPathsOf(manifestUnit)` uses the output_dir-relative `spec_path`. `fileBytes` resolves that against the repo root, so the file is not found and its hash is null, and the path string differs as well. The two hashes therefore never match. Contributing condition: `inputPathsOf` does not apply the output_dir rebasing that `unitPathOf` applies to `path` (the same family as #429 and #390).
Whose view: agent.
Files read: unit-outcomes.ts (`unitPathOf`, `inputPathsOf`, `inputRevisionFor`, `evaluateUnits`, `revisionsMatch`, `readOutcomes`, `liveRequestIds`, `unfinishedUnits`); design-prep.ts handoff item construction; the network's homepage-design-manifest.yaml and unit-outcomes.json.
Not inspected: whether other lanes whose handoff items carry a spec_path spelled differently from the manifest's hit the same mismatch.
Related reports: Tamdoma/tamdoma-framework#429 (same lane, doubled `path`; a different field and comparison), #390 (output_dir spelling). None found for input_revision (query "input_revision current" and "revisions_current", state all, limit 6).

## Source: Tamdoma/tamdoma-framework#433

# A new network-homepage-design cycle reuses the previous cycle's handoff ids and log paths, so pretool-skill blocks the dispatch with log-collision

Source: Tamdoma/tamdoma-framework#433
URL: https://github.com/Tamdoma/tamdoma-framework/issues/433

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4 had already finished one `network-homepage-design` round under the old homepage-design contract: a plan dispatch plus site designs at revision 1, with site-7 also at revision 2. After the framework update to 8e87f3ad9, all 10 sites needed new site-design packages. With the old directions file moved aside, `design-prep.ts` emitted `homepage-design-handoffs/network-plan.json` again with id `homepage-design-cvva-pbn-2026-q4-plan-1`. Dispatching it was blocked:

`[tamdoma][BLOCK][log-collision] Declared log path already holds a DONE log script=pretool-skill.ts path=.spec/workspaces/seo/satellite-network/cvva-pbn-2026-q4/design-logs/homepage-design-cvva-pbn-2026-q4-plan-1.md`

The new site handoffs had the same problem. Their ids and log paths, `homepage-design-<net>-site-<n>-1`, matched the previous round's DONE logs.

## Location

`.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: plan id `'homepage-design-' + networkId + '-plan-1'` (~line 214) and site id `'homepage-design-' + networkId + '-' + siteId + '-' + revision` (~line 256), with log paths derived from the id. `.claude/hooks/pretool/pretool-skill.ts` log-collision rule (~line 405). Phase `network-homepage-design`, blueprint `satellite-network-v2`.

## Reproduction

1. Finish a network-homepage-design round, which leaves DONE logs at `design-logs/homepage-design-<net>-plan-1.md` and `...-site-<n>-1.md`.
2. Start a new design cycle for the same sites. Here that was a contract change after a framework update. A package cycle starting at revision 1 would do the same.
3. Run `design-prep.ts <net>` and dispatch the emitted handoff.
4. pretool-skill blocks with `log-collision`.

Seen once, for the plan handoff. The site handoffs had the same id shape and their old logs existed.

## Expected behavior

Not provided.

## Urgency

A new design cycle can't be dispatched until the old DONE logs are moved out of `design-logs/`. Workaround used: move the old `homepage-design-*` logs out of the folder, then dispatch.

## Suspected cause

Handoff ids, and the log paths built from them, include the revision but not the package `cycle` that the spec carries (`cycle`, `revision`, `repairs_used`). The plan id is the fixed constant `plan-1`. A later cycle that starts again at revision 1, or a second plan, therefore produces the same log path as an earlier DONE log. The log-collision guard then refuses it.
Whose view: agent.
Files read: design-prep.ts, pretool-skill.ts (log-collision block), a generated homepage-design-specs/site-1.yaml showing `cycle: 1`, `revision: 1`.
Not inspected: whether the cycle number would have gone up for a network that had a v2 package before; here the earlier designs were legacy homepage-design v1, which prep treats as no package.
Related reports: none found (Tamdoma/tamdoma-framework, query "log-collision DONE log", state all, limit 6; the closest results #290, #241 and #305 cover different mechanisms).

## Source: Tamdoma/tamdoma-framework#432

# design-prep emits site-design specs with "kinds: {}" when an existing homepage-directions.json has no per-kind ideas, so designers get empty page-kind steering

Source: Tamdoma/tamdoma-framework#432
URL: https://github.com/Tamdoma/tamdoma-framework/issues/432

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

After framework update to release 8e87f3ad9, network cvva-pbn-2026-q4 still had the `00-network/homepage-directions.json` written before the update. Each entry carried `site_id` and `direction` only, with no `kinds`. Running `design-prep.ts cvva-pbn-2026-q4` emitted no network-plan handoff and 10 site-design handoffs. Every spec under `00-network/homepage-design-specs/<site>.yaml` carried `kinds: {}`.

Running the network-plan gate by hand on the same file, `check-homepage-directions.ts <directions.json> <config.json> <network_root>`, exits 1 with `site site-1 missing an idea for sitemap page kind home`.

## Location

`.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (`directionsPath` line ~87, existence check ~353, directions read ~387, spec `kinds: direction?.kinds ?? {}` ~524). Gate `homepage-directions-valid` in `.claude/skills/design-satellite-homepage/verification-gates.json` (routes: network-plan only). Phase `network-homepage-design`, blueprint `satellite-network-v2`.

## Reproduction

1. Have a network whose `homepage-directions.json` predates per-kind `kinds` ideas.
2. Update the framework to 8e87f3ad9.
3. Run `design-prep.ts <network_id>`.
4. Read any emitted `homepage-design-specs/<site>.yaml`. It shows `kinds: {}`.

Seen once, on all 10 sites.

## Expected behavior

Not provided.

## Urgency

The site-design unit says its steering inputs are `industry`, `direction` and the per-kind `kinds` ideas, so the designers would run with no page-kind ideas, and nothing warns about it. Workaround used: move the old directions file aside, so prep emits the network-plan handoff and a fresh directions file gets written and gated.

## Suspected cause

design-prep only checks that the directions file exists before reading it. The `homepage-directions-valid` gate that checks per-kind coverage runs only on the network-plan route. A directions file that already exists is never re-checked, and a missing `kinds` falls back to `{}`. A file written under the older contract therefore passes straight into the site specs.
Whose view: agent.
Files read: design-prep.ts, verification-gates.json, subroutines/units/network-plan.md, subroutines/units/site-design.md (consumer copies installed from the release).
Not inspected: whether a later gate on the site-design route checks `kinds` coverage.
Related reports: none found (Tamdoma/tamdoma-framework, query "homepage directions kinds" and "check-homepage-directions", state all, limit 6).


## Source: Tamdoma/tamdoma-framework#427

# Sites redesigned at network-homepage-design reach network-build without nav_routes in chrome.json, because renderer-upgrade.json is written after content-verify has already run

Source: Tamdoma/tamdoma-framework#427
URL: https://github.com/Tamdoma/tamdoma-framework/issues/427

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Network sun-aesthetic-2026-q4 (10 sites, built earlier on renderer 1.11.2). After the framework update to renderer 1.12.0, the operator re-entered at `network-homepage-design` to redesign site-1 and site-8 (`00-network/homepage-design-request.json` = `{"operator_named_sites":["site-1","site-8"]}`). design-prep wrote `00-network/renderer-upgrade.json` = `{"to_version":"1.12.0","site_ids":["site-1","site-8"]}`.

Both design sessions ran their final gate (`bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>`). site-1 fails with `CHROME_COPY_INVALID ... nav_routes missing`. The site-8 designer reported the same failure. Both sites' `04-content/chrome.json` are in the old (pre-1.12.0) shape with no `nav_routes`. On a scratch copy with `nav_routes` added, every design rule passes. The designer correctly does not edit chrome.json because write-satellite-content owns it.

No phase between `network-homepage-design` and `network-build` writes or repairs chrome.json, so the redesigned sites cannot build.

## Location

satellite-network-v2 blueprint phase order and the chrome contract:
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md:44-60` (content-verify, then network-photo-gate, then network-homepage-design, then network-build)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:565` (writes renderer-upgrade.json)
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts:93` and `.claude/skills/write-satellite-content/scripts/verify-network.ts:1738` (read renderer-upgrade.json to decide whether a site needs nav_routes)
- `.claude/skills/_shared/libraries/chrome-copy.ts:143-174` (parseChromeJson requires nav_routes at >= 1.12.0 and refuses it below)

## Reproduction

1. Have a network whose sites were built on a renderer below 1.12.0 and that passed content-verify then.
2. Update the framework to renderer 1.12.0.
3. Enter at `network-homepage-design` (`enter-blueprint.ts --at network-homepage-design`) and name some sites for redesign.
4. Run the design sessions. check-site-design.ts fails `CHROME_COPY_INVALID nav_routes missing` on each named site.

Seen on both named sites, every time.

## Expected behavior

A site that design-prep puts in renderer-upgrade.json gets a 1.12.0-shape chrome.json (nav_routes plus nav_labels) before its design gate or network-build needs it, without the operator re-running content phases by hand.

## Urgency

Blocks the network before network-build. Workaround: re-enter at `content-review` so content-verify reruns with renderer-upgrade.json present and its `<site>/chrome` repair adds nav_routes. That re-reviews all 10 sites' bodies (slow and costly) only to fix two menus. content-verify is not in `entry_phases`, so it cannot be entered directly.

## Suspected cause

Agent view. The upgrade decision is made at network-homepage-design (design-prep writes renderer-upgrade.json), but the only producer and checker of the chrome.json shape that depends on it (content-verify via verify-network.ts and check-chrome-set.ts) runs earlier in the blueprint. Nothing after design re-checks chrome.json against the upgrade intent. Contributing: the fixture chain writes renderer-upgrade.json up front, before any content check (`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:761`), so the tests never see the ordering where the intent appears after content-verify.

Files read: the blueprint, design-prep.ts, check-chrome-set.ts, verify-network.ts, chrome-copy.ts, run-fixture-network.ts and the chrome-copy instruction at `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md:9`. These are the framework-installed copies in the consumer repo at release 8e87f3ad, not the framework source.

Not inspected: whether network-build or run-sites.ts `--upgrade` is meant to handle chrome.json migration. A build-time migration path would disprove this.

Related reports: #407 (closed, nav was always section roots plus About; likely where nav_routes was introduced, different defect). Searched Tamdoma/tamdoma-framework, all states: "renderer-upgrade nav_routes" (limit 10, none), "check-chrome-set" (limit 10, unrelated #263 and #79), and the filing account's reports since 2026-10-25 (limit 20, none cover this).

## Source: Tamdoma/tamdoma-framework#431

# After a re-plan of a previously built satellite network, content-prep chrome gate refuses nav_routes on every site (CHROME_SET_INVALID) until renderer-upgrade.json is written by hand

Source: Tamdoma/tamdoma-framework#431
URL: https://github.com/Tamdoma/tamdoma-framework/issues/431

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Network `metro-pain-clifton-2026-q4` (10 sites), blueprint `satellite-network-v2`, framework release 8e87f3ad (commit a8f4db3e1, `RENDERER_VERSION` 1.12.0), Linux. All 10 sites had been built in an earlier run, so each has `site-*/07-build/build-record.json` pinning renderer 1.10.3. The operator re-entered from `network-plan` and redid the network. The new plan's sitemap and persona hashes no longer match those build records.

The content-prep close printed one line per site, for all 10 sites:

```
CHROME_SET_INVALID: site=site-N file=site-N/04-content/chrome.json field=nav_routes ...
```

Each site's `chrome.json` carries `nav_routes`, which renderer 1.12.0 uses to build menus. No `00-network/renderer-upgrade.json` existed at that point.

## Location

satellite-network-v2, phase content-prep, chrome-copy-complete gate:
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts:33-47` and `:93-96`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:185-206` (`resolveRendererVersion`)

## Reproduction

1. Have a satellite network whose sites were built on a renderer below 1.12.0 (build-record.json present).
2. Update the framework to renderer 1.12.0.
3. Redo the network from network-plan through content-writing.
4. Close content-prep. Every site fails `CHROME_SET_INVALID field=nav_routes`.

Seen once on 10 of 10 sites.

## Expected behavior

A network re-planned on the current framework, whose stale build records no longer match its plan, is not held to the old build's renderer pin at content-prep, so the gate does not refuse chrome fields the current renderer requires.

## Urgency

Blocks content-prep on every re-plan of a previously built network. Workaround: write `seo/satellite-network/<network>/00-network/renderer-upgrade.json` by hand (to_version 1.12.0, all site ids), then rerun the prep close check-only, which passed.

## Suspected cause

`resolveRendererVersion` (`render-sites.ts:185-206`) returns the upgrade `to_version` only when `renderer-upgrade.json` lists the site, otherwise the `renderer_version` from any existing `07-build/build-record.json`, and only falls back to `RENDERER_VERSION` when no build record exists. It does not consider whether that build record is stale against the current sitemap or persona. `check-chrome-set.ts:43-46` uses that version to pick the nav rule, so a stale 1.10.3 record selects the section-roots contract, and `parseChromeJson` refuses `nav_routes`. Contributing condition: in this blueprint `renderer-upgrade.json` is normally written later (design-prep, network-homepage-design), so nothing before content-prep records the upgrade intent.

Whose view: both (reporter observation, agent reading of the code).

Files read: `check-chrome-set.ts`, `render-sites.ts:185-215`.

Not inspected: `chrome-copy.ts` `parseChromeJson` body, the content-prep writer that produced nav_routes, and whether any re-plan path is meant to clear or supersede stale build records.

Related reports: Tamdoma/tamdoma-framework#427 (same condition, upgrade intent recorded in renderer-upgrade.json after content gates read it, but the reverse symptom: redesigned sites lack nav_routes at design and build). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-10-25 (limit 30) and "renderer-upgrade build-record" (limit 8).

## Source: Tamdoma/tamdoma-framework#436

# Satellite site with footer client-link placement passes check-site-design without a {{{client_link}}} slot in chrome.html, then network-build halts CLIENT_LINK_PAYLOAD_MISSING on every page

Source: Tamdoma/tamdoma-framework#436
URL: https://github.com/Tamdoma/tamdoma-framework/issues/436

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

On network ayang-pbn-2026-q4, site-7's link plan places the client link in the footer (`site_placement: footer`). Its saved site-design package, written by `design-satellite-homepage`, has a `chrome.html` footer with no `{{{client_link}}}` binding. `check-site-design.ts seo/satellite-network/ayang-pbn-2026-q4/site-7` exited 0.

network-build on renderer 1.12.0 then halted: `HALT NETWORK_BUILD_FAILED site=site-7: site site-7 audit: {`. The audit reported `link_missing` with `rendered: 0` on all 50 site-7 routes, and the ledger recorded `CLIENT_LINK_PAYLOAD_MISSING`.

site-10, the network's other footer-placement site, has a design whose chrome happens to carry `{{{client_link}}}`, and it builds. Sites with `home` placement are unaffected.

## Location

`design-satellite-homepage` site-design unit (`subroutines/units/site-design.md`), the package check `.claude/skills/_shared/scripts/check-site-design.ts` with `.claude/skills/_shared/libraries/site-design.ts`, and network-build (`dev-render-satellite` `run-sites.ts`, per-site audit). Blueprint `satellite-network-v2`, framework release 8e87f3ad9b7ebaea7f81d44e797eda0889e08967, Linux.

## Reproduction

1. Have a satellite site whose `04-content/link-plan.json` places the client link in the footer.
2. Write its site-design package through `design-satellite-homepage` with a `chrome.html` that omits `{{{client_link}}}`.
3. `check-site-design.ts <site_root>` exits 0.
4. Run network-build. The site's audit halts `CLIENT_LINK_PAYLOAD_MISSING` on every route.

Seen once (site-7 of ayang-pbn-2026-q4).

## Expected behavior

A package for a footer-placement site that cannot render the client link fails at design time, in the design check or the design instructions, not at network-build.

## Urgency

The build halts at the failing site, and every later site stays unbuilt. Workaround used: add `<p class="board-foot-line">{{{client_link}}}</p>` to site-7's `chrome.html` footer by hand. check-site-design still exits 0 after the edit.

## Suspected cause

Agent view. `site-design.ts` lists `client_link` only as an allowed chrome binding (`chrome: { html: ['body', 'logo', 'nav', 'client_link'], ... }`), and the same allowed set appears in `units/site-design.md` and `repairs/site-design-repair.md`. Neither the instructions nor the package check makes the binding required when the site's link plan places the client link in the footer. So whether a footer-placement site renders its client link depends on the designer choosing to include an optional binding.
Files read: site-design.ts (binding sets), units/site-design.md and repairs/site-design-repair.md (SITE_PACKAGE_BINDING rule), site-7 and site-10 chrome.html, and link-plan.json placement for all 10 sites. All are installed framework copies in the consumer repo.
Not inspected: whether the site-design handoff or spec passes the link-plan placement to the designer at all. The site-7 spec yaml does not mention `client_link` or `footer`. Also not inspected: check-site-design.ts internals beyond its exit code.
Related reports: Tamdoma/tamdoma-framework#80 (closed) is about the placement mix in the link planner, not the design slot. Searched Tamdoma/tamdoma-framework, all states, for "client_link footer" and "CLIENT_LINK_PAYLOAD_MISSING" (limit 8 each), and the account's reports since 2026-10-25 (limit 30). No match.

## Source: Tamdoma/tamdoma-framework#440

# Satellite contact pages say "this page carries no way to send a message" / "there is no form" directly above the form the 1.12.0 site-design contract requires

Source: Tamdoma/tamdoma-framework#440
URL: https://github.com/Tamdoma/tamdoma-framework/issues/440

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On network cvva-pbn-2026-q4, renderer 1.12.1 (1.12.0 plus a local srcset change), every site's contact page renders the form from its site-design contact template, with name, email and message fields and no `action`. On 5 of the 10 sites the contact copy written in the content phase contradicts that form:

- site-1 `/say-hello`: "This page carries no way to send a message, and nothing is sent or stored from it."
- site-3 `/contact-the-editors`: the same sentence, also in its meta description.
- site-8 `/contact`: heading "Before you look for a form", then "There is no form, nothing you type here is sent…". The meta description says "This page has no form and sends nothing."
- site-9 `/write-to-us`: "This page carries no way to send a message…"
- site-10 `/reader-mail`: heading "Why there is no form here". The meta description says "Why this page has no contact form…"

The rendered review (test-rendered-satellite-batch, round 2) passed sites 1, 3 and 8 and raised no finding about this. Several site-design workers reported the conflict in their logs ("contact body says the page has no form, but SITE_PACKAGE_CONTACT_FORM requires one").

## Location

The content rule is `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`. The design rule is `SITE_PACKAGE_CONTACT_FORM` in `.claude/skills/_shared/libraries/site-design.ts` ("the contact template carries exactly one form with … fields and no action attribute"). Blueprint `satellite-network-v2`, phases content-writing and network-homepage-design.

## Reproduction

1. Write satellite content. Contact pages describe themselves as having no way to send a message.
2. Design site-design packages. Each contact template must carry the form.
3. Build the network and open any of the listed contact pages.

Seen on 5 of 10 sites in one network.

## Expected behavior

Not provided.

## Urgency

Visitors see a form placed right under text saying the page has no form. It reads as broken or misleading, and the review does not catch it. Workaround used: reword the contradicting sentences in `04-content/bodies/<slug>.body.md` and the evidence-draft `meta_description` to "nothing typed into the form on this page is delivered to anyone", update `anchor_judgments_body_sha256`, and re-run `assemble-page.ts` to `ASSEMBLY_OK`.

## Suspected cause

The content contract and the design contract disagree. The site-design contract makes a non-sending form mandatory on the contact template. The contact page-kind instruction gives the writer no input saying the page will show a form, only `the invitation` and optional business sections. Writers following the network's no-inbox stance therefore describe the page as form-less. Contributing condition: the rendered-review P1 rules have no check that page copy agrees with the rendered form.
Whose view: both (designer workers flagged it, agent confirmed it in the built dists).
Files read: page-kind-contact.md, page-kind-thank_you.md, site-design.ts contract rules, the 5 sites' contact bodies, pages and built `index.html`.
Not inspected: whether content prep or the editorial direction file is what injects the no-inbox wording.
Related reports: Tamdoma/tamdoma-framework#409 (closed: contact pages offered no way to reach anyone, the opposite direction), #297 (closed: thank-you copy claimed the message was received). No open report covers this (query "SITE_PACKAGE_CONTACT_FORM", "contact form no way to send", "contact page form copy", state all, limit 6).

## Source: Tamdoma/tamdoma-framework#434

# Parallel design-satellite-homepage forks share the parent session scratchpad, and the orchestrator's scratch folder disappeared while they ran

Source: Tamdoma/tamdoma-framework#434
URL: https://github.com/Tamdoma/tamdoma-framework/issues/434

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

During `network-homepage-design` for network cvva-pbn-2026-q4, the orchestrator session kept a folder `o10/` in its Claude Code session scratchpad. It held backups of local renderer bundles, moved-aside site builds, old design logs and test output files. Five `design-satellite-homepage` site handoffs were then dispatched in parallel, as `context: fork`, `background: true` skills. When they returned, `o10/` and everything in it was gone. The scratchpad held only files the forks had written: `base.json`, `b.json`, `fonts.json`, `h.json`, `j.json`, `render.ts`, `s4-bodoni.json`, `s4-jost.json`, `shot-*.png` and a `shots/` folder of page screenshots. Which fork removed `o10/`, and with what command, was not captured.

## Location

Skill `design-satellite-homepage` (`context: fork`, `allowed-tools: [Read, Write, Bash]`), site-design route, dispatched 5 at a time from the network-homepage-design phase lane. The scratchpad is the per-session directory Claude Code gives the parent session. The forks wrote their own scratch files into it.

## Reproduction

1. Put files in the parent session's scratchpad.
2. Dispatch several design-satellite-homepage site handoffs in parallel.
3. After they return, list the scratchpad.

Seen once. A second batch of 5 forks ran afterwards, but nothing of the parent's was left in the scratchpad to lose.

## Expected behavior

Not provided.

## Urgency

The parent session's working files can be deleted without warning while forks run. Here it lost backups of local work: frozen renderer bundles that weren't needed in the end, plus old design logs. Workaround: keep nothing in the scratchpad while design forks run.

## Suspected cause

No supported hypothesis. The forks clearly share the parent's scratchpad, because their scratch files landed there. Neither the skill's subroutines nor `_shared/subroutines` contain scratch cleanup instructions. A grep for "scratch", "tmpdir" and "rm -rf" under design-satellite-homepage found none. The deletion may come from a fork's own end-of-task cleanup choice, or from harness behaviour. To decide, we'd need the fork transcripts for the 5 site-1 to site-5 dispatches, searched for a removal command on the scratchpad path.
Whose view: agent.
Files read: design-satellite-homepage SKILL.md and subroutines (grep only).
Not inspected: the fork transcripts.
Related reports: none found (Tamdoma/tamdoma-framework, query "scratchpad deleted fork", state all, limit 6).

## Source: operator 2026-10-27T19:03Z

I just pulled a new set off gh issues. Analyze them and use slot b consultant (active codex pane in this herdr tab) to help you. Think about them from a systems thinking perspective. Consolidate them together and see if the same systemic issue plagues multiple of those issues. Then consolidate them together and find the best most elegant solutions. Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality. Do it on autopilot and when you're done charting, tell the watcher (watch-framework tab) to start the lifecycle process.

## Agent findings

Opening map (A and B blind, merged): [map-merged.md](../satellite-design-lane/slots/map-merged.md). Chart-specific findings live in forks/.
