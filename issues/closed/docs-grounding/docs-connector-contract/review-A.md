# Review A: docs-connector-contract

Base: 0bde7fe637326d74c36e718787f5623dc61b7549
Reviewed head: 3693a324e docs-connector-contract: single warn-and-continue docs lookup contract
Debate: no — no positions/rebuttal artifacts expected or present.

## Diff scope

30 files, +784/-231:

- `.claude/skills/_shared/subroutines/connectors/context7.md` — rewritten per D1–D6: inputs `library`/`query`/`version`/`source_url`, one fenced bash block (verified exactly one), JSON evidence block or `DOCS_UNAVAILABLE:<library>/<query>`, version pinning (exact → nearest ≤ → primary URL on empty versions + source_url → unversioned), one warned retry on transport failure/429 with capped Retry-After, optional Bearer auth, `curl -G --data-urlencode`. HALT table, cache section, "no authentication" note all gone (grep: no hits).
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — D7: "Documentation lookup" section, error-table pointer to the warn path, cache example de-context7'd plus "documentation evidence is never cached".
- `.mcp.json` → `{"mcpServers":{}}`; `.claude/mcp-tools.json` → `"tools":{}` (D8).
- `dev-build-astro/SKILL.md` — `mcp_tools:` block removed; `whole-skill-default.md` — connector invocation replacing astro-docs MCP (D8).
- `fetch-docs.md` — D9: `{library, query, version, source_url?, reason}` entries, evidence-block consumption, `DOCS_UNAVAILABLE` → `fetch_errors`, template prints `source_id`/`evidence_version`. No `topic` left (grep: no hits).
- `.claude/hooks/tests/context7-connector.test.ts` + `fixtures/context7-connector/` (7 scenarios, 21 files) — D10/D11: extracts the doc's bash block, PATH-stubbed curl driven by `requests.json`, asserts per scenario.
- `.claude/hooks/checksums.json` — regenerated; reverified by rerunning the generator (only `_generated` timestamp differs, restored).

No AREA.md files in the diff; area check not applicable.

## Verification evidence

Run from worktree root against head 3693a324e:

- `bun test ./.claude/hooks/tests/context7-connector.test.ts`: 10 pass, 0 fail — all D11 scenarios, each asserting exit 0 and no HALT.
- `bun run hooks:parity`: 14 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (pre-existing warns in test-audit-backlink-portfolio only).
- `bun run hooks:selftest`: 1473 pass, 0 fail across 100 files (includes the new test).
- `test_changed` with `AKROGON_BASE=0bde7fe...`: parity + contracts exit 0.
- Criterion-3 greps: no `astro-docs`/`svelte-docs` outside `tests/fixtures/browser-policy/`; no `HALT`/`.spec/connectors/cache` in context7.md.
- `git status --porcelain` in worktree: clean; no `issues/` artifacts on the branch.
- Live call (D12): report records `source_id=/withastro/docs`, `evidence_version=unversioned`, exit 0, excerpt not persisted — matches the design exclusion.

## Acceptance criteria

1. context7.md rewritten as single runnable contract — holds.
2. `_principles.md` documents the warn-never-halt contract — holds.
3. MCP entries removed, fixture copies untouched — holds.
4. `fetch-docs.md` consumes the contract — holds.
5. Test harness green, parity/contracts green — holds.

## Findings

### Nits

- **N1 — Cross-result version pick uses suffix match.** The search-selection jq uses `. == $req or endswith($req)` against raw version entries, so an entry like `astro_16.3.1` satisfies `endswith("6.3.1")` and can shadow a later result holding a true `6.3.1`. Within-result matching uses `extract_ver` and is exact. Report lists this as a known limitation; single-result fixtures unaffected. Narrow edge, no current caller passes a non-latest version.
- **N2 — Context endpoint accepts an HTML error page served with 200.** The context body is rejected only on `{"error":...}` JSON or whitespace-only; a 200 HTML error page would be emitted as `excerpt` text. Plan D6's wording ("unparseable/HTML body where JSON or text is required") suggests rejection, but the doc's own contract narrows this to "error JSON where text is required", and `type=txt` makes HTML technically text. Cheap to tighten later; not a defect against the written contract.

## Verdict

nits

## Merge evidence

Rebased onto `origin/main` at `30197c0a8` (new commits since base; clean rebase, no conflicts). Prior reviewed head: `3693a324e`. Resolved head: `c14a7c212`. Refreshed `AKROGON_BASE=30197c0a891b57cc34d802f849638df6ce90ddb3`.

Post-rebase checks, all exit 0:

- `bun run hooks:parity`: 14 pass, 0 fail
- `bun run contracts:verify`: `contracts: ok` (pre-existing warns in test-audit-backlink-portfolio only)
- `bun run hooks:selftest`: 1473 pass, 0 fail across 100 files
- `test_changed` with refreshed `AKROGON_BASE`: parity + contracts exit 0
- `bun test ./.claude/hooks/tests/context7-connector.test.ts`: covered by selftest (1473 includes the new file)

No advisory checks configured.
