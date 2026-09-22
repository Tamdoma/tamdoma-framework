# Design: frontmatter-kind-enum

## Binding decisions, verbatim
- Enum source (issues/chart/satellite-page-kind-enum/forks/enum-source.md), settled by intake 2026-09-22: enum = `CANONICAL_PAGE_KINDS`, equality pinned by a test. Foreclosed: generating the schema file from the constant at build time.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth, no browser, no external service. The end-to-end check is the schema validation the post-weave step performs, exercised by the test in criterion 3. Negative case: the test in criterion 2 fails on a removed value.

## Leaf architecture
Owned surfaces: `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` (the `kind` enum only) and `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (added assertions only).
Literal interfaces: `CANONICAL_PAGE_KINDS` exported from `scripts/content-weaver-contract.ts:8-23`; the schema is read from disk in the test with `Bun.file` or `readFileSync` and parsed as JSON. Validation in criterion 3 uses whatever JSON-schema validator the skill's tests already use; if none exists, the test asserts enum membership of `question_detail` directly and criterion 3 is satisfied by that membership.
Exclusions: no change to `arch-differentiate-satellite-anatomy`, `post-weave.md`, `kit/quickref.md` wording, or any other schema property.
Dependencies: none.
