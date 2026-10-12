# Opening map, merged (A from map-A.md, B from map-B.md)

## Per report
- #213 dup of #185, preflight/index.ts:86 (A,B). Close as duplicate (A,B).
- #214 overlaps #188, adds explicit config/ledger paths run-drip-cadence.ts:251,773 (A,B). Join satellite-current, keep as source (B).
- #215 favicon = logo render-page.ts:491; svg_only bootstrap writes no manifest run-bootstrap.mjs:1,18 (B). New outcome (A,B).
- #216 + #222 part 1: `handoff` declared as required input in 9 subroutines / 3 skills; reproduced via resolveEffectiveInputManifest (B, E3). (A,B)
- #222 part 2: angle placeholders unresolved, subroutine-registry.ts:67 (A,B).
- #217 git add -A on ignored .spec fails, shared-promotion.ts:285; reproduced in disposable repo (B, E4). Retry can return alreadyPromoted and mask failure :319 (B).
- #223 not a deferred-Read problem; SubagentStop owns completion (B). Backlink symptom explained by #225 (B); A had effort-deferral hypothesis (A). Residual manual-checkpoint case unexplained, keep open (A,B).
- #224 step-commit.ts:87,157-175 stages every untracked file under deliverable_dir; reproduced (B, E4). (A,B)
- #225 host reminder counted as 2nd prompt context-delivery.ts:75,122; reproduced (B, E2). Skipping all isMeta is wrong, the real prompt is meta too :72 (B).
- #229 SKIP sets override only, no transition; progression refuses later runs posttool-core.ts:346 (A,B).
- #218 shared.ts:690 hardcoded not_captured; Screaming Frog extraction off by default (B, docs 2026-10-12). (A,B)
- #219 no PSI producer; PSI CrUX field data being removed, use CrUX API; CrUX can be empty per URL (B, Google docs 2026-10-12). (A,B)
- #220 delivered by 4584cf7cb; `bun run test:motion-probe` exit 0 on 23cd3d8c9 (B, E1). A: likely, not run (A).
- #226/#227/#228/#230 composite: ~13 defects; smoke-promotion.ts:314 fabricates missing CSVs/run_root so green smoke proves nothing (B). (A,B)

## Grouping difference
- A: 6 groups. B: 15 destinations (D1-D15). Merge: 7 charts, B's destinations become forks/leaves inside them.

## Skipped identities
- #149 blocker dist-root-binding closed, ready to resume analytics-setup held scope (A).
- #208 possibly addressed by 2026-10-11 scratch-root commits, unverified (A).
