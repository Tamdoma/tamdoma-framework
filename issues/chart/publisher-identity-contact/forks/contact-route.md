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
