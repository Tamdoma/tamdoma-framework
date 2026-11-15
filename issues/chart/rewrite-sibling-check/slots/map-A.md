# Map A: rewrite-sibling-check (#617)

HEAD 0d1b788387, read 2026-11-14.

## 1. State at HEAD

- Reproduces by code. `batch-size-fit.ts` `rewriteBatchItems` adds `sibling_heroes` to every routed rewrite item; `siblingHeroes` takes every unselected unit with the same `routeParent` and throws `SIBLING_HERO_MISSING:<id>` when the sibling page has no `<!-- section: hero -->`. A sibling without a page file is skipped.
- Only reader: `write-batch/SKILL.md` (rewrite rule): "its page repeats no passage of any sibling's hero `text`", plus a `## Rewritten units` log section listing each sibling's hero text verbatim. `routeParent` and `SiblingHero` have no other user.
- Origin: leaf `issues/closed/client-voice-writing/rewrite-round/selected-page-rewrite` (brief: "plus the hero text of sibling pages under the same hub so the rewrite does not repeat them"). The intake behind it (`issues/chart/client-voice-writing/INTAKE.md`, F5) was a different defect: a services hub's rows went stale because the hub spec did not embed its child pages' new hero text. No fork recorded a binding decision for "repeat no sibling hero"; it was the leaf's own wording. The hub-to-child relation is parent/child, which route-parent siblings do not serve (a hub at `/services/` has root pages as siblings, not its children).
- Repeat protection on the create lane: `write-review-copy` (route `website`, phase `content-writing-review` in all three website blueprints) batches pages by `page_type`, up to 8, carrying distinctive passages forward across batches of one type (SKILL.md Step 4), and treats a passage repeated on a sibling page as a concrete defect. It is page-shape agnostic.
- Repeat protection on the rewrite lane: only the writer instruction above. `parallel.md` section Selected-page rewrite (steps 1 to 5) runs no review at all, so a rewritten page gets none of the four review questions (sense, record support, voice, brief miss). The website lane does support a unit selection (`lanes/website.md` Process 1, `--units`), but then batches only the selected pages, so untouched siblings are never compared.
- Ecommerce wireframes name the lead section `product-detail`, category and brand pages open with `breadcrumb-trail` then `listing-intro`; `contracts.md` "Hero H1 canonical sources" lists no ecommerce page type. So the refusal fires on every ecommerce rewrite with a routed sibling.

## 2. Forks

### F1 sibling-owner: who keeps a rewritten page from repeating its untouched siblings?

- O1 (pick) Remove the writer-side part whole: `siblingHeroes`, `routeParent`, `SiblingHero`, the `sibling_heroes` key, `SIBLING_HERO_MISSING`, the write-batch rewrite sibling rule and its verbatim sibling log. Add the existing `write-review-copy` website lane as a step of Selected-page rewrite after the writer sync and before extraction, with the selection passed as today's `--units`. Reason: one owner for sibling repeats on both lanes, works for any page shape, also gives rewrites the record/voice review create pages get, and removes the #620 coupling through `routeParent` (map X2). Signpost 3a covers the refusal's removal: a guard that existed only for a removed part goes with it, naming what still catches the failure (the review). Cost: one review session per rewrite run.
- O2 Keep writer context, read each sibling's first non-breadcrumb section, group by `page_type`, cap bytes. Cost: an arbitrary cap decides what is checked; two owners of one job; the report shows 321,994 bytes for 140 flat siblings.
- O3 Skip hero-less siblings (reporter's workaround). Cost: ecommerce rewrites get no repeat check at all, silently.
- Break later: O1 adds a model step to the rewrite lane (time, tokens). O2 and O3 keep a part that only fits service sites.

### F2 selection-scope: in selection mode, what does the review compare a rewritten page against?

- O1 (pick) Edit only selected pages; read the untouched pages of the same `page_type` as comparison and carry their distinctive passages forward (the existing Step 4 carry rule). Cost: reads every page of the selected types (about 140 product pages on Korvat), the same reading the create-lane review already does.
- O2 Selected pages among themselves only (today's selection behavior). Cost: loses the untouched-sibling check, which is the function being kept.
- Practitioner question: is the record/voice review of rewritten pages in scope, or only the sibling pass? Running the lane whole is simpler (no second mode) and matches create.

### F3 recording: the website rewrite recording and spine stage 3 carry `sibling_heroes` in handoffs and logs

- `fixtures/client-voice-spine/website/rewrite/` (recorded 2026-10-09) and `client-voice-spine.test.ts` link 2 assert sibling heroes. Removing the key changes the write-batch handoff and SKILL.md, a model-facing input (standing design: fresh call when a model-facing input changes).
- O1 Re-record the rewrite case once through `capture-website.ts --case rewrite` under an N1 grant (opus 5.5 medium), adding the review step to the recorded run. Cost: a paid capture, a grant.
- O2 Keep the recording, delete the assertions that encode the removed part (3a), and prove the review step's selection compare with its own smaller test. Cost: the recording's writer sessions saw an input that no longer exists; the rule asks for investigation of that input's effect.
- Open for the round; the cheapest-sufficient-test rule decides.

## 3. Pitfalls

- P1 The review step re-reading ~140 untouched pages per product rewrite is slow. Removed by the carry rule (read once per type, carry passages) and stated as the cost.
- P2 Review edits untouched pages. Removed by `check-review-edit.ts check ... --units`, which already judges only selected units; criterion: an untouched page stays byte-identical.
- P3 Extraction runs before review and misses review edits. Removed by placing review between the writer sync and extraction step 3.
- P4 The original hub-row staleness (client-voice-writing F5) stays unowned. Recorded only, not this report; check whether a later leaf fixed it.
- P5 Other tests that read `sibling_heroes` (`output-dir-identity.test.ts`, `batch-lane-rewrite.test.ts` 4, 5a to 5d) must change with the part; 3a says tests encoding a removed part change with the fix.

## 4. Pre-existing key parts to prove

- K1 `write-review-copy` website lane accepts a unit selection and `check-review-edit.ts check --units` refuses an edit outside the selection (`check-review-edit-selection.test.ts`).
- K2 `batch-lane.ts rewrite` on an ecommerce-shaped manifest emits handoffs once the sibling part is gone (reporter's patched run: 21 handoffs for 76 units).
- K3 The rewrite procedure's phase position allows a review dispatch between writer sync and extraction (the review phase's handoff fields in the website blueprints).
- No outside system. A paid call only if F3 O1.

## 5. Outcome count and overlaps

One outcome: selected-page rewrite works on any page shape and keeps the sibling-repeat check. One leaf likely. No open leaf contract under `issues/open/` names `sibling_heroes`, Selected-page rewrite or `batch-size-fit`; the only `write-review-copy` match is check-review/review-promise-alignment (#626), already merged, wording of what the check compares, no overlap. Couples with website-url-rule (#620) only through `routeParent`, which F1 O1 removes.
