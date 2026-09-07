# Planning Brief

Series: `issues/open/satellite-producer-contracts/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/03p-research-artifact-reachability/`

## User Intent Snapshot

- Requested change: The content-writing skill's prep-scope allowed-subroutine set omits the sole producer of the domain-research artifact, so prep-scope runs emit null research on every spec, report success at advisory severity, and ship factless guide pages.
- Outcome sought: A prep-scope run cannot silently produce a whole project of null research; it either produces the artifact or refuses with a named cause.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Whether the producer becomes reachable from prep scope, or the always-produced invariant is withdrawn; and what a waiver looks like.

## Observed Symptom

A prep-scope run generated a whole project of unit specs with null research fields, logged as info-level not-a-defect beneath a zero-warnings headline, passed every downstream gate, and was first detected by the end client.

## Expected Behavior

A page type whose purpose is domain guidance either receives domain research or the run refuses to continue silently, making a whole-project null research state unreachable without an explicit recorded operator decision.

## Scope Of The Leaf

- `.claude/skills/write-content/SKILL.md` - the prep-scope routing table that omits the research producer. Primary edit surface.
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` - the sole producer of the research artifact and the always-produced invariant.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - silent-null acceptance and the advisory severity floor.
- The framework lookup index entry for the producer and its artifact.

Sibling boundaries:
- `write-content/SKILL.md` is shared with `style-enforcement-asymmetry`, which is sequential behind this leaf. This leaf owns only the prep-scope routing and severity wiring in that file, not the writing-quality rule set.

## Deliverables

1. The research producer reachable from prep scope before spec extraction, wired in `.claude/skills/write-content/SKILL.md`.
2. A deterministic refusal for the blanket-null research state, naming the missing artifact and its producer.
3. A waiver form that permits the null state only when present and logged at warning or above.
4. The always-produced invariant in `page-section-intelligence.md` either enforced or removed, so it stops contradicting the routing table.
5. Lookup-index entries for the producer and the artifact.

## Recommended Direction

Make the research producer reachable from prep scope before spec extraction, refuse the blanket-null state with a waiver, raise its severity floor, reconcile the invariant with the routing table, and index the producer and its artifact.

## Detailed Checklist

### W1 - Make the producer reachable
- [ ] Add the research subroutine to the prep-scope allowed set, ordered before spec extraction.
- [ ] Confirm a prep-scope dispatch produces the artifact with no extra operator input.

### W2 - Refuse the silent null
- [ ] Detect the blanket-null case: every spec in a project carrying null research.
- [ ] Fail deterministically, naming the missing artifact and its producer.
- [ ] Leave per-page nulls unaffected; only the blanket case is a defect.

### W3 - Waiver and severity
- [ ] Define the waiver that permits the blanket-null state.
- [ ] Raise the severity floor so it can no longer log as info beneath a zero-warnings headline.

### W4 - Reconcile the invariant
- [ ] Either enforce the always-produced invariant or remove it.
- [ ] Index the producer and the artifact.

### Regression and preservation
- [ ] No local rewriting of affected guide pages.
- [ ] The closed-world unit-writer contract is unchanged.
- [ ] No general quality or tone rewrite of the content-writing skill.
- [ ] The targeted-change remediation lane and the non-blocking content-depth advisory are unchanged.

## Acceptance Criteria

Prep-scope dispatch produces the research artifact and non-null research fields with no extra operator input, blanket-null runs fail deterministically naming the missing artifact and producer unless a waiver is present and logged at warning or above, per-page-null projects are unaffected, the always-produced invariant is enforced or removed, and producer and artifact appear in the lookup index.

## Constraints And Exclusions

Excludes local rewriting of the affected guide pages, any change to the closed-world unit-writer contract, a general quality or tone rewrite of the content-writing skill, and changes to the targeted-change remediation lane or the non-blocking content-depth advisory.

## Grounding Anchors

- `.claude/skills/write-content/SKILL.md` - the prep-scope routing table.
- `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` - the sole research producer and its invariant.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - silent-null acceptance and severity floor.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `research-artifact-reachability` of series `satellite-producer-contracts` from consolidated seed `issues/open/research-artifact-reachability.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
