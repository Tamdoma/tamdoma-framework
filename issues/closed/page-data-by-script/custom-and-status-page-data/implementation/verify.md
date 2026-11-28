# Verify — custom-and-status-page-data

## Checks (run through `akrogon run-check --name …`)

- `page-snapshot` (exit 0) — `bun test buffalo-pages.test.ts`: 25 pass /
  0 fail. Log: `implementation/check-page-snapshot-1795552083793-2010691.log`.
- `status-selftest` (exit 0) — `generate-status-pages.mjs --self-test` green.
  Log: `implementation/check-status-selftest-1795552085666-2011454.log`.
- `family-suite` (exit 0) — fixture runner 60 PASS + `buffalo-snapshot` and
  `item-stability` suites 28 pass. Log:
  `implementation/check-family-suite-1795552107873-2011628.log`.

## `akrogon verify`

- Run `186dbaf4-ddde-4414-aeb2-8c35014c341b` (sha `29539021d0`): **red** —
  `skills:typecheck` exited 2 on `item-grammar.ts` (`linkText` literal vs
  `ItemRecord` excess-property check). Log:
  `implementation/check-cheap-1795552131769-2018457.log`.
- Run `b1b11165-65ec-4113-a3a1-27552a55f86d` (sha `bb186d5873`): **green**
  after the `Record<string, unknown>` fix in commit `bb186d5873`.

## Criterion evidence

- Custom `composition-v1` runs write `src/data/pages/<slug>.json` with
  `data.sections[<consumer id>]`; `pageType: 'CUSTOM'`; N:1 slicing per
  `members[]` slice field.
- Locked misfits reproduced and held: `core-pages/contact.md:32`
  `OFFICE_ROWS_UNLABELED` (`location-details`),
  `core-pages/homepage.md:33` `COLLECTION_MIXED_UNITS` (`services-grid`).
- Secondary legal units write `{meta, content}` verbatim.
- Status units write `{meta, hero{title,lead}, block{heading,body}, home,
  homeHref='/contact' on form-error}`; `STATUS_META_MISSING` names the route;
  writer-page edits appear on the next run (temp-copy test).
- `generate-status-pages.mjs` self-test green — `STATUS_COPY` still seeds
  where no derivation applies.

## check.fix re-verify

- `f1-red` (exit 1, expected) — corrected oracle red on head, code still
  anchored line 33: `check-f1-red-1795553096237-2114630.log`.
- `f1-green` (exit 0) — `homepage` case green on repaired code:
  `check-f1-green-1795553102500-2114801.log`.
- `f1-suite` (exit 0) — `buffalo-pages.test.ts` 26 pass:
  `check-f1-suite-1795553106115-2115568.log`.
- `f1-family` (exit 0) — fixtures + snapshot + item-stability green:
  `check-f1-family-1795553122440-2116356.log`.
- `akrogon verify` green on repaired head `a71c8f101`.
