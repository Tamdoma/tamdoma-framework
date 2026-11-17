# Proofs: framework-proxy-gates charting observations

All free, local, read-only against main 5de547004a, identity: door A (t1xr) local shell, 2026-11-17. No outside system, no paid call.

- K1 markdown-leak-dist: throwaway project in the scratchpad with matching `.build-published.json` and `dist/.build-origin.json` (build_id probe1). `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js <tmp> --dist-root <tmp>/dist`: a page with `**today**` exits 1 `MARKDOWN_LEAK_DETECTED: 2 findings` (bold-leak); clean text exits 0 `markdown-leak-dist: ok`. Cleanup: folder removed, absence checked. Limits: bold leak only; other markdown forms not observed.
- K2 `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts`: 7 pass 0 fail (covers TOPIC_FACTS_EXCERPT_ABSENT). Limits: current floor in place.
- K3 `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`: 78 pass 0 fail (unknownProperNoun). Limits: hostname publisher data not exercised.
- K4 `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts`: 7 pass 0 fail (PAGE_RECORD_GROUP_CAPACITY).
- K5 `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`: 185 pass 0 fail (COPY_BOUND, COPY_RESIDUAL).
- K6 `bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts`: 11 pass 0 fail (freeze-renderer path). Limits: freezing a new release not run.
- K7 `bun test ./.claude/hooks/tests/ia-spine.test.ts`: 110 pass 0 fail (IA bands, [ia-c1] replay, wireframe stage 6, UNADDRESSED_LOCK).
- K8 `bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts`: 7 pass; `./.claude/hooks/tests/composition-spine.test.ts`: 107 pass (binding checks, coverage gate).
- K9 `bun test ./.claude/hooks/tests/internal-gate-function.test.ts`: 17 pass (fidelity gate function cases). `bun run proof:internal-gate-function` refused `dirty-worktree` (door tree has uncommitted chart files). Limits: the consumer build proof was not run.
- K10 `python3 -I .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`: "validation fixture verification passed".
- K11 `bun test ./.claude/hooks/tests/variant-count-proofs.test.ts`: 3 pass 0 fail.
