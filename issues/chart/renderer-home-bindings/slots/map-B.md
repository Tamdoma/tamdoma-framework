# Seat B territory map: renderer-home-bindings
Read independently on 2026-11-04. No other seat map read. Framework changes only.

## Material forks
D1. Title source: renderer-time home-display headline vs planner retitle vs content rewrite.
Pick renderer-time projection for the actual home route, including package <title>, og:title, page.title h1 and returned page title. Cost: thread parsed display data through build, preview and save-check contexts.
Planner retitling leaves built sites stranded and conflicts with checkDrift. Content rewrites create another stored copy. Projection must leave non-home titles, navigation labels and planning snapshots unchanged.
D2. Copy binding shape: home-only escaped display.headline plus a renderer-owned display.lines collection vs numbered line slots vs literal template copy.
Pick home-only bindings, retain page.title as the sole h1 source, and make its home value the display headline. Collection output handles the permitted zero-to-three lines without redesign when count changes. Cost: packages style collection children rather than author their markup.
Numbered slots preserve more markup control but missing/added lines can demand another design edit. Literals preserve the reported drift. Do not admit display bindings into chrome, other kinds or raw-HTML headline positions.
D3. Old literal templates: explicit semantic hosts transformed in memory vs guessed text/DOM replacement vs one-time package migration.
Pick only demonstrated semantic hosts for reader-side conversion, with unchanged saved packages. Cost: prove host coverage on the reported packages before promising the old hero updates.
Current evidence does not establish those hosts. Matching old prose fails after the sidecar changes, and guessing first paragraph/class can overwrite unrelated copy. Package migration would change scope and may consume the exhausted design repair. Adding bindings alone does not fix #548 for old literal templates.
D4. Input boundary: reuse parseHomeDisplay vs duplicate the permissive design-facts loader vs invent defaults.
Pick the existing parser once at the renderer boundary. Cost: thread the parsed value to consumers and establish the required-sidecar contract for upgraded historical packages.
The canonical parser checks schema/claims and permits zero-to-three lines. The legacy loader treats absent/non-array lines as empty. Do not copy that permissiveness, silently retain Home, or synthesize copy. Empty headline text currently passes structural parsing, so existing field gates must be inspected before adding a duplicate check.
D5. Photo-card default: renderer zero-specificity inner-card padding and edge-margin reset vs package-by-package CSS repair.
Pick :where(section[data-section][style] > .bg-surface-card) padding, with first/last-child margin resets scoped equally narrowly. Cost: one intentional default visual change wherever packages have no override.
Package repairs repeat this defect on future sites. A higher-specificity default can defeat authored CSS. Broad .bg-surface-card rules change ordinary cards, and margin resets must remain replaceable by package rules.
D6. Release: one newly frozen renderer plus explicit existing-site upgrade vs alter frozen bundles or auto-move recorded pins.
Pick one new version after all three fixes and regression proofs are ready. Source is currently 1.15.0. Cost: new closure/runtime/expectation artifacts and one controlled pin upgrade for each affected built site.
Existing build-record versions win until renderer_upgrade lists the sites. A normal rebuild alone does not adopt the fix. Preserve old bundles and their expectations, and state this rollout prerequisite in the handoff. No client .spec edits.

