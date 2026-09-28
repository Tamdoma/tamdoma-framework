# Review B: page-map

Base: `807730e90727a6c2323243255d8ee2e5d9ad4891`. Reviewed head: `6de7db8ee`.
Blind review; peer review not read. No AREA.md in diff (verified by grep), so no area-path audit
applies. No changelog files in diff; the design exclusion holds.

## What was checked

Read plan plus implementation notes, design, implementation report, and the full diff (52 files).
Verified live: shared lib, schema, writer, pairing, extractor, gate, runner, all five new fixtures
plus three migrated, all seven docs, registry, `package.json`, and the allowlist edit. Reproduced
F1 below with a real pairing run; remaining verification adopts the report's pasted evidence
(9/9 fixtures, `test:page-map`, parity 17/17, contracts ok, handoff-schema 285/285, tsc clean on
touched files), which matches the diff I inspected.

## Findings

### F1 (Fix): same-route duplicate map entries pair silently, contradicting the plan and INDEX.md

`route-pairing.ts` only throws `PAIRING_AMBIGUOUS_ROUTE` when the two claimants have different
routes (`claimed !== entry.route`). Brief A1, derived from plan D6, requires "two entries claiming
one data file throws `PAIRING_AMBIGUOUS_ROUTE`" with no same-route exception, and the shipped
`INDEX.md` states "Two map entries claiming the same data file halt `PAIRING_AMBIGUOUS_ROUTE`".
Reproduction (tmp project, since removed): two identical `/about` entries claiming
`src/data/pages/about.json` paired without halting (`NO HALT, paired: /about.html`). An exact
duplicate indicates a producer-side double record; silently accepting it hides an assembly bug the
fail-closed design should surface. Cites brief criterion 3. Repair: drop the `claimed !==
entry.route` condition so any double claim halts (one line, no doc change needed).

### N1 (Nit): gate accepts `route: ""`, every other validator rejects it

`verify-page-map.js` `validateEntries` requires `route` to be a string but not non-empty, while the
JSON schema (`minLength: 1`), the shared `readPageMap`, and the writer all require non-empty. Impact
is nil in practice (the writer cannot produce it, and pairing halts `MANIFEST_SHAPE_MISMATCH` on
read), so this is consistency-only. Reason for the Nit: four validators should agree exactly, since
D4 parity is already a maintained contract.

## Non-findings (checked, compliant)

- Normalization parity across shared lib and gate verified line by line, including the D4
  index-strip clarification; writer correctly does no normalization.
- D8 skip applies globally with recursion unchanged (X5 shape proves the literal is above the prose
  floor, so the pass is meaningful); D9 is slug-scoped with the kit JSON as single source and
  non-archetype behavior byte-identical by construction.
- Each new case lives in its named fixture; migrated fixtures keep `expected.json` semantics;
  `halt-missing-page-map` proves the named halt; no `composition-maps` residue anywhere under render
  fixtures or scripts.
- Gate self-test uses `mkdtempSync` with cleanup; the `page-map-` tmp prefix derives from the script
  name per the cited lesson, not the leaf.
- Docs cite landed codes/paths only; finalize step renumber has no inbound references (grepped);
  repair-unit paragraph untouched as planned.
- Ponytail: no new dependencies, no unrequested abstraction, deletions complete
  (`customMapRoute`, `templateMapsContainSlug`, `finalSegmentMatch`, `HOME_SLUGS` gone).

## Verdict

`fix` — one plan-contradicting behavior (F1) plus one consistency nit (N1).
