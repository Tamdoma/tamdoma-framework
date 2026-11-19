# Rebuttal D: seo-audit-pipeline
Read `map-merged.md` only, at HEAD `e2592cf56`, 2026-11-18.

## Reproduction
No disagreement.

## Evidence
- E1 dropped: the recording lock. A code fix cannot update the model-facing markdown without a paid re-record, so the markdown goes stale and steers the next run (`issues/closed/built-link-orphans/built-link-orphans/design.md:55`). This is the reason the orphan rule has four copies, and it decides ingest-runner Q4 and the split's prose-ownership line.
- E2 dropped: the #693 intent line still asks for something the phase cannot do. `technical-seo-fix.md:119` says to record the outcome "in the workspace run state and logs". A manual phase opens no output window, and `validate-orchestrator-work.ts:256-270` allows log paths only under a registered skill (low confidence, not run).

## Forks
### orphan-rule
- Q1: I change my pick on the incomplete-export handling. My map held back only the member itself through `link_export_incomplete`. An incomplete node in the middle of a path still makes every page behind it a false orphan. C's rule (seed reachability from incomplete nodes) removes that. I now pick followed reachability with C's seeding.

### ingest-runner
- Q1 misstates my map. I did not pick "the markdown table stays the one source". I wrote "handler code as the source and the markdown table generated from or checked against it" (map-D K5 O1). After reading the merged notes I accept the table as the source for patterns, selectors and columns, because `lib/ingest-registry.ts` already reads those. I hold one point: the `Extraction Notes` and `Output Categories` columns then describe what the code does in a second place. The leaf should cut `Extraction Notes` to what triage needs, or it recreates the copy problem.
- Q4: I hold "retire and replace" over "keep as comparison evidence". The merged Evidence says the recorded packs disagree with each other in envelope and ids. A kept recording is then a comparison against a pack that no script produced. One correction to my own C4: all six cases are `01-ingest` sessions and some carry `remediation-plan.md`, so `triage-rule-edges` proves triage too. Retiring it loses that proof until a triage-only recording exists. That is a late need for an operator grant, not a reason to keep ingest assertions on frozen output.

### wrangler-config
- Q1: the JSONC choice is not neutral. "Keep the current strip-and-parse" keeps a reproduced crash on valid Wrangler input: scratch `/tmp/seo-audit-d/s700/site/w2.jsonc` (trailing commas) gives `JSON Parse error: Property name must be a string literal` at `verify-redirect-continuity.ts:218`. `Bun.JSONC.parse` parsed the same file on 1.4.4. My pick: use `Bun.JSONC.parse` and raise `package.json:251` to the version that ships it (1.3.6 per A). CI and release already run 1.4.4. If the floor cannot move, the leaf must at least turn the parse failure into a report error, which the merged Q1 already requires for all formats.
- Q2 misstates my map. I did not write "fails when more than one exists". I wrote "reads the first of `wrangler.json`, `wrangler.jsonc`, `wrangler.toml`, the order Wrangler uses". A's docs read says no precedence order is stated, so I withdraw the order claim. Revised pick: an explicit path wins when passed. Otherwise the verifier looks in the site folder, records a skip when none exists, and reports an error naming the files when more than one exists. I still reject leaving `extension.yaml:66` as is: on a TOML-only site the default path yields "Declared Wrangler config is missing", a failure on evidence the site cannot have (5a).

### promotion-consumers
- Q1: I hold the small leaf, and it should also fix E2. Closing with "record the dead field" leaves three tests that preserve bytes nobody reads (`shared-promotion.test.ts:370`, `promotion-recheck.test.ts:441`, `:609`) and an intent line with no executor.

### split
- Prose ownership: the merged line lists me under "stale orphan prose owned by the orphan leaf". My map conditioned that: leaf 1 edits recorded markdown only if the ingest leaf has retired that recording (map-D K6, T1). Without that order, C's position is right and the orphan leaf leaves the prose alone.

## Pitfalls
No disagreement.

## Recorded only
- "Trailing-comma JSONC crash (D)" is listed as recorded only. It is the same line and the same fix as #700 and belongs in the wrangler leaf as a proof case, per 7a.
- "`verify-redirect-continuity.ts` has no importing test (E X1)" is wrong as stated. `verify-redirect-continuity-fixtures.ts:19` imports it and holds the Wrangler cases at `:605` and `:613`. It runs through `package.json:43` (`test:redirect-continuity:fixtures`), a script and not a `bun test` file. Whether verify runs that script was not checked.
