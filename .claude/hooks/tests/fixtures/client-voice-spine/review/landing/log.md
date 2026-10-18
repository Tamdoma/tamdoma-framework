---
skill: write-review-copy
result: DONE
status: success
coverage: complete
local_plans:
  - lanes/landing
inventory:
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md
---

# Copy review: month-end-close-review landing

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| landing-page.md | sense | By then the month is long gone, so you can still fix it before the month ends. | By then the month is long gone, and so is the chance to fix it. | Writer brief, 6. Clear sentences | The sentence contradicted itself: the month is gone, yet it can be fixed before it ends. |
| landing-page.md | record | Priya Raman founded it nine years ago after years as a restaurant controller. | Priya Raman, a former restaurant controller, founded it in 2019. | /.spec/shared/business/business/info.md:7 | Founded 2019 is seven years before 2026, not nine. "Nine years" belongs to her restaurant-group tenure in the About paragraph. |
| landing-page.md | sense | Ledgerline works only with restaurants and with Toast, Square and Clover POS data. Restaurants are all Ledgerline does. | Ledgerline works with Toast, Square and Clover POS data. | /.spec/shared/business/business/info.md:10 | Restaurant-only was stated twice in one passage and already in the Solution section and the benefit headline. |
| landing-page.md | sense | One month of your restaurant's books. Ledgerline works with Toast, Square and Clover POS data. | One month of your restaurant's books. | /.spec/shared/business/business/info.md:10 | Repeat of the POS sentence from Benefit 3. |
| landing-page.md | record | What was wrong, and what it cost, within 48 hours. | What was wrong, and what it cost. | /.spec/shared/business/campaigns/brief.md:3 | No record gives a turnaround. The trust-signal plan lists turnaround as an open gap. |
| landing-page.md | voice | ### Under the steps / Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! | (subsection removed) | /.spec/shared/business/brand/approved-copy.md:3 | Hype that matches no approved tone and makes an unbacked profitability promise. Nothing record-backed was left to say there that the page does not already say. |
| landing-page.md | sense | > "First time in six years I knew my prime cost before the month was over." / > Owner, taqueria, Austin TX (shown twice) | > "First time in six years I knew my prime cost before the month was over." / > Owner, taqueria, Austin TX (shown once) | /.spec/shared/business/customers/testimonials.md:5 | Same testimonial repeated back to back. |
| landing-page.md | brief | - Name / - Restaurant / - POS system (Toast, Square or Clover) | - Name / - Restaurant / - POS system (Toast, Square or Clover) / - Email | /.spec/shared/business/campaigns/brief.md:6 | The CTA form has four fields including email. The Email field was missing while the intro says "Four fields." |
| landing-page.md | sense | Yes. The review is free and the form is the only ask. | Yes. It costs nothing. | /.spec/shared/business/campaigns/brief.md:3 | Exact repeat of the text under the form. |
| landing-page.md | sense | Owner-operators of one or two independent restaurants. Ledgerline works with restaurants only, and with Toast, Square and Clover POS data. | Owner-operators of one or two independent restaurants. | /.spec/shared/business/goals/audience.md:3 | Second sentence repeats the Solution section and Benefit 3. |
| landing-page.md | sense | The review is free and the form is the only ask. (Final CTA text) | Fill out the four fields above, and Ledgerline will review one past month of your books. | /.spec/shared/business/campaigns/brief.md:3 | Third exact repeat of the form text. Replaced with the offer from the record. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | Ledgerline keeps the books for about 200 independent restaurants. (Hero trust line, approved-copy.md:14) | /.spec/shared/business/business/info.md:8 "about 140 independent restaurants in 22 states" | The approved Coverage line says about 200. The business record says about 140, and the Proof section on the same page says 140. The page contradicts itself. The owner must confirm the count and update one record. |

## Handoff Notes

- Completed: Reviewed landing-page.md against the writer brief, approved-copy.md, info.md, brief.md, testimonials.md, audience.md and the prep packet. 11 edits made. 1 approved-text conflict flagged. Title and all `##` headings unchanged. `check-review-edit.ts check landing` exits 0.
- Decisions: The hero trust line quotes approved exact wording, so it was flagged, not edited. The forum quotes in the Problem section were kept because voc-synthesis.md lists them verbatim, but voc/research.md is not present on disk now, so they could not be checked against the source. "The form is the only ask" was kept on the record of the prep packet, which cites conversion.md, also not present on disk now. voice.md does not exist, so approved-copy.md is the only voice source. The offer wording "what was wrong and what it cost" repeats across hero, benefits, mechanism and FAQ by design, so it was left.
- Open: Restore or confirm voc/research.md and goals/conversion.md. Resolve the 140 vs 200 client count. Writer's open items still stand: what the owner sends, data handling, turnaround and follow-up are not on the page. testimonials.md and info.md carry "FIXTURE ... Never publish" markers. Taste: the Proof heading "What Ledgerline clients say about working with us" switches to "us" where the rest of the page uses "Ledgerline".
