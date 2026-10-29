# Opening map, slot A

All evidence: better-than-training, framework source at HEAD 867f672f9, read 2026-10-28.

## Per issue (all six still present on HEAD)

- #448: `candidate-binding.js` `EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i`; `looksLikeRef` routes any literal "Word: text" prop to `refValueResolves`, which returns false on the same regex. The checker copy `check-extracted-entries.js` `EXTERNAL_SCHEME_RE` got `:\S` in 3b36f3f04 (#288); the shared library did not. The `heading=Dvojnica: muhara` target comes from checkBinding's literal-prop pass (`checkValue`).
- #449: `auditCoverage` has a "row covered when all parts covered" rule but no paragraph rule. Link units are children (`container: paragraph.id`) built by `buildInventory`; they certify through the pair pass, the paragraph never does (joint pass joins "A /a/ B /b/", target "A · B").
- #452: check 8 pattern `md(?:Inline)?\(` on `<p>`; fixture `fail-nested-mdinline/.../BlockInlineMisuse.astro` asserts `<p set:html={mdInline(x)} />` fails. Rules disagree in four places: content-rendering-helpers.md rule 4 ("inside existing `<p>`"), kit/quickref.md ("inside `<p>`/`<span>`"), libraries/astro-syntax-quickref.md (shows `<p set:html={mdInline(body)} />` as the correct form), content-separation-patterns.md (`.map(p => <p set:html={mdInline(p)} />)`). The check is the odd one out.
- #453: check 12 keys `proseClassesByFile[entry.astroComponent]`, looks up `[path.basename(file)]`. Contract (design-create-components/kit/contracts.md) allows bare (`SectionX.astro`) and components-relative (`blocks/BlockX.astro`) forms; only bare ever matches. `findComponentMapEntryForFile` (check 13) handles both contract forms, but NOT the `src/components/...` form the reporter quotes, and component-loader would also fail on that form (joins it under `src/components`). Second defect: the tag scan walks back counting `>`/`<` and cuts the tag at the first `>`, so a class value with `>` (Tailwind `[&>p]:`) breaks both the walk and `tagContent`. `class:list` itself passes the inline includes test once the tag is read whole.
- #455: `resolvePropValue` turns a ref into text (string or string[]); `propsMisfit` then judges shape `object` and array `itemFields` against that text, so any ref to an object prop or object-item array is a misfit by construction. `check-extracted-entries.js` already discards checkBinding's props-misfit for its ref binding and re-judges shape on the literal data values (the `valueBinding` pass). `check-candidate-bindings.js` has no such filter.
- #458: `extractDataFiles` skips `shared/`, `_*`, `.ts`, non-json; everything else must pair. The analytics contract fixes the sink at `src/data/analytics.public.json` (const in arch-create-analytics-config config-schema.yaml). When `src/data/_approved` exists only `_approved` is walked, so the halt hits sites without approved data.

## System view

One pattern behind #448, #452, #455: a rule exists twice and a fix or a doc change landed in one copy only. #448: two scheme regexes. #455: shape filter in one caller, not the library. #452: four docs say one thing, the check another, and a fixture locks the check's version. #453 and #458: a checker reads a contract (map path forms, sink path) by its own assumption. No fixture covers the real contract forms, so the sensor never saw the input consumers send.

## Forks

- D-a (#448) one scheme rule: (a) library exports the `:\S` rule, checker imports it and deletes its copy [pick: removes the drift class]; (b) patch library regex only (two copies remain).
- D-b (#455) where shape is judged: (a) library: shape misfit only for literal bindings; refs get membership only, shape judged where a real value exists [pick; matches what check-extracted-entries already does]; (b) new per-field ref binding form (`season.label`) [adds contract surface]; (c) filter in check-candidate-bindings only (third copy).
- D-c (#452): (a) check 8 matches `md(` only, flip the fixture to a pass case and keep a `md()` fail case [pick]; (b) change four docs to ban mdInline in `<p>` (more edits, consumers already built to the docs).
- D-d (#453) scope: (a) lookup via `findComponentMapEntryForFile` plus a tag scan that reads the whole opening tag with `>` inside quotes/braces [pick; both are needed for the reporter's components]; (b) lookup only (reporter's prose classes with `>` still fail). Open: accept `src/components/` prefix? A's pick no: off-contract, and component-loader would break on it too; the map contract decides.
- D-e (#458): (a) skip the contract sink path, read from the analytics schema const [pick]; (b) literal name skip; (c) pair only files the page map names (drops the halt that catches unmapped page data, #101/#145).

## Pitfalls

- Fixing the library regex but leaving the checker copy: D-a(a) deletes the copy.
- Ref shape skip hiding a real misfit: shape stays judged on literal values (extracted data pass, literal composition props).
- #449 rule too broad: a paragraph with prose outside its links must still need its own coverage; rule only when text minus link markup is separators/whitespace.
- #453 tag scan regression on existing passing components: keep existing fixtures green.

## Proposed split (no dependencies; one issue, all six sources)

1. binding-rules (#448, #455): candidate-binding.js + check-extracted-entries.js scheme import.
2. multi-link-paragraph (#449): check-extracted-entries.js auditCoverage.
3. architecture-gate (#452, #453): rendering-checks.js checks 8 and 12, fixtures.
4. analytics-sink-skip (#458): data-extractor.ts.
