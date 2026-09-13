# Review B: astro-prep-and-extraction

Base: 5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5
Head: 81654dd3e

## Criteria check

1. **Prepass + no HALT + blueprint lists it** — `prep/shared-data-prepass.md` produces `navigation.json` + `site-chrome.json` (header/footer/logo/contact, logo resolution order documented); `compute-content-batch-assignments.md` consumes both, phase gate removed; `route: data-extraction` on all `scope: data-extraction` phases (LBW, NBW, ecommerce, ALP, _template) + SKILL.md route and scope block. PASS.
2. **Deterministic family extraction + CUSTOM-only agents** — `extract-template-family.ts` (570 lines) implements the template branch of Mode A: boundary truncation, section markers, `content_mapping` resolution, shape projection via `section-shape-contract.ts`, props/images merge, required-field validation, meta-lookup override. Assignments emit `script_families` + agent units = CUSTOM/SECONDARY `page` units + representative `page` units marked `review_for`/`review_only` (correctly not a new `unit_type` — `dev-extract-batch` maps `page` only). PASS.
3. **Brand assets + logo from site-chrome** — Step 1C copies logo/favicon/og-image to `public/images/brand/` with design-system recorded path winning, WARN-skip when absent; `content-extraction.md` reads logo from `site-chrome.json`, hardcoded `/images/logo.svg` literals gone. PASS (source-lane wording deviation noted as N1).
4. **Named lane** — `compute-batch-assignments.md` writes `unit-specs/_batch-assignments.yaml`, matching `validate-spec-path.ts`. PASS.
5. **Fixture + existing tests** — three families + one CUSTOM: 3 script extractions, 1 agent extraction unit, 3 review units; runner asserts determinism (double-run byte-compare), goldens, absent CUSTOM file, and both fail cases. PASS.

## Verification evidence

- `hooks:parity` 36/0; `contracts:verify` ok (pre-existing backlink-portfolio warnings only)
- `hooks:selftest` 1455/0 (pinned vocabulary list updated for the new `output_path`)
- `skills:scan` compliant=78 failures=0
- `test:extract-template-family` PASS incl. red cases (`SECTION_SHAPE_MISMATCH`, `SECTION_FIELD_EMPTY`)
- `test:canonical-data-sources`, `test:section-required-fields`, `test:section-content-purity`, `test:nav-closure` PASS
- `tsc --strict` on both new scripts: clean (skills:typecheck's 5-file list doesn't cover dev-build-astro; not a configured check)

## Findings

- **N1** — Criterion 3 says brand assets copy "from the design-system deliverable"; implementation sources `/.spec/shared/business/brand/assets/` (A88's lane) with the deliverable's recorded path as override. The deliverable ships no binaries, so this is the only workable reading; plan documented it. Nit for the wording gap, not a defect.
- **N2** — `detectShapeKind` reaches `cards` only when every H3 unit body contains a markdown link; a `cta`/`client-gallery` section without H3+link falls to `paragraphs` → `SECTION_SHAPE_MISMATCH`. Deterministic and matches the documented writer pattern, but narrow — a conforming-but-unusual CTA would halt. Acceptable heuristic; flag for review.
- **N3** — Multi-role `content_atoms` sections project only `roles[0]` while required-field validation runs for all roles; a non-first role with `required_fields` would halt. No current composition exercises this; atom-mode sections in fixtures use role sets without required fields on later atoms.
- **N4** — Duplicate `content_mapping` across composition sections silently overwrites `entries[mapping]`. Template compositions shouldn't repeat a mapping; no guard. Minor.

## Verdict: nits
