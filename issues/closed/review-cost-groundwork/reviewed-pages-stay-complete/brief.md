# Brief: reviewed-pages-stay-complete

## What

A passing website write-review-copy run keeps the writer's outcome current for every page it edited. `check-review-edit.ts record` also stores each website page's pre-review sha256 in the review's `<log_path stem>.before.json`. When a website write-review-copy dispatch completes and passes in `skill-completion.ts`, a unit-outcomes write supersedes the record of each complete writer unit whose stored artifact revision equals that page's pre-review hash, with the reviewed hash and the review log as its source. Any other edit, a hash that did not match, or spec input drift still voids. The `parallel.md` "Selected-page rewrite" sentence saying the writer record is stale after a review is rewritten to the new rule.

## Why

A review edit changes the page hash, so after a rewind into content-writing the writer's outcomes read pending and the writer redoes reviewed pages: 19 pages and a 22-unit re-record pass in the consumer run (Tamdoma/tamdoma-framework#729, observation 1). The seed expects review edits not to leave writer units pending.

## Done-criteria

1. In a scratch project, a writer unit recorded complete, then a website review that records, edits that page and completes passing: the unit reads complete and current (`unitStatus`), `batch-lane.ts create` does not re-emit it, and the verification gate reading `artifact_revision` (verification-gates.ts:81-106) reads the superseding record. Proof: the leaf's own test through `skill-completion.ts` and `unit-outcomes.ts`, red first on main.
2. In the same setup, a page edited before the review records or after it completes, a page whose stored revision differs from its pre-review hash, and a unit whose spec input changed each still read pending. An edit by something else between the review's `record` and its completion is credited to the review: a documented limitation (operator correction 2026-11-19, forks/writer-outcomes.md), stated in the implementation report and not tested as pending. Proof: same test.
3. A website review that does not pass completion supersedes nothing. Proof: same test.
4. `parallel.md` "Selected-page rewrite" states that a passing review keeps the writer record current. Read by the reviewing seat.
