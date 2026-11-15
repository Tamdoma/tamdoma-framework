# Brief 2: U2 topic ownership subroutine and research skill docs

## 1. Goal
A new research subroutine `discovery/topic-ownership` in `arch-discover-providers` judges once per network which frozen topic records fit each site's theme, writes `00-network/topic-ownership-judgments.json`, and runs the owned pool build with one bounded themed top-up per (site, pair). The route, the build step and the docs pass the judgments to `build-pools.ts --ownership`. Plan decisions D6, D7 (copied below). This text is the model-facing input of a paid recording, so it must be precise and complete.

## 2. Acceptance criteria
1. New file `.claude/skills/arch-discover-providers/subroutines/discovery/topic-ownership.md` holding, in the model's instructions (wording yours, content binding):
   - Inputs: `network_config_path`, `output_path` (the network's `00-network`).
   - Step 1, stock freeze: run plain `bun scripts/build-pools.ts --network-config <cfg> --observations <output_path>/pool-observations.json --output-dir <output_path>` (no `--ownership`). It writes pools and prints `ownership binding: <JSON>`; the judgments carry exactly that binding.
   - Step 2, judgment (B1): one pass over the whole network. Read every site's `persona_angle` and `target_keywords` together; `working_title` and domain are context only. Read the frozen `pools/page-records.json` (record_id, page_kind, group, title), `pools/qa-topics.json`, `pools/qa-questions.json`.
     - [C1] Read each theme broadly: the named subjects plus closely related subjects in the same subject or service family, problem area or audience. A record need not repeat persona or keyword words. Example: a knee, hip and shoulder site may own elbow, ankle and sports-injury joint pages; a PRP and prolotherapy site may own other regenerative injection pages.
     - [C2] Keep a record away from a site only when it is outside that site's own broad subject area. Example: PRP for the knee is outside a spine site's area, so the spine site never owns it.
     - [C3] A record inside more than one site's area goes to exactly one of them, never two. C2 first: never assign a record to a site whose broad area it is outside, not even to keep a group together. Among the sites whose area holds the record, groups break the tie: a child record goes to a site that owns a section (topic hub / top-N list / QA topic) of its group, and a section goes with the children it needs. A child counts toward a site's fill only when that site owns a section of its group. The first judgment uses no need figures; on a re-judgment, the gate's shortfall line for a site is its need, and an overlap record goes to the short site when it fills that shortfall.
     - [C5] The broad reading is not a filler rule: a record outside a site's broad area is never assigned to fill a count. Records no site fits stay unowned.
   - Output shape (B2): `{ "_schema_version": "1.0.0", "binding": <the printed binding>, "sites": [ {site_id, record_ids, qa_topics, qa_question_slugs} ] }`, one row per config site, empty lists for kinds a site lacks; ids are `record_id`, the QA topic string, the question slug; order does not matter. Schema: `.claude/workspaces/seo/satellite-network/schemas/topic-ownership.schema.json`.
   - B5: state the checks the script makes (valid site ids, one row per site, ids exist, no id owned twice, QA topics also by emitted slug, binding matches, the prospective draw fills the seeded counts). No script checks meaning.
   - B9: a conflict between `persona_angle` and `target_keywords` gets no automatic precedence; report it in the execution log for an operator decision.
   - Step 3, owned build: same command plus `--ownership <output_path>/topic-ownership-judgments.json`. Exit 0 writes `pools/topic-ownership.json`; done.
   - Step 4, top-up (B8/C4): on `HALT: POOL_DRAWS_FAILED` naming a site short in a pair (topic hub with article, top-N list with comparison, QA topic with question; the line names site, page kind, need, have): one top-up pass over that site's broad subject area that gathers the pair together (sections plus children naming their group), the persona and keyword subjects first, then the related subjects from C1, under the existing source, value, group and probe rules of `discovery/search-pools-citations.md` (link to it; one pass may hold several queries). Append the new sourced entries to `<output_path>/pool-observations.json` at the end of their arrays; existing entries and their order stay byte-identical. Then rerun step 1 (new binding), re-judge (C3 need rule), rerun step 3. At most one top-up per (site, pair); the gate reports the first failure per site, so another site or pair gets its own top-up when first named. A shortfall the gate names again for the same (site, pair) after its top-up (section size, child size or group match) stops: surface the halt verbatim (site, page kind, need, count on hand) and write nothing else.
   - Other halts (TOPIC_OWNERSHIP_* from step 3) surface verbatim; fix the judgments file only for INVALID/STALE and rerun.
2. `SKILL.md`: add `discovery/topic-ownership` to both routes immediately before `finalize/build-pools-file`; add a subroutine table row; in the preflight routing paragraph add that an exit 4 ownership verdict (`MISSING topic-ownership.json`, `STALE topic-ownership.json <axis>`, `INVALID topic-ownership.json <detail>`) resumes at `discovery/topic-ownership`; add `topic-ownership-judgments.json` and `pools/topic-ownership.json` to the written-files description only if it lists files (it does: "Writes provider-observations.json, ...").
3. `subroutines/finalize/build-pools-file.md`: the build command passes `--ownership <output_path>/topic-ownership-judgments.json` on a not-live network before the plan is recorded; exit 4 list gains the ownership verdict; the plain build is the stock freeze that skips the draw gate and prints the binding (D4); say a not-live `network-plan` refuses without the frozen record.
4. `kit/quickref.md`: same facts, one line each.
5. `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` `researchFinalizeObjective`: its WebSearch ban exempts `discovery/topic-ownership` when the route lists it (the top-up searches), same pattern as the topic-facts exemption.
6. `subroutines/discovery/search-pools-citations.md` bytes unchanged (`git diff` shows nothing for it).

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-discover-providers/SKILL.md`, `subroutines/discovery/search-pools-citations.md` (style and entry rules to link), `subroutines/finalize/build-pools-file.md`, `subroutines/finalize/topic-facts.md` (a judgment subroutine pattern), `kit/quickref.md`
- `.claude/workspaces/seo/satellite-network/schemas/topic-ownership.schema.json`
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:292` `researchFinalizeObjective`

## 4. Changes
Owned paths: the new subroutine, `SKILL.md`, `build-pools-file.md`, `kit/quickref.md`, `lib/satellite-replay-consumer.ts` (only `researchFinalizeObjective`). Prerequisites: none (U1 implements the script behavior in parallel; describe it as specified here). Shared test resource: none.

## 5. Do-not
- Do not edit `search-pools-citations.md` or any test file. `.claude/hooks/tests/satellite-live-replay-cases.test.ts:137` pins the finalize route list and will go red; unit U4 updates it. Report it, do not fix it.
- Do not add a word score, synonym list, config pin, or filler rule (foreclosed by the design).
- Do not change any script other than `researchFinalizeObjective`.
Reasons: search instruction bytes keep old recordings valid; tests are locked; meaning belongs to the model. Exception: a revised brief from A.

## 6. Steps
1. Write the subroutine (criterion 1).
2. SKILL.md (2), build-pools-file.md (3), quickref (4), objective (5).
3. Run the commands below.
Advisory size: 5 files, under 20 turns.

## 7. Commands
First `bun install --frozen-lockfile --backend=copyfile`.
- `akrogon run-check --name u2-skill -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` (expect only the pinned-route case red; report the output)
- any skill-structure validator that reads SKILL.md routes and subroutine tables: find it with `grep -rln "subroutines" .claude/hooks/validation .claude/hooks/tests | head` and run the matching test through `akrogon run-check`.

## 8. Report
Commit only your chunk (no co-author line). Return the commit id and:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
