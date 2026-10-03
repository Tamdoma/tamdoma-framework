# Brief U4: render-page tests for the 5 new contact profiles

## 1. Goal

Implement plan D8: `render-page.test.ts` gains a describe proving each of the 5 new contact field profiles renders a contact page carrying its own declared fields (brief criterion 3).

## 2. Numbered acceptance criteria

1. New `describe('contact field profiles', ...)` in `.claude/skills/dev-render-satellite/test/render-page.test.ts`, placed near the existing `form button contrast` describe.
2. For each profile id in `['callback', 'compact', 'service', 'review', 'commercial']` and each layout in `['stacked', 'two-column']`: `renderPage(ctxA, sourceFor({ urlPath: '/contact', pageKind: 'contact', contactForm: { field_profile: id, layout } }), new Map())` succeeds and the returned `page.html` contains `id="contact-<fieldId>"` and `for="contact-<fieldId>"` for every field id the profile declares.
3. Field expectations are asserted against the shipped profile data (read `CONTACT_FIELD_PROFILES` from the vocabulary module and find the profile by id — do not re-declare the field lists), so a field-set regression fails. Additionally assert the five profiles' field-id sets are pairwise different (one line, against the shipped array).
4. Also assert each emitted control carries the profile's `required` flag semantics: fields with `required: true` appear with ` required` in their tag, `required: false` without (spot check per profile is fine — the smallest assertion that would catch a required-flag regression).
5. `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts` passes.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/render-page.test.ts` (`ctxA`, `sourceFor`, existing `form button contrast` describe — copy its `renderPage`/`sourceFor` usage)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `contactForm` (~line 404): emits `<input id="contact-<id>" type="..."`/`required?`, `<label ... for="contact-<id>">`, textarea for `type: 'textarea'`; `two-column` splits fields across two divs.
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `CONTACT_FIELD_PROFILES` now has 8 entries at HEAD: minimal, standard, detailed, callback, compact, service, review, commercial.
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-render-satellite/test/render-page.test.ts` only.
- Vocabulary import path used by render-page.ts: `../../../workspaces/seo/satellite-network/lib/satellite-vocabulary` relative to `scripts/`; from `test/` it is `../../workspaces/seo/satellite-network/lib/satellite-vocabulary` — verify by reading an existing import in `test/` first.
- `contactForm(thankYouRoute, pair)` signature: `{ field_profile: string; layout: string }`.
- New profile field sets (for sanity, assert against shipped data anyway):
  - callback: name(req), phone(req)
  - compact: email(req), message(req)
  - service: name(req), phone(opt), subject(req), message(opt)
  - review: email(opt), subject(opt), message(req)
  - commercial: name(req), company(opt), email(req), subject(opt)

## 5. Do-not, reasons and exceptions

- Do not edit `render-page.ts` or `satellite-vocabulary.ts` — they are the system under test.
- Do not snapshot whole HTML; assert field ids/labels presence (escaping rules live elsewhere).
- Do not duplicate the field lists as literals in expectations except the one pairwise-difference check needs nothing literal.
- A mismatch (e.g., an id collides with an existing profile) returns evidence to A instead of a workaround.
- Restating: one describe in one test file; anything else is a mismatch return.

## 6. Ordered steps

1. Read the read-first files; confirm the vocabulary import path (ac 2-3).
2. Add the describe (ac 1-4).
3. Run `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts`; paste the tail (ac 5).

Advisory size: 1 file, under 12 turns.

## 7. Commands

`bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts`

## 8. Done-when, evidence and report

The new describe passes: each new profile renders all its declared fields in both layouts, field sets are pairwise distinct, required flags are honored.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
