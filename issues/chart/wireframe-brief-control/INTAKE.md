# Intake: wireframe-brief-control

## Scope

Destination: wireframe page briefs host only record-backed business claims, and operator overrides and targeted brief changes reach every page brief of the stem. Proposed grouping (A, autopilot): one epic in framework, one issue per report.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#712
- GitHub: Tamdoma/tamdoma-framework#713
- GitHub: Tamdoma/tamdoma-framework#714
- Operator: door message 2026-11-19 (chart-issues arguments), mid-turn message 2026-11-19, late message 2026-11-19T01:23:02Z

## Source: Tamdoma/tamdoma-framework#712

# Wireframe briefs turn competitor claims (family-owned, years in business, upfront pricing, savings) into required topics with no record check, while the writer is told to cover required topics

Source: Tamdoma/tamdoma-framework#712
URL: https://github.com/Tamdoma/tamdoma-framework/issues/712

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

A topic that asserts a business fact (ownership, years, pricing policy, discounts, a treatment or service) is hosted only when a business record backs it; otherwise it is waived or prohibited. The writer never receives a required topic that forces an unsourced claim.

## Observation

Buffalo Exterminators wireframes (2026-11-18): card topics from competitor pages became `required_topics` that assert business claims no client record backs: "Local family-owned Buffalo pest control" on `briefs/home/index.yaml` and 17 other briefs (`business/info.md:25` marks family-owned unverified), "years serving Buffalo" (`info.md:29` records conflicting years claims), "upfront pricing" / "price the job up front" (`briefs/service-location/cockroaches.yaml:284,300`), "pricing and savings" on 9 Niagara Falls briefs. Bed bug briefs required heat treatment, which no service record lists. The traceability gate passed.

Operator statement (2026-11-18): "don't invent them. Never invent anything. Seed it if it's not clear in the framework."

## Location

arch-create-wireframe pool-stems (every card topic must be hosted or waived, `subroutines/finalize/pool-stems.md:60`), write-content units ("Each section covers its ... `required_topics`", `write-content/subroutines/units/core-homepage.md:124`, same in other units), `write-content/libraries/writer-brief.md:27` ("Every ... claim comes from the business records or the unit spec. No record, no claim").

## Reproduction

1. Local site whose competitors claim family-owned, years, upfront pricing, savings or services the client does not offer.
2. Run wireframing; read required topics in page briefs.
Frequency: every competitor claim topic that is hosted, not waived.

## Expected behavior

See the operator decision above.

## Urgency

High: invented claims on a client site (false advertising, FTC risk). Workaround: the operator waives each topic by hand; write-review-copy may later remove unsupported claims.

## Suspected cause

Agent view, supported: pool-stems requires hosting or waiving every card topic and has no rule tying claim topics to records; the gate checks traceability to cards, not to records. writer-brief allows claims from "the unit spec", and required topics are in the unit spec, so a competitor claim can count as a source; the unit instruction to cover every required topic conflicts with "No record, no claim".
Files read: `.claude/skills/arch-create-wireframe/subroutines/finalize/pool-stems.md:60-63`, `write-content/subroutines/units/core-homepage.md:124`, `write-content/libraries/writer-brief.md:27`, project briefs and `business/info.md`. Installed copies (release 33ddfafc53).
Not inspected: write-review-copy's claim check in full; trust-fact gap logic in verify-section-traceability.ts.
Related reports: #187 (closed; writer quality, different defect). Searched Tamdoma/tamdoma-framework all states "competitor topic claim record", "invent claim wireframe", limit 6.

## Source: Tamdoma/tamdoma-framework#713

# Wireframe targeted changes to a section brief do not reach page briefs whose section hosts a card topic, so operator fixes land on stem briefs only

Source: Tamdoma/tamdoma-framework#713
URL: https://github.com/Tamdoma/tamdoma-framework/issues/713

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

An operator-requested change to what a section must resolve reaches every page brief of that stem, so the targeted route can actually apply operator fixes.

## Observation

