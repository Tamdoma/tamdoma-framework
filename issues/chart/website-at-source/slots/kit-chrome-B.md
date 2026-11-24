# kit-chrome notes, slot B

Read 2026-11-23. Framework HEAD cd021adb3d. Buffalo HEAD 6159d9942, fix commits 9a60df4e3 (new components) and 71d43ef27 (chrome, offices, drawer, link rule). `FW/` = `.claude/skills/`, `BUF/` = Buffalo `website/src/`, `SPEC/` = Buffalo `.spec/workspaces/website/`. Tiers: op = operator, pr = practitioner (Buffalo walk), btt = better-than-training (read in repo), mk = model-knowledge.

## Q1 Site chrome mount and data

Makers and late sensor:
- M1 design-create-compositions. `chrome` has four fixed keys per template and no place for an overlay, so the action bar became a section in 5 templates and was absent elsewhere.
- M2 dev-build-astro layouts. Kit layouts mount header and footer only.
- M3 shared-data-prepass Step 5. A model writes one `contact`, twice, from prose.
- M4 kit mobile nav. `strategy` names a mode with no code.
- Late sensor for all four: operator review items 15, 2, 14.

### Pick

P1 One site-level chrome list replaces per-template `chrome`. Delete `chrome` from template-composition-v1 (`FW/design-create-compositions/kit/contracts.md` "Chrome Zone Fields" and the example, `template-composition.md` Step 2, `composition-validator.md:218,226`, `FW/dev-build-astro/.../page-assembly.md:251`, `whole-skill-default.md:296`). The composer writes the list of site chrome component ids once. I would put it in `_navigation-spec.json`, the site-level file the prepass already reads. The kit layout mounts exactly that list. `check-candidate-bindings.js:603-610` reads the list instead of `composition.chrome`, for template and custom pages. A section whose `component` is in the list halts. Reason: Buffalo carried 10 identical copies and the validator already demands they match, so it is a proven duplicate (1a). Canonical from Buffalo: `BUF/layouts/BaseLayout.astro:105-111`. Cost: 8 hand-written `template-anchor-*` cases, 3 inline test objects, the kit layout templates and `layouts.md`.

P2 Offices by script. Step 5 `contact` and `footer.contact` become one `offices[]`, one entry per `.spec/shared/business/locations/*/info.md`, written by a script. Move the `## Facts` reader out of `FW/test-audit-live-site/scripts/evidence/records.ts:10-32` into `_shared` so the prepass and the audit import one parser (3a). Canonical from Buffalo: the `FooterOffice` fields `id, name, address, phone, phoneHref` (`BUF/components/navigation/SiteFooter.astro:8-15`) and the footer loop `:48-59`. The address check the issue asks for is not needed, because a derived value has no copy to compare. Cost: every `contact` reader changes (`kit/emdash/adapters.ts:63-68,157-164`, dev-build-emdash `build-seed.ts:483,507`, `write-profile.ts:359`, `convert-fit.ts:106-107`, `route-families.ts:205-206`).

P3 One mobile nav. Port the Buffalo drawer into `typed-mobile-nav-template.astro`: shell `BUF/components/navigation/MobileNav.astro:20-22`, groups as `<details>` `:30`, behaviors `BUF/scripts/variant/page.js:30-50` as the template's inline script (the header pattern in `typed-nav-rendering.md:55`), button `SiteHeader.astro:56`. Delete `mobile.strategy` in the template (`:52,63,66`), compositions `contracts.md:310-313,335-337`, `SKILL.md:220,347`, prepass `:101,122,142`, `typed-nav-rendering.md:61`, `content-separation-patterns.md:135`, `fail-empty-source/fixture.json:21`, `run-extract-worker-reads-proof.ts:257`. Done-criterion proof: one browser test on a kit fixture page (open puts the panel at x 0, Escape closes, focus returns, `aria-expanded` flips).

### Rejected

- X1 Add `action_bar` and `popup` keys to per-template `chrome`. Keeps the copies and the omission path on custom pages.
- X2 Layout mounts by component category. `overlays` includes tooltips and popovers (`component-taxonomy.md:18`), so it guesses.
- X3 Implement `accordion` and `drawer` as two modes (map C). No file sets `drawer`, and Buffalo's data says `accordion` while the built menu is a drawer.
- X4 Footer address check (issue text). A sensor on a copy.
- X5 Canonical map iframes, `pageOffice`, `popupForm`. `map` needs CSP `frame-src` and is a design choice. `BUF/utils/page-office.ts:14-21` matches offices by nav label text. `BaseLayout.astro:53-59` hardcodes form wiring.

### Evidence

