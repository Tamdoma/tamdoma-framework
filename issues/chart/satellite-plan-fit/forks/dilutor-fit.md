# Dilutor fit

## Question
Q-fit (#292): pages cite off-topic dilutors because allocation takes site-wide unique slices of a hash-ordered pool. What decides which citations a page may use, and who decides it on updates?
- (a) A frozen judged eligibility artifact, with the configured count kept and reuse across pages allowed.
- (b) Lower the per-page count.
- (c) A keyword filter.

## Findings
`allocateDilutors` takes site-wide unique slices (`link-allocator.ts:185`) and refuses with INSUFFICIENT_AUTHORITIES (`:193`). Uniqueness raises the pool need, and a bigger pool adds off-topic citations that the per-page link rule (`content-weaver-contract.ts:813`) forces into prose (A,B). Updates allocate citations to appended pages (`network-plan.ts:1118`) and apply swaps (`:1130`). The publish cadence skill already loads approved targets with topic and authority rationale (`write-satellite-publish-cadence/subroutines/prep/load-approved-pools.md:15`) and emits replacement candidates (`subroutines/mapping/suggest-dilutor-refresh.md:3`) (B R3).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Option (a) (A,B). The research judgment lane writes a page-to-citation eligibility artifact against the page-draw preview, bound by hashes of config, planned pages and citations. Stale evidence fails (B).
2. Allocation keeps the configured count, filters to eligible URLs per page, allows reuse across pages, keeps per-page uniqueness and fails naming page, subject, need and candidates. It never fills from unrelated citations. Topic_cluster's hard-coded 2 to 4 follows the configured count (A,B).
3. Updates get their own leaf, dilutor-fit-updates, blocked by dilutor-fit. It gives appended pages and swaps eligibility from the existing approved-target evidence, with the same hash binding and deterministic selection, and removes cross-page exclusions on the append path. No second URL registry (B R3, A picks the separate leaf). Until it lands, updates keep their current behavior, and dilutor-fit requires no fit evidence on the update path.
4. Rejected: (b) (A,B: fewer links do not make them relevant), (c) (A,B: words do not judge topic fit).

2026-10-17 correction to item 3, A's under autopilot after [B's leaf review](../slots/leaf-review-B.md) F2, F5, F6 and F7:
- Update-path eligibility leaves this chart (A). The cadence engine runs no model judgment: it reads canned suggestions or local drafts (`write-satellite-publish-cadence/scripts/run-drip-cadence.ts:585`, `:595`, `:602`), and its caller forbids Skill (`admin-satellite-publish-cadence/SKILL.md:33`). The update replay has no stop before its live stage (`run-satellite-update-replay.ts:2402`, `:2530`). A producer and its capture are new work, so update fit goes to the operator as a new seed. Appends and swaps keep their current rule (B R3 permits this with a separate owner).
- dilutor-fit keeps every existing page's allocation stable through an update, for legacy and newly fitted networks, so the first update of a fitted network never halts with `PLAN_DRIFT` (`network-plan.ts:819`, `:332`, `:348`) (B F2).
- The fit rule is one shared definition stated in the judgment's instructions, proven with a known suitable and a known off-topic citation at the configured count. Allocation shortage stays a separate criterion (B F3).
- The research sequence produces bound eligibility before pools are accepted. Pools present with eligibility absent resume at the fit step, never pass and never halt (`arch-discover-providers/subroutines/finalize/build-pools-file.md:19-21`) (B F7). pool-parity owns candidate draw and fit validation before freeze in build mode, as well as `--check` (B F7).

