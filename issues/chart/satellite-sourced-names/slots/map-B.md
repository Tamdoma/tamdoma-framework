# Map B: satellite-sourced-names

Tiers: [read] = read on main this session, [ran] = command run this session, [inferred] = reasoned from read lines, [unchecked] = not opened.
Paths are under `.claude/skills/` unless they start with `issues/` or `.claude/`.

## 1. Reports on main

### #921 publishers fall back to hostnames: still true

- F1 [read] `arch-discover-providers/scripts/topic-facts.ts:469` still reads `citation?.publisher ?? capture.publisher ?? new URL(capture.final_url).hostname`.
- F2 [read] The research instruction still makes the field optional: `arch-discover-providers/subroutines/discovery/search-pools-citations.md:36` ("plus optional `publisher`"). Schemas agree: `schemas/pool-observations.schema.json:295` and `schemas/citations.schema.json:75` define `publisher` outside `required` (`citations.schema.json:60-65`). `build-pools.ts:654` copies it only when present.
- F3 [read] Citation captures never get a name: `subroutines/finalize/topic-facts.md` Procedure step 2 runs `--capture` with no `--publisher`. Only step 4 (targeted search) passes it. So a citation fact has exactly one name source, the optional citation field.
- F4 [ran] The allowlist side works when a name exists: probe of `unknownProperNouns` with extra `['my.clevelandclinic.org']` passes "According to my.clevelandclinic.org" and flags "Cleveland Clinic,". The writer printed the only string that passes.
- Root cause: the name is an optional model output with a silent script default. The model sometimes fills it for every citation and sometimes for none.
- Why #635's proof missed it:
  - F5 [read] The criterion was conditional: "a citation whose discovery record names its publisher" (`issues/closed/publisher-names/publisher-natural-names/brief.md` Done-criteria 1). The proof overwrote a fixture fact's publisher to "Cleveland Clinic" (plan.md C1). No criterion covered a citation with no name.
  - F6 [read] plan.md D2 kept the hostname tail on purpose and D4 said `search-pools-citations.md` "need no change". `test/topic-facts.test.ts:236-265` pins the fallback as wanted behavior ("an unnamed source falls back to the final-url hostname").
  - F7 [ran] The one recorded research session filled the field by chance: pilot snapshot `citations.json` has 219 of 219 citations with `publisher` and natural names in `topic-facts.json` ("Consumer Reports", "This Old House"). `git log -S publisher` on the instruction shows one commit (bded793848), so that session read the same "optional" text lily-oak's did. The recording looked like proof and was one sample of an optional field.
- Smallest change:
  - `pool-observations.schema.json` citations: add `publisher` to `required`.
  - `search-pools-citations.md:36`: drop "optional", say the publisher is the organization's name as the source page prints it, never a host.
  - `topic-facts.ts:469`: delete the hostname tail. A fact with neither name halts `TOPIC_FACTS_INVALID` naming the URL and the remedy (`--capture --url <url> --publisher <name>`).
  - `test/topic-facts.test.ts:236-265`: the hostname assertion becomes the halt assertion.
  - Deletion candidate: `readCitationPublishers` (`topic-facts.ts:277-293`). Its comment says `readPlanCitations` drops publisher, but `_shared/scripts/site-draws.ts:623` carries it and `dilutor-fit.ts:136` already reads the citations. [inferred] Reuse needs `boundFitInput` to expose that list. Plan checks whether `FitInput.citations` keeps `publisher`.

### #922 allowlist omits names in the page's own excerpts: still true

