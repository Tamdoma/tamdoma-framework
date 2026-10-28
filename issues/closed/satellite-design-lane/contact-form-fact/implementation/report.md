# Implementation report: contact-form-fact

## Mode

Serial-solo (one wave, one unit): A implemented, no workers.

## Changed files

- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — declares `contact_form_fact` (string, minLength 1), required because the schema disallows undeclared properties.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `briefJson` emits `contact_form_fact: 'The page renders a contact form whose messages are not delivered.'` when `fields.page_kind === 'contact'`, beside the `contact_pair` spread. One emission point covers first-build and refresh briefs.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` — names `contact_form_fact` in inputs, states the fact + the no-form / sent / stored / received / answered prohibition in the LLM Template, and adds the matching `## Validation` line.
- Tests (plan phase, commit `2674b2ff6`): `prepare-briefs.test.ts` (C1), `contact-no-reply.test.ts` (C2).

`verify-network.ts` `repairBrief` needed no change: `{ ...prep, provider_context }` copies the stored brief, so the field passes through verbatim (design's open question, confirmed).

## Commits

- `2674b2ff6` test: criterion tests, red before product code, `Test-Change` trailers cite both touched test files.
- `c0e5532e0` feat: the three product files.

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Head: `c0e5532e038e6285f6db10c3a574ff71b720e87b`. Refresh: fetch+rebase before unit and after commit — branch already current both times.

## Criterion proofs

1. **Contact brief states the fact; no other kind carries it** — `akrogon run-check --name c1-contact-fact -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` → `check c1-contact-fact: 0` (35 pass) on `c0e5532e0`, log `implementation/check-c1-contact-fact-1793130840225-630603.log`. Earlier red at plan: `check-c1-contact-fact-1793130666512-623895.log` (`Received: undefined`); deliberate break (all-kinds emission) red: `check-c1-break-allkinds-1793130673247-624301.log`.
2. **Contact instruction states the rule** — `akrogon run-check --name c2-contact-instruction -- bun test ./.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` → `check c2-contact-instruction: 0` (2 pass incl. the live-prep context test) on `c0e5532e0`, log `implementation/check-c2-contact-instruction-1793130841129-630705.log`. Red at plan: `check-c2-contact-instruction-1793130678783-624535.log`.
3. **`SITE_PACKAGE_CONTACT_FORM` unchanged** — `git diff --quiet <base> -- .claude/skills/_shared/libraries/site-design.ts` → `check c3-site-design-unchanged: 0` on `c0e5532e0`, log `implementation/check-c3-site-design-unchanged-1793130836133-630414.log`.

Adjacent suites run for collateral: `content-batch-schemas` + `page-kind-brief-fields` → `check schema-batch-adjacent: 0` (23 pass).

## Known-red outside the leaf

`site-design.test.ts` test "the contact rule: exactly one form with name/email/message; action allowed" is red at the leaf head and identically at base `4d6c1ff7` (root checkout run): the test still expects `action` allowed while `773deea1a` made `checkContactForm` reject any `action`. Retry red: `check-c3-site-design-test-retry-1793130779933-627581.log`. Judgment: base-red, outside this leaf's diff (the leaf does not touch `site-design*`); filed as https://github.com/Tamdoma/tamdoma-framework/issues/447. Filing changes no verification status; no leaf criterion depends on it.

## Verify

`akrogon verify` on `c0e5532e0` → `verify leaf c0e5532e038e6285f6db10c3a574ff71b720e87b: green` (all `checks` commands incl. `cheap`).

## Docs

`page-kind-contact.md` is the affected agent doc (updated). No other doc enumerates brief fields; SKILL.md's subroutine table stays accurate.

## check.fix repair (round 1)

B's merge run `akrogon verify --attempt 635ca3c5-af3c-4ea9-b909-8985f4d86d49` ran `bun run framework:verify`, exit 1 (receipt `implementation/check-verify-1793132256471-646175.log`), rejected head `c0e5532e038e6285f6db10c3a574ff71b720e87b` on base `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`.

### Finding F1: recorded contact brief omits `contact_form_fact`

`hooks:selftest` `client-voice-spine.test.ts:1537` compares `prepare-briefs` output on the Summit seed against `recording/briefs/*.json`; `contact.json` now carries the emitted fact while the recorded copy lacked it.

- Recorded command / failing output: `bun run framework:verify` → `error: contact.json + "contact_form_fact": "The page renders a contact form whose messages are not delivered."` (4574 pass, 1 fail).
- Reproducing command (B-named, narrowest): `bun test --timeout=30000 ./.claude/hooks/tests/client-voice-spine.test.ts -t 'real prepare-briefs on the seed reproduces the recorded briefs'`.
- Red on rejected head `c0e5532e0`: `check f1-repro-red: 1 implementation/check-f1-repro-red-1793132676273-1050072.log`.
- Repair: commit `cbab0e8dc` adds `contact_form_fact` to the adapted copy `recording/briefs/contact.json` in the producer's key order; the untouched captured bytes stay under `recording/original/briefs/contact.json` (pre-existing adaptation layout, criterion 1 the source). `Test-Change` trailer cites the path and reason.
- Green rerun on repaired head `cbab0e8dc2bc8102c5775472020854ac0c7b6fb2`: `check f1-repro-green: 0 implementation/check-f1-repro-green-1793132696398-1080318.log`.
- Post-repair refresh: fetch+rebase, branch already current. Proofs rerun on `cbab0e8dc`: `check c1-contact-fact: 0 ...091339.log`, `check c2-contact-instruction: 0 ...094243.log`, `check c3-site-design-unchanged: 0 ...094918.log`. `akrogon verify` on `cbab0e8dc` → `verify leaf cbab0e8dc2bc8102c5775472020854ac0c7b6fb2: green`.

## check.fix repair (round 2)

B's second merge run `akrogon verify --attempt 86393a4b-53bf-4fa6-9d2a-54b06d0588cd` ran `bun run framework:verify`, exit 1 (receipt `implementation/check-verify-1793139630565-2606952.log`), rejected head `5c42fb1147ee02c87222962a1517de021a73b12a` (the F1 repair rebased onto moved base `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`; the merge turn's rebase carried the leaf commits).

