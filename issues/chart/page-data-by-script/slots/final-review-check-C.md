# Focused check of final review picks (M1–M7), slot C (page-data-by-script, 2026-11-24)

Checked M1–M7 in `slots/final-review-correction.md` and the updated leaf drafts against framework main `42c14b81ff` and Buffalo `6159d9942`.

- **M1:** Disagreement.
  - **Evidence:** M1 renames `.claude/skills/dev-build-astro/scripts/lib/composition/constants.js` (`DATASOURCE_OWNED_DEFINING_PROPS['related-links']`) from `['links']` to `['items']` inside `page-data-derivation` (`page-data-derivation/brief.md` `## Done-criteria` criterion 1 and `design.md` `## Leaf architecture`). On main `42c14b81ff`, `package.json` (`test:canonical-data-sources`) runs `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` (`fail-props-owned-links`), which runs `verify-composition-coverage.js` on `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/fail-props-owned-links/` and asserts `propsOwnedLinks.status !== 0` and `propsOwnedLinks.output.includes('dataSource-owned defining prop "links"')`. Neither `page-data-derivation/brief.md` nor `design.md` owns `verify-canonical-data-source-fixtures.js` or `fail-props-owned-links`.
  - **Consequence:** `bun run test:canonical-data-sources` fails in `page-data-derivation` as soon as `DATASOURCE_OWNED_DEFINING_PROPS['related-links']` changes from `['links']` to `['items']`.
  - **Smallest change:** Add `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` and its `fail-props-owned-links` fixture to `page-data-derivation/brief.md` (`## Done-criteria` criterion 1) and `design.md` (`## Leaf architecture`), updating the fixture from `props.links` to `props.items` and the assertion to `'dataSource-owned defining prop "items"'`.

- **M2:** none

- **M3:** none

- **M4:** none

- **M5:** Disagreement.
  - **Evidence:** On Buffalo `6159d9942`, both `cockroaches-east-aurora-ny` and `wasps` are members of `templates/service-location.json` — one of the five families that passes on main (`forks/page-data-design.md` `## Findings` lists only `home`, `industry`, `location`, `location-sanborn`, and `service-location-bed-bugs-sanborn` as halting). Yet `page-data-derivation/brief.md` (`## Done-criteria` criterion 2) scopes the snapshot to "every member of each family that halts on main today and one member of each family that passes", which admits at most one member of `service-location` (and not necessarily either of these two). Additionally, `service-pages/cockroaches-east-aurora-ny.md` has only one `related-links` section (`services-grid`, holding two plain bullet lines), not "two sections" (B1's count of two `related-links` sections spans two separate pages).
  - **Consequence:** Criterion 2 ("one member of each family that passes") and criterion 4 (requiring halts on both `cockroaches-east-aurora-ny` and `wasps`, both in `service-location`, plus two sections in `cockroaches-east-aurora-ny`) contradict each other as written.
  - **Smallest change:** In `page-data-derivation/brief.md` (`## Done-criteria` criteria 2 and 4), note that the `service-location` snapshot sample explicitly includes `cockroaches-east-aurora-ny` and `wasps` (alongside one clean member if desired), and replace `(two sections)` on `service-pages/cockroaches-east-aurora-ny.md` with `(two plain lines in services-grid)`.

- **M6:** none

- **M7:** none
