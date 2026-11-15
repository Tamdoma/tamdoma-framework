# sibling-owner merged notes (Q2 to Q5)

Sources: sibling-owner-A.md, -B.md, -C.md, -D.md (blind, HEAD 10d79e7a75, 2026-11-14). Tags name the slots that wrote the line.

## Q2 placement

- O2 pick: writer `rewrite` dispatch, writer `sync --units`, selected review, extraction `rewrite`, extraction `sync --units`, finalize. No writer sync after the review (A,B,C,D). Reason: a review edit changes page bytes, so the writer record stops being current (`unit-outcomes.ts:633`, `:706`, `:733`) and a later sync writes `pending` (`batch-lane.ts:932`); extraction hashes the writer page as input, so it must follow the review (`unit-outcomes.ts:262`, `:538`) (A,C,D). Same order as the blueprints: finalize sync, then review, no writer resync (A,C,D). Cost: writer outcome records are stale for edited pages, as after every full-run review; the walk text names manifest status and current record separately (A,B,C,D).
- Rejected: review before the writer sync (A,B,C,D); review after extraction (A,B,C,D); a second writer sync "to confirm" (A,B,C,D); re-recording or refreshing writer outcomes after review, a new part (B,C,D).
- Evidence: B ran a temporary one-unit probe with real `evaluateAttempt`, writer sync and `check-review-edit.ts record/check --units`: first sync `1 complete`; after a prose-only edit `check` exited 0, manifest still `complete`, `unitStatus` `pending`, second sync `1 pending`; temp dir removed (B). Completion-check reads the extraction manifest only (`completion-check.md:44`) (A,C).
- Pitfalls: a resumed walk reruns the writer sync after review; removed by one parallel.md sentence beside line 109 (A,C,D). The review handoff carrying `inputs.manifest_path` makes the completion hook run the outcome evaluator on the review dispatch (`skill-completion.ts:277`); removed by keeping the review handoff to declared inputs (C). Retire-only change (empty dispatch set) would turn `record` into a whole-site scan; removed by skipping the review when the dispatch set is empty, like the existing `rewrite --units` skip (C). A later writer `create` treats reviewed pages as unfinished (stale records); same gap after full runs, and `website-rewrite.test.ts:237` "a real create emits nothing" will not hold on a recorded state with a review edit (D).
- Open: should writer records be current again after review? Leave out, seed it (D). Which reader enforces "complete in both manifests": status text or `unitStatus`? (C, K4).

## Q3 comparison scope

- O3 pick: edit set = selected pages; comparison set = selected pages plus untouched pages of the same frontmatter `page_type`, read-only, through the existing batches of 8 with carry-forward (A,B,C,D). Reason: the removed payload compared a rewritten page only with unselected siblings (`batch-size-fit.ts:149`, `:153`); selected-only drops that job, and a selection of one compares nothing (A,B,C,D). Cost: on #617 about 140 product pages read once per rewrite (A,B,C,D).
- When a selected page repeats an untouched one, the untouched passage stays and the selected page changes (C,D). Untouched pages are read as page text only, not their voice sources and specs (C). Untouched pages are reference for every batch of their type (D).
- Rejected: selected only (A,B,C,D); edits anywhere (B,C); route-parent scope (A,B,C,D); a built payload of untouched lead sections (D); a fixed count of untouched pages (D).
- Evidence: `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` passed 3/11, and its selected test changes an untouched sibling and still passes (`:73`, `:80`), so the checker does not guard untouched pages (B). `page_type` is required writer frontmatter (`write-content/kit/contracts.md:293`); recorded ecommerce product page has `page_type: product` and a `product-title` section (`camp-kit.md:6`) (C).
- Pitfalls: reviewer edits an untouched page, undetected; removed by lane text plus a leaf proof hashing untouched pages before and after, no new block (A,B,C,D); D would ask the operator about a refusal (a change to what blocks). Removing a repeat can empty a section, which `check` passes (marker ids only); removed by "rewrite, not just delete" (D).
- Open: tie-break when two selected pages repeat each other (C).

## Q4 required repeats

- O4a: one sentence in `lanes/website.md`, website lane only (A,D; B adds it beside the purchase-fact step). Reason: SKILL.md Step 4 serves four lanes, and editing it changes the model-facing input of landing, pitch and satellite recordings (D).
- O4b: exceptions in SKILL.md Step 4's repeat bullet, cross-referenced from the lane (C); B: qualify Step 4 to defer to the lane's required-content rules and state the website application in the lane.
- Not defects (A,B,C,D): approved spans; the sentence stating that page's own `state: known` purchase fact (scoped to the sentence, not surrounding copied prose, C); legal source text on legal pages (`writer-brief.md:44`); record-backed facts (address, price, availability, area facts). Repeated discretionary or marketing copy stays a defect (B,C,D).
- Rejected: no exception (the blanket rule `SKILL.md:121` conflicts with lane step 7 `website.md:26`) (A,B,C,D); section-id lists (C,D); topic lists (C); exceptions in the writer brief (C); a masking script (D).
- Pitfalls: any lane edit changes every recorded website review's model-facing input (client-voice-spine website review, ecommerce purchase-fact cases, local-area-facts); removed by one lane edit for Q3 to Q5 and counting affected recordings before handoff (D).
- Open: are repeated CTA lines or FAQ answers defects? (C,D; D says yes).

## Q5 selection input and previous handoff

- O5a: declare optional `unit_ids` (array) on write-review-copy, route `website`; parallel.md fills it with the dispatch set (reconcile's added ids plus surviving rewrite ids, the same ids as writer `rewrite --units`) (A,B,C). Reason: added units are not in the prep `rewrite_unit_ids` (`extract-unit-specs.md:111`), and #617 was a full prep then hand-picked `--units`, which no prep handoff carries (A,C,D).
- O5b: no new input; `previous_phase_handoff_path` is the step 1 prep handoff and the selection is its `rewrite_unit_ids` plus `add_unit_ids` (D). D: if the #617 path (full prep, hand-picked `--units`) is supported, O5a is simpler.
- previous_phase_handoff_path: the lowest-batch write-batch handoff from step 2 (A,C); both recorded website review handoffs already point at a write-batch handoff (`local/recording/06-s6-review/handoff.json:13`, `ecommerce/good/03-review/handoff.json:13`) (C). B: the rewrite's writer execution handoff. D: the prep handoff.
- Rejected: the manifest `rewrite.unit_ids` mark (undeclared, stale after the walk) (A,B,C,D); a finalize step on the walk (its sync is whole-manifest, `sync-manifest.md:38`) (B,C); `work.items` of one batch (C,D).
- Pitfalls: writer ids confused with extraction ids; name them separately (B). Off-blueprint review handoff `phase`, `blueprint`, `mode` values so hooks do not advance a finished blueprint (C).

## Key parts to observe before handoff

- K1 edit then `sync --units` writes `pending` (B observed in a temp probe; A to record).
- K2 `check --units` ignores untouched pages (B: selection test passes).
- K3 ecommerce product and category pages carry `page_type` (C).
- K4 nothing after the review reads writer completion from the outcome store (C).
- K5 a review handoff with `inputs.unit_ids` and off-blueprint phase values passes dispatch validation (C,D).
- K6 which recordings read the website lane (D).

## Where slots differ

- Q4 location: lane only (A,D) against Step 4 bullet (C) and both (B).
- Q5 carrier: new `unit_ids` (A,B,C) against the prep handoff (D).
- Q5 previous handoff: lowest-batch write-batch handoff (A,C) against prep handoff (D).
