# Terminology/Consistency Fixes — verify-series-closeout (Phase 3b sweep record)

Sweep ran only after `evidence/exclusion-filter.md` was persisted. Every candidate was checked against the filter; excluded surfaces untouched.

## Fix 1 — `patterns.md:65` semantic-search contradiction (applied)

- Evidence: leaf 13 held this "for check-phase confirmation": "'Identify skill via semantic search' contradicts `llm-context.md` line 156, `framework-overview.md` line 425, and `semantic-routing.md` (catalog-only routing, no semantic search layer)". Live check confirmed: `llm-context.md:156` "Skills are found by direct invocation or catalog registry (no semantic search)."; `framework-overview.md:424` "There is no semantic search layer."
- Edit: `.claude/workflow/patterns.md:65` `2. Identify skill via semantic search` → `2. Identify skill via the catalog registry (no semantic search layer)`.
- Filter check: free prose in a Direct-mode pattern list; no frozen token added/removed; "semantic search" is not a matcher literal.
- Tripwires after edit: `test-workflow-forbidden-phrases.ts` PASS; `test-normalize-agent-canonicalization.ts` 4/4 PASS.

## Fix 2 + 3 — reference-index coverage rows (applied; Phase 3a manual purpose sweep)

- Evidence: purpose sweep over the 37 range-touched files found zero stale rows and five coverage gaps. Repaired with two rows following the audit-parsed row grammar (3-column, backticked path, directory rows end `/`):
  - per-file row for `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs` (both sibling draft scripts and the shared helper already had per-file rows);
  - umbrella row for `.claude/workspaces/seo/satellite-network/` (covers README.md, runbook.md, schemas/, orchestrator-wrapper.ts — mirrors the existing data-led-pr-campaign umbrella convention at one row rather than four).
- Post-edit: ref-range audit re-run clean (0 rows); `docs:audit-drift` self-test ok.

## Candidates evaluated and re-deferred (not fixed)

- `skill-partitioning-migration.md` Step 4 move-vs-copy contradiction: choosing the verb changes operator migration guidance (delete-after-copy semantics) — not a Part III-safe one-liner; stays in the ledger (Group C).
- All leaf-recorded terminology forks spanning frozen surfaces (Definition/Citation Nugget, Vector Space/Semantic Embeddings, verdict vocabularies, intel-*/improve prefix rows): filter-excluded; ledgered in Group F.
