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
| landing-page.md | sense | By then, the months those numbers describe are over, so you can still fix them before they happen. | By then, the months those numbers describe are over, and it is too late to fix them. | /.spec/shared/business/campaigns/brief.md:5 | The sentence contradicted itself. Months that are over cannot be fixed before they happen. The pain is learning the numbers too late. |
| landing-page.md | voice | Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! | The list also shows what those mistakes cost you. | /.spec/shared/business/campaigns/brief.md:3 | Hype that does not match the plain owner tone of approved-copy.md and promises "profitability" no record supports. Replaced with what the offer gives for this benefit. |
| landing-page.md | sense | Ledgerline reconciles one past month of your restaurant's books. You get back a list of what was wrong. The review covers one past month and comes back on one page. | The review covers one past month and comes back on one page. | landing-page.md Benefits Section, Primary Benefit | Benefit 3 repeated the Primary Benefit's two sentences word for word. |
| landing-page.md | record | 3. You get back a one-page list of what was wrong and what it cost, within 48 hours. | 3. You get back a one-page list of what was wrong and what it cost. | Writer brief, item 5 (Facts from records) | No record states a turnaround time. The writer log also lists turnaround as left out for lack of a record. |
| landing-page.md | record | Ledgerline has done bookkeeping for restaurants for nine years. | Ledgerline has done bookkeeping for restaurants since 2019. | /.spec/shared/business/business/info.md:7 | Ledgerline was founded in 2019. The nine years belong to Priya Raman's controller work before Ledgerline (approved-copy.md:11). |
| landing-page.md | brief | Form Fields: 1. Name 2. Restaurant 3. POS system | Form Fields: 1. Name 2. Restaurant 3. POS system 4. Email | /.spec/shared/business/campaigns/brief.md:6 | The CTA form is name, restaurant, POS system and email. Email was missing, and the Form Intro says "Four fields." |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | Ledgerline keeps the books for about 200 independent restaurants. (Hero Section, Click Trigger, approved-copy.md:14) | /.spec/shared/business/business/info.md:8 "Clients: about 140 independent restaurants in 22 states" | The approved coverage line says about 200 clients. The business info says about 140. The owner must confirm the current number and update one of the two records. Left unedited. |

## Handoff Notes

- Completed: Reviewed landing-page.md in one batch against the Writer brief in write-draft-landing-copy SKILL.md, approved-copy.md and the records under /.spec/shared/business/. Made 6 edits. Found 1 approved-text conflict. Page Title, all `##` headings, the approved hero line and the approved About paragraph are unchanged.
- Decisions: Benefit 2 was rewritten from the offer description, not deleted, so the benefit keeps its headline "See what it cost." The "since 2019" fix narrows the claim to the founding year rather than computing a year count. Both quotes are present word for word with their recorded attributions, so no customer-words restore was needed. voice.md does not exist, so approved-copy.md was the only voice source.
- Open: The hero headline does not use customer words. A version built on the taqueria quote ("before the month was over") may land harder with this reader, which is a taste call for the writer or client. The VOC Sources table names only the hero line and About paragraph from approved-copy.md and omits the coverage line used in the hero. Testimonials and business info are marked as invented fixtures and must be replaced before launch. The POS question in the FAQ names three systems but does not say what happens for other systems, because no record covers it.
