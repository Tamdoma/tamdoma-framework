# Review A: anchor-visible-target — check.review

Base `7ed70ac92` (AKROGON_BASE `7ed70ac92334aa2478378b756869d587391290cf`), reviewed head `b66aaf43f`. Diff: `page-measure.mjs` (+18/−2) plus the two planned test files.

## Judgment against plan, criteria and design

- D1/D2 land verbatim: pick after `setViewport` + base navigation, `checkVisibility({checkVisibilityCSS:true})` in DOM order, `?? anchorId` fallback, existing fragment navigation and `EXPR_ANCHOR_STATE` unchanged. No id field; measured shape `{target_visible, covered_by_pinned}` intact.
- D3/D5 hold: `satellite-site-capture.ts`, `verify-rendered-review.ts`, `.d.mts` untouched; `firstHeadingId` still gates. `measurementIdentity` already hashes `page-measure.mjs`, so invalidation needs nothing new.
- D4 confirmed on the live surface: blepsis `navStr` (cdp-core.mjs:1663-1673) skips the load wait when `Page.navigate` returns no `loaderId`, so the second `navigateTab` is a same-document anchor arrival. The base navigation resolves through `waitForDocumentReady`, so the pick runs on a ready DOM at final layout.
- Exclusions respected: no waiver path, no Node-side CSS parsing, no new fields.

## Evidence

- Criterion proofs on `b66aaf43f`, all exit 0: `check-c1-anchor-visible-pick-1793225729549-5817.log`, `check-c2-first-covered-1793225746754-23572.log`, `check-c3-covered-pinned-1793225747193-23574.log`, `check-c4a-all-hidden-1793225752043-31593.log`, `check-c4b-no-h2-gate-1793225732281-11346.log`.
- Sweeps: page-measure suite 33/0 (`check-page-measure-suite-1793225874080-54715.log`), capture suite 8/0 (`check-site-capture-suite-1793225891062-144197.log`) — the failed-request attribution test still passes, so the extra base navigation does not leak requests.
- `akrogon verify` on the head: green.
- Deliberate-break evidence recorded at planning stands (TE1-TE4 reds); the test commit predates the product commit as required.

## Docs

- `.claude/skills/AREA.md` names no `page-measure`/anchor surface; no documented behavior changed. `rendered-satellite-review.md` L73 describes the `anchor` fail line by field name and stays accurate.
- No AREA.md in the diff to pointer-check.

## Findings

- N1 (Nit): `visibleId ?? anchorId` does not fall back when the first visible `h2[id]` carries `id=""` — `??` treats `""` as present and the fragment becomes `url#`, measured `{target_visible:false}` instead of the planned id's measurement. Deferred: a slug emitter never produces an empty id, the observed outcome still fails truthfully under the same shape, and `|| anchorId` vs `?? anchorId` is a one-token change. Promotion evidence: a real emitted page whose first visible `h2` has `id=""`.
- N2 (Nit): `checkVisibility({checkVisibilityCSS:true})` skips `content-visibility:auto` headings while off-screen (plan L1, accepted) — recorded here so it is not lost; same promotion evidence (a shipped page using `content-visibility` on h2).

No Fixes. Verdict: `nits`.
