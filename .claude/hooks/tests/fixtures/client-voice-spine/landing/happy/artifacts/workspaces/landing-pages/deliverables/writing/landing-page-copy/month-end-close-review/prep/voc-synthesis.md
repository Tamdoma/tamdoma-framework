# VOC Synthesis: Ledgerline Free Month-End Close Review

Method: Joanna Wiebe's voice-of-customer method. Learn how customers describe the problem, the outcome they want, what they tried, what made them act and what held them back. Let those words shape the headline, proof and objections.

## Source Check

| Source | Status | Use |
|--------|--------|-----|
| `/.spec/shared/business/customers/testimonials.md` | Present. Two quotes, attributed by role and city only. | Only source of direct customer language. |
| `/.spec/shared/business/voc/research.md` | Absent | No interviews, surveys or notes. |
| `extraction/voc-phrases` output | Not run (not in the prep route) | n/a |
| `/.spec/shared/business/campaigns/brief.md` | Present | Offer and pain framing. Written by the business, not a customer quote. |
| `/.spec/shared/business/goals/audience.md` | Present | Audience description. Not a customer quote. |
| `/.spec/shared/business/brand/approved-copy.md` | Present | Owner voice. Not a customer quote. |

VOC status: partially present. Two real quotes exist. Everything else below is marked `[quoted]` or `[inferred]`. Sections that lean on `[inferred]` items carry the warning: based on inferred VOC data. Validate with real customer research before launch.

Both testimonials carry the record note "FIXTURE: invented. Never publish." Confirm they are cleared for publication before they appear on the live page.

## Pain Points

Warning: partly based on inferred VOC data.

1. Not knowing the numbers until it is too late to act. `[quoted]` "First time in six years I knew my prime cost before the month was over." (owner, taqueria, Austin TX). The quote implies six years of not knowing. Brief wording: "never knowing real food cost and labor percentages until the accountant calls in April." `[brief, not a customer quote]`
2. Books eating personal time. `[quoted, implied]` "I got my Sundays back." (owner, two-location cafe, Portland OR). Brief wording: "still does the books on Sunday nights." `[brief]`
3. A bookkeeper who does not understand food and labor cost. `[audience record, not a customer quote]`
4. Not knowing what is wrong or what it costs. `[inferred]` This is the gap the review's one-page list closes.

Ranking reason: item 1 is the only pain stated in a customer's words with a time span (six years) and it matches the campaign's primary pain. Item 2 is the second quote and is the most concrete lifestyle cost. Items 3 and 4 have no customer wording.

## Desire Statements

Warning: partly based on inferred VOC data.

1. Know prime cost before the month is over. `[quoted]` Source quote in Pain Points item 1.
2. Get Sundays back. `[quoted]` Source quote in Pain Points item 2.
3. Know food cost and labor percentages on time, not at tax time. `[brief]` Source: primary pain wording.
4. Books closed by the 10th, every month. `[approved copy, owner voice]` Exact wording: "Your books, closed by the 10th. Every month."

Ranking reason: items 1 and 2 are the only customer-worded desires and are the most specific. Item 3 restates the pain as an outcome. Item 4 is the owner's promise for the ongoing service, not what a customer said.

## Objection Patterns

Warning: based on inferred VOC data. No record contains a customer objection. These come from the audience and offer shape. Each rebuttal uses only facts in the records. Where the records are silent, the rebuttal is an open question and the page must not claim anything.

| Rank | Objection `[inferred]` | Rebuttal angle | Source facts available | Page placement |
|------|------------------------|----------------|------------------------|----------------|
| 1 | "What do I have to hand over, and how?" Sharing a month of books is a real ask. | Cannot rebut from records. The records do not say how books are shared, turnaround time, or confidentiality. | None | Open question O1. FAQ once answered. |
| 2 | "Free means a sales pitch." | Say what the owner gets back: a one-page list of what was wrong and what it cost, for one past month. State the review as a standalone deliverable. | Offer description | Hero subhead, CTA text under the button, FAQ |
| 3 | "Will it work with my POS?" | Name the supported systems. The form already asks for the POS system. | Works with Toast, Square and Clover POS data | Mechanism section, FAQ |
| 4 | "Do they understand restaurants?" | Restaurants only. Founder ran numbers for a restaurant group for nine years and was a restaurant controller. About 140 independent restaurants in 22 states. | info.md, approved-copy.md | Proof section, about paragraph |
| 5 | "I do not have time for one more thing." | Four-field form. The outcome is time back (Sundays quote). | cta_goal, testimonial | Form, final CTA |

## Sticky Phrases

Ranked by reuse across hero, proof, CTA and FAQ.

1. "I got my Sundays back." `[quoted]` Proof section. Short and concrete. Also a candidate pull quote near the form.
2. "First time in six years I knew my prime cost before the month was over." `[quoted]` Proof section, directly after the mechanism. Use as written.
3. "Your books, closed by the 10th. Every month." `[approved copy, exact wording]` Hero headline. Use word for word or not at all. Note it describes the ongoing service. The hero subhead must make clear the free offer is a review of one past month.
4. "knew their food cost on Tuesday, not in April" `[approved copy, inside the exact-wording About paragraph]` Do not quote as a fragment. If used, use the About paragraph whole and word for word. Placement: solution section or near the final CTA.
5. "Sunday nights" `[brief]` Problem section. Business wording, so use as audience-recognition language, not as a customer quote.

## Synthesis Notes

Warning: partly based on inferred VOC data.

- Primary emotional driver: relief from not knowing, and getting personal time back. Both quotes point at it.
- Language register: plain, first person, owner to owner. Short sentences. Restaurant vocabulary the reader already uses: prime cost, food cost, labor percentage.
- Trust gap: the proof is two short quotes. No names, no numbers on results, no guarantee, no case study. The strongest facts are the founder's background, 140 clients, 22 states, restaurants only, and POS support. The page must not add results, percentages, or turnaround promises.
- Unexploited angle: the review output itself. "A one-page list of what was wrong and what it cost" is concrete and specific. A sample or description of what the list contains would answer the "what do I get" question, but no record describes its contents, so it needs input from the business (O2).

Open questions for the business:

1. O1: How does the owner send one month of books, how long until the list comes back, and how is the data protected?
2. O2: What does the one-page list contain? Is a redacted sample available?
3. O3: Are the two testimonials cleared for publication, and may the page show role and city?
4. O4: Is the free review tied to an ongoing sign-up, and may the page mention the from-$450-per-location price?

## Proper Noun Allowlist

Only these names may appear in copy. Source in brackets.

| Value | Use | Source |
|-------|-----|--------|
| Ledgerline | Business name | info.md |
| Priya Raman | Owner, founder, former restaurant controller | approved-copy.md, info.md |
| Toast, Square, Clover | Supported POS systems | info.md |
| owner, taqueria, Austin TX | Testimonial attribution | testimonials.md |
| owner, two-location cafe, Portland OR | Testimonial attribution | testimonials.md |

No customer personal names exist in the records. Use no others.
