# Brief: form-topic-silence

## What

Satellite contact and thank-you copy stops telling readers what the form does. `prepare-briefs.ts` no longer writes `contact_form_fact` into contact briefs, and the writer instructions (`page-kind-contact.md`, `page-kind-thank_you.md`), the design instructions for contact and thank-you templates (`site-design.md`, `site-design-repair.md`) and the verify judge line state one rule: say nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do; an invitation may point at the form and may not promise what happens after; never say there is no form and never claim receipt. The optional schema key stays so stored briefs still validate.

## Why

On network ayang-pbn-2026-q4 every contact page and 8 of 10 thank-you pages told readers the form does nothing ("Zero messages sent or stored", "Read the thank-you literally"), 18 of 20 meta descriptions repeated it, and nine contact templates carried "This form sends nothing and stores nothing". The operator rejected the network before deploy because it read as a broken site (Tamdoma/tamdoma-framework#549). The cause is the brief field added for #440 that hands writers "messages are not delivered" as a fact to splice; the renderer's form does post to the thank-you page, so the sentence was also false.

## Done-criteria

1. A contact brief prepared by the real prepare step carries no `contact_form_fact`; a stored brief and a repair brief that still carry it validate and assemble.
2. The contact writer instruction as rendered for create and repair, and the thank-you writer instruction as the file both renders inject, carry the silence rule naming body, headings and `meta_description`, keep the no-form and no-receipt prohibitions, and no longer list or state the delivery fact; the thank-you validation line forbids both a delivery claim and a non-delivery claim. (C)
3. The design create and repair instructions carry the same rule for contact and thank-you template text in their `contact_profile` paragraph, outside the fenced rule block, which still equals SITE_PACKAGE_RULES verbatim (drawn fields, no action attribute unchanged). (B,C)
4. The verify judge instruction keeps "drafting inputs, missing sources or drafting constraints" and names what the contact form does or does not do as such a constraint. (C)
5. The vendor, privacy, no-invented-line and no-reply protections on the contact instruction and the delivery-claim ban on the thank-you line still hold; the direction-instruction contact pattern is replaced by the silence rule, not dropped; the spine's fresh-brief comparison expects the key absent and matches the rest of the recorded contact brief; recordings and historical transforms are unchanged. (B,C)