Buffalo Exterminators, arch-create-wireframe route `targeted` (2026-11-18, log `.spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-18-buffalo-wireframing-qa-fixes.md`). Operator QA fixes were written into sidecar `resolution_brief`s per `subroutines/targeted/apply-change.md` (sidecars only), then `assemble-wireframes.ts` and the traceability gate ran (PASS). The fixes reached only some page briefs:
- Place-page focus (name the page's own area, use its own `facts/local.md` entries): hero on 41 of 77 area pages, local-area on 25 of 77, pest-facts on 0 of 52.
- Bed bug process (client's 5-step process, 1-2 treatments): stem briefs only; every bed bug page brief keeps its card brief.
- `/ants` faq termite answer: stem brief only; the page brief keeps the card brief "Resolve questions not covered elsewhere, such as whether termites are treated too."
Example: `briefs/service-location-bed-bugs-sanborn/bed-bugs/lockport-ny.yaml` local-area brief still lists all Sanborn towns, not Lockport's own facts. The run ended with LOG_RESIDUE for these three items.

## Location

`.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts:152` (`resolution_brief: liveCards[0]?.resolution_brief ?? section.resolution_brief`), `subroutines/targeted/apply-change.md` (sidecar-only edits), `_shared/libraries/wireframe/wireframe.ts:364` (writer gets the page brief when one exists).

## Reproduction

1. Finished wireframes where a section hosts card topics on page briefs.
2. Targeted route: change that section's sidecar `resolution_brief`; rerun assembly and the gate.
3. Compare the page brief's section brief: unchanged.
Frequency: every page section with a live card topic.

## Expected behavior

See the operator decision above.

## Urgency

Medium-high: operator corrections (client rules, removed claims, area focus) silently miss most pages while the gate passes. Workaround: operator `overrides.yaml` `required_topics`, which assembly appends to every page brief (`assemble-wireframes.ts:150`); it adds topics but cannot replace a card brief.

## Suspected cause

Agent view, supported: assembly prefers the first live card topic's brief over the sidecar brief, and the targeted subroutine allows only sidecar edits, so its edits are overridden wherever a card topic exists. No contract says how a sidecar brief and a card brief combine.
Files read: `assemble-wireframes.ts:141-154`, `subroutines/targeted/apply-change.md`, `kit/contracts.md` §Overrides, project page briefs and the run log. Installed copies (release 33ddfafc53).
Not inspected: `carry-wireframe-briefs.ts` in full.
Related reports: #709 (place pages identical; this blocks its manual workaround), #710 (same assembly copy path). Searched Tamdoma/tamdoma-framework all states "resolution_brief page brief sidecar", "targeted apply-change wireframe brief", limit 6.

## Source: Tamdoma/tamdoma-framework#714

# Wireframe overrides.yaml refuses required_topics for evidence-derived section ids (OVERRIDE_STALE), so operator topics cannot reach sections like pest-facts

Source: Tamdoma/tamdoma-framework#714
URL: https://github.com/Tamdoma/tamdoma-framework/issues/714

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-18): settled, not open for redesign

Implement exactly this. Evidence is in the background sections at the end.
1. `staleOverrides` takes `(overrides, pages, sidecars)`. For key K, `existing` = library ids plus the section ids of every sidecar whose stem is K or whose `base_stem` is K.
2. `required_sections` is checked against the library ids only. `prohibited_sections` and `required_topics` are checked against `existing`.
3. When a stem key is unknown, report only the stem and skip its section ids.
4. All three callers (`assemble-wireframes.ts:79`, `check-prep.ts:16-17`, `verify-section-traceability.ts:237-238`) make the same one call.
5. Fix `kit/contracts.md:35` (two vocabularies; library ids are needed only for added sections) and `kit/contracts.md:292` (name all three callers; `prohibited_sections` and `required_topics` keys may name any section id of the stem's sidecars).

Not in scope: passing preloaded library ids (second review item 3), the unlanded `required_topics` gap, dotted sidecar ids, and #713. File those separately if wanted.

Done when: a `required_topics` or `prohibited_sections` key naming a sidecar section id (e.g. `pest-facts`) applies, while a typo, a section the stem lacks, or a non-library `required_sections` id still halts `OVERRIDE_STALE`, at all three callers.

## Observation

Buffalo Exterminators (2026-11-18): a targeted arch-create-wireframe run halted at `assemble-wireframes.ts` with `OVERRIDE_STALE` on the `overrides.yaml` key `service-location.required_topics.pest-facts`, and wrote nothing. Every `service-location` sidecar has a `pest-facts` section (`_section-source-map/service-location.yaml:66`, `source_tier: consensus`, pooled from a topic card). `pest-facts` is not a row in any section-pattern library, so the override check rejects it. One bad key blocks every other override in the file (here W3 bed bug process-steps and W5 hero and local-area topics).

## Location

`arch-create-wireframe/scripts/wireframe-scripts.ts:115-150` (`sectionPatterns`, `staleOverrides`), `arch-create-wireframe/scripts/assemble-wireframes.ts:80`, `arch-create-wireframe/kit/contracts.md:278-292` (Overrides: "section ids against the section id vocabulary").

## Reproduction

1. Finish wireframing so a stem has a consensus section whose id comes from evidence, not the pattern libraries (e.g. `pest-facts`).
2. Add `<stem>: required_topics: {pest-facts: [...]}` to `W/overrides.yaml`.
3. Run `assemble-wireframes.ts`.
Frequency: every override aimed at an evidence-derived section id.

## Expected behavior

Not provided by the reporter. The operator expected topics added to any section the stem actually has to reach its page briefs.

## Urgency

Medium. It blocks the operator's only route for adding topics to evidence sections (#713 already stops sidecar brief edits from reaching page briefs on card-hosted sections). Workaround: move the topic to a library section the stem has, such as `local-area`, or drop it.

## Suspected cause

Agent view, supported: `staleOverrides` checks `required_topics` keys only against `sectionPatterns()`, the first column of the three library tables (`wireframe-scripts.ts:117-133,138-149`). The stem's own sidecar section ids are not in that set. For `required_sections` and `prohibited_sections` the library check fits, because those name sections that may be absent. For `required_topics` the target section already exists in the sidecar.
Files read: `wireframe-scripts.ts:115-150`, `assemble-wireframes.ts:125-175`, `kit/contracts.md:275-295`, project sidecar `service-location.yaml`. Installed copies (release 33ddfafc53).
Not inspected: the prep gate's copy of the same key check; whether pool-stems can emit non-library ids by design.
Related reports: #713 (sidecar brief edits do not reach page briefs, a different path to the same operator need). Searched Tamdoma/tamdoma-framework all states "OVERRIDE_STALE", limit 8, none found.


## Proposed, not decided: background (orchestrator and Fable 5.2 for Ivan Juras, 2026-11-18)

Problem class: the framework has two section-id vocabularies, and the override check knows only one. Library ids live in `libraries/*-patterns.md`. Evidence ids are written into sidecars by pool-stems, which only says "Prefer pattern-library ids" (`subroutines/finalize/pool-stems.md:65`). The gate requires a library id only for tier `default` (`scripts/verify-section-traceability.ts:124-125`). Evidence ids are by design: this project has 9 non-library ids across 11 of 17 sidecars, and downstream treats ids as opaque (`_shared/constants/section-markers.json`, `dev-build-astro/scripts/extract-template-family.ts:268-276`). The wrong statement is `kit/contracts.md:35` ("The section id vocabulary is the first-column backticked ids of the tables…").

The library is needed for one thing only: purpose text for a section added from nothing (`assemble-wireframes.ts:131`, `patterns.get(entry.section_id)!`). So only `required_sections` needs library ids.

Findings:
- F1. `prohibited_sections` has the same defect. Assembly already filters sidecar sections by id (`assemble-wireframes.ts:116-119`), so banning `pest-facts` would work, but `staleOverrides` rejects the key first (`wireframe-scripts.ts:143,147`).
- F2. The check runs at three call sites, each passing library-only ids: `assemble-wireframes.ts:79`, the prep gate `check-prep.ts:16-17`, and the finalize gate `verify-section-traceability.ts:237-238`.
- F3. Override key K applies to stem K and to every stem with `base_stem: K` (`wireframe-scripts.ts:158-163`). So key K must accept section ids from those sidecars, not from the base of a split.

Design (one function change, no format change):
1. `staleOverrides` takes `(overrides, pages, sidecars)` and builds its own sets (`wireframe-scripts.ts:138-149`). For key K, `existing` = library ids plus the section ids of every sidecar whose stem is K or whose `base_stem` is K.
2. `required_sections` is checked against the library. `prohibited_sections` and `required_topics` are checked against `existing`.
3. The three call sites in F2 make that same one call.
4. Fix `kit/contracts.md:35` (two vocabularies, library ids are needed only for added sections) and add one sentence at `kit/contracts.md:292`: "`prohibited_sections` and `required_topics` keys may name any section id of the stem's sidecars."

No change to assembly, sidecars, pool-stems or the overrides format.

Rejected:
- Library as the only vocabulary: it either grows the library for every niche or drops evidence sections.
- Library plus sidecar ids for every key: a sidecar-only `required_sections` id on a stem lacking it reaches `assemble-wireframes.ts:131` with no purpose text.
- One global union of all sidecar ids: `about-us.required_topics.pest-facts` would pass and land nowhere.
- `required_topics` only (the first draft of this issue): leaves F1 open.
- Folding in #713: a different line (`assemble-wireframes.ts:152`) and a precedence decision between card brief and sidecar brief. This fix only unblocks its workaround.

Risk: sidecar ids are model-written. A re-pool that renames a section halts `OVERRIDE_STALE` at assembly (`pool-stems.md:88`). That is loud and is existing behaviour. On a first run no sidecar exists at prep, so only library ids pass there.

Separate gap, not in this fix: a `required_topics` key with a library id the stem lacks passes and lands nowhere, with no line printed (`assemble-wireframes.ts:125-130,150,167`). It needs "lands on at least one stem" logic and cannot run at prep before sidecars exist.

Unverified: downstream use of ids was sampled, not searched exhaustively. No unit test for `staleOverrides` was found. Nothing was run.

Workaround used here: the `pest-facts` topic moved under `local-area` in this project's `overrides.yaml`.


## Proposed, not decided: second review (Gemini 4 Neon high for Ivan Juras, 2026-11-18)

Agrees the design is correct and found no simpler fix that keeps typo detection. Dropping the id check on `prohibited_sections` and `required_topics` would let typos pass silently. Checking `required_topics` against sidecar ids only would break a `required_sections` plus `required_topics` pair for the same new section (`assemble-wireframes.ts:127-130`) and the prep gate before the first run (`check-prep.ts:16-17`).

Small additions to the design:
1. When a stem key is unknown, report only the stem and skip its section ids, so one typo in a stem name does not produce a list of false section errors.
2. `kit/contracts.md:292` names only the prep gate and `assemble-wireframes.ts` as callers. Add `verify-section-traceability.ts`.
3. Optional: let callers pass the library ids they already loaded (`assemble-wireframes.ts:78`, `verify-section-traceability.ts:110`) instead of reading the library files again.

Noted, outside this fix:
- Same gap as the one above: an unlanded `required_topics` entry still enters `operatorRequired` (`assemble-wireframes.ts:122,140`), which removes that topic from the card-derived topics.
- Sidecar ids are not limited to kebab-case (`wireframe.ts:199`, unlike `:262,279`). An id with a `.` would mis-parse in `operatorEntry` (`verify-section-traceability.ts:69`).

## Source: operator door message 2026-11-19

Door start message (2026-11-19, A's terminal t1xr, chart-issues arguments), verbatim:

I just pulled another series of issues. You will use 3 consultants: Slot B will be Claude Fable 5.2 on medium effort. Slot C will be AGY with Neon on high effort. And slot D will be Pi with Muse Wonderful 1.0 on high effort, which is default. Most of these issues are coming from the netreachconsulting herdr session, buffalo-exterminators space. We were fixing the problems directly in there today (me together with the m-buffalo-exterminators tab agent). So, if you need any clarifications, you can always ask that agent over there. You have my full permission. Some of these decisions have already been made. I need you to think about these problems  systemically From a systems thinking perspective, tell the consultants to do that as well. We need to fix things on a systemic level. For lifecycle implementation, use Opus 5.5 high effort as slot A. When you are done with one chart, give it to the w-framework agent so it can fire akrogon next. Full autopilot mode, including the signposts.

Mid-turn message (2026-11-19, same terminal), verbatim:

I'm going to sleep. You and the watcher agent have full autonomy over night. Don't let anything stop you from charting, implementing, and merging the issues. I should not be involved in this at all. You have my full permissions to do whatever is needed.

## Source: operator message 2026-11-19 (late, A's terminal t1xr)

Verbatim:

I forgot to add, if you find holes in my decisions, you can fight it and come up with better solutions. Thanks, good night!

## Agent findings

- Seed decision sections: account check run 2026-11-19 after pull 2026-11-19T01:05:22Z; author and every body editor `ivanjuras`, permission `admin`; no body edit at or after the pull time.
- Buffalo live evidence for fresh A (read 2026-11-19, old A): local writer-brief § 5 claim rules ("A section brief is not a record", operator-topic exception, general trade knowledge needs no record) in the uncommitted patch at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/write-content/libraries/writer-brief.md`; prep logs `-prep-3.md`/`-prep-4.md` "## Decisions" points 3, 10, 12, 14 (client rules, cost-factors, no competitor names) under `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/workspaces/website/logs/writing/write-content/`.
- From writer-follows-spec (A, 2026-11-19): seed #722 (charted there) lands writer-brief § 5's claim rule (its locked T2: "a section brief is not a record", operator topics excepted). The #712 leaf here should not redefine it. #722's upstream items for this chart, as findings only: U1 delete `word_ceiling` at the producer (`assemble-wireframes.ts:105-111,132,153,169`; the writer now treats it as a usual length, never a cap), U2 tag each topic from its own `counts.yaml` row (`assemble-wireframes.ts:138`), U3 carry every hosted card's `resolution_brief` (`:152` keeps the first), U4 `patterns/topic-card.md` step 5 "first-sentence answer" yields first-person business sentences, U5 hosting topics found on zero page-1 pages (`pool-stems.md:60`). Source: `issues/chart/writer-follows-spec/INTAKE.md` "Source: Tamdoma/tamdoma-framework#722".
