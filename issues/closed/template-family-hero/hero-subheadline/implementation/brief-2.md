# Implementation brief-2: pass-three split plus verify wiring

## 1. Goal

Finish `pass-three-families` so one hero shows the two-paragraph split and the other three show the single-paragraph shape, then wire the runner into `framework:verify:core`. Plan decisions D4 (pass-three part), D5, D7, D8 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/template-family-hero/hero-subheadline/plan.md`. Brief-1 (hero split, `fail-shape-mismatch` eyebrow, `fail-hero-no-subheadline`) has landed.

## 2. Numbered acceptance criteria

1. `pass-three-families/compositions/service.json`, `location.json`, and `industry.json` hero sections each carry `"props": { "eyebrow": "Acme Home Services" }` and no `subheadline` prop.
2. `pass-three-families/writer/service-pages/plumbing.md` hero is exactly two paragraphs separated by one blank line: `Fast, licensed plumbing for Harrison homes and businesses.` then `Same-week appointments across Harrison and nearby towns.`
3. `expected/src/data/services/plumbing.json` hero is `subheadline` para 1, `body` para 2, `blocks` one para-2 `{ content, shape: "body-prose" }` block, plus `"eyebrow": "Acme Home Services"` and unchanged `heading`.
4. `expected/src/data/services/electrical.json`, `expected/src/data/locations/harrison.json`, and `expected/src/data/industries/restaurants.json` heroes are each `subheadline` the existing single paragraph, `body: ""`, `blocks: []`, plus the eyebrow and unchanged `heading`.
5. All non-hero sections in the four expected files are byte-identical to base; regenerate hero entries only, do not reformat or reorder other keys.
6. `package.json` `framework:verify:core` contains `bun run test:extract-template-family` immediately after `bun run test:section-traceability` and before `bun run integrations:verify`; the `test:extract-template-family` script entry is unchanged.
7. `bun run test:extract-template-family` prints `[PASS]` for `fail-field-empty`, `fail-hero-no-subheadline`, `fail-shape-mismatch`, `pass-three-families`, then `[PASS] extract-template-family fixtures verified`.
8. No edits to `section-shape-contract.ts`, `extract-template-family.ts` outside brief-1, `fail-field-empty/`, `fail-shape-mismatch/`, or `fail-hero-no-subheadline/`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/template-family-hero/hero-subheadline/plan.md` (D4, D5, D7, D8 — binding)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/service.json` (hero edit pattern; brief-1 already applied the same shape to `fail-shape-mismatch`)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/writer/service-pages/plumbing.md` (single-paragraph hero to extend)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/plumbing.json` (hero entry to rewrite)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`case 'hero'` as landed by brief-1 — read, do not edit)
- `package.json` (`framework:verify:core` insertion anchor at `test:section-traceability`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Three composition files: add `props` to the order-1 hero section only; other sections untouched.
- `writer/service-pages/plumbing.md`: insert one blank line plus the second sentence inside the hero section, between the existing paragraph and the next section marker. No other writer file changes.
- Four expected files: rewrite only the top-level `hero` object per criteria 3-4. Hero object key order follows the extractor: `sectionId`, `parseStatus`, `component`, `blocks`, `heading`, `subheadline`, `body`, `eyebrow`. The safest path is to run the extractor once per family into a temp dir and copy the produced `hero` objects verbatim after eyeballing the split, leaving every other top-level key untouched.
- `package.json`: insert `&& bun run test:extract-template-family` once in the `framework:verify:core` chain at the criterion-6 anchor.
- Brief-1 output in the worktree: hero split landed, `fail-shape-mismatch` and `fail-hero-no-subheadline` pass; do not re-verify their internals, only the full-runner green in criterion 7.

## 5. Do-not, reasons and exceptions

- Do not edit `extract-template-family.ts`, `section-shape-contract.ts`, or any negative fixture — brief-1 owns or freezes them; exception: revised brief from B.
- Do not add a `subheadline` composition prop anywhere — the negative case must halt on a missing writer paragraph per D4; exception: revised brief.
- Do not reformat, reorder, or touch non-hero expected sections — criterion 5 requires them byte-identical; exception: revised brief.
- Do not change the `test:extract-template-family` script entry or any other `package.json` script — only the `framework:verify:core` chain gains one segment; exception: revised brief.
- Do not weaken goldens to match buggy output — if the split looks wrong, return a mismatch with the produced versus expected hero JSON; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: brief-1's code stays the single writer of projection behavior; goldens prove the split instead of hiding it; the verify chain gains exactly one segment.

## 6. Ordered steps

1. Confirm the brief-1 baseline: `bun run test:extract-template-family` shows three `[PASS]` lines then a `pass-three-families` hero-field failure. Paste output (red for this brief).
2. Edit the three `pass-three-families` compositions per criterion 1 and `writer/service-pages/plumbing.md` per criterion 2.
3. Run the extractor per family into a temp out dir (with `--meta-lookup` for the services run per the pass-three `fixture.json`), inspect each produced `hero` object for the criterion-3/4 shape, then copy those hero objects into the four expected files, leaving non-hero keys untouched per criterion 5.
4. Edit `package.json` per criterion 6.
5. Run `bun run test:extract-template-family`; expect all four `[PASS]` lines plus the verified line per criterion 7. Paste output. Grep the four expected files for non-hero drift against base if available.
6. Run the §7 changed-test command.

Advisory size: about 9 files and under 40 turns.

## 7. Commands

Changed tests: `AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

Criterion checks: `bun run test:extract-template-family`.

## 8. Done-when, evidence and report

Criteria 1-8 verified; red output from step 1 and green output from step 5 pasted; changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
