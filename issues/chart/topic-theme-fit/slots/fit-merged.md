# Merged notes: fork fit

Merged by A, 2026-11-11, from slots/fit-A.md and slots/fit-B.md. Tags name the slots that wrote the point.

## Q1 Who decides

- 1a (A,B) One model judgment over the whole network at research time, using each site's `persona_angle` and `target_keywords`, with name and domain as context. The script never judges meaning. Cost: one more judged input per network research, and a paid recording decided in the later fork.
- 1b rejected (A,B): a word score misses meaning and needs synonyms and thresholds.
- 1c rejected (A,B): a filled pin changes config hash and seeds, a bound config cannot be edited, and it restates `persona_angle`.
- 1d rejected (A,B): #583 stays.
- (B) The judgment is frozen by `build-pools.ts` `buildFiles` into `00-network/pools/topic-ownership.json`, bound to the config hash and the three pool files. `network-plan.ts` `poolHashes` already hashes every file under `pools/`, so the plan binds to it with no new reader. One schema and one small library beside `lib/pool-paths.ts`. No new preview, freeze or check command.
- (B) Planner wiring: `previewSiteDraws` loads the bound ownership once for a not-live plan and passes the site's stock to `generateSitemap` through a new explicit input. `buildPages` filters the record pool, QA topics and questions to that stock before the existing `jointSelection`, keeping pool order. `build-pools.ts` `parityGate` stages ownership with the candidate pools and runs the same prospective draw.
- (A,B) Script checks of function only: valid site ids, one row per site, ids exist, no id owned twice (QA topics compared by emitted slug too, B), binding matches, and the shared prospective draw fills the seeded counts. No check of meaning.
- (B) A conflict between `persona_angle` and `target_keywords` gets no automatic precedence rule. The model reports it for a decision.

## Q2 What is recorded

- 2a (A,B) Per site, the ids it may draw from, sections and children both. Counts, the seeded draw and the group search stay. (B) Membership decides, not list order: reordering the id lists gives the same plan.
- 2b rejected (A,B): the model would have to reproduce counts and exact pages, a larger change for no better fit.
- 2c rejected (A,B): groups are free strings, several hubs can share one, and a broad hub can hold off-theme children.
- (A,B) A record no site owns stays in the pool and is not drawn by a fitted site. A broad site owns broadly, judged against all peers.

## Q3 Which kinds

- 3a (A,B) The three pairs: topic hubs and articles, QA topics and questions, top-N lists and comparisons. (B) The word "every" means these three pairs only. Service and blog slug pools, geography, provider ranking, About and Contact are not fitted.
- (B) A themed top-N list changes list and comparison subjects. It does not filter the provider ranking. Whether a specialist comparison site needs specialist provider evidence is a separate product question.
- 3b and 3c rejected (A,B): the same mix-up stays on the other site types.

## Q4 Planned networks

- 4a (A,B) Research on a recorded network is citations-only today (`build-pools.ts` `runRecordedBuild`, `runRecordedCheck`, `finalize/build-pools-file.md` Procedure). For a network that is recorded and not live, prospective research (`--pages plan`) may add topical stock and freeze ownership. Live keeps today's behavior. The live test is the shared `networkLiveStatus` (`lib/deployed-set.ts`) that the merged replan route uses. This is a promise the replan leaves do not make.
- (B) Stock merge contract: read the frozen stock, validate sourced additions, append in source order, keep existing ids and order, leave names, slugs, providers and neighborhoods alone, repeat runs give the same stock, a conflicting value for an existing id is not overwritten.
- (B) Route for a planned network: prospective research check and pool search, pool build with ownership, dilutor fit and topic facts with `--pages plan`, replan preview, enter the walk at network-plan, then the existing later steps. Owners: this chart for stock and ownership, predeploy-replan-route for preview and fresh plan, replan-walk for entry and later redo.
- 4b rejected (A,B).

## Other points

- (A,B) A smaller stock uses the random sequence differently, so other picks of a new plan can move (B: about slug, geo clusters, parent sections of provider reviews, and through shared slug exclusions a later site's about slug). Nothing recorded moves. No padding to keep old positions.
- (B) Existing not-live planner and pool fixtures without ownership fail once ownership is required. Their setup gets explicit ownership.
- (A,B) The main fixture has one info, one QA and one review site. If each owns its whole kind, its picks can stay as they are.

## Where the slots differ

- D1 Where the judgment is written.
  - (B) Inside the pool search step (`subroutines/discovery/search-pools-citations.md`), as a new `topic_ownership` member of `pool-observations.json`. Reason: `build-pools.ts` runs the prospective draw before it commits a fresh pool, so ownership must exist at build time. A finalize step after the build makes a loop or needs a partial build.
  - (A) As its own step after the pool build. Reason: the fixture's `pool-observations.json` is a live research recording made under the current search instruction. Changing that instruction, or adding a member to that file, makes the recording stale under the recorded-output rule. A fresh research recording gives a new pool, and then every recording after it is stale (written pages, homepage chain).
  - A's proposed reconciliation, for B to attack: keep B's build-time freeze and A's unchanged search recording. The judgment is its own small subroutine that runs after the search and before the pool build, and writes its own file, `00-network/topic-ownership-judgments.json`, in B's `topic_ownership` shape. `build-pools.ts` takes it as a second input beside `--observations` and freezes it into `pools/topic-ownership.json` with the candidate pools, inside the existing parity gate. `search-pools-citations.md` and `pool-observations.json` keep their bytes. The fixture gains one committed judgments file beside `topic-facts-judgments.json`, recorded from one real run of the new subroutine. When the gate names a short site, the new subroutine tells the model to gather more sourced records for that site's theme under the search step's existing rules, then judge again. Cost: narrow themes take a search, judge, top-up loop, because the first search is still by industry.
- D2 Exclusions on the fitted route.
  - (B) Do not accumulate or apply the record and QA topic and question exclusions on the fitted route. Disjoint ownership catches the repeat.
  - (A) Leave them. On the fitted route they exclude nothing, and skipping them is one more branch. They still serve the live route. Proposed: no done-criterion either way, and the plan may drop them on the fitted route if that is less code.
- D3 Split.
  - (B) Three leaves: `topic-stock-contract` (schema, library, generator input and filters, freeze and check of supplied ownership, opt-in, free proof), `theme-owned-research-plan` (the judgment instruction, required for not-live plans, carries the recording), `predeploy-topic-stock-refresh` (not-live recorded research adds stock and ownership, waits on replan-walk). Fold the first into the second if it turns out tiny.
  - (A) Two leaves: judgment plus draw together, then the planned-network leaf. A accepts B's three leaves: the first merges with its own free proof and needs no operator answer.

## Open for the later fork

- What happens when a site's owned stock cannot fill its counts (both slots assume a refusal for now, neither settles it).
- The one paid recording.
