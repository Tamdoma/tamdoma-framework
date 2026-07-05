# Spawn-Lane Disposition — verify-series-closeout (Phase 3c)

Inherited inventory (leaves 13/14, verified live at `1f49871e`): **27 byte-consistent sites** of the canonical spawn-lane parenthetical — 20 full-form + 3 short-form across 14 workflow files (leaf 13 record) and 4 full-form docs sites (leaf 14 record: `llm-context.md:164` canonical, `batched-delivery.md:7`, `framework-overview.md:241`, `framework-overview.md:430`).

## Reachability evidence

- **No machine surface pins the copies**: `grep -rln "in current Claude Code"` over `.claude/hooks/**/*.ts` and `.claude/workflow/scripts/**/*.ts` returns zero test/scanner matches — the coordinated-triple regression test (`test-normalize-agent-canonicalization.ts`) asserts `normalize.ts` behavior, not prose site count. Reduction is therefore test-safe; the constraint is load-path completeness, not matchers.
- **Standalone-load gate** (the same gate leaf 13 recorded for its dedup clusters): every `orchestrator/*.md` runbook, `orchestrator.md`, `patterns.md`, `skill-shape-contract.md`, and each docs file loads into a fresh context independently via the trigger map / grounding config. A site whose file is the only loaded surface must carry its own explanation — removing a copy there breaks standalone completeness. This covers all 23 workflow sites, `llm-context.md:164` (canonical source; file additionally frozen no-growth/no-shrink by leaf 14), and `batched-delivery.md:7` (its file names the normalize layer nowhere else).
- **`framework-overview.md:430`** is the one site with same-unit redundancy proof: the identical full parenthetical, including the normalize-path tail, appears 190 lines earlier at `:241` in the same document, immediately followed by the coordinated-triple paragraph naming `normalize.ts` and the test. One load of the file delivers the tail regardless.

## Action taken

- `framework-overview.md:430` full form → documented short form ``(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose)`` — the exact sanctioned short-variant precedent from `invoke-contract.md:130` / `mini-blueprint-plan.md:54,129` (leaf 13: short form is legitimate where the tail information is otherwise present).
- Tripwires run immediately after the edit: `test-workflow-forbidden-phrases.ts` PASS; `test-normalize-agent-canonicalization.ts` 4/4 PASS.

## Outcome: PARTIALLY REDUCED

- Reduced: 1 site (`framework-overview.md:430`, full → short; same-file redundancy evidence above).
- Re-deferred: 26 sites, citing the leaf-13/14 chain — leaf 13 Non-Goals "No spawn-lane copy-count reduction — that belongs to leaf 18" and leaf 14 "reduction is leaf 18's" — resolved here as: the standalone-load gate holds at every remaining site, so further reduction requires a canonical-home decision (e.g. a shared include mechanism for workflow prose), which is new framework machinery outside this leaf's no-new-tooling constraint. Recorded as a future-issue candidate in the deferred-findings ledger.
