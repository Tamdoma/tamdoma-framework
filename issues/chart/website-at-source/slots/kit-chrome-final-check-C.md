# kit-chrome Final-Shape Check — Slot C

Five concrete defects against HEAD and Buffalo:

1. **1a — `office_type` is not in `locations/*/info.md` or `records.ts`.**
   - *Evidence:* Line 5 derives `contact.offices[]` including `office_type` from `locations/*/info.md` via `factBullets()` moved from `test-audit-live-site/scripts/evidence/records.ts:14-31`. Buffalo `locations/*/info.md` carries no `office_type`, and `records.ts:43-55` does not parse it. `office_type` (`plb | sab`) lives only in `facts/gbp-profiles.yaml` (`admin-add-business-records/scripts/business-facts.ts:14`, `readGbpProfiles()`).
   - *Consequence:* A script reading `locations/*/info.md` alone cannot populate `office_type`; join `readGbpProfiles()` from `business-facts.ts` or drop `office_type`.

2. **1a — Wrong consumer named for `composition.chrome`, real `mobile.strategy` consumer omitted.**
   - *Evidence:* Line 5 says delete per-template `chrome` from *"dev-build-astro readers"*. `dev-build-astro/` has zero `composition.chrome` readers; `design-create-compositions/scripts/check-candidate-bindings.js:606-610` is the sole code reader. Conversely, `.claude/workflow/scripts/run-extract-worker-reads-proof.ts:257` sets `mobile: { strategy: 'accordion' }`.
   - *Consequence:* Leaf targets non-existent `dev-build-astro` readers while missing a real `mobile.strategy` caller.

3. **2a — `design-create-components` has no `finalize` step, and "nothing sits between" must mean no ancestor wrapper on `comp-section-*`.**
   - *Evidence:* `design-create-components` has no `subroutines/finalize/` (validation lives in `whole-skill-default.md` Step 9 and `subroutines/validation/`). `dev-build-astro/scripts/lib/comp-section-scan.js` only parses tags (`scanElements`/`extractCompSections`); it contains no check. In Buffalo `_component-library.html:1064-1065`, `<div class="comp-label">` sits as a **sibling** inside `comp-wrapper` before the section root, and `comp-block-*` showcase entries wrap blocks in preview containers.
   - *Consequence:* Checking "nothing between `comp-wrapper` and `data-section`" without scoping to **ancestor wrappers of `comp-section-*`** rejects valid `.comp-label` siblings and `comp-block-*` previews.

4. **3a — Sharing `:not([class])` with `measure-text-contrast.ts` skips classed invisible links.**
   - *Evidence:* Line 12 applies *"one named selector list"* over *"unclassed links"* to both the CSS rule and `measure-text-contrast.ts`.
   - *Consequence:* The CSS rule needs `:not([class])` so it does not clobber `.btn`/`.nav-link`, but if `measure-text-contrast.ts` filters to `:not([class])`, any classed inline link styled like body text (`<a class="text-body no-underline">`) escapes WCAG 1.4.1. Share the **running-text container list** only: CSS appends `a:not([class])`, while `measure-text-contrast.ts` checks all inline `a[href]` in those containers (excluding `.btn`, `role="button"`, headings, and whole-block links).

5. **3a — No bare `a { color: inherit; }` reset exists in framework templates, and `(0,0,0)` loses to variant-emitted `a { color: inherit; }`.**
   - *Evidence:* On HEAD, `a { color: inherit; }` appears only in a doc warning (`tailwind-integration-reference.md:134`) and a comment (`dev-build-astro/scripts/lib/architecture/css-checks.js:23-27`); `variant.css:32` was generated in Buffalo's walk. In `@layer components`, a `(0,0,0)` `:where(...)` rule still loses to a variant-emitted `a { color: inherit; }` `(0,0,1)`.
   - *Consequence:* Either reject bare `a { color: inherit; }` inside `variant.css` in `css-checks.js` (or `component-construction.md`), or emit `:where(<containers>) a:not([class])` (`0,1,1`) after `variant.css` so it beats `a` (`0,0,1`) without touching `.pest-title a` (`<h3>`) or classed links.
