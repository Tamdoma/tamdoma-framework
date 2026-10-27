# Review A: mockup-attribute-names

Base: `92702840e` — reviewed head: `21112294f`. Blind review of the full diff (`git diff origin/main...HEAD`), plan, brief, design and report.

## Evidence

- `check mockup-attribute-refs: 0` — 6/6 planned tests green on head (base reds recorded in report).
- `check lens-connector-suite: 0` — 14/14, incl. `selection-publish` exercises of `stageImport`/`copyClosure`.
- `check cheap: 0`; `verify leaf 21112294f424c73e0fd8c80ddf98d3635e0954ba: green`.
- Live grep: no remaining `src|href|poster|action`-style copies in owned scanners; `record-mockup-bundle.ts:585` and `record-mockup-video.ts:922` keep wider media guards exactly as the design's exclusions require.
- `selectedArtifactDeps` (`files[]`) and `localAssetRefs` both now derive from the shared rule, so the staged/reviewed parity the doc comment claims still holds in result.
- `data-src` gating verified: `fileReferenceAttribute` returns `enclosingTag(...)?.element === 'video'`; `enclosingTag` lowercases the name parse; whitespace anchoring blocks `data-*`/`formaction` suffixes; srcset correctly excluded from the scalar alternation (double-map hazard) and kept in its own pass.

## Findings

### Fix

- F1 — `stage-publish-set.ts` `localAssetRefs` doc comment still reads "Mirrors review-variants.mjs localFiles()", but `localFiles` was deleted from `review-variants.mjs` in `908e90357` (2026-10-07). The real mirror is now the shared `FILE_REFERENCE_*`/`fileReferenceAttribute` rule consumed by `readMockupDependencies` (which `selectedArtifactDeps`/`files[]` uses). Realistic source: any maintainer auditing the staged-vs-reviewed parity claim — a real action on this repo — greps `localFiles` and finds nothing; the claim is unverifiable and invites re-copying the pattern, the exact drift class this leaf removes. Consequence today: dead pointer in the only doc for the function; the parity claim's named mechanism does not exist. Gap: plan.md's doc checklist declared "no doc is affected", missing this comment in an owned file. Repair: update the comment to name the shared rule (one line), e.g. "Mirrors the file-reference rule in mockup-dependencies.ts so the staged set equals the reviewed summary files[] set".

## Verdict: fix
