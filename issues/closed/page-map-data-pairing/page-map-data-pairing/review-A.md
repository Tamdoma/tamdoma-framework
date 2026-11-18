# Review A: page-map-data-pairing

Base `def6a2465a` → reviewed head `53cb11c3bf` (5 commits). Verdict: **nits**.

## Evidence

- `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts ./.claude/hooks/tests/approved-render-coverage.test.ts` → 10 pass 0 fail on `53cb11c3bf` (`check pairing-tests: 0 .../check-pairing-tests-1794989594201-1509533.log`), run after the `53cb11c3bf` expectation corrections.
- `bun run validators:verify-render-coverage-fixtures` → all PASS on `53cb11c3bf` (`check fixtures-suite: 0 .../check-fixtures-suite-1794989596200-1509766.log`), including the three new fixtures.
- `bun run test:approved-page-data` → PASS (`check approved-data: 0 .../check-approved-data-1794989598601-1510227.log`).
- `akrogon verify` receipt: `verify leaf 53cb11c3bf...: green`.
- Code read whole: `route-pairing.ts`, `data-extractor.ts`, `INDEX.md`, both test files, all fixture diffs.
- AREA.md check: none in diff. Doc page for changed behavior (`INDEX.md`) opened: contract, Algorithm step 3 and Pairing describe the shipped behavior; no stale walk or sink claims remain (verified by grep and full read).
- Criteria coverage: C1 fixture `pass-approved-mirror-boundary` (mirror + ui + analytics sink beside page data, both spellings), C2 both halt arms (fixture + unit), C3 both spellings + no-fallback + resolved-path ambiguity + real `approved-page-data.js` mirror, C4 null + `.ts` skip incl. absent-file skip, C5 `readFileSync` spy at the real boundary. Plan proofs ran through the named commands; `verify-page-map`/`verify-composition-coverage` completeness unchanged.
- Design exclusions held: `approved-page-data.js`, `slot-discovery.ts`, `verify-page-map.js`, `pattern-page-map-writer.cjs` untouched.
- Mismatch handling: worker sa-1's two returns were verified as plan-side errors and corrected under the cited-expectation exception (`Test-Change` trailers cite real output); correction commit re-ran all proofs.

## Findings — Nits (none blocks)

- **N1**: a non-`.ts`, non-`.json` claim that exists (`.yaml`, `.md`, a directory, a `..` traversal path) reaches `extractDataFile` and crashes on `JSON.parse`/`ENOENT` instead of a classified skip or `PAIRING_UNMATCHED_FILE`. Real producers (`page-assembly-finalize`, page-assembly) bind only route-mirrored `.json` files, so the trigger needs a hand-authored or corrupted map; no producer emits it today. Deferred: no test and no case until a real producer path exists; promote if a binding producer ever writes non-`.json` or non-`src/` claims.
- **N2**: `pairDataFilesToRoutes` does `claims.get(dataFile.file) as string`; a `dataFiles` element not produced by the same map (TOCTOU between the two `readPageMap` calls, or a caller passing foreign `DataFile`s) throws `TypeError` in `normalizeRoute` instead of `PAIRING_UNMATCHED_FILE`. Internal callers always satisfy the invariant; consequence needs a mid-run map rewrite or a custom caller — deferred.
- **N3**: `shared/` and `_*` spelling checks apply to the resolved path, so a claim to `src/data/_approved/shared/x.json` or `src/data/_approved/_x.json` is extracted rather than skipped (the mirror segment masks the spelling). Only reachable when a project manually mirrors shared/private files into `_approved/`, which `approved-page-data.js` never produces (it prunes `shared/` and `_*`) — deferred.

## Fixes

None.
