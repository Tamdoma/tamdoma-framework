---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: month-end-close-review landing

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| landing-page.md | sense | "By then it's too late to do anything about them, so you can still fix them before they happen. A report that says food cost was too high doesn't help you three weeks into the next month." | "By then the month is long over, and there is nothing left to fix." | writer brief 6 (clear sentences) | The sentence contradicted itself. The three-weeks line rested on VOC research that is not on file. |
| landing-page.md | record | "Maybe your bookkeeper isn't a restaurant person. Something big was off, and nobody caught it. Food and labor cost creep up a point at a time, and you only see it when the year is already gone." | "Maybe your bookkeeper isn't a restaurant person, and nobody who reads your books knows what food and labor cost should look like." | /.spec/shared/business/goals/audience.md:3 | "Something big was off" and the creep-a-point claim have no record. Narrowed to the audience record. |
| landing-page.md | sense | Solution: "You pick one past month. Ledgerline reconciles it. You get back a one-page list of what was wrong and what it cost." | removed | writer brief 4, repeat rule | Repeats the subheadline, Benefit 1 and How It Works. |
| landing-page.md | sense | Benefit 1 supporting copy printed twice | printed once | repeat rule | Same paragraph duplicated. |
| landing-page.md | brief | Benefit 1 pull quote "First time in six years I knew my prime cost before the month was over." with disclaimer line | removed | writer brief 4; /.spec/shared/business/customers/testimonials.md:3 | Repeats Testimonial 1. It describes the monthly service, not this offer. |
| landing-page.md | sense | Final CTA pull quote "I got my Sundays back." | removed | repeat rule | Repeats Testimonial 2. |
| landing-page.md | record | Benefit 2: "before she started the company nine years ago." | "before she started the company in 2019." | /.spec/shared/business/business/info.md:6; approved-copy.md:10 | Founded in 2019. "Nine years" is her time running numbers for a restaurant group, not time since founding. |
| landing-page.md | voice | Benefit 3: "Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! The review itself is free." | "See how Ledgerline works with your own books. The review itself is free." | approved-copy.md:3 (tone example) | Hype tone does not match the plain owner voice. |
| landing-page.md | record | "A list of what was wrong and what it cost, within 48 hours." | "A list of what was wrong and what it cost." | /.spec/shared/business/campaigns/brief.md:3 | No record gives a 48-hour turnaround. |
| landing-page.md | brief | Form Fields listed 3 fields | added "4. Email - where we send your one-page review" | handoff cta_goal; brief.md:5 | The CTA is a four-field form. Email was missing. |
| landing-page.md | sense | Designer note: "The two testimonial blockquotes in Benefits and Final CTA repeat the Social Proof testimonials on purpose..." | removed | repeat rule | The repeats were removed. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | "Ledgerline keeps the books for about 200 independent restaurants." (Social Proof, Who Ledgerline Is) | /.spec/shared/business/business/info.md:7: "about 140 independent restaurants in 22 states" | The approved line and the business record disagree on the client count. The hero click-trigger line uses 140. The page now states two numbers. |

## Handoff Notes

- Completed: Reviewed landing-page.md. Made 11 edits. Titles, the three exact-wording lines and all `##` headings are unchanged. `check-review-edit.ts check` exits 0.
- Decisions: Followed the records over the writer's note that testimonial repeats were intentional, because repeats are a defect. Kept 140 in the hero line because info.md backs it, and left the approved 200 line untouched.
- Open: The client count (140 vs 200) needs an owner decision. `/.spec/shared/business/voc/research.md` and `brand/voice.md` are not on file, so VOC-derived phrasing could not be checked against sources. disclaimer.md, privacy-policy.md and field-mapping.md were not reviewed.
