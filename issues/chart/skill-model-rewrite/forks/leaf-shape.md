# Fork: leaf shape, pilot and order (K10 with K6)

## Question
How is the rewrite cut into akrogon issues and leaves: one leaf per skill, per family (parent plus batch workers plus the libraries only it uses), or by size? Where do `_shared`, `_principles` and the authoring surface go? Which code leaves from K3 and K4 come first and how are they grouped? Is the pilot redone from scratch? What order follows the pilot, what runs in parallel, and when does the taught-style leaf (scope 2a) run?

## Carries
Locks: CHART.md Forks taken. Conservation-proof (every proposition stays, audit loop, 3+3 runs on the named high-risk set with scripted judges plus arch-create-ia through the new IA checker, five no-judge skills audit-only, new permission-safe run harness with caps). Correction 2026-10-05: an earlier version of this line said IA only, which was wrong (slots/leaf-B.md F4). Scope 1a-5a (authoring skills get the no-loss rewrite now, the taught style changes in a separate leaf after the pilot is accepted). Contradictions (scan 2-3 skills ahead by a non-rewriter, one commit per row before the base commit, design-create-components verifier is its own code leaf, pilot order). Protected text round 7 and final-shape check (header frozen, full register, checker harness with reader exports, render-ready fix before the pilot, lane fix before the first skill with a lane sentence, vacuous-test repairs before their skill, size fixture before write-batch, write-content, humanizer-contract INDEX or principles-write). Subcommands never touched. No operator approvals. K9: fork-context-size `context-acceptance` still at `check.fix`, first rewrite leaf starts after it merges.
Map: slots/map-merged.md K6, K10 and section 6 (B: a parent and its workers share a leaf only when an interface change breaks them apart. C: 12 workers inject the parent's text).

## Findings (round 8)
Sources: `slots/leaf-merged.md`, `slots/leaf-rebuttal-B.md`, `slots/leaf-rebuttal-C.md`. Main `852bf22ef`.
- 82 runtime skills plus `_template` (93 root SKILL.md minus ten generated slots) (B). 10 parents with 12 batch workers. Worker context comes from the parent's frontmatter, kit, libraries and subroutines, not the parent body (`.claude/skills/_shared/scripts/context-build.ts:157-164,215-237`).
- Subcommand lock measured (B,C agree): route-named files are 304 files, 1,405,665 characters. With headers, 35% of 5.11M cannot change in rewrite commits. Eligible text is 3.30M (65%). arch-create-ia: 105,773 eligible of 174,517. To cut 20% of the whole, the eligible text must shrink 31%. For 30%, 46%. The prototype reached 15.1% while also rewriting 14 of 15 route files (C).
- Eligible size per unit (families merged, 71 units): 3 above 200K, 47 under 20K holding 313K, 34 single skills under 5K, workers 2.8K-8.0K (C).
- Tooling: render-ready fix, lane fix, checker harness, three vacuous-test repairs (mutation, emitter, slice), size fixture, components verifier, run harness code and its live permission-safe proof. The IA checker waits on the pilot's C10 fix (A,B,C).
- Serial chain before the pilot rewrite: render-ready and lane fix, harness, pilot prep (K4 fixes, register), IA checker, pilot rewrite (C). render-ready pins today's slug set. A later K4 change to that table updates the pin in its own fix commit, which avoids a cycle (C).
- Skills in the run set also wait on the run harness, their scripted judge and their frozen input. A per-skill run list (judge command, input, owning leaf) is built before leaf writing (C).
- Calibration material exists: the original prototype `slots/proto-arch-create-ia/rewrite.patch` and the confirmed losses in `slots/ledger-audit-B.md` (36), `slots/probe-repair-C.md` (10), `slots/probe-reaudit-B.md` (4).
- Records: the register is checker input and lives in the code tree at a path the harness design names. Acceptance evidence goes in the lifecycle's own review records (B F3, C Y7).
- Order: no `blocked-by` beyond real prerequisites. C's first-of-kind wave is a rollout rule and moves to K11 (A,B,C after rebuttal). Size order dropped (C).
- Cost, all estimates until the pilot: about 110 leaves (C), 10M-40M tokens (B) or 30M-55M (C). Re-estimate from recorded pilot usage.
- A changed position: unit to C's eligible-size grouping. The run harness was missing from A's list.

## Round 8
1. Subcommand files: 1a content, path and order frozen (B,C, operator words). 1b only names, paths and order frozen.
2. Unit: 2a grouped by eligible size up to about 200K, workers with their parent, one owner per file, acceptance per skill (A,C). 2b one skill per leaf (B).
3. Prep: 3a a prep leaf and a rewrite leaf per unit (A,C). 3b one leaf with a named scan agent inside, separate leaf only for cross-owner rows (B).
4. Tooling handoff: 4a split into its own chart and hand off now (B,C). 4b wait for K5, K7, K11.
5. Auditor calibration: 5a gate on the old prototype patch (C, threshold by A). 5b record only (B).

## Answer (round 8)
Operator 2026-10-05: "1a | 2a | 3a | 4a | 5a"
- 1a: route-named subroutine files keep content, path and order in rewrite commits. Only K4 fix commits may change them, before a base. About 35% of skill text cannot change. Size reports two numbers: whole corpus and eligible text. Eligible text is the headline.
- 2a: units grouped by eligible size up to about 200K: small same-prefix skills together, each batch worker with its parent, the three units above 200K split by route inside their leaf. One owner per file. Acceptance per skill.
- 3a: each unit has a prep leaf (non-rewriter scan, K4 fix commits one per row, register in the code tree) and a rewrite leaf blocked by it. The prep merge is the rewrite base. A K4 row spanning several owners gets its own fix leaf owning every occurrence.
- 4a: the tooling leaves move to their own chart `issues/chart/skill-rewrite-tooling/` and are handed off ahead of K5, K7, K11. The IA checker stays here (needs the pilot's C10 fix). The run harness keeps its permission-safe live proof before handoff.
- 5a: before rollout past the pilot, the full audit loop runs blind on `slots/proto-arch-create-ia/rewrite.patch`. A second agent matches findings by meaning against the confirmed losses (`slots/ledger-audit-B.md`, `slots/probe-repair-C.md`, `slots/probe-reaudit-B.md`). It must find at least 90%. Below that, the audit method changes (not wording aimed at those cases) and the test runs again.

## Round 8 final-shape check (2026-10-05)
Sources: `issues/chart/skill-rewrite-tooling/slots/leaf-review-B.md` (F14-F16), `leaf-review-C.md` (S1-S9). Restatements that make the answers buildable, agreed (B,C):
- 2a and 1a: "split by route" for the three units above 200K means split by the editable files each route loads (SKILL.md body, kit, libraries), never a file split or move. Route-named files are frozen (B F14, C S1).
- 2a: one script writes the unit list once, with eligible sizes from the rewrite proof harness and an owner for every `_shared` and `_principles` file, before any rewrite leaf is drafted (B F14, C S2).
- 3a and the pilot order: the pilot's C10 fix and the IA checker merge before the pilot prep merge, so the base already holds all checker code and base-to-head stays prose only. This matches protected-text order ("Before the pilot base: K4 fixes, IA checker, ..."). The chain line in Findings above that put prep before the checker was wrong (B F15).
- 3a: base must be an ancestor of head (rewrite-proof-harness input rule) (C S3). A cross-owner fix leaf blocks the prep leaf of every unit it touches (C S4).
- 5a: the case list is one frozen, deduplicated, numbered list mapped to the original patch at `852bf22ef`, with non-loss observations removed, fixed before the blind run (B F16, C S8). The auditor runs in a checkout without `issues/chart/` (C S6). Score the first blind pass. Retries use fresh-context auditors (B F16). The zero-loss acceptance rule stays separate (B).
Open for the next skill-model-rewrite round (mechanism additions, one slot each):
- 3a: who is the register's second checker inside a prep leaf, for example the lifecycle reviewer slot (C S5).
- 5a: a cap on false findings, or score only findings a second agent confirms, so an auditor flagging every hunk cannot pass (C S7).
- 5a: hold back part of the case list for the rerun after a method change, or record tuning as a known limit (C S9).
