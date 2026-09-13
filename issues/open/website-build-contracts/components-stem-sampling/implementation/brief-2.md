# Brief 2: stem-sampling fixture + verifier

## 1. Goal

Implement plan D5: a fixture site (three stems + two CUSTOM pages) and `scripts/verify-stem-sampling.ts` that parses the marker block landed by brief-1 and asserts the fixture yields exactly five samples.

## 2. Acceptance criteria

1. `bun run test:stem-sampling` exits 0 and prints the five sampled unit_ids.
2. The verifier fails when the `<!-- verifier-contract: stem-sampling -->` marker is absent from `whole-skill-default.md` (doc-drift guard).
3. The verifier applies the rule from the marker block: stem = `handoff_pageType` → `frontmatter_pageType` → `manifest_unit_type`; every `custom_token` page sampled; otherwise first completed page per stem in manifest order; unstemmed page is its own stem.
4. Fixture covers the frontmatter fallback: `about.md` is absent from `handoff.inputs.pages` and still sampled via frontmatter `pageType: CUSTOM`.
5. A `status: pending` manifest unit is excluded from the sample.

## 3. Read-first

- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — the marker block brief-1 landed (parse it, don't hardcode the rule)
- `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` — verifier structure to copy (marker locate, fixture loop, assert helpers)
- `.claude/skills/design-create-components/scripts/lib/coverage-verifier-helpers.ts` — `readJson`, `assertArrayEquals`
- `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/shop-positive/` — fixture shape (handoff.json, content/*.md with `pageType` frontmatter, expected.json, README.md convention from `ecommerce-coverage/README.md`)
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — manifest unit schema (`unit_id`, `unit_type`, `path`, `status`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New files:

- `kit/fixtures/stem-sampling/README.md` — one paragraph + run line, matching `ecommerce-coverage/README.md` style.
- `kit/fixtures/stem-sampling/handoff.json` — `inputs.pages` objects `{title, url, pageType, contentPath}` for six of the seven complete pages (omit `about`), `inputs.content_path: "content"`, `outputs.output_path: "out"`.
- `kit/fixtures/stem-sampling/content/manifest.yaml` — units: `homepage`(core-homepage), `about`(core-about), `service-a`/`service-b`(service-page), `location-a`/`location-b`(location-page), `product-a`(product-page), all `status: complete`, `path: <unit_id>.md`; plus `draft`(service-page, `status: pending`).
- `kit/fixtures/stem-sampling/content/{homepage,about,service-a,service-b,location-a,location-b,product-a,draft}.md` — minimal frontmatter `title`, `slug`, `pageType` (CUSTOM, CUSTOM, SERVICE, SERVICE, LOCATION, LOCATION, PRODUCT, SERVICE) + one `<!-- section: x -->` line each.
- `kit/fixtures/stem-sampling/expected.json` — `{"sampled_unit_ids": ["homepage", "about", "service-a", "location-a", "product-a"]}` (manifest order).
- `scripts/verify-stem-sampling.ts` — strict-typed TS (no `any`; `js-yaml` is a root dependency, `import { load } from "js-yaml"`). Steps: read `whole-skill-default.md`, locate marker, `load()` the following fenced yaml block; read fixture `manifest.yaml` + `handoff.json`; for each `status: complete` unit resolve stem per `stem_order` (handoff join on normalized `contentPath`/`path` with basename fallback → frontmatter `pageType` via `load()` on the `---` block → `unit_type`); compute samples per `representative`/`custom_token`/`unstemmed`; `assertArrayEquals` against `expected.json`; print sampled ids. Resolve repo root from `import.meta.dir` like the sibling verifiers.
- `package.json` — add `"test:stem-sampling": "bun .claude/skills/design-create-components/scripts/verify-stem-sampling.ts"` next to `test:local-business-coverage`.

## 5. Do-not

- Do NOT hardcode the sampling rule independent of the marker block — the verifier must consume the doc contract so drift fails.
- Do NOT edit `whole-skill-default.md` or `content-shape-extraction.md` — brief-1 owns them; if the marker block is missing or malformed, return a mismatch with evidence.
- Do NOT add the script to `framework:verify:core` or other suites — only the standalone `test:stem-sampling` script.
- Do NOT create a `shape-manifests/` output or run the skill — the verifier simulates sampling only.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: new files only under `kit/fixtures/stem-sampling/` + `scripts/verify-stem-sampling.ts` + one package.json line; doc files are read-only inputs.

## 6. Ordered steps

1. Read `whole-skill-default.md` Step 4b and confirm the marker block exists verbatim; if not, return mismatch. (criterion 2)
2. Write the fixture files. (criteria 4, 5)
3. Write `verify-stem-sampling.ts`. First run it against the fixture expecting green; then temporarily rename the marker in a scratch copy or point the script at a marker-less copy to confirm it fails — demonstrate red, restore, green. (criteria 1–3)
4. Add the package.json script; run `bun run test:stem-sampling`. (criterion 1)
5. Run the section-7 command. (checks green)

Advisory size: ~12 files (mostly tiny fixture files), under 20 turns.

## 7. Commands

```bash
bun run test:stem-sampling
: "7e0db16e3d501d2f493365f4a9cc1902b9c21cc5" && bun run hooks:parity && bun run contracts:verify
```

(AKROGON_BASE is `7e0db16e3d501d2f493365f4a9cc1902b9c21cc5`; export it if needed.)

## 8. Done-when, evidence and report

`bun run test:stem-sampling` green with five ids printed; red-then-green evidence for the marker-absent case; section-7 output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
