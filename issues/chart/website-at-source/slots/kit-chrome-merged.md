# kit-chrome merged notes (A, B, C)

Sources: kit-chrome-A.md, kit-chrome-B.md, kit-chrome-C.md, all 2026-11-23. Tags name the slots that wrote the line.

## Q1 site chrome mount and data (#842 second half, #845, #846)

Makers: composition `chrome` has four fixed per-template keys, so overlays became sections (B,C); kit layouts mount header and footer only (A,B,C); prepass Step 5 writes one `contact` from prose, twice (B,C); `mobile.strategy` names a mode with no code (A,B,C). Late sensor: operator items 2, 14, 15 (A,B,C).

Options:
- O1 (A,B,C) Delete per-template `chrome`. One site-level list of chrome component ids; the kit layout mounts exactly that list once; `check-candidate-bindings.js` (only code reader of `composition.chrome`, B E5, C) reads the list for anchors and id-collision; a section whose component is on the list is refused. Readers ignore the old key in recordings, no rejection added (B R1, C). Cost: 8 `template-anchor-*` cases, inline test objects, kit layouts, `layouts.md` (B,C). Sidebar and breadcrumbs become ordinary sections (C), after a probe that no walk sets a non-null value (B R4).
  - Where the list lives: component map field `mount: "layout"` (A,C) or `_navigation-spec.json` (B). B rejects a category-based mount (X2), not an explicit field.
- O2 (rejected A,B,C) Add `action_bar` and `popup` keys to per-template `chrome`: keeps copies, custom pages have no `chrome`.
- Offices: `contact.offices[]` derived by script from `.spec/shared/business/locations/*/info.md` (A,B,C). Keep the four-key `site-chrome.json` that emdash enforces (`build-seed.ts:483-494`, `adapters.ts:156-160`) (C); delete the duplicate `footer.contact` (B,C). One shared parser: move the `## Facts` reader from `test-audit-live-site/scripts/evidence/records.ts` to `_shared` (B) or add it beside `readGbpProfiles()` in `business-facts.ts` (C). Fields from Buffalo `FooterOffice`: id, name, address, phone, phoneHref (B,C); `office_type` and address only when the record has one, for service-area offices (C).
  - Address check after build: none, a derived value has no copy (B); a post-build check that each record address renders in `<footer>` (C).
  - Map embeds: out, a design choice needing CSP `frame-src` (B X5); optional `map` with a CSP check (C). Operator item 2 asked for embedded maps and the final audit counted at least 3 per page.
- Drawer: port Buffalo `MobileNav.astro:20-51` and `page.js` behaviors (backdrop, transform slide, Escape, focus trap and return, `aria-expanded`, scroll lock, reduced motion) into `typed-mobile-nav-template.astro`, keeping `data-nav-panel-type` and `data-nav-panel-label` coverage markers (A,B,C). Delete `mobile.strategy` so the drawer is the one mobile nav (A,B); keep the field, wrap the accordion body in the drawer when `strategy === 'drawer'` (C, citing the seed-846 lock).
- Out (B): `pageOffice` (matches offices by nav label text) and Buffalo's hard-coded popup form wiring.

Evidence: Buffalo BaseLayout.astro:102-111, SiteFooter.astro:8-60, footer.json, MobileNav.astro, ActionBar.astro, ContactPopup.astro, `_composition-notes.md:46,81,84` ("Chrome is identical across all 10 templates") (A,B,C); HEAD `check-candidate-bindings.js:605-610`, `shared-data-prepass.md:207-244`, `typed-mobile-nav-template.astro:52,63,66` (A,B,C); kit layouts disagree, `pattern-emdash-layout.astro` mounts MobileNav, `pattern-layout-template.astro` has slots only (B E8).

Pitfalls: popup form name GTM does not know, removed by reusing the site quote form value (A,C); anchors into footer lost, removed by a done-criterion (A); context-delivery recordings may fingerprint the nav template, removed by a charting probe (B R2); fixture component maps use `category: "chrome"` outside the allowed list (B R3); emdash `contact` readers listed in a done-criterion (B R5).

Leaves: `site-chrome-once` and `offices-from-records` (B) or one `layout-chrome-and-offices` (C) or one leaf (A); drawer its own leaf (A,B,C). No dependency (A,B,C).

## Q2 section band and writer shapes (#842 first half, #840)

Makers: the library put the band outside the `data-section` root and the build copies from the root, so the band was lost (B E9, C); `comp-section-process-steps` declared `body-prose` and rendered it flat (B E11); nothing compares section `shape` with component `consumes_shape` (B,C); stem sampling reads page 1 per stem only (C).

