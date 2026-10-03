# Brief R-B: repeater schemas and adapters

## 1. Goal

Represent repeaters natively end to end and restore the `pageFields` interface. Findings B-F5, B-F6, A-N1; plan notes R6 (D2 paragraph). Acceptance AC3/AC6 map and adapter parts.

## 2. Numbered acceptance criteria

- R-B.1: `scripts/generate-emdash-block-map.ts` groups contract `X[]` paths by `X` into `{ name, type: "repeater", required, items: [{ name, type, required, markdown? }] }` (no deeper nesting, matching EmDash). `blocks[].shape` is preserved as a `shape` string sub-field; a group whose sub-fields would be shape-only is omitted (hero has no `blocks` repeater). `_alt` siblings apply inside repeaters (`media_path` → `media_path_alt` sub-field); markdown flags apply to sub-field leaves in `{body, content, answer, description, text}`. The three text-only roles keep today's scalar text fields exactly (documented carve-out in the generator header: their lists come from menus/collections/code).
- R-B.2: Hero row is `{ blockType: null, pageFields: string[] (names), fields: [full defs] }`; non-hero rows keep `pageFields: null`. The committed `block-map.json`, golden test, and the five shape-rule assertions updated; `labels/en.json` + `labels/hr.json` cover repeater names and sub-field names with the coverage test extended.
- R-B.3: `kit/emdash/adapters.ts` (+ identical site copy) passes repeater arrays through with per-row `_alt` folding and camelCase translation (non-object items pass as-is); `withAlt` passes `null`/`undefined` values through instead of returning `{alt}` (A-N1). Goldens pin: 2-question FAQ → `{heading, items: [{question, answer}...]}`, 2-image gallery → `{images: [{slot, mediaPath...}]}`, prose sub-blocks round-trip with shapes.
- R-B.4: Fixture seeds define block fields with the new shapes (`items`/`images`/`blocks` repeaters via `validation.subFields`); stored values hold 2 FAQ items and 2 gallery images on the home entry; fixture `BodyProse`/`Faq`/`ClientGallery` take the contract arrays (Markdown sub-fields rendered via Markdown parsing). Seeds still pass `validateSeed` and the seed checker.
- R-B.5: `verify-emdash-seed.ts` `checkSelectOptions` descends into repeater `validation.subFields` (select sub-field with non-string options fires `SEED_OPTION_NOT_STRING`); unit test added.
- R-B.6: A round-trip test maps contract → generated map → seed-shaped stored values → adapter output for the 2-FAQ and 2-image gallery, asserting the shared contract's `component_props` keys.

## 3. Read-first list

- `plan.md` notes R6 (D2 paragraph), findings B-F5/B-F6/A-N1 (leaf folder, read-only reference)
- Landed: `scripts/generate-emdash-block-map.ts`, `kit/emdash/adapters.ts`, `test/emdash-kit/{block-map,adapters,seed}.test.ts`, fixture seeds + `src/components/blocks/*`, `.claude/skills/_shared/schemas/section-shape-contract.ts`
- Verified facts: EmDash `repeater` type stores JSON arrays, sub-fields via `validation.subFields [{slug, type, label, required?}]`, allowed sub-types string/text/url/number/integer/boolean/datetime/select/image, no nesting; `blocks` is not a reserved field slug; `text` sub-fields hold Markdown strings.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: the generator, `kit/emdash/block-map.json`, `kit/emdash/labels/{en,hr}.json`, `kit/emdash/adapters.ts` + site copy, `test/emdash-kit/{block-map,adapters}.test.ts`, `scripts/verify-emdash-seed.ts` (subFields descent only) + `test/emdash-kit/seed.test.ts` (one test), the three seed files (blockTypes + block values only), fixture `BodyProse`/`Faq`/`ClientGallery` (all under `.claude/skills/dev-build-astro/`). No prerequisites; independent of R-A/R-C. R-D lands later and owns collections flags, entry IDs, routes, Hero, and the e2e visible-content assertions for these blocks.

Row shape: `{ role, blockType: string | null, pageFields: string[] | null, fields: [{ name, type, required, markdown?, items? }] }`.

## 5. Do-not, reasons and exceptions

- Do not nest repeaters inside repeaters: EmDash forbids it. Exception: none.
- Do not change the three text-only roles' scalar fields: locked text-only scope. Exception: none.
- Do not touch Hero/Cta components, entry IDs, collections flags, routes, or the e2e spec: R-D owns them. Exception: none.
- Do not weaken the seed checker: repeater sub-fields get the same option rule. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: flat repeaters only; text-only roles frozen; R-D's files untouched; checker parity kept; mismatches come back to A.

## 6. Ordered steps

1. Rewrite generator mapping + golden + shape rules + labels (R-B.1–R-B.2), run green. (~14 files, under 48 turns.)
2. Implement adapter repeater rows + null passthrough + goldens (R-B.3), run green.
3. Update seeds, components, seed checker + test (R-B.4–R-B.5); prove `validateSeed` and the seed checker pass; add the round-trip test (R-B.6), run green, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/seed.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when R-B.1–R-B.6 hold with pasted results. Record the final repeater field inventory per role for R-D.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
