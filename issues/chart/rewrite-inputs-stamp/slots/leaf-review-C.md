# Leaf review: capture-inputs-stamped (Slot C)

Disagreements only:

## 1. `brief.md:23` (Criterion 4): cannot be met as written for non-custom recorded `happy` specs

- **Evidence**:
  - Inspected all six specs under `.claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/`:
    - `services.yaml` (`custom-page`): `inputs.page_title: "Services"`, `inputs.has_child_pages: true`
    - `new-patients.yaml` (`custom-page`): `inputs.page_title: "Patient Resources"`, `inputs.has_child_pages: false`
    - `contact.yaml`, `homepage.yaml`, `sports-injury.yaml`, `summit.yaml`: both `inputs.page_title` and `inputs.has_child_pages` are `undefined`.
  - `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:756` states: ``page_title` and `has_child_pages` become spec inputs for `custom-page` units (Step 3)`.
  - `.claude/skills/write-content/scripts/map-unit-types.ts:85-86` emits non-null `page_title` and `has_child_pages` on every mapped entry (`homepage` gets `page_title: "Home"`, `has_child_pages: true`, etc.).
- **Consequence**: Comparing Step 4's `page_title` and `has_child_pages` against "each recorded spec's values" fails on 4 of the 6 recorded specs.
- **Line to change (`brief.md:23`)**:
  Replace `Step 4's unit_id, unit_type, output_relpath, page_title and has_child_pages equal each recorded spec's values` with `Step 4's unit_id, unit_type and output_relpath equal each recorded spec's values, and for custom-page units (services, new-patients) Step 4's page_title and has_child_pages equal the recorded inputs.page_title and inputs.has_child_pages`.

## 2. `brief.md:21` (Criterion 2): literal path mismatch between `output_relpath` and `site/manifest.yaml` `spec_path`

- **Evidence**:
  - `map-unit-types.ts:84` emits content-relative `output_relpath` values (`core-pages/homepage.md`, `service-pages/sports-injury.md`, etc.).
  - `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/site/manifest.yaml:11,23,36,49,62,73` stores repo-rooted `spec_path` values prefixed with `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/` (`abs(CONTENT_REL) + '/'`).
  - `capture-website.ts:745` (`extractRewriteIds`) joins via `abs(CONTENT_REL) + '/' + u.path`.
- **Consequence**: Literal set equality between `output_relpath` and `spec_path` is false without the `abs(CONTENT_REL) + '/'` prefix.
- **Line to change (`brief.md:21`)**:
  Replace `The rewrite page plan's mapped output_relpath values are the spec_path values of website/inputs/rewrite/site/manifest.yaml` with `The rewrite page plan's mapped output_relpath values, prefixed with abs(CONTENT_REL) + '/' as extractRewriteIds joins them, equal the spec_path values of website/inputs/rewrite/site/manifest.yaml`.

## 3. `brief.md:16`: cross-leaf `blocked-by` claim has no matching state in `repeats-move-to-verify`

- **Evidence**:
  - `brief.md:16` states: `repeats-move-to-verify lists this leaf in blocked-by: it consumes the rewrite input set and the shared page plan this leaf commits, and its new rewrite capture grant starts once this leaf merges.`
  - `issues/open/review-cost-runs/repeats-move-to-verify/state.yaml:5-7` currently holds only `blocked-by: [repeat-evidence-list, reviewed-pages-stay-complete]`, and `issues/open/review-cost-runs/repeats-move-to-verify/brief.md` does not name `capture-inputs-stamped`.
  - `shapes.md` (`## Leaf files`, `## Preflight and validation`): cross-leaf claims require a matching owner whose own brief/state accepts that dependency.
- **Consequence**: If handoff writes this leaf without also updating `repeats-move-to-verify/{state.yaml,brief.md}`, `brief.md:16` states a false fact and `repeats-move-to-verify` is not actually blocked on `capture-inputs-stamped`.
- **Line to change**: Either add `capture-inputs-stamped` to `repeats-move-to-verify/state.yaml` `blocked-by` and record the consumed inputs in `repeats-move-to-verify/brief.md` as part of this handoff, or reword `brief.md:16` so it does not claim `repeats-move-to-verify` already lists `capture-inputs-stamped` in `blocked-by`.

## 4. `design.md:62`: wrong fact on `PREP_ONLY_CASES` (and unexported `REWRITE_ROUTES`)

- **Evidence**:
  - `design.md:62` states: `(today happy, rewrite and PREP_ONLY_CASES, none exported)`.
  - `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:114` defines `const PREP_ONLY_CASES = ['happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved'] as const;` — `happy` is already inside `PREP_ONLY_CASES`, so the `prepHandoff` cases are `[...PREP_ONLY_CASES, 'rewrite']`.
  - Criterion 1 (`brief.md:20`) also requires running `carry-wireframe-briefs.ts` in rewrite mode *"for the rewrite case's selected units"*, while `REWRITE_ROUTES` (`capture-website.ts:159`, `['/services/sports-injury/', '/locations/summit/']`) is also unexported.
- **Consequence**: Minor misdirection on `PREP_ONLY_CASES`, and without exporting `REWRITE_ROUTES` the test must hand-copy the two rewrite routes/unit ids against `standing-design.md`'s no-hand-copied-list rule.
- **Line to change (`design.md:62`)**:
  Replace `(today happy, rewrite and PREP_ONLY_CASES, none exported)` with `(today [...PREP_ONLY_CASES, 'rewrite'], since PREP_ONLY_CASES already includes happy; also export REWRITE_ROUTES so the test derives the rewrite-mode selected units from the driver without hand-copying them)`.
