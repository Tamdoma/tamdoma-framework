# Merged map: form-copy-stance (#549)

Sources: A, slots/map-B.md, slots/map-C.md, 2026-11-04. The seats agree on nearly every point.

- Cause (A,B,C): `prepare-briefs.ts` `briefJson` writes `contact_form_fact: 'The page renders a contact form whose messages are not delivered.'` into every contact brief; `page-kind-contact.md` lists it under inputs to splice and states it; `page-kind-thank_you.md` Validation "claims no delivery, receipt, or reading" reads as a required denial; the design worker reads every page body (site-design.md Reading inputs) and mirrors the stance into templates.
- Q1 Producer removal (B,C): stop emitting `contact_form_fact` and stop consuming it in the instructions; keep the optional schema key, because `assemble-page.ts` validates briefs with `additionalProperties: false` and repair briefs spread stored prep briefs (`verify-network.ts` `repairBrief`), so deleting the key halts `BRIEF_SCHEMA_INVALID` on live networks (C, B D4).
- Q2 Replacement rule (B,C): topic silence. Contact and thank-you bodies, headings and `meta_description` (written in the evidence draft, not the body: B Q1, C) say nothing about whether a message is sent, delivered, stored, read or answered, or what the form does or does not do; the invitation may point at the form and may not promise what happens after; the #440 prohibitions stay (never "no form", never claim receipt). No prescribed replacement heading or opening (B). (C) the renderer emits `action=<contact>/thank-you`, so "nothing is sent" was also false.
- Q3 Thank-you line (C): rewrite to "does not say a message was delivered, received or read, and does not say it was not".
- Q4 Design templates (B,C): one rule line in `site-design.md` beside SITE_PACKAGE_CONTACT_FORM and in the repair path (`site-design-repair.md`, B): contact and thank-you templates carry field labels, a submit label and bindings, and no sentence about what the form does. No mechanical template sentence check (C: refuses "Fields marked * are required." and fails saved packages).
- Q5 Review (C): sharpen the existing verify judge line ("never narrates the writer's drafting inputs... or drafting constraints") to name what the contact form does or does not do. (B) adding a new judge or phrase scanner rejected; B does not address sharpening the existing line.
- Q6 Live networks (B,C): no framework action (5a).
- Q7 Proof (B,C): no paid launch; prepare and injection tests plus instruction-text agreement; flip the prepare-briefs test to assert absence; adjust `contact-no-reply`, `direction-instructions`, `reader-focused-copy` and the `client-voice-spine-adaptations` TRANSFORMS entry (B E11) without weakening vendor, privacy, link, no-form or false-receipt protections. Fresh generation is not proven by these (B E12).
- No external operation (B,C).

A's proposed pick: Q1-Q4 and Q6-Q7 as agreed; Q5 take C's sharpening of the existing judge line (no new judge).

Points where slots differ: Q5 only (B silent).
