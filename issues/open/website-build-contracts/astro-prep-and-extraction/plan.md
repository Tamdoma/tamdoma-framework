# Plan: astro-prep-and-extraction

Debate off (`debate: 'no'`); synthesized directly from brief, design, and live surfaces.

## Decisions

- **D1 — New `subroutines/prep/shared-data-prepass.md`.** Owns the single-writer pre-pass currently inline in `phases/content-extraction.md`: navigation extraction (Step 2.5), parity (Step 1.6), derived canonical datasets (Step 2.6), meta-lookup (Step 2.7), and additionally writes `src/data/shared/site-chrome.json` (header, footer, logo, contact chrome) built from `navigation.json` plus the business profile/brand lane. Frontmatter declares inputs (`output_path`, `composition_maps_path`, `ia_path`, `meta_mapping_path`, `design_system_path`) and outputs (`navigation_json_path`, `site_chrome_json_path`, shared dataset paths). `content-extraction.md` keeps a read-only existence check on the prepass outputs and loses the producing steps; page workers remain forbidden from rewriting shared artifacts.

- **D2 — Blueprint wiring via `route:`, not a `subroutines:` list.** `handoff.subroutines` is removed and `--subroutines` throws; the hook-resolved mechanism is the phase's `route:` key resolved by `inject-context.ts` against the skill's `routes:` map. Add a `data-extraction` route to dev-build-astro SKILL.md listing `[phases/environment-check, prep/shared-data-prepass, prep/compute-content-batch-assignments, finalize/content-extraction-finalize]`, and set `route: data-extraction` on every blueprint phase with `skill: dev-build-astro` + `scope: data-extraction` (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md` if present, plus the `_template.md` example). Add a SKILL.md local-planning block for `handoff.scope: data-extraction` mirroring the existing `page-assembly` block; the batch step between prep and finalize is `dev-extract-batch` worker spawns plus one `extract-template-family.ts` run per template family.

- **D3 — `scripts/extract-template-family.ts` (new, bun-run TypeScript per the brief's explicit path).** Deterministic per-family extraction: reads `composition_maps_path/templates/[type].json` and each family page's writer deliverable, applies the existing deterministic rules verbatim — section markers (`_shared/constants/section-markers.json`), metadata boundary (`_shared/constants/metadata-boundary.json`), `content_mapping` resolution, shape projection against `_shared/schemas/section-shape-contract.ts` (importable TS), composition-override merge (props/images), required-field validation, meta-lookup override — and writes `src/data/<family>/<slug>.{ts,json}` for every page of the family. CLI takes `--family`, `--composition`, `--writer`, `--out`, optional `--meta-lookup`; non-conforming writer files exit non-zero with the same HALT codes the phase doc uses. No agent judgment inside the script.

- **D4 — `compute-content-batch-assignments.md` rewrite.** Drop the `navigation.json` HALT phase gate; the prepass outputs become consumed inputs. Step 1 classifies pages into `custom` (agent extraction), `family` (script extraction, grouped by template type), `secondary`. `_content-batch-assignments.yaml` gains a `script_families` section (family → page slugs, the script's work list) while agent `batches` contain only CUSTOM pages plus one `review` unit per family (representative review stays agent work). `manifest.yaml` `units:` covers agent units only.

- **D5 — Brand assets in `media-asset-integration.md`.** New step copies logo, favicon, and og image from `/.spec/shared/business/brand/assets/` into `public/images/brand/`; when the design-system deliverable records an explicit logo path, that path wins. `site-chrome.json` (written by the prepass) carries the public logo path; `content-extraction.md` reads the logo from `site-chrome.json` instead of the hardcoded `/images/logo.svg` literals, which move to the prepass doc. Path declared at prepass, bytes copied at finalize — consistent ordering.

- **D6 — `compute-batch-assignments.md` output lane.** Step 4 writes to the named validate-spec-path lane `/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/_batch-assignments.yaml` (the `unit-specs/_batch-assignments.yaml` pattern exists in both workspace and root forms). Frontmatter `outputs.batch_assignments_path` names the lane. No consumer change needed here: `make-batch-handoffs.sh` takes the path as an argument, and `dev-assemble-batch` wiring is owned by the merged batch-skills leaf.

- **D7 — SKILL.md updates.** `routes:` entry, subroutine table row, `context_loading.targets.subroutines` entry (`libraries: []` like the other prep entries), the `scope: data-extraction` local-planning block, and the `parallel_notes` 5.1b line updated to name the prepass.

- **D8 — Fixture + verification.** New `test/extract-template-family-fixtures/` (three families + one CUSTOM page) with a `verify-extract-template-family-fixtures` runner following the skill's existing `verify-*-fixtures` convention, plus a `test:extract-template-family` package.json script. The fixture asserts one script extraction per family and agent units limited to the CUSTOM page plus per-family review units.

## Notes for review (brief/intake wording gaps, resolved)

- Criterion 3 says brand assets come "from the design-system deliverable"; that deliverable contains only `design-system.md` + `tokens.yaml`, no binaries. Resolved to the `/.spec/shared/business/brand/assets/` lane (A88's own source, and the documented `brand/assets/` convention), with the deliverable's recorded logo path as override.
- A92 assigns `site-chrome.json` to `phases/page-assembly-prep`; the brief assigns it to `prep/shared-data-prepass`. Brief wins — it is this leaf's contract.
- Criterion 5's "one agent unit" reads as one agent *extraction* unit (the CUSTOM page); per-family representatives are `review` units, not extraction units. The fixture asserts both counts explicitly.
- A72 says "every split blueprint"; applied to every phase with `skill: dev-build-astro` + `scope: data-extraction`. Satellite-network's `per-site-build` uses a different scope and is untouched.

## Read-first

- `issues/open/website-build-contracts/astro-prep-and-extraction/brief.md`, `design.md`
- `.claude/skills/dev-build-astro/SKILL.md` — routes map, scope blocks, subroutine table, context_loading
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Steps 2.5/1.6/2.6/2.7 to extract
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`
- `.claude/skills/dev-build-astro/kit/contracts.md` — parser registry, key derivation
- `.claude/skills/_shared/schemas/section-shape-contract.ts`, `_shared/constants/section-markers.json`, `_shared/constants/metadata-boundary.json`
- `.claude/hooks/validation/validate-spec-path.ts` — `unit-specs/_batch-assignments.yaml` lane
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`, `_shared/scripts/inject-context.ts`
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`, `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/_shared/business-data-discovery.md` — brand/assets convention
- `learnings/LESSONS.md`

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `subroutines/prep/shared-data-prepass.md` (new) | 1 |
| 2 | `subroutines/phases/content-extraction.md` (remove moved steps, consume prepass outputs, logo from site-chrome) | 1, 3 |
| 3 | `scripts/extract-template-family.ts` + `test/extract-template-family-fixtures/` + verify runner + package.json script | 2, 5 |
| 4 | `subroutines/prep/compute-content-batch-assignments.md` (drop HALT, family/CUSTOM/review partitioning, `script_families`) | 1, 2, 5 |
| 5 | `subroutines/phases/media-asset-integration.md` (brand asset copy step) | 3 |
| 6 | `subroutines/prep/compute-batch-assignments.md` (unit-specs lane output) | 4 |
| 7 | `SKILL.md` (route, table row, context_loading, scope block, parallel_notes) | 1, 2 |
| 8 | Blueprint phase `route: data-extraction` + prepass mention in phase prose | 1 |

## Verification

- `bun run hooks:parity && bun run contracts:verify` (configured `checks.test`, blocking)
- `bun run skills:scan` — validates new subroutine frontmatter and route entries
- `bun run test:extract-template-family` — fixture: three families + one CUSTOM yields three script extractions, one agent extraction unit, three review units
- Existing dev-build-astro fixture tests pass: `test:canonical-data-sources`, `test:section-required-fields`, `test:section-content-purity`, `test:nav-closure`

## Open limitation

The script only handles writer files conforming to section markers and the shape contract. A non-conforming family page exits non-zero; that page must be re-routed to an agent unit — the assignments format supports this but the re-route is a manual/operator step, not automatic.
