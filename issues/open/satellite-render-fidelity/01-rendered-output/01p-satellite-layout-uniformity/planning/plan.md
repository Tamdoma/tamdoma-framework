# Planning Brief

Series: `issues/open/satellite-render-fidelity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-rendered-output`
Issue root: `issues/open/satellite-render-fidelity/01-rendered-output/01p-satellite-layout-uniformity/`

## User Intent Snapshot

- Requested change: No pipeline stage produces per-site structural variety, so every member of a satellite network ships one identical DOM skeleton differing only in hashed class names, palette, copy, and page inventory.
- Outcome sought: A freshly built network whose members differ structurally, not just cosmetically, with the difference produced by a declared build-side mechanism rather than by the anonymizer.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Whether structural variety is produced by new layout archetypes in the build kit or by widening an existing kit primitive, and how a site is deterministically assigned one.

## Observed Symptom

Across every site in the built network the rendered structure is identical - same header with a Primary nav, same gradient-wash hero over one shared background asset, same alternating content sections, same footer nav - differing only in hashed class namespace, color tokens, copy, and included page kinds.

## Expected Behavior

The build pipeline assigns each site a distinct structural layout archetype so structural variety exists between members before any cosmetic anonymization runs, with class hashing and palette layered on top.

## Scope Of The Leaf

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the single shared page skeleton every site currently renders from. Primary edit surface.
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` - existing archetype vocabulary; source of the naming collision this leaf must resolve.
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` and `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - read-only context. This leaf asserts what these must NOT be made responsible for.
- Network-level verification surface for the all-members-one-skeleton check.

Sibling boundaries:
- `pattern-layout-template.astro` is shared with `brand-identity-wiring`, which is sequential behind this leaf. This leaf settles the template's structural shape first; the sibling adds only a logo-asset input afterwards.
- Do not touch the audit or blueprint verification path; that is `mobile-render-verification`.

## Deliverables

1. Layout archetype definitions in `.claude/skills/dev-build-astro/kit/` following the existing kit file conventions.
2. Deterministic per-site archetype assignment wired into the build path that consumes `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`.
3. A network-level structural-uniformity check that fails or flags when all members share one skeleton.
4. Resolution of the `archetype` naming collision against `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json`, documented at its definition site.
5. Test coverage for deterministic assignment and for the all-members-one-skeleton failure case.

## Recommended Direction

Introduce distinct layout archetypes in the build kit with deterministic per-site assignment from existing seed inputs, keep cosmetic anonymization layered on top rather than owning structural variety, resolve the archetype naming collision, and add a network-level check that members do not share one structural skeleton.

## Detailed Checklist

### W1 - Establish the archetype vocabulary
- [ ] Read `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` and record what `archetype` already means there.
- [ ] Choose a non-colliding term for structural layout variants, or disambiguate both uses explicitly at each definition site.
- [ ] Define the archetype set in the build kit, following the existing kit file layout and naming.

### W2 - Deterministic assignment
- [ ] Identify the existing per-site seed inputs (persona, niche, geography) already available at build time.
- [ ] Derive archetype selection from those inputs only. No randomness, no wall-clock, no ordinal-by-run.
- [ ] Prove the same site inputs select the same archetype across two runs.

### W3 - Apply structure at build
- [ ] Extend the page skeleton path so a site renders its assigned archetype rather than the one shared template.
- [ ] Keep class hashing and palette application layered on top, unchanged.
- [ ] Confirm existing single-archetype sites still build byte-stable where inputs are unchanged.

### W4 - Network-level verification
- [ ] Add a check that compares structural skeletons across members, ignoring class names and colors.
- [ ] Fail or prominently flag the all-members-one-skeleton case before go-live.
- [ ] Give the failure a stable identifier.

### Regression and preservation
- [ ] `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` and `hash-css-classes.ts` are unmodified by this leaf.
- [ ] No per-workspace hand-authored layouts introduced.
- [ ] `bun run test:audit-satellite-network` passes.

## Acceptance Criteria

A freshly built N-site network has members with materially different structural skeletons verifiable without inspecting class names or colors, assignment is deterministic from declared build-side inputs, a network-level verification flags the all-members-one-skeleton case before go-live, and the archetype term is unambiguous.

## Constraints And Exclusions

Do not weaken or repurpose the anonymizer to fake structural variety, do not make archetype assignment random or non-deterministic, do not couple this to the branding-asset leaf beyond noting the shared originating build, and do not hand-author ten bespoke per-workspace layouts.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the shared skeleton the observed uniformity comes from.
- `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` - existing `archetype` vocabulary and the collision source.
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` - the cosmetic layer this leaf must not overload.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - the class-hashing layer that currently supplies the only inter-site difference.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `satellite-layout-uniformity` of series `satellite-render-fidelity` from consolidated seed `issues/open/satellite-layout-uniformity.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
