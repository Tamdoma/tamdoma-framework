# Design: site-chrome-once

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### Seed decision #842 (forks/seed-842.md), heading `## Taken`

#### Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

seed decision from Tamdoma/tamdoma-framework#842, taken at import on 2026-11-23, not asked, decided by ivanjuras

### Kit chrome and section contracts, A's pick under full autopilot, 2026-11-23 (forks/kit-chrome.md), heading `## Taken`

A's pick under full autopilot, 2026-11-23: 1a, 2a, 3a. Recommendations named by signposts 1a (one home per fact), 3a (one executable contract), 5a (tests only as proofs) and the operator's "remove before adding".

1a. Site-wide chrome has one home: `_component-map.json` entries marked `mount: "layout"` (design-create-components kit contracts). The kit layout pattern mounts exactly those once; per-template `chrome` is deleted from the composition contract, template-composition, validator prose and dev-build-astro readers; legacy `pageComposition` is deleted; `check-candidate-bindings.js` reads the layout list for anchors and id-collision and refuses a section whose component is on it; readers ignore an old `chrome` key in recordings, no rejection added. `contact.offices[]` inside the four-key `site-chrome.json` is written by script from `.spec/shared/business/locations/*/info.md` through one shared `## Facts` parser moved from `test-audit-live-site/scripts/evidence/records.ts` to `_shared`; fields id, name, address (only when recorded), phone, phoneHref, office_type; scalar `contact` fields come from the same list and `footer.contact` is deleted. An existing post-build script checks that every recorded office address renders inside `<footer>`, compared against the shared parser's output. No map URL in the data: a footer design that shows maps builds the URL from the address in the component. The mobile nav is the verified drawer only (backdrop, transform slide from the right, Escape, focus trap and return, `aria-expanded`, scroll lock, reduced motion, nested `<details>`, `data-nav-panel-*` markers kept) and `mobile.strategy` is deleted everywhere. The popup reuses the site quote form value.
Rejected 1b (per-family chrome keys: keeps 10 copies, custom pages have none); `_navigation-spec.json` as the list home (optional file, B withdrew); map URLs stored in data (derived value, B); keeping `strategy` (default path ships the rejected menu; the lock names no strategy, C conceded). Out: `pageOffice` per-route office phone (matches by nav label text, no named source, B K1).

