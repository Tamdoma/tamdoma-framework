# Design: contact-form-profiles

## Binding decisions, verbatim

### sameness-rules (issues/chart/satellite-sameness/forks/sameness-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. Not operator words.

6. #469: The site's drawn `contact_pair.field_profile` becomes the contract: checkContactForm checks the template's one form against the site's profile (field names and required state); the designer rule text changes with it. CONTACT_FIELD_PROFILES grows to at least 16 profiles with no two sharing the same field set, covering split first/last name, full name, phone or none, and name and email required or optional; the draw makes profiles distinct across a network (not only profile plus layout), keeping today's 16-site ceiling and exhaustion halt (C). Ships as a new renderer version through freeze-renderer.ts; older bundles stay untouched. Reason: activates the existing disjoint draw instead of adding a new diversity mechanism. Rejected: dropping the name check alone (designers converge again). Dissent: none.

Carry: #447 (contact rule test vs action attribute) is owned by release-hygiene/site-design-suite; this leaf does not fix it but must keep its own changes consistent with whatever that leaf lands.

Split: six parallel leaves under one issue `satellite-sameness`, no blocked-by.

Ownership here: item 6. Excluded: items 1 (qa-disjoint-draws), 2 (anchor-visible-target), 3 (reader-focused-copy), 4 (copy-repair-limit), 5 (content-prune-replan).

#### Corrections after leaf review (A, 2026-10-28; slots/leaf-review-B.md, leaf-review-C.md, final-check-B.md, final-check-C.md, final-check-2-B.md, final-check-2-C.md; record slots/final-shape.md)

- Item 6 (B,C,A): profiles are distinct by set of field names; the current 8 profiles keep ids and field sets and new ones are added; read-only peers' recorded profiles are excluded and unchanged; build failure stays `SITE_PACKAGE_INVALID` with the contact detail; the shared checker applies the profile rule to every package with no version branching; design-prep upgrades a site with an emitted design unit this run to RENDERER_VERSION when pinned below it, PACKAGE_MIN_RENDERER unchanged; fixture-network contact templates are brought to their drawn profiles.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 is shown red on the base and green after.
- Writer and checker share one rule definition: the designer rule text stays rendered from the site-design.ts contract facts with the existing agreement test.
- Group-size-dependent check: criterion 5 tests the draw at 16 sites (must pass) and at one site more than the catalog's profile count (must halt).
- (B) A test reads the catalog for criterion 4, never a hand-copied profile list; the existing designer/checker agreement test keeps passing.
- (C) Fixture change with recorded reason: fixture-network homepage-chain contact templates are brought to their drawn profiles.
- Renderer bundles are frozen release artifacts: the new version is produced by `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, never hand-edited, and older bundles are not touched. Existing renderer release tests (test:render-satellite) cover the new version.
- No model or outside call.

## Leaf architecture

Owned surfaces: `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (CONTACT_FIELD_PROFILES, contactPairs and whatever distinct-profile draw needs); `.claude/skills/_shared/scripts/site-draws.ts` drawContactPair and `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` contact draw (both "verbatim" copies of one draw rule; keep them in agreement); `.claude/skills/_shared/libraries/site-design.ts` (CONTACT_FIELDS removed or replaced, checkContactForm takes the site's profile, rule facts and rule text); `.claude/skills/_shared/scripts/check-site-design.ts` (reads the site's sitemap contact page profile); `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` and any other subroutine carrying the rendered rule text; the designer's input so the unit knows its site's profile; `.claude/skills/dev-render-satellite/` new renderer version, its SKILL.md "New sites use" line and version table; `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/` contact templates (C); `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` upgrade selection (B).

State changed and its consumers: the package contract now depends on per-site plan data. Consumers: check-site-design.ts, the renderer's package validation at build (site-dist.ts / site-package-render.ts in the new bundle), design-instructions.test.ts and site-design.test.ts (which build rule text with `contactFields`), dev-render-satellite record-expectations.ts (reads CONTACT_FIELD_PROFILES from bundle source), the content brief's `contact_pair`. Compatibility (A, settling B F10 and R2): no version branching in the shared checker; frozen bundles keep their embedded rule at build; a site not redesigned keeps its pin and needs no migration. A redesigned site must render with the renderer whose rule its new package passed: `design-satellite-homepage/scripts/design-prep.ts` upgradeSiteIds today selects only sites pinned below PACKAGE_MIN_RENDERER (1.12.0); it changes to select every site with an emitted design unit in this run (designedSiteIds) whose pin is below RENDERER_VERSION, recording the upgrade to RENDERER_VERSION; a package on disk alone no longer selects a site (C). Sites below PACKAGE_MIN_RENDERER keep their existing upgrade selection. PACKAGE_MIN_RENDERER is not raised (render-sites.ts uses it to refuse packages pinned below package support). The renderer's outer build error stays `SITE_PACKAGE_INVALID` (site-package-render.ts pkgHalt, B). Open for the plan: how the validator receives the profile at design time and at build (sitemap path vs explicit argument); how required versus optional maps to the HTML `required` attribute; the new version number per the renderer's versioning rules.

Exclusions: the action-attribute test disagreement (#447) stays with release-hygiene/site-design-suite; no form delivery or provider wiring; frozen bundles 1.12.1 and older are not edited.
