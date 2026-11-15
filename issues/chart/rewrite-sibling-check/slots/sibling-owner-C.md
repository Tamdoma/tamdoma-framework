# Blind notes: sibling-owner Q2-Q5 (slot C)

Q1 is taken by the operator and is not re-argued here (`issues/chart/rewrite-sibling-check/forks/sibling-owner.md:34`). Evidence tiers used below: T1 = live code or process text at HEAD, read 2026-11-14. T2 = committed recorded fixture. T3 = unverified intake report (`issues/chart/rewrite-sibling-check/INTAKE.md:23`).

## Q2. Where the review sits, and what shows writer units stay complete

### Pick

Insert the review between the current step 2 writer sync and the current step 3 extraction rewrite in Selected-page rewrite (`.claude/workflow/orchestrator/parallel.md:104`, `.claude/workflow/orchestrator/parallel.md:105`). Order: writer `rewrite` dispatch, writer `sync --units`, review dispatch with `record`/`check --units`, extraction `rewrite`, extraction `sync --units`, finalize. The writer-complete evidence at the "complete in both manifests" gate is the writer manifest `status:` text left by that pre-review sync. No writer sync runs after the review. This is the normal blueprint pattern: finalize sync first, review second, no writer resync (`.claude/workspaces/website/blueprints/ecommerce-website.md:507`, `.claude/workspaces/website/blueprints/ecommerce-website.md:770`). Extraction must run after the review because extraction is the only JSON writer (`.claude/workflow/orchestrator/parallel.md:101`) and its outcome hashes the writer page as its `spec_path` input at its own recording time (`.claude/skills/_shared/scripts/unit-outcomes.ts:262`, `.claude/skills/_shared/scripts/unit-outcomes.ts:538`), so post-review extraction records are current. Cost: the writer outcome store is stale for edited pages from the review onward. That is existing blueprint behavior, named as a limit, not fixed in this leaf.

### Rejected

- Review before the writer sync. The writer outcome is already recorded when the writer dispatch completes (`.claude/hooks/posttool/skill-completion.ts:277`), hashing the pre-review page bytes (`.claude/skills/_shared/scripts/unit-outcomes.ts:234`, `.claude/skills/_shared/scripts/unit-outcomes.ts:521`). A sync after a review edit rehashes, fails, and writes `pending` (`.claude/skills/_shared/scripts/unit-outcomes.ts:633`, `.claude/skills/_shared/scripts/unit-outcomes.ts:737`, `.claude/skills/_shared/scripts/batch-lane.ts:932`). The complete gate then fails by construction.
- Review after extraction or after finalize. Page JSON would be extracted from pre-review text and the edited pages would need a second extraction rewrite.
- Review, then a second writer sync to refresh status. Same rehash failure as above. Nothing re-records a writer outcome except a new write-batch dispatch, which would rewrite the pages and can undo the review edits.
- A new mechanism that refreshes writer `artifact_revision` after a review edit. It widens the leaf into the outcome system. No operator answer covers it, and the carried rule is to remove parts, not add them (`issues/chart/rewrite-sibling-check/forks/sibling-owner.md:19`).

### Evidence

- T1, live code, 2026-11-14: `revisionsMatch` rehashes every recorded artifact path and returns false on any mismatch (`.claude/skills/_shared/scripts/unit-outcomes.ts:633`), `readOutcomes` marks a complete record not current when revisions fail (`.claude/skills/_shared/scripts/unit-outcomes.ts:706`), and `unitStatus` then returns `pending` (`.claude/skills/_shared/scripts/unit-outcomes.ts:733`).
- T1, live process text, 2026-11-14: extraction finalize completion-check reads the extraction manifest status fields, not the writer store (`.claude/skills/dev-build-astro/subroutines/finalize/completion-check.md:44`, `.claude/skills/dev-build-astro/SKILL.md:379`). Nothing downstream of the review resyncs the writer manifest.
- T1, live process text, 2026-11-14: both syncs on this walk already take `--units` because a whole sync marks untouched finalized pages `pending` (`.claude/workflow/orchestrator/parallel.md:109`).

