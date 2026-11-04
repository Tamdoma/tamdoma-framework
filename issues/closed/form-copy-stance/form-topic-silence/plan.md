# Plan: form-topic-silence

Slot A plan.synthesis, 2026-11-04. Source: `brief.md`, `design.md` (Taken verbatim), base c87e8e8.

The canonical silence-rule sentence, stated identically everywhere it is written:

> says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do

Full form (writer instructions): "The page's body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do. An invitation may point at the form and may not promise what happens after; never say there is no form and never claim receipt."

Design files carry the scoped variant: "Contact and thank-you template text says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do."

## Decisions

- D1 `prepare-briefs.ts` `briefJson`: delete the `...(fields.page_kind === 'contact' ? { contact_form_fact: ... } : {})` spread (line ~975). `page-brief.schema.json` unchanged — the key stays optional. No other producer emits the key.
- D2 `page-kind-contact.md`: drop `contact_form_fact` from "Inputs to splice"; replace the fact paragraph with the silence rule in full form; validation line becomes "The body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do. Never claim the page has no form, and never claim receipt." Vendor, privacy, no-invented-line and entity_intake rules unchanged.
- D3 `page-kind-thank_you.md`: insert the same full-form rule before the `noindex` paragraph; validation line becomes "The confirmation does not say a message was delivered, received or read, and does not say it was not; it names no email, phone, or address." `noindex`, duties and no-NAP rules unchanged.
- D4 `verify.md` judge list: append to the reader-focus bullet, after "stay allowed.": " What the contact form does or does not do is such a drafting constraint." The phrase "drafting inputs, missing sources or drafting constraints" stays intact; `cross-site-copy-rule.md` is not restated or changed.
- D5 `units/site-design.md` and `repairs/site-design-repair.md`: append the scoped variant sentence to the `contact_profile` paragraph, outside the fenced rule block. Fenced block stays byte-equal to `SITE_PACKAGE_RULES`; no whitelist, no new SITE_PACKAGE_ literal.
- D6 `client-voice-spine.test.ts` test (a): compare each fresh brief to the recorded brief with only `contact_form_fact` omitted, and assert the key is present only in `contact.json`. Recordings, `original/` and `TRANSFORMS` untouched.
- D7 Compatibility kept by omission: `repairBrief` already spreads stored briefs (verify-network.ts:2234) and `assemble-page` already validates the optional key — the proofs are new cases on real boundaries, no code change.
- No `Open for the plan:` items exist in the design; brief/design agree.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`briefJson`, ~line 975)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`, `page-kind-thank_you.md`; `subroutines/phases/verify.md`; `subroutines/shared/cross-site-copy-rule.md` (do not edit)
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` (`contact_profile` paragraph; fenced `SITE_PACKAGE_RULES` block untouched)
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (`checkRuleBlock`)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` (unchanged; `additionalProperties: false`, `contact_form_fact` optional)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` `repairBrief` (line ~2234); `assemble-page.ts` `validateBriefSchema` (lines 68, 314)
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/` + `original/` (read-only)

## Interfaces needed

Existing only: `prepareBriefsMain` in-process via `runMain`; `inject-context.ts` render for `write-satellite-batch` items; `assembleMain`; `verifyMain` repair envelope (`repairs[].spec_path` → `briefs/repairs/<slug>.json`); Ajv compile of `page-brief.schema.json`. No new machinery.

## File/criterion checklist (waves)

Test changes landed at planning (commit on the leaf branch before product code; red runs recorded below):

- T1 `prepare-briefs.test.ts` — contact-field case flipped to absence; stored-brief validate. C1.
- T2 `assemble-page.test.ts` — `seedClean` brief param; stored contact brief with key → `ASSEMBLY_OK`. C1.
- T3 `verify-network.test.ts` — Ajv import + `validateBriefSchema`; contact repair keeps the key and validates. C1.
- T4 `contact-no-reply.test.ts` — render cases assert silence rule create+repair and add a `thank_you` item; file-level describe rewritten to silence rule + kept protections. C2, C5.
- T5 `direction-instructions.test.ts` — `KIND_DUTIES.contact` = silence clause. C5.
- T6 `reader-focused-copy.test.ts` — thank-you two-sided line; verify-judge constraint assertions. C2, C4, C5.
- T7 `design-instructions.test.ts` — silence sentence in each `contact_profile` paragraph, outside the fence. C3.
- T8 `client-voice-spine.test.ts` — test (a) omits only `contact_form_fact` from recorded expectations. C5.

Wave 1 — three units, disjoint paths, no shared live resource, no dependencies:

| Unit | Owns | Criteria |
|---|---|---|
| U1 | `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (delete the `contact_form_fact` spread) | C1 |
| U2 | `subroutines/targeted/page-kind-contact.md`, `page-kind-thank_you.md`, `subroutines/phases/verify.md` | C2, C4, C5 |
| U3 | `design-satellite-homepage/subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` | C3 |

