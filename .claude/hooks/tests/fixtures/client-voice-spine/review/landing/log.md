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
| landing-page.md | sense | By then the month is long gone, so you can still fix it before the month ends. | By then the month is long gone, and it's too late to fix it. | /.spec/shared/business/campaigns/brief.md:5 | The sentence contradicted itself. The month is over when the accountant calls, so it cannot still be fixed. |
| landing-page.md | sense | The free month-end close review is simple. Ledgerline reconciles one past month of your restaurant's books and sends back a one-page list of what was wrong and what it cost. | (removed) | landing-page.md Hero Subheadline | Second sentence repeated the hero subheadline word for word. The Solution headline and the remaining copy still carry the section. |
| landing-page.md | sense | Ledgerline works with Toast, Square and Clover POS data. | It uses the POS data from the system you named on the form. | /.spec/shared/business/business/info.md:10 | Mechanism step 2 repeated the Solution section sentence. Rewritten to say what the step does with the form's POS field. |
| landing-page.md | record | It lists what was wrong and what it cost, within 48 hours. | It lists what was wrong and what it cost. | /.spec/shared/business/campaigns/brief.md:3 | No record states a turnaround (trust-signal-plan G2). Claim removed. |
| landing-page.md | record | Restaurants only. Founded nine years ago by Priya Raman, a former restaurant controller. | Restaurants only. Founded in 2019. | /.spec/shared/business/business/info.md:7 | Founded 2019 is seven years ago, not nine. The founder name and role are repeated in the Form lead-in, so they stay there only. |
| landing-page.md | sense | > "First time in six years I knew my prime cost before the month was over." > Owner, taqueria, Austin TX (shown twice) | > "First time in six years I knew my prime cost before the month was over." > Owner, taqueria, Austin TX (shown once) | /.spec/shared/business/customers/testimonials.md:5 | The same testimonial appeared twice in a row. One copy kept. |
| landing-page.md | sense | Ledgerline was founded by Priya Raman, a former restaurant controller. Tell us who you are and which POS system you use. The review is free, and this form is the only ask. | Ledgerline was founded by Priya Raman, a former restaurant controller. Tell us who you are and which POS system you use. | landing-page.md Form Submit Button click trigger | The last sentence repeated the click trigger directly under it in the same section. |
| landing-page.md | brief | 1. Name ... 2. Restaurant ... 3. POS system (Toast, Square or Clover) ... | 1. Name ... 2. Restaurant ... 3. POS system (Toast, Square or Clover) ... 4. Email - so we know where to send the review | /.spec/shared/business/campaigns/brief.md:6 | The CTA goal names four fields (name, restaurant, POS system, email). Email was missing from the form fields. |
| landing-page.md | voice | Yes. Unlock game-changing financial clarity and supercharge your restaurant's profitability journey! | Yes. The review costs nothing. | /.spec/shared/business/brand/approved-copy.md:3 (tone example) | Hype that does not match the plain owner voice, and "profitability" outcomes no record backs (G6). |
| landing-page.md | sense | The review looks at one past month and returns a one-page list of what was wrong and what it cost. Ledgerline works only with restaurants. | The review is a second look at one past month, by a firm that works only with restaurants. | Writer brief, 4. Page job | The answer repeated the "What do I get back?" answer word for word. Rewritten to answer the bookkeeper objection with the restaurants-only fact. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| landing-page.md | Ledgerline keeps the books for about 200 independent restaurants. | /.spec/shared/business/business/info.md:8 (Clients: about 140 independent restaurants in 22 states) | The approved coverage line says about 200 clients. The business record and the page's hero and final CTA say about 140. The page now states two different client counts. |

## Handoff Notes

- Completed: Reviewed landing-page.md (one page, one batch) against the Writer brief, approved-copy.md, info.md, testimonials.md, audience.md, brief.md and the writer's prep packet. 10 edits made. Page title, approved About paragraph, approved hero line and approved coverage line are untouched.
- Decisions: The repeated CTA button label, the "Free, and the form is the only ask." click trigger and the client count in the hero and final CTA were kept. They are the CTA microcopy the designer notes and trust-signal plan place at each button on purpose. The founder name and role were kept in the Form lead-in (trust-signal plan places a named person near the form) and removed from the Stats list. `conversion.md` and `voc/research.md` named in the writer handoff are not present in `/.spec/shared/business/`. Their facts were checked through the writer's prep files.
- Open: The client must settle the client count (200 in approved copy vs 140 in info.md) before publishing. Writer's open items stand: testimonial and record clearance (FIXTURE markers), data-handling facts, handoff method and turnaround, post-review follow-up, non-listed POS systems.