### Pitfalls

- An orchestrator runs the writer sync again after the review out of habit and flips every edited unit to `pending`. Removed by the walk text stating no second writer sync, and naming the pre-review sync status as the gate evidence.
- The review handoff carries `inputs.manifest_path`, which makes the completion hook run the outcome evaluator for the review dispatch (`.claude/hooks/posttool/skill-completion.ts:277`). Removed by keeping the review handoff to its declared inputs, which do not include `manifest_path` (`.claude/skills/write-review-copy/SKILL.md:18`).
- The extraction selection is computed from changed files after the review, so review edits change the set. Removed by defining the extraction set from the dispatch set: extraction rows whose `spec_path` is a selected writer page (`.claude/workflow/orchestrator/parallel.md:105`), computed independent of the review.
- The structure check halts the run after extraction already ran. Removed by the pick's order: a halted review leaves extraction untouched and only the review reruns.

### Question the fork does not ask

Which reader enforces "complete in both manifests" on this walk: a person reading status text, or a script? If a script reads the writer store through `unitStatus` (`.claude/skills/_shared/scripts/unit-outcomes.ts:733`) after the review, the pick fails. See K1 and K4 below.

## Q3. What a rewritten page is compared against

### Pick

Edit set is the selected pages only. Comparison set is the selected pages plus every unselected page whose frontmatter `page_type` matches a selected page, read-only. Reading follows the existing batch rule: siblings of one `page_type`, up to 8 pages, distinctive passages carried forward (`.claude/skills/write-review-copy/SKILL.md:118`). When a selected page repeats an unselected page, the unselected passage is the kept one and the selected page is edited. Repeats between two unselected pages are out of scope for edits. This restores the removed payload's job: it compared a rewritten page against its unselected siblings (`.claude/skills/_shared/scripts/batch-size-fit.ts:149`, `.claude/skills/_shared/scripts/batch-size-fit.ts:153`). Cost: one review dispatch reads the whole same-type population. On the reported site that is about 140 product pages (`issues/chart/rewrite-sibling-check/INTAKE.md:29`). The cost is read sequentially in batches, not copied into every writer handoff, which is what overflowed at 321,994 bytes (`issues/chart/rewrite-sibling-check/INTAKE.md:29`).

### Rejected

- Selected pages only, which is today's lane text (`.claude/skills/write-review-copy/subroutines/lanes/website.md:16`). A new page copying an untouched sibling is then never compared against it. That drops the transferred job, which the carried operator rule forbids unless the function is redundant (`issues/chart/rewrite-sibling-check/forks/sibling-owner.md:19`).
- Whole-site review with edits anywhere. An edited untouched page becomes a changed writer page outside the extraction selection (`.claude/workflow/orchestrator/parallel.md:105`), so its page JSON goes stale, and the walk reopens a finished site.
- Route-parent scope instead of `page_type`. It reintroduces the deleted `routeParent` grouping (`.claude/skills/_shared/scripts/batch-size-fit.ts:141`) as a second sibling definition beside the review's own `page_type` grouping (`.claude/skills/write-review-copy/SKILL.md:118`), and it misses same-type repeats across different route parents.

### Evidence

- T1, live code, 2026-11-14: the removed payload filtered to unselected units sharing the route parent (`.claude/skills/_shared/scripts/batch-size-fit.ts:149`).
- T1, live process text, 2026-11-14: a passage repeated on a sibling page is a concrete defect, keep one and remove the rest (`.claude/skills/write-review-copy/SKILL.md:121`). The lane batches by frontmatter `page_type` (`.claude/skills/write-review-copy/subroutines/lanes/website.md:16`).
- T1, live contract, 2026-11-14: writer frontmatter requires `page_type`, with `product` and `category` among the values (`.claude/skills/write-content/kit/contracts.md:293`, `.claude/skills/write-content/libraries/writer-brief.md:37`).
- T2, recorded fixture, 2026-10-18: a recorded ecommerce product page carries `page_type: product` and opens with a `product-title` section, not `hero` (`.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/artifacts/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/camp-kit.md:6`).
- T3, intake, 2026-11-12: the reporter's workaround already assumed the later copy review would own the sibling repeat check (`issues/chart/rewrite-sibling-check/INTAKE.md:53`).

