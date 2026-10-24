# Name allocation

## Question

Q1 Where are sibling names reserved, and what happens on an override clash or exhaustion?
- 1a (recommended) The shared preview (`_shared/scripts/site-draws.ts` `previewSiteDraws`) allocates names through one pure name function exported from `generate-persona.ts` (no second renderer). Reserved before any automatic draw: unaffected peers' recorded names, snapshot-covered sites' recorded names, and every configured `business_name_override`. A site keeps its first candidate when it does not clash; otherwise later candidates come from a name-only attempt label, never from the cell or identity seed. Exhaustion is a preview failure with need/have, so `build-pools --check` refuses the same network network-plan would halt on. An override clashing with another override, a reserved name or a drawn name halts naming both sites. network-plan passes the allocated name to persona generation and `PLAN_DRAW_MISMATCH` also compares `business_name`.
- 1b A `business_name_blacklist` handoff input to the generator with a name-only retry inside `generatePersona`.

### Carries

- [name-rule](name-rule.md) Taken 1a: a final-string rule, so name space cannot be counted from pool sizes and the preview must render names to certify a network (C rebuttal: the two questions are coupled).
- satellite-plan-fit pool-parity contract: `build-pools --check` "Fails exactly when network-plan's draws would fail on the same pool bytes" (`build-pools.ts` `parityGate`).
- satellite-plan-fit replan lock: frozen personas, identities and allocations stay.
- satellite-page-titles home-title lock: a fresh home title is the final persona `business_name`.

## Findings

- [merged](../slots/map-merged.md) N1 Q2; rebuttals [B](../slots/map-rebuttal-B.md) (accepts the preview, F2 reservation boundary) and [C](../slots/map-rebuttal-C.md) (accepts the preview, four costs).
- better-than-training, read 2026-10-21: `previewSiteDraws` already runs `assertIdentityPoolFits` and allocates contact slugs with reserved sets and retry (`drawContactSlug`) (C). `effectivePreviewSite` omits the override and `peerDrawState` omits `business_name` (B,C); both must carry it. `network-plan` `peerState` also reads peers (C). `PLAN_DRAW_MISMATCH` compares `persona_id` and archetype only (C).
- Passing the drawn name through `business_name_override` inside the generator would erase the operator-set vs drawn origin, so clash halts are decided in the preview where origin is known (C). The generator input that carries the final name is `Open for the plan`.
- Two frozen peers that already share a name stay as recorded; they are reserved, never renamed, and do not block an unrelated update (replan lock; B D3).
- 1b keeps `build-pools --check` passing networks that network-plan then halts on (A after maps; B,C accept).

## Taken

2026-10-21, A's pick in autopilot (not an operator answer).

1a. Reason: the preview is the one place pool-dependent draws are certified for both network-plan and `build-pools --check`, so name exhaustion there keeps parity by construction instead of guarding a second allocator. One exported name function removes the drift risk of a copied renderer (B,C). Rejected: 1b (parity gap; B,C first leaned to it and withdrew). Standing dissent: none.

2026-10-21 correction, A's pick in autopilot after [leaf review B](../slots/leaf-review-B.md) F6, F7 and [leaf review C](../slots/leaf-review-C.md) S1, S2:

1. Candidate order is a finite, exact traversal: candidate 0 is today's name; the rest are every distinct name the site_type's templates can render from the parsed pools, in a seeded order from a name-only label. Allocation takes the first candidate that clears the reserved names. Failure therefore means no renderable name clears them, not that a retry bound ran out; no bound is chosen (A, removes B F7 and C S2's undefined bound).
2. A failure reports the failing site, need (one name) and have (zero clearing candidates out of the total traversed), and the reserved names it clashed with; it travels as that site's preview failure, so network-plan halts and `build-pools --check` refuses (A).
3. The exported name function takes parsed pool data, not paths, so the too-small-pool refusal is proven at the function with pool data passed in; with the real pools a 20-site one-topic network must allocate. No pool-path seam is added (C S2: `name_pool_dir` is fixed in the path builders) (A).
4. sibling-name-distinct is blocked by deployed-persona-keep: both change the persona step in `planSites`, and a snapshot-covered site's kept persona is what this leaf compares the allocated name against (B F6, C S1, A agrees).
