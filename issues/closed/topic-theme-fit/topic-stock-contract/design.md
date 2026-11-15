# Design: topic-stock-contract

## Binding decisions, verbatim

From issues/chart/topic-theme-fit/forks/fit.md `## Taken` (A's pick under autopilot, 2026-11-11, and the operator's correction of 2026-11-13):

- 2a. Reason: counts, the seeded draw and the group search keep their existing proofs (signpost 3a). Rejected: 2b final pages (the model would have to reproduce counts and exact pages), 2c hub groups only (groups are not unique and a broad hub can hold off-theme children).
- 3a. Reason: one class across the three pairs that use the same joint draw (signpost 1a). Rejected: 3b and 3c (the mix-up stays on the other site types).
- B2 Shape: one row per config site, `{site_id, record_ids, qa_topics, qa_question_slugs}`. Sites without these page kinds have empty lists. Ids are the existing ones: `record_id`, the QA topic string, the question slug. Membership decides, not list order.
- B3 `build-pools.ts` takes the judgments as a second input, freezes them with the candidate pools into `00-network/pools/topic-ownership.json` bound to the config hash and the three stock files, and runs the existing parity gate over the owned stock. No new preview, freeze or check command.
- B4 The planner draws only inside the site's owned stock: `previewSiteDraws` loads the bound ownership once for a not-live plan and passes it to `generateSitemap` through an explicit input, and `buildPages` filters records, QA topics and questions to it before the existing `jointSelection`, keeping pool order. Counts and the seeded draw stay.
- B5 Scripts check function only: valid site ids, one row per site, ids exist, no id owned twice (QA topics also by emitted slug), binding matches, and the shared prospective draw fills the seeded counts. No script checks meaning, wording, a score or a taxonomy.
- B6 Covered: topic hubs and articles, QA topics and questions, top-N lists and comparisons. Not covered: service and blog slug pools, geography, provider ranking, About, Contact, persona, name. A themed top-N list does not filter the provider ranking.
- B11 No live recorded plan moves. A planned network changes only when the operator runs the previewed replan. Other picks of a new plan may move because a smaller stock uses the random sequence differently. No padding to keep old positions.
- B12 The record and QA exclusions stay in the code for the live route. No done-criterion says whether the fitted route applies them. The plan may skip them there if that is less code.
- Foreclosed: a config pin field, a word-score matcher, model-picked final pages, hub-group-only ownership, a separate judged step after the pool build, ownership inside `pool-observations.json`, per-site pool directories, fit for a live network's update pages.

From issues/chart/topic-theme-fit/forks/shortage-and-recording.md `## Taken` (operator, 2026-11-13T12:14:55Z, door t3k, `c4 1a 2a 3a`):

- 1: 1a. Refuse the pool build with site, page kind, need and count on hand. Findings R1, R2: the refusal already exists (`parityGate`, `POOL_DRAWS_FAILED`); the leaf carries site, kind, need and have through the one shared failure projection (`SitemapGenerationError`, `site-draws.ts` `previewFailure`, `build-pools.ts` `drawReport`). No new refusal code and no new capacity guard. Rejected 1b (nearest-related filler) and 1c (fewer pages).

Not in this leaf, with their owners: B1, B8, B9, B13 and the 2a requirement (theme-owned-research-plan); B7's live split and the activation for not-live plans (theme-owned-research-plan); B10 (predeploy-topic-stock-refresh).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: every criterion is proven by the leaf's own tests at the CLI boundary (`build-pools.ts`, `network-plan.ts`) or at `generateSitemap`, on temporary networks built inside the test; no model or outside call. Criterion 1 carries the deliberate break (ownership bypassed). Criterion 4 tests the group-size check at real target size with a too-small owned stock (must refuse) beside criterion 1's sufficient stock (must pass). No hand-copied list of another file's entries: tests read the pool and plan files they assert on. No machinery is built. Validation guidance (B): run the existing planner, anatomy and pool suites (`test:satellite-network-plan`, `test:satellite-anatomy`, `test:provider-discovery`); expectations change only for the richer failure lines of criterion 4. At 7f6b9be9a4 they gave 274 pass and 1 fail, 27 pass, 146 pass; the one failure (`one link-plan schema > the write-network-link-plan copy is gone and no file references its path`) is outside this leaf (forks/shortage-and-recording.md F-HEAD).

## Leaf architecture

Owned surfaces:

- New: ownership schema (under `.claude/workspaces/seo/satellite-network/schemas/`) and one library beside `lib/pool-paths.ts` that parses, checks (B5) and loads the record; one `ArtifactPrefix` value `TOPIC_OWNERSHIP` in `artifact-contract.ts`.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: `GenerateInput` gains an optional owned-stock input; `buildPages` filters before `jointSelection`. `SitemapGenerationError` details carry `page_kind`, `need` and `have` for every pool-size and group-capacity code (today the pool-size codes carry `pool_size` and `required`, and the QA size guards carry only the niche).
- `.claude/skills/_shared/scripts/site-draws.ts`: `previewSiteDraws` accepts an explicit ownership argument and passes each site's stock to `generateSitemap`; `previewFailure` copies site, kind, need and have.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `--ownership <path>` beside `--observations`; `buildFiles` stages `topic-ownership.json` with the candidate pools; `parityGate` passes the staged ownership to the prospective draw; `drawReport` prints site, kind, need, have.
- `network-plan.ts` `poolHashes` already hashes every file under `pools/`; no change there. `network-plan` gets the ownership only in theme-owned-research-plan, which loads the frozen record; this leaf proves the draw through the real pool build and the shared preview called with an explicit ownership (B,C,D).

Consumers of changed state:

- `network-plan.ts` `runPlan` and `planSites` call `previewSiteDraws`; with no ownership argument they behave as today (criterion 5).
- `build-pools.ts` `runRecordedBuild` and `runRecordedCheck` (citations-only on a recorded network) are not changed here. Open for the plan: whether `--ownership` on a recorded network is refused or ignored in this leaf; predeploy-topic-stock-refresh owns that route later.

Exclusions: no research instruction, no model call, no required ownership (theme-owned-research-plan); no change to persona, name, contact, slug, provider or geography draws.

Dependencies: none.