- E1 op: #842, #845, #846 decision sections, INTAKE.md.
- E2 pr: `SPEC/.../compositions/buffalo-exterminators/_composition-notes.md:46,81,84` ("action-bar was removed from the 5 templates", "Chrome is identical across all 10 templates"). The 6 custom compositions have no `chrome`.
- E3 pr: `BUF/data/shared/site-chrome.json:326-341` keeps two unread Buffalo-only `contact` objects. `footer.json:3-37` holds the 3 offices.
- E4 pr: `BUF/data/shared/navigation.json:221` `"strategy": "accordion"`, `nav-types.ts:44`, no reader in `BUF/`.
- E5 btt: no composition schema file exists. `check-candidate-bindings.js:606-607` is the only code reader of `chrome`, by `Object.values`.
- E6 btt: `typed-mobile-nav-template.astro:63,66`, strategy only becomes a class name with no rule and no script.
- E7 btt: `shared-data-prepass.md:207,240`. No script writes `site-chrome.json`.
- E8 btt: kit layouts disagree. `pattern-emdash-layout.astro:127-139` mounts MobileNav, `pattern-layout-template.astro:161,183` has slots only.

### Pitfalls

- R1 Recorded compositions carry `chrome` (composition-spine `stage-2/output/templates/service.json`, schema-spine, finished-site-review inputs). Removed by: readers ignore the old key and no rejection is added (8a). These recordings pin no skill text (`recordings/README.md` Caveats), so no paid re-record.
- R2 context-delivery recordings fingerprint delivered pages by sha256 and their transcripts name `typed-mobile-nav`. Low confidence that a kit edit stales them. Removed by a charting probe: change one byte of the template in a scratch worktree and run `context-delivery-recordings.test.ts`. A stale result needs a paid re-record, which N5 denies from the door.
- R3 Fixture component maps use `category: "chrome"`, a value outside the allowed list. Removed by a leaf done-criterion naming the 9 maps.
- R4 `sidebar` and `breadcrumbs` vanish with the zones. `national-brand-website.md:1094` names chrome zones. Removed by a charting probe: grep that blueprint's walks for a non-null value. If one exists, it becomes a normal section.
- R5 emdash readers of `contact`. Removed by a done-criterion listing each reader.

### Questions

- K1 Does a header phone that changes per office belong in site chrome? If yes, its named source is the page plan's office, never nav labels.

### Leaves

`site-chrome-once` (P1), `offices-from-records` (P2), `one-mobile-nav` (P3). No dependency between them.

## Q2 Section container and writer shapes

Makers and late sensor:
- M5 design-create-components. The library put the band outside the `data-section` root. The build copies from the root, so the band was lost.
- M6 design-create-components. `comp-section-process-steps` declared `body-prose` as a second role and rendered it as a flat box.
- M7 design-create-compositions. Nothing compares a section's `shape` with its component's `consumes_shape`.
- Late sensor: operator items 8 and 5, then the walk-local census.

### Pick

P4 Nothing sits between `comp-wrapper` and the `data-section` root. Each element child of a `comp-wrapper` is the label or a `data-section` specimen. Put the rule in `FW/design-create-components/kit/contracts.md` "Wrapper Rules" and check it at design-create-components finalize with `FW/dev-build-astro/scripts/lib/comp-section-scan.js`, the parser the fidelity gate already uses for these wrappers (3a). The band then lives inside the root and the existing fidelity gate carries it. One right answer from one named file. Canonical from Buffalo: the outcome at `BUF/components/layout/SectionLocalArea.astro:20-22`, not its markup, which roots at a `div`. Cost: one rule, one scanner branch, fixture libraries that nest a wrapper `div`.

P5 Shape membership at composition finalize. In `check-candidate-bindings.js`, every active section's `shape` is in its component's `consumes_shape`. Both sides are named records. One `requiresConsumesShape` function serves both verifiers, because `scan-section-shape-alignment.ts:202` and `verify-mockup-fidelity.js:93-97` disagree today. Delete the weaker copy.

P6 Port Buffalo's two components as canonical sections: `text-units.md` and `note.md` in `FW/design-create-components/libraries/canonical-sections/`, from `SPEC/.../_component-library.html:1203-1230` and `_component-map.json:884-939`. No vocabulary change. `body-prose` already carries `blocks[].heading` (`section-shape-contract.ts:3-18`), and Buffalo's entries declare only `section-intro` and `body-prose`.

### Rejected

- X6 Port `section_no_container` (`c1-dom-census.ts:293-305`). It matches the class names `band` and `wrap` and passes a section by any ancestor. `SectionLocationDetails.astro:28` still has no container and passes.
- X7 Kit `pattern-section-container.astro` owns band and wrap. Forces one container on heroes and split layouts.
- X8 New roles `text-units` and `note`. Adds vocabulary and touches the block map, extractor and scanner fixtures for no gain.
- X9 Revive the extraction shape gate. Retired on purpose (`extract-template-family.ts:751-753`, `write-content/kit/contracts.md:382`).
- X10 Library must cover all 13 roles. Forces unused components and is a count.

