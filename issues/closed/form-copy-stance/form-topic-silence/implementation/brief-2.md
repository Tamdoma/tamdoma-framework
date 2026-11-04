# Brief 2 — U2: silence rule in writer instructions and verify judge (plan D2, D3, D4)

## 1. Goal

The contact and thank-you writer instructions plus the verify judge line state one rule: say nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do. The delivery fact (`contact_form_fact`) is dropped. Implements plan decisions D2-D4 for criteria 2, 4 and 5.

## 2. Numbered acceptance criteria

1. `page-kind-contact.md` carries the full-form rule (below), names `body, headings and meta description`, keeps the no-form and no-receipt prohibitions and the vendor, privacy and no-invented-contact rules, and contains neither `contact_form_fact` nor "messages are not delivered".
2. `page-kind-thank_you.md` carries the same full-form rule; its validation line reads exactly: "The confirmation does not say a message was delivered, received or read, and does not say it was not; it names no email, phone, or address." `noindex`, both duties and the no-NAP rules stay.
3. `verify.md`'s reader-focus bullet keeps "drafting inputs, missing sources or drafting constraints" verbatim and gains, on the same bullet after "stay allowed.": " What the contact form does or does not do is such a drafting constraint."
4. Planned tests green: `bun test ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` and `bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` exit 0.

The full-form rule text (use verbatim, two sentences):

> The page's body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, and nothing about what the form does or does not do. An invitation may point at the form and may not promise what happens after; never say there is no form and never claim receipt.

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — currently names `contact_form_fact` in "Inputs to splice" and states the fact in a paragraph beginning "The brief's `contact_form_fact` states it:"; its validation bullet begins "The body claims neither that the page has no form nor that a message is sent, stored, received or answered; `contact_form_fact` is the fact."
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md` — validation bullet "The confirmation claims no delivery, receipt, or reading, and names no email, phone, or address."
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — §2 Judge bullet "Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs, missing sources or drafting constraints. Source attribution, a ranking or review method the reader needs, and the about page's research coverage stay allowed."
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `page-kind-contact.md`: remove the `contact_form_fact` bullet under "Inputs to splice"; replace the paragraph "The brief's `contact_form_fact` states it: the page renders a contact form whose messages are not delivered. Never claim the page has no form, and never claim a submitted message is sent, stored, received or answered." with the full-form rule above (one paragraph); replace the validation bullet "The body claims neither that the page has no form nor that a message is sent, stored, received or answered; `contact_form_fact` is the fact." with "The body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do. Never claim the page has no form, and never claim receipt." All other lines unchanged (vendor/privacy sentence, no-invented bullet, `entity_intake` rules, `[[BODY_LINK_HOST]]`, dilutor rule).
- `page-kind-thank_you.md`: insert the same full-form rule as one new paragraph immediately before the paragraph starting "The page is `noindex`"; change the validation bullet to the exact line in criterion 2. Everything else unchanged.
- `verify.md`: append the sentence in criterion 3 to the end of the named bullet, same line or continuing text — the bullet's existing wording must remain a verbatim substring.
- You own those three paths. No prerequisite units, no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit `subroutines/shared/cross-site-copy-rule.md` — it is the single source of the shared rule; the design restates it nowhere.
- Do not edit `kit/quickref.md` or any other subroutine — the design names exactly the five files; U2 owns three of them.
- Do not weaken or drop kept rules: vendor (`form service or provider`), privacy (`data collection, storage or privacy handling`), "No invented phone, street address, email, or map location", `noindex`, the never-host `[[BODY_LINK_HOST]]` lines, sentinel and disclaimer lines.
- Do not edit tests — a red or wrong planned test returns a mismatch, never a fix.
- Do not prescribe a heading or opening — the design explicitly rejects it.
- If the planned wording collides with an existing assertion you can see, return a mismatch with evidence instead of rewriting scope; the exception is a revised brief from A.

Reasons restated: the design's rule is one sentence shared by every surface; kept protections are criterion 5; no new surfaces, no new judge. Exceptions: only an A-issued revised brief.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit `page-kind-contact.md` per section 4; grep it for `contact_form_fact` and `messages are not delivered` → zero hits.
3. Edit `page-kind-thank_you.md` and `verify.md` per section 4.
4. Run the two targeted tests (section 7) through `akrogon run-check`.
5. Commit with message `feat(form-topic-silence): silence rule on contact, thank-you and verify instructions`.

Advisory size: 3 files, under 12 turns.

## 7. Commands

```bash
akrogon run-check --name 'u2-reader' -- bun test ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts
akrogon run-check --name 'u2-direction' -- bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts
```

Expect exit 0 each; cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the commit exists. Report the commit id and paste the `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
