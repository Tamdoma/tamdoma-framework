# Fit: who decides it, what is recorded, which pages, which networks

## Question

1. Who decides which topics belong to which site?
   - 1a One model judgment at research time, over the whole network. Research reads each site's `persona_angle` and `target_keywords`, gathers sourced subjects for each site's theme, and records which records each site owns. The planner script draws only inside a site's own records.
   - 1b A script scores each record's words against the site's words and picks the best matches.
   - 1c The operator pins topics per site in the config.
   - 1d Record only, no change.
2. What does the judgment record?
   - 2a The stock each site may draw from, by record id, sections and children both. The page counts and the seeded draw inside that stock stay as today.
   - 2b The final pages of each site. The seeded section search is removed for these page kinds.
   - 2c Hub groups per site only. Children follow their group.
3. Which page kinds get a fitted pick?
   - 3a Every pool-drawn content kind: topic hubs and articles, QA topics and questions, top-N lists and comparisons.
   - 3b Topic hubs and articles only. The other kinds are recorded as the same class, not fixed.
   - 3c Topic hubs, articles, QA topics and questions. Top-N lists and comparisons stay as today.
4. How does a network that is planned and never deployed get the fitted pick?
   - 4a Research can run again for a network that is not live: it gathers missing stock for the themes and writes the judgment over the existing pool. The open predeploy replan route then rebuilds the plan. The config is not edited.
   - 4b New networks only. A planned network keeps its pick unless it is torn down.

### Carries

- Session signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A network still being built must be able to receive fixes, a live one stays as it is. This repo only. The operator decides every change to what blocks.
- in-flight-plan-upgrade (CHART.md `## Forks taken`, `## Off route`): a replan before first deploy may change what the planner picks, shown in a preview, never a domain. A config edit before first deploy stays refused (`CONFIG_HASH_MISMATCH`). Config bytes, config hash and seeds do not change. Live means any deployed site or unresolved deploy attempt in the whole network.
- network-distinct-values scope 1a ("the draws stay"): reopened here for topic selection only. The other draw channels are not merged or changed.
- satellite-binding-seed: the ledger's config hash is the seed of record.
- Merged map: slots/map-merged.md, points M1 to M14 and X1 to X5.
- The shortage question (what happens when a site has too few on-theme records) and the paid recording are not in this fork. They are the operator's and sit in forks/shortage-and-recording.md.

## Findings

Exchange: slots/fit-A.md, slots/fit-B.md (blind), slots/fit-merged.md, slots/fit-rebuttal-B.md. Both slots picked 1a, 2a, 3a, 4a on their own.

Research (all better-than-training, read 2026-11-11 unless marked):

