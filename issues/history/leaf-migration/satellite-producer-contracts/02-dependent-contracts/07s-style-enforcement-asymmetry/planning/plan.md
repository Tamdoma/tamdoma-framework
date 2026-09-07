# Planning Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `02-dependent-contracts`
Issue root: `issues/open/satellite-producer-contracts/02-dependent-contracts/07s-style-enforcement-asymmetry/`

## User Intent Snapshot

- Requested change: The writing-quality gate caps length and promotion and hedging and structural flourish with phase-blocking rules but leaves the only flatness-catching heuristic advisory, so the enforced gradient pushes prose one direction and passing every check does not mean reading well.
- Outcome sought: The writing-quality gate can fail a deliverable for being too flat using the same blocking machinery it already uses for over-promotional prose.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Whether flatness detection becomes blocking-capable, the paragraph cap is rebalanced, or a reconciliation carve-out is added, and what threshold seeds it.

## Observed Symptom

Authored page copy converges on short declarative sentences with no rhetorical build or persuasive warmth, named too literal by human editors while every automated content check reports it compliant or improving.

## Expected Behavior

The pipeline produces copy that varies rhythm and carries a persuasive human voice while still enforcing safety-critical constraints, and prose that is too plain or monotone or literal is catchable by the same gate machinery that catches over-promotional prose.

## Scope Of The Leaf

- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and `.claude/skills/_shared/libraries/humanizer-contract/heuristics/voice-and-rhythm.md` - the rule set and the advisory flatness heuristic. Primary edit surface.
- `.claude/hooks/validation/validate-paragraph-rhythm.ts` - the blocking paragraph-rhythm validator.
- `.claude/skills/write-content/SKILL.md` - the pass/severity wiring inherited by every unit writer.

Sibling boundaries:
- `write-content/SKILL.md` is shared with `research-artifact-reachability`; this leaf is serial behind it and owns only the writing-quality severity wiring in that file, not the prep-scope routing.

## Deliverables

1. Blocking-capable flatness detection with a seeded threshold, wired through the existing gate machinery.
2. A rebalanced paragraph cap or a reconciliation carve-out in `.claude/hooks/validation/validate-paragraph-rhythm.ts` so enforced rules stop forbidding the prescribed rhythmic variation.
3. Severity wiring in `.claude/skills/write-content/SKILL.md` that makes the flatness signal capable of failing.
4. Contract-level documentation of the restored symmetry in the humanizer contract.

## Recommended Direction

Restore symmetry to the style gradient rather than removing safety rules, by promoting flatness detection to blocking-capable with a seeded threshold, rebalancing the paragraph cap, or adding a reconciliation carve-out.

## Detailed Checklist

### W1 - Map the asymmetry
- [ ] Enumerate which tone rules block and which only advise.
- [ ] Identify exactly where the flatness heuristic loses its ability to fail.
- [ ] Record where an enforced rule categorically forbids the rhythmic variation another rule prescribes.

### W2 - Restore symmetry
- [ ] Apply the chosen direction: promote flatness to blocking-capable with a seeded threshold, rebalance the paragraph cap, or add a reconciliation carve-out.
- [ ] Keep safety-critical constraints fully enforced and unchanged in severity.

### W3 - Operator path
- [ ] Confirm an operator can obtain expressive copy through normal voice and business inputs.
- [ ] No editing of shared rule files required per project.

### Regression and preservation
- [ ] Safety and de-AI-ification rules are not weakened.
- [ ] No single page or homepage fixed by this leaf.
- [ ] Kept separate from the matcher-precision defect.
- [ ] No subjective quality score that blocks on taste.
- [ ] `bun run test:content-quality` passes.

## Acceptance Criteria

The gate can fail a deliverable for being too flat or monotone or literal using the same blocking machinery as other tone rules, enforced paragraph and tone rules stop categorically forbidding the prescribed rhythmic variation, safety-critical constraints stay fully enforced and unchanged in severity, an operator can obtain expressive copy through normal voice and business inputs without editing shared rule files, and the change is contract-level.

## Constraints And Exclusions

Do not weaken the safety and de-AI-ification rules, do not fix the exposing homepage or any single page, keep this separate from the matcher-precision defect, and do not introduce a subjective quality score that blocks on taste.

## Grounding Anchors

- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` - the rule set and its severity model.
- `.claude/skills/_shared/libraries/humanizer-contract/heuristics/voice-and-rhythm.md` - the advisory flatness heuristic.
- `.claude/hooks/validation/validate-paragraph-rhythm.ts` - the blocking paragraph-rhythm validator.
- `.claude/skills/write-content/SKILL.md` - pass and severity wiring inherited by unit writers.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `style-enforcement-asymmetry` of series `satellite-producer-contracts` from consolidated seed `issues/open/style-enforcement-asymmetry.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
