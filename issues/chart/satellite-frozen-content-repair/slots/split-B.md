# Split: blind notes B

## 1. Pick, reason and cost

**D1. Three standalone leaves, one per existing issue, with no dependency edges.** Each fixes an independently reproducible failure and consumes existing artifact contracts. Cost: three plans/reviews and a small integration check. No epic or combined implementation is needed.

- **A1. #362:** pre-deploy cycle opener and required baseline/membership integration, following the locked design. Include a real-order one-page swap reaching `applied`, append-on-repeat coverage, and a multi-site case preserving untouched sites through first deploy.
- **A2. #368:** call shared `findBodyH1s` from content verification, map `body_h1` to paragraph repair, and make the renderer halt name that route. Prove an old body produces a repair and its repaired form passes assembly/verification.
- **A3. #369:** reject `keep` when an inline-placed page's current body hash differs from its recorded hash. Name affected pages and `done --placements`, without refreshing evidence on refusal. Prove unchanged bodies still work and changed bodies require explicit placements.

**D2. No implementation ordering.** #369 accepts existing bodies/photos/hashes and can be tested with a directly edited fixture. It needs no output, schema or helper introduced by #362 or #368. Those repairs already change bodies through existing producers and can ship independently. Their runtime encounter with the photo guard is an interaction, not a leaf dependency. Shared verifier edits likewise do not order #362 and #368.

## 2. Rejected options

- **O1. Merge all three:** combines a cycle-lifecycle change with two narrow verification fixes, increasing review and rollback scope without removing an interface.
- **O2. Epic with ordered children:** a shared incident does not establish an output dependency. The existing issues already provide distinct ownership and acceptance criteria.
- **O3. Order #369 before the body repairs:** useful release caution, but no code dependency. If all three ship together, exercise their interaction before release rather than inventing a dependency edge.

## 3. Evidence

Tier: **better-than-training, inspected repository code**, read **2026-10-23**. Intake incidents remain supplied, unverified consumer reports.

- **F1. #368:** `.claude/shared/satellite-markdown/body-h1.ts::findBodyH1s` already exists. `.claude/skills/write-satellite-content/scripts/verify-network.ts::checkPage` and `ITEM_KIND` provide the finding/repair surface. `.claude/skills/dev-render-satellite/scripts/site-dist.ts::runPipeline` already calls the detector and halts.
- **F2. #369:** `.claude/skills/dev-render-satellite/scripts/photo-gate.ts::replyEntries` reuses entries for `keep`; `buildPhotosDoc` computes new `_content_hashes`; `runPhotoGate` writes the resulting documents. The guard can compare existing artifacts without either other fix.
- **F3. #362:** `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts::affectedSites`, `openUpdateCycle`, `effectiveIdeas`; `.claude/skills/write-satellite-content/scripts/verify-network.ts::updateFindings`; `finalize-network.ts::resolveCycleSite`. These supply the existing cycle/repair contracts, independently of H1 detection and photo refusal.

## 4. Pitfalls and what removes them

- **R1. Confusing shared files with dependencies:** each leaf owns its behavior and tests. Resolve overlapping edits normally.
- **R2. Calling #362 complete because an opener writes a cycle:** its binding test must traverse choice, body repair, finalize and ledger outcome in real order. Carry the pending-to-applied concern into that leaf.
- **R3. Missing the combined photo consequence:** check both an H1 repair and a dilutor swap against recorded inline photos. Both must make `keep` refuse, and explicit `done --placements` must recover. This is integration validation, not another feature or leaf.

## 5. Additional question

**Q2. Which release check owns R3's combined scenarios?** Assign that check to final integration review so independently passing leaves do not leave the operator's full repair route untested.
