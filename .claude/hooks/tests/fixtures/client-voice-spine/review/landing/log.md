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
| landing-page.md | sense | You close the books on a Sunday night, or you hand them to a bookkeeper who is "not a restaurant person." (standalone paragraph, then repeated as the opening of the next paragraph) | (paragraph removed; the next paragraph keeps the sentence) | Writer brief, 6. Clear sentences | The same sentence appeared twice in a row. Kept one. |
| landing-page.md | sense | By then the month is long over, and so is your chance to change anything, so you can still fix it before the month ends. | By then the month is long over, and so is your chance to change anything. | Writer brief, 6. Clear sentences | The last clause contradicts the first half of the sentence. |
| landing-page.md | record | 3. **You get one page back.** It lists what was wrong and what it cost, within 48 hours. | 3. **You get one page back.** It lists what was wrong and what it cost. | .spec/shared/business/campaigns/brief.md:3; prep/trust-signal-plan.md (Not answerable list) | No record gives a turnaround time. The page's own designer note says the same. |
| landing-page.md | brief | 1. Name ... 2. Restaurant ... 3. POS system - so we know which sales data goes with the books | 1. Name ... 2. Restaurant ... 3. POS system - so we know which sales data goes with the books 4. Email - so we know where to send your one-page review | .spec/shared/business/campaigns/brief.md:6; field-mapping.md | The CTA form has four fields (name, restaurant, POS system, email). The form section listed three and dropped email, while the hero, FAQ and designer notes all say four. |
| landing-page.md | voice | Trust but verify. Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! What comes back is one page | Trust but verify. What comes back is one page | .spec/shared/business/brand/approved-copy.md:11 | Hype line in agency marketing register. The approved copy and VOC register are plain operator talk. It also promises outcomes no record backs. |
| landing-page.md | record | Ledgerline was founded nine years ago by Priya Raman, a former restaurant controller | Ledgerline was founded in 2019 by Priya Raman, a former restaurant controller | .spec/shared/business/business/info.md:7 | Founded 2019 is seven years ago. "Nine years" is how long Priya ran a restaurant group's numbers (approved-copy.md:11), not Ledgerline's age. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | Ledgerline keeps the books for about 200 independent restaurants. | .spec/shared/business/business/info.md:8 (Clients: about 140 independent restaurants in 22 states) | The approved coverage line says about 200 clients. Business info says about 140. The page shows both (Stats and FAQ 1). The owner must say which number is current. |

## Handoff Notes

- Completed: Reviewed landing-page.md in full (one page, one batch). Six edits made. Title, all `##` headings, the founder paragraph, the testimonial lead-in line with "Your books, closed by the 10th. Every month." and the coverage line are unchanged.
- Decisions: Kept FAQ 1's "about 140 independent restaurants in 22 states" because info.md backs it. The conflict with the approved 200 line is flagged above, not resolved by edit. Kept the repeated under-button text in the hero and final CTA because trust-signal-plan.md places the same small-ask text at both decision points on purpose. Kept the testimonial lead-in as is because it quotes approved exact wording and uses it as what Ledgerline does, which the writer brief allows.
- Open: `/.spec/shared/business/voc/research.md` and `/.spec/shared/business/goals/conversion.md` are not on disk, though the writer handoff lists them. The market quotes ("What good is a P&L that's a month old?", "in a fog", "death by a thousand cuts", "not a restaurant person", "Trust but verify.") were checked against prep/voc-synthesis.md only, not the source file. The "the form is the only ask" lines rely on the missing conversion file. `/.spec/shared/business/brand/voice.md` named in the writer brief does not exist. The draft note at the top of the page and the fixture-marked testimonials and business facts need owner confirmation before publishing.
