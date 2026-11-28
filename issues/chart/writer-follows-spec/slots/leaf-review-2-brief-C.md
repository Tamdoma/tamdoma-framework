# Brief: slot C, leaf review before handoff, writer-follows-spec (2026-11-24)

You are slot C, a consultant for the chart door of `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec`. The door works under the operator's full autopilot. Systems thinking first. Prefer removing over adding. Prefer simplicity and function over form.

## Reading rule

Read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Context

- Two leaf drafts, one final version each, in this order (the second is blocked by the first):
  - `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-drafts/writers-write-the-spec-sections/` (brief.md, design.md, readiness.yaml), seed #721.
  - `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-drafts/writers-write-full-unique-pages/` (brief.md, design.md, readiness.yaml), seeds #722 and #844.
- They were written on 2026-11-19 against framework 1b553644e. Each design's section "Refresh 2026-11-24 (A's, before handoff, framework 11baee480a)" is new and lists what changed at HEAD. Leaf 1's brief criterion 5 gained the prep office-phones sentence.
- Seed decisions #721, #722 and #844 are locks (copied whole in the designs). They are not open for redesign.
- Live code: framework repo at HEAD (11baee480a or later). Skills under `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/`.
- The paid proof (one real `capture-website.ts --case happy` run under `akrogon run-check`) is running now; its record lands in each readiness.yaml `proofs` after this review.

## Task

Review as the implementer who will build each leaf. Return disagreements only, each with evidence (path and function or section) and the concrete consequence if the draft is built as written. Cover:

1. Does each named surface still exist at HEAD and hold what the draft says? Is any copy of a rule the leaf removes or moves (fixed section lists, `word_ceiling` caps, the area-row use rule, link steps and minimums, child-page bans) missing from the owned surfaces?
2. Since 1b553644e, `carry-wireframe-briefs.ts` reads the stamped page plan and writes `tree_parent` child-links rows and a `rel: parent` lock link. Does leaf 2's `inputs.sibling_place.parent_route` rule (geo_area from `parent.route`; city_service from the route whose `pages` hold `service/<slug>`) still hold, or does an existing field already give the subject's full page, so the leaf can reuse it instead of adding a derivation?
3. Can each done-criterion pass within the owned surfaces and the one standing grant? Does any criterion name a test file, assertion or count, rest on a text match standing in for a model's choice, or write under `issues/`?
4. Which committed recordings under `.claude/hooks/tests/fixtures/client-voice-spine/` replay writer output whose instructions these leaves change, and would any replay test go red? Does any open leaf under `/home/ivan/Work/infra/tamdoma/framework/issues/open/` change the same surfaces or recordings, so one must wait for the other?

A preference, an untried alternative or a doubt without evidence is not a disagreement. Write "none" when you have none. Under 40 lines.

## Return

Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-review-2-C.md`. Then run:

`hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/leaf-review-2-C.md"`
