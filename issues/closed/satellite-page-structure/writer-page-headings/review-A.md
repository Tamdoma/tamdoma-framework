# Review A — writer-page-headings (initial)

Base: `bd38d7ecc` · Reviewed head: `3469b6cfe` · Scope: full diff `bd38d7ecc...3469b6cfe` (108 files).

## Evidence

- `akrogon verify` green on `c73704c6d`, receipt `implementation/check-cheap-1792621212479-344328.log`; the two later commits are trailer-only `Test-Change` citation commits (`8b41c6e33`, `3469b6cfe`) touching no code.
- `check spine-full-post: 0` (`implementation/check-spine-full-post-*.log`) — 183 pass / 0 fail on the full client-voice spine, including stage-4 `(d2)`/`(f)` and stage-5 `(a)`–`(h)`.
- `check links-fix: 0` — `content-weaver-contract.test.ts` 57 pass / 0 fail.
- `check wave2-landed: 0` — `assemble-page.test.ts` green incl. `body h1 findings` and `fixture bodies` describes.
- `check review-lane-capture: 0` — satellite review lane recorded under the grant, tier pass, all six plants resolved.
- `check plants-apply: 0` — re-anchored `REVIEW_PLANTS` apply once to the recaptured stage-4 bodies.

## What I verified directly

- `assemble-page.ts`: `findBodyH1s` emits one `paragraphs` finding per h1 on the session body, placed immediately after the SOURCE_CHANGED early-emit and before the paragraph scans — the earliest emit point, so no stale-hash finding can ride along (D1). No `ITEM_KIND` change (D2).
- `record-satellite-write-stage.ts`: `grant` literal, `total_cost_usd` summed from `result-<sid>.json` with a loud failure on non-numeric, `source_revision` = `git rev-parse HEAD`. The moved `source_revision` assignment is the only reference to `revision` left; nothing else consumed `consumer.revision`. `session_ids` was already populated.
- Templates: `home` (prose opening under hero, unheaded closing line, host = `who writes it` paragraph), `topn_list` (rank-item link rule and `[[BODY_LINK_HOST]]`-as-item-1 retained; `the ranked list` named without the id), `geo_cluster` (bare list rebuilt to full template, `body_link_host: null`). Contract test asserts no backticked anatomy id, no `\bH1\b`, `written for the reader` per template — green.
- `write-satellite-batch/SKILL.md:93` and `repair-paragraphs.md:26` both carry the delete-the-heading resolution.
- `review-plants.ts` + `capture-review.ts`: satellite anchors re-pointed to the recaptured prose; `stage4Files('satellite')` widened to `bodies/` + `briefs/`; `acceptable_file` = `site-1/04-content/briefs/contact.json`. Judged: `stage4Files` feeds only `applyReviewPlants` and the `changed` write set — plants never touch briefs — and `(a)`/spine-checkers/(g) all green on the recorded capture. The acceptable file as an *input the review must not edit* is a sound control: every body in this lane can carry a legitimate edit, a brief cannot.
- `meta.json` (writer recording): grant literal, `total_cost_usd` 0.513, `source_revision` `aa2d7953d` (ancestor of head), `session_ids` populated.
- Grant accounting recorded in `implementation/report.md`: two `capture-review` invocations exited before any model launch (dirty-tree preflight, plant-anchor throw); A judged them not "attempts" against the paid bound — zero sessions, zero cost. Successful paid runs: writer recapture 1 session ($0.513), review recapture 1 session ($1.0437); total 4 top-level sessions incl. the 2 proof calls, under the 6 ceiling.
- `Test-Change` trailers present on every test-matched path; `akrogon phase` accepted the move.
- No `AREA.md` files in the diff; no doc page describes changed behavior beyond the template/skill docs themselves, which were updated.

## Judgment calls for B to evaluate

- Dead capture invocations counted as zero paid attempts (report records the reasoning; a stricter read would have ended the pass).
- `acceptable_file` moved to a brief because all four bodies legitimately changed under review — the guard now asserts "review inputs are never edited" rather than "one body stays byte-identical".

## Nits

- `brief_miss`/`expect.text` values quote the recorded review's resolution (`Before your next visit`, log-quoted phrases). A future recapture resolving the same plant under different wording will need the expects re-pointed — fixture maintenance cost, already noted in the report. Not a defect today: the expects match the recorded evidence and `(d)`/`(e)` pass.

## Verdict

`ready`