### Pitfalls

- The reviewer edits an unselected page. The structure check cannot catch it: with `--units` it records only the selected pages (`.claude/skills/write-review-copy/scripts/check-review-edit.ts:116`, `.claude/skills/write-review-copy/scripts/check-review-edit.ts:200`). Removed by lane text naming unselected pages read-only and edits only on selected paths, plus a leaf proof that hashes unselected pages before and after. No new code guard.
- The reviewer reads every unselected unit's voice sources and specs as if it were a review unit. The lane's per-unit reads are for units under review (`.claude/skills/write-review-copy/subroutines/lanes/website.md:11`, `.claude/skills/write-review-copy/subroutines/lanes/website.md:12`). Removed by stating unselected pages are read as page text only for comparison.
- A page with no `page_type` falls out of every batch. Removed by K3 below before handoff.

### Question the fork does not ask

When two selected pages repeat each other, which one keeps the passage? The kept-one rule (`.claude/skills/write-review-copy/SKILL.md:121`) needs a tie-break the log can cite, for example the earlier unit in manifest order.

## Q4. Repeated passages that are not defects, and where that is said

### Pick

Add source-based exceptions to the repeat rule where it already lives, the Step 4 repeat bullet (`.claude/skills/write-review-copy/SKILL.md:121`), with one cross-reference from the website lane purchase-fact step (`.claude/skills/write-review-copy/subroutines/lanes/website.md:26`). Not defects: (1) approved text, already never edited (`.claude/skills/write-review-copy/SKILL.md:124`); (2) the sentence stating that page's own `purchase_facts` entry with `state: known`, which the lane requires on every product page by meaning (`.claude/skills/write-review-copy/subroutines/lanes/website.md:26`), covering sale quantity, storage and handling, and bundle fulfilment (`.claude/skills/write-content/kit/contracts.md:177`); (3) legal source text carried verbatim on legal pages (`.claude/skills/write-content/libraries/writer-brief.md:44`); (4) short record facts each page states standalone, such as address, price and availability, which the lane checks against records per page (`.claude/skills/write-review-copy/subroutines/lanes/website.md:25`). A repeat defect is a distinctive authored passage, the term the batch rule already uses (`.claude/skills/write-review-copy/SKILL.md:118`). Cost: the reviewer judges passage by passage whether a source requires the words on that page. No code change.

### Rejected

- A topic list (shipping, returns, legal, warranty) in the lane or in `parallel.md`. It duplicates the `purchase_facts` record as a second source of truth and drifts from it.
- No exceptions. The review would delete a required purchase fact from every product page but one, and its own lane step would reinsert it on the next pass (`.claude/skills/write-review-copy/subroutines/lanes/website.md:26`). The two rules would fight and extraction could ship pages missing required facts.
- Exempting whole sections by section id. Section names come from wireframes and vary by site type; assuming one name is the original #617 defect (`.claude/skills/_shared/scripts/batch-size-fit.ts:159`).
- Putting the exceptions in the writer brief. The brief is the writer's rule and a writer model-facing input (`.claude/skills/write-review-copy/subroutines/lanes/website.md:10`). Repeat judgment is the review's, and editing the brief widens recording impact for no writer benefit.

### Evidence

- T1, live process text, 2026-11-14: the repeat rule is absolute today, with no exceptions (`.claude/skills/write-review-copy/SKILL.md:121`), while the same lane orders a missing known purchase fact inserted with the entry's value wording (`.claude/skills/write-review-copy/subroutines/lanes/website.md:26`).
- T1, live code, 2026-11-14: the structure check enforces byte-identical approved spans (`.claude/skills/write-review-copy/scripts/check-review-edit.ts:158`), so approved repeats already cannot be removed by edit.
- T1, live process text, 2026-11-14: product writers must state every known purchase fact in visible copy before the metadata delimiter (`.claude/skills/write-content/subroutines/units/product-page.md:248`).