### Finding F2: the contact fixture adaptation absent from its declared transform

`hooks:selftest` `client-voice-spine-adaptations.test.ts:676` compares each adapted fixture's added keys against `TRANSFORMS`; `satellite-write/recording/briefs/contact.json` now adds `contact_form_fact`, which its transform did not declare.

- Recorded command / failing output: `bun run framework:verify` → `error: satellite-write/recording/briefs/contact.json added keys + "contact_form_fact"` (4574 pass, 1 fail).
- Reproducing command (B-named, narrowest): `bun test --timeout=30000 ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts -t 'every declared transform reproduces the committed file byte-for-byte'`.
- Red on rejected head `5c42fb1147`: `check f2-repro-red: 1 implementation/check-f2-repro-red-1793139734789-2950273.log`.
- Repair: commit `7363197aa` adds `contact_form_fact` to the contact fixture's `json_add` keys in `client-voice-spine-adaptations.test.ts` (criterion 1 + F1 producer trace the source; review-lane contact fixture untouched by this leaf so no second transform needed) and extends `meta.json`'s `post_capture.note` to name the second adaptation. `brief_fields_added` and `BRIEF_FIELDS` stay — they declare the fields added to every brief; `contact_form_fact` is contact-only.
- Green rerun on repaired head `7363197aaf422385f9771c882bde69796a7f228d`: `check f2-repro-green: 0 implementation/check-f2-repro-green-1793139749807-2971997.log` (whole file, 4 pass). The F1 spine test also re-confirmed green on this head: `check f1-repro-green2: 0 .../check-f1-repro-green2-1793139761786-2983977.log`.
- Post-repair refresh: fetch+rebase, branch already current (base `1fc2ba495`). Proofs rerun on `7363197aa`: `check c1-contact-fact: 0 ...978486.log`, `check c2-contact-instruction: 0 ...981184.log`, `check c3-site-design-unchanged: 0 ...983862.log` (diff vs the new base). `akrogon verify` on `7363197aa` → `verify leaf 7363197aaf422385f9771c882bde69796a7f228d: green`.

## Limitations

- Design's stated limit stands: contact copy written before this change is repaired once by the consumer (open the site in an update cycle and re-enter content-review, or edit). No repair route added.
- The writer-facing effect is instruction-level (brief field + subroutine rule); a live writer run is out of scope per the design's no-model boundary.
