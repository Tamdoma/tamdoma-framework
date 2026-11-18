# review-A: section-field-authority

Base reviewed: `57cd18490cd43abcaa2ee140627725bfb8bbb7a1` (AKROGON_BASE).
Head reviewed: `30c0d4e8ad` (lane commits `a20d933064`, `5295931568`, `850486d7a5`, `b9f896ae70`, `30c0d4e8ad`).

## Judgment

Judged the whole initial diff against plan.md decisions D1–D8, the brief's three done-criteria, design lines 4a and V2 P7, and `implementation/report.md`.

- `outsidePropsOf` mirrors `candidate-binding.js:605-615` exactly: non-null non-array object whose every value is a non-blank string, else empty set; malformed maps exempt nothing. `shownFieldErrors` skips `outside.has(field)` before the hasOwnProperty/`valueBlank` test. Matches D2.
- `requiredSectionFieldErrors` early-returns `shownFieldErrors` when `section.binding` is a plain object; unbound sections keep role-keyed `required_fields` + `shownFieldErrors`. Matches D1 / "dropped where a binding exists".
- `propsOnlyFieldErrors` early-returns the shown check when bound; unbound keeps `required_fields` + `shownFieldErrors` + per-item `stats[N].{value,label}`; the `stats (count=0)` rename is scoped `role !== 'shown'`. Matches D3.
- `HERO_H1_EYEBROW_DUPLICATION` machinery fully deleted (helpers, hero block, `componentSource` param, `hero-render-scan` import); alias-shadow file + gate block + `componentSourceFor`/`componentFileFor`/`--component-root` plumbing gone; `N1_SOURCE_DUPLICATE_BODY` untouched. Matches D4 / V2 P7. Live grep confirms zero remaining references to the removed codes and identifiers outside test fixtures' expectIncludes.
- Ten eyebrow purity fixtures deleted as one batch; all were proxies for the removed check; kept-check coverage intact (disclaimer fixtures, `fail-n1-duplicate-body-strict`, `fail-custom-shown-*`). Matches D6.
- Doc edits name the bound/unbound split in all five surfaces; `write-content/kit/contracts.md` keeps the H1-hygiene style rule verbatim. Matches D7.
- `extract-template-family.ts` unchanged; it calls the same signatures and inherits the split. `generate-emdash-block-map.ts` untouched per D8 (schema read, not gate read). No AREA.md in the diff.
- Call-site audit: `verify-composition-rules-fixtures.js`, `extract-template-family.ts`, gate call sites all against unchanged/updated signatures; `--component-root` positional args from other scripts are harmlessly ignored.

## Verification evidence

- `akrogon verify` green on `b9f896ae70` (receipt `/home/ivan/.akrogon/verify-passes/9ae855dd-b863-43c1-ae98-7b2ecf3dbd34/record.yaml`; the trailer-only cite commit `30c0d4e8ad` changed no code).
- `check land-u2-required-fields: 0` — all 34 fixtures pass on the landed head (`check-land-u2-required-fields-1794940269533-3806207.log`).
- `check land-u3-purity: 0` — 6 surviving purity fixtures (`check-land-u3-purity-1794940275637-3807050.log`).
- `check support-suites: 0` — n1 (`fail-n1-duplicate-body-strict` still fails strict, the kept check), composition-rules, extract-template-family, heading-only all green (`check-support-suites-1794940291401-3807810.log`).
- Fail-first evidence in `check-plan-red-section-required-fields-1794939745189-3487663.log`; each named case's before state confirmed.

## Grants / count

Paid calls: 0; workers on the `pi` harness (`devin/swe-2-max`); no covered operation launched; count consistent with `check-*.log` files present in `implementation/`.

## Findings

None.

- Fixes: none.
- Nits: none.
- Operator actions: none.

## Verdict

`ready`
