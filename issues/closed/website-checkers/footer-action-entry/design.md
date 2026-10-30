# Design: footer-action-entry

## Binding decisions, verbatim

Source: `issues/chart/website-checkers/forks/declared-facts.md`, section Taken (A's picks under autopilot, 2026-10-29, round in door pane wA:pMT: 1a 2a 3a 4a 5a 6a), with Correction 2026-10-29, Correction 2 2026-10-29 and Correction 3 2026-10-29 (no Correction 3 line applies here), each binding over the earlier lines it changes; where lines below conflict, the later correction wins. Applicable here: Q2 (Taken, Correction, Correction 2) and Q6. Other questions belong to sibling leaves of issue website-checkers and are excluded.

- Q2 = 2a: footer links accept `{label, href: string}` or `{label, href: null, action}` with `action` in a closed list `["consent-open"]` owned by `lib/navigation/index.js`; both, neither, unknown action refused; desktop items unchanged. `projectRelatedPageRoutes` and `dev-build-emdash/scripts/build-seed.ts` skip action entries; `collectNavigationClosureHrefs` already does. Contract text: compositions Navigation Spec Schema and `composition-validator.md`, `typed-nav-rendering.md` (footer action renders `<button type="button" data-consent-open>`), `consent-lifecycle.md` (declares `data-consent-open`; banner or CMP wiring opens on it). Proof: validator, projection, seed and nav-closure fixtures. Reason: smallest honest record. Rejected: all containers (C-3; render rules with no failure); open action list; fragment href; browser reopen test (tests our own fixture page). Dissent: B (RB4) wants a browser reopen regression; C (C-3) wants every container.
- Q6 = 6a: one issue `website-checkers`, five leaves, no `blocked-by`, each carrying all five sources. Dissent: none (B's "epic" names the same five leaves).
- Q2 consumers (C C2, G4; replaces the `typed-nav-rendering.md` line): no framework footer template exists; the footer component renders `site-chrome.json` `footer.columns`. Contract text: `subroutines/prep/shared-data-prepass.md` Footer chrome carries action entries `{label, action}` unchanged and its canonical projections skip them; `.claude/docs/canonical-data-sources.md` footer-reading projections (`county-grouped-cities`, `related-page-routes`) skip action entries; `consent-lifecycle.md` states the footer renders an action entry as `<button type="button" data-consent-open>` and the banner or CMP wiring opens on it; compositions Navigation Spec Schema and `composition-validator.md` name the union. Code: `invalidNavigationSpec` footer links take the union, desktop items keep `invalidLink`; `projectRelatedPageRoutes` and `dev-build-emdash/scripts/build-seed.ts` skip action entries.
- Q2 desktop and extra keys (B LR2, C-7, C-8, C-9): `invalidLink` refuses any `action` key, so header, dropdown and mega-menu links stay route-only; the footer validator accepts an action entry or falls through to `invalidLink`; other keys (for example `isFeatured`) stay legal as today. The seed proof lives in `dev-build-emdash/test/build-seed.test.ts`.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: proof is `node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` and `verify-canonical-data-source-fixtures.js` with new fixture cases, plus `.claude/skills/dev-build-emdash/test/build-seed.test.ts` for the seed; all run at the script boundary with no browser. Criterion 1 is the red-first reproduction of #484; each refusal in criterion 2 is a deliberate break, and the desktop case carries a string `href` so it fails for the `action` key, not the old href-type reason. A browser test that the button reopens the banner is not built: it would prove a fixture page written for the test, not generated output (chart Off route). No new machinery.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js`: one exported closed list `NAVIGATION_ACTIONS = ['consent-open']`; `invalidLink` also refuses any `action` key, so header, dropdown and mega-menu links stay route-only; a footer-link validator used by `invalidNavigationSpec` for `footer.columns[].links[]` accepts `{label: string, href: null, action}` with `action` in the list, and otherwise applies `invalidLink`; keys other than `label`, `href` and `action` are not judged (as today). `collectNavigationClosureHrefs` already skips non-string `href` (no change). `projectRelatedPageRoutes` filters footer links to string `href` before normalizing.
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`: footer action entries produce no menu item (today `link.href ?? "#"`); `.claude/skills/dev-build-emdash/test/build-seed.test.ts` case.
- Fixtures: `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/` (accepted action entry; refused unknown, blank, mixed, neither, desktop action), the canonical-data-source fixtures (`pass-related-page-routes` with a footer action entry).
- Contract text: `.claude/skills/design-create-compositions/kit/contracts.md` Navigation Spec Schema and `subroutines/finalize/composition-validator.md`; `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` Footer chrome (carry `{label, action}` unchanged) and its canonical projection inputs (skip action entries); `.claude/docs/canonical-data-sources.md` (`county-grouped-cities`, `related-page-routes` skip action entries); `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` (the reopen control is `<button type="button" data-consent-open>`, rendered from a footer action entry; `simple_banner` reopens the banner on it, `external_cmp` opens the CMP on it).

Changed preconditions and their consumers:

- A valid spec can hold a footer link with `href: null`. Code readers of footer links: `collectNavigationClosureHrefs` (skips), `projectRelatedPageRoutes` (filtered here), `build-seed.ts` (skips here). Open for the plan: search every other reader of `footer.columns` links in `.claude/skills` and `.claude/hooks` and confirm each tolerates or skips the entry.
- A desktop link carrying an `action` key, accepted today, is refused. Open for the plan: search fixtures and specs under `.claude/` for desktop links with an `action` key and name any found.
- No framework footer template exists; the site's footer component renders `site-chrome.json` `footer.columns`, written by agents following `shared-data-prepass.md` and `consent-lifecycle.md`.

Exclusions: no gate that clicks the reopen button; script execution's grant step (consent-script-execution); `verify-consent-lifecycle.js` unchanged.
