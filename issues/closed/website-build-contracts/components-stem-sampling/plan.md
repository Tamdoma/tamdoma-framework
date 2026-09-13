# Plan: components-stem-sampling

Sample component content shapes per template stem instead of per page (intake A58). Debate off; synthesized directly from brief/design.

## Decisions

- **D1 — Sampling lives in `phases/whole-skill-default` Step 4b, executed inline.** The subroutine is declared leaf-static ("does not invoke sibling subroutines through Agent") and the hook admits `phases/whole-skill-default` only when the dispatch carries no unit evidence (`validate-parallel-execution.ts` `dispatchCarriesUnitEvidence`), which is exactly the A58 remediation shape (route changed to `whole-skill-default` with representative pages in the handoff). Step 4b's "spawn `design-shape-extraction-batch` workers" text is stale relative to that contract; it is rewritten so the skill agent itself (a) computes the sample set, (b) writes the sample list, (c) runs `prep/content-shape-extraction` logic inline over the sampled pages only. `prep/compute-batch-assignments` is not edited — see Open limitation.

- **D2 — Stem key and sampling rule.** For each completed unit in `content_path/manifest.yaml`, the stem is `handoff.inputs.pages[i].pageType` joined on `contentPath` ↔ manifest `path` (normalized, basename fallback); when the join misses, fall back to the page file's frontmatter `pageType`, then to manifest `unit_type`. Rule: every `CUSTOM` page is sampled; every other stem contributes its first page in manifest order; a page with no resolvable stem is treated as its own stem (always sampled — never silently dropped). Deterministic, no judgment calls.

- **D3 — Sample list artifact.** Step 4b writes `[output_path]/_sample-list.yaml` before extraction: per entry `unit_id`, `stem`, `path`, `reason` (`custom` | `stem-representative`), plus `stem_totals` (stem → completed-page count) so downstream frequency context survives sampling. The extraction step consumes this file; it is the "prep output" of done-criterion 1.

- **D4 — `prep/content-shape-extraction.md` gets the contract note, not the algorithm.** Its `page_paths` input description and Step 1 state the batch is the stem-sampled set from `_sample-list.yaml` (one representative per stem plus every CUSTOM page); a validation bullet asserts `page_paths` derives from the sample list. The rule itself is defined once in `whole-skill-default` (DRY).

- **D5 — Verification follows the skill's fixture + verifier-script convention.** New fixture `kit/fixtures/stem-sampling/` (content manifest with three stems — e.g. two `service-page`, two `location-page`, one `product-page` — plus two `CUSTOM` pages, page files with `pageType` frontmatter, `handoff.json`, `expected.json` listing the five sampled unit_ids). New `scripts/verify-stem-sampling.ts` reimplements the documented rule and asserts the fixture yields exactly five samples. The rule is pinned in `whole-skill-default.md` as a `<!-- verifier-contract: stem-sampling ... -->` marker block (same mechanism as `kit/contracts.md:88,120`) so doc drift fails the verifier. New `package.json` script `test:stem-sampling`.

## Read-first

- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — Step 4b rewrite target
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` — input/validation contract note
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — manifest schema + `normalize_scope` vocabulary (read-only reference, not edited)
- `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` + `scripts/lib/coverage-verifier-helpers.ts` — verifier and marker conventions
- `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/shop-positive/` — fixture shape (handoff.json, content/, expected.json)
- `.claude/skills/arch-create-ia/kit/contracts.md` — `pageType` registry incl. `CUSTOM` semantics
- `.claude/hooks/validation/validate-parallel-execution.ts` — unit-evidence gate admitting `whole-skill-default`
- `issues/chart/website-run-defects/INTAKE.md` A58 (line 64, 67) — origin evidence

## Interfaces

- `handoff.inputs.pages[i]`: `{title, url, pageType, contentPath}` object form (fixtures) or string form (type names → stem falls back to manifest `unit_type`).
- `content_path/manifest.yaml` units: `unit_id`, `unit_type`, `path` (relative), `status` — write-content schema.
- `_sample-list.yaml` (new): `samples: [{unit_id, stem, path, reason}]`, `stem_totals: {stem: count}`.
- `package.json` script: `test:stem-sampling` → `bun .claude/skills/design-create-components/scripts/verify-stem-sampling.ts`.

## Checklist

| # | File | Change | Criteria |
|---|------|--------|----------|
| 1 | `subroutines/phases/whole-skill-default.md` | Rewrite Step 4b: compute sample set per D2, write `_sample-list.yaml` per D3, extract inline over sampled pages; add `verifier-contract` marker block | 1 |
| 2 | `subroutines/prep/content-shape-extraction.md` | `page_paths` description + Step 1 note + validation bullet: input is the stem-sampled set | 1 |
| 3 | `kit/fixtures/stem-sampling/` | New fixture: manifest + 7 page files (3 stems, 2 CUSTOM), handoff.json, expected.json | 2 |
| 4 | `scripts/verify-stem-sampling.ts` | New verifier: parse marker block, apply rule to fixture, assert 5 samples | 2 |
| 5 | `package.json` | Add `test:stem-sampling` | 2 |

## Verification

- `bun run test:stem-sampling` — fixture yields exactly five samples (three stem representatives + two CUSTOM).
- `bun run test:local-business-coverage && bun run test:markdown-field-coverage` — existing skill verifiers still pass.
- `bun run hooks:parity && bun run contracts:verify` — configured blocking checks.
- `bun run hooks:selftest` — hooks selftest (doc wording can be pinned; see lessons).

## Open limitation

The `prep` route (`prep/compute-batch-assignments`, still referenced by `national-brand-website`, `ecommerce-website`, `advertising-landing-page` blueprints) continues to batch all completed pages — that subroutine and the blueprints are outside this leaf's owned surface ("the two design-create-components subroutines"), and A58's "drop the batch route" was already applied to `local-business-website` only. Recorded for review; not silently expanded.

## Note for review

Brief cites `content-shape-extraction.md:124` as sampling per page; that line is the per-shape representative-sample step. Per-page sampling is a caller behavior — the plan places the rule in `whole-skill-default` (the caller) and gives `content-shape-extraction` the contract note (D4).
