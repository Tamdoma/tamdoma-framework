# Report 2: principles, MCP removal, fetch-docs consumer

Changed files and reasons:
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — added Documentation lookup section (single contract, evidence fields, DOCS_UNAVAILABLE form, warn-and-continue, no cache/writes); caching example made generic `{service}` + "documentation evidence is never cached" line; error table gained docs-connector warn pointer.
- `.mcp.json` — emptied to `{"mcpServers": {}}`, removing astro-docs/svelte-docs.
- `.claude/mcp-tools.json` — emptied `tools` to `{}`, kept version/measurement_notes, removed astro-docs entry.
- `.claude/skills/dev-build-astro/SKILL.md` — removed two-line `mcp_tools:` + `- astro-docs` block.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Documentation Lookup now invokes `connectors/context7` with library/query/version instead of astro-docs MCP tool.
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — consumer of contract: docs_to_fetch carry library/query/version/source_url, invocation passes all four, success pushes {library, query, evidence}, DOCS_UNAVAILABLE pushes {library, query, error}, template prints source_id/evidence_version.

Tests run:
- `bun -e 'JSON.parse(...mcp.json...); JSON.parse(...mcp-tools.json...)'` → JSON_OK, exit 0
- `grep -rn "astro-docs\\|svelte-docs" .mcp.json .claude/mcp-tools.json .claude/skills/dev-build-astro/` → no hits, exit 1
- `grep -n "topic" .claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` → no hits, exit 1
- `bun run contracts:verify` → contracts: ok, exit 0 (24 pre-existing warns in test-audit-backlink-portfolio)

Known limitations: none known

Unverified criteria: none

## Pasted outputs

### JSON validation
```
JSON_OK
json_exit:0
```

### Criterion-7 greps
```
=== GREP1 ===
grep1_exit:1
=== GREP2 ===
grep2_exit:1
```

### contracts:verify
```
$ bun .claude/workflow/scripts/contracts-verify.ts
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[3] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[4] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[5] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
contracts_exit:0
```