- R1 `generate-sitemap.ts` `seedDigest`, `jointSelection`, `buildPages`: sections and children are picked by a seeded shuffle with no theme input. Changed: confirmed the report, so the question is who supplies the theme, not whether. (A,B)
- R2 config schema `$defs.site.required` and a grep over `.claude`: `persona_angle` and `target_keywords` are required and read by no script. Changed: the theme signal already exists, so 1c (a new pin) lost its reason. (A,B)
- R3 `subroutines/discovery/search-pools-citations.md` Procedure step 2: research searches by industry only. Changed: fit needs stock gathered per theme too, which made 1a include a themed top-up. (A,B)
- R4 `build-pools.ts` `main`, `buildFiles`, `parityGate`: a fresh pool is staged and the shared prospective draw must pass before any file is committed. Changed: the judgment has to exist at build time, so it cannot be a finalize step after the build. (B)
- R5 fixture README lines 44 to 58: `pool-observations.json` is a live research recording replayed into the real build, and `topic-facts-judgments.json` is a committed judgments file. Changed: the judgment gets its own file and its own subroutine so the search instruction and its recording keep their bytes. (A; B accepts the mechanism and holds that unchanged bytes alone do not prove the old recording stays valid, rebuttal R1. Carried to forks/shortage-and-recording.md as a check before the paid call is named.)
- R6 `build-pools.ts` `runRecordedBuild`, `runRecordedCheck`, `finalize/build-pools-file.md` Procedure, `site-draws.ts` `isPlanRecorded`: research on a planned network touches citations only. Changed: 4a needs a new not-live arm, which the replan leaves do not promise. (A,B)
- R7 `lib/deployed-set.ts` `networkLiveStatus`, `network-plan.ts` `runPlan` at HEAD 9844951c89: the shared live test, the live refusal and `--preview` are merged. replan-walk is still in planning. (B)
- R8 `network-plan.ts` `poolHashes`: every file under `pools/` is already hashed into the plan input. Changed: the frozen ownership file lives under `pools/` and needs no new binding reader. (B)
- R9 practitioner tier, web search 2026-11-11 ("LLM classification vs keyword matching"): company write-ups only (GetYourGuide's move from rules to one model judgment per product and category, https://www.zenml.io/llmops-database/scaling-product-categorization-from-manual-tagging-to-llm-based-classification; a competitor-classification write-up reporting a 4.4% regex hit rate, https://ryansmedstad-com.pages.dev/insights/ai-lessons-from-building-competitor-discovery-system). They agree a word rule fails on meaning. Changed nothing. No named practitioner source on topic assignment across a site network was found.
- R10 B's probe (slots/map-B.md F28, temp folder, deleted): today's generator on a synthetic three-theme pool gives every site a mix of all three themes while ids stay disjoint. It is the deliberate-break case for the proof.

Remaining differences after the rebuttal: none on the picks. B's rebuttal R2 is adopted (the new subroutine owns the themed top-up queries). B's R3 wording is adopted (no live plan moves, a planned network changes only when the operator runs the previewed replan).

## Taken

A's pick under autopilot, 2026-11-11 (not operator words): 1a, 2a, 3a, 4a.

- 1a. Reason: the fit is a question of meaning, and the session's direction puts a model's judgment there and keeps scripts on function (signposts `## Taken`, 2026-11-11 direction, and signpost 1a: it removes the class, a pick that ignores what the site is about). Rejected: 1b word score (brittle on meaning, grows a synonym list), 1c config pin (changes hash and seeds, cannot reach a planned network, restates `persona_angle`), 1d record only (#583 stays).
- 2a. Reason: counts, the seeded draw and the group search keep their existing proofs (signpost 3a). Rejected: 2b final pages (the model would have to reproduce counts and exact pages), 2c hub groups only (groups are not unique and a broad hub can hold off-theme children).
- 3a. Reason: one class across the three pairs that use the same joint draw (signpost 1a). Rejected: 3b and 3c (the mix-up stays on the other site types).
- 4a. Reason: a network still being built must be able to receive fixes (signpost 6), and the reported network is in that state. Rejected: 4b.
- Standing consultant dissent: none.
- Final-shape check: not sent. The pick adds no mechanism beyond slots/fit-merged.md and B's own rebuttal points R1 to R3, which B wrote.

Binding decisions carried into the leaves:

- B1 The judgment is one model pass over the whole network, made in its own research subroutine that runs after the pool search and before the pool build. It reads every site's `persona_angle` and `target_keywords` together, with `working_title` and domain as context only. It writes `00-network/topic-ownership-judgments.json`. `subroutines/discovery/search-pools-citations.md` and `pool-observations.json` keep their bytes.
- B2 Shape: one row per config site, `{site_id, record_ids, qa_topics, qa_question_slugs}`. Sites without these page kinds have empty lists. Ids are the existing ones: `record_id`, the QA topic string, the question slug. Membership decides, not list order.
- B3 `build-pools.ts` takes the judgments as a second input, freezes them with the candidate pools into `00-network/pools/topic-ownership.json` bound to the config hash and the three stock files, and runs the existing parity gate over the owned stock. No new preview, freeze or check command.
- B4 The planner draws only inside the site's owned stock: `previewSiteDraws` loads the bound ownership once for a not-live plan and passes it to `generateSitemap` through an explicit input, and `buildPages` filters records, QA topics and questions to it before the existing `jointSelection`, keeping pool order. Counts and the seeded draw stay.
- B5 Scripts check function only: valid site ids, one row per site, ids exist, no id owned twice (QA topics also by emitted slug), binding matches, and the shared prospective draw fills the seeded counts. No script checks meaning, wording, a score or a taxonomy.
- B6 Covered: topic hubs and articles, QA topics and questions, top-N lists and comparisons. Not covered: service and blog slug pools, geography, provider ranking, About, Contact, persona, name. A themed top-N list does not filter the provider ranking.
- B7 Proposed, not taken here: a not-live plan requires the ownership. It is a new refusal, so it is the operator's (forks/shortage-and-recording.md question 2). Taken here: a live network keeps today's path and needs no ownership, and the split between the two is the shared live test (`networkLiveStatus`), never a missing file read as "feature off".
- B8 The new subroutine owns the themed top-up: when the gate names a short site, it searches that site's theme under the existing source, value, group and probe rules, then judges again. What the gate does on a shortfall is the operator's (forks/shortage-and-recording.md).
- B9 A conflict between `persona_angle` and `target_keywords` gets no automatic precedence. The model reports it for a decision.
- B10 A planned, never-deployed network: prospective research (`--pages plan`) may add topical stock to the frozen pool and freeze ownership. Existing ids and order stay, additions append in source order, other pools are untouched, a repeat run gives the same stock, an existing id is never overwritten. Then dilutor fit and topic facts are judged again for the new pages, and the open replan route previews and rebuilds the plan. Config bytes, config hash, seeds and domains do not change.
- B11 No live recorded plan moves. A planned network changes only when the operator runs the previewed replan. Other picks of a new plan may move because a smaller stock uses the random sequence differently. No padding to keep old positions.
- B12 The record and QA exclusions stay in the code for the live route. No done-criterion says whether the fitted route applies them. The plan may skip them there if that is less code.

Foreclosed: a config pin field, a word-score matcher, model-picked final pages, hub-group-only ownership, a separate judged step after the pool build, ownership inside `pool-observations.json`, per-site pool directories, fit for a live network's update pages.

Operator correction, 2026-11-13T12:14:55Z, door t3k, verbatim, given with the shortage-and-recording answer: "loosen the themes, don't make it too strict". It changes B1 and B8 and the recording proof. Final shape checked by B, C and D in three rounds (slots/fit-final-shape.md, -2.md, -3.md; returns slots/fit-final-check-B.md, -C.md, -D.md, fit-final-check-2-*.md, fit-final-check-3-*.md; the third round returned none from all three). Binding from 2026-11-13, replacing B1 and B8 above; B2 to B7 and B9 to B12 stand:

- B1 (corrected) The judgment is one model pass over the whole network, made in its own research subroutine that runs after the pool search and before the pool build. It reads every site's `persona_angle` and `target_keywords` together, with `working_title` and domain as context only. It writes `00-network/topic-ownership-judgments.json`. `subroutines/discovery/search-pools-citations.md` and `pool-observations.json` keep their bytes.
  - [C1] (C) It reads each theme broadly: the named subjects plus the closely related subjects in the same subject or service family, problem area or audience. A record does not need to repeat the persona or keyword words. Medical example on the reported network: the knee, hip and shoulder site may own elbow, ankle and sports-injury joint pages; the PRP and prolotherapy site may own other regenerative injection pages.
  - [C2] (B,C,D) A record is kept away from a site only when it is outside that site's own broad subject area. A record inside two sites' areas is C3's case. Example: PRP for the knee is outside the spine site's area, so the spine site never owns it; the joints site or the PRP site may.
  - [C3] (C,D; rev 3 C) A record inside more than one site's area goes to exactly one of them, never two. C2 comes first: a record is never assigned to a site whose broad area it is outside, not even to keep a group together. Among the sites whose area holds the record, groups break the tie: a child record goes to a site that owns a section of its group, and a section goes with the children it needs. A child counts toward a site's fill only when that site owns a section of its group. The first judgment uses no need figures. On a re-judgment, the gate's shortfall line for a site is the need, and an overlap record goes to the short site when it fills that shortfall.
- B8 (corrected) The new subroutine owns the themed top-up.
  - [C4] (D; rev 3 D) For each (site, pair) shortfall the gate names, where a pair is topic hub with article, top-N list with comparison, or QA topic with question: one top-up pass over that site's broad subject area that gathers the pair together, sections and the children that name their group, the persona and keyword subjects first and then the related subjects from C1, under the existing source, value, group and probe rules (one pass may hold several queries), then one new judgment. A shortfall the gate names again for the same (site, pair) after its own top-up, whether on section size, child size or group match, refuses the pool build per shortage-and-recording 1a (site, page kind, need, count on hand). The loop ends with at most one top-up per site and pair. The gate keeps reporting the first failure per site, so a second short site or pair gets its own top-up when it is first named.
  - [C5] The broad reading is not a filler rule. A record outside a site's broad subject area is never assigned to fill a count; the operator did not pick 1b (nearest-related filler).
- B13 (new, recording proof)
  - [C6] (C,D) The recording proof's test-authored record-to-theme map lists: core records of each theme, records clearly inside one sibling's area only, `either` records inside two areas, and clear no-site records, including at least one nearest-related filler candidate for the planted short theme. Core and sibling-only records pass only on their site; no-site records pass only unowned; `either` records pass on any of their sites or unowned. The planted short theme stays short with every core, adjacent and `either` record that could go to it counted under the group fill test. The proof also checks that the short site's final owned stock holds at least one record that was not planted, and that the real pool build and prospective draw pass. The deliberate break stays: today's generator (forks/fit.md R10) gives sites sibling-only records and fails the map.
  - Not adopted (A): C's rule that an `either` record must go to the short site whenever that site needs it. After the top-up the short site may fill from newly found records, so an `either` record on a sibling or unowned is valid; the real build and draw passing is the proof that need was met.
- Standing consultant dissent: none.
