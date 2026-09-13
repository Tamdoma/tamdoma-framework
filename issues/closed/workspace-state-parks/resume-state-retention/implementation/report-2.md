# Report: sub-brief 2 — archive_digest predicate and tests

Changed files and reasons:
- `.claude/hooks/validation/freshness-predicates.ts` — `ResumeStateFrontmatter` gains `archive?: { path: string; digest: string }` (criterion 1); new exported `predicateArchiveDigest` returns ok when `archive` is absent and fails `archive_digest` on non-object archive, bad `path`/`digest` shape, unreadable file, or `sha256Digest` mismatch, with hashing as the only read (criterion 2); wired into the common check list in `evaluateResumeReadiness` after `predicateLastGreenVerdictsConsistent` so it runs for every role including `empty` (criterion 3).
- `.claude/hooks/tests/pretool-agent.test.ts` — `writeResumeState` gains `operatorAuthorizationsYaml` and `archive` options (existing callers unchanged); new `simulatePark` helper mirrors SKILL.md Step 3 (merge live + prior archive registers, classify, write archive with `_schema_version: "1.3.0"` and four registers, pin `archive: {path, digest}`, bump `prepared_at`); six new tests inside `describe('resume-state-contract')` covering criteria 4b–4g.

Tests run:
- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` — red before implementation: 65 pass, 6 fail (all six new tests failing at the `archive_digest` block assertions). Green after: 71 pass, 0 fail.
- `AKROGON_BASE=684edc6c8d0e596f9cdedcc00133caf312300f56 bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio subroutines only).
- `bun run hooks:typecheck` — clean (required `bun install` first; no tracked files changed).

Known limitations:
- `simulatePark` simulates the documented Step-3 procedure; a skill run deviating from its own Step 3 is not mechanically caught (plan open limitation).
- `ponytail.md` listed in the brief's read-first does not exist in the skill folder.

Unverified criteria: none.
