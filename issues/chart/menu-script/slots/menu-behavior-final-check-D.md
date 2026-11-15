# Final-shape check D: menu-behavior round 1

Slot D, 2026-11-14. Defects only. The pick is not reargued.

- D1. [C4] misstates its evidence. The four sites under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1..4` are not packages. Checked today:
  - Each `07-build/build-record.json` holds `renderer_version` 1.11.3, below `PACKAGE_MIN_RENDERER` 1.12.0 (`dev-render-satellite/scripts/render-sites.ts`).
  - The site folders hold `04-content`, `07-build`, `07-project`, `08-domain` and no package folder.
  - Their markup is `<details class="site-menu menu-drawer"><summary class="text-role-link">…</summary><nav class="bg-surface-card" …>`, and the script is the old `querySelector("details.site-menu")` variant. That is the pooled renderer's own chrome and CSS, not a model-written package.
  So "all 4 overlay packages paint the overlay on `details[open]`" says nothing about how real packages paint it. A search of `.claude` outside `renderers/`, `dist/` and `node_modules` for `site-menu[open]` finds one hit, a test string in `_shared/libraries/page-measure.test.ts`. The repo holds no package stylesheet that shows the split between "overlay on the list" and "overlay on the root". The share of built packages that get the focus protection on upgrade is unmeasured, and the sentence "built networks gain the focus protection only after a package update" is a guess in both directions. Fix: drop the count, state the share as unknown, and name where it can be measured (a consumer's built package stylesheets).

- D2. [C4] same sites, second error. Their panel is `details > nav > ul`, not `details > ul`. A rule written against `> ul` would not match them at all. This does not matter for delivery, because a pooled site cannot move to a package-only version without a new package, but it means these sites cannot serve as the "root-overlay package" in [C5] either.

- D3. [C4] "gets option a's behavior on upgrade, never worse" is not observed and is doubtful on plain CSS grounds. On a package that paints `position: fixed; inset: 0; background` on `.site-menu[open]`, the rule hides the list while the root keeps covering the page. The keyboard user who tabs out then sees a full-screen empty panel with only the toggle, where option a shows the same panel with its links. Focus is covered in both cases (B measured the covering). The empty panel is a visible difference from a, so "never worse" needs its own observation or different wording, such as "focus stays covered as under a, and the panel shows empty".

- D4. [C5] names fixtures that do not exist. "Browser tests on fixture packages in three shapes … plus one root-overlay package" reads as if the packages are in the repo. Per D1 none is. An implementer can meet the criterion only by writing four small test packages. The criterion should say so, so that the leaf sizes it and nobody points the tests at the pooled fixture network.

- D5. [C6] is narrower than the set of tests that fail. It names "tests encoding Escape and focus-leave close". The map (M5) also lists tests that assert only script presence or text: `package-freeze.test.ts` (nav script inside `nav.site-nav`), `package-nav-groups.test.ts` criterion 3, and `site-package-render.test.ts`. They fail on removal too. Minor, because failing tests surface themselves, but the contract line should cover "tests asserting the scripts' presence, text or behavior".

No defect found in [C1], [C2] or [C3]. No conflict with the signposts or the operator lines found in any correction.
