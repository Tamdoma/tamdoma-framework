# Report: fix-1 — merge-conflict resolution onto agent-lane-removal

Changed files and reasons:
- `.claude/docs/concepts.md` — resolved marker: upstream row + archive-sidecar sentence before "Unlike Handoff".
- `.claude/docs/framework-overview.md` — resolved marker: upstream paragraph + archive-sidecar clause before "then sets workspace" and the readiness-gate sentence after it.
- `.claude/docs/llm-context.md` — resolved marker: upstream bullet + `archive` pointer clause before "Before authorization".
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — resolved marker: upstream step 4 verbatim; step 5 = upstream text + appended archive-never-consulted clause.
- `learnings/LESSONS.md` — resolved marker: kept all four entries (three upstream + orchestrator-allowlist line).
- `.claude/hooks/tests/pretool-agent.test.ts` — deleted via `git rm`; upstream deleted the Agent lane, archive coverage ported not dropped.
- `.claude/hooks/tests/pretool-skill.test.ts` — added `js-yaml`/`extractFrontmatter` requires, `ARCHIVE_RELATIVE_PATH`, `yamlArrayField`, `resumeStatePath`/`archivePath`/`frontmatterOf`/`registerOf`/`entryTimestamp`, `simulatePark`, extended `writeResumeState(digest, options)` (schemaVersion, parkedHandoffRole armed_gate|empty, register YAML options, emptyShape, archive), and the six archive tests adapted to `runSkill('test-resume-gate', HANDOFF_REL)` with `expectResumeBlock(result, 'archive_digest')` for blocks and `status === 0` for allows. Default `writeResumeState(digest)` output unchanged.
- `.claude/hooks/checksums.json` — regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` (195 checksums).

Tests run:
- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 15 pass, 0 fail (all six ported archive tests green).
- `bun run hooks:selftest` — 1322 pass, 0 fail, exit 0.
- `bun run hooks:parity` — 13 pass, 0 fail, exit 0.
- `bun run contracts:verify` — exit 0 (pre-existing warnings on test-audit-backlink-portfolio outputs_written only).
- `bun run hooks:typecheck` — exit 0.
- Marker sweep: zero `<<<<<<<`/`>>>>>>>` in `.claude`, `learnings`, `.spec`; zero `reentry_reference` in touched files.

Known limitations: none known.

Unverified criteria: none.
