# Planning Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/01p-design-tokens-path/`

## User Intent Snapshot

- Requested change: The satellite design-system producer has no canonical output-path pin, so regenerated tokens can land in a folder downstream consumers do not read while image-bootstrap and build silently consume a stale token file.
- Outcome sought: Re-running the design-system phase updates the tokens that image-bootstrap and per-site build actually consume, with no orchestrator copy step.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Whether the producer is pinned to the consumer path, a promotion step reconciles them, or a blocking path check refuses the mismatch; and which of the two design folders is the documented token home.

## Observed Symptom

A re-run design-system phase wrote a fresh gate-passing tokens.yaml and design-system.md to the site's design-scratch layout folder while every consuming phase kept reading a different fixed folder still holding the superseded token file, and nothing flagged the mismatch.

## Expected Behavior

The design-system phase's output location and the location every downstream consumer reads tokens from are one canonical path guaranteed by contract, so re-running the design system updates what image-bootstrap and build actually consume with no manual copy.

## Scope Of The Leaf

- `.claude/skills/design-create-design-system/SKILL.md` and `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` - the producer and its token gate. Primary edit surface.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - the consumer-side canonical token path declaration.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` and `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` - runtime input composition and token resolution.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` - a downstream token consumer.

Sibling boundaries:
- `phase-input-map.json` is shared with `page-kind-propagation`, which is sequential behind this leaf. This leaf owns only the design-system token entries in that file.

## Deliverables

1. A canonical satellite token output-path contract in `.claude/skills/design-create-design-system/SKILL.md`.
2. Reconciled consumer declarations in `.claude/workspaces/seo/satellite-network/phase-input-map.json`.
3. A blocking path check that halts when `tokens.yaml` does not reach the canonical consumer path.
4. Extended coverage in `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` so the gate asserts location as well as schema.
5. One documented token home, with the second design folder's role stated explicitly.

## Recommended Direction

Decide in planning between pinning the satellite design-system phase to the canonical consumer path, adding a deterministic reconciliation step that promotes the produced artifact into the canonical folder, or adding a blocking path check that fails when tokens.yaml does not reside at the canonical path, with the chosen direction also disambiguating the two design folders.

## Detailed Checklist

### W1 - Establish the canonical path
- [ ] Read the producer's current satellite output path and every consumer's declared read path.
- [ ] Record the exact divergence, including both design folders and which one holds live tokens today.
- [ ] Settle one canonical path in the plan before editing.

### W2 - Make producer and consumer agree
- [ ] Apply the chosen direction: pin the producer, add a deterministic promotion step, or add a blocking check.
- [ ] Update `phase-input-map.json` and the runtime resolver so both name the same path.
- [ ] Confirm every supported site type resolves to the same path.

### W3 - Gate the mismatch
- [ ] Extend the token verifier to assert output location, not just schema validity.
- [ ] Fail the pipeline when the produced artifact does not reach the canonical consumer path.

### Regression and preservation
- [ ] No per-site data patched; framework contract only.
- [ ] No hand-authored folder promotion as the standing mechanism.
- [ ] The token schema gate is extended, never weakened.
- [ ] Existing canonical-path sites build unchanged and image-bootstrap stays replay-deterministic.

## Acceptance Criteria

Re-running the design-system phase updates the tokens image-bootstrap and per-site-build consume without an orchestrator copy step, a blocking check halts the pipeline when the output does not reach the canonical consumer path, producer and consumer paths are provably the same or reconciled for every supported site type, exactly one design folder is the documented token home, and existing canonical-path sites build unchanged.

## Constraints And Exclusions

Framework-contract change only with no per-site data patching and no hand-authored folder promotion as the standing mechanism, do not fold in the image-bootstrap input-shape seed or the persona and deliverables path-resolution seed, extend rather than weaken the design-token schema gate, and preserve deterministic replay-testable image-bootstrap and build behavior.

## Grounding Anchors

- `.claude/skills/design-create-design-system/SKILL.md` - the satellite design-system producer.
- `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` - the design-token gate that passes without checking location.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - consumer-side path declarations.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - runtime input composition.
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` - token resolution at build.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` - a downstream token consumer.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `design-tokens-path` of series `satellite-producer-contracts` from consolidated seed `issues/open/design-tokens-path.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
