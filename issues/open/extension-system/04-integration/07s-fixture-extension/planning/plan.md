# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `04-integration`
Issue root: `issues/open/extension-system/04-integration/07s-fixture-extension/`

## User Intent Snapshot

Author the hand-built fixture extension, prove the whole mechanism end to end, and sweep the docs.

## Observed Symptom

Until a real definition exercises selection, composition, contribution, state recording, and all four verify checks together, the mechanism is unproven wiring.

## Expected Behavior

Selecting no reproduces the baseline walk; selecting yes inserts the fixture phases and the named downstream handoff visibly carries the contributed subroutine and inputs; resume reconstructs the sequence from state alone.

## Scope Of The Leaf

One minimal fixture extension in the registry, one blueprint fixture declaring its attach point, the end-to-end walk proof, and the docs sweep across framework-overview, concepts, and the reference index.

## Recommended Direction

Build the smallest honest fixture (one inserted phase plus one downstream contribution), wire it as the verification corpus for the gates leaf, and update the three docs surfaces with the one new concept.

## Acceptance Criteria

Both walk outcomes proven, the resume proof passes, framework:verify is green on the fixture and red on its mutated fail variants, and the docs gain exactly one new concept.

## Constraints And Exclusions

Fixture only with no production extension; the mental model adds one concept named extension.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/browser-packs.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
