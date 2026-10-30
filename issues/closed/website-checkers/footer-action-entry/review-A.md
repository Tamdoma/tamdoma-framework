# Review A — footer-action-entry

Base: `5b8293dcfc` — reviewed head: `5b733b4364` (5 commits: 2 red-first test commits, U1 nav-lib, U2 seed, U3 docs+assertion record).

## Verdict: ready

## Evidence

- `akrogon run-check --name nav-closure-selftest -- node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` → exit 0 on `5b733b4364` (`check nav-closure-selftest: 0 implementation/check-nav-closure-selftest-1793270961015-1970345.log`): 16 cases, `consent-open` passes closure, all five refusal cases emit `NAV_CLOSURE_SPEC_INVALID` naming `footer.columns[0].links[0]` / `desktop.items[0]...`.
- `akrogon run-check --name canonical-fixtures -- node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` → exit 0, 19 records incl. `pass-related-page-routes-footer` and `footer-action-contract-docs` (`check canonical-fixtures: 0 implementation/check-canonical-fixtures-1793270961860-1970417.log`).
- `akrogon run-check --name build-seed -- bun test --isolate --timeout 240000 -t 'happy path' ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` → exit 0, footer menu emits no item for the injected action entry (`check build-seed: 0 implementation/check-build-seed-1793270971658-1970730.log`).
- `akrogon verify` → `verify leaf 0564cbb9ed...: green` (ran pre-amend; the amend touched only the commit message trailer, tree identical — receipt stands).
- Red-first runs recorded at planning: consent-open refused `href must be a string`; footer fixture threw `Cannot read properties of null (reading 'split')`; seed emitted `Cookie settings` as `#`.

## Judgment against plan and design

- D1–D8 implemented as planned. `invalidLink`'s `action` guard sits inside the shared validator, so header/dropdown/mega-menu links are all refused by one mechanism; `invalidFooterLink` enforces the union with an explicit `href: null` requirement (correctly refuses `{label, action}` with no `href` key, matching the locked `{label, href: null, action}` shape).
- `projectRelatedPageRoutes` filters footer `links` to string `href` at container collect and again at emit; the `pass-related-page-routes-footer` fixture puts the action entry in an earlier column than the resolved one, so both the `containers.find` scan and the emit pass exercise the skip; the earlier-column case also proves a column with only action entries is not treated as a container.
- Fixture columns without `links` were checked (`fail-*` fixtures all carry arrays; `Array.isArray(column.links)` guard precedes the new `.filter`, so non-array columns behave as before).
- `build-seed.ts` skip also drops `href`-less links that previously seeded `url: "#"` — strictly better, within the locked "emits no item" decision.
- Criteria coverage: C1 four observations all green; C2 each refusal variant has a deliberate-break fixture with entry-path assertion; C3 covered by all unchanged pre-existing cases (isFeatured passthrough, non-resident, family-of-one, county shapes); C4 asserted mechanically by `footer-action-contract-docs`.
- Design exclusions respected: no reopen-click gate, `verify-consent-lifecycle.js` untouched, no grant step.
- Open design questions resolved in plan.md: footer-link readers swept (nav-lib, seed, projection helpers; emdash adapters treat footer chrome opaquely), no desktop `action` key exists in fixtures today.
- Docs: the six contract files each carry the union/closed list/skip/`data-consent-open` per D8; example JSON in `contracts.md` shows an action entry. No `AREA.md` in the diff. No documented behavior contradicts the diff.
- Report (`implementation/report.md`) records commits, proof logs, refresh history; consistent with the diff.

## Fixes

None.

## Nits

- N1: `footer-action-contract-docs` regexes are coupled to exact doc wording (`are carried unchanged`, `are skipped by the slice`); a wording-only doc edit preserving meaning would turn it red. Deferred: doc-text records in this harness already use the same pattern (`pass-flat-link-list`), and rephrasing risk is low. Promotion evidence: a doc edit that kept the contract but changed the phrasing.
- N2: C2's desktop/mega-menu/header refusal is exercised by one `desktop-action` dropdown-group fixture; top-level `link`/`cta` and mega-menu leaf links share the same `invalidLink` guard, so no distinct failure path exists, but an explicit header/mega-menu case would pin each surface. Deferred: same mechanism, same verdict line; adding more fixtures proves nothing new today. Promotion evidence: a future refactor splitting per-surface validators.
- N3: "route links with extra keys such as `isFeatured` still load" is proven at projection level (`pass-related-page-routes`), not through `loadNavigationSpec` on a spec carrying `isFeatured`. Deferred: `invalidLink`/`invalidFooterLink` never judge extra keys, before or after the diff; a spec-level accept case would only duplicate that. Promotion evidence: a change that starts enumerating allowed keys.
- N4: `contracts.md` example shows the action entry under a `Services`-headed footer column; cosmetic oddity in an example, `consent-open` is a legal/chrome concern not a service. Deferred: examples elsewhere in the file mix labels freely. Promotion evidence: reader confusion reported.

No operator actions. No lessons claimed or applied.
