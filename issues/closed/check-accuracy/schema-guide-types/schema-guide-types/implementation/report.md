# Implementation report: schema-guide-types

Serial-solo run (one unit, no workers). Base: `96edc7a12` (`origin/main` after refresh). Head: `d44316001`.

## Refresh

Branch `schema-guide-types` was based on `916a0e59b`; fetched `origin` and rebased onto `origin/main` (`96edc7a12`). Prior head `5357103fe`, new head after rebase `beab96b93` (test commit). No conflicts.

## Commits

1. `beab96b93 test(schema-guide-types): pin the canonical subtype table without MedicalSpa` — planned test from plan.synthesis (committed before product code, carried a `Test-Change:` trailer).
2. `d44316001 fix(schema-guide-types): drop the nonexistent MedicalSpa subtype` — the product edit.

## Changed files and reasons

- `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` — deleted `, MedicalSpa` from the `HealthAndBeautyBusiness` row (line 202); https://schema.org/MedicalSpa is not a schema.org type (#253). One line changed, no substitute added, no other row touched.
- `.claude/skills/test-audit-technical-seo/test/schema-guide-types.test.ts` — new test file (committed at plan.synthesis): asserts the guide contains no `MedicalSpa` and the parsed subtype table equals the expected map.

## Commands run and proof results

| Proof | Command | Commit | Result |
|-------|---------|--------|--------|
| Criteria 1 + 2 | `bun test ./.claude/skills/test-audit-technical-seo/test/schema-guide-types.test.ts` via `akrogon run-check --name schema-guide-types` | `d44316001` | pass — `check schema-guide-types: 0 .../check-schema-guide-types-1792269229827-3709362.log` (2 pass, 0 fail) |
| Leaf verify | `akrogon verify` (runs `checks.cheap` on a fresh checkout) | `d44316001` | green — `verify cheap: 0 .../check-cheap-1792269272492-3711983.log`; `verify leaf d44316001: green` |

Red evidence from plan.synthesis: `check-schema-guide-types-1792269186887-3653572.log` (both tests red before the fix).

All command sizes were seconds except `akrogon verify` (minutes; wall time ~1m including install+typecheck+lint+the cheap test set).

## Criteria

1. **The guide names no `MedicalSpa` anywhere** — proven by the passing test (`not.toContain` over the whole file) and `grep -n MedicalSpa` on the guide exits 1.
2. **`HealthAndBeautyBusiness` keeps `BeautySalon`, `DaySpa`, `HairSalon`, `NailSalon`; no other row changes** — proven by the passing table-equality test; the product diff is a single line.

## Docs

Plan's doc checklist covered: the guide itself is the only doc affected. No SKILL.md, AREA.md, or orchestrator doc needed a change; no area file under 40-line constraint applies.

## Known limitations / unverified criteria

None. Both done-criteria green on the committed head. The `MedicalSpa` mention in `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/transcript-child.jsonl` is a recorded transcript fixture outside the guide, out of scope per plan D2.
