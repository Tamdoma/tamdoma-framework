# Brief U2: dev-build-astro kit layout patterns + prose

## 1. Goal

Land the build-skill half of leaf `site-chrome-once` (plan decisions D7, D8): the generic kit layout pattern teaches mount-once for every `_component-map.json` entry carrying `mount: "layout"` instead of slot fallbacks; the emdash layout records the same source in its header comment; the three prose readers stop teaching "render chrome zones from the template composition".

## 2. Numbered acceptance criteria

1. `kit/pattern-layout-template.astro`: the `<slot name="nav">…</slot>` fallback inside `<header>` and the `<slot name="footer">…</slot>` fallback inside `<footer>` are replaced by placeholder component imports in frontmatter (`import Header from '../components/Header.astro'`, `import MobileNav from '../components/MobileNav.astro'`, `import Footer from '../components/Footer.astro'`) and direct mounts `<Header />`, `<MobileNav />`, `<Footer />`; overlay mounts `<ActionBar />` and `<ContactPopup />` appear before `</body>` with a comment: mount every `_component-map.json` entry with `mount: "layout"` exactly once. A teaching comment near the mounts states the source rule (the component map's `mount: "layout"` entries — the site-wide chrome the components step marks from the mockup — mount once in the layout, never per page).
2. `kit/emdash/pattern-emdash-layout.astro`: already mounts `Header`, `MobileNav`, `Footer` once — add one header-comment line recording that the mounted set is the component map's `mount: "layout"` entries (and that custom/template compositions never carry site chrome). Everything else in the file — lifecycle script, SEO head, slot contracts, `chrome: SiteChrome` prop — stays byte-identical.
3. `subroutines/phases/whole-skill-default.md` Phase 3C item 3 (~line 296): replace "Apply chrome zones (template compositions only) — render `chrome.header`..." with the mount-once rule: site-wide chrome is never read from compositions; the layout mounts the component map's `mount: "layout"` components once, on template and CUSTOM pages alike. Keep items 1–2 and 4–5 byte-identical.
4. `subroutines/phases/page-assembly.md` item 4 (~line 251): "Render chrome zones from template composition's `chrome` object" → point to the same layout-mount rule (one line: the layout mounts every `_component-map.json` `mount: "layout"` component once; no composition chrome object exists). Keep items 3 and 5 byte-identical.
5. `kit/README.md` (~line 89): the `layout-template.astro` Purpose line reads that the layout mounts the component map's `mount: "layout"` components once (replacing "Page layout with slots for content").

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — the mount surface (nav/footer slot fallbacks ~120–160)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — mounts already once (~120–145); comment-only edit
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (~296)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (~251)
- `.claude/skills/dev-build-astro/kit/README.md` (~89)
- Verified reference (read-only, outside the repo): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/layouts/BaseLayout.astro` — mounts `SiteHeader`, `SiteFooter`, `ActionBar`, `ContactPopup` once; copy that mount shape as the teaching pattern.
- `ponytail.md` in the implement-issue skill folder — lazy-senior mode.

## 4. Change list and needed interfaces

Owned paths (relative to the worktree):

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (Phase 3C item 3 only)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (item 4 only)
- `.claude/skills/dev-build-astro/kit/README.md` (layout-template Purpose line only)

Chunks that must land first: none — wave 1 unit. Worktree created at lane HEAD `a70abad440`.

Shared test resource: none. Consumed output: none.

Interface consumed: component-map entry `"mount": "layout"` (taught by U1's contracts change — you only reference it in comments/prose, the file may not exist yet in your worktree; write the prose, do not import or validate against it).

Astro pattern detail for criterion 1 — the file is a teaching pattern: placeholder imports and mounts are how kit patterns teach the shape (the emdash pattern imports `Header`/`MobileNav`/`Footer` the same way). Keep the frontmatter `interface Props`, `pageUrl` import, head markup, skip link, `<main>` slot, `<header>`/`<footer>` elements and their classes, and the MPA lifecycle `<script>` byte-identical. The slot fallback markup inside `<header>`/`<footer>` is the only deleted code; in exchange, comment each mount site with the mount-once rule. `verify-mockup-prefix.js` self-test asserts kept substrings — do not touch its asserted regions (SEO head, lifecycle script, slot contracts `<slot />` and `<slot name="head" />` stay).

## 5. Do-not, reasons and exceptions

- Do NOT touch `design-create-compositions`, `design-create-components`, `check-candidate-bindings.js`, or any fixture — U1 and U3 own them.
- Do NOT delete `<slot />` (main content) or `<slot name="head" />` — they are the layout's real slots and verify-mockup-prefix asserts them.
- Do NOT touch the emdash pattern's `chrome` prop / `SiteChrome` type / `adapters.ts` — that is the built-site data shape, not the deleted composition object (plan D9 exclusion).
- Do NOT touch `typed-mobile-nav-template.astro`, `mobile.strategy`, `site-chrome.json`, or `pageOffice` — sibling-leaf scope (plan D9).
- Do NOT reword untouched prose; single-line replacements only where named.
- Return a mismatch with evidence instead of changing scope (e.g., if removing a slot fallback breaks a documented consumer named elsewhere in the pattern's own docs); the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base, use a second worktree of the base. To set work aside: commit as WIP and, before returning, `git reset --soft a70abad440` into one returned commit.
- You write and edit no test; a planned test that is wrong or red returns a mismatch.

Restated: exclusions stand because owned surfaces are partitioned across units and the sibling-leaf exclusions are locked; the only exception is a revised brief from A.

## 6. Ordered steps

1. Edit `pattern-layout-template.astro`: add the three placeholder imports after `import { pageUrl } ...`; replace the `<slot name="nav">` fallback block inside `<header>` with `<Header />` and add `<MobileNav />` beside it (mirror the emdash mount shape); replace the `<slot name="footer">` fallback inside `<footer>` with `<Footer />`; add `<ActionBar />` and `<ContactPopup />` before `</body>` with the mount-once comment; add the source-rule teaching comment near the mounts. Criterion 1.
2. Edit `pattern-emdash-layout.astro`: one header-comment line naming the `mount: "layout"` source. Criterion 2.
3. Edit the three prose lines (3C item 3, page-assembly item 4, README Purpose). Criteria 3–5.
4. Residue check: `grep -n 'chrome' .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md .claude/skills/dev-build-astro/kit/README.md` — every remaining hit must be the built-site `SiteChrome`/`chrome` prop data shape or a non-composition meaning; list each in your report.
5. Commit once: `feat: kit layouts mount mount:"layout" components once`. No `Test-Change:` trailers (no fixture/test files in your scope — `.claude/skills/` kit and subroutines paths hold no test-matched segment).

Advisory size: 5 files, ~20 turns. Clearly beyond → mismatch with evidence.

## 7. Commands

- The residue grep above only. Run no test command; A runs `akrogon verify`, `framework:verify:cheap` (which includes the mockup-prefix self-test reading this file) and the criterion proofs.

## 8. Done-when, evidence and report

All 5 criteria met; slot fallbacks gone from the generic pattern, mounts present with teaching comments; emdash pattern comment updated, everything else byte-identical; three prose lines replaced; residue grep hits justified. Report the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