### Pitfalls

- A copied product description survives because one sentence in it states a purchase fact. Removed by scoping the exception to the sentence stating the entry value, not the surrounding copied prose, with the spec cited as the edit source (`.claude/skills/write-review-copy/subroutines/lanes/website.md:26`).
- The reviewer rewrites record facts into varied wording just to break a repeat. Removed by the existing rules: equivalent words pass untouched (`.claude/skills/write-review-copy/subroutines/lanes/website.md:26`) and taste remarks are not edits (`.claude/skills/write-review-copy/SKILL.md:126`).

### Question the fork does not ask

Do wireframe-mandated repeated lines, such as the same CTA line on every product page, count as authored passages? The writer brief puts a CTA line in the hero (`.claude/skills/write-content/libraries/writer-brief.md:40`), but ecommerce pages have no hero. The leaf should name whether template-required lines fall under exception (4).

## Q5. Which declared input carries the selection, and which handoff is previous

### Pick

None today. The lane says "when the handoff carries a unit selection" without naming a key (`.claude/skills/write-review-copy/subroutines/lanes/website.md:16`), and the declared inputs are six keys with no selection among them (`.claude/skills/write-review-copy/SKILL.md:18`). Add one optional declared input `unit_ids`, type `array`, following the existing array precedent (`.claude/skills/write-content/SKILL.md:54`). The lane names `inputs.unit_ids` and passes the same list to `record` and `check --units` (`.claude/skills/write-review-copy/subroutines/lanes/website.md:32`). On the rewrite walk, `parallel.md` fills it with the dispatch set: the ids reconcile prints, which are the added ids plus the surviving rewrite-mark ids (`.claude/skills/write-content/subroutines/prep/init-manifest.md:78`, `.claude/skills/_shared/scripts/batch-lane.ts:788`), the same ids given to writer `rewrite --units` and `sync --units` (`.claude/workflow/orchestrator/parallel.md:104`).

`previous_phase_handoff_path` on the rewrite walk is the first writer batch handoff emitted by the step 2 `rewrite` call (lowest batch id). A batch handoff carries `inputs.manifest_path` and `outputs.deliverable_dir` in the shape the lane locates copy from (`.claude/skills/_shared/scripts/batch-size-fit.ts:80`, `.claude/skills/_shared/scripts/batch-size-fit.ts:87`, `.claude/skills/write-review-copy/subroutines/lanes/website.md:9`). It is a locator only; scope comes from `unit_ids`, not from that batch's `work.items`. Cost: with many batches the choice is conventional, so the walk text must state the lowest-batch rule.

### Rejected

