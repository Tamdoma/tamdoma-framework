# Intake: satellite-package-seams

## Scope

framework, autopilot pass of 2026-10-29 over the 26 open reports, split at the opening map (A's pick 1a). This chart: #471 #472 #473 #480 #489 #494; recorded only: #495.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#471
- GitHub: Tamdoma/tamdoma-framework#472
- GitHub: Tamdoma/tamdoma-framework#473
- GitHub: Tamdoma/tamdoma-framework#480
- GitHub: Tamdoma/tamdoma-framework#489
- GitHub: Tamdoma/tamdoma-framework#494
- GitHub: Tamdoma/tamdoma-framework#495
- Operator: door pane wA:pMT, 2026-10-29T07:14Z

## Source: Tamdoma/tamdoma-framework#471

# Renderer 1.12.1 hard-codes the phone menu toggle as "<span class=menu-icon> ☰ + Menu" on every satellite site and ignores chrome.json menu_label

Source: Tamdoma/tamdoma-framework#471
URL: https://github.com/Tamdoma/tamdoma-framework/issues/471

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

The operator reviewed sbb-scarsdale-ny-2026-q4 (5 sites, renderer 1.12.1, separate site-design packages) and reported that sites 1-4 share the same responsive menu: a hamburger followed by the word "Menu". Every built page carries the identical markup `<details class="site-menu"><summary><span class="menu-icon"></span><span class="menu-label">Menu</span></summary>`, and the renderer's base CSS paints `.menu-icon::before { content: "\2630" }` (☰, × when open) on every site. Each site's `04-content/chrome.json` has `menu_label`, but the label is always "Menu".

## Location

`.claude/skills/dev-render-satellite/renderers/1.12.1/render.js`, function `packageMenuHtml` (literal `<span class="menu-label">Menu</span>`) and the base stylesheet lines for `.site-menu > summary .menu-icon::before`. `04-content/chrome.json` `menu_label` per `write-satellite-content/data/chrome.schema.json`.

## Reproduction

Build any satellite network on renderer 1.12.1 and compare the phone header of any two sites. Frequency: every site.

## Expected behavior

The toggle's visible text, glyph and markup can differ per site (at least the label from `menu_label`), so the phone menu is not a shared fingerprint.

## Urgency

Operator rejected the network over it. Workaround: each package overrides `.menu-icon::before` and hides or restyles the icon or label in site.css. The word "Menu" and the class names still repeat on every site.

## Suspected cause

Supported hypothesis: `packageMenuHtml` writes a fixed label instead of reading `menu_label`, and the renderer base CSS supplies one glyph for every site; site-design packages own the rest of the chrome but not this summary.
Whose view: both.
Files read: consumer copies installed by the snapshot updater (not the destination source): render.js 1.12.1, chrome.json for site-1..site-5.
Not inspected: whether a newer renderer reads menu_label.
Related reports: #407 (closed, phone menu variants rendered the same panel on the pooled renderer), #79 (closed, chrome convergence across the network). This is the 1.12.x package path. Searched "menu-icon summary", "menu_label", "nav label About", state all, limit 5.

## Source: Tamdoma/tamdoma-framework#472

# Satellite section-background photos render as a plain white box on a site whose package does not style the renderer-injected section[data-section][style] > .bg-surface-card wrapper

Source: Tamdoma/tamdoma-framework#472
URL: https://github.com/Tamdoma/tamdoma-framework/issues/472

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On sbb-scarsdale-ny-2026-q4 site-1 (renderer 1.12.1), the article /hyperpigmentation-treatment-guide/melasma-triggers-and-care/ shows the "What sets it off" heading and its paragraphs inside a white box that the operator said "looks off". The built HTML is `<section data-section="what-sets-it-off" style="background-image: url('/assets/lakeside-walk-afternoon.….webp')"><div class="bg-surface-card">…`. Site-1's site.css has no rule for this wrapper, so the photo is never visible and only the card shows. Sites 2, 3 and 5 happen to style `data-section`. Site-4 has no such section.

## Location

Renderer 1.12.1 section-photo emission (photos.json `section-background` placements) and the site-design package contract in `.claude/skills/_shared/libraries/site-design.ts` / `design-satellite-homepage/subroutines/units/site-design.md`, which do not mention this wrapper. During the site-3 design the designer also reported that this wrapper has a surface class but no text-role class.

## Reproduction

Give a site a section-background photo placement and a package whose site.css has no `section[data-section]` rule, build, and open that page. Frequency: every such page.

## Expected behavior

The package contract either names this wrapper so designers style it, or the renderer gives it working default styling.

## Urgency

The design checks and the rendered-review gate passed while the photo was invisible. Workaround: style the wrapper in each package's site.css.

## Suspected cause

Supported hypothesis: the renderer injects renderer-owned markup into the body that the package contract never names, and `check-site-design.ts` renders without photos, so nothing exercises it before the build.
Whose view: both.
Files read: consumer copies installed by the snapshot updater (not the destination source): built dist HTML, site-1 site.css, site-design.md.
Not inspected: the renderer source of the section wrapper.
Related reports: #381 and #366 (closed, older hero-background issues on the pooled renderer). None covers 1.12.x section photos. Searched "data-section background-image", "section photo surface", state all, limit 5.

## Source: Tamdoma/tamdoma-framework#473

# Satellite contact page is unreachable when the package chrome has no contact link: section-root nav_routes omit contact and nothing checks that contact is linked

Source: Tamdoma/tamdoma-framework#473
URL: https://github.com/Tamdoma/tamdoma-framework/issues/473

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On sbb-scarsdale-ny-2026-q4 the operator could not find the contact page on site-2 (/contact-us-for-help) or site-3 (/contact-us). Both pages are built, but no header, footer or home link points to them. Their `04-content/chrome.json` `nav_routes` holds only the section roots plus About, as migrated by design-prep, and their package `chrome.html` footers have no contact link. Sites 1, 4 and 5 are reachable only because their designers hard-coded footer links.

## Location

`.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (migrates chrome.json to section-root `nav_routes`), `write-satellite-content/subroutines/shared/chrome-copy-instruction.md` (verify only refuses unreachable section roots), and the site-design package contract (no contact-link rule).

## Reproduction

Upgrade or design a site whose chrome.html has no footer links and whose nav_routes are section roots plus About, then build. The contact page has no inbound link. Frequency: depends on the design.

## Expected behavior

Every built contact page is linked from the chrome or the home page, and a check fails when it is not.

## Urgency

The contact form, which exists to make the sites look legitimate, is hidden on 2 of 5 sites. The audit and the rendered-review gate passed. Workaround: add contact to nav_routes or hard-code a footer link per package.

## Suspected cause

Supported hypothesis: the reachability rule covers only section roots, and the migration drops contact from the nav by design ("home, contact … are never roots").
Whose view: both.
Files read: consumer copies installed by the snapshot updater (not the destination source): chrome.json and chrome.html for all 5 sites, chrome-copy-instruction.md, design-prep.ts.
Not inspected: the audit's internal-link checks.
Related reports: #83 (closed, no contact page for satellites), #412 (closed, contact slugs in nav). Searched "nav_routes contact", state all, limit 5.

## Source: Tamdoma/tamdoma-framework#480

# Satellite photo-gate halts SITE_PACKAGE_MISSING on every fresh renderer 1.12.1 site because the blueprint runs network-photo-gate before network-homepage-design

Source: Tamdoma/tamdoma-framework#480
URL: https://github.com/Tamdoma/tamdoma-framework/issues/480

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

After content-verify closed on a fresh 10-site network, the next phase, `network-photo-gate`, could not complete. `photo-gate.ts` created 209 page folders and `photo-request.md`, then halted:

```
HALT SITE_PACKAGE_MISSING site=site-1: site site-1 resolved renderer 1.12.1 which requires a site-design package (05-design-system/site-design)
```

No site in the network has `05-design-system/site-design/` yet, because `network-homepage-design` is the phase after photo-gate. The prepare step runs before reply handling, so `--reply done`, `skip` and `keep` all reach the same halt. The phase cannot close on any reply.

## Location

- Blueprint `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: `network-photo-gate` comes right before `network-homepage-design`.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, the per-site prepare loop (around lines 518-605) and the reply branch (around line 608).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`, around line 688 (`SITE_PACKAGE_MISSING`).

## Reproduction

1. Run a fresh satellite-network-v2 network (here `dr-v-wellness-2026-q4`, 10 sites, renderer 1.12.1) through content-verify. Close it with `advance-phase.ts --from content-verify --gate-handoff ...`. State moves to `network-photo-gate`.
2. Run `bun .claude/skills/dev-render-satellite/scripts/photo-gate.ts --network dr-v-wellness-2026-q4`.
3. Folders and the request are written, then the halt above prints for the first site.

Frequency: every fresh network on renderer 1.12.x, as far as the code shows.

## Expected behavior

Photo-gate can complete (at least with `skip`, or `done` with photos) at the point the blueprint places it. Otherwise the blueprint orders the phases so that every site has a design package before photo-gate runs.

## Urgency

This blocks the blueprint at `network-photo-gate` for every new network. Workaround in use: generate photos into the created folders, enter `network-homepage-design` with `enter-blueprint.ts --at`, then rerun photo-gate with `--reply done --placements`.

## Suspected cause

Supported hypothesis. The main condition is the phase order. `satellite-network-v2.md` puts `network-photo-gate` before `network-homepage-design`. Renderer 1.12.0 and later need a site-design package for every site: dev-render-satellite SKILL.md says "a package-less site at 1.12.0 or newer halts `SITE_PACKAGE_MISSING`". The contributing condition is in `photo-gate.ts`. It runs the per-site prepare (`prepareSiteDist` for package sites, `prepareSite` frozen-bundle prepare otherwise) unconditionally before checking `input.reply`. So even `skip`, which needs no previews, hits the package requirement. design-satellite-homepage SKILL.md step 3 already runs a photo-gate detour (`needs_photo_gate` sites) inside `network-homepage-design`. That suggests the standalone photo-gate phase ahead of design was left behind by the 1.12.0 package cutover. Suspected, not confirmed.

Whose view: agent.

Files read: `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (prepare loop and reply branch), `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (halt), `.claude/skills/dev-render-satellite/SKILL.md`, `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/skills/design-satellite-homepage/SKILL.md`, `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (`needs_photo_gate`). These are the consumer's installed framework snapshot (`framework: update to release 8e87f3ad…`), not the destination source.

Not inspected: the frozen 1.12.1 bundle's prepare-mode code path that printed the halt for a package-less site, and whether a newer framework release already reorders the phases. A release whose blueprint puts homepage-design before photo-gate would disprove this.

Related reports: #427, closed, about the same phase pair but a different defect (renderer-upgrade.json timing and nav_routes). #472, open, about section-background photos on package sites, which is related but different. Searched Tamdoma/tamdoma-framework with all states: `--author @me created:>=2026-10-26` (limit 40) and "photo-gate site-design package" (limit 10).

## Source: Tamdoma/tamdoma-framework#489

# network-build halts DESIGN_BINDING_UNRESOLVED on a 1.12.x site that still has a legacy 05-design-system/homepage-design/ folder

Source: Tamdoma/tamdoma-framework#489
URL: https://github.com/Tamdoma/tamdoma-framework/issues/489

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4, release 7427df845, phase network-build. All 10 sites carry a renderer 1.12.1 site-design package (`05-design-system/site-design/`). site-1 also still holds the legacy `05-design-system/homepage-design/` folder from an earlier cycle. After the home page text was rewritten, `run-sites` stopped on site-1 with `DESIGN_BINDING_UNRESOLVED` and wrote `05-design-system/homepage-design/binding-repair.json`. The legacy folder was checked against the new home body, although renderer 1.12.x builds only from `site-design/` and never reads `homepage-design/`.

## Location

`.claude/skills/dev-render-satellite/scripts/render-sites.ts`, renderSites, the `!devSource` loop (~line 593) that runs the homepage-design binding check for every site where `hasHomepageDesign(siteRoot)` is true.

## Reproduction

A site that once had a legacy homepage-design and now pins renderer >= 1.12.0 with a site-design package, whose home body changes so the legacy bindings no longer resolve. Run network-build.

## Expected behavior

The legacy homepage-design binding check runs only for sites whose renderer still reads homepage-design (below PACKAGE_MIN_RENDERER).

## Urgency

Blocks network-build for any network that moved from homepage-design to site-design packages and then rewrote content. Workaround: delete the legacy folder, or the local fix below.

## Suspected cause

Agent view. The loop gates only on the folder's presence, not on the site's renderer version. Local fix applied: `if (!hasHomepageDesign(siteRoot) || !versionLt(rendererVersion, PACKAGE_MIN_RENDERER)) continue;`. No existing test covers this check.

Files read: render-sites.ts diff around line 593.
Not inspected: whether design-prep should remove the legacy folder when it writes a site-design package.
Related reports: none found (Tamdoma/tamdoma-framework, "DESIGN_BINDING_UNRESOLVED homepage-design", all states, limit 10).

## Source: Tamdoma/tamdoma-framework#494

# renderer-pair-release byte-identity test lists all 707 renderer files when run in the same bun invocation as cwd-deleting tests

Source: Tamdoma/tamdoma-framework#494
URL: https://github.com/Tamdoma/tamdoma-framework/issues/494

## Failure

`bun test ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts ./.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` (in one invocation, this file order) fails:

```
(fail) criterion 4: freeze artifacts and earlier-version byte identity > every earlier frozen renderer directory matches its committed bytes
```

`changed` received all ~707 committed `renderers/` paths; expected `[]`.

## Suspected cause

`renderer-pair-release.test.ts` spawns `git hash-object` without a `cwd` (test ~line 436). Files earlier in the same `bun test` invocation call `activateRunRoot` → `process.chdir` into a tmpdir and delete it on cleanup (`process.chdir(REPO)` in `afterAll` is not universal — `site-package-render.test.ts`/`package-freeze.test.ts` restore, but the ordering still leaves a stale/deleted cwd for the spawned git in this grouping). `git` then exits 128 or hashes against the wrong tree and every file counts as changed. `renderer-pair-release.test.ts` alone and the whole-directory `bun run test:render-satellite` run pass.

## Evidence

- Head `6e4489c4c5` (branch `contact-form-profiles`, rebased): command exit 1, same single test failing; identical on retry (exit 1).
- Compared base `23b07e52c4` (merge-base with origin/main): same command, same test fails — no leaf file is a plausible cause (`git diff 23b07e52c4...HEAD` touches none of the files the test exercises beyond adding `renderers/1.13.0/`, which the test skips via `NEW_VERSION`).
- The whole suite `bun run test:render-satellite` is green on the same head (196/196), so this is an ordering/cwd-fragility defect in the test, not renderer drift.
- Kept logs: `implementation/check-proof-c2-c7-build-1793231614007-408935.log`, `implementation/check-proof-c2-c7-build-retry-1793231635793-433950.log` under leaf `issues/open/satellite-sameness/contact-form-profiles` (repo checkout `framework`).
- Failing location: `.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts`.

Related reports: none found (searched "renderer byte identity", "hash-object cwd"; reporter history last two days reviewed).

## Source: Tamdoma/tamdoma-framework#495

# test:cf-workers-deploy capture-settle tests (deploy-core.test.ts:10060, :10259) fail intermittently in full merge verify, forcing retries and fix rounds

Source: Tamdoma/tamdoma-framework#495
URL: https://github.com/Tamdoma/tamdoma-framework/issues/495

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On 2026-10-28 and 10-29, merge verify (`bun run framework:verify`) went red in `test:cf-workers-deploy` on four leaves whose diffs do not touch the deploy capture code. The failing cases are capture-settle tests added by capture-settle-signal (#470's fix, commits `ef709120e4` and `48237645d3`):

- `capture waits for the current document load after a previous document loads during goto`, at `deploy-core.test.ts:10259`. It expected the SHA-256 of `loaded` and received `undefined`.
- `capture waits for a fetch chained off a delayed response at both widths`, at `deploy-core.test.ts:10060`.

Affected leaves:

- forms-empty-map: red, green on retry, merged.
- slot-claim-liveness: red, green on retry, merged.
- draft-handoff-identity: red 3 times, now in fix round 3. Two full runs on its head were red and the base comparison was green, so the merge seat treated the failure as leaf-caused and handed it to A.
- contact-form-profiles: red 2 times, now in fix round 4. The narrow case passes (`check-f5-narrow`), and the full `bun run test:cf-workers-deploy` passes 575/0 (`check-f5-suite`) on the same head.

## Location

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10060` and `:10259`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (captureSite load-state handling)
- `package.json` `test:cf-workers-deploy`, run inside `framework:verify:core`

## Reproduction

Intermittent, and seen only in full `framework:verify` merge runs while about 12 leaves were active on the host. Isolated case runs and the standalone component suite pass on the same heads. Evidence logs:

- `issues/open/pipeline-plumbing/draft-handoff-identity/review-B.md` ("merge: M2 red after full retry and base comparison"), with runs `3cd27fad`, `c4989dbd` and known-red `236f12f1`
- `issues/open/satellite-sameness/contact-form-profiles/review-B.md`, latest section
- `issues/closed/pipeline-plumbing/slot-claim-liveness/review-B.md` and `issues/closed/pipeline-plumbing/forms-empty-map/review-B.md`, merge sections

## Expected behavior

The capture-settle tests pass deterministically under a loaded parallel verify, or fail only when capture behavior is actually wrong.

## Urgency

Each red costs a 4-6 minute verify retry, or a full check.fix → review → merge cycle when the base comparison happens to pass. At least two leaves have spent multiple fix rounds on a failure their diffs do not explain. The known workaround is an unchanged-head retry, which sometimes passes.

## Suspected cause

The tests or captureSite's load-state wait depend on timing that holds in isolation but not under host load. One example would be the delayed-response windows in the fixture server against the capture's settle wait. They were added with the #470 fix the same day these reds began. This is not confirmed: no trace of request timing was captured at the failure.

Whose view: agent (watch operator).

Files read: `deploy-core.test.ts` lines 10250-10265, the review-B sections listed above, and `git log` for the tests and the library.

Not inspected: the fixture server's delay values and captureSite's settle logic after `48237645d3`. A request-timing trace from a failing full run would confirm or disprove this.

Related reports: #470 (closed). Its fix added these tests, and this report is a separate defect in that fix's tests or settle logic. Searches of Tamdoma/tamdoma-framework for "capture waits deploy-core" (all states, limit 10) and of the filer's reports from the last two days found nothing else that covers this.

## Source: operator 2026-10-29T07:14Z

"Ok, let's chart these all out. Be a systems thinker: see if there are redundant parts of the system that will reduce the amount of code, and not just stack new code so that the complexity is increased. Look at inputs and outputs and all types of feedback loops that make these issues continue happening and being reported. Use slot b and c consultants (active in this tab now in herdr), and use autopilot."

## Agent findings

Shared opening map (A, B, C, 2026-10-29, HEAD 4561e7959c): issues/chart/hook-budget/slots/map-merged.md, with map-A.md, map-B.md, map-C.md and the rebuttals map-rebuttal-B.md, map-rebuttal-C.md beside it.

Loops: the 1.12 package cutover left legacy authorities live (photo-gate before design, legacy homepage-design binding check, PACKAGE_MIN_RENDERER copied in three files); renderer-owned markup the package contract never names; every renderer fix is a new frozen version (37 versions, 34 MB) and consumer sites stay on their pins. #494 proven in scratch by B (20/1 to 21/0 with cwd on hash-object). #495 recorded only: covering repair 8f093c9246 landed 2026-10-29T01:08:13Z, named cases pass on HEAD (B), no red recorded after landing, loaded recurrence unproven.
