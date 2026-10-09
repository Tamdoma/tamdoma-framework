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
| landing-page.md | sense | By then it's too late to do anything about them, so you can still fix them before they happen. | By then it's too late to do anything about them. | Writer brief, item 6 (Clear sentences) | The second clause contradicts the first and the brief's pain. |
| landing-page.md | sense | The review comes back as one page. The list shows what was wrong in your books for that month and what it cost you. (second copy, after Supporting copy) | (removed) | Writer brief, item 6 (Clear sentences) | Duplicate of the Benefit 1 supporting copy directly above it. |
| landing-page.md | record | Our founder, Priya Raman, was a restaurant controller before she started the company nine years ago. | Our founder, Priya Raman, was a restaurant controller before she started the company in 2019. | .spec/shared/business/business/info.md:7 | Founded 2019 is about seven years ago. "Nine years" is her restaurant-group tenure in approved-copy.md:11, not company age. |
| landing-page.md | voice | Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! The review itself is free. | Ledgerline reconciles one past month of your own books, so you see its work on your restaurant's numbers. The review itself is free. | .spec/shared/business/brand/approved-copy.md:3; .spec/shared/business/campaigns/brief.md:3 | Hype register does not match the plain, direct approved voice, and "profitability" is not something this offer is recorded to deliver. Rewritten to the offer as recorded. |
| landing-page.md | record | A list of what was wrong and what it cost, within 48 hours. | A list of what was wrong and what it cost. | .spec/shared/business/campaigns/brief.md:3; prep/trust-signal-plan.md:36 | No record states a turnaround time. |
| landing-page.md | brief | 3. POS system - Toast, Square, Clover or other, so we know what your sales data looks like (list ends) | 3. POS system - Toast, Square, Clover or other, so we know what your sales data looks like 4. Email - so we can reach you about your review | .spec/shared/business/campaigns/brief.md:6 | The CTA goal names four fields. Email was missing from the form list while the click triggers promise four. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | Ledgerline keeps the books for about 200 independent restaurants. (Social Proof, Who Ledgerline Is) | .spec/shared/business/business/info.md:8 "Clients: about 140 independent restaurants in 22 states" | The approved coverage line says about 200. The business record says about 140, and the hero click trigger on the same page says about 140. The page now states two client counts. The owner must update one record. |

## Handoff Notes

- Completed: Reviewed landing-page.md in full against the writer brief, approved-copy.md, info.md, brief.md, testimonials.md and audience.md. Six edits made. One approved-text conflict flagged. Page title, Founder Note and "Your books, closed by the 10th. Every month." untouched. `check-review-edit.ts check landing` exits 0.
- Decisions: Kept the hero's "about 140 ... in 22 states" because it matches info.md. Did not edit the approved coverage line, only flagged it. Email field reason avoids naming email as the delivery channel for the one-page list, since no record states the channel. Kept "checked by a team that works only with restaurants" because info.md:6 records restaurants only.
- Open: `/.spec/shared/business/voc/research.md` and `/.spec/shared/business/brand/voice.md` are not present in this tree, though the writer log reports reading research.md. The page quotes no market words, so no page claim depends on it, but the VOC Sources table cites it. testimonials.md and info.md are marked FIXTURE, never publish. Taste: the hero headline could lean on the "too late" pain the section sequence planned.
