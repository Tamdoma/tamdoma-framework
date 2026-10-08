# Merged notes · verify-speed · systemic Q1 (A, B, C)

Sources: systemic-B.md, systemic-C.md, A's replay (scratchpad replay.ts over `selectScripts`, 80 first-parent commits, HEAD 148482e13, 2026-10-08). Tags name the slots whose own notes hold the line.

## Facts agreed
- The stock that hurts is queued leaves and the verify work each one creates. The test suite is a separate stock of assertions that running does not consume (B,C). Outflow ≈ leaves per verify × 60 / verify minutes (A,B,C). Today 1 leaf per ~36 min ≈ 1.7 leaves/hour (B).
- By minutes the 4 expensive browser suites are 76% of core (A,B,C). Not proven Google-large; script counts do not count cases (B rebuttal). Pruning cheap scripts saves little time. Pruning assertions inside the browser suites also saves little: site-nav's 368 s is render plus capture of 10 sites, and 10 sites is the fact under test (`site-nav-e2e-run.ts:157-166,481`) (C rebuttal). Minutes there move only by concurrency or fewer sites.
- Proven duplicates: 4 test files run under two scripts (`package.json:107,112` vs `175,178-181`), ≈28 s (B,C). Merge reruns parity/contracts/selftest (`issues/config.yaml:7-14`), ≈3 min (A,B,C). These are repeated invocations, not redundant assertions (B).
- `test:changed` selects everything because any unowned path selects all (`run-test-changed.ts:112-117`) (B). Replay: 77/80 commits select all 136 (A); 59/60 with unmatched paths (B,C). Top triggers: `.claude/hooks/tests`, `checksums.json` (15), `workflow/scripts`, analytics-config skill (A,B,C).
- Batches dissolve: 6 of 14 merge-phase leaves went solo on `checksums.json` rebase conflicts (C). The manifest hashes 272 hook files, 166 of them tests (`generate-checksums.ts:11`), and writes a fresh `_generated` timestamp on line 2 every regeneration (`generate-checksums.ts:53-55`, checked by A), so any two leaves that regenerate it conflict (B rebuttal, A). Other conflicts and red checks still split batches; measure leaves per verify after the fix (B rebuttal). The manifest source is framework, not akrogon (B rebuttal). akrogon marks a conflicted member solo (`src/next.ts:1099-1110`) and reuses results on record-only restacks (`src/phase.ts:522-531`) (B).
- Pass history cannot justify deletion: one passing log exists (B). In retained merge evidence under `issues/` (bounded to what was searched, B rebuttal), 14 of 129 core scripts went red, and the big cluster (10-04..10-06) was dependency drift (`markdown-it`, `astro/cache/memory`), not leaf defects (C).

## Options
- **S1 · Split the bundle by dependency: each merge runs global invariants plus the targets the integrated change reaches** (B pick). Undeclared inputs fail selection, no hidden full fallback. Reopens verify-gate 2c, possibly 3b. Cost: a graph that covers imports, subprocess scripts, fixtures, schemas, SKILL.md read at runtime and lockfile; months-scale per C.
  - A replay, an optimistic upper bound only (B,C rebuttals): package.json is the script inventory and SKILL.md is runtime input (`contracts-verify.ts:449-457,764`, `scan-skill-shape.ts:196,256`), so they must trigger. With paths (issues/, learnings/, checksums.json, package.json, bun.lock, hooks/tests, *.md) non-triggering, median selection drops to 14 of 136 and 42/80 select under half. Folder map only, no import edges (A).
  - C rejects now: coupling is real. `dev-cf-workers-deploy` imported 137 times from other skills, `dev-build-astro` 34, 30 of 97 skills import `_shared/libraries`, 46 skill files import `.claude/hooks/` (C). Cross-folder imports in render-sites.ts:22-48, verify-rendered-review.ts:19-38, deploy-core.ts:21-88 (B). Hammant's worst case (C). The transitive graph would raise A's median by an unmeasured amount (A).
- **S2 · Make batching hold: take the hook manifest out of the rebase-conflict path** (C pick; B D3 as a separate akrogon outcome). One run then serves several leaves. 7 queued leaves → 1-2 verifies is C's projection, not a guarantee (B rebuttal). Rust rollups model with eligibility labels: skill-only leaves rollup-always, hook leaves rollup-maybe (B,C; labels C rebuttal). Needs a decision on what hashing 166 test files protects (C).
- **S3 · Prune by content, not by count or history** (B,C). Rule: keep each behavior at the cheapest level that detects its defect, keep integration checks only for real handoffs and browser behavior, remove repeated invocations first, move a case only when a named cheaper test covers it (B,C). Candidates: variant-review `otf-asset` case is a filesystem check run through a full Chrome case (`review-variants.mjs:100-113,187,252,301-307`) (B). site-nav e2e (368 s, 10 sites, 10 Chromes) re-asserts geometry/nav facts also in `render-page.test.ts` and `variant-geometry.test.ts` (C). chrome-copy string checks (`chrome-copy-e2e-run.ts:479-487`) are lower-level candidates, not proof the journey is redundant (B). Overflow, JS-off, reduced motion, console, contrast need the browser (B).
- **S4 · Stop regrowth with an admission rule** (C; B R8). No test file in two core scripts (alias-test assertion). New core scripts declare size and measured time in the leaf plan; a large script names the cross-process fact only it proves. Never a clock gate (C).
- **S5 · Lanes as the interim parameter fix** (B O1 as separate interim; C keeps for now). Changes no structure (B,C). ~4x is C's projection, unmeasured, with renderer's 10 browsers contending (B rebuttal).
- **S6 · Dependency presence as a setup step** so drift fails in seconds instead of six suites (C).

## Rejected by both peers
- Split into separate repos or packages: directory separation is not independence; adds version skew (B,C).
- Size tiers alone, large tests only when their folder changes: same missing-edge problem as S1, or equal to lanes (B,C).
- Delete tests that never failed, or cut by quota (B,C).
- Post-submit or nightly large tier (Google model): needs an owner who rolls back main within the hour; none exists; reporting-main-run 2a (B,C).

## Pitfalls and what removes each
- Folder ≠ dependency boundary → S1 must prove fixture/schema/template changes select the right targets on replayed history, compared to full results, before it controls merges (B).
- Undeclared inputs give false green → selection fails on unclassified change (B).
- Pruning drops a unique regression → each move names the defect, the cheaper retained test and a deliberate-defect probe that the retained test fails (B,C).
- Manifest stops hashing tests and a test edit slips integrity → state the manifest protects runtime hook code; tests stay under `hooks:selftest` (C).
- Batch of 5 goes red, culprit unknown → existing dissolve-to-solo (C).
- Large suites regrow inside lanes → S4 at review (C).

## Where slots differ
- Main pick: B = S1 (graph selection) with S3 and S2 beside it. C = S2 + S4 now with lanes, S1 rejected as a months-scale rebuild. A: S2 and S3 move the most minutes per change; S1 is the true split but its gain is unmeasured on a real import graph.
- Scale of S1: B says no months estimate, prove on history first. C says coupling makes it Hammant's worst case.
- Lanes: C keeps them in the handoff now; B treats them as optional interim.

## Open questions
- Reopen 2c to mean "all affected proofs plus global invariants" (B Q1)?
- Batching reliability: this chart or an akrogon chart (B Q5, C Q-C1)?
- Which large-suite cases may change proof level (B Q6, C Q-C3)?
- Admission only, or also a retirement rule (C Q-C4)?
- Must each leaf run its area's large suite before merge (C Q-C2)?
- Dependency presence: akrogon `setup` or first lane step (C Q-C5)?
