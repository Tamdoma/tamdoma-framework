# Design: predeploy-topic-stock-refresh

## Binding decisions, verbatim

From issues/chart/topic-theme-fit/forks/fit.md `## Taken` (A's pick under autopilot, 2026-11-11):

- 4a. Reason: a network still being built must be able to receive fixes (signpost 6), and the reported network is in that state. Rejected: 4b (new networks only).
- B7 Taken here: a live network keeps today's path and needs no ownership, and the split between the two is the shared live test (`networkLiveStatus`), never a missing file read as "feature off".
- B10 A planned, never-deployed network: prospective research (`--pages plan`) may add topical stock to the frozen pool and freeze ownership. Existing ids and order stay, additions append in source order, other pools are untouched, a repeat run gives the same stock, an existing id is never overwritten. Then dilutor fit and topic facts are judged again for the new pages, and the open replan route previews and rebuilds the plan. Config bytes, config hash, seeds and domains do not change.
- B11 No live recorded plan moves. A planned network changes only when the operator runs the previewed replan. Other picks of a new plan may move because a smaller stock uses the random sequence differently. No padding to keep old positions.
- Foreclosed: a config pin field, fit for a live network's update pages, per-site pool directories.

From the carried in-flight-plan-upgrade decisions (fit.md `### Carries`): a replan before first deploy may change what the planner picks, shown in a preview, never a domain. A config edit before first deploy stays refused (`CONFIG_HASH_MISMATCH`). Live means any deployed site or unresolved deploy attempt in the whole network.

From issues/chart/topic-theme-fit/forks/shortage-and-recording.md `## Taken` (operator, 2026-11-13): 1: 1a. Refuse the pool build with site, page kind, need and count on hand. On this route the refusal is the prospective draw over the merged stock, before any appended file is written (C). 2a, a not-live plan without a valid ownership record is refused; live networks are not asked. Findings R6: `PLAN_DRIFT` runs only on a live network, so new stock on a planned network is not read as drift before the replan.

Signpost 6a (issues/chart/form-delivery/forks/signposts.md): each leaf names the existing path that carries its fix to an already built network and proves that path on a fixture of a built network.

Not in this leaf, with their owners: the judgment and its rules B1, B8, B13 (theme-owned-research-plan); the ownership schema, loader and owned-stock draw (topic-stock-contract); the replan preview and walk themselves (delivered by issues/closed/predeploy-replan).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: no model call. The judged stages (topic ownership, dilutor fit, topic facts) replay recorded or hand-written judgments labelled as such, and the real `build-pools.ts`, `network-plan.ts`, replan route and later steps run on the current head in the leaf's own tests. Criterion 4 reuses the existing replan-walk proof path with the fitted replan as input instead of building another reset suite. Criterion 1 is the signpost 6a path proof on a built-network fixture. No machinery is built.

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: the recorded, not-live arm of `--pages plan` reads the frozen stock, validates sourced additions, appends them in source order, keeps existing ids, order and values, materializes the merged candidate stock and ownership in a scratch root and runs the existing `parityGate` (`--pages plan`) over it, writing only when the prospective draw fills (C), leaves names, slugs, providers and neighborhoods alone, and freezes ownership with `--ownership`; the live and default-maintenance arms stay citations-only (`runRecordedBuild`, `runRecordedCheck`).
- `finalize/build-pools-file.md`, `finalize/dilutor-fit.md` and `finalize/topic-facts.md` Procedures and the replan instructions: the route for a planned network (research check and themed search, pool build with ownership, dilutor fit and topic facts with `--pages plan`, replan preview, walk entry at network-plan).

Consumers of changed state:

- The replan preview and walk (`network-plan.ts` `runPlan` with the predeploy route) read the new pool and ownership; `poolHashes` binds them into the plan input.
- Existing tests proving citations-only research on recorded networks (for example `pool-parity.test.ts` recorded refresh cases) stay valid for live and default maintenance; the not-live prospective arm gets its own cases.
- Open for the plan: where the generated recorded never-deployed plan fixture comes from (an existing replan-walk fixture or a plan generated in the test from the main test network), checked against the replan route's preconditions.

Exclusions: no change for live networks; no config field; no domain, seed or hosting change.

Dependencies: theme-owned-research-plan (subroutine, judgments file, not-live requirement).
