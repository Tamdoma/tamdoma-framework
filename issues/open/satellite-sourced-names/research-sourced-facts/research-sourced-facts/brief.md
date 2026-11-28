# Brief: research-sourced-facts

## What

Satellite research records each citation's publisher by name, and topic facts never fall back to a URL host. `publisher` becomes required and nonblank on citation entries in `pool-observations.schema.json`, the research instruction asks for the organization's name as the page prints it, and `topic-facts.ts` deletes its hostname fallback: a fact whose source has no citation or capture publisher halts `TOPIC_FACTS_INVALID` naming the page, the URL and the remedy (`--capture --url <url> --publisher <name>`).

Comparison pages join the topic-fact page kinds, so "Juvederm, Restylane and Radiesse compared" gets sourced facts. `TOPIC_PAGE_KINDS` gains `comparison`, the schema's second copy of the kind list becomes a plain string, and `page-kind-comparison.md` splices `topic_facts[]` with one duty to compare the subject's named options in prose. The pilot-trials snapshot is re-recorded once under the standing paid-run answer, because the changed research text and kind list reach it.

## Why

#921: on lily-oak all 450 citations lacked the optional publisher, so 223 of 223 topic facts carried hosts and writers printed "according to my.clevelandclinic.org". #635's fix proved only the case where research filled the name; the field stayed optional and the fallback stayed silent and tested as wanted.

#925: comparison records are product and method comparisons in the framework's own seed data, but `TOPIC_PAGE_KINDS` (copied from #380's two site types) excluded them, so these pages compare provider listing wording only.

## Done-criteria

1. A pool build over observations whose citation has no `publisher`, or a blank one, halts `POOLS_SCHEMA_INVALID`; with a name it freezes `citations.json` carrying that name; a recorded network's frozen `citations.json` without publishers still passes the recorded check. Proof: own tests in `arch-discover-providers/test/build-pools.test.ts` and `pool-parity.test.ts`, the missing-name case failing before the change.
2. A topic-facts freeze over a fact whose source has neither a citation nor a capture publisher halts `TOPIC_FACTS_INVALID` naming the page and URL and writes no host; with either name the frozen fact carries it. Proof: own test in `test/topic-facts.test.ts` replacing the hostname-fallback assertion, red before the change.
3. A drawn comparison page appears in `--preview` `topic_pages`, an unjudged one halts `TOPIC_FACTS_UNCOVERED`, and a judged one freezes and reaches its prepared brief's `topic_facts`. Proof: own tests in `test/topic-facts.test.ts` (preview and freeze, including the fixture network with hand-written judgments for site-2's two comparison pages) and `write-satellite-content/test/prepare-briefs.test.ts` (a comparison page with a fact added to the baseline network reaches its brief; the byte baseline `fixtures/page-brief-baseline/site-1/guide-01.json` stays untouched); `prepare-briefs-live-plan.test.ts` (owned by excerpt-allowlist-names) runs unedited and stays green. (A,B)
4. The pilot-trials snapshot stands on the new head, re-recorded from one real run of `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot` under the standing grant, and every snapshot consumer the plan lists passes over it, `topic-facts-snapshot.test.ts` included. Any fixture-network writer recording the plan finds bound to site-2's two comparison briefs is re-recorded with `record-fixture-weave.ts --units site-2/<slug>`, never hand-patched. Both recorders write `.temp/hook-capture`, the shared resource that makes those runs go one after another.
5. Whether each recorded citation's `publisher` is the organization's natural name, and whether the re-recorded comparison pages' facts answer their titles, is the research model's choice: the reviewing seat reads the re-recorded `citations.json` publishers and the comparison pages' facts in `topic-facts.json` and records what it found. A host written into the field stays possible and unproven, stated in the implementation report.
