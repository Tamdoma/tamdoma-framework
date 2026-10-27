# U9 — chain review legs become committed fixtures (plan D9)

## 1. Goal

`homepage-chain/review/` replaces `recordings/s5-review-*`; `run-fixture-network.ts` runs `chain-network-variety-review` as a fixture leg that rebinds manifests and replays the real verify; `rendered-pairs-test.ts` gains the pooled-blocked verify proof. Plan decision D9. The committed test `.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` (already on HEAD) is the contract — read it first and make every assertion pass.

## 2. Numbered acceptance criteria

1. New committed tree `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/review/`:
   - `negative/variety-findings.json` — sites `['site-2','site-1']`, 6 entries matching the committed test exactly: shared kinds {home, about, contact, thank_you} × `state:'default'` + one `desktop-chrome` + one `phone-menu-open`; `{pair_sites:['site-2','site-1'], page_kind:'home', state:'default', same_design:true}` is the planted verdict; all other entries `same_design:false`; `capture_manifest_hashes` zeroed (the leg rebinds).
   - `accept/variety-findings.json` — same 6 entries, all `same_design:false`.
   - Per leg per site (`negative/site-1/site-review.json` etc. — use the directory shape `replayChainReviewLeg` already expects or extend it minimally): minimal valid P1-only `site-review.json` (`result:'pass'`, `p1.entries` one per `menu-open`/`header` tuple the leg asserts, `evidence:[]`) matching the landed `site-review.schema.json`; `replayChainReviewLeg` backfills the rest.
2. `run-fixture-network.ts`:
   - `CHAIN_REVIEW_FIXTURES` = the `review/` dir; step `chain-network-variety-review` becomes `run:{mode:'fixture', paths:['review/negative','review/accept','site-packages/site-2-repair']}` (path spelling per committed test).
   - `replayChainReviewLeg` drops the `review.p2` rebind loop; gains a review-scoped path resolver.
   - `chainRecordingsAbsent` stops gating the variety stage (s1 gating stays).
   - `execRenderedReview` drops `p2`/`REGIONS` writes (P1-only reviews; envelope keeps synthesized `p2_coverage` the landed verify emits).
   - `execChainVarietyReview` asserts `source:'network-variety'`.
   - `recordings/s5-review-negative` + `recordings/s5-review-accept` directories delete.
3. `fixture-network/phases/chain-negative.ts`: points at the `review/negative` fixture, drops-all-`same_design` transform (`dropPlantedPairs` updated for the landed pair shape: `pair_sites` + `state` + `page_kind`), same no-request assertion.
4. `fixture-network/phases/rendered-pairs-test.ts`: extend past payload comparison into `verifyRenderedReview` — P1-only reviews + findings marking site-5/site-6 same-design → `homepage-design-blocked.json` rows for the pooled pair and no dispatchable repair units (pooled-routing proof).
5. `fixture-network/README.md`: `recordings/` bullet loses `s5-*`; step table `chain-network-variety-review` → fixture; homepage-chain section gains the `review/` bullet.
6. `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` green; `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` green (its s5-deletion/mode-fixture asserts are yours to satisfy); `bun test ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts` green.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` (committed contract — read, never edit)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`replayChainReviewLeg`, `execChainVarietyReview`, `execRenderedReview`, `chainRecordingsAbsent`, `buildSteps`)
- `fixture-network/homepage-chain/` (existing site-package trees, sitemaps — shared kinds for site-1/site-2 are home/about/contact/thank_you per the committed test)
- `fixture-network/phases/{chain-negative,rendered-pairs-test}.ts`
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (landed `VarietyPair`, `variety-findings` shape)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (landed: `mergeVarietyFindings`, pooled block)
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `run-fixture-network.ts`, `homepage-chain/review/` (new), `recordings/s5-*` (delete), `phases/chain-negative.ts`, `phases/rendered-pairs-test.ts`, `fixture-network/README.md`.
- Consumes: landed records/verify/capture; `instantiatePlantedLookalike` from U7 stays signature-compatible at runtime (no import-level dependency).
- Lands first: W1–W2 committed. Parallel with U7/U8.

## 5. Do-not, reasons and exceptions

- Do not edit committed tests (`homepage-chain-review.test.ts`, `homepage-chain-spine.test.ts`); a red assertion there returns a mismatch.
- Do not touch `record-homepage-chain.ts`, `lib/homepage-lookalike.ts`, `rendered-review-case.ts`, unit-outcome fixtures.
- Do not keep `s5-*` recordings or a fallback path to them — fixtures replace them.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read `run-fixture-network.ts` fully and the committed test; map the fixture leg.
2. Write the `review/` fixture tree.
3. Rework `replayChainReviewLeg`/`execChainVarietyReview`/`execRenderedReview`/`chainRecordingsAbsent`/`buildSteps`.
4. Update `chain-negative.ts`, `rendered-pairs-test.ts`, README; delete `recordings/s5-*`.
5. Run the three test commands.
6. Commit.

Advisory size: ~10 files + new fixture JSONs, under 50 turns.

## 7. Commands

- `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts`
- `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`
- `bun test ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts`

## 8. Done-when, evidence and report

All three commands green; fixture tree committed; s5 recordings gone; commit on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
