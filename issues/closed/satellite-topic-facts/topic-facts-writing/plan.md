# Plan: topic-facts-writing

Topic pages state checked facts with publisher credit. `prepare-briefs.ts` embeds each page's full excerpt records in its brief, the writer states facts in prose naming the publisher, and one shared check binds the stated passages to evidence `topic_bindings` at assembly and verify. Debate is off (`debate: "no"`), so this plan synthesizes directly from brief, design and live surfaces. The design's autopilot picks (`1a 2a 3a`) are binding. Q3 (the uncovered-page halt) is owned by `topic-facts-research` and is out of scope here.

## Decisions

- **D1 Brief field.** `briefs/<slug>.json` gains optional `topic_facts`: the full `TopicFactsPage.facts` records (`{id, excerpt, source_url, publisher, observed_at, capture_sha256}`) copied verbatim from `00-network/topic-facts.json`, emitted only when a `pages[]` entry exists for `site_id + '/' + slug`. Schema optional so old networks still parse; the research leaf's `--check` binding is what guarantees topic pages always have entries. `prepare-briefs.ts` loads the file once in `main` (`loadTopicFacts`, absent file → `null`, parse errors propagate as `TOPIC_FACTS_INVALID`) and passes a `Map<siteId+'/'+slug, TopicFactsPage>` into `briefJson`.
- **D2 Evidence field and shared check.** `page-evidence.schema.json` gains optional `topic_bindings`: `array of {fact_id: string, passage: string}`, `additionalProperties: false`, `minLength: 1` each. New exported `TopicBinding` type plus `assertTopicBindings(bindings: TopicBinding[], facts: TopicFact[], body: string)` in `content-weaver-contract.ts`, mirroring `assertClaimBindings`: entry `fact_id` absent from `facts` → throw `TOPIC_BINDING_UNKNOWN_FACT: <fact_id>: <passage>`; entry `passage` not a substring of the final body → throw `TOPIC_BINDING_PASSAGE_ABSENT: <fact_id>: <passage>` — both diagnostics carry id and the binding's passage verbatim, so the emitted finding names page (its own entry), id and passage as criterion 2 requires. Both kinds map to `links` in `CLAIM_CHECK_KIND` (assemble-page) and `ITEM_KIND` (verify-network). A present non-array draft/evidence value is `topic_bindings_missing` (kind `links`), mirroring `claim_bindings_missing`.
- **D3 Call sites for the shared check.** `assemble-page.ts`: inside the `if (hashMatches)` block after the claim-binding `if/else`, `assertTopicBindings` on the draft's `topic_bindings` against `brief.topic_facts ?? []`; schema change lets `topic_facts`/`topic_bindings` through both validators. `verify-network.ts` `checkPage`: inside `if (staleGen.length === 0)` after the same `if/else`, against the page's `00-network/topic-facts.json` entry (`site.topicFacts`), so verify rechecks source of truth, not the brief copy. The check never requires bindings to exist; it only rejects wrong ones.
- **D4 Publishers on the allowlist, three places.** `buildPageProperNounAllowlist(allowlist, title, sitemapPage, extra?: string[])` gains an optional fourth param unioned into the returned sorted set (existing call sites pass nothing). Prep: `briefJson` passes the facts entry's `publisher`s. Assembly: passes `brief.topic_facts`'s publishers so a brief baked without them still passes (the `provider_context` precedent). Verify `checkPage`: passes `site.topicFacts`'s publishers for the slug. `home-display.ts` and the dilutor-choice repair call keep the three-arg form.
- **D5 Repair briefs.** `repairBrief` keeps the prep-brief copy path (`topic_facts` rides `...prep`); on the reconstruction path it reloads them from `site.topicFacts`. Both paths then attach `topic_bindings` read from the page's current evidence file when it parses as an array. New verify codes (`topic_binding_unknown_fact`, `topic_binding_passage_absent`, `topic_bindings_missing`) already map to `links`, so emit needs nothing else.
- **D6 Writer rule stated once.** `kit/quickref.md` `## Writing brief` gains exactly one line, the only place writers see the rule: state facts from `topic_facts` in prose naming the publisher (never a link), and record each stated fact in the evidence draft's `topic_bindings` as `{fact_id, passage}` with `passage` equal to the printed text. No page-kind subroutine carries `topic_facts`. `write-satellite-batch/SKILL.md` gains a repair-side instruction (re-judge fact passages on units whose repair brief carries `topic_facts`/`topic_bindings`), not the write rule. `repair-paragraphs.md` and `repair-links.md` each gain `topic_binding_*` bullet resolutions since a repair entry carries every finding of the page.
- **D7 Review lane.** `write-review-copy/subroutines/lanes/satellite.md`: the Facts bullet gains the brief's `topic_facts` excerpt records and the draft's `topic_bindings`; step 2 gains re-judging each stated fact against its excerpt record and updating `topic_bindings` with the edits. `check-review-edit.ts` needs no change: `topic_bindings` is not a recorded invariant.
- **D8 Seed facts through the producer's own composition.** New `fixtures/client-voice-spine/scripts/capture-topic-facts.ts` builds `seed/artifact/00-network/topic-facts.json` by calling `buildTopicFactsFile` directly over a `BoundFactsInput` it constructs — the CLI `--freeze` path can't run on the seed because `pages_sha256` binds `previewSiteDraws` and the seed's empty `page-records.json` makes the draw fail. Hashes come from the committed seed files: `configHash(seed satellite-network-config.json)`, `pagesHash` over `SiteDrawResult`s reshaped from the committed `sitemap.json` (status `drawn`), `citationsSha256(seed/artifact/00-network/citations.json)` (new file, both dilutor URLs, CDC entry carrying `publisher`), `capturesSha256(readCaptures(00-network))`. The builder captures the one bound dilutor URL (`https://www.cdc.gov/falls/`, from `dilutors.json`) through `runCapture`, then freezes the committed `00-network/topic-facts-judgments.json` (excerpts verified verbatim against the capture by `buildTopicFactsFile` itself) and stamps `recording` `{revision, captured_at, command}` before `parseTopicFacts` validation. If the CDC capture lands `usable: false` the builder fails loudly — that is a blocker for the operator, not a silent gap (readiness grant covers the anonymous GET).
- **D9 Re-recordings.** `record-satellite-write-stage.ts` `GRANT` becomes `2026-10-23 operator grant, satellite-topic-facts topic-facts-writing`; the spine test `(d2)` assertion matches. After the writer re-record, `review-plants.ts` satellite `find` strings are re-pointed at the new article body (`applyReviewPlants` throws on any miss, so they must be updated first), then `capture-review.ts --case record --lanes satellite` and `--case cleanup`. Both recorders cap at the granted ≤3 attempts.
- **D10 Outbound surface unchanged.** No link-plan, dilutor-count or outbound-allowlist edits; a link to a fact's `source_url` is just another `outbound_link_unplanned`. No `TOPIC_NUMBER` guard (design 3a). Fact-source URLs are not added to `dilutors[]`.

