# Gate activation and packaging checklist drift

Date: 2026-10-08
Case: deferred-gates-enable, slot B check.review, head 7d7b27ce61070d904311346a6f87ff3d2185361d.

Evidence: The post-build procedure correctly consumes the live registry, but its schema checklist still describes a single JSON-LD script/graph. The schema verifier classifies multiple blocks and graph packaging as review findings while checking planned entities, relationships, IDs, and tokens across blocks. Its --self-test exits 0 for the double-jsonld fixture with SCHEMA_REVIEW:DOUBLE_JSONLD:/.

Mechanism: Registry-driven launch stays current automatically, while nearby manual report checklists retain older blocking rules.

Learning: On gate activation, inspect both the generic launch procedure and the manual checklist against the live verifier's functional verdicts. A handcrafted permissive fixture establishes drift, not a real reader-induced failure. Keep it a Nit until a real producer/integration output and reader trace establish the blocking consequence. Here the activation tests pass and the plan excludes edits to post-build-gate.md.

## 2026-11-17: satellite-research-counts, review B N1

Case: head `300d4eff5e495149d06efc54910485c621c933c4` changes pool patterns, thin-group counts and 2xx error-title tokens from refusals to printed evidence. The research instructions reflect the new classification, while the unchanged finalize procedure still describes the old refusal examples.

Evidence: `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md:24,43` lists formulaic patterns under `POOL_SMELL_FAILED`, error-page title tokens under `POOLS_SOURCE_REJECTED`, and thin groups under `POOLS_SCHEMA_INVALID`. The current `build-pools.test.ts` proof passes the matching evidence-only cases. Kept output: `issues/open/satellite-proxies/satellite-research-counts/implementation/check-checkfix-proofs-1794953239245-267657.log`. Review: `issues/open/satellite-proxies/satellite-research-counts/review-B.md`, N1.

Learning: A change to live gate classifications can leave manual refusal/remedy instructions stale even when the producing research instructions are updated. Read the downstream finalize procedure when reviewing such a change. This remains a judgment Nit: those instructions are conditional on a halt that no longer occurs, and no real session was shown rejecting accepted evidence because of them. No fixed text check or new issue is justified by this case.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Start from the changed behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue opens one doc page for the changed behavior; checklists outside it stay