- F8 [read] `write-satellite-content/scripts/content-weaver-contract.ts:1436-1463` `buildPageProperNounAllowlist` takes site list, title runs, `extra`, dilutor title runs, dilutor citation publishers, regions. No excerpt input.
- F9 [read] `extra` is only publishers, mapped separately at three sites: `scripts/page-brief.ts:73`, `scripts/assemble-page.ts:359`, `scripts/verify-network.ts:632`.
- F10 [ran] Probe: "Common brands include Juvederm, Restylane and Perlane." flags `Juvederm, Restylane`. "Juvederm and Restylane" passes (no run of two capitalized tokens). "Juvederm®, Restylane®" flags with the marks attached.
- F11 [read] The mechanism already exists for provider facts: `runEntries` (`content-weaver-contract.ts:1338-1356`) turns sourced text into allowlist entries, and `sourcedProperNouns` (`:1363`) applies it to `provider.facts[].claim`. Topic-fact excerpts are sourced text of the same standing (verified verbatim at `topic-facts.ts:461`) and are not passed through it.
- Root cause: topic facts contribute one field (publisher) to the allowlist, provider facts contribute their text.
- The report's contributing claim (link stripping) is not a cause. Topic facts are stated in prose, never as links (`write-satellite-content/kit/quickref.md:39`).
- Smallest change: one exported helper in `content-weaver-contract.ts` returning each fact's publisher plus `runEntries(excerpt)`, called at the three sites in F9 in place of the three `.map((fact) => fact.publisher)`. Assembly reads `brief.topic_facts` live (`assemble-page.ts:359`), so briefs baked earlier pass without re-prep.

### #925 comparison pages get no topic facts: still true

- F12 [read] `topic-facts.ts:36` `TOPIC_PAGE_KINDS` has six kinds, no `comparison`. `:314` filters on it.
- F13 [read] Nothing constrains a comparison record's subject. `search-pools-citations.md:32` says only that a comparison record names a `topn_list` group. `build-pools.ts:475-490` checks slug, title, group.
- F14 [ran] Product and method subjects are the norm, not an exception. The pilot recording's 9 comparison records are all of that shape ("Snaking vs Hydro Jetting", "40 vs 50 Gallon Tank Heaters", "Standard vs High Efficiency Heaters"): `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/files/seo/satellite-network/fixture-network-2026-q1/00-network/pools/page-records.json`.
- F15 [read] The writer path already delivers facts to any kind that has them. `page-brief.ts:138` emits `topic_facts` whenever a facts entry exists, and the fact rule lives once in `kit/quickref.md:35,39` for every writer. `page-kind-comparison.md` "Inputs to splice" omits topic facts but nothing blocks them. The report's contributing condition is weak.
- Root cause: the kind list was copied from #380's two site types (`info_or_blog`, `local_qa`), per `issues/closed/satellite-topic-facts/topic-facts-research/design.md` Q1 and Q3 ("the six topic page kinds only"). Nobody asked which page kinds carry a title that provider records cannot answer.
- Why #380's proof missed it: criterion 4 says "Pages of other kinds need no facts and get none" (`topic-facts-research/brief.md:22`) and was accepted as stated. The recorded network held product comparison pages at the time (F14) and no check compared a comparison title with its inputs.
- Smallest change: add `'comparison'` to `TOPIC_PAGE_KINDS` and fix the two prose lists that name the kinds (`subroutines/finalize/topic-facts.md` Purpose, `topic-facts.ts:296` comment). `page-kind-comparison.md` gains one input line for `topic_facts` only if the plan finds the writer ignores them without it.

### Shared cause test

- F16 [inferred] The candidate ("allowlist built from inputs other than the sourced facts") is true for #922 only. #921's allowlist input is right and its value is wrong at research. #925 has no facts to draw from. Three causes at two layers: research output (#921, #925) and writer allowlist (#922).
- F17 [inferred] What they share is work, not cause: #921 and #925 both change what the research session reads and both invalidate the same recorded session (section 3).

## 2. Forks

### K1 Where the publisher name comes from, and the hostname fallback

- O1 (pick) Required on the citation at write, `--publisher` on targeted captures as today, hostname tail deleted, missing name halts at freeze. The model records the name where it reads the source. One home per source: `citations.json` for cited sources, the capture record for searched ones.
  - Could break: a recorded network whose old `citations.json` has no names halts at its next topic-facts refreeze. The halt names the remedy (re-capture with `--publisher`), which reaches the name without editing a frozen file. That is consumer work under "new walks only" and the leaf must say so.
  - Keep `citations.schema.json` optional so old frozen files stay loadable. Require only in `pool-observations.schema.json`.
- O2 Name in the topic-fact judgment (`{excerpt, source_url, publisher}`). Breaks one home: dilutor publishers still read `citation.publisher` (`content-weaver-contract.ts:1455`), so the same source gets two name fields. Also changes the judgments shape in four committed fixtures.
- O3 Derive from capture or probe title ("... | Stanford Medicine"). A script cannot pick the publisher segment of a title. Standing design rules it out (text match on page output).
- O4 From the excerpt. Excerpts rarely name their publisher.
- No script check that the value "looks like a name". Whether a string is a natural name is the model's call. F7 shows the model writes natural names when it fills the field.

