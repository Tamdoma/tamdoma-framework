# How do readers contact a satellite?

## Question
Q1 · How does a reader contact the publisher of any satellite?
- A Renderer-owned static Formspark form, with a form ID per site.
- B Static contact page with an email address or outbound link, no form.

### Carries
- render-page.ts:69-80 rejects raw HTML in content.
- Existing Formspark library: .claude/skills/_shared/libraries/formspark/INDEX.md.

## Findings
- page-mix-tables.json gives contact only to partner_business. (A,B,C)
- B recommends A: matches the reported request without a custom backend. A proposed B. C proposed a module taking a mailto or external form URL.
- Human prerequisite under A: the owner creates each form and supplies its ID before launch. Formspark setup docs, accessed 2026-09-28. (B)

## Taken
Blind round 2026-09-28: slots/contact-route-A/B/C, merged, rebuttals. QR (who creates Formspark forms) and QS (spam protection) were asked and then replaced by the operator's answer.
Operator 2026-09-28: "We can have a contact page, but the form should lead to nowhere. I don't want any spam. The forms are sendable, but the actual form content isn't sent anywhere. They do redirect to the thank you page after they're filled out."
Challenge given: readers who send correction, removal or privacy requests get silence. Offered a no-form page (O2) or a real inbox (O3).
Operator 2026-09-28: "qu - o1"

- QU-O1: every site type has a contact page with a renderer-owned form that submits to that site's own thank-you page. Fields carry no name, so nothing is sent. No Formspark, no keys, no inbox. The (field profile, layout) pair is allocated per site without replacement, read-only peers reserved first. The footer links the contact page on every page and every variant. Contact anatomy drops NAP, hours and map unless real business facts exist, and copy follows the QQ-O1 identity.
