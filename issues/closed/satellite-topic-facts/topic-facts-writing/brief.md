# Brief: topic-facts-writing

## What

This leaf consumes `00-network/topic-facts.json` and `topic-facts.ts --check` from `topic-facts-research`. It uses the per-page verbatim excerpt records, and the fixture network's real facts stage that produces them in the live-plan sequence.

Prep puts the page's full excerpt records into every topic-page brief, and the verify repair briefs reload the same records. A page credits a fact it states by naming the publisher in prose. No link is added, and the link plan, dilutor exact-once rule and outbound allowlist stay unchanged. Publishers of a page's supplied facts join that page's proper-noun allowlist at prep, assembly and verify. Page evidence gains a topic-binding collection, separate from provider `claim_bindings`, where each entry names a fact id and the passage it supports.

One shared check, called by assembly and by `verify-network.ts`, rejects an id not supplied to the page and a bound passage absent from the body. Quickref's Writing brief states the rule once: supplied excerpts, supplied facts and provider context back facts, and nothing else does. The `write-review-copy` satellite lane maps excerpts and topic bindings into review. It judges each factual assertion against its excerpt and updates the bindings with its edits. Repairs after content review re-judge changed fact passages in the repair worker under the same Writing brief rule (A,B). The Summit spine seed gains a facts file built by the research leaf's real scripts from a real CDC capture, and its writer and review recordings are re-recorded.

Repair scope: this leaf may fix another leaf's bug in-branch only under standing design's slow-run rule. The final proof runs every deterministic stage and consumer real at the final commit, over writer and review recordings that stay valid only while their model-facing inputs are unchanged.

## Why

Tamdoma/tamdoma-framework#380: topic pages need to state checked facts with credit. Without excerpts in the brief, the writer has nothing to state. Without bindings and a review against the excerpt, a sentence beside a source can still overstate it (the #187 history).

## Done-criteria

1. Real prep gives topic-page briefs their page's full excerpt records and gives other pages none. A repair brief from `verify-network.ts` carries the same records as the prep brief on both its copy branch and its reconstruction branch.
2. The shared check rejects a topic binding whose fact id was not supplied to the page, and one whose passage is absent from the body, naming the page, id and passage. It does this at both assembly and verify.
3. A supplied fact's publisher named in a body passes the proper-noun check at prep, assembly and verify. Adding supplied publishers admits no proper noun the existing checks would otherwise refuse (A,B).
4. A body that links a fact's source URL outside the link plan fails `OUTBOUND_LINK_UNPLANNED`. Dilutor exact-once and planned links behave as before.
5. The writer instructions state the fact rule once, and no second copy of it exists in the satellite writing skill files.
6. Real prep gives the Summit spine article the excerpt records built from a real CDC capture. The recorded writer output states at least one of them, credited to its publisher with a topic binding, and real assembly and verify accept the page (A,B).
7. The re-recorded satellite review removes or narrows a planted overstated fact sentence and keeps a supported fact sentence with its binding. Its limits are stated.
8. A repair unit for a topic page carries its excerpt records and topic bindings. The repair worker's instructions require each changed fact passage to be judged against its excerpt and its binding updated before assembly, and the repaired page passes the shared check (A,B).