### K2 Excerpt names in the allowlist, and marks

- O1 (pick) `runEntries(excerpt)` joins the allowlist beside the publisher (F11). Same rule as provider claims, no new mechanism. Contiguous names in excerpt order pass. Reordered lists ("Restylane, Juvederm") still flag and the writer rewords with "and", which already passes (F10).
- O2 Every capitalized token of the excerpt becomes an entry. Covers reordering. Could break: an invented name built from excerpt tokens passes, and sentence-initial words become entries. Weakens the one check #635 chose to keep.
- Marks (`®`, `™`): `runEntries` gives "Juvederm®, Restylane®" and the trimmed "Juvederm®, Restylane". A writer who drops the marks still flags.
  - M1 (pick) The scan ignores `®™℠` on both sides: strip them from the body and from each entry inside `unknownProperNouns` (`content-weaver-contract.ts:1470`). One place, covers provider claims and dilutor titles too.
  - M2 Add entries from a mark-stripped copy of the excerpt. Fixes topic facts only and leaves the same defect for the other sources.
  - Could break (M1): none found. A mark is never part of a name the check compares.

### K3 #925: facts for comparison pages, or no product subjects, or both

- O1 (pick) Comparison pages get topic facts (F12 change). The titles the research model already writes get sourced answers. Uses the existing freeze, binding, brief and quickref path unchanged.
  - Could break: every comparison page now needs one answering excerpt or the freeze halts `TOPIC_FACTS_UNCOVERED`. That is the designed halt and it adds research reads per review site.
- O2 Comparison records admit only provider subjects. A script cannot tell a product subject from a provider subject, so it becomes model-facing prose plus nothing that checks it. It also contradicts the stock every recorded session produced (F14).
- O3 Both. Two changes for one outcome.
- Not in scope: `topn_list` ("Drain Specialists Ranked") is a provider ranking and its inputs answer its title.

### K4 Does the comparison writer template change

- O1 (pick) No change unless the plan's writer run shows facts ignored. The quickref rule already binds every writer (F15), and `page-kind-comparison.md` is recorded model-facing text.
- O2 Add a `topic_facts` input line and a duty to state what the facts say about the compared items. One line each, but re-records writer sessions.
- Could break (O1): the template's allowlist line and "table a contiguous run of `ranking.order`" keep pulling the page toward a provider table. If the proof page still compares providers only, take O2.

## 3. Proof and recorded text

| Outcome | Cheapest proof at the real boundary | Recorded or external surface changed |
|---|---|---|
| #921 | `arch-discover-providers/test/topic-facts.test.ts`: freeze over a citation with no name and a capture with no name halts naming the URL (fail-first: today it writes the host). `test/build-pools.test.ts`: observations citation without `publisher` halts `POOLS_SCHEMA_INVALID`. | `search-pools-citations.md:36` is model-facing and feeds the pilot-trials research recording. `build-pools.test.ts:1075-1077` pins tokens of that file. Fixture `observations-*.json` citations need `publisher` [unchecked which lack it]. |
| #922 | `write-satellite-content/test/prepare-briefs.test.ts` beside the #635 case: a fact whose excerpt is the report's sentence puts the brand run in `proper_noun_allowlist`. `test/assemble-page.test.ts`: "Juvederm, Restylane" with and without `®` passes, "Invented Health Group" still fails. `test/verify-network.test.ts` same page passes verify. | Byte baseline `test/fixtures/page-brief-baseline/site-1/guide-01.json` changes if its fact excerpt holds a capitalized run [unchecked]. `kit/quickref.md:35` lists allowlist sources and would gain "names in the page's `topic_facts` excerpts" (model-facing, writer recordings). `test/topic-fact-docs.test.ts` scans that section. |
| #925 | `topic-facts.test.ts`: a drawn comparison page appears in `--preview` `topic_pages` and an unjudged one halts `TOPIC_FACTS_UNCOVERED`. `test/pool-parity.test.ts:983` already asserts membership through the constant. `prepare-briefs.test.ts`: a comparison brief carries `topic_facts`. | `finalize/topic-facts.md` Purpose (model-facing). The pilot snapshot holds 2 comparison pages [ran] and its recorded judgments do not cover them, so `test/topic-facts-snapshot.test.ts` goes red until the research session is re-recorded (README forbids hand-patching). Committed judgments in `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/` and three `.claude/hooks/tests/fixtures/client-voice-spine/` trees need comparison entries if those networks draw comparison pages [unchecked]. |