Unchanged surfaces the tests pin: `page-brief.schema.json`, `cross-site-copy-rule.md`, `verify-network.ts`, `assemble-page.ts`, all files under `hooks/tests/fixtures/client-voice-spine/`, `client-voice-spine-adaptations.test.ts`.

Docs: the five instruction files are the product and are listed above. No other agent or human doc names `contact_form_fact` or the delivery fact (grep over `.claude/`, `docs/` clean); no doc index line needs an edit.

## Criterion proofs, conditions and red evidence

Every run through `akrogon run-check`; logs under `implementation/`. "Base red" = failing on the unmodified tree; "temp red" = failing under a temporary product edit reverted before the test commit.

### C1 — fresh brief carries no key; stored and repair briefs with the key validate and assemble

- Proof `silence-prep`: `bun test --test-name-pattern 'contact_form_fact' ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — real `prepareBriefsMain` in-process; failure caught: brief producer re-emits or misplaces the key; also halts if the schema key is deleted. Size: seconds.
  - Base red: `check red-P1: 1` — `expect('contact_form_fact' in brief).toBe(false)` → `error: contact / Expected: false / Received: true` (capture `check-red-P1-1793800401461-2757399.log`).
  - Temp red (key deleted from schema): `check red-T1-P1: 1` — `expectOk` fails with `BRIEF_SCHEMA_INVALID` (log `check-red-T1-P1-1793800430878-2760929.log`).
  - Conditions traced: (a) key never emitted — `contact_form_fact` exists only in `briefJson`'s contact spread; covered by base red. (b) stored brief validates — temp schema removal proves the assertion binds the schema's optional key. (c) no sibling brief gains the key — loop asserts all four kinds.
- Proof `silence-assemble`: `bun test --test-name-pattern 'retired form fact' ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — real `assembleMain` on a stored contact brief; failure caught: schema key removed or brief validation tightened. Size: seconds.
  - Temp red (schema key deleted): `check red-T1-P2: 1` — `ASSEMBLY_BRIEF_SCHEMA_INVALID … "additionalProperty":"contact_form_fact"` (log `check-red-T1-P2-1793800426148-2760292.log`). Green at base by design (compat case); violation shown by temp edit.
- Proof `silence-repair`: `bun test --test-name-pattern 'contact_form_fact' ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — real `verifyMain` emits a paragraphs repair for a contact page whose stored brief carries the key; failure caught: `repairBrief` stops spreading the key or the schema drops it. Size: seconds.
  - Temp red (schema key deleted): `check red-T1-P3: 1` — `validateBriefSchema(repairBrief)` fails `additionalProperties` (log `check-red-T1-P3-1793800426385-2760294.log`). A `repairBrief` spread-removal would fail on `expect(repairBrief.contact_form_fact)` — same test, covered by the first assertion.
- Rerun trigger: any change to `prepare-briefs.ts`, `page-brief.schema.json`, `verify-network.ts`, `assemble-page.ts`.

### C2 — contact and thank-you instructions carry the silence rule, drop the fact; thank-you line is two-sided

- Proof `silence-render`: `bun test ./.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` — real fixture-network prep + real `inject-context.ts` render for create and repair items plus file-level asserts; failure caught: rule weakened, fact reintroduced, kept protections dropped, thank_you section absent from the render. Size: minutes (two `livePrepRun` runs).
  - Base red (file asserts): `check red-P4-file: 1` — `Expected to contain: "says nothing about whether a message is sent, delivered, stored, read or answered"` on `page-kind-thank_you.md` (log `check-red-P4-file-1793800404130-2757735.log`).
  - Base red (create-mode render): `check red-P4-render: 1` — same miss inside the rendered `## Subroutine: targeted/page-kind-contact` (log `check-red-P4-render-1793800407812-2757994.log`).
  - Temp red (vendor/privacy sentence removed from the contact file): `check red-T4b-P4: 1` — `Expected to contain: "form service or provider"` (log `check-red-T4b-P4-1793800463568-2763700.log`).
  - Temp red (no-invented-contact bullet removed): `check red-T5f2-P4: 1` — `Expected to contain: "No invented phone, street address, email, or map location"` (log `check-red-T5f2-P4-1793800513902-2780333.log`).
  - Conditions traced: (a) rule present in the file create and repair both splice — render asserts in both modes. (b) fact absent — `not.toContain('contact_form_fact')` and `not.toMatch(/messages are not delivered/)` in file and render; red at base. (c) no-form/no-receipt prohibitions kept — asserted; their removal fails the same test. (d) `meta_description`, body, headings named — `SILENCE_SURFACES` literal. (e) vendor/privacy/no-invented kept — T4b/T5f2 temp reds. (f) thank_you `noindex`, duties kept — asserted green+.