Options for the band:
- O3 (B) Nothing sits between `comp-wrapper` and the `data-section` root, stated in design-create-components kit contracts "Wrapper Rules" and checked at design-create-components finalize with the existing `comp-section-scan.js`; the band then sits inside the root and the existing fidelity gate carries it. One right answer, no browser.
- O4 (C) Computed geometry check (vertical padding, horizontal containment) in the existing `measure-text-contrast.ts` browser pass and on library blocks, with `full_bleed: true` opt-out.
- O5 (A) component-build verifier refuses a `Section*.astro` whose root is not the kit section container. B X7 rejects forcing one container on heroes and split layouts.
- Rejected (B,C): port `section_no_container` census (class-name match, passes a section by any ancestor, `SectionLocationDetails.astro:28` still passes, B X6).

Options for writer shapes:
- O6 (B) Shape membership at composition finalize: every active section's `shape` is in its component's `consumes_shape`, one shared `requiresConsumesShape` replacing the two disagreeing copies (`scan-section-shape-alignment.ts:202`, `verify-mockup-fidelity.js:93-97`); port Buffalo's `comp-section-text-units` and `comp-section-note` as canonical sections; no vocabulary change because `body-prose` already carries `blocks[].heading`. B R6: membership alone would have passed Buffalo's defect.
- O7 (C) New role `text-units` (`heading-units`, two or more non-question H3) in `section-shape-contract.ts`; move `detectShapeKind()` into the contract; scan every completed writer page at components Step 4b and fail `WRITER_SHAPE_UNCOVERED`; per-member `shape-mismatch` in `check-candidate-bindings.js`.
- O8 (A) the library covers every role the site's writer pages use, refused at composition.
- Rejected: new roles `text-units` and `note` (B X8); library covers all 13 roles (B X10, a count); feed all pages to the model (C).

Pitfalls: membership passes a component that declares a role and renders it flat (B R6, A); fixture libraries may fail O3, charting probe over every fixture `_component-library.html` (B R7); `internal-gate-function` recordings pin `gate_text_sha256`, keep the rule out of `fidelity-gate.md` (B R8); single-H3 prose misread as text-units (C).

Leaves: band leaf and shape leaf, no dependency (A,B,C). #805 zero-card handling stays in page-data-by-script (B,C).

## Q3 link style (#841)

Makers: Tailwind preflight strips link styling, the framework restores it per component and teaches `@layer base { a { text-decoration: none; } }` as correct (`tailwind-integration-reference.md:140-142`) (B); no `a` rule in the mockup template (A,B,C); carried `variant.css` `a { color: inherit; }` sits in `layer(components)` and defeats a base-layer rule (C).

Options:
- O9 (A,B,C) One body-copy rule `main ... a:not([class])` with `color: var(--role-link, currentColor)` and underline, in the mockup template and in the build's `app.css` (`tailwind-setup.md`), placed after the `variant.css` import so it wins (C); delete the per-component restorations and fix the teaching example (B). Selector: all of `main` (B) or `:where(main p, li, dd, td, th, blockquote, figcaption)` (C).
- O10 (B,C) Enforce `wcag-contrast.md` "Links" row (underline or 3:1 against surrounding text, WCAG 1.4.1) as one finding in the existing `test-verify/scripts/measure-text-contrast.ts` pass, no new browser launch; excludes headings, buttons and whole-block links (C). A wanted it at mockup time; B R11 and C note the pass runs on built routes.
- Rejected (A,B,C): new census script; rule in the optional mockup template only (B X13, C); per-component link style.

Leaf: one `link-style` leaf, no dependency (A,B,C).

## Open questions

- K1 (B) a header phone per office needs a named source (page plan office), never nav labels.
- K2 (B) should a section component declare roles of one `shape_kind` only?
- K3 (B) the 16 plain process boxes are writer form: writer-follows-spec?
- K4 (B) is bold part of the canonical link rule?
- C: should components ban blanket `a { color: inherit; }` resets in carried variant styles?

## Points where slots differ

1. D1 chrome list home: component map `mount: "layout"` (A,C) vs `_navigation-spec.json` (B).
2. D2 offices: post-build address check (C) vs none (B).
3. D3 map embeds in offices: in (C) vs out (B).
4. D4 `mobile.strategy`: delete (A,B) vs keep with drawer branch (C, lock reading).
5. D5 band: scanner rule at components finalize (B) vs geometry in browser pass (C) vs kit container root (A).
6. D6 writer shapes: membership plus two canonical sections, no new role (B) vs new `text-units` role and full-corpus detector (C).
7. D7 link selector width: all `main` (B) vs listed text containers (C).
