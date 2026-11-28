# Review A: seo-schema-required

Initial blind review, slot A. Base `d568b9e2e0`, reviewed head `c386bd3f0a`. Diff: 3 commits, 49 files, +573/-66.

## Method

Read brief, design, plan, report; walked the full diff; traced the script against its yaml inputs; live-smoked the script against the conformance `local` fixture dist (`format: file`, `trailing_slash: never` — a real kit shape): `SCHEMA_INCOMPLETE_ENTITY:/:Plumber.address` on `/`, `/services`, `/locations/austin` with exit 1 (the #928 shape: identity fields present, `address` missing), and `SCHEMA_REQUIRED_ROUTE_MISSING` with exit 1 on an absent route. Verified the moved walker bodies are byte-verbatim against base (independent re-check of the planning claim). Verified no other consumer imports the moved functions: `mpa-navigation/run.js` spawns the script as a subprocess; `schema-spine` runs it as the gate; no other `.claude` consumer references the walker or route-key functions. Verified the `Test-Change` trailer situation: every test-matched path in the diff is an addition (`fixtures/` segment); the two modified skill files (`extract-schema-values.ts`, `remediation-coverage.md`) are not test-matched by the segment rule, so no trailers are due.

## Proof verification

`implementation/report.md` runs the planned tests through the commands plan.md names, all on the committed head after the final refresh: `impl-schema-required` (12/12), `impl-conformance`, `impl-hooks-tests` (43 pass), `impl-schema-values` (17 pass), `impl-file-route` (22 pass), plus `akrogon verify` green receipt on `c386bd3f0a`. No planned test is skipped or filtered; no proof ran before the latest change to its inputs. The leaf `cheap` receipt exists as the check.review move requires. Wall-time rule not triggered (all commands seconds). No paid activity to judge.

## Deliberate-break evidence

plan.md carries mutation evidence for every condition the criteria state: merge (M1), route scoping (M2), recursion (M3), parse handling (M4), empty values (M5), array types (M6 — including the planning-time correction of the fixture's type order after the first non-discriminating run), missing route (M7), slash normalization (M8), and walker-move sensitivity on the real conformance script (W1/W3/W4). Mutations were reverted before the test commit; the branch carries none of them. This satisfies the new-behavior deliberate-break rule.

## Docs check

`meta-slice.md` walker paragraph: paths exist, consumer claims true. `remediation-coverage.md` step: script path exists, command shape matches the form-delivery precedent in the same subroutine, ordering after the build is correct. `file-route/index.d.ts` matches the new exports. `verification-gates.json` descriptions remain true (the gate behavior is unchanged). No AREA.md files in the diff. No documented behavior changed beyond the two edited docs.

## Fixes

None.

## Nits

- N1: the fixture runner matches `expect_findings` entries by prefix. For finding lines the criterion-proven cases control the exact property segment (`address`), so only the malformed-parse case needs prefix semantics; a regression appending suffix text to a property segment would pass undetected. Deferred: every expected entry except the parse line could be exact at trivial cost, but the current form does not pass on broken behavior today — each case's `expect_finding_count` pins the line count, and the mutation evidence shows the discriminating violations fail. Promotion evidence: a future regression that alters finding text shape while preserving the pinned prefixes.
- N2: no fixture exercises the `name` half of the LocalBusiness required pair directly: every violation fixture carries `name` and misses only `address`, so a regression enumerating only the first required entry would pass green. The enumeration loop is yaml-driven and the multi-property provenance is covered by mutation evidence (M1 count-inflation in `id-merge-fail`), but a one-line edit to `missing-required` (drop the fixture's `name`, expect count 2) would pin it. Nit rather than Fix because the done-criterion scenario (missing required property) has discriminating tests today; this is a coverage gap inside one enumerated list. Promotion evidence: any future change touching the required-list enumeration.
- N3: `verify-schema-required.ts` declares `MetaSliceDistError` in the typed seam but never uses the constructor — dead type surface. Consequence: none; invisible at runtime.

## Verdict

nits
