# Map C: renderer-home-bindings (#547, #548, #550)

Read 2026-11-04. Locks honored: 2a reader fix, 5a frozen bundles untouched, 6a one new renderer version, never widen what passes.

## 1. Material forks

F1 Home title source (#547). O1 renderer: for the `/` source, `<title>`, h1, og:title take `home-display.json` headline; `<Brand>` suffix stays. O2 renderer: home title = persona `business_name` (what #504 gives new plans). O3 plan-side rewrite of recorded `display_title` (a command; 2c rejected). Pick O1. Reason: the headline is the only per-site copy that names what the site covers; O2 still gives one word per site and no topic. Cost: `collectSources` or `renderPackagePage` gains a home branch that reads the sidecar through the existing `parseHomeDisplay` boundary; nav labels, breadcrumbs ("Home" literal), ItemList names and JSON-LD `name` keep `display_title`, so `<title>` and WebPage `name` disagree on pre-#504 networks. State that as accepted or fix `name` at the reader too (same branch, one slot).

F2 Missing sidecar on the home route. The fixture seed carries no `home-display.json` (see E7), and the chain fixtures copy packages without it. O1 halt `INPUT_MISSING` and add the sidecar to the seed. O2 fall back to `display_title`. Pick O1: package sites cannot reach design without the sidecar (`design-prep` gates on `hasDisplayCopy`), so an absent sidecar on a package site is a broken input, and a fallback hides it. Cost: seed edit plus re-record under the new version only, which 6a already pays.

F3 Display bindings in the package grammar (#548). O1 add text bindings `display.headline`, `display.line.1..3` to `PAGE_KIND_BINDINGS.home` only, optional, expanded by the new renderer. O2 require `display.headline` once per home template (legacy `BINDING_RULE` shape). Pick O1. O2 refuses every shipped package at `renderSitePackage` (`checkPackageRender` runs in the build, not only at save), so no built network could rebuild at the new version. Cost of O1: drift stays uncaught by the save check (F4).

F4 Catching literal-copy drift (#548 expected). O1 a save-check rule: home template literal text equal to the current headline or a line is a violation (refuses today's packages at build, same wall as F3 O2). O2 a one-shot deterministic migration in `design-prep` for sites admitted to the upgrade pin: replace the literal text node equal to the sidecar headline or a line with its binding, in place, precedent "Chrome migration (D2/D3)" at `design-prep.ts` upgrade block. O3 leave drift to the human gate. Pick O2 narrowly: it is the only route that repairs the 10 live packages without spending a design repair, and after it the template holds bindings so later copy edits need no design cycle. Cost: a client package edit by script (not `.spec`, so 5a holds), and it only fires on exact text match; a designer who paraphrased keeps the literal and O3 applies to them.

F5 Who pins built sites to the new version. Today `design-prep` lists only emitted design units below `RENDERER_VERSION`; a built network with no design unit never moves (`resolveRendererVersion` keeps the record). O1 widen the pin to every configured built site that `hasSitePackage` and pins below `RENDERER_VERSION`. O2 operator hand-writes `renderer-upgrade.json`. O3 a `run-sites` flag. Pick O1. Reason: 2a promises repair on rebuild; without a pin the promise is empty for sun-aesthetic (1.13.5) and ayang (1.14.0). Cost: every prep run after a bump re-renders and re-audits the whole package network; pooled sites stay excluded so `SITE_PACKAGE_VERSION_UNSUPPORTED` cannot fire.

F6 Card padding default (#550). O1 add `:where(section[data-section][style] > .bg-surface-card) { padding: clamp(1.25rem, 4vw, 2.25rem); }` plus first/last-child margin resets beside the wrapper default in `packageStylesheetLines`. O2 move padding from the wrapper to the card. Pick O1; O2 changes the five packages that already pad the card. Cost: zero-specificity, so the five padded packages are unchanged; the `site.css` workaround on ayang sites 2, 6, 7, 8, 10 becomes redundant and can stay.

## 2. What each pick could break or invite

- F1 O1: the hidden `{{page.title}}` wrapper in all 10 sun templates now hides the headline while the literal `<p class="cover-headline">` shows the same text, so the page carries the headline twice until F4 O2 rewrites the literal. Headline length is unbounded (`parseDisplayField` checks type only), so `<title>` can run long. A copy edit now changes `<title>`, og:title and h1 on rebuild; the audit's recorded titles and near-similarity inputs shift with it.
- F2 O1: any future fixture or recording that stages a package site without the sidecar halts; the halt names the file, which is the intent.
- F3 O1: designers may keep writing literals since the binding is optional; the unit text must say the hero binds, not the save check. Adding ids to the binding set widens what a template may contain, not what passes a rendered page, but name it in the walk as the one widening.
- F4 O2: a script edits designer output; manifest hashes (`sitePackageHashSync`, `manifest_sha256` in expectations) change, so the recorded package expectations re-record. Partial matches leave a half-literal hero.
- F5 O1: a renderer bump now rebuilds every live package network at the next prep run, including networks past the human gate but not deployed; build records change renderer_version, which deploy compares.
- F6 O1: packages that padded only the section and relied on the card being flush gain inner padding; none of the 10 ayang packages fit that shape, other networks unverified.

## 3. Practitioner questions, pitfalls, external operations

- Q1 Does the operator accept `<headline> | <Brand>` as the home `<title>` shape, or headline alone?
- Q2 Should JSON-LD WebPage `name` for home follow the headline (F1 cost)?
- Q3 Is the one-shot literal-to-binding rewrite (F4 O2) acceptable as a scripted edit of designer packages, or must it stay a design-lane act?
- Q4 Is re-rendering every built package network on each bump (F5 O1) acceptable, given deploy and audit re-runs?
- Pitfalls: `checkPackageRender` runs inside the frozen bundle, so a template using the new bindings at an old pin halts `SITE_PACKAGE_RENDER unexpanded binding`; the rewrite must run only on sites listed in the pin. `check-site-design.ts` runs the resolved frozen bundle in prepare mode, so the save check on a pinned site needs the new version frozen first. Freeze order: bump `RENDERER_VERSION`, freeze, record expectations on the listed Bun runtimes (last bump recorded 1.4.4 and 1.4.3).
- External operations: none. Everything is local Bun and git.

## 4. Evidence (all better-than-training, inspected code, read 2026-11-04 unless marked)

- E1 `site-package-render.ts` `packageHead`, `renderPackagePage`, `expandPackageBindings`: title and h1 both from `source.title`; `TEXT_BINDING_RE` fixed to `site.name|page.title`; `ANY_BINDING_RE` halts leftovers.
- E2 `site-dist.ts` `collectSources`: `title: page.fm.title`; `loadSiteInputs` never reads the sidecar. `design-facts.ts` `loadDisplaySidecar` is the legacy reader, `home-display.ts` `parseHomeDisplay` the boundary parse (headline, up to 3 lines, no length limit).
- E3 `network-plan.ts` drawn sitemap block: `snapTitles.get(slug) ?? (home ? business_name : draw title)`; recorded titles win.
- E4 `site-design.ts` `PAGE_KIND_BINDINGS`, `checkPackageRender`, `sitePackageRules`: home set is generic; rule text renders from the constants, so a set change rewrites the unit text through the agreement check.
- E5 `design-prep.ts` repair routing and upgrade block: `DESIGN_REPAIR_ALLOWANCE = 1` (`homepage-design.ts`); pin candidates are prior members plus emitted units only; nav_routes migration edits client `chrome.json` for admitted sites.
- E6 `render-sites.ts` `resolveRendererVersion`, `siteUsesNavRoutes`; `RENDERER_VERSION = "1.15.0"`, frozen 2026-11-04 (git, commit 39dba129b6), so the new version is 1.15.1 or 1.16.0.
- E7 Fixture: `fixture-network/homepage-chain/seed/sites/site-1` has sitemap home `display_title` = business name, no `04-content/home-display.json`; committed packages' `home.html` is `<main>{{page.title}}{{{body}}}{{site.name}}</main>`. `record-expectations.ts` package mode records site-1 and site-2 dist, tokens and manifest hashes per version.
- E8 `styles.ts` `packageStylesheetLines`: one `:where(section[data-section][style])` default, no card rule; `render-page.ts` injects `<div class="bg-surface-card">`. `site-design.md` Constraints names only the wrapper. No rendered-review subroutine mentions padding or spacing.
- E9 Operator tier: intake #547, #548, #550 observations and the ayang `site.css` workaround.

## 5. Fog

- How the operator moves sun-aesthetic from `network-human-gate` back into a prep and build run; the blueprint names the gate as operator approval only, and the pin (F5) needs a prep run to be written.
- Whether other live networks have packages that intentionally keep the photo card flush, and whether any network pins a pooled-era site that would be dragged by a wider pin rule.
- Whether the audit or deploy step compares recorded home titles across sites in a way a per-site headline could trip (near-similarity reads bodies; titles unverified).
