# Design: sibling-name-distinct

## Binding decisions, verbatim

### Name rule
Verbatim from [name-rule](../../../chart/satellite-identity-spread/forks/name-rule.md) `## Taken`:

2026-10-21, A's pick in autopilot (not an operator answer), after the merged map and both rebuttals.

1a. Reason: deterministic, matches the report's definition, and the remainder bound of 2 words covers the two-word pool parts C found, which a one-word rule misses. A shared niche topic alone stays allowed, as B asked. Rejected: 1b misses #322's own pair (A,B,C); 1c withdrawn by C, wastes descriptors in one-topic networks; 1d threshold is a guess (A,B,C); 1e nondeterministic (B,C). The examples above bind the rule. Standing dissent: none; B's city-change concern is accepted as a redraw cost.

Examples that bind the rule:
- clash: "Patient Lip Enhancement Desk" / "Patient Lip Enhancement Desk" (equal)
- clash: "Patient Lip Enhancement Desk" / "Plain Lip Enhancement Desk" (#322)
- clash: "Trusted Metric Lip Enhancement Review" / "Clear Standard Lip Enhancement Review" (two-word descriptor swap)
- clash: "Lip Enhancement Notes" / "Careful Lip Enhancement Notes" (inserted word)
- clash: "Metric Anchor Journal" / "Metric Anchor Notes"
- pass: "Austin Lip Enhancement Answers" / "Patient Lip Enhancement Desk" (shared topic only)
- pass: "Careful Lip Enhancement Notes" / "Austin Lip Enhancement Guide"
- pass: "Metric Anchor Journal" / "Vector Ridge Notes"


### Name allocation
Verbatim from [name-allocation](../../../chart/satellite-identity-spread/forks/name-allocation.md) `## Taken`:

2026-10-21, A's pick in autopilot (not an operator answer).

1a. Reason: the preview is the one place pool-dependent draws are certified for both network-plan and `build-pools --check`, so name exhaustion there keeps parity by construction instead of guarding a second allocator. One exported name function removes the drift risk of a copied renderer (B,C). Rejected: 1b (parity gap; B,C first leaned to it and withdrew). Standing dissent: none.

2026-10-21 correction, A's pick in autopilot after [leaf review B](../slots/leaf-review-B.md) F6, F7 and [leaf review C](../slots/leaf-review-C.md) S1, S2:

1. Candidate order is a finite, exact traversal: candidate 0 is today's name; the rest are every distinct name the site_type's templates can render from the parsed pools, in a seeded order from a name-only label. Allocation takes the first candidate that clears the reserved names. Failure therefore means no renderable name clears them, not that a retry bound ran out; no bound is chosen (A, removes B F7 and C S2's undefined bound).
2. A failure reports the failing site, need (one name) and have (zero clearing candidates out of the total traversed), and the reserved names it clashed with; it travels as that site's preview failure, so network-plan halts and `build-pools --check` refuses (A).
3. The exported name function takes parsed pool data, not paths, so the too-small-pool refusal is proven at the function with pool data passed in; with the real pools a 20-site one-topic network must allocate. No pool-path seam is added (C S2: `name_pool_dir` is fixed in the path builders) (A).
4. sibling-name-distinct is blocked by deployed-persona-keep: both change the persona step in `planSites`, and a snapshot-covered site's kept persona is what this leaf compares the allocated name against (B F6, C S1, A agrees).

### Other chart decisions

Excluded: [deployed-persona-keep](../../../chart/satellite-identity-spread/forks/deployed-persona-keep.md) staging belongs to the deployed-persona-keep leaf; this leaf only reads recorded names as reserved and fixed. [identity-fit](../../../chart/satellite-identity-spread/forks/identity-fit.md) belongs to identity-topic-rewrite. Concealing common ownership, cross-network distinctness and pool enlargement are off route (CHART.md).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof is the repo's existing bun tests at the real entries: `previewSiteDraws`, network-plan's CLI or exported entry on a temporary artifact root, and `build-pools --check` on the same pool bytes, inside the cheap `checks`. Criterion 1 is the #322 bug: its test fails on the base commit and passes after. The rule (criterion 2) is logic, so a unit test over the binding examples is the cheapest proof. Criterion 6 is a group-size check: the real pools at 20 sites must allocate, and pool data too small for the reserved names, passed to the function, must refuse; no pool-path seam is added (correction 3) (A,C). Criterion 7 reaches the preview failure path through an override clash, which real entries can produce.
- No model, outside call, browser, secret or live run.

## Leaf architecture

- Owned: `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (an exported pure name function; `renderBusinessName` built on it), `.claude/skills/_shared/scripts/site-draws.ts` (`previewSiteDraws`, `effectivePreviewSite` gains the override, `peerDrawState` gains `business_name`, a name allocation beside `drawContactSlug`), `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`peerState` gains `business_name`, the persona call receives the allocated name, `PLAN_DRAW_MISMATCH` compares it), `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `parityGate` only as a consumer of the preview failure, and their tests.
- The name function takes parsed pool data and the inputs `renderBusinessName` takes today, and yields candidates in exact traversal order: candidate 0 reproduces today's name byte for byte, the rest are every distinct renderable name in a seeded order from a name-only label, never the cell or identity seed (correction 1) (A,B,C).
- State the change alters: `previewSiteDraws` results gain a per-site name; consumers are network-plan's persona loop and `build-pools.ts` `parityGate`. Open for the plan: the generator input that carries the allocated name without erasing the operator-override vs drawn origin, which the preview needs for its halts.
- Two frozen peers that already share a name stay as recorded, are reserved and never block an unrelated update.
- Exclusions: snapshot persona staging (deployed-persona-keep), identity records (identity-topic-rewrite), paths under `issues/`.
