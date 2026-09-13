# Implementation brief-2: scanner rule `subroutine_input_shape` + shipped-set descriptions

## 1. Goal

`scan-skill-shape.ts` gains one mechanical rule: every subroutine frontmatter `inputs` entry has a non-empty `key`, `type`, and `description`. Plan D4, D5, D6.

## 2. Acceptance criteria

1. New `FindingKind` `subroutine_input_shape`, classified `'blocking'` in `FINDING_CLASSIFICATION`, not added to `ShapeChecks`/`shape_checks` (blocking kinds are absent there — `cross_skill_lane` precedent).
2. The check runs for every discovered subroutine (catalogued and `_shared`): parse frontmatter via `extractFrontmatter`; when `inputs` is an object, check every entry in `required`, `optional`, `variants[].required`, `variants[].optional` for non-empty-string `key`, `type`, `description`. Missing/empty field → one finding naming the file, section index, and missing field. Absent or unparseable frontmatter → no finding from this rule. No type-value validation, no catalog-table check.
3. New tests in `scan-skill-shape.test.ts`: (a) fixture partitioned skill whose subroutine `inputs.required` entry lacks `type` → `subroutine_input_shape` violation, `toExitCode` 1; (b) entry missing `description` → same; (c) well-formed entries across `required`, `optional`, `variants[].required`, `variants[].optional` → no such finding. Red before the rule, green after.
4. The 19 shipped entries missing `description` gain one: `dev-build-redirects/subroutines/phases/emit-map.md`, `propose-map.md`, `review-and-freeze.md`, `test-verify/subroutines/verify/redirect-continuity.md`. Description text: one line naming what the path points at, matching sibling style.
5. `bun run skills:scan` exits 0 on the live tree (T-LIVE stays green).

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` (authoritative checkout)
- `.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind` union, `FINDING_CLASSIFICATION`, `findSubroutines`, `checkLeafStatic` (per-subroutine check pattern), `scanRepo` findings assembly
- `.claude/hooks/tests/scan-skill-shape.test.ts` — `setupFixture`, `partitionedTree`, `run`, `firstViolationKind`
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`, `isFrontmatterError`
- The four files in criterion 4
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/scripts/scan-skill-shape.ts`: extend `FindingKind`, `FINDING_CLASSIFICATION`; add `checkSubroutineInputShape(skill, root): Finding[]`; wire into `scanRepo`'s findings array.
- `.claude/hooks/tests/scan-skill-shape.test.ts`: three tests.
- Four subroutine files: `description` lines only.
- Frontmatter `inputs` is `Record<string, unknown>` after `extractFrontmatter`; entries may be non-objects — treat as malformed (finding), do not throw.

## 5. Do-not, reasons and exceptions

- Do not validate `type` values or `one_of` groups: `validateManifestStructure` owns entry semantics at dispatch; this rule is shape-only. Exception: none.
- Do not add the kind to `ShapeChecks` or `shape_checks` output: that is a stable report contract; blocking kinds are not shape checks. Exception: none.
- Do not scan `SKILL.md` inputs: the rule covers subroutine frontmatter only (brief scope). Exception: none.
- Do not reformat or reorder existing frontmatter beyond adding `description` lines. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Write the three tests; run `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` and capture red output.
2. Implement the rule in `scan-skill-shape.ts`.
3. Add the 19 descriptions.
4. Rerun the test file (green) and `bun run skills:scan` (exit 0).

Advisory size: 6 files, under 24 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts`
- `bun run skills:scan`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Rule implemented, tests red-then-green with pasted output, `skills:scan` exit 0, test_changed green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
