# Review A: heading-only-ref

Base: e429308afb. Reviewed head: d3ea4ee1b0. Diff: 4 commits, 10 files
(3 new test files, 4 product files, 3 instruction files).

## Evidence

- `akrogon verify` receipt on d3ea4ee1b0: green (report.md, lane run).
- `check final-resolver: 0 implementation/check-final-resolver-1793874369701-3684634.log`
  — 17 pass across the three criterion test files on the reviewed head.
- `check final-extract-golden: 0 implementation/check-final-extract-golden-1793874375268-3685014.log`
  — `bun run test:extract-template-family`, all fixtures pass, no golden
  drift from the `process-steps` heading gate.
- `check wave1-u1-resolver / wave1-u3-instructions / wave2-u2-extraction`:
  all exit 0 on pre-rebase heads; rerun green post-rebase.

## Judgment

- Diff stays inside the leaf's owned surfaces: `checkBinding`'s N:1
  region only in `candidate-binding.js` (template-anchor-ids regions and
  the contracts.md Fragment paragraph untouched); `synthesize`/
  `auditCoverage` untouched per D9.
- `parseRef` returns `{source, frag, headingOnly: true}` only for the
  `@heading` form; every other form returns the identical two-field
  object, so the five other `parseRef` consumers in
  `candidate-binding.js` (`source`-only uses at 610/644/663/1037) and
  `section-contract.js` are unaffected. Only two non-test files import
  the shared resolver; the renderers' `parseReference` is unrelated code.
- D2 matches the locked design: headingOnly resolves only a unique
  heading-kind `exact` match, returns `missing` for zero/non-heading/
  duplicate — never an empty claim, no container expansion, no row parts.
- D3: dangling headingOnly refs keep the existing shared→`n1-unresolved`/
  unshared→`unresolved-ref` split; `uniqueHeadingMatch` covers any level.
- D4/D5: field heading units have `field-<key>` localId and no slug
  (avoids the duplicate-slug collision with the same-text block heading);
  the remap keeps `@heading` so a non-heading `field-K` still dangles;
  `frag` nullability inside the headingOnly branch is impossible
  (headingOnly is only set on the `#` branch).
- D6: `headingWanted` gates on bound or shown `heading`; golden
  `pass-three-families` passes, confirming no stray emission.
- Tests sit at the real boundary (resolver/checker direct, real
  extraction + coverage + entry check on a tmpdir fixture, Gate-12/13
  CLI). Red shown at planning: natural reds plus five violation runs
  (E1/E3/E4/E5/E6). Test files unchanged since planning; no
  `Test-Change:` trailer needed (new files only, recorded at the move).
- Report matches: planned tests run through plan-named commands, proof
  results on the committed head, refresh recorded.

## Findings

### Nits

- N1: `candidate-binding.js` JSDoc shape sketch (lines 29–30) still lists
  only `<source>[#<unit-or-h3-slug>]` and doesn't show the `@heading`
  form. Deferred: it's a loose internal sketch, not the normative
  grammar; contracts.md (shape line, props bullet, rule 21) and both
  subroutines carry the form. Promoting evidence: a reader misreading
  that sketch into a wrong ref in real code.
- N2: contracts.md rule 21 writes the form as `#<h3-slug>[@heading]`,
  which reads H3-specific though the form resolves a unique heading of
  any level (criterion 4's unique-H2 case). Deferred: `<h3-slug>` is the
  doc's established notation for a slice slug throughout the file, and
  the shape-line grammar added in the same edit uses `<slug>@heading`.
  Promoting evidence: a composition or check treating `@heading` as
  H3-only.

## Verdict

nits