- Reading the selection from the manifest top-level `rewrite.unit_ids` mark. The mark does hold the dispatch set after reconcile (`.claude/skills/_shared/scripts/batch-lane.ts:807`), but it is a hidden undeclared input, exists only on the rewrite walk, and a later prep run replaces it (`.claude/skills/write-content/subroutines/prep/init-manifest.md:77`). A selected review outside a rewrite would have no carrier.
- Naming the new input `rewrite_unit_ids` to match prep. It invites filling it from the prep list, which misses added units: the selected spec set is the union of rewrite and add ids (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:111`). Added units are the main #617 case (`issues/chart/rewrite-sibling-check/INTAKE.md:25`).
- Deriving the selection from `previous_phase_handoff_path` `work.items`. One batch handoff holds only its batch's items (`.claude/skills/_shared/scripts/batch-size-fit.ts:88`).
- The prep handoff as previous. It carries `output_path` but no `manifest_path` or `deliverable_dir` in the batch shape, and its `rewrite_unit_ids` can differ from the dispatch set, inviting a wrong scope read (`.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/04-rewrite-prep/handoff.json:12`).
- Dispatching a finalize step on the walk so a finalize handoff exists, matching the blueprint text (`.claude/workspaces/website/blueprints/ecommerce-website.md:1291`). The finalize subroutine runs a whole-manifest sync with no `--units` (`.claude/skills/write-content/subroutines/finalize/sync-manifest.md:38`), which this walk forbids (`.claude/workflow/orchestrator/parallel.md:109`).

### Evidence

- T1, live process text, 2026-11-14: declared review inputs are `phase_handoff_path`, `previous_phase_handoff_path`, `writer_brief_path`, `writer_brief_section`, `business_data_path`, `voc_research_path` (`.claude/skills/write-review-copy/SKILL.md:18`).
- T1, live code, 2026-11-14: `--units` already binds ids through the manifest beside the target and fails closed on a missing unit or page (`.claude/skills/write-review-copy/scripts/check-review-edit.ts:200`), and is website-lane only (`.claude/skills/write-review-copy/scripts/check-review-edit.ts:226`).
- T2, recorded fixtures, 2026-10-09 and 2026-10-18: both recorded website review handoffs set `previous_phase_handoff_path` to a write-batch batch handoff, not a finalize handoff (`.claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json:13`, `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/03-review/handoff.json:13`).
- T2, recorded fixture, 2026-10-09: the recorded rewrite batch handoff carries `manifest_path`, `batch_assignments_path` and `output_path` (`.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/05-rewrite-1/handoff.json:11`).

### Pitfalls

- Empty dispatch set (retire-only change). With no `--units`, `record` scans every page under the target (`.claude/skills/write-review-copy/scripts/check-review-edit.ts:116`), turning a no-op walk into a whole-site review. Removed by the walk skipping the review dispatch when the printed dispatch set is empty, matching the existing skip of `rewrite --units` (`.claude/skills/write-content/subroutines/prep/init-manifest.md:78`).
- `unit_ids` supplied on a non-website route. The script refuses `--units` off the website lane (`.claude/skills/write-review-copy/scripts/check-review-edit.ts:226`). Removed by the input description scoping it to route `website`.
- The handoff resolver dropping or refusing an undeclared key before the declaration exists. Removed by declaring the input in the same leaf that first sends it. See K5.

### Question the fork does not ask

What `phase`, `blueprint` and `mode` values does the off-blueprint review handoff carry on a finished-site walk, so dispatch hooks do not treat it as a blueprint phase to advance from? The recorded review handoffs carry blueprint phase values (`.claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json:7`), but Selected-page rewrite runs after the blueprint finished.

## Key parts needing a real observation before handoff

- K1. A page edit after outcome recording flips that unit to `pending` on the next writer `sync --units`. Smallest call: reuse the seeded fixture pattern that records all units complete (`.claude/hooks/tests/batch-lane-rewrite.test.ts:140`), append one line to one page, run `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest> --units <id>`, and read that unit's `status:`.
- K2. `check --units` ignores structure changes on unselected pages. Smallest call: temp pages dir with `manifest.yaml` and two pages, `bun .claude/skills/write-review-copy/scripts/check-review-edit.ts record website <dir> <out.json> --units <a>`, break page b's frontmatter, run `check` with the same `--units` and confirm exit 0, then break page a and confirm exit 1.
- K3. Ecommerce product and category pages carry frontmatter `page_type`, so Q3 grouping works for the #617 shapes. Smallest call: read the frontmatter of the recorded product pages and one category page under `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/artifacts/` (product already confirmed at `camp-kit.md:6`).
- K4. Nothing after the review on this walk reads writer completion from the outcome store instead of manifest status text. Smallest call: in the recorded extraction state, run the scoped sync the existing test runs (`.claude/hooks/tests/batch-lane-rewrite.test.ts:339`) after editing a selected writer page, and confirm extraction selected rows still sync on their own records.
- K5. A review handoff carrying a newly declared `unit_ids` array passes handoff validation and reaches the lane. Smallest call: copy the recorded review handoff (`.claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json:1`), add `inputs.unit_ids`, and run the same handoff validation the Skill dispatch path runs, confirming the key is accepted rather than dropped or refused.
