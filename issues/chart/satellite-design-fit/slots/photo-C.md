# Photos as Supplied — Slot C Notes (#857)

Date: 2026-11-23. Target HEAD: `/home/ivan/Work/infra/tamdoma/framework`.

---

## Systems & Surface Audit: How a Photo Reaches a Page

- **Decision owners and where each decision lives:**
  - **Operator / photo-gate (`photo-gate.md`, `photo-generate.ts`):** Supplies photo bytes under `06-images/pages/<slug>/<file>` or approves `00-network/photo-generation-plan.json` (its per-site `direction` shapes OpenAI prompts in `promptFor`; operator-supplied photos record no direction file on HEAD; `satellite-network-config.schema.json` `images` holds only `strategy`, `folder_mode`, `alt_text_policy`).
  - **Placement agent (`photo-gate.md`):** Writes `06-images/photos.json` (placement `hero-image` / `hero-background` / `section-background` / `inline`, target, `alt`/`decorative`).
  - **Renderer (`site-package-render.ts`, `render-page.ts`, `templates/styles.ts`):** Emits photos into **three DOM shapes** (package CSS cannot load external URLs under `SITE_PACKAGE_EXTERNAL`, and `site-design/` carries no photos):
    1. Hero figure (`heroFigures`): `hero-image` and `hero-background` emit `<figure class="photo-hero"><img ...></figure>` via `photoImg`.
    2. Inline figure (`bodyWithPhotos`): emits `<figure class="photo-inline"><img ...></figure>`.
    3. Section background (`bodyWithPhotos`): emits `<section data-section="<id>" style="background-image: url('...')"><div class="bg-surface-card">...</div></section>` (zero-specificity `:where()` sizing in `templates/styles.ts`).
  - **Broken feedback loop:** `verify-rendered-review.ts` (`mergeVarietyFindings`) dumps all four `variety-findings.schema.json` aspects (`composition`, `type`, `colour`, `imagery`) from every `same_design: true` pair into `design-review-request.json` -> `design-prep.ts` -> `spec.repair.reasons` / `redesign.gate_reasons`. `site-design.md` (`## Inputs`) and `site-design-repair.md` (`## Repair`) tell the designer to resolve every reason. Since the designer edits only `05-design-system/site-design/` and `site-design.ts` does not forbid pixel-altering CSS, it "fixed" `imagery:` with `filter: grayscale(1) contrast(1.08)` on `figure img` and passed every check.

---

## Q1 (#857): How Operator Photos Reach the Page Looking as Supplied

### 1. Pick, Reason, and Cost

