# Brief: topic-facts-research

## What

`arch-discover-providers` gains a finalize step after `finalize/dilutor-fit` that freezes `00-network/topic-facts.json`. It reuses the dilutor-fit page-draw preview, so it covers the same planned pages. It reads each source once through a capture script. The script fetches the page anonymously, normalizes the text with one exported normalize function, and stores the text with its sha256. It marks the capture unusable when the normalized text is below a minimum size. The session then records, for each planned topic page (`blog_post`, `article`, `topic_hub`, `question_detail`, `topic_cluster`, `geo_cluster`), the verbatim excerpts that answer the page title. Each fact record holds `id`, `excerpt`, `source_url`, `publisher`, `observed_at` and `capture_sha256`. There is no claim field.

Sources come from the frozen citations first. A targeted search runs only for topic pages that no citation capture answers. Sources found this way live in `topic-facts.json` and never enter `citations.json`.

The freeze writes the file only when every excerpt occurs in its capture under the same normalize function. It binds the config, pages, citations and captures hashes. `--check` reports a missing or stale file, and `build-pools.ts --check` exit 4 resumes at this step like it does for dilutor-fit. A topic page with no fact after the targeted search halts the step with `TOPIC_FACTS_UNCOVERED`, naming every uncovered site, page and title together. The fixture network gets a real facts stage over committed fixture captures and judgments. The pilot-trials snapshot is re-recorded from one real research session.

Repair scope: this leaf may fix another leaf's bug in-branch only under standing design's slow-run rule. The final proof runs every deterministic stage and consumer real at the final commit, over the research recording, which stays valid only while its model-facing inputs are unchanged.

## Why

Tamdoma/tamdoma-framework#380: `info_or_blog` and `local_qa` topic pages have no checked source text. Writers stay offline, so a page either states nothing useful or states a claim no record backs. The research step already reads sources (`probe-source.ts`), but it keeps only the status, title and URL, so nothing downstream can prove a fact came from its source.

## Done-criteria

1. A freeze where every excerpt occurs in its capture writes `topic-facts.json`. Changing one word of one excerpt refuses the freeze, naming the fact id and the source URL.
2. A capture whose normalized text is below the floor, such as a bot-check page, supplies no facts and is named as unusable in the step output.
3. `topic-facts.ts --check` reports `MISSING` for an absent file and `STALE <axis>` when the config, pages, citations or captures hash differs. `build-pools.ts --check` exits 4 for those verdicts, and the skill resumes at the facts step and never treats them as complete.
4. A topic page with no fact refuses the freeze with `TOPIC_FACTS_UNCOVERED`, naming every uncovered site, page and title in one message. Pages of other kinds need no facts and get none.
5. A source found by targeted search appears in `topic-facts.json` and not in `citations.json`. `dilutor-fit.ts --check` still prints `OK` after the facts step.
6. On the fixture network, the real facts build and check run from committed fixture captures and judgments on the path that feeds real prep, and write a bound `topic-facts.json` beside `dilutor-eligibility.json` (A,B).
7. The recorded real research judgment gives a topic page a known answering passage and does not give it a known off-topic passage from the same capture, and its `topic-facts.json` passes `--check`. The recording is reviewed against these expectations, with the review's limits stated, and carries revision, date and capture command, never hand-patched (A,B).
