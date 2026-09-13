# Review B: components-stem-sampling

Base: 7e0db16e3d501d2f493365f4a9cc1902b9c21cc5
Reviewed head: df6e1871 (feat(components-stem-sampling): sample content shapes per template stem)

## Verification evidence

- `bun run test:stem-sampling` → pass, prints five ids (homepage, about, service-a, location-a, product-a)
- `bun run test:local-business-coverage`, `bun run test:markdown-field-coverage` → pass
- `bun run hooks:parity` → 36/0; `bun run contracts:verify` → ok (pre-existing backlink-portfolio warnings); `bun run hooks:selftest` → 1507/0
- Marker block verified verbatim in `whole-skill-default.md` Step 4b; verifier fails closed when marker absent (red/green shown by worker)

## Findings

### Fix

- **F1 — `content-shape-extraction.md` asserts the sample-list contract unconditionally, but it is false on the live `prep` route.** The frontmatter description, Input table, Step 1 note, and new validation bullet all state `page_paths` "is the stem-sampled set from `_sample-list.yaml`". On the `prep` route — still dispatched by `national-brand-website.md:96`, `ecommerce-website.md:95`, `advertising-landing-page.md:80` — `prep/compute-batch-assignments` batches all completed pages, no `_sample-list.yaml` is ever written, and `design-shape-extraction-batch` workers receive every page. The injected subroutine body is the worker's instruction set; its validation checklist now contains an unsatisfiable item on that route. Repair: qualify the four spots to the whole-skill-default path (e.g. "when produced by `phases/whole-skill-default` Step 4b, `page_paths` is the stem-sampled set from `_sample-list.yaml`"), keeping the unconditional form only where the sample list exists. Done-criterion 1 evidence: the criterion is only met where the sample list is produced and consumed; the doc currently claims it everywhere.

### Nits

- **N1 — Fixture negative cases are non-binding.** `draft` (status pending) resolves stem `SERVICE` via frontmatter, which collides with service-a's stem, so it would be excluded even if the verifier dropped the `status !== "complete"` filter. `about` would still be sampled via unique `unit_type` if its frontmatter `pageType` were absent. Both edge cases execute but cannot fail. Giving `draft` a unique stem (e.g. `unit_type: legal-page`, no frontmatter `pageType`) would make the exclusion binding.
- **N2 — `unstemmed: own-stem` is unreachable.** `manifest_unit_type` is the last `stem_order` entry and always resolves, so no unit can be stemless; the rule is dead in both doc and verifier. Harmless as documented fallback.
- **N3 — `test:stem-sampling` is not wired into `framework:verify:core`.** Sibling verifiers (`test:local-business-coverage`, `test:markdown-field-coverage`) are; without it the marker-drift guard never runs in the umbrella suite. Brief scoped it out, so recorded as Nit.

## Verdict

fix — F1 is a false contract statement on a live dispatch route; repair is a scoped wording change in one owned file.
