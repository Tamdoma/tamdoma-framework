# sibling-owner, slot D, blind notes (2026-11-14)

All paths are under `/home/ivan/Work/infra/tamdoma/framework` at HEAD of main. Evidence tiers: `read` means I read the cited lines today, `not observed` means nothing was run. I ran no script and no test. Every claim below is `read` unless marked.

Short names used below:
- `parallel.md` = `.claude/workflow/orchestrator/parallel.md`
- `outcomes.ts` = `.claude/skills/_shared/scripts/unit-outcomes.ts`
- `lane.ts` = `.claude/skills/_shared/scripts/batch-lane.ts`
- `fit.ts` = `.claude/skills/_shared/scripts/batch-size-fit.ts`
- `review SKILL` = `.claude/skills/write-review-copy/SKILL.md`
- `website lane` = `.claude/skills/write-review-copy/subroutines/lanes/website.md`
- `check.ts` = `.claude/skills/write-review-copy/scripts/check-review-edit.ts`
- `init-manifest` = `.claude/skills/write-content/subroutines/prep/init-manifest.md`

## Q2. Where the review step sits, and what shows writer units stay `complete`

### Pick

Order inside Selected-page rewrite: writer `rewrite`, dispatch, writer `sync --units`, then the review with the same ids, then the extraction `rewrite`. No sync of the writer manifest runs after the review.

Reason:
- A review edit changes the page bytes. `revisionsMatch` rehashes every recorded artifact path and returns false on any difference (`outcomes.ts:633-637`). `unitStatus` returns `complete` only for a record that is current (`outcomes.ts:706-708`, `733-740`). So a writer `sync --units` run after a review edit writes `pending` for every edited page (`lane.ts:932-933`).
- `parallel.md:105` requires every selected unit `complete` in both manifests before step 4. Sync before review keeps the status line `complete`, because sync is the only writer of that line (`lane.ts:886-890`) and nothing runs it again.
- The full blueprint already has this order: `content-writing-finalize` syncs the manifest, then `content-writing-review` edits (`.claude/workspaces/website/blueprints/local-business-website.md:46-56`, `:808`). `parallel.md:109` already names "refined untouched pages" going `pending` under a whole-manifest sync. The rewrite walk copies an order that exists, and adds no new state.
- Review before extraction is forced as well as approved. An extraction row's `spec_path` is the writer page (`parallel.md:105`) and `spec_path` is hashed into `input_revision` (`outcomes.ts:259-272`, `:324-335`). A review after extraction would void the fresh extraction records.

What shows the units stay `complete`: the writer manifest's `status:` lines for the selected ids, read after the review. This is true only as "the status text was not rewritten". The outcome record itself is no longer current after an edit. The leaf should say this in `parallel.md` in the same paragraph as line 109, in one sentence, so nobody adds a second sync.

Cost: one sentence in `parallel.md`, one new step line. No code.

### Rejected

- Review before the writer sync. Edited pages sync to `pending`, and the walk's own rule at `parallel.md:105` fails on every page the review improved.
- Review re-records the writer outcome after its edit. This adds a second writer to the outcome store, which today takes records only from worker logs (`outcomes.ts:505-542`, `:588-600`). It is a new part that guards a status nobody reads again in this walk.
- Review after extraction. Rejected by the operator's Taken, and it voids extraction records (above).
- A second writer `sync --units` after the review "to confirm". It produces the failure it is meant to rule out.

### Evidence

- `read`, 2026-11-14: `outcomes.ts:231-246`, `:259-272`, `:324-335`, `:633-648`, `:706-708`, `:733-740`; `lane.ts:886-945`; `parallel.md:99-109`; `local-business-website.md:46-62`, `:808-817`.
- `not observed`: that a one-byte edit to a selected page followed by `sync --units` prints `pending` for it, and that without the sync the status text is unchanged.

### Pitfalls

- P2.1 A resumed walk reruns step 2's `sync --units` after the review already edited pages. Edited pages go `pending` and the walk halts on its own rule. Removed by the `parallel.md` sentence: the writer sync runs once, before the review, and a rerun of step 2 means rerunning the review's units too.
- P2.2 A later writer `create` treats reviewed pages as unfinished, because `create` skips only units with complete, current records (`parallel.md:109`, `fit.ts:128-132`). It would rewrite reviewed copy. This already holds after every full-run review, so the leaf does not make it worse, but `.claude/hooks/tests/website-rewrite.test.ts:237` ("a real create emits nothing" after the rewrite) will not hold on a re-recorded state that includes a review edit. The recording fork needs to know this.
- P2.3 `check.ts check --units` checks structure only: frontmatter, section markers, the delimiter and approved spans (`check.ts:150-159`). It says nothing about status. The leaf should not cite it as the proof for "stay complete".
- P2.4 The review is one forked session for the whole selection (`review SKILL:12`, `context: fork`), not a batch lane. #617 selected 76 pages. Removed by observing one real run size before handoff, or by accepting the same shape the full blueprint already runs on whole sites.

