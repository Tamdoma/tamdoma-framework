# Plan: schema-guide-types

Debate off (`debate: "no"`): synthesized directly from `brief.md` + `design.md`, verified against the live worktree. Brief and design agree; no conflicts to note. The design lists no "Open for the plan" questions. `env_names: []` and `akrogon status` prints no `Missing:` lines, so no operator blockers.

## Read first

1. `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` — the owned surface; `MedicalSpa` sits in the `HealthAndBeautyBusiness` row of the "Canonical LocalBusiness Subtypes Reference" table at line 202.
2. `.claude/skills/test-audit-technical-seo/test/schema-guide-types.test.ts` — the committed red test proving both criteria.
3. `learnings/LESSONS.md` — no lesson applies to a one-row doc edit.

## Decisions

- **D1: Remove `MedicalSpa` from the `HealthAndBeautyBusiness` row only.** The row becomes `| HealthAndBeautyBusiness | BeautySalon, DaySpa, HairSalon, NailSalon |`. No substitute type is added, per the settled design decision verbatim from #253 ("Remove it with no blanket substitute"). No other row, section, or file changes.
- **D2: Proof is the guide itself, not tooling.** No checker or validator exists for guide content; the new bun test reads the real file and asserts the parsed subtype table. `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/transcript-child.jsonl` contains `MedicalSpa` inside a recorded transcript — it is a fixture of what a past run printed, not the guide, and stays untouched (criterion 1 scopes to the guide).
- **D3: No dependency ordering.** One file, one unit, no waves — serial-solo.

## Interfaces

- `bun test ./.claude/skills/test-audit-technical-seo/test/schema-guide-types.test.ts` — exit 0 when both criteria hold. Also runs inside `bun run test:technical-page-inventory` (`bun test ./.claude/skills/test-audit-technical-seo/test/`), already part of `framework:verify` (rest-b).
- No product interface changed: the guide is prose for agent consumption.

## File / criterion checklist

Single unit (serial-solo — every wave would hold exactly this unit, so implement-issue's solo rule applies: A implements, no workers).

**U1 — Guide edit**
- Owns: `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md`.
- Shared test resources: none. Depends on: nothing.
- Work: delete `, MedicalSpa` from line 202. Confirm no other `MedicalSpa` remains in the file.
- Criteria: 1, 2.

## Verification map (criterion → observation)

| # | Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|-----------|------------------------|---------|------|---------------|
| 1 | The guide names no `MedicalSpa` anywhere | Test reads the real guide file and asserts the string is absent; before the fix the file contains it at line 202, after the fix it does not | `bun test ./.claude/skills/test-audit-technical-seo/test/schema-guide-types.test.ts` | seconds | any edit to the guide |
| 2 | `HealthAndBeautyBusiness` keeps `BeautySalon`, `DaySpa`, `HairSalon`, `NailSalon`; no other row changes | Test parses the table into a category→subtypes map and compares against the full expected literal; any row addition, removal, reordering, or subtype change fails the equality | same command | seconds | any edit to the guide |
| — | Leaf-level | `checks.cheap` (`bun run framework:verify:cheap`) covers lint/skills scan of the edited skill tree; the full suite runs at merge through `merge_covers: cheap` + `merge_checks.verify` | `akrogon run-check --name cheap -- ...` | minutes | end of unit |

Red evidence (recorded at plan.synthesis, test committed first):

- `check schema-guide-types: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/schema-guide-types/schema-guide-types/implementation/check-schema-guide-types-1792269186887-3653572.log` — both new tests red: the file still contains `MedicalSpa` (fail on `not.toContain`), and the parsed table's `HealthAndBeautyBusiness` row carries the extra `MedicalSpa` element (Expected 0 / Received 1 element diff). 0 pass, 2 fail.

## Doc checklist

- `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md` — the product edit itself (U1).
- No other agent or human doc affected: no SKILL.md, orchestrator doc, or guide references `MedicalSpa` (grep across `.claude/` and `docs/` confirms the only other hit is the recorded-transcript fixture noted in D2).

## Test-first commit

Done at plan.synthesis: `5357103fe test(schema-guide-types): pin the canonical subtype table without MedicalSpa` on branch `schema-guide-types`, before any product code. New test file — `Test-Change` trailer records the criterion citation.