2a. Section roots own their band: design-create-components kit contracts "Wrapper Rules" states nothing sits between `comp-wrapper` and the `data-section` root, checked at design-create-components finalize by the existing `dev-build-astro/scripts/lib/comp-section-scan.js`; the rule stays out of `fidelity-gate.md` and pre-page gate text. Two sections sharing one band become one section with two blocks. Writer shapes: composition finalize checks each active section's `shape` is in its component's `consumes_shape` through one shared function replacing the two disagreeing copies (`scan-section-shape-alignment.ts`, `verify-mockup-fidelity.js`); Buffalo's verified `comp-section-text-units` and `comp-section-note` become canonical sections in `design-create-components/libraries/canonical-sections/`; the components step receives the block-shape labels of every member of each stem as evidence, never a halt. No vocabulary change.
Rejected 2b (new `text-units` role and two halts: reverses 15eb0f6c0a and decides structure by a heading count with no named source; geometry thresholds that Buffalo's note section breaks on purpose); kit container root check (passes a band-less root, refuses the verified fix).
Standing dissent (C): O3 misses a section with no band at all; O6 membership passes a component that declares `body-prose` and renders it flat. Kept as dissent: whether a rendering looks designed is the components step's model choice, read by the reviewer.

3a. One zero-specificity `:where(...)` rule over unclassed links in running text (one named selector list) with `color: var(--role-link, currentColor)` and underline, in the mockup template and in the build `app.css` `@layer components` after the `variant.css` import; `tailwind-setup.md` amended accordingly; the carried bare `a { color: inherit; }` reset and the `tailwind-integration-reference.md` teaching example are removed. `measure-text-contrast.ts` adds one finding from the same selector list: a link with no underline and under 3:1 against its block text fails (WCAG 1.4.1). Per-component link restorations are deleted.
Rejected 3b (optional template only); a new census script (second browser walk).

Correction 2026-11-23 (A, after final checks slots/kit-chrome-final-check-B.md and -C.md). Each line replaces the matching part of the 2026-11-23 pick; everything else stands.

- 1a offices: the script joins the two records the way `records.ts` `recordRows`/`recordSources` already does, and that join moves to `_shared` (not `factBullets` alone). Sources per field: id and `office_type` from `facts/gbp-profiles.yaml` (`business-facts.ts` `readGbpProfiles`); name from the `locations/<id>/info.md` heading as recorded; address and display phone from `info.md` `## Facts` (address only when recorded); phoneHref from the profile's E.164 phone. No field is written from any other source.
- 1a consumers: `composition.chrome` has one code reader, `check-candidate-bindings.js`; "dev-build-astro readers" is struck (prose mentions only). `mobile.strategy` removal includes `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` and the compositions contract "Mobile Strategy" lines.
- 2a band rule scope: only `comp-section-*` wrappers. The `data-section` root has no ancestor element inside `comp-wrapper` other than the wrapper itself; a `comp-label` sibling is allowed; block and standalone wrappers are not checked. The check runs in design-create-components validation (whole-skill-default Step 9 / `subroutines/validation/`), using `dev-build-astro/scripts/lib/comp-section-scan.js` as the parser.
- 2a hero: the same leaf makes the components step declare `hero` in `consumes_shape` on hero components; without it the membership check halts every Buffalo template (B X1: 16 of 181 sections, all `shape: hero`).
- 3a selector form: `:where(<running-text containers>) a:not([class])` (specificity 0,1,1), so it beats a carried bare `a {}` rule (0,0,1) and loses to classed component rules. The named shared list is the container list only. The check in `measure-text-contrast.ts` covers every `a[href]` inside those containers (classed included), excluding buttons, `role="button"`, headings and whole-block links.
- 3a removals: "remove the carried bare `a { color: inherit; }` reset" is struck (no framework file writes it; the 0,1,1 selector wins). "Per-component link restorations are deleted" keeps `prose-a:text-role-link` (typography plugin links). The `tailwind-integration-reference.md` example that teaches removing link underlines is still fixed.

Correction 2026-11-23 (A, after slots/kit-chrome-final-check2-B.md and -C.md; restatements, no further check). Replaces the 1a offices sources line above:
- Offices are listed from `.spec/shared/business/locations/*/` (one entry per location record). `facts/gbp-profiles.yaml` is joined only when present and only for `office_type`; an absent profile file still lists every office. Address and display phone come from `info.md` `## Facts`; `phoneHref` is derived from that same phone (one source, no profile phone), and its E.164 normalization rule is Open for the plan. Name is derived from the recorded address city and state (the verified footer shows "Buffalo NY"), not from the free-text heading.
- 2a hero: the shared membership function applies to every component a composition section binds, whatever its prefix (`comp-hero` included), and the components step declares `hero` on every component it builds for a hero section.
- 3a container list: `p, td, th, dd, blockquote, figcaption` inside `main`, no `li` (the verified rule left `li` out; link-only list items stay unstyled); the check uses the same list.

Charting probes 2026-11-23 (A, free):
- B R2: replay tests never compare live skill text (`internal-gate-function.test.ts` header: `gate_text_sha256` is read only at re-record planning; `context-delivery-recordings.test.ts` reads recorded transcripts only). Editing `typed-mobile-nav-template.astro`, kit contracts or composition prose turns no replay red; staleness is a re-record planning note.
- B R7: of 9 fixture `_component-library.html` files, one uses `comp-wrapper` around `comp-section-*` (`declared-surfaces/recordings/components/output`, 3 wrappers) and all 3 put the `data-section` root first; the other 8 use bare `section[data-component]` and are outside the rule's scope.

Correction 2026-11-23 (A, after the leaf review slots/leaf-review-B.md and -C.md):
- 1a popup: no contact popup pattern exists in the framework kit (Buffalo's is site code). "The popup reuses the site quote form value" becomes one design-create-components contract rule: a contact popup component, when the mockup has one, posts the site quote form's form name (B S1, C D6).
- 1a offices: only `factBullets` and `gbpOffices` move to `_shared`; `recordRows` and `recordSources` stay with the audit types (B O1).
- 2a shapes: the membership refusal is its own composition finalize check beside the bindings check, not inside `check-candidate-bindings.js`; recorded maps are never hand-edited, and a replay that would run the new check over a recorded map is a `by: standing` re-record (B W1). The two copies are `requiresConsumesShape` in `verify-mockup-fidelity.js` and `validateComponentEntry` in `scan-section-shape-alignment.ts` (B W2).
- 3a placement: the build half of the link rule is one kit CSS file imported into `app.css` after `variant.css`, as `pattern-motion-styles.css` is; no `app.css` template exists (B L1).
- `mobile.strategy` removal also covers `dev-build-astro/libraries/content-separation-patterns.md` and `libraries/typed-nav-rendering.md` (B M1).

Exclusions: 1a offices (`contact.offices[]`, the shared parser, the footer address check) belong to offices-from-records. 1a drawer and `mobile.strategy` belong to one-mobile-nav. 2a band belongs to section-root-owns-band; 2a writer shapes to shape-membership; 3a to link-style-rule. `pageOffice` is out (Taken).

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: A proven bug: Buffalo's verified layout is the fix; criterion 1 fails before. The `mount` field has one right answer from the component map (the components step's recorded choice), so the binding check is a script. Which pieces are chrome is the components step's model choice from the mockup, recorded in the map. No new script: the refusal lives in the existing bindings checker. No machinery absent on main.

## Leaf architecture

- Owned surfaces: design-create-components `kit/contracts.md` (component-map `mount` field, `pageComposition` removal), `kit/quickref.md`, `subroutines/phases/whole-skill-default.md`; design-create-compositions `kit/contracts.md` "Chrome Zone Fields", `subroutines/build/template-composition.md`, `SKILL.md` examples, `subroutines/finalize/composition-validator.md` chrome prose; `design-create-compositions/scripts/check-candidate-bindings.js` (the template member anchor block that reads `composition.chrome`, the id-collision check); `dev-build-astro/kit/pattern-layout-template.astro`, `pattern-emdash-layout.astro`, `dev-build-astro` layouts prose that lists mounted parts.
- `composition.chrome` has one code reader, `check-candidate-bindings.js`; dev-build-astro mentions are prose only (kit-chrome correction).
- `check-candidate-bindings.js` already takes the component map as its third argument (B final check), so reading `mount` needs no new flag.
- Kit layouts disagree today: `pattern-emdash-layout.astro` mounts MobileNav, `pattern-layout-template.astro` has slots only (merged notes, B E8). Both end mounting the same list.
- Fixture component maps use `category: "chrome"` outside the allowed list (B R3). Open for the plan: whether those fixtures gain `mount: "layout"` or the category is corrected.
- Recorded compositions carrying `chrome` stay as recorded; readers ignore the key. Replays do not compare live skill text (charting probe B R2), so no re-record is needed.
- No contact popup pattern exists in the framework kit; Buffalo's `ContactPopup.astro` is site code (B S1, C D6). The leaf adds only the contract rule. Open for the plan: the form-name source the rule names (C points at the form key used by `dev-build-astro/scripts/generate-status-pages.mjs` and `page-assembly.md`). (B,C)
- Proof homes: the existing `template-anchor-*` cases in the bindings tests are rewritten to the component-map list. (C)
- Not owned: `typed-mobile-nav-template.astro` behavior (one-mobile-nav), `site-chrome.json` `contact` (offices-from-records).
