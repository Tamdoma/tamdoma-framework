# page-data-design, merged notes (A, B, C)

Sources: page-data-design-A.md, -B.md, -C.md (2026-11-22). Tags name the seats that wrote the line.

## Measurements

- Main's `extract-template-family.ts` on Buffalo writer pages and compositions in a temp folder: 5 of 10 families pass, 82 of 123 members, 29 pages in 0.17 s (B M1); 130 ms for 6 pages (C).
- Halts are `SECTION_FIELD_EMPTY ... shown:items|steps` (B M2, C). First cause: `applyRoleProjection` case `child-listing` reads `tableRows` only, the writer wrote a linked list (B M3, C). Second cause: the shown rule differs, main `section-contract.js` `blankShownCovered` vs Buffalo `bodyCovered` (B M2).
- A binding binds five props (`heading`, `intro`, `items`, `groups`, `outro`) to one bare ref; nothing says which writer unit feeds which prop (B M4).
- Text parity with Buffalo `_approved` on `service-location`: 476 of 522 sections hold at least 95 percent of approved words; heroes 58 to 71 percent because approved data holds composition labels `ctaText`, `secondaryCtaText`, `formTitle`, `submitLabel` (B M5).
- Script output lacks `meta`, `route`, `slug`, `pageType` (B M6) and writes typed fields plus `entry.blocks`, repeating 122 of 522 sections (B M8; C `mergeProjectedGroup`). Approved block keys include `items`, `ordered`, `attribution`; `toBlock` reads only `heading`, `content`, `shape` (B M9, C).
- The script stops at the first misfit (B M10). Buffalo files changed during the run, so fixtures need a named commit (B M11).
- The composition spine (`.claude/hooks/tests/composition-spine.test.ts`) replays a recorded `dev-extract-batch` run as stage 6 and a recorded `dev-assemble-batch` run as stage 10 over stage 6's output, builds a fixture Astro site (stage 11) and runs render coverage (stage 12) (A, inspected 2026-11-22).

## Q1 Shape

- (c) one schema module, extractor writes through it, reader parses through it (A, B, C). Built as typed props declared by the composition binding, a closed set of prop kinds (heading, lead prose, collection, ordered steps, trailing prose, links, quote), prose as one typed prop, no `blocks[]` beside typed props for the same unit (B). Variant: typed fields plus `blocks[]` only for unclaimed prose with a closed key set, reader throws on unknown keys (C). Unknown key fails the extractor (A).
- (a) rejected: three key lists drift (B), mixed sections need intro/outro props (C). (b) rejected: components need typed collections, free block keys dropped content (B, C). (d) rejected: two homes plus a check, the #826 lock rules it out (A, B, C).
- Pitfalls: a collection prop accepting list, table and H3 guesses on mixed sections, removed by a halt naming the section when two forms are present (B); hero literal CTA plus writer CTA (#806 Amherst), removed by one home per prop: literal in the composition or bound to a writer ref, never both (C, B U4); agent-JSON fixtures, removed by regenerating with the script (A, B, C).

## Q2 Where

- (a) prebuild, gitignored, nothing stored (A, C): removes #823 and noisy diffs; C notes EmDash and route-pairing read files from disk, so the generated files are on disk but gitignored.
- (b) script rewrites `src/data` family folders in full as the first step of every framework build, files stay committed so the site builds alone (B): a handed-over site must build without `.spec/` and `.claude/`; EmDash readers read data files.
- Differ: committed (B) vs gitignored (A, C). Pitfalls: a phase calling `npm run build` directly builds on old data, removed by one build entry command (derive, then build) every phase and gate calls (B); removed members' files stay, removed by clearing the family folder before writing (B); `image-prop-wiring` and media integration mutate `src/data` after extraction and would be overwritten, removed by folding their lookup into the derivation pass (C).

## Q3 Custom pages

- (a) same script (A, B, C), as a second leaf after family pages (B). The script already holds `resolveSharedSourceSlices` and imports `n1-source.js`; only `main()` restricts to `template-composition-v1` (C). Buffalo: 6 `composition-v1` pages, 2 legal, 3 status (C).
- Pitfalls: `mediaSource` galleries and offer runs (`--landing-census`) need handling before `dev-extract-batch` is deleted (C); a split no rule covers is stated in the binding with a ref fragment (`parseRef`), never by an agent (B).

## Q4 Misfit

- (a) build always, plus (b) the same script in a no-write check mode at the end of review and rewrite, once compositions exist (A, B, C). Every misfit of every page in one run with file and line (B). Distinct codes: copy shape vs binding count drift routed to the composer (C). Hook point: `check-review-edit.ts`, which write-review-copy already runs (C).
- Pitfall: the shown rule differs between repos (B U2), tied to #805.

## Q5 Status pages

- (a) same script, `STATUS_COPY` seeding for writer-backed routes deleted (A, B, C). Status pages have no composition, so a fixed framework binding for the status archetype is needed (B). Routes with no writer unit (`/404`, offer receipts): keep the constant (C) vs halt naming the missing unit (B, notes `/404` unchecked).

## Q6 Removals

- Delete (A, B, C): `approved-page-data.js`, `verify-approved-page-data-fixtures.ts`, the save in `finalize/coverage.md`, "Selected-page rewrite" steps 3-5, family units in `compute-content-batch-assignments.md`, extraction manifest and its outcome records, `dev-extract-batch` producer routing in `finished-site-review.md`, agent-output checks in `check-extracted-entries.js`, the `dev-extract-batch` skill once custom pages move (B, C).
- Repoint (A, B, C): `page-assembly.md` import, `render-paragraph-coverage` `route-pairing.ts` and `INDEX.md`, EmDash `build-seed.ts`, `lib/route-families.ts`, `fill-local.ts`, `convert.md`, `test/offer-privacy/run-fixtures.ts`.
- Keep `unit-outcomes.ts` and `batch-lane.ts` for writer units (B, C).
- Findings owner afterwards: writer or composer, a wrong script result goes to the framework (B, C).

## Q7 Proof

- Committed Buffalo snapshot at a named commit (A, B, C): three families including the two that halt today (B) vs about 15 pages, one per family plus custom, legal and status (C). Assertions: every bound writer text unit appears once in data (no drop, no repeat), oracle the writer page (B); render coverage on a fixture build (A, B, C); a one-off diff against `_approved` as a report, not a gate (B, C).
- Rejected: byte equality with `_approved` (B, C), paid review (A, B, C), rendering Buffalo's own site (B).

## Questions not asked by the fork

- U1 unit-to-prop rule when one bare ref feeds several props (B). U2 canonical shown rule (B). U3 who supplies `route`, `slug`, `pageType`, `meta` (B). U4 home of hero and form labels (B, C). U5 family key (B). Image lookup folded into derivation (C). Offer and Mode B builds (C). Which gates become redundant (C).
