# Brief R1: repair review findings (contact doc, e2e title)

## 1. Goal

Fix recorded findings A/F1, B/F1, B/F2, and B/N1 without changing behavior.
Plan D10 and criterion 6 already state the correct contract; the implementation
drifted and the repair realigns it.

## 2. Numbered acceptance criteria

1. `page-kind-contact.md` step 3 (form-instruction) claims no delivery or
   transmission to owners; it says the page carries a form the reader fills
   in, keeping the writer-writes-no-HTML rule (B/F1, QU-O1).
2. `page-kind-contact.md` references only anatomy keys the schema allows
   (required_sections, optional_sections); the `conditional_sections` line is
   gone and nap-block/hours/map-placeholder are listed under
   optional_sections with the entity_intake gating prose kept (A/F1, B/F2).
3. The doc's optional_sections list matches the fixture's
   (nap-block, hours, map-placeholder, service-area-note).
4. The e2e short-pool case title no longer claims the halt fires "at pool
   build"; it names the plan stage while keeping `CONTACT_POOL_TOO_SMALL`
   verbatim (B/N1).
5. Changed tests pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` (optional-section gating pattern to copy)
- `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` (allowed keys)
- `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json` (contact entry)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `write-satellite-content/subroutines/targeted/page-kind-contact.md`
- `dev-render-satellite/test/contact-page-e2e.test.ts` (one title string only)

Prerequisites: none; all implementation landed. No shared test resource.
Decision: doc fix, not schema admission (review A offered either; the landed
fixture already uses optional_sections, so the doc realigns to it).

## 5. Do-not, reasons and exceptions

- Do not change the schema, fixture, or any behavior. Reason: the contract is
  correct; only the doc drifted. Exception: none.
- Do not weaken the conditional rule: nap-block/hours/map-placeholder stay
  gated on real entity_intake facts, and the no-delivery, no-reply-time,
  no-contact-facts rules stay. Reason: criterion 6. Exception: none.
- Do not rename the `CONTACT_POOL_TOO_SMALL` halt or alter any assertion.
  Reason: fixed references and green tests stay green. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface;
  the exception is a revised brief from B authorizing that change.
- Restated: prose-only repair, rules intact, names and assertions intact;
  mismatch back to B for anything else.

## 6. Ordered steps

1. Rewrite step 3 without the delivery claim (criterion 1).
2. Replace the conditional_sections line with the optional_sections list plus
   gating prose (criteria 2, 3); verify against schema and fixture.
3. Retitle the e2e case (criterion 4).
4. Run section 7 command; fix failures inside owned paths.

Advisory size: about 2 files, under 8 turns.

## 7. Commands

Run `bun install` once first in this worktree, then:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
