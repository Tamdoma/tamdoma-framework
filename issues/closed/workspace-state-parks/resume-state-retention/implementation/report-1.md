# Report: sub-brief 1 — schema, skill contract, runbook

Changed files and reasons:
- `.claude/schemas/resume-state.schema.yaml` — added optional `archive` object field under `fields:` (criterion 1). `version` stays `1.3.0`; `_schema_version` enum untouched.
- `.claude/skills/admin-create-resume-state/SKILL.md` — `produces` gains `archive_path` with the archive output pattern (criterion 4); Step 1 gains prior-register read note and `archive` pointer resolution with `HALT: INVALID_PRIOR_ARTIFACT` on missing/unreadable/unparseable archive (criterion 2); Step 3 gains the retirement procedure, archive write ordering, `archive.path`/`archive.digest` pinning, archive frontmatter shape, and `mini_blueprints_completed` live-only rule (criterion 3); Step 5 `## Verification Notes` gains retired-vs-live counts per register (criterion 5); halt table `INVALID_PRIOR_ARTIFACT` meaning extended to cover the archive failure.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — resume step 5 gains the clause that re-grounding reads the live `resume-state.md` only and the archive is never consulted at resume (criterion 6). All pinned phrases preserved verbatim.
- `.claude/workflow/skill-dependencies.yaml` — regenerated via `bun run generate:deps`; the new `produces.archive_path` entry made the generated file stale and `contracts:verify` failed until regeneration. Diff adds only the `archive_path` entry plus the `last_updated` date.

Tests run:
- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` — 65 pass, 0 fail.
- `AKROGON_BASE=684edc6c8d0e596f9cdedcc00133caf312300f56 bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio subroutines only).

Known limitations:
- The schema validator cannot express `archive.path`/`archive.digest` shape (no nested-object rules); shape enforcement is deferred to the `archive_digest` readiness predicate per plan D1/D2. A malformed `archive` object passes `validateYamlFrontmatter`.
- `ponytail.md` listed in the brief's read-first does not exist in the skill folder.

Unverified criteria: none.
