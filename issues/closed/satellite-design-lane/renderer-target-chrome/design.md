# Design: renderer-target-chrome

## Binding decisions, verbatim

### Design lane (issues/chart/satellite-design-lane/forks/design-lane.md, `## Taken` and `## Taken (correction, 2026-10-27, leaf review)`; A's autopilot picks, not operator words)

**Q4 (A's pick).** resolveRendererVersion stays the one resolver; its result is passed into the content writer's chrome brief, so a pinned site gets roots-shape chrome and a re-plan does not cancel a pin (B-built respected; fixes #431 at the writer). design-prep never lowers an existing target; a newly admitted package redesign targets RENDERER_VERSION, and DESIGN_MIN_RENDERER is only a floor. When design-prep raises a site to a nav_routes renderer and the site's chrome.json is roots-shape, it migrates chrome.json deterministically in the same step: nav_routes = the existing section-root routes in their order with their existing labels (the menu the site already shipped), then validates with the routes rule; a migration the routes rule refuses halts naming the site and field. No model call, no extra dispatch, no content-review rerun. Upgrade intent is not retired after build (inert once it can never lower a pin). Reason: target and chrome shape change together at the single step that changes the target; cheapest correct menu. Rejected: staged chrome content dispatch (B's blind pick; B did not rebut the migration), inferring upgrade from stale build hashes (violates B-built), accepting both shapes (save and build disagree). Dissent: B's blind notes preferred writer-chosen routes via a narrow chrome repair dispatch; not rebutted.
**Q4 correction (A's pick).** design-prep's intent writer lists only sites carrying a package or admitted to a design unit this run whose own build record pins a version below PACKAGE_MIN_RENDERER (the intent file itself is not an input to that decision), at RENDERER_VERSION; built package sites at or above the floor are not listed, so their build pin governs (B-built); sites with no build record are not listed. The plan-only branch no longer writes renderer-upgrade.json. Chrome migration applies to every site design-prep admits to a package design whose resolved renderer (after this run's intent) uses nav_routes and whose chrome.json is roots-shape, listed or not (B's check-2 correction): nav_routes = section roots in sitemap order, labels unchanged, validated by the routes rule, refusal halts naming site and field. For #431: no writer brief change (no per-site chrome brief exists; the writer instruction already states the pinned contract); check-chrome-set.ts prints, on each CHROME_SET_INVALID line, the refusal reason including the resolved renderer version and its source (upgrade intent, build record, or current). Dropped: "never lowers / RENDERER_VERSION for all", chrome brief field.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

From issues/closed/satellite-generated-design/renderer-package-cutover/design.md:

### B-frozen: renderer-removal 1 (operator, 2026-10-26: "1a | 2a")
Frozen pooled renderers stay, usable only to rebuild already-built sites. The new renderer version has no pool, slots, assignment, profile repair or catalogs. No new or redesigned site can resolve a pooled version, proven by a refusal case. Rollback for a redesigned site uses its last finished dist. Rejected: retiring frozen bundles (live sites rebuild through their pin when publishing, `run-satellite-cadence-capture.ts:108`).


From issues/closed/satellite-generated-design/renderer-package-cutover/design.md:

### B-built: renderer-removal 2 (same answer)
Built networks stay on their pinned renderer until the operator names one for redesign. No automatic redesign.


Excluded: decisions Q1-Q3, Q5, Q6; lock B-contact.
## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: proof runs design-prep.ts, check-chrome-set.ts and check-site-design.ts on a temporary fixture network with build records pinned below 1.12.0, one never-built site and one built package site. No model call. Bug fixes show their failing case first. No machinery.

## Leaf architecture

Owned: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (intent writer at the plan-only branch ~:375 and the final writer ~:555-568; new chrome migration step for admitted package designs), `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` (`formatFailure` and the version-resolution context it reports), tests. Reused unchanged: `render-sites.ts` `resolveRendererVersion` and `siteUsesNavRoutes`, `_shared/libraries/chrome-copy.ts` `parseChromeJson` (roots and routes rules; the refusal message already exists).

- Intent list: sites with a package or admitted this run, whose `07-build/build-record.json` pins below `PACKAGE_MIN_RENDERER`; `to_version` = `RENDERER_VERSION`. The existing intent file is not an input to this decision.
- Migration eligibility: admitted to a package design this run, resolved renderer (after this run's intent) uses nav_routes, chrome.json parses under the roots rule. Result must parse under the routes rule with the site's sitemap; otherwise halt.
- Consumers of renderer-upgrade.json that rely on the changed list: `check-chrome-set.ts`, `verify-network.ts` (~:1738), `record-homepage-chain.ts` (~:1057, passes `--upgrade` to run-sites), `photo-gate.ts`, `run-sites.ts` `--upgrade`. Open for the plan: confirm each tolerates a site absent from the list resolving through its build record or RENDERER_VERSION (they all go through `resolveRendererVersion`).
- Open for the plan: whether the routes rule's omitted-root reachability check or any count limit can refuse an all-roots selection; if it can, criterion 5's halt applies, no routes are invented.
- Stated limit: the writer instruction (`chrome-copy-instruction.md`, Which contract applies) is unchanged; it already tells the writer pinned sites keep roots chrome.