- Proof `silence-reader`: `bun test ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` — text assertions over quickref, verify.md, thank_you file; failure caught: two-sided line dropped or the judge line loses the contact-form naming.
  - Base red: `check red-P6: 1` — `delivery-claim ban stays` expected `does not say a message was delivered, received or read, and does not say it was not` (log `check-red-P6-1793800410902-2758491.log`).

### C3 — design create and repair instructions carry the rule in `contact_profile`, outside the fence

- Proof `silence-design`: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — includes the existing `checkRuleBlock` byte-equality sweep (`--check-subroutines` runs the real script); failure caught: sentence missing from either `contact_profile` paragraph, placed inside the fence, or fence drift. Size: seconds to a minute.
  - Base red: `check red-P7: 1` — `contact_profile paragraph carries the silence rule` fails on `units/site-design.md` (log `check-red-P7-1793800415069-2758901.log`).
  - Condition "inside the fence": traced — adding the sentence inside the fenced block changes the fenced content, so `checkRuleBlock` fails (`checkSubroutines` already red under staged drift, proven by the existing mutation test); no case added, the existing sweep is the violation detector.

### C4 — verify judge keeps the phrase and names the contact-form constraint

- Proof `silence-reader` (same command as C2): the `verify judge step` test asserts the kept phrase and `/contact form[^
]*drafting constraint|drafting constraint[^
]*contact form/` on the same line.
  - Temp red (phrase removed from `verify.md`): `check red-T3-P6: 1` — `verify.md missing canonical bullet "- Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs…"` (log `check-red-T3-P6-1793800458511-2762997.log`). Base red covered by the C2 run above (contact-form naming absent).

### C5 — kept protections, silence-rule swap, spine comparison, recordings unchanged

- Vendor/privacy/no-invented: P4 temp reds T4b, T5f2 (above).
- Direction contact pattern replaced not dropped: `silence-direction` — `bun test --test-name-pattern 'contact|thank_you' ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`; base red `check red-P5: 1` — `must still state duty says nothing about whether a message is sent…` (log `check-red-P5-1793800410946-2758489.log`). Seconds.
- Spine fresh-brief comparison: `silence-spine` — `bun test --test-name-pattern 'recorded briefs' ./.claude/hooks/tests/client-voice-spine.test.ts`; real `prepare-briefs` on the Summit seed against recorded briefs; failure caught: key re-emitted or any other recorded key drifted. Minutes.
  - Base red: `check red-P8: 1` — `contact.json` diff `+ "contact_form_fact": …` (log `check-red-P8-1793800417538-2759147.log`).
  - Temp red (test also omitted `supplied_facts`): `check red-T2-P8: 1` — `about.json` diff `+ "supplied_facts": {`, proving the rest-of-brief comparison observes other keys (log `check-red-T2-P8-1793800437654-2761555.log`).
- Recordings/TRANSFORMS unchanged: `silence-adaptations` — `bun test ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`; seconds. Temp red (`contact_form_fact` dropped from the declared keys): `check red-T5d-P9: 1` — `added keys` mismatch (log `check-red-T5d-P9-1793800497873-2769931.log`). Note: `json_add` pins presence and prior-key values, not added-key values; criterion 5's "unchanged" holds because this leaf edits no file under the recording roots.

## Verification

Implement-end rerun of every proof command above (all must be green on the head), then `akrogon verify` on the committed head. `merge_checks` (`verify`) runs at merge and covers `cheap`; these suites live in `test:satellite-content`, `test:homepage-design` and `hooks:selftest`. No criterion requires a whole-suite run at implement; the named commands suffice.

No env names, grants or paid launches (`env_names: []`, design forbids a paid launch). No model-facing stage — the livePrepRun cases exercise real scripts only.

Restart boundary: this leaf is not slow-run; every proof command is self-contained and reruns cleanly (`livePrepRun` builds fresh tmp roots).

Limitation (stated, kept): proofs bind the instruction contract writers and designers receive and the brief schema, not how a fresh model generation phrases its copy — matching design's stated limit (B E12).