## Read-first

- `issues/open/satellite-topic-facts/topic-facts-writing/{brief.md,design.md,readiness.yaml,state.yaml}`
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertClaimBindings` (~870), `buildPageProperNounAllowlist`, `CLAIM_CHECK_KIND`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `Brief`/`EvidenceDraft` (~126-152), draft guard (~398), `if (hashMatches)` checks (~576)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `briefJson` (~824), `main` loop (~624)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `ITEM_KIND` (~113), `loadInputs` (~297), `loadSite` (~319), `checkPage` (~448, allowlist ~477, stale-gated checks ~575), `repairBrief` (~1201), `SiteCtx`
- `.claude/skills/write-satellite-content/data/{page-brief.schema.json,page-evidence.schema.json}` — both `additionalProperties: false`
- `.claude/skills/write-satellite-content/kit/quickref.md` (`## Writing brief`), `write-satellite-batch/SKILL.md`, `subroutines/targeted/{repair-paragraphs,repair-links}.md`, `write-review-copy/subroutines/lanes/satellite.md`, `write-review-copy/scripts/check-review-edit.ts`
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `TopicFact`/`TopicFactsPage`/`loadTopicFacts`/`parseTopicFacts`/`buildTopicFactsFile`/`runCapture`/`readCaptures`/`capturesSha256`/`captureFileName`/`TOPIC_PAGE_KINDS`; `dilutor-contract.ts` `pagesHash`/`configHash`/`citationsSha256`; `schemas/{topic-facts,citations}.schema.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/` — `satellite-write/seed/` (sitemap, dilutors.json, `00-network/` pools), `scripts/capture-review.ts` (`placeSatellite`, `rebindSatellite`, `stage4Files`), `review-plants.ts`, `../workflow/scripts/record-satellite-write-stage.ts` (`GRANT`, `placeSeed`)
- `.claude/hooks/tests/client-voice-spine.test.ts` — satellite lane ~(a)–(f) (~1471+), `expectSatelliteVerifies`, stage-5 review loop
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `execTopicFacts` (~272): fixture facts already real, no change
- `.claude/skills/write-satellite-content/test/{verify-network,assemble-page,prepare-briefs,prepare-briefs-live-plan,content-batch-schemas,content-weaver-contract}.test.ts` — fixture shapes to extend
- `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, `learnings/LESSONS.md`

## Units and waves

### Wave 1 (three parallel workers)

- **U1 Contract, schemas, assembly.** `content-weaver-contract.ts` (`TopicBinding`, `assertTopicBindings`, allowlist `extra` param), `page-brief.schema.json` (`topic_facts`, `topic_bindings`), `page-evidence.schema.json` (`topic_bindings`), `assemble-page.ts` (`Brief.topic_facts`, draft guard, shared check, publisher union, `CLAIM_CHECK_KIND`). Tests in `assemble-page.test.ts`, `content-batch-schemas.test.ts`, `content-weaver-contract.test.ts`.
- **U2 Writer and repair docs.** `quickref.md` rule line; `write-satellite-batch/SKILL.md` repair instruction; `repair-paragraphs.md` + `repair-links.md` `topic_binding_*` bullets; `write-review-copy/subroutines/lanes/satellite.md` facts/bindings lines; `write-satellite-content/SKILL.md` allowlist paragraph (~line 118). New `test/topic-fact-docs.test.ts` asserting the rule lives only in the quickref section and the update instructions live in the named files.
- **U3 Seed facts builder.** `fixtures/client-voice-spine/scripts/capture-topic-facts.ts` (new), `seed/artifact/00-network/citations.json`, `topic-facts-judgments.json`, `captures/<sha>.json`, `topic-facts.json` — all committed.

### Wave 2 (serial, needs U1+U3)

- **U4 Prep and verify.** `prepare-briefs.ts` (load facts once, `briefJson` `topic_facts` + publishers), `verify-network.ts` (`Inputs.topicFacts`, `site.topicFacts`, `checkPage` publishers + shared check + `topic_bindings_missing`, `ITEM_KIND`, `EvidenceDoc.topic_bindings`, `repairBrief` attach/reload + publisher union on reconstruction). Tests in `prepare-briefs.test.ts` (tmp net + planted facts: topic-page brief carries records, non-topic none), `prepare-briefs-live-plan.test.ts` (fixture briefs gain `topic_facts`; publisher-union recompute ~line 210), `verify-network.test.ts` (both binding codes → repair entry + repair brief carries `topic_facts`/`topic_bindings`; unlisted publisher → `unknown_proper_noun`).

### Wave 3 (serial, needs U4)

- **U5 Recordings and spine assertions.** Run `record-satellite-write-stage.ts` (≤3 attempts) — its real prep now emits `topic_facts`, real verify runs the shared check, and it fails loudly if the writer emits no bindings. Update `review-plants.ts` satellite finds, run `capture-review.ts --case record --lanes satellite` (≤3) then `--case cleanup`. `client-voice-spine.test.ts`: grant line in `(d2)`; new assertions — article brief carries `topic_facts` and its allowlist contains the publisher (criterion 6); recorded article evidence carries non-empty `topic_bindings` whose passages are verbatim in the page (criterion 2); after-review article evidence bindings still resolve against `topic_facts` and the removed-claim passage carries no binding (criterion 7). `expectSatelliteVerifies` needs no edit — it already runs the real assemble/verify.

## Checklist (per unit)

- Read the skill, brief and design files before editing; re-read the touched surface's neighbors before cutting code.
- `bun run framework:verify:cheap` (under flock) after each unit lands; full suite green at final commit.
- Every touched test/fixture path gets a `Test-Change: <path> <reason>` trailer on its commit; the frozen-path gate names the missing lines verbatim.
- No mocks of auth, no fake sessions; model-facing recordings are re-recorded real, never edited.
- Missing resource or refused grant → report the gap, never route around it.

## Criterion-to-proof map

| # | Criterion | Proof command and test (all authored red; logs under `implementation/check-red-*.log`) | Size | Rerun trigger |
|---|-----------|-------|------|---------------|
| 1 | Prep embeds the page's excerpt records; repair briefs reload them | `bun test` `prepare-briefs.test.ts` topic-vs-non-topic case, `verify-network.test.ts` repair-brief cases, `prepare-briefs-live-plan.test.ts` B2 real-facts block; `red-prep-verify`, `red-live-plan` | seconds | `prepare-briefs.ts`, `verify-network.ts` `repairBrief`, schema |
| 2 | Writer states facts with publisher credit; bindings pass assembly+verify | `content-weaver-contract.test.ts` `assertTopicBindings` describe, `assemble-page.test.ts` `topic-facts assembly`, `verify-network.test.ts` binding-code cases; spine (g) recorded-evidence assertion replays the sonnet-5-5/high write recording | seconds (spine leg minutes) | contract, assembly/verify call sites, recording re-run |
| 3 | Publisher joins the allowlist at all three stages | contract `extra` test; `assemble-page.test.ts` unlisted-publisher case; `verify-network.test.ts` same; spine (g) recorded brief lists the publisher | seconds | `buildPageProperNounAllowlist`, its three call sites |
| 4 | No link-plan/dilutor/outbound change | `assemble-page.test.ts` fact-source-link case lands `outbound_link_unplanned`; existing outbound tests stay green; zero diff on link-plan/dilutor paths | seconds | link-plan, dilutor, outbound-allowlist diffs |
| 5 | Fact rule only in the writing brief | `topic-fact-docs.test.ts` (rule-once count across every prose file a satellite writer reads) | seconds | any quickref/SKILL/subroutine/lane edit |
| 6 | Seed facts from a real CDC capture; recordings assert the brief, stated fact, zero repairs | U3 `capture-topic-facts.ts` artifacts committed; spine (g) asserts the fresh brief carries the verbatim records, the recorded evidence binds them and the published page names the publisher; spine (e)/(h) keep zero repairs | hours for the recording run; seconds to replay | seed, recorder, quickref rule |
| 7 | Satellite review judges vs excerpts, drops overstatements, re-judges bindings | `lanes/satellite.md` lines; re-recorded opus-5-5/medium review; spine stage-5 (i) after-tree bindings still resolve; (a)/(e) planted CDC overstatement is gone and logged | hours for the recording run; seconds to replay | lane text, `capture-review.ts`, `topic-facts.json` |
| 8 | Repair units carry records + bindings; repairs re-judge | `verify-network.test.ts` repair-brief assertions on copy and reconstruction paths; `topic-fact-docs.test.ts` repair-bullet/batch-SKILL assertions | seconds | `repairBrief`, repair subroutine texts |

## Red evidence (during implementation)

Every planned case authored red against the unmodified scripts; failing output is in `implementation/red-run.md` and the cited check logs.

- `check red-contract: 1` — schema rejects `topic_facts`/`topic_bindings`; `assertTopicBindings` and the allowlist `extra` param are absent; doc surfaces lack the rule, bullets and clauses (criteria 1/2/3/5/8 proofs red).
- `check red-assemble: 1` — all six `topic-facts assembly` cases fail on `ASSEMBLY_BRIEF_SCHEMA_INVALID` (criteria 2/3/4 proofs red).
- `check red-prep-verify: 1` — prep emits no `topic_facts`, verify emits no `topic_binding_*` codes and no repair-brief fields (criteria 1/2/3/8 proofs red).
- `check red-live-plan: 1` — real fixture `00-network/topic-facts.json` records reach no brief (criterion 1 proof red).
- `check red-spine: 1` — (d2) grant, (g) seed facts, review (a)/(e)/(i) all red against the old recording and absent seed files (criteria 4/6/7 proofs red).
- U5 note: spine (a) also goes red the moment prep bakes `topic_facts` (fresh briefs gain a field the recorded briefs lack) — expected, U5 restores it by re-recording.

## Slow-run restart boundaries

- Cheap checks run under flock per `akrogon.yaml`; `bun test` file-scoped runs are the iteration loop, `akrogon verify` is the gate.
- `record-satellite-write-stage.ts` (~$0.51, sonnet-5-5/high child) and `capture-review.ts --case record --lanes satellite` (~$0.85, opus-5-5/medium child) each ≤3 attempts per the readiness grant; on third failure the unit reports the attempt log as a blocker instead of retrying.
- The seed builder's CDC fetch is the only anonymous network call; `capture-review.ts --case cleanup` removes the scratch consumer.
- The spine test's recorded-assembly leg is slow (real assemble+finalize+verify); a mid-run kill reruns the whole `bun test` file — no partial state persists outside tmpdirs.

## Verification

`akrogon verify` on the final commit: `akrogon guard own-modules && bun run framework:verify:cheap` (flock + `bun install --frozen-lockfile --backend=copyfile`). Final proof runs every deterministic stage real: prep (`prepare-briefs` spine test (a)), assembly+finalize+verify (spine (e), `expectSatelliteVerifies`), the facts stage (`execTopicFacts` in `run-fixture-network`), and both model-facing recordings replayed under their pins.

## Implementation notes

- **Repair scope.** If a `topic-facts-research` bug surfaces (schema rejections, binding hashes), the slow-run rule applies: fix in-branch only when it blocks this leaf's own done criteria and record it in the report; otherwise file it back.
- **Seed `pages_sha256`.** The builder must reshape `SiteDrawResult`s from the committed sitemap exactly as `pagesHash` consumes them (`site_id`, `status: 'drawn'`, `sitemap`); confirm field set against `pagesHash` in `dilutor-contract.ts` before writing.
- **Publisher name.** Use the citation `publisher` (e.g. `Centers for Disease Control and Prevention`) — the allowlist matches verbatim, so the committed publisher is the name the writer may print.
- **Update cycles.** `resolveSiteIdeas` briefs go through the same `briefJson`, so an open-cycle topic-page brief gets `topic_facts` identically; no special-casing.
- **No extra guards.** Old networks without `topic-facts.json` keep passing prep and verify (empty lookups); the upstream `--check` halt owns freshness.
