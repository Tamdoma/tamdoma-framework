# Plan: contact-form-fact

## Scope

Forward fix only (design Q6 correction): the contact page brief carries one fact and the contact page-kind instruction states the rule against claiming no form, sending, storing, receipt or reply. No repair of retained copy; `SITE_PACKAGE_CONTACT_FORM` untouched.

## Decisions

- **D1.** Field name `contact_form_fact`, a string constant emitted only for `fields.page_kind === 'contact'` in `briefJson`, alongside the existing `contact_pair` spread in `prepare-briefs.ts` (~line 892). A string sentence, not a boolean or object: the criterion is that the brief *states* the fact and the writer reads it verbatim.
- **D2.** `page-brief.schema.json` declares `contact_form_fact: {"type": "string", "minLength": 1}` (optional, beside `contact_pair`). The schema's `additionalProperties: false` means without the declaration every contact brief would halt `PREP_BRIEF_SCHEMA_INVALID`.
- **D3.** `subroutines/targeted/page-kind-contact.md` gains the fact line and the no-form/no-send/no-store/no-receive/no-reply rule in the LLM Template prose before the `dilutors[]` link sentence, plus one line in `## Validation`. The writer sees the fact through the `## Unit brief:` splice (context-build.ts line 317, raw brief JSON) and the rule through the `## Subroutine: targeted/page-kind-contact` splice; no context-build or batch-SKILL change.
- **D4.** `verify-network.ts` `repairBrief` needs no change: for page units it does `{ ...prep, provider_context: ... }` over the stored prep brief (line ~1573), so `contact_form_fact` passes through verbatim. Resolves the design's open question.
- **D5.** The brief proof rides the existing `prepare-briefs.test.ts` tmp-repo fixture (unit test over real `main`, no model); the instruction proof is a file-read assertion added to `contact-no-reply.test.ts`. No new fixtures or machinery.
- **D6.** No dependency ordering: schema, emitter, doc and tests are one coupled surface — serial-solo, A implements (per implement-issue's every-wave-one-unit rule).

## Read-first

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `briefJson` (~line 830), `contact_pair` spread (~892), `validateBriefSchema` (~65).
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — `contact_pair` block (~line 119), `additionalProperties: false`.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — LLM Template + Validation.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `repairBrief` (~1557), prep-brief spread (~1573).
- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_CONTACT_FORM` (lines 155, 470-488). Read-only.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `writeSite`, `runPrep`, `validateBriefSchema` helpers.
- `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` — existing contact leaf test home.
- `.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` — doc-assertion precedent (topic_cluster count line).

## Needed interfaces

- `briefJson(siteId, inputs, fields, update, topicFacts)` in `prepare-briefs.ts` — the sole emission point; both first-build (sitemap loop) and idea-driven (refresh) paths funnel through it keyed on `fields.page_kind`, so no second emission site is needed.
- `repairBrief` spread copy — pass-through, confirmed at plan time.

## Checklist (one wave, serial-solo)

### U1 — contact form fact
- Owns: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`, `.claude/skills/write-satellite-content/data/page-brief.schema.json`, `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`, `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`, `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts`.
- Shared test resource: none (tmp-repo fixtures only).
- Prerequisite: none.

## Criterion proofs

### C1. Contact brief states the fact; no other page kind carries it

- Observation: run `prepare-briefs.main` on a fixture site whose sitemap holds a `contact` page plus non-contact pages; read written `briefs/*.json` — the contact brief carries `contact_form_fact` stating the page renders a contact form whose messages are not delivered; every non-contact brief lacks the key. Product failure caught: briefs claim or omit the fact (the #440 regression source).
- Test: new `test` in `prepare-briefs.test.ts` — `writeSite` with `[{slug:'contact', page_kind:'contact'}, {slug:'about', page_kind:'about'}, {slug:'page-01', page_kind:'article'}]`, `runPrep`, assert presence on contact, absence on the rest, `validateBriefSchema` true on all.
- Command: `akrogon run-check --name c1-contact-fact -- bun test .claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (existing runner).
- Size: seconds. Rerun trigger: any change to `briefJson`, the schema, or the contact sitemap path.
- Conditions traced: (a) "contact brief states the fact" — `briefJson` emits on `fields.page_kind === 'contact'`; both build paths (first-build sitemap fields, refresh-cycle frontmatter fields) resolve `fields.page_kind` to the real kind, so the trace holds by construction — one emission site, no intermediate state to go stale. (b) "no other kind carries it" — the same conditional is the only producer; the case that proves it: temp-edit emitting `contact_form_fact` unconditionally (+schema declaration) makes the non-contact absence assertions red; red output recorded below; edit discarded before commit. A fresh-build contact page and a refresh-cycle contact page both land here — the refresh path reuses `briefJson`, so no second case is needed; the condition cannot break elsewhere.

### C2. Contact instruction states the rule

- Observation: `subroutines/targeted/page-kind-contact.md` names the `contact_form_fact` brief field and forbids claiming the page has no form and that a message is sent, stored, received or answered. Product failure caught: writer produces "there is no form" above a rendered form.
- Test: new `test` in `contact-no-reply.test.ts` reading the file text, asserting it names `contact_form_fact` and carries the no-form/sent/stored/received/answered prohibition.
- Command: `akrogon run-check --name c2-contact-instruction -- bun test .claude/skills/write-satellite-content/test/contact-no-reply.test.ts` (existing runner; the file's live-prep test runs too — same boundary the criterion lives at).
- Size: minutes (the file's existing live test dominates). Rerun trigger: `page-kind-contact.md` edits.

### C3. `SITE_PACKAGE_CONTACT_FORM` unchanged

- Observation: `git diff` against the merge base shows no edit to `.claude/skills/_shared/libraries/site-design.ts` and its contact-form check (lines ~470-488). Product failure caught: silent weakening of the one-form-no-action contract while fixing copy.
- Command: `git diff --quiet ${AKROGON_BASE} -- .claude/skills/_shared/libraries/site-design.ts` (direct product invocation over the leaf diff; exit 0 = unchanged). Existing behavior is independently locked by `site-design.test.ts` lines 270-278 (`bun test .claude/skills/_shared/libraries/site-design.test.ts`).
- Size: seconds. Rerun trigger: any product-code commit on this branch.

## Red evidence

- C1 (missing behavior): `check c1-contact-fact: 1 .../check-c1-contact-fact-1793130666512-623895.log` — `expect(contact.contact_form_fact).toBe('The page renders a contact form whose messages are not delivered.')` → `Received: undefined`.
- C1 deliberate break (all-kinds emission + schema declaration, reverted after run): `check c1-break-allkinds: 1 .../check-c1-break-allkinds-1793130673247-624301.log` — `expect('contact_form_fact' in brief, 'home').toBe(false)` → `Received: true`.
- C2 (missing rule): `check c2-contact-instruction: 1 .../check-c2-contact-instruction-1793130678783-624535.log` — `expect(text).toContain('contact_form_fact')` fails; received text is the current instruction file showing no form rule.
- Tests committed on the leaf branch before product code: `2674b2ff6` with `Test-Change` citations for both touched test files.
- No other failing checks; product code unchanged at this point (`git status` clean except the two test files, now committed).

## Notes for review

- Design/brief agreement: none in conflict; design wins where the older binding text still mentioned a repair lane (the correction removed it).
- Human-only blockers: none. `akrogon status` shows `env_names: []`, no `Missing:` lines.
- Affected docs: `subroutines/targeted/page-kind-contact.md` (this leaf's change). No other doc is affected — SKILL.md's subroutine table still describes the file correctly; no doc enumerates brief fields.
