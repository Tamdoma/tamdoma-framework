# Fact pool: merged view (A merge of A view, fact-pool-B.md, fact-pool-C.md), 2026-10-07

A view built independently from #189 (INTAKE.md:485-530), write-batch/SKILL.md:36-41,68-74 (workers read only declared items), extract-unit-specs.md:135,305,379,489,593 (prep already embeds owner facts as inputs.business.* and inputs.team).

## Agreed
1. The review step reads claims against records but cannot supply missing knowledge. The folder holds owner facts and nothing about the outside world, so one outside-fact record is still needed (A,B,C). Owner facts stay in the business folder, customer words stay in voc/research.md, no second copy (A,B,C).
2. Entry shape: id, the factual statement, verbatim supporting excerpt with enough surrounding context, URL, retrieval date, subject, place and time qualifications (B F3, C F3). Context matters: a release year is not a filming year (B F3).
3. Built once and reused: the record stores the scope and inputs it was built for, reuse on unchanged scope, research only named gaps or an operator refresh, keep the old record until the replacement succeeds (B F5, C F3, A).
4. Cost bound (B F6, C F3): the entry target comes from the pages' needs, one researcher with no subagents, a hard cap of 20 retrievals or 10 minutes, then save what is supported, name the gaps and ask the operator. Log calls, time and tokens. B marks the numbers as a starting bound, not measured.
5. Conflicts: owner-business claims (offers, policies, staff, outcomes) go to the operator with both values and sources, and the folder is never changed by research. Outside facts follow the better public source, both versions logged. A fact with unresolved conflicting sources is not written. Approved text is flagged, never edited. The record keeps a conflict field so it is not re-researched (A,B,C).
6. The pool is for the website lane. Landing facts come from the campaign brief, pitch from its sources, satellites from editorial_identity and their own entity sources (C F9, B F20).
7. Delivery: per-page data travels in the spec, shared files by path. Assigned or relevant fact entries are embedded in the page spec by prep (C F6). Whole shared files (voice.md, approved copy, research.md) reach workers through a list field `source_paths` in work.items and batch.reads, validated by check-batch-reads.ts:73-86 (B F11-F12). Prep selects, never summarizes or strips qualifications (B F12).
8. The rewrite-round dependency stays: acceptance proves a create and a selected rewrite actually read the declared facts and quotes (B F14, C F10).

## Differences for the operator
- Q1 one area's facts on several pages:
  - 1a Prep gives each page its own facts, so pages cannot repeat each other by construction, with no repeat rule in the writer's instructions (A, C F4-F5). C: repeated frames and subjects were the client's first complaint in #187.
  - 1b Every page gets the relevant record and the writer picks. A real address or credential can correctly repeat. The review step judges harmful repetition (B F8-F9).
  - C F2 adds: decide first whether sibling pages may share an area's facts. Thirteen facts reused across pages removes most research. 1b allows that, 1a forbids it.
- Q2 a script for numbers, dates and names:
  - 2a The review step checks every claim, including numbers, dates and names. No separate script (A, B F10).
  - 2b A script in content-writing-verify checks that every number, date and proper name in a panel appears in that page's assigned quotes, failures go to one repair round (C F4). #189: a 40-line script checked 117 entries in under a second.
- Q3 when and where the record is built:
  - 3a In writing prep, after IA, because the needed facts depend on which pages and areas exist. Saved in the business folder under a declared path such as `facts/research.md`, so the next project reuses it, using the produces-contract write rule from voice-voc (A).
  - 3b In writing prep after IA, saved in the workspace writing context, no business-folder write (B F4).
  - 3c Inside `info-gathering-research`, beside voc/research.md (C F3). A: it runs before IA, so the page and area list is not known yet.

## Sources
- Google Search Central, creating helpful content, read 2026-10-07: "Does the content have any easily-verified factual errors?" developers.google.com/search/docs/fundamentals/creating-helpful-content (C F8).
- Microsoft Foundry RAG evaluators separate retrieved-context quality from answer groundedness, learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/rag-evaluators (B F17).
- Anthropic Contextual Retrieval: isolated excerpts lose meaning, anthropic.com/engineering/contextual-retrieval (B F18).
- No copywriting practitioner source on grounding AI facts found beyond "double-check prices, service names, local details" (C F8).

## Rebuttals applied
- Agreed 1: "the folder holds nothing about the outside world" is A's wording. B: reuse outside evidence already supplied in the folder before researching (B R2, fact-pool-B.md:8).
- Agreed 4: the 20-retrieval or 10-minute cap is B's alone (B F6). C rejects it as a deterministic stop and bounds the run by an entry target, saving what it has and asking the operator when the target is unmet (C R1). Now a question.
- Agreed 5: the conflict field stops repeat research within an unchanged scope only. Changed evidence or an operator refresh reopens it (B R3).
- Agreed 6: B does not forbid outside facts outside websites. A lane whose own sources leave a needed claim unsupported may research only that gap (B R1). Landing already runs info-gathering-research (voice-voc 1a), so a pool built there reaches landing without a separate route.
- Agreed 7: check-batch-reads.ts array check is at :75-80 (C R5 cited :68-82).
- Q2 2a means no new number, date and name matching gate. Proper-noun validation stays as Taken in checks (B R4, forks/checks.md).
- Q3: A's objection to 3c fails. Service areas are an IA input (arch-create-ia/SKILL.md:55-57), so the gather can run in info-gathering-research before IA, one entry set per area. Only per-page assignment needs the IA, and prep does it (C R2). C now picks the business folder location with the gather in the research phase (C R3). B keeps the workspace location (B F4).
- Q1 1a held by C: assignment makes a repeat impossible instead of caught by a model holding every sibling page at once (C R6).
- Q2 2b held by C: the script was the only sensor that converged in #189 (C R4).
