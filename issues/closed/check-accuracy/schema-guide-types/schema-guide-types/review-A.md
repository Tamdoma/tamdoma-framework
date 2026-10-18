# Review A: schema-guide-types

Base: `96edc7a12` (`origin/main`). Reviewed head: `d44316001`.

## Diff inspected

`git diff 96edc7a12..HEAD` — two files:

1. `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` — one line: `, MedicalSpa` removed from the `HealthAndBeautyBusiness` row (now `BeautySalon, DaySpa, HairSalon, NailSalon`). Matches design's settled decision verbatim ("Remove it with no blanket substitute").
2. `.claude/skills/test-audit-technical-seo/test/schema-guide-types.test.ts` — new test (42 lines): `not.toContain("MedicalSpa")` over the whole guide + parsed subtype-table equality. Committed first with a `Test-Change:` trailer citing brief criteria 1–2 and #253.

## Criteria check

1. **No `MedicalSpa` in the guide** — `grep -n MedicalSpa` on the guide exits 1; the test asserts absence over the entire file, which also covers a hypothetical `schema.org/MedicalSpa` URL. Pass.
2. **`HealthAndBeautyBusiness` keeps `BeautySalon`, `DaySpa`, `HairSalon`, `NailSalon`; no other row changes** — the diff is a single line inside one row; the test's full-table equality pins the remaining six rows. Pass.

## Evidence

- Red: `check schema-guide-types: 1 .../check-schema-guide-types-1792269186887-3653572.log` (both tests red before the fix, recorded at plan.synthesis).
- Green: `check schema-guide-types: 0 .../check-schema-guide-types-1792269229827-3709362.log` (2 pass) on head `d44316001`.
- `akrogon verify` green on `d44316001`: `verify cheap: 0 .../check-cheap-1792269272492-3711983.log`, `verify leaf d44316001: green`.
- Report `implementation/report.md` matches the diff and records the rebase (`5357103fe` → `beab96b93`) and both proofs.

## Doc/index check

No `AREA.md` in the diff. The changed doc is the leaf's own product surface; the guide's "Validation Note" already instructs validating types against schema.org, so the edit makes the doc consistent with its own claim. No other doc describes the removed type — grep across `.claude/` and `docs/` found only a recorded transcript fixture (`schema-spine/.../transcript-child.jsonl`), which is historical run output, not the guide, correctly untouched per plan D2.

## Test judgment

Planned test committed before product code, shown red then green (fail-before/pass-after). Tests read the real file at the real boundary — no mocks. The full-table equality slightly over-pins versus criterion 2 (future legitimate subtype additions would need a test update), but it is the direct proof the criterion asked for and fails nothing today — noted as an observation, not a Nit.

## Findings

None. No Fixes, no Nits, no operator actions.

## Verdict

`ready`