### Key parts needing a real observation

- K2.1 Edit voids the record, and the status text survives without a sync. Smallest call: in the temp fixture of `.claude/hooks/tests/batch-lane-rewrite.test.ts` (it already has `setStatus` and `statusOf` helpers, `:335-361`), append one byte to a selected `complete` page, read the manifest (expect `complete`), then run `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest> --units <id>` (expect `pending`).
- K2.2 The extraction `rewrite` on a reviewed page emits the unit and its sync returns `complete`. Smallest call: the same fixture, extraction manifest, after K2.1's edit.

### Question I would add

- After the walk, should the writer records for reviewed pages be current again, so a later writer `create` does not rewrite reviewed copy (P2.2)? It is the same gap on full runs. I would leave it out of this leaf and seed it.

## Q3. What a rewritten page is compared against

### Pick

The selected pages plus the untouched pages of the same `page_type`, read-only. Edits land only on selected pages.

Reason:
- The removed part compared each rewritten page against unselected siblings only. `siblingHeroes` filters out every selected unit (`fit.ts:153`). Today's website lane does the opposite: with a selection it batches only the selected pages (`website lane:16`). Selected-only review drops the exact comparison the operator moved to the review, and with one selected page it compares nothing. That breaks "functionality shouldn't be sacrificed".
- `page_type` is the grouping the review already uses (`review SKILL:118`). Route parent is the wrong grouping going forward: on flat routes it made every product a sibling of every other (INTAKE, contributing condition 3), and the approved W3 says service pages now sit at root, so route parent would group unrelated root pages.
- Read-only on untouched pages keeps step 3's extraction selection equal to the writer selection (`parallel.md:105`) and keeps untouched writer records current (`outcomes.ts:633-637`).

How it reads the untouched pages is the reviewer's choice. The lane states the outcome: a selected page repeats no passage of an untouched page of its type. The skill already has Grep (`review SKILL:9`), and Step 4 already carries distinctive passages across batches of a large type (`review SKILL:118`). I would add no cap and no script.

Cost: one sentence in the website lane's Process 1. More reading on large flat types (140 products in #617).

### Rejected

- Selected pages only (today). Loses the function, as above.
- Untouched pages sharing the route parent (the old scope). Wrong grouping under the new URL rule, and it caused the #617 overflow.
- A payload of untouched lead sections built by `batch-lane.ts`. This rebuilds `sibling_heroes` under another name, with the same section-name and size failures (`fit.ts:159-160`, INTAKE "context-over-limit").
- A fixed count of untouched pages to read. A number with no measured basis, and it misses repeats past the cut.

### Evidence

- `read`, 2026-11-14: `fit.ts:140-163`; `website lane:16`; `review SKILL:9`, `:116-121`; INTAKE (Observation, Suspected cause).
- `not observed`: the byte size of untouched same-type pages on a real flat catalog, and whether one review session handles it.

### Pitfalls

- P3.1 Nothing detects an edit to an untouched page. `record --units` records only selected pages (`check.ts:113-116`, `:229-230`), so `check` never looks at the rest. Such an edit would void that page's writer record and leave its page JSON stale, silently. A byte check on untouched pages would be a new block, which is the operator's decision (Carries, 2a). I would not add it. I would state "edits only on selected pages" in the lane and ask the operator (question below).
- P3.2 "Keep one and remove the rest" (`review SKILL:121`) must resolve toward the untouched page: its copy stays and the selected page changes. Removed by saying so in the same lane sentence.
- P3.3 A type with more than 8 selected pages plus many untouched pages. Step 4's carry-forward rule (`review SKILL:118`) covers selected batches. The lane sentence should say the untouched pages are reference for every batch of that type.

### Key parts needing a real observation

