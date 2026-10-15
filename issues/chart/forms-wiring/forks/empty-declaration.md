# Empty declaration

## Question
Q1: When a site has no form entries, what does forms-declaration write?
- No file, and forms.yaml and offers.yaml become conditional declared outputs (A,B).
- Always write `forms: []` so the declared output exists (C).

### Carries
- `forms-declaration.md:55`: "Do not create forms.yaml" when there are no entries. C's option reverses this line.

## Findings
- `forms-declaration.md:21-25` declares forms.yaml and offers.yaml unconditionally, `:55` writes nothing with no entries, and `:79` leaves offers untouched without offer_slug. Handoff parity and deliverable verification then fail (C).
- Conditional outputs need every reader of the declared outputs to accept an absent file for a no-forms site, proven by running the real parity and completion checks in tests (B,C).
- Always writing keeps the readers unchanged, and every no-forms site carries an empty file (A).
