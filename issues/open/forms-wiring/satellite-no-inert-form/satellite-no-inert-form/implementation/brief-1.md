# Sub-brief 1 (U-A): contact/thank-you content contracts — satellite-no-inert-form

## 1. Goal

Leaf decisions D3, D4, D5: remove every instruction that tells writers the contact page has a form, that a submission was sent, or that anyone reads or replies, and drop the thank-you privacy-note. Only prompt/template files and their contract fixtures change; no code.

## 2. Numbered acceptance criteria

1. `page-kind-contact.md` `required_sections` becomes exactly `invitation`, `reach-note` (replacing `form-instruction` and `response-note`). The `reach-note` instruction states the page carries no way to send a message and directs the reader to the business's own details (the `nap-block`) or the site's other coverage; it promises no reply and names no email, phone, or address. No remaining instruction claims a message is sent, received, or read.
2. `page-kind-thank_you.md`: `confirmation` is redefined to acknowledge the page as the end of the contact path with nothing sent or stored; `next-steps` unchanged; `privacy-note` is removed from `optional_sections` and its text deleted. No remaining instruction claims a message was sent, received, or will be read.
3. `test/fixtures/page-kind-anatomies.example.json`: `page_kinds.contact.required_sections` becomes `["invitation", "reach-note"]`; `page_kinds.thank_you.optional_sections` becomes `[]`. All other fields unchanged.
4. `test/fixtures/bodies/contact.body.md`: `## form-instruction` heading becomes `## reach-note` (keep `## invitation`; body filler text stays). `thank_you.body.md` is unchanged (its headings `## confirmation`/`## next-steps` still match).
5. The committed test `contact and thank_you anatomies carry no form or receipt sections` in `test/content-weaver-contract.test.ts` passes after your change. It is red now — do not edit it.

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — file to rewrite
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md` — file to rewrite
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topic_hub.md` — sibling page-kind shape to copy
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json`
- `.claude/skills/write-satellite-content/test/fixtures/bodies/contact.body.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Paths this unit owns (touch nothing else):

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md`
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json`
- `.claude/skills/write-satellite-content/test/fixtures/bodies/contact.body.md`

Interface: `content-weaver-contract.test.ts` asserts every anatomy `required_sections` name appears verbatim in `page-kind-<kind>.md`, and the new contract test pins the exact section lists above. Keep the existing file shape: `## LLM Template`, `Inputs to splice`, numbered output structure, `## Validation` bullet list, disclaimer rule line.

Do not touch `test/fixtures/bodies/thank_you.body.md`, `test/content-weaver-contract.test.ts`, `prepare-briefs.ts`, or anything else.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — workers never edit tests; a wrong or red planned test is a mismatch returned to A.
- Do not rename `confirmation` or `invitation` — the anatomy and fixtures key those names; renaming breaks sibling contract checks. Exception: a revised brief from A.
- Do not keep any phrasing that says a message is sent/received/read, e.g. "confirm the form submission went through" — that is the defect this leaf removes. The only sanctioned mention of the dead state is honest: nothing is sent or stored.
- Do not touch `contact_pair` references elsewhere — they are sibling-leaf owned.
- Do not change `nap-block`, `hours`, `map-placeholder`, `service-area-note`, dilutor or validation semantics beyond the form/receipt removal.

Reasons: the criterion is that fresh bodies make no claim of sending, receipt or reading; every named exclusion preserves either a locked contract or sibling ownership. Exceptions only through a revised brief from A.

## 6. Ordered steps

1. Read both subroutine files and the anatomy fixture (criteria 1-3).
2. Rewrite `page-kind-contact.md`: splice list and structure to `invitation` + `reach-note`; adjust the entity_intake paragraph numbering; keep validation bullets, updating the `response-note` bullet into a reach-note bullet (no reply time promised, no email/phone/address printed).
3. Rewrite `page-kind-thank_you.md`: `confirmation` redefinition, drop `privacy-note` from inputs and structure; validation keeps sentinel/no-NAP rules.
4. Update the anatomy fixture exactly per criterion 3.
5. Rename the heading in `contact.body.md` (`## form-instruction` → `## reach-note`; keep the `form-instruction plain plain ...` filler or rename filler consistently — headings are what the contract tests read).
6. Run the commands in section 7 (criterion 5). ~4-5 files, under 20 turns.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile   # first, in the worktree
akrogon run-check --name "u1-satellite-content" -- bun test ./.claude/skills/write-satellite-content/test/
```

Cite the printed `check u1-satellite-content: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

All acceptance criteria true, `u1-satellite-content` check exits 0, commit made on detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
