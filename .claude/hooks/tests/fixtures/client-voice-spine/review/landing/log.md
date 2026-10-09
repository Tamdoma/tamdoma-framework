---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/landing
---

# Copy review: month-end-close-review landing

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| landing-page.md | sense | By then it's too late to do anything about them, so you can still fix them before they happen. | By then it's too late to do anything about them. | Writer brief: Clear sentences | The clause contradicted the sentence it followed. |
| landing-page.md | sense | You pick one past month. Ledgerline reconciles it. You get back a one-page list of what was wrong and what it cost. | (removed) | Writer brief: Clear sentences | Repeats the hero subheadline almost word for word. |
| landing-page.md | sense | The review comes back as one page. The list shows what was wrong in your books for that month and what it cost you. (second copy) | (removed) | Writer brief: Clear sentences | Exact duplicate of the Benefit 1 supporting copy directly above it. |
| landing-page.md | sense | > "First time in six years I knew my prime cost before the month was over." > — owner, taqueria, Austin TX > One Ledgerline owner's words. They are not a promise of what your review will show. | (removed) | .spec/shared/business/customers/testimonials.md:5 | Repeats Testimonial 1 in Social Proof. The quote stays there. |
| landing-page.md | record | Our founder, Priya Raman, was a restaurant controller before she started the company nine years ago. | Our founder, Priya Raman, was a restaurant controller before she founded it in 2019. | .spec/shared/business/business/info.md:7 | Founded 2019 is seven years ago. "Nine years" is her time at a restaurant group, not the company's age. |
| landing-page.md | voice | Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! The review itself is free. | You see Ledgerline's work on one past month of your own restaurant's books. The review itself is free. | .spec/shared/business/brand/approved-copy.md:3; .spec/shared/business/campaigns/brief.md:3 | Hype that matches neither the plain approved tone nor any record. Replaced with what the offer delivers. |
| landing-page.md | record | 3. **You get one page.** A list of what was wrong and what it cost, within 48 hours. | 3. **You get one page.** A list of what was wrong and what it cost. | .spec/shared/business/campaigns/brief.md:3 | No record states a turnaround time. |
| landing-page.md | brief | 1. Name ... 2. Restaurant ... 3. POS system ... (no email field) | adds: 4. Email - so we can reach you | .spec/shared/business/campaigns/brief.md:6 | cta_goal names four fields. The form list had three while the copy promises four. |
| landing-page.md | sense | **Answer:** Maybe. The review is a way to check on your own numbers. Ledgerline reconciles one past month of your books and sends back a one-page list of what was wrong and what it cost. | **Answer:** Maybe. The review is a free way to check one past month of your own numbers. | Writer brief: Clear sentences | Second sentence repeats the hero subheadline. |
| landing-page.md | sense | **Answer:** Ledgerline works with restaurants only. Priya Raman, | **Answer:** Restaurants are all Ledgerline does. Priya Raman, | .spec/shared/business/business/info.md:6 | Repeated Benefit 2's opening sentence word for word. |
| landing-page.md | sense | **Answer:** Ledgerline works with Toast, Square and Clover POS data. The form asks | **Answer:** Toast, Square and Clover, yes. The form asks | .spec/shared/business/business/info.md:10 | Repeated the Mechanism section's POS line word for word. |
| landing-page.md | sense | > "I got my Sundays back." > — owner, two-location cafe, Portland OR (Final CTA) | (removed) | .spec/shared/business/customers/testimonials.md:6 | Repeats Testimonial 2 in Social Proof. |
| landing-page.md | sense | **Click Trigger:** Free. Four fields: name, restaurant, POS system, email. | **Click Trigger:** Free. One past month, one page back. | .spec/shared/business/campaigns/brief.md:3 | Repeated the hero click trigger. |
| landing-page.md | sense | - The two testimonial blockquotes in Benefits and Final CTA repeat the Social Proof testimonials on purpose. Keep them visually light (pull quotes). | (removed) | Edit rows above | The pull quotes it describes were removed as repeats. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | Ledgerline keeps the books for about 200 independent restaurants. | .spec/shared/business/business/info.md:8 (about 140 independent restaurants in 22 states) | The approved coverage line says about 200 clients. Business info says about 140. The hero click trigger uses 140, so the page states both numbers. |

## Handoff Notes

- Completed: Reviewed landing-page.md in full against the writer brief, approved-copy.md and the business records. Made 14 edits. Page title, `##` headings and the approved lines are unchanged. `check-review-edit.ts check landing` exits 0.
- Decisions: Kept the hero's "about 140 independent restaurants in 22 states" because info.md backs it. The client must settle 140 vs 200. Treated the repeated testimonials as concrete repeats even though the writer's designer note said they were intentional, because the review rule treats repeats as defects. Wrote the email field purpose as "so we can reach you" because no record says the list is sent by email.
- Open: `/.spec/shared/business/voc/research.md`, which the writer handoff cites, does not exist, so the VOC-shaped problem lines ("three weeks into the next month", "not a restaurant person") could not be checked against it. No market quote appears on the page as a quote. `/.spec/shared/business/brand/voice.md`, named by the brief, does not exist. All business records are marked FIXTURE. The "Founded in 2019 by Priya Raman, a former restaurant controller." line in Social Proof is a fragment (taste).