## Practitioner questions and proof
Q1. What stable, machine-readable hosts identify every old literal headline and display line on the affected ten packages, including after copy has changed? This is the unresolved compatibility fork, not permission to guess selectors.
Q2. Which existing input gate owns non-empty display text, and do all upgrade targets already have valid home-display.json? Verify before making it required on historical fixtures.
Q3. What happens when error_page is absent and the 404 reuses the home template? Select home title/display behavior by actual source route, and prove home-only bindings cannot leak home copy or break 404 rendering.
A1. Prove an old package with title Home rebuilds under an explicit upgrade with the sidecar headline in title/og:title/one h1, while non-home outputs and old frozen output remain stable.
A2. Prove sidecar-only headline and line edits, including zero/three lines and changed count, update the visible hero with package bytes and repairs_used unchanged. Include a real literal-template shape, escaping, malformed copy and unsupported-binding refusals.
A3. Prove card computed padding and edge margins without package CSS, then prove package overrides win. Cover ordinary cards and sections without background photos as unchanged cases.
A4. Freeze once after semantic tests. Run frozen/source agreement and old-version expectation reproduction. Existing fixture home templates contain no literal hero copy, so their hashes alone cannot prove #548.
A5. No external API, deployment, or account operation is needed for this fix. All identified operations are local Bun/render/freeze checks. If implementation adds an external dependency, perform its real proof call before handoff.

## Evidence and tiers
E1. Operator tier: INTAKE.md, Scope and source reports #547/#548/#550, read 2026-11-04. Reports describe blocked approval and ten literal packages, but client outputs were not independently inspected here.
E2. Session constraint, not operator words: forks/signposts.md, Taken, read 2026-11-04. Reader-layer repair, one batched renderer release, frozen-version immutability and no client .spec edits are brief locks.
E3. Better-than-training, inspected code: .claude/skills/dev-render-satellite/scripts/site-package-render.ts, expandPackageBindings/packageHead/renderPackagePage, read 2026-11-04. Only page.title/site.name text bindings exist, title flows from source.title, and 404 can reuse home markup.
E4. Better-than-training, inspected code: .claude/skills/_shared/libraries/site-design.ts, PAGE_KIND_BINDINGS/checkPackageRender/sitePackageRules, read 2026-11-04. Home uses generic bindings, literal h1 is refused, and exactly one page.title supplies the h1. Preserve these refusals.
E5. Better-than-training, inspected code: .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts, snapTitles projection/checkDrift, read 2026-11-04. Recorded display titles win and staged sitemap entries must match snapshot entries.
E6. Better-than-training, inspected code: .claude/skills/design-satellite-homepage/scripts/design-prep.ts, repair routing, read 2026-11-04. Sidecar absence dispatches copy work, while spent package repairs block unless operator redesign starts another cycle.
E7. Better-than-training, inspected code: .claude/skills/write-satellite-content/scripts/home-display.ts, parseHomeDisplay/parseDisplayField; dev-render-satellite/scripts/design-facts.ts, loadDisplaySidecar, read 2026-11-04. Canonical and legacy parsers differ as described in D4.
E8. Better-than-training, inspected code: .claude/skills/dev-render-satellite/templates/styles.ts, package stylesheet photo defaults, read 2026-11-04. Only the outer photo section gets padding, and package CSS is appended after defaults.
E9. Better-than-training, inspected code: .claude/skills/dev-render-satellite/scripts/render-sites.ts, RENDERER_VERSION/resolveRendererVersion/resolveTargetVersions; scripts/freeze-renderer.ts, main; test/record-expectations.ts, recordExpectations/main, read 2026-11-04. Pins persist, frozen-version overwrite halts, and freeze invokes the expectation writer for the new version.
E10. Practitioner instruction evidence: .claude/skills/design-satellite-homepage/subroutines/units/site-design.md, Inputs/The rules/Constraints, read 2026-11-04. Workers receive home_display_path but the published binding grammar has no display slots, and only outer photo padding is documented.
E11. Better-than-training, inspected fixtures: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-{1,2}/templates/home.html and recordings/s1-display-copy/site-{1,2}/04-content/home-display.json, read 2026-11-04. Packages contain only page.title/body/site.name while sidecars carry distinct headlines and three lines.

## Fog
F1. Actual reported package markup, historical sidecar completeness and computed cascade were unavailable in the inspected local fixtures. D3 remains unproved, so automatic repair of every old visible hero cannot yet be claimed.
F2. No new implementation, runtime experiment or external proof was performed for this map. The finite binding/collection API is a proposed choice, not an existing contract.