**Pick: Option (a)** (paired with Q3's designer guidance on `imagery:` reasons) — add a mechanical CSS refusal (`SITE_PACKAGE_PHOTO_FILTER`) inside `_shared/libraries/site-design.ts` (`validateSitePackage`), published verbatim to the designer through `sitePackageRules()` / `SITE_PACKAGE_RULES`.

- **Why (a) beats (b) and (c) (signposts `1a`, `3a`, removal before addition):**
  - "Render supplied photos unaltered" is a **universal invariant**, not a per-site operator preference that should depend on remembering to fill a new spec field.
  - Because `validateSitePackage` runs in **both** `check-site-design.ts <site_root>` (design save) and `renderSitePackage` (build), and `SITE_PACKAGE_RULES` is injected once into both `site-design.md` and `site-design-repair.md` (`site-package-rules-context.test.ts`, enforced by `design-instructions.test.ts`), writer and checker share **one** executable rule with zero schema/spec bloat.
  - Refactors `site-design.ts` cleanly: extract one shared `collectPackageCssSources` helper used by existing `checkPackageCssContent` and the new `checkPackagePhotoFilter` (covering `site.css`, `<style>` blocks, and `[style]` attributes in `chrome.html` and every template).
- **Cost:** Very low (~50 LOC in `site-design.ts`, ~4 lines of guidance in `site-design.md`/`site-design-repair.md`, focused unit tests in `site-design.test.ts`). Zero schema changes, zero changes to `check-design-instructions.ts` `SITE_KEYS` or `design-prep.ts`, zero new files.

### 2. Rejected Options and Reasons

- **(b) Carry operator photo instructions into the design spec as a new field (no CSS refusal):** Fails on three counts: (1) operator-supplied photos carry no instruction artifact on HEAD today (`photo-generation-plan.json`'s `direction` is optional and exists only for OpenAI-generated photos, never for dropped operator photos); (2) widens `SITE_KEYS`, `design-prep.ts`, and `satellite-network-config.schema.json` for a universal invariant; (3) provides no mechanical stop when a repair worker tries to answer an `imagery:` reason with CSS filters.
- **(c) Both (a) and (b):** Unnecessary config/spec machinery once (a) enforces unaltered photo pixels universally and Q3 tells the designer how to handle `imagery:` reasons. Adding an optional free-text photo-instruction field with no consumer contract beyond "don't alter photos" adds surface without solving a second defect.

### 3. Evidence (2026-11-23)

- `better-than-training`: `_shared/libraries/site-design.ts` (`validateSitePackage`, `checkPackageCssContent`, `sitePackageRules`, `SITE_PACKAGE_RULES`), `design-satellite-homepage/test/design-instructions.test.ts` (enforces `SITE_PACKAGE_*` literal parity with `SITE_PACKAGE_RULES`), `design-satellite-homepage/test/site-package-rules-context.test.ts`, `dev-render-satellite/scripts/render-page.ts` (`photoImg`, `bodyWithPhotos`), `dev-render-satellite/scripts/site-package-render.ts` (`heroFigures`, `renderSitePackage`), `dev-render-satellite/scripts/photo-generate.ts` (`promptFor`), `design-satellite-homepage/scripts/check-design-instructions.ts` (`SITE_KEYS`), `design-satellite-homepage/scripts/design-prep.ts`, `test-audit-satellite-network/scripts/verify-rendered-review.ts` (`mergeVarietyFindings`), `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`images`).
- `practitioner`: `INTAKE.md` `#857` (repair answered "imagery reads alike" with `filter: grayscale(1) contrast(1.08)` on `figure img` against operator photo instructions and passed all checks).
- `operator`: `INTAKE.md` `2026-11-23 /chart-issues` (remove redundancies, systems view, add code only when necessary); `forks/signposts.md` `1a`, `3a`, `5a`, `8a`.

### 4. Pitfalls and What Removes Each

1. **Frozen renderers already shipped on older versions:** `dev-render-satellite/renderers/*/render.js` bundle older `validateSitePackage`.
   - *Removal:* Signpost `8a` (new walks only); live `check-site-design.ts` always imports source `site-design.ts`, so every new save and repair is gated immediately without touching frozen bundles.
2. **Inline `<style>` or `style="..."` bypass:** A package putting `style="filter: grayscale(1)"` on a template wrapper or `<style>` block would bypass a `site.css`-only scan.
   - *Removal:* Reuse the same 3-surface collector `checkPackageCssContent` already uses (`site.css`, `<style>` blocks, `[style]` attributes in chrome and all templates) and normalize property names with `cssUnescape(decl.prop).toLowerCase()`.

### 5. Extra Questions Not Asked

1. Should `network-text/gate.ts` (which already calls `checkPackageCssContent` in `--network` mode) also call `checkPackagePhotoFilter`? Not strictly needed because single-site `check-site-design.ts` and `renderSitePackage` both run `validateSitePackage`, unless `--network` should catch hand-edited packages bypassing single-site save.

---

## Q2: Exact Properties, Selectors, One-Right-Answer Boundary, and Legitimate Designs Refused

### 1. Pick, Reason, and Cost

**Can a refusal rule be stated with one right answer?** **Yes** — by targeting explicit pixel-altering CSS declarations via PostCSS AST (`postcss.parse` + `postcss-value-parser`, already imported by `site-design.ts`), **without** heuristic overlay detectors or brittle photo-selector allowlists.

**Pick — exact declarations refused across all package CSS sources (`site.css`, `<style>`, `[style]`):**
1. **`filter` and `-webkit-filter`** (any value other than `none` / `initial` / `unset` / `revert`): **refused everywhere EXCEPT** rules whose every comma-separated selector explicitly targets `.site-logo` (e.g., `.site-logo`, `img.site-logo`, `.site-header .site-logo`), so dark-mode logo `invert()` or logo `drop-shadow()` remains allowed while no photo or photo ancestor can be filtered.
2. **`mix-blend-mode`** (any value other than `normal` / `initial` / `unset` / `revert`): **refused everywhere** (blocks both direct `img { mix-blend-mode: luminosity }` and pseudo-element color-blend overlays like `figure::after { mix-blend-mode: color }`).
3. **`background-blend-mode`** (any value other than `normal` / `initial` / `unset` / `revert`): **refused everywhere** (directly closes the `section[data-section][style]` background-photo recoloring path from `render-page.ts`).
4. **`backdrop-filter` and `-webkit-backdrop-filter`:** **refuse any value containing a color/tone function** (`grayscale`, `sepia`, `saturate`, `hue-rotate`, `invert`, `contrast`, `brightness`, `opacity`), while **allowing `blur(...)`** (keeps frosted-glass sticky headers and `.bg-surface-card` glass cards legal while blocking `figure::after { backdrop-filter: grayscale(1) }` workarounds).
5. **Do NOT refuse `opacity` globally and do NOT build an overlay (`::before`/`::after`/gradient) detector:** `opacity` is legitimate on hover states, disabled controls, dividers, and muted captions; overlays have no one-right-answer CSS AST boundary between a legitimate contrast scrim / border frame and a photo tint (model's choice at rendered review).

**Why whole-stylesheet property scope beats "only photo selectors":**
- CSS `filter` applies to the **entire DOM subtree**: `main { filter: grayscale(1); }`, `article { filter: saturate(0.2); }`, or `section { filter: sepia(0.3); }` recolors every photo without naming `img`, `figure`, `.photo-*`, or `[data-section]`.
- **Verified on HEAD:** Every committed satellite fixture `*.css` file (`homepage-chain/site-packages`, `fixture-network/sites`, `unit-outcome/rendered-review/distinct-15`, `dev-render-satellite/test`) has **0** uses of `filter`, `mix-blend-mode`, `background-blend-mode`, `backdrop-filter`, or `opacity`.

**Legitimate designs refused:** `filter: brightness(...)` hover tricks or `filter: drop-shadow(...)` on non-logo elements (`box-shadow` and palette tokens replace them), and `mix-blend-mode` text/badge blends. **Kept legal:** `.site-logo` `filter`, `backdrop-filter: blur(...)`, UI `opacity`, `object-fit`/`aspect-ratio`/`border-radius`/`clip-path`, and contrast scrims.

**Cost:** ~45 LOC using existing `postcss` + `postcss-value-parser` in `site-design.ts`.

### 2. Rejected Options and Reasons

- **Selector-limited check (`img`, `figure`, `.photo-*`, `section[data-section]` only):** Trivially bypassed by `main { filter: grayscale(1); }`, `body`, `article`, `section`, or `figure::after { mix-blend-mode: color; }`.
- **Global `opacity` ban:** False-positives standard UI styling (`a:hover`, captions, dividers, transitions).
- **CSS AST overlay detector (`::before`/`::after` + `background`):** No one-right-answer boundary between a contrast scrim / decorative border frame and a photo tint (violates standing design's model-choice line; risks breaking `.menu-icon::before` or card frames).
- **Banning `backdrop-filter` completely (including `blur()`):** Unnecessarily forbids frosted-glass sticky headers and readable `.bg-surface-card` glass panels over `section-background` photos.

### 3. Evidence (2026-11-23)

- `better-than-training`: `render-page.ts` (`photoImg`, `bodyWithPhotos`: `<figure class="photo-inline">`, `<section data-section="..." style="background-image: ...">`), `site-package-render.ts` (`heroFigures`: `<figure class="photo-hero">`), `site-design.ts` (`checkPackageCssContent`, `cssUnescape`, `postcss`, `valueParser`), grep of all committed satellite fixture `*.css` files (0 hits for `filter`, `blend-mode`, `backdrop-filter`, `opacity`; only `.menu-icon::before { content: ... }`).
- `model-knowledge`: CSS Filter Effects Level 1 (`filter` on an ancestor filters all descendants including `<img>` and background images; `backdrop-filter` applies filter functions to backdrop behind an element).

### 4. Pitfalls and What Removes Each

1. **CSS escapes or vendor prefixes bypassing property check (`\66ilter`, `-webkit-filter`, `var(...)`):**
   - *Removal:* Run `cssUnescape(decl.prop).toLowerCase()` (already in `site-design.ts`) and check both unprefixed and `-webkit-` forms; refuse `var(...)` inside `filter`/`mix-blend-mode`/`background-blend-mode`/`backdrop-filter` (value must be explicitly `none`/`normal` or pure `blur(...)` for `backdrop-filter`).
2. **Compound selector sneaking a photo beside `.site-logo` (`.site-logo, figure img { filter: grayscale(1) }`):**
   - *Removal:* Allow `filter` only when **every** comma-separated selector in `rule.selector` (comments stripped via `postcss.list.comma`, same pattern as `checkPackagePinning`) ends with `.site-logo` as its compound subject.
3. **Unparseable CSS skipping the photo check:**
   - *Removal:* Emit `SITE_PACKAGE_PHOTO_FILTER` (or rely on `SITE_PACKAGE_CSS_CONTENT` parse failure already emitted in `validateSitePackage` on the same shared parse).

### 5. Extra Questions Not Asked

1. Should `svg` inline filter elements (`<filter>` / `<feColorMatrix>` inside `chrome.html` or templates) also be refused, since `filter: url(#gray)` is already blocked by the CSS `filter` ban? Blocking CSS `filter` already stops `filter: url(#...)`, so no extra HTML scan is needed.

---

## Q3: What the Designer Reads About an `imagery` Reason

### 1. Pick, Reason, and Cost

**Pick:** Add one concise rule to `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (`## Inputs`, right after the `redesign` paragraph) and a one-line cross-reference in `subroutines/repairs/site-design-repair.md` (`## Repair`, beside `repair.reasons`, which already defers to `units/site-design.md`):

> Photos are supplied and placed by photo-gate and render as supplied; package CSS never alters photo pixels (see `SITE_PACKAGE_PHOTO_FILTER`). When `repair.reasons` or `redesign.gate_reasons` carries an `imagery:` reason, resolve it only through layout and presentation — figure framing, aspect ratio and `object-fit` crop, placement width (full-bleed, inset, or beside copy), spacing/radius/border rhythm, and how `.bg-surface-card` frames a `section[data-section][style]` background — never by recoloring, desaturating, blending, or obscuring the photo.

- **Systems reason:** Closes the upstream trigger of the `#857` loop. Without telling the designer what *is* inside its control when answering an `imagery:` reason, the mechanical refusal in Q1/Q2 still catches a filter at save, but forces wasted designer retry turns guessing how to satisfy `imagery:`.
- **Cost:** ~5 lines of prose in `site-design.md` + 1 line in `site-design-repair.md`. Zero new scripts, zero new spec fields.

### 2. Rejected Options and Reasons

- **Strip `imagery` from `design-review-request.json` in `verify-rendered-review.ts` (`mergeVarietyFindings`):** Hides legitimate framing/layout sameness (e.g., identical full-bleed hero frames or identical rounded card crops across two sites) that *is* the designer's job to vary.
- **Duplicate the full `imagery:` paragraph in both `site-design.md` and `site-design-repair.md`:** Violates signpost `1a`; `site-design-repair.md` already instructs *"follow `units/site-design.md`"*.

### 3. Evidence (2026-11-23)

- `better-than-training`: `design-satellite-homepage/subroutines/units/site-design.md` (`## Inputs`: `"resolves every listed reason"`), `subroutines/repairs/site-design-repair.md` (`## Repair`: `"The steering input is repair.reasons; apply it to the existing package"`), `test-audit-satellite-network/scripts/verify-rendered-review.ts` (`mergeVarietyFindings`: maps `imagery: <text>` into `design-review-request.json`), `rendered-review-verify.md` (`## Network variety` step 4 handles home-photo subject convergence separately via `PHOTO_REPAIR_REQUIRED`).

### 4. Pitfalls and What Removes Each

1. **Variety reviewer still writing photo-subject/palette complaints under `imagery:` that CSS framing cannot fix:**
   - *Removal:* Separate question (below) — keep `site-design.md` clear that the designer resolves framing/layout only and never alters photo pixels.
2. **`check-design-instructions.ts` forbidden token scan:** `FORBIDDEN_TOKENS` bans `style_hints:`, `section_list:`, `layout_catalog:`, `layout:` (colon-terminated YAML keys).
   - *Removal:* Keep prose free of `layout:` with a trailing colon; run `check-design-instructions.ts --check-subroutines` in leaf proof.

### 5. Extra Questions Not Asked

1. Should the `network-variety` review rubric (`test-rendered-satellite-batch`) clarify that `same_design`'s `imagery` aspect judges *image framing and presentation* (since home-photo subject convergence already routes to `PHOTO_REPAIR_REQUIRED`), so it stops sending photo-asset complaints to the CSS-only design repair lane?

---

## Leaf Placement, Dependencies, and Recorded Fixture Impact

- **One leaf (`photo-as-supplied`)** owns Q1–Q3: `_shared/libraries/site-design.ts` (shared CSS source collector, `checkPackagePhotoFilter` / `SITE_PACKAGE_PHOTO_FILTER` in `validateSitePackage`, `sitePackageRules()`), `site-design.md` (`## Inputs`), `site-design-repair.md` (`## Repair`), and focused tests in `site-design.test.ts` (positive/negative cases across `filter`, `.site-logo` carve-out, blend modes, `backdrop-filter` color vs. `blur()`, `var()`, `opacity` allowed) plus existing `design-instructions.test.ts` and `site-package-rules-context.test.ts`.
- **Dependencies:** **None.** Disjoint from `header-fit-at-save` (`#863`) — touching `site-design.ts` is file overlap only, not a real dependency.
- **Recorded fixtures & paid launch impact:** **0 stale recorded fixtures and 0 paid launches.** All committed satellite fixture CSS files contain 0 uses of the refused properties; `design-instructions.test.ts` and `site-package-rules-context.test.ts` read live `SITE_PACKAGE_RULES`; no recording compares live `site-design.md` text. Live designer compliance with Q3's `imagery:` prose is a model choice (stated unproven, never buys a paid call by itself per `standing-design.md`).
