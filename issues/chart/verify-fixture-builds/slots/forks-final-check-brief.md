# Brief: focused check on A's picks (slots B, C, D)

A took the forks under full autopilot, using the merged map and your rebuttals. Read the `## Taken` sections of:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-input-cache/forks/lane-cache.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-fixture-builds/forks/shared-setup.md

Check only: does each pick carry the cited slot's point correctly, and does any pick add a new problem (a mechanism that cannot work, a wrong dependency, a missing blocked-by, a contract a leaf cannot meet)? One specific check: which test-trim leaf owns `.claude/skills/dev-build-astro/test/emdash-kit/` (shared-setup.md names site-build-trim-area; confirm or correct from issues/open/lean-tests/test-trim/*/brief.md or design.md). Answer "agree" or name the item, the fact with evidence and the fix. No new topics.

Reading rule: read process text by named section, batch independent reads, read content you already hold at most once; reads name sections, never line ranges. A section you have not read, content that changed or content lost to compaction stays readable; the full source is allowed when it is the subject of the work.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-fixture-builds/slots/forks-final-check-<your letter>.md (B, C or D).
Report step: after writing it, run `hc send t57w "done <your letter>: <return path>"`.