### Evidence

- E9 pr: library `:1064-1068` has `div.band > div.wrap > section[data-section=local-area]`. Component at d08e6dc5d roots at `<section>` line 18. The band arrived in 9a60df4e3 or 71d43ef27 (not split).
- E10 btt: `verify-mockup-fidelity.js:338-342` takes the `data-section` descendant as the authority and `:18-25` strips padding classes before comparing.
- E11 pr: `_component-map.json:440-447` `comp-section-process-steps` consumes `process-steps` and `body-prose`.
- E12 btt: `composition-validator.md:143-153,194-203` checks component existence and role vocabulary only.
- E13 pr: QA report `:36,89`. 16 pages still show a plain process box.

### Pitfalls

- R6 P5 would have passed Buffalo's defect, because the box declared `body-prose` (E11). Whether a rendering is flat is a model's judgment. Removed by P6 plus K2.
- R7 P4 may fail existing fixture libraries. Removed by a charting probe: run the new scan rule over every fixture `_component-library.html` and list the hits.
- R8 `internal-gate-function` recordings pin `gate_text_sha256`. Removed by keeping P4 and P5 out of `fidelity-gate.md` and the pre-page gate text. Otherwise a paid re-record.

### Questions

- K2 Should a `comp-section-*` declare roles of one `shape_kind` only, `section-intro` aside? That makes a fallback mode impossible to declare and would have halted E11. `contracts.md:210` shows `["body-prose", "list-items"]` as valid, so it needs a probe over real maps first.
- K3 The 16 plain process boxes are writer form. Does writer-follows-spec own them?

### Leaves

`section-root-owns-band` (P4), `shape-membership` (P5 and P6). No dependency. #805 stays in page-data-by-script.

## Q3 Body-copy link style

Makers and late sensor:
- M8 Tailwind preflight strips link color and underline. The framework restores them per component (`content-rendering-helpers.md:67,83`, `tailwind-integration-reference.md:239`) and teaches `@layer base { a { text-decoration: none; } }` as correct (`:140-142`).
- M9 design-create-mockup has no `a` rule.
- Late sensor: operator items 9 and 11.

### Pick

P7 One base rule beside the `.text-role-link` definition, carried the same way into mockup and `app.css`: `@layer base { main a:not([class]) { color: var(--role-link); text-decoration: underline; } }`. Scope all of `main`. Delete the per-component restorations and fix the `:140-142` example. Canonical from Buffalo: `BUF/styles/variant.css:36-39`, widened, because its selector covers `p`, `td` and one card class while links also sit in `li`, `dd`, `blockquote`.

P8 Enforce `wcag-contrast.md:68` in the existing census. `FW/test-verify/scripts/measure-text-contrast.ts` already walks text at 360 and 1440. Add one finding: a link inside running text with no underline and under 3:1 against its block's text color. The named source is the design system's own rule. This replaces Buffalo's color-equality test (`c1-dom-census.ts:307-325`).

### Rejected

- X11 Port `invisible_inline_link` as a new census script. A second browser census. #804 and S12 own the census.
- X12 Link style per component. The current state, N copies.
- X13 Rule in the mockup template only. That file is optional (`pattern-mockup-template.html:1-3`) and the build would still depend on a model copying it.

### Evidence

- E14 pr: `variant.css:32` `a { color: inherit; }`, `:36-41`. QA `:40,42` `invisible_inline_link` 0.
- E15 btt: `pattern-mockup-template.html:118,124`, role var and utility, no `a` rule.
- E16 btt: `verify-token-contrast.ts:19` has the `link` role. No script enforces `wcag-contrast.md:68`.
- E17 mk: WCAG 1.4.1 accepts underline or 3:1 against surrounding text.

### Pitfalls

- R9 Links on photo heroes have no surface role (`variant.css:40-41`). Removed by a done-criterion: the rule uses the surface's `--role-link` and falls back to `currentColor` with underline.
- R10 A classed link styled plain escapes P7. P8 catches it.
- R11 P8 runs on built routes, after the mockup. Removed by a charting probe: which test-verify route measures mockups.
- R12 mockup-bundle recordings (Opus children, paid). They pin no text hash. Low confidence. Same probe as R2.

### Questions

- K4 Is bold part of the canonical link rule (Buffalo `font-weight: 700`) or site design? I leave it out.

### Leaf

`link-style-base` (P7 and P8). No dependency.
