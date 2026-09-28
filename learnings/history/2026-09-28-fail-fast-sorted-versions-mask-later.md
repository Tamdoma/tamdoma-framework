# Fail-fast sorted verification masks later versions

Date: 2026-09-28
Leaf: renderer-release-1-0-1 (check.review, slot A)

## Case

`dev-render-satellite/test/record-expectations.ts` default mode iterates
`readdirSync(renderersDir).filter(has render.js).sort()` and calls
`verifyVersion` per version, throwing on the first mismatch. Once frozen
`1.0.0` drifted against its recorded expectations (fixture inputs in
`run-fixture-network.ts` changed after recording, a pre-existing failure),
the runner threw at `1.0.0` and never reached `1.0.1` — the version this
leaf shipped. The new release's reproduction evidence could not come from
the standard command at all.

## Evidence

- Reported failure: `[FAIL] expectation mismatch 1.0.0 site-1` with hashes
  matching the worker's base run; loop order means `1.0.1` is skipped.
- Direct verification (replicating `verifyVersion` for 1.0.1 only) passed
  all four fixture sites on the review machine.

## Learning

When a verification loop fail-fasts over sorted entries, a pre-existing
failure in an earlier entry silently removes all coverage of later
entries. The correct response is not to accept "earlier entry fails" as
sufficient: verify the later entries directly (here: render each fixture
site through `renderers/<v>/render.js` and compare dist/tokens/manifest
hashes to the recorded expectations). Longer term the runner should
collect per-version failures instead of throwing on the first.
