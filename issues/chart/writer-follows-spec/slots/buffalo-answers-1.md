# Answers from the Buffalo Exterminators session, 2026-11-19

Paths are relative to the Buffalo project root (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`). `.spec/` is gitignored there, so there is no git history for records. Dates come from file mtimes and logs.

Q1. Batch caps (prep-3 point 11)
- Not the operator's own call. The orchestrator (this session) wrote point 11 into the prep-3 handoff. The operator approved the prep run as a whole ("we run the prep"), not the numbers.
- It was chosen in advance, not after an observed failure. Trigger: the S1 review risk recorded in #721 ("batches 5-14 hold 8 service units each, 128-144 sections and up to about 14,600 summed word_ceiling words").
- The point asked only for "reasonable" sizes. The prep agent picked the numbers (8 units, 100 sections, 10,000 words, null = 120): `.spec/workspaces/website/logs/writing/write-content/2026-11-19-buffalo-content-writing-prep-3.md:180`.
- No truncated or skipped late units were seen. Batches 1-9 and 12 (5-7 units, 66-98 sections) wrote every unit. Those pages were thin, but the cause was word ceilings plus the strict claim rule (see Q4), not batch size.
- Since then, prep 5 (handoff `.spec/workspaces/website/orchestrator/handoffs/6fa3f7df-3af3-4db3-8663-b4e85c1b9311.json`, point 18) asks for 5 units or fewer per batch, because pages no longer have a word cap. This was also chosen in advance, with no failure yet.

Q2. Phone and the 15-minute call-back promise
- Spec fields: `inputs.conversion.phone` and `inputs.conversion.form_promise` (example: `unit-specs/alden-ny.yaml:78-80`, `contact.yaml:77-79`). `contact.yaml` also says it in `how_it_works` ("We call you back within 15 minutes after a form request.").
- Records:
  - phone: `.spec/shared/business/locations/<office>/info.md:5`. Buffalo and Sanborn use 716-800-2847, Niagara Falls uses 716-247-4090. Also `goals/conversion.md:6` (Buffalo number as the secondary CTA).
  - promise: `.spec/shared/business/goals/conversion.md:11`, "We'll call you within 15 minutes." (operator, 2026-11-09). `brand/voice.md:55` repeats both.
- /thank-you and /form-error have no specs. They are parked until #718, and their copy is drafted by hand in this session, taken from those same records.

Q3. Route-keyed labels in google-reviews-by-page.md
- An IA existed first. The record is dated 2026-11-11 12:42, from operator chat that day. The first IA log is 2026-11-10 (`.spec/workspaces/website/logs/architecture/arch-create-ia/2026-11-10-buffalo-exterminators.md`).
- But the IA changed after the record: two revisions later on 2026-11-11, then v4 on 2026-11-18. I have not checked whether `page-plan.yaml` itself existed in its current form on 2026-11-11. Its current file is dated 2026-11-19.
- A route written at record time goes stale. The record says `Location page Buffalo office (/locations/buffalo-ny/)`, but that route no longer exists, because `/` is the Buffalo landing page (#704).
- There's no reason the labels couldn't be routes, as long as the plan exists when the record is written and the record is checked or refreshed when the IA changes. Names like "Location page Alden" happen to map cleanly to current routes today.

Q4. "word_ceiling ... is never a cap"
- This is operator-approved wording that came after the #721 lock. #721's decision text says "stays within `word_ceiling` words when that is a number". The new text replaces that clause.
- The operator approved it on 2026-11-19 ("t1-t3 yes. We need to loosen up those rules, so the page writing doesn't get suffocated"). Earlier the operator ruled "There should be no limits on paragraphs."
- The text comes from a Fable 5.2 consult and was tested before it was applied. The rodents pilot went from 674 to 1,984 body words, and single-block sections from 13 of 17 to 4.
- The failure that prompted it:
  - The written rodents page's Handoff Notes say every section was held to its word ceiling, so required topics with no record were left out.
  - The ceiling is the median word count of one competitor heading (`arch-create-wireframe/scripts/assemble-wireframes.ts:105-110`), applied to sections that merge several subjects.
  - 644 of 1,199 sections allowed under 15 words per required topic.
  - Most sections came out as one paragraph.
  - No phase after writing reads `word_ceiling`.
- The same pass loosened writer-brief § 5:
  - A claim is a statement about this business or a named place.
  - A confirmed served town is the record of the work there.
  - General trade knowledge needs no record.
  - A brief line is never a record.
- It also added a town-page rule (every town page unique). I'm seeding all of this as one detailed issue today and will send you the number.
