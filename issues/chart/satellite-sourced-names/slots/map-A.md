# Map A: satellite-sourced-names

All claims tier better-than-training (inspected code on main a1eaa34974, 2026-11-28) unless marked.

## 1. Per report

### #921 publishers fall back to hostnames (still true)
- `arch-discover-providers/scripts/topic-facts.ts` buildTopicFactsFile: `publisher: citation?.publisher ?? capture.publisher ?? new URL(capture.final_url).hostname`. Three homes for one fact plus a silent fallback.
- Publisher homes today: optional `citations[].publisher` (search-pools-citations.md citations line, `schemas/citations.schema.json`), optional capture `--publisher` (finalize/topic-facts.md step 4, CaptureRecord.publisher), hostname. `readCitationPublishers` exists only to re-read the raw publisher that readPlanCitations drops.
- Why #635's proof missed it: closed leaf `issues/closed/publisher-names/publisher-natural-names/brief.md` criterion 1 proves only "a citation whose discovery record names its publisher". The absent case was never a criterion, the field stayed optional, and the fallback stayed silent.
- Smallest cause fix: the model that picks each fact already reads the capture. Make `publisher` a required field of each judged fact in `topic-facts-judgments.json` (finalize/topic-facts.md step 3) and copy it into topic-facts.json. Delete the fallback chain, `readCitationPublishers`, `CaptureRecord.publisher`, the `--publisher` flag and its step-4 text. A blank publisher is a schema halt (one right answer: nonblank). Which name is the natural one stays the model's choice.

### #922 excerpt names refused (still true)
- `write-satellite-content/scripts/content-weaver-contract.ts` buildPageProperNounAllowlist: inputs are site list, title entities, `extra` (fact publishers only, both callers: `page-brief.ts` and `verify-network.ts` per-page allowlist), dilutor title runs, dilutor citation publishers, regions. Excerpt text is never read.
- `PROPER_NOUN_RUN` only flags runs of 2+ capitalized tokens, and a comma does not break a run, so "Juvederm, Restylane" is one run and fails.
- Excerpts are verified verbatim against captures (`TOPIC_FACTS_EXCERPT_ABSENT`), so their names are sourced facts.
- Smallest fix: replace the builder's `extra: string[]` with the page's facts and add, beside each fact's publisher, the capitalized tokens of each excerpt with trademark marks (® ™ ©) and edge punctuation stripped. Single tokens, not whole runs, so a writer may reorder a list ("Restylane, Juvederm") and drop marks. Both callers pass facts instead of a mapped list.

### #925 comparison pages get no facts (still true)
- `topic-facts.ts` TOPIC_PAGE_KINDS has no `comparison`; `page-kind-comparison.md` splices `provider_records`, `ranking`, `subject`, allowlist, dilutors: the page kind is a provider comparison by design (table a window of `ranking.order`).
- Cause: `subroutines/discovery/search-pools-citations.md` page_records line lets the research session write any `subject` for a `comparison` record; nothing says it compares the group's providers. Product and treatment comparisons (Juvederm vs Restylane, diode vs Nd:YAG, med spa vs day spa) land in a page kind that cannot serve them.
- Why #380 missed it: it added fact kinds by page kind, not by what the subject asks.
- Smallest fix: one instruction line: a comparison record compares the providers of its `topn_list` group under an angle; a product, treatment or device comparison is an `article` record under a `topic_hub` group, which already gets facts. No script check (whether a subject compares products is meaning, the model's choice).

### Shared cause?
- #921 and #922 share one: the page's allowlist does not draw on the sourced facts it was given (publisher missing, excerpt names missing). #925 is a different cause (page-kind admission). Two allowlist changes stay separate leaves: #921 is in arch-discover-providers, #922 in write-satellite-content, and each is checkable alone.

## 2. Open forks
- F-pub: where the natural publisher name comes from. (a, A pick) required on each judged fact; delete the other homes. (b) required on citations plus required `--publisher` on searched captures; keeps two homes and still needs the capture path. (c) derive from capture title ("... | Stanford Medicine"); a text match on page output standing in for a model choice, refused by standing design. Break-later: (a) changes judged output shape, old judgments files fail freeze (new walks only, acceptable under 4a); dilutor citation publisher stays a separate optional field for #559.
- F-excerpt: excerpt names as single tokens (A pick) vs whole runs via existing `runEntries` (rejected: refuses reordered lists and ® forms) vs delete `unknownProperNoun` (rejected: kept 2026-11-11 under framework-proxy-gates 3a; new evidence is that its inputs miss sourced names, which this fixes at the input). Break-later: single tokens let a run pass when only one token is not in the excerpts; the check still refuses runs of two unsourced words.
- F-comparison: (a, A pick) instruction-only; (b) add comparison to fact kinds and splice facts into the template (adds plumbing, every comparison page then halts uncovered without facts, the template still tables providers); (c) both. Break-later for (a): the research subroutine is model-facing; check whether a recording replays it.

## 3. Proof
- #921: topic-facts freeze test over fixture judgments: a fact without publisher halts; a fact with "Cleveland Clinic" stores it; hostname never appears. Fail-first from #921's case. Existing tests in `arch-discover-providers/test/pool-parity.test.ts` build judgments in code.
- #922: unit test on buildPageProperNounAllowlist + unknownProperNoun with #922's excerpt: "Juvederm, Restylane and Perlane" passes, "Restylane, Juvederm" passes, an invented "Acme Fillers" still fails.
- #925: no script test (model choice). Proof is the reviewing seat reading the instruction; state what stays unproven.
- No external operation. Recorded model-facing text: check whether any recording replays finalize/topic-facts.md or search-pools-citations.md (none found for topic-facts judgments by grep `topic-facts-judgments` over `.claude` fixtures).

## 4. Split
Epic satellite-sourced-names, three issues, one leaf each, no blocked-by: fact-publisher (#921), excerpt-names (#922), comparison-subjects (#925).

## 5. Pitfalls
- Recurrence: a criterion for the absent publisher case (halt), not only the present case.
- Two homes drift: delete capture and citation publisher reads in topic-facts.
- Live networks keep hostnames until a new walk (4a, recorded only).
- `SKILL.md` and finalize text still describe `--publisher`: same leaf deletes them.
