# Leaf review B: capture-inputs-stamped

Slot B, 2026-11-20. Disagreements only. Short paths: `F` = `.claude/hooks/tests/fixtures/client-voice-spine`, `CW` = `F/scripts/capture-website.ts`.

## Disagreements

### D1. Criterion 1's rewrite-mode clause needs an export the design does not allow

- Evidence: "rewrite mode for the rewrite case's selected units" means the units at `REWRITE_ROUTES`. That constant is private (`CW:159`), and the driver resolves it to unit ids only from a live consumer manifest (`rewriteUnitIds`, `CW:733-740`). design.md Leaf architecture, the `capture-website.ts` bullet, allows "one new export of the case names".
- Consequence: the test must hard-code `/services/sports-injury/` and `/locations/summit/`, which the Standing design line "never keeps a hand-copied case list" is there to prevent.
- Change: in that design bullet, replace "one new export of the case names that go through `prepHandoff`" with "two new exports: the case names that go through `prepHandoff`, and `REWRITE_ROUTES`".

### D2. Criterion 1: "On the base commit the same run exits 1" cannot be observed as written

- Evidence: the test reads a case-list export that does not exist on the base commit (`CW:112-116`, none exported). Run on base, it fails at import, not with `PAGE_PLAN_UNSTAMPED`.
- Change in brief.md criterion 1: "With the export and the test in place and the input files still as on the base commit, the same run exits 1 with `PAGE_PLAN_UNSTAMPED`. Proof: the leaf's own test, red before the input change and green at head."

### D3. Criterion 4 claims more recorded values than the recording holds

- Evidence: recorded happy specs hold `page_title` and `has_child_pages` only on the two custom-page units (`services.yaml:79-80`, `new-patients.yaml:60-61` under `F/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/`). The other four specs have neither key. Under 2a, Step 4 prints `has_child_pages: true` for homepage, and no recorded value exists to equal.
- Consequence: a checker reading "equal each recorded spec's values" for all five keys on all six specs finds four specs it cannot compare.
- Change in brief.md criterion 4: "Step 4's `unit_id`, `unit_type` and `output_relpath` equal each recorded spec's values, and its `page_title` and `has_child_pages` equal them on the specs that hold those keys".

### D4. readiness.yaml: criteria 1 and 5 rest on a key part named only in a proof's `limits`

- Evidence: proof 1 `limits` says "rewrite-owned wireframes were not built at charting (the prototype widened the shared service stem instead)". Criteria 1 (rewrite) and 5 rest on two existing behaviours: the wireframe reader accepts a set with one service stem, three routes and three page briefs, and a page brief replaces the stem brief's sources (`_shared/libraries/wireframe/wireframe.ts` `readPages`, `sectionBriefs`). The shapes audit refuses a key part that rests only on `limits`.
- I ran that observation today in scratchpad (free, offline, discarded). Set: a copy of the shared wireframes minus the services and new-patients stems, three routes on the service stem brief and its section-source map, and two page briefs made from the sports-injury page brief with the slug replaced.
  - `read-wireframes.ts --route <r>` exits 0 for all six rewrite routes.
  - `carry-wireframe-briefs.ts` over a copy of the recorded rewrite specs exits 0 in create mode and with `sports-injury summit` as selected units, using a stamped six-route plan (4a shape) and a Quick Reference meta-mapping.
  - Each carried service spec cites only its own record: `pelvic-floor.yaml` holds `services/pelvic-floor.md` three times and no other service record, and the same holds for `post-surgical-rehab` and `sports-injury`.
- Change: add this run as a proof entry in readiness.yaml (identity slot B, framework `23039a695`, bun 1.4.5), and drop the "were not built" clause from proof 1 `limits`.

### D5. Wrong fact in design.md, `capture-website.ts` bullet

- Evidence: `PREP_ONLY_CASES` is `['happy', 'stop', 'neutral', 'no-voc', 'no-voc-approved']` (`CW:114`). It already holds `happy`.
- Change: "(today `happy`, `rewrite` and `PREP_ONLY_CASES`, none exported)" becomes "(today `PREP_ONLY_CASES` plus `rewrite`, none exported)".

## Checked, no disagreement

- `INPUTS_REL` is exported (`CW:137`), as the design says.
- No other importer of `capture-website.ts` reads `prepHandoff` or the input paths: `capture-failure-layouts.test.ts`, `capture-ecommerce.test.ts` and `ia-spine/scripts/capture-wireframes.ts` (which imports only `handoffFilesFrom`). `capture-local.ts` is named in the design.
- No other test reads `website/inputs/ia/ia.md` besides `map-unit-types.test.ts`.