- K3.1 Size of the reference set on a flat type. Smallest call: `wc -c` over one consumer's product pages dir (Korvat, about 140 pages). Free, read-only.
- K3.2 The reviewer finds a repeat that lives only on an untouched page and edits only the selected page. This is model behavior, so it needs one recorded review run on a planted repeat. It belongs to the recording fork's re-record under N1, not a separate call.

### Question I would add

- Does the operator want a refusal when the selected-page review changes an untouched page (P3.1)? Without it, the rule is instruction only.

## Q4. Which repeats are not defects, and where that is said

### Pick

One rule, stated once in the website lane next to the Q3 sentence: a passage that a record, the unit spec or the brief requires on each page is not a repeat. Named cases:

- Purchase facts. Every `state: known` entry must be stated in visible copy (`.claude/skills/write-content/subroutines/units/product-page.md:248`), and the review inserts the entry's `value` wording when it is missing (`website lane:26`). Two products with the same entry carry the same sentence by rule.
- Legal text. Legal pages carry the legal source verbatim (`.claude/skills/write-content/libraries/writer-brief.md:44`).
- Approved spans. Never edited, in both forms (`review SKILL:124`, `website lane:22`).
- Record-backed facts: address, credentials, prices, service availability (`website lane:25`), and area facts (`website lane:24`).
- The hero H1 from its canonical source (`website lane:27`) and titles (`review SKILL:125`).

Reason: today `review SKILL:121` says a repeat on a sibling page is a defect, "keep one and remove the rest", with no exception. On whole pages of one type, that sentence and `website lane:26` give opposite orders for the same purchase-fact line. The old check never met this, because it compared hero text only (`fit.ts:159`).

Where: the website lane, not `review SKILL`. The cases are website concepts, and `review SKILL` is read by all four lanes (`review SKILL:39-49`), so an edit there changes the model-facing input of the landing, pitch and satellite review recordings as well.

Cost: one sentence in the website lane.

### Rejected

- A list of exempt section ids. Section names differ per blueprint. That assumption is the cause of #617 (`fit.ts:159-160`).
- The exception in `review SKILL` Step 4. Wider than needed, and it widens the recording fork.
- No text, trusting the reviewer. The two instructions conflict in writing (`review SKILL:121` against `website lane:26`), so the outcome would vary by run.
- A script that masks required lines before comparison. A new part for a judgment the reviewer already makes per passage.

### Evidence

- `read`, 2026-11-14: `review SKILL:116-126`; `website lane:14-27`; `product-page.md:248`; `writer-brief.md:44`.
- `not observed`: any review run on two product pages sharing a purchase fact.

### Pitfalls

- P4.1 Any edit to the website lane changes the model-facing input of every recorded website review, not only the rewrite case: the client-voice-spine website review, the ecommerce purchase-fact cases and local-area-facts (`.claude/hooks/tests/client-voice-spine.test.ts:1764-1765`, `:1878`; `.claude/hooks/tests/local-area-facts.test.ts:5`, `:23`). Under the standing design in the recording fork's Carries, that may trigger more re-records than the one rewrite case. Removed by keeping all new lane text (Q3, Q4, Q5) in one edit and counting the affected recordings before handoff.
- P4.2 Removing a repeated passage can empty a section. `check.ts` compares marker ids only (`check.ts:59`, `:156`), so an empty section passes. Removed by the lane sentence saying the selected page's passage is rewritten, not just deleted, when its section would be left empty.
- P4.3 Shipping and returns lines. I found no record type for them in the files I read. If they come from business records they fall under the rule. If the writer invents them they are unsupported claims and the review removes them anyway (`review SKILL:123`).

### Key parts needing a real observation

- K4.1 Which recordings read the website lane. Smallest call: `grep -rl 'lanes/website' .claude/hooks/tests/fixtures --include=handoff.json --include=meta.json` plus the fixtures README's re-record rule. Free.

### Question I would add

- Is a repeated call-to-action label or a repeated FAQ answer across pages of one type a defect? Neither is required by a record. I would treat both as defects under `review SKILL:121`, and the operator may disagree for CTAs.

## Q5. Which declared input carries the selection, and which handoff is `previous_phase_handoff_path`

### Pick

No declared input carries a selection today. The declared inputs are `phase_handoff_path`, `previous_phase_handoff_path`, `writer_brief_path`, `writer_brief_section`, `business_data_path` and `voc_research_path` (`review SKILL:18-38`). The website lane reads "a unit selection" from "the handoff" without naming a key (`website lane:16`).

