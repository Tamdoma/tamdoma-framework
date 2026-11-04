# Form topic silence

## Question

1. What replaces the brief's delivery fact? 1a (rec) stop emitting and consuming `contact_form_fact`, keep the optional schema key, and give writers and designers one topic-silence rule; 1b shorten the fact; 1c keep it as hidden guidance.
2. Which surfaces? 2a (rec) contact and thank-you bodies, headings and meta descriptions, the thank-you validation line, contact and thank-you template text in design create and repair, and the existing verify judge line; 2b writer only; 2c add a new judge or phrase scanner.
3. Live networks? 3a (rec) no framework action.

### Carries

Signposts (forks/signposts.md, Taken): 3a remove the formula at the producer, no new judge, truthfulness stays (#440); 5a no client `.spec`, frozen fixtures never edited. Prior delivery: issues/closed/satellite-design-lane/contact-form-fact (operator chose normal forms with no action pending per-build connection).

## Findings

Merged: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md (C: none).

- (A,B,C) `prepare-briefs.ts` `briefJson` emits the non-delivery string into every contact brief; `page-kind-contact.md` splices it; `page-kind-thank_you.md` Validation "claims no delivery, receipt, or reading" reads as a required denial. better-than-training, 2026-11-04.
- (B R3) Designers read every body (site-design.md Reading inputs); that they copied the disclaimer from bodies is an inference; the intake reports the template text itself.
- (C) `assemble-page.ts` validates briefs against page-brief.schema.json with `additionalProperties: false`, and repair briefs spread stored prep briefs, so deleting the schema key would halt live networks.
- (C) The renderer emits `action=<contact>/thank-you`, so "nothing is sent" was also false.
- (B Q1, C) `meta_description` is written in the evidence draft, not the body.
- (B R1) `client-voice-spine-adaptations.test.ts` `TRANSFORMS` records the key as a historical addition to the captured contact brief; its byte-for-byte reproduction must keep holding.
- (B R2) A template whitelist (labels, submit, bindings only) would exclude useful text such as required-field guidance.
- No external operation; no paid launch (B,C).

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. `prepare-briefs.ts` stops emitting `contact_form_fact`; `page-kind-contact.md` drops it from inputs and drops its fact sentence; `page-brief.schema.json` keeps the optional key so stored and repair briefs still validate. One rule, stated in `page-kind-contact.md` and `page-kind-thank_you.md`: the page's body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, and nothing about what the form does or does not do; an invitation may point at the form and may not promise what happens after; never "there is no form" and never a claim of receipt (#440 kept). The thank-you validation line becomes: does not say a message was delivered, received or read, and does not say it was not. No prescribed heading or opening. Decided by 3a (remove the formula at its source) and truthfulness (C: the form does post). Rejected 1b (keeps a stock input), 1c (the demonstrated leak).
- 2a. The same silence rule, one line each, in `design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` beside SITE_PACKAGE_CONTACT_FORM, applied to contact and thank-you template text, with no template-content whitelist (B R2). The verify judge line in `write-satellite-content/subroutines/phases/verify.md` ("never narrates the writer's drafting inputs ... or drafting constraints") names what the contact form does or does not do as such a constraint; this sharpens an existing judge, it adds none (C). Rejected 2b (template disclaimers stay), 2c (new cost; misses paraphrase).
- 3a. Live networks keep their workaround; no regenerate step (5a).
- Proof: no paid launch; the prepare-briefs test asserts the field's absence; contact, thank-you, direction and reader-focus instruction tests follow the new rule without weakening vendor, privacy, link, no-form or false-receipt protections; the historical `TRANSFORMS` entry and recordings stay unchanged (B R1). Stated limit (B E12): this proves the contract the writer and designer receive, not how fresh generations read.

Corrections after the combined final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, no new mechanism:
- 2a placement (B R4, C D1): the fenced SITE_PACKAGE_RULES block must stay byte-equal (`check-design-instructions.ts` `checkRuleBlock`); the silence rule goes as one sentence in the `contact_profile` paragraph of `units/site-design.md` and `repairs/site-design-repair.md`, outside the fence: contact and thank-you template text says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do. No template-content whitelist (B R2 stands over C's labels-only wording).
- 2a judge line (C D2): verify.md keeps the phrase "drafting inputs, missing sources or drafting constraints" intact and adds that what the contact form does or does not do is such a constraint.
- Proof (B R5): `client-voice-spine.test.ts` "(a) real prepare-briefs on the seed reproduces the recorded briefs" compares fresh briefs with the recorded contact brief, which keeps the key; that comparison expects the key absent from fresh briefs and compares the rest against the recorded brief with only that key omitted; recordings and `TRANSFORMS` unchanged.
