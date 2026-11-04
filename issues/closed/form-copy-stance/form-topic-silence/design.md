# Design: form-topic-silence

## Binding decisions, verbatim

From issues/chart/form-copy-stance/forks/form-silence.md, Taken:

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. `prepare-briefs.ts` stops emitting `contact_form_fact`; `page-kind-contact.md` drops it from inputs and drops its fact sentence; `page-brief.schema.json` keeps the optional key so stored and repair briefs still validate. One rule, stated in `page-kind-contact.md` and `page-kind-thank_you.md`: the page's body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, and nothing about what the form does or does not do; an invitation may point at the form and may not promise what happens after; never "there is no form" and never a claim of receipt (#440 kept). The thank-you validation line becomes: does not say a message was delivered, received or read, and does not say it was not. No prescribed heading or opening. Decided by 3a (remove the formula at its source) and truthfulness (C: the form does post). Rejected 1b (keeps a stock input), 1c (the demonstrated leak).
- 2a. The same silence rule, one line each, in `design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` beside SITE_PACKAGE_CONTACT_FORM, applied to contact and thank-you template text, with no template-content whitelist (B R2). The verify judge line in `write-satellite-content/subroutines/phases/verify.md` ("never narrates the writer's drafting inputs ... or drafting constraints") names what the contact form does or does not do as such a constraint; this sharpens an existing judge, it adds none (C). Rejected 2b (template disclaimers stay), 2c (new cost; misses paraphrase).
- 3a. Live networks keep their workaround; no regenerate step (5a).
- Proof: no paid launch; the prepare-briefs test asserts the field's absence; contact, thank-you, direction and reader-focus instruction tests follow the new rule without weakening vendor, privacy, link, no-form or false-receipt protections; the historical `TRANSFORMS` entry and recordings stay unchanged (B R1). Stated limit (B E12): this proves the contract the writer and designer receive, not how fresh generations read.

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, no new mechanism:
- 2a placement (B R4, C D1): the fenced SITE_PACKAGE_RULES block must stay byte-equal (`check-design-instructions.ts` `checkRuleBlock`); the silence rule goes as one sentence in the `contact_profile` paragraph of `units/site-design.md` and `repairs/site-design-repair.md`, outside the fence: contact and thank-you template text says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do. No template-content whitelist (B R2 stands over C's labels-only wording).
- 2a judge line (C D2): verify.md keeps the phrase "drafting inputs, missing sources or drafting constraints" intact and adds that what the contact form does or does not do is such a constraint.
- Proof (B R5): `client-voice-spine.test.ts` "(a) real prepare-briefs on the seed reproduces the recorded briefs" compares fresh briefs with the recorded contact brief, which keeps the key; that comparison expects the key absent from fresh briefs and compares the rest against the recorded brief with only that key omitted; recordings and `TRANSFORMS` unchanged.

Signposts carried (issues/chart/form-copy-stance/forks/signposts.md, Taken): 3a remove the formula at the producer, no new model judge; 4a structured records decide; 5a framework code, instructions and framework fixtures only, never client `.spec`, frozen fixtures and recordings never edited, no paid launch without a grant.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: writer and checker share one rule, so the instruction text states the rule the tests check by meaning (rule present, fact absent), not by exact sentences; criterion 1 fails on the base; proofs run the real prepare step and the real instruction rendering in the existing write-satellite-content and design-satellite-homepage tests; no model call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `briefJson` (stop emitting `contact_form_fact`);
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`, `page-kind-thank_you.md`; `subroutines/phases/verify.md` judge line;
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` (`contact_profile` paragraph only; the fenced rule block unchanged);
- the existing tests that pin the old contract, changed with their reason: `prepare-briefs.test.ts` contact-field case (asserts absence), `contact-no-reply.test.ts`, `direction-instructions.test.ts` contact pattern, `reader-focused-copy.test.ts` thank-you line; `.claude/hooks/tests/client-voice-spine.test.ts` fresh-brief comparison (expects the key absent, compares the rest) (B).

Consumers of the changed state: `assemble-page.ts` `validateBriefSchema` (page-brief.schema.json `additionalProperties: false`, key stays optional); `verify-network.ts` `repairBrief` spreads stored prep briefs (old key survives and validates); `client-voice-spine-adaptations.test.ts` `TRANSFORMS` records the key as a historical addition and must keep reproducing the committed file byte for byte (B); `check-design-instructions.ts` `checkRuleBlock` scans both design files and requires the fenced block to equal SITE_PACKAGE_RULES (B,C).

Exclusions: no schema key deletion; no template sentence check or whitelist; no endpoint or delivery work (the unconnected-form contract stays); no live network edits; no new judge.

