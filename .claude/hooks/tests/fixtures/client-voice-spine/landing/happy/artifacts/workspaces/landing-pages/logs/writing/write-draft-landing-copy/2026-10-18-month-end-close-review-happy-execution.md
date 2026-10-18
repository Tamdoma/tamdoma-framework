---
skill: write-draft-landing-copy
result: DONE
status: success
coverage: complete
local_plans:
  - sections/hero
  - sections/benefits
inventory:
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/disclaimer.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/privacy-policy.md
  - /.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/field-mapping.md
---

# write-draft-landing-copy: month-end close review, copy-execution

Handoff: `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json` (route `execution`, blueprint `advertising-landing-page`).

## Checks

- Handoff: `$schema` is `handoff-v1`, log path and deliverable dir present.
- Voice source: read `brand/approved-copy.md` whole (approved by Priya Raman, owner, 2026-09-22, all marketing copy). `voice.md` does not exist, which the check allows.
- Inputs: campaign brief, audience, conversion and `section_sequence_path` exist. The sequence has 9 sections.
- VOC check: `check-voc-research.ts` printed `usable`. File read whole. 36 entries, all market or competitor, no client voice.
- Proper nouns: only Ledgerline, Priya Raman, Toast, Square, Clover and the two testimonial attributions from the prep allowlist. No forum usernames, subreddit names or competitor names on the page.

## Decisions

- Follows the section sequence in order: hero, problem, solution, benefits, mechanism, proof, form, FAQ, final CTA. One CTA throughout: form submit (name, restaurant, POS system, email).
- Hero headline is written from the offer record. The approved line "Your books, closed by the 10th. Every month." is not used as the review's promise. It appears once, in the solution section, as what Ledgerline does for clients every month, followed by a sentence separating it from the free review.
- Priya Raman's About paragraph is used word for word in the solution section.
- One forum quote ("What good is a P&L that's a month old?") and one phrase ("Turns out the constraint was not ability, but time!") are shown as recorded, attributed by role only, and presented as owner voice, never as Ledgerline client proof.
- Both testimonials are framed as clients' words about ongoing bookkeeping, with a line stating they are not results of the review.
- Benefits carry no price, time-saved or accuracy numbers. Price appears once, in the FAQ, as "from $450 per month per location".
- Unanswered gaps are omitted from the copy, not guessed. No claim about what the owner sends, access level, data handling or retention, turnaround, follow-up contact, guarantee or "no obligation" appears. The mechanism and FAQ sections use only the `conversion.md` wording ("free", "the form is the only ask").
- The "Will you make the same mistakes?" objection is answered with the review itself plus the founder's recorded nine years. The "handing my books to a stranger" FAQ is dropped because no record answers it.
- Field mapping omits the optional phone field. The brief's form has four fields and the form is the only ask. `restaurant` maps to `companyName` and `pos_system` to a custom field. Confirm both names in GHL.
- Legal pages are minimal and factual. Privacy policy has no retention, sharing or sale claims, because no record supports them.

## Open items for the owner before this goes live

1. What the owner sends for the review, whether access is view-only, how the books are stored and kept, turnaround, and what happens after the list is sent. The page is silent on all of these. This is the largest trust gap, and the hero's "the form is the only ask" depends on the answer.
2. `customers/testimonials.md` and `business/info.md` carry "FIXTURE: invented ... Never publish" markers. The copy uses both because the section sequence calls for them. Confirm the markers are test scaffolding before any live use.
3. Privacy policy needs a real contact method, data retention and sharing terms, and a legal review. None exist in the records.
4. The POS field offers Toast, Square and Clover only, as those are the recorded systems. Decide how to handle owners on other systems.
