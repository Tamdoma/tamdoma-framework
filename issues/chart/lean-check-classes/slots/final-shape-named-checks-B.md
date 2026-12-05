# Final-shape check B: named-checks round 3

Slot B, 2026-12-05.

## 1. Conflicts

- D1 · The [NEW] proof as a lasting test conflicts with lean-tests regrowth 1a (no new test file by default) unless it is a replay. `unit-outcomes.ts` has the kind `rendered-variety` with no recording folder. Change: the proof is one recording under `fixtures/unit-outcome/` replayed by the existing `unit-outcomes.test.ts`. The model's catch is shown once, at recording time. The replay proves the pipeline only.
- D2 · 2a leaves three halts without their part: `LIGHTHOUSE_SAMPLE_DRIFT`, `LIGHTHOUSE_VERSION_MISMATCH`, `LIGHTHOUSE_RUN_FAILED`. Change: say whether the whole Lighthouse run goes. Classes 3a deletes it all if no review reads the scores.

## 2. Is the proof buildable

- D3 · No existing recording runs the variety unit, so the brief's list is wrong. The four recordings are per-site `rendered-review` workers: 0 `writeVarietyFindings` calls, 0 `variety-spec.json` files, 0 `same_design` verdicts in their transcripts. `same_design: true` exists only in a hand-written fixture (`fixture-network/homepage-chain/review/favicon/variety-findings.json`) and a script flip in `satellite-review-spine.test.ts`.
- D4 · It needs one new paid recording. The case can be cut from `distinct-15/case` captures with no new render. I viewed three home captures: site-1 and site-3 share header and stack, site-2 differs. That pair is not a sure near-copy, so the leaf plants one by rendering one site's design with another's words.
- Cost guide from the existing recordings: 18 to 42 image reads cost 1.4 to 2.9 million cache-read tokens, 167 to 226 thousand cache-write and 20 to 27 thousand output. A 3-site variety run reads about 60 images.

## 3. Token cost today

Captures are viewport size (1440×800, 1024×800, 360×800, 390×844), about 1,540, 1,090, 380 and 440 image tokens each. The case has 8 page kinds. Per site: 20 images, about 18 thousand image tokens.

| Network | Images | Image tokens | Verdict entries |
|---|---|---|---|
| 5 sites | 100 | about 92k | 100 |
| 10 sites | 200 | about 184k | 450 |

Estimates. Each turn re-reads the context, so totals run far above these.

- Lock now: keep the carry. Keep one view per site capture. A side-by-side sheet per pair costs more: sheets grow with pairs (450 for 10 sites), captures with sites (200).
- Lock now: the unit reads all captures for one kind in one batch. The recordings read about one image per turn.
- Leaf measures: one grid sheet per kind with every site's 1440 view to shortlist pairs, then full captures for the shortlist only. Also dropping the 360 view for non-home kinds.

## 4. Wrong facts

- D5 · The review sees the first 800 pixels of each page, not the page. Two sites with the same layout below the fold are not caught. Change: the shape names this limit, and the leaf measures one reduced full-page capture per kind at 1440.
- D6 · `network-comparison.json` stays. The exact checks run in the same comparison and `verify-rendered-review.ts` reads its result. Only the three pair metrics go.
