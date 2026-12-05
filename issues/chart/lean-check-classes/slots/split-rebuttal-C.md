# Rebuttal: fork `split` — Slot C

Base checked: `origin/main` (`3b481fb0de`). Disagreements only.

## Agreed facts & picks

- **F2 (misstatement):** `enforcement/rules/context-embed.ts` is registered in `.claude/hooks/infrastructure/enforcement/engine.ts`, not imported directly by `index.ts`. Change: say "internal modules imported by `index.ts` or `enforcement/engine.ts`."
- **F1, F3–F6, Agreed picks (except variety split handled in X1), Sources:** none.

## X1 — Leaf grouping and the N3 line

- Strongest measured reason for C: `slots/map-merged.md` `## After rebuttals` binds *"The operator's N3 answer is needed before any mixed-file cut (D R6)"*, and `origin/main` has four mixed protection files (`validate-yaml-frontmatter.ts`, `pretool-read.ts`, `validate-handoff-schema.ts`, `validate-spec-path.ts`) plus shared `index.ts` and `audit-core.ts` — B's pre-N3 wave cuts mixed files before N3, whereas area waves hold mixed protection files behind N3 and avoid file clashes.
- What C accepts from B/D: split `L1` (`checkout-root` first, then `fork-notice` and `selection-verbs` separately, holding `selection-verbs` for N3 if desired) and split `L4` so `variety-proof` proves the near-copy catch before `satellite-metrics-out` deletes fuzzy metrics and Lighthouse (serialized on `audit-core.ts`), matching smaller leaves for the 60-minute cap while keeping the hard N3 gate on mixed protection files.

## X2 — Conformance validators

- **Disagree with B/D on `validate-handoff-fixtures`:** In `origin/main:.claude/hooks/validation/validate-handoff-fixtures.ts`, `findingSeverity` emits `'error'` only for `dev-lens-connector` and `admin-activate-partner` (every other skill only `console.warn`s). `git ls-tree -r --name-only origin/main -- .claude/skills/` shows **0** fixtures under `admin-activate-partner/`, 1 warning-only fixture under `design-create-mockup/`, and 4 error-checked fixtures under `dev-lens-connector/fixtures/handoffs/`, all already checked by `dev-lens-connector/scripts/verify-connector-fixtures.ts`.
- **Change wanted:** Delete `validate-handoff-fixtures.ts` and `validate-handoff-fixtures.test.ts` together in this chart's warn-only/dead leaf — satisfies D's pre-ship-equivalent condition with zero coverage loss and avoids deferring a dead `.ts` file to a test-audit successor. For `producer-consumer-bindings` and `write-lane-reachability`, I accept B/D's ownership (`lean-walk-control`), with this chart updating them in-leaf if our `handoff-schema`/`spec-path` cuts affect them.

## X3 — Shipped deletions while N5 is pending & F3 schema keys

- **Disagree with B on F3 named refusal:** `origin/main:.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` pins `_schema_version` to `"0.6.0"` (*"no upgrade step exists"*) and lists **none** of the five removed keys (`cross_site_content_overlap_threshold`, `url_slug_jaccard_threshold`, `dom_structural_similarity_threshold`, `lighthouse_floors`, `lighthouse_sample_size_per_site`) in `"required"`. B's new named refusal breaks existing consumer `0.6.0` configs and adds a new blocking check only to remove it later.
- **Change wanted:** Hold file-deleting leaves until N5 answers (shipping edit-only leaves first, honoring `slots/map-merged.md` `## After rebuttals`), put B's N5-extension as an operator choice, and keep the five optional keys accepted-but-unread in `satellite-network-config.schema.json` (dropped from templates/generators) until a schema bump or N5 migration.

## X4 — Regrowth

- **Disagree with D (review + `#187` only):** `.claude/scoreboard/census.ts` already prints any code absent from `.claude/scoreboard/class-table.ts` as `unlabelled`. Leaving `.claude/hooks/AREA.md` untouched throws away that passive post-merge signal.
- **Change wanted:** Adopt B+C's short `.claude/hooks/AREA.md` rule (one-right-answer or N3 row, recorded failure, one valid variation it must accept, no warn-only check, register code in `class-table.ts`) alongside `#187`, with zero new CI gate.