- One re-record covers #921 and #925: `run-satellite-live-replay.ts trial --record-snapshot` under the standing paid-run answer (7a). After it, `topic-facts-snapshot.test.ts` gains two reviewed assertions: every recorded citation has a publisher that is not its URL host, and one comparison page carries a reviewed answering excerpt.
- Observation at charting: none external. The re-record is the only paid call and belongs to the leaf.
- Exemption to keep in mind: `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:306` lists `finalize/topic-facts` as exempt from a ban [unchecked what it exempts]. Plan reads it before the re-record.

## 4. Leaf split

- L1 research-names-and-comparison-facts (#921, #925). Outcomes: every topic fact carries a recorded publisher name or the freeze halts, and comparison pages are judged for facts. One leaf because both change the research session's inputs and share the one re-record and the same file (`topic-facts.ts`). Splitting them means two re-records of one snapshot or an ordering dependency that exists only for the recording.
- L2 excerpt-names-allowed (#922). Outcome: a writer can repeat a name its own excerpt prints, with or without marks, and an unsourced name still fails. Writer scripts only, no research recording.
- Dependencies: none hard. L2's proof uses a hand-written fact. L1's comparison proof reads title entities, which already enter the allowlist (`content-weaver-contract.ts:1416`).
- Alternative if the door wants #925 separately checkable: L1a (#921) and L1b (#925) with L1b blocked-by L1a and the re-record in L1b. I would not split.

## 5. Pitfalls

- R1 The publisher field goes optional again in a later instruction edit. Removed by the schema `required` and the freeze halt, not by prose.
- R2 A recording passes by chance again (F7). Removed by the deterministic no-name halt test, which does not depend on what a session happened to write.
- R3 Old networks halt at refreeze with no names (K1 O1). Removed by the halt text naming the `--publisher` re-capture, and by saying in the leaf that this is consumer work.
- R4 The model writes a host into the required field. Not removed by a script (K1). The re-record review covers one session. Residual and accepted.
- R5 The three allowlist call sites drift (F9). Removed by the one helper in #922's change.
- R6 A new page kind with a title its inputs cannot answer repeats #925. Not removed by this chart. Deriving the list from "kinds without provider inputs" would be a new abstraction for a case that does not exist yet.
- R7 Comparison coverage raises research cost and halts on a title with no source. The existing `TOPIC_FACTS_UNCOVERED` repair route handles it. The leaf should state the added reads per review site.
- R8 File overlap with `issues/open/satellite-repair-loop/republish-refresh-ideas/` [ran grep]: its brief and design name `prepare-briefs.ts` (3), `kit/quickref.md` (3) and `content-weaver-contract.ts` (1). L2 touches `content-weaver-contract.ts` and maybe `quickref.md`. L1 and L2 as proposed do not edit `prepare-briefs.ts`. Order L2 after that leaf or keep L2's quickref edit to one clause.

## Inputs read and skipped

- Read: INTAKE.md, signposts.md, the three closed leaves' brief and design (publisher-natural-names plan.md too), `topic-facts.ts` whole, the named sections of `build-pools.ts`, `content-weaver-contract.ts`, `assemble-page.ts`, `page-brief.ts`, `dilutor-fit.ts`, `site-draws.ts`, `search-pools-citations.md` step 3, `finalize/topic-facts.md`, `page-kind-comparison.md`, `quickref.md` matches, `topic-facts.test.ts` matches, `topic-facts-snapshot.test.ts` head, pilot snapshot data.
- Skipped: `verify-network.ts` beyond `:632`, `prepare-briefs.ts` body, other page-kind templates, blueprint `satellite-network-v2.md` (no topic-fact, publisher or comparison text matched a grep), `satellite-live-replay` recordings, the client-voice-spine fixture contents, topic-facts-writing design.
