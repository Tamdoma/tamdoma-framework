# Brief 2: principles, MCP removal, fetch-docs consumer

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/docs-connector-contract`. All paths below are relative to it. Read `ponytail.md` in this skill folder before editing.

## 1. Goal

Propagate the connector contract to its principle doc, remove both MCP doc entries, and make the one consumer invoke the new contract (plan D7–D9). Runs after brief 1; `context7.md` is already rewritten — read it first for the exact contract.

## 2. Acceptance criteria

1. `.claude/skills/_shared/subroutines/connectors/_principles.md` gains a "Documentation lookup" section stating: `connectors/context7` is the single docs-lookup contract; output is the evidence block `{source_id, source_url, requested_version, evidence_version, fetched_at, excerpt}` or `DOCS_UNAVAILABLE:<library>/<query>`; it warns and continues, never halts; evidence lives in context for one run — no cache files, no workspace writes. The "Optional Caching" section drops its context7 example (use a generic `{service}` example) and gains one line: documentation evidence is never cached. The error-handling table gains a pointer that the docs connector warns instead of halting.
2. `.mcp.json` becomes `{"mcpServers":{}}` (valid JSON, no `astro-docs`/`svelte-docs`).
3. `.claude/mcp-tools.json` keeps the file with `"tools": {}` and its `version`/`measurement_notes`; no `astro-docs` entry.
4. `.claude/skills/dev-build-astro/SKILL.md` loses the `mcp_tools:` block at :310 (two lines: `mcp_tools:` + `  - astro-docs`); surrounding frontmatter stays valid.
5. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:222-227` no longer references the astro-docs MCP tool; the "Documentation Lookup" guidance instead invokes `connectors/context7` with `library: astro`, `query: <topic>`, `version: <installed astro version or latest>`.
6. `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` consumes the contract: `docs_to_fetch` entries carry `{library, query, version, source_url?, reason}` — GTM entries `version: "latest"`, the astro entry `version: "latest"` + `source_url: https://docs.astro.build/en/guides/view-transitions/`; the invocation passes `library`/`query`/`version`/`source_url` (not `topic`); success pushes `{library, query, evidence}` into `fetched_docs`; a `DOCS_UNAVAILABLE` result pushes `{library, query, error: "DOCS_UNAVAILABLE"}` into `fetch_errors`; the output template prints `source_id`/`evidence_version` per entry; WARN-and-continue behavior and the "No HALT" error table stay.
7. `grep -rn "astro-docs\|svelte-docs" .mcp.json .claude/mcp-tools.json .claude/skills/dev-build-astro/` → no hits. `grep -n "topic" .claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` → no hits outside prose.

## 3. Read-first list

- `.claude/skills/_shared/subroutines/connectors/context7.md` — the new contract (brief 1 output); copy its exact field names
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — whole file
- `.mcp.json`, `.claude/mcp-tools.json` — whole files
- `.claude/skills/dev-build-astro/SKILL.md:300-320`, `subroutines/phases/whole-skill-default.md:215-235`
- `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md` — whole file; invocation :90-101, error table :180-197
- `.claude/hooks/validation/validate-tool-budget.ts:47-90` — parses `mcp_tools` generically; removing the block needs no hook change

## 4. Change list and needed interfaces

Six files, all edits: `_principles.md`, `.mcp.json`, `.claude/mcp-tools.json`, `dev-build-astro/SKILL.md`, `dev-build-astro/subroutines/phases/whole-skill-default.md`, `arch-create-analytics-config/subroutines/api/fetch-docs.md`. Interface: the evidence block field names exactly as `context7.md` defines them.

## 5. Do-not, reasons and exceptions

- Do not touch `context7.md` or anything under `.claude/hooks/` — brief 1 owns them; the test extracts its bash block verbatim.
- Do not touch `.claude/hooks/tests/fixtures/browser-policy/` — those are scanner fixtures, not live config; their `astro-docs`/`svelte-docs` strings stay.
- Do not remove the `mcp_tools` mechanism or `_template/SKILL.md` comments — only the `dev-build-astro` declaration is retired.
- Do not add `docs:` frontmatter, preload steps, or new call sites — that is the sibling leaf `docs-lookup-points`.
- Do not introduce a `version` value other than `"latest"` in `fetch-docs.md` — declared versions arrive with the sibling leaf.
- Restated: six files only, contract field names verbatim, no sibling-leaf scope; a conflict returns a mismatch with evidence to B, whose exception is a revised brief.

## 6. Ordered steps

1. Read the rewritten `context7.md`; note exact evidence field names and the `DOCS_UNAVAILABLE` form.
2. Edit `_principles.md` (criterion 1).
3. Edit `.mcp.json` + `.claude/mcp-tools.json` (criteria 2–3); validate both parse: `bun -e 'JSON.parse(require("fs").readFileSync(".mcp.json","utf8")); JSON.parse(require("fs").readFileSync(".claude/mcp-tools.json","utf8"))'`.
4. Edit `dev-build-astro/SKILL.md` + `whole-skill-default.md` (criteria 4–5).
5. Edit `fetch-docs.md` (criterion 6).
6. Run the criterion-7 greps; run `bun run contracts:verify` and paste output.

Advisory size: 6 files, under 25 turns.

## 7. Commands

`bun run contracts:verify` plus the two criterion-7 greps.

## 8. Done-when, evidence and report

All criteria verified; grep and contracts:verify output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