Pick: `previous_phase_handoff_path` is the rewrite prep handoff of step 1 (write-content, route `prep`). The selection is that handoff's `inputs.rewrite_unit_ids` plus `add_unit_ids` when present. The website lane names those keys in place of "a unit selection". No new input is declared.

Reason:
- `previous_phase_handoff_path` is declared as "the writer phase's handoff; locates the copy, manifest and lane sources" (`review SKILL:23-25`). The recorded rewrite prep handoff carries `rewrite_unit_ids`, `business_data_path`, `output_path` and `outputs.deliverable_dir` set to the pages dir (`.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/04-rewrite-prep/handoff.json`, keys read 2026-11-14). `rewrite_unit_ids` is a declared write-content input (`.claude/skills/write-content/SKILL.md:54-56`).
- The selection then exists once. Step 2's `--units` and the review's `--units` both come from the prep handoff, so they cannot disagree.
- The full-run choice, the finalize handoff (`local-business-website.md:1389`), does not fit. The rewrite walk has no finalize step (`parallel.md:103-107`), and that handoff carries no selection.

Cost: the website lane's line 16 names the keys, and one `parallel.md` step line names the handoff.

### Rejected

- A new declared `unit_ids` input on write-review-copy. A second copy of the selection that can drift from step 2's `--units`, and one more frontmatter key.
- The manifest's top-level `rewrite.unit_ids` mark. It stays after the walk (`init-manifest:77`, "replacing an earlier mark", and `lane.ts:806-809` keeps it through reconcile), so a later full-run review would narrow itself to a stale selection. It also holds `[]` when only add ids were given (`init-manifest:77`).
- The write-batch handoffs of the rewrite round. There is one per batch (21 in #617), and one path input cannot name them.
- The full-run finalize handoff. No selection, and it may be absent or old on a finished site.

### Evidence

- `read`, 2026-11-14: `review SKILL:18-38`, `:86-104`; `website lane:9-16`; `check.ts:197-229`; `init-manifest:71-81`; `write-content/SKILL.md:54-56`; `parallel.md:103-107`; the recorded handoff keys above.
- `not observed`: that a review handoff with the prep handoff as `previous_phase_handoff_path` passes handoff validation and dispatch.

### Pitfalls

- P5.1 The prep handoff's ids and step 2's `--units` can differ when the operator runs a full prep and then selects by hand. #617 did this: a full prep to 196 units, then `rewrite --units` with 76 ids (INTAKE, Reproduction). No prep handoff then carries the ids. Removed by `parallel.md` saying the review takes the selection from the step 1 handoff, so an off-walk selection is not supported, or by the question below.
- P5.2 `add_unit_ids` are documented for prep subroutine handoffs (`write-content/SKILL.md:56`), not shown on the phase handoff I read. If added pages are in step 2's `--units` but not in the prep phase handoff, the review misses them. This needs an observation (K5.2).
- P5.3 `check.ts` resolves ids through `manifest.yaml` beside the target and throws on an unknown id or a missing page file (`check.ts:200-210`). A unit that failed in step 2 and has no page stops the review's `record`. That is correct, since `parallel.md:105` already requires `complete`, but the leaf should run the review only after the writer sync shows the selected units `complete`.
- P5.4 `--units` is refused on any lane other than website (`check.ts:226-228`). No issue here, but the step text must say route `website`.

### Key parts needing a real observation

- K5.1 Handoff validity. Smallest call: build a write-review-copy handoff whose `previous_phase_handoff_path` is the recorded `04-rewrite-prep/handoff.json` and pass it to `validateHandoffSchema(handoff, 'write-review-copy', context)`, the same way `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts:223-258` does for the satellite lane.
- K5.2 Where add ids live. Smallest call: read one recorded reconcile-walk prep handoff, or the `inputs` of a handoff used in `.claude/hooks/tests/batch-lane-reconcile.test.ts` (`:237`, `:376`), for `add_unit_ids`.
- K5.3 `record --units` and `check --units` on real pages. Smallest call: `bun .claude/skills/write-review-copy/scripts/check-review-edit.ts record website <recorded pages dir> <tmp>.json --units <2 recorded ids>`, then `check` with the same arguments (expect exit 0), on a copy of `fixtures/client-voice-spine/website/rewrite/artifacts`.

### Question I would add

- Is a selection made outside rewrite-mode prep (the #617 path: full prep, then hand-picked `--units`) a supported walk? If yes, the selection needs a carrier that does not depend on the prep handoff, and the new declared input becomes the simpler choice.
