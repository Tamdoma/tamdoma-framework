# Opening map merged: satellite-generated-design

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots whose own map holds the line.

## Facts checked by A after the maps

- `_shared/libraries/impeccable-design-contract/SKILL.md` is the full upstream Impeccable creation skill (pbakaus/impeccable v4.0.4, commit aee6ce93, Apache-2.0) with `reference/` craft, shape, layout, typeset, colorize and other files, not only the `rules/` anti-pattern contract. Today only `test-audit-design-impeccable` reads it; no design session loads it. (B correct; C's "advisory contract only" is contradicted.)
- `DESIGN_REPAIR_ALLOWANCE = 2` (`homepage-design.ts`), but `design-prep.ts` blocks when `repairs_used + 1 >= 2`, so one automatic repair runs. (B correct.)

## Current state

- Pool: 16 profiles plus 18 slot modules (4 header_nav, 4 hero, 2 hierarchy, 4 columns, 4 footer), assigned by hash with name-only spread. (A,B,C)
- A second allocator, `arch-plan-satellite-network/scripts/chrome-plan.ts` `planChrome`, sets header behaviour quotas and cycles drawer/overlay/sheet menus; removing profiles alone leaves it. (B)
- Model design covers the homepage body only; renderer owns head, header, nav, footer, favicon; design palette goes site-wide while fonts and modules stay profile-driven, so a designed site's homepage and inner pages disagree in fonts. (A,B,C)
- Consumers to retire or rewrite: renderer (`profiles.ts`, `variant-assignment.ts`, `site-dist.ts`, `render-page.ts`, `templates/styles.ts`, `write-fonts.ts`, `measure-header-offsets.ts`, `check-colour-allowlist.ts`), review and repair (`apply-review-repair.ts`, `verify-rendered-review.ts` profile measurements and `REVIEW_PROFILE_BOUND`, `prepare-rendered-review.ts`, `satellite-site-capture.ts` stubs), build-record hashes, about 24 tests, freeze tooling, skill docs, logo and favicon catalogs. (A,B,C)
- Network-build runs frozen bundles, so source removal does nothing until a new renderer version is frozen. (B,C)
- No earlier chart decided to remove profiles. (A)

## Forks (all three slots agree on the pick unless marked)

- K1 scope: one design session per site writes a whole-site package (palette, fonts, chrome, one template per page kind, logo, favicon); not per-page sessions. (A,B,C) Same-kind pages on one site share the site's template. (A,B,C assume; operator to confirm)
- K2 renderer role: model writes chrome and page templates with bindings; renderer keeps head, schema, canonical, binding expansion, asset emission, safety checks. (A,B,C)
- K3 logo and favicon: drawn in the design session, favicon derived from the same mark, header uses the logo; catalogs retired for new sites. (A,B,C) Image-generation alternative noted, not picked. (B)
- K4 design skill: differs.
  - Load the vendored Impeccable creation skill into every design and repair session. (B)
  - Extend `design-satellite-homepage`; Impeccable as rulebook. (C)
  - Three readings, operator decides. (A)
  - Not exclusive: C's "skill" is the pipeline step, B's is the craft guidance inside it.
- K5 variety source: keep the network direction plan, widened to the whole site and every page kind, industry-derived, no catalog; the plan does not prove difference, rendered review does. (A,B,C) Peer designs fed to later designers. (B)
- K6 one rulebook: one shared validator used at save and at build covering palette keys and schemes, font weight and style, bindings, kind coverage, chrome, logo SVG, contact. (A,B,C) Save check renders real pages through the renderer. (A,B)
- K7 removal and frozen renderers: differs.
  - New renderer version with no pool; frozen versions untouched so pinned sites keep building. (A,C)
  - Retire legacy pooled bundles from the supported package after migration policy; rollback is the previous static dist, not a callable pooled renderer, because a callable pool is not complete removal. (B)
- K8 built networks: move only when enrolled or named for redesign; no automatic redesign. (A,B,C) Saved homepage designs seed the site package. (C) Treated as migration input, not as complete. (B)
- K9 variety proof: thinking reviewer on screenshots of every shared page kind, chrome desktop and phone with menu open, logo and favicon; ids, hashes and metrics are not proof. (A,B,C) Pair count grows fast (10 sites × 6 kinds ≈ 270 kind-pairs) so review is partitioned. (B)
- K10 repair: one automatic design repair per site per revision, then blocked to the operator; repair invalidates and re-reviews every affected capture and peer pair. (A,B; C proposes the nominal allowance of 2)
- K11 fonts: fonts only from the design; `@font-face` carries weight and style; preload chosen from the faces the first screen uses and measured, not a fixed count. (A,B,C)
- K12 theme mode: the design chooses light, dark or both; token schema and loaders require exactly what the mode names. (C; B and A cover dark-only as a test case)
- K13 menus: differs. No script, native `<details>` styled freely. (A,C) One trusted renderer behaviour layer for Escape, focus return and state; still no model script. (B)
- K14 content shape: hubs need child title, summary, image and date bindings (A,B,C); rendered headings that print template part names fail the check (C); writer outlines stay off route and are recorded as a known leftover. (A,B,C)
- K15 contact: needs a real method; operator decides source (form provider, mailto, phone from intake). No invented address, no decorative form. (A,B,C)
- K16 phase close: unit outputs readable as real artifacts and `closeDesignPhase` fallback deleted. Differs on how: hash the directory (A,C) or declare files with the manifest as the unit path (B).

## Pitfalls (each with what removes it)

- P1 name-only variety → rendered review on every kind and chrome; planted same-look pair with different ids must fail. (A,B,C)
- P2 two rulebooks → K6 one validator, one invalid package fed to save check and build gives the same halt. (A,B,C)
- P3 removal leaving a dead end → contact method required; every kind keeps a template, no generic fallback. (A,B,C)
- P4 keeping a bad rule → preload from real first-screen use; surface and text colours set as a pair. (A,B,C)
- P5 hidden failures → K16. (A,B,C)
- P6 fixed outlines → per-kind design ideas; outline leftover named, not claimed fixed. (A,B,C)
- P7 catalog picks → catalogs and `chrome-plan` quotas removed. (A,B,C)
- P8 unused assets → built dist shows the logo in the header and the derived favicon on every site. (A,B,C)
- P9 partial recheck → repair invalidates all affected captures and peer pairs. (A,B,C)
- Frozen mirror lesson 2026-09-29 → new version frozen, mirrors synced, shipped expectations unchanged. (A,B,C)
- Last-leaf lesson 2026-09-29 → a thin real path (design → frozen render → audit → review → phase close) from the first leaf, not only at the end. (B,C; A's map put the live run last)
- Menus: function checks (focus, Escape, 44px target, long names, zoom) test behaviour, not one fixed menu shape. (B)
- WCAG 2.2 consistent navigation and identification apply within a site, so variety is across sites, not page to page. (B)

## Cost

- Sessions per network: 1 plan + N sites + ≤ N repairs, max 5 in parallel; review units grow with kinds × pairs. (A,B,C) No dollar figure exists for a whole-site package; one measured small run first. (A,B,C)

## Split (merged proposal)

1. design-contract: one validator and token schema (#410, #411, #414 class), unit outputs and phase close (#413, P5). First. (A,B,C)
2. renderer cutover: new frozen version rendering the package for chrome and every kind, logo and favicon bound, pool, slots, chrome-plan quotas and catalogs gone from the new path, fonts and preload per K11. After 1. (A,B,C)
3. design producer: plan and site units write the whole package with the chosen design skill. After 1; integrates with 2. (A,B,C)
4. review and repair: every kind and chrome compared, profile repair replaced by design repair. After 2. (A,B,C)
5. thin live path from the first leaf and a final small paid run. (B,C; A last only)
- C splits further (logo/favicon, page kinds and contact, freeze and mirrors as own leaves); B folds them into the above plus a migration leaf.

## Open questions for the operator

- Q-skill: what "your own specific front end design skill" names (K4). (A,B,C)
- Q-scope: templates differ across sites, shared within a site? (B,C)
- Q-contact: contact method source (K15). (A,B,C)
- Q-built: built networks and frozen pooled renderers (K7, K8). (A,B,C)
- Q-cost: acceptable spend per network and size of the paid proof. (A,B,C)
- Q-theme: may a design be dark-only? (C)
- Q-industry: one industry per network or per site type? (C)

## Where slots differ

- K4 design skill (A open, B Impeccable loaded, C homepage skill extended plus Impeccable as rules).
- K7 frozen pooled renderers kept (A,C) or retired after migration (B).
- K10 repair allowance one (A,B) or two (C); fact check supports one as current behaviour.
- K13 menu behaviour layer (B) or no script (A,C).
- K16 directory hashing (A,C) or declared files (B).
- Live run timing: early and repeated (B,C) vs last (A).
