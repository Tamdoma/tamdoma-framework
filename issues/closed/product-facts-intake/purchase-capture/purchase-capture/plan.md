# Plan: purchase-capture

Debate is off (`debate: "no"` in state.yaml): this synthesis works directly from brief.md and design.md.

## Decisions

- **D1 Host script: extend `capture-website.ts`, no new file.** The case shares the driver's seed → prep → batch-lane create → slot sessions → sync → record chain verbatim; only the seed sources, handoff inputs, workspace target and post-sync steps differ. Per-case `WorkspaceTarget` and product flags keep existing cases byte-identical.
- **D2 Fixture: 3 products + 1 category page, store `granite-run-supply`, `business_type: ECOMMERCE`, `business_scope: ECOMMERCE`, `has_ecommerce: true`.** Each record covers one fact shape the consumer proves: `pantry-pack` known `sale_quantity` ("case of 24 pouches"), `cooler-tote` known `storage_handling` ("store at 4-8 °C"), `camp-kit` known `bundle_fulfilment` ("frame ships in a second parcel"). Every record carries the full `purchase_facts` block with all three keys; the other two entries are `state: not_applicable` with a reason. Block shape: `purchase_facts: { <fact>: { state: known|not_applicable, value|reason, source? } }` inside each record's frontmatter.
- **D3 Record location.** Product records are the blueprint's per-product files under `business/products/` = `catalog-overview.md` plus `sample-products/<slug>.md` (blueprint `ecommerce-website.md:608-613`). `catalog-overview.md` lists the products and is the "product inventory file" criterion 5 names.
- **D4 Review stage: real `write-review-copy` route `website` on `blueprint: ecommerce-website`, same pattern as capture-local S6.** `check-review-edit.ts` lane `website` scans `**/*.md` and is page-type agnostic, so product pages need no check change. No `test-verify` session: `check-writing-pages.ts` is local-business shaped; the brief asks only for website copy review.
- **D5 New flags on `capture-website.ts`, rejected for every other case:** `--records <name>` (seed `ecommerce/records/<name>/` as `products/` instead of `business/products/`), `--prep-only` (run ends after prep; no batch-lane), `--page-variant <name>` (replace written pages from `ecommerce/pages/<name>/` before the review record), `--fixture <name>` (resolve fixture dir `ecommerce/<name>/` for the gate; default `ecommerce`). `--prep-only` + `--page-variant` is rejected. The ecommerce case always runs alone (no `+` chaining).
- **D6 Pre-launch gate `checkEcommerceFixture` runs before `createReplayConsumer`.** Missing `products/catalog-overview.md` (or IA, meta-mapping, wireframes, business) fails with `CaptureError` naming the file, before any launch (criterion 5). `--records` and `--page-variant` dirs are asserted at seed time, still pre-launch.
- **D7 Artifact layout.** Case dir `ecommerce/<name>/`: default `ecommerce/good/`, `--records <name>` → `ecommerce/<name>/`, `--page-variant <name>` → `ecommerce/<name>/`. Contents: `NN-<label>/` per session (argv in `session.json`, `transcript-child.jsonl`, `claude-result.json` cost/modelUsage, `return.txt`, `handoff.json`, hook captures), `scripts.json`, `artifacts/workspaces/website/` (unit specs, manifest, pages, logs, handoffs), `artifacts/business/` (product records incl. variants), `meta.json` (`wall_ms`, `total_cost_usd`, `model_usage`, `expected_child`, `tier_check` per session), full runs also `review/{before,after,before.json,log.md,check.json,diff.txt,planted-page.json}` and `verdict.md`.
- **D8 `verdict.md` is written by the driver deterministically**: `git rev-parse HEAD`, ISO date, capture command, and per product page which of `sale_quantity`, `storage_handling`, `bundle_fulfilment` appear in the page body before `<!-- METADATA -->` (whitespace-normalized containment of each record's `value`; `not_applicable` rows are listed as such). Honest report, no expectation — this leaf proves machinery, not fact propagation.
- **D9 Shared-code changes.** `SessionOutcome` gains `tier` (the `checkChildTier` result); `writeMeta` rows gain `model_usage` + `tier_check`. `runSession`/`runSlots`/`prepHandoff`/`writeRecording`/`runCase` take per-case options (target, blueprint, label prefix, `recordBusiness` flag). `capture-review.ts` exports `LaneConfig` and `reviewHandoff(lane: LaneConfig, consumer, laneName, handoffRel)`; the existing call sites pass `LANE_CONFIG[laneName]`. `capture-local.ts` and `capture-failure-layouts.test.ts` signatures stay source-compatible (all new params optional). `REPLAY_TEST_RELS` gains `.claude/hooks/tests/capture-ecommerce.test.ts`.
- **D10 Commit order.** (1) plan + tests; (2) script changes + fixture inputs (incl. `ecommerce/broken/`, `records/`, `pages/`) — must land before any live run since `createReplayConsumer` archives HEAD; (3) committed recordings `ecommerce/{good,missing-record,missing-fact,omit-fact}/`; (4) README.
- **D11 Case dir naming reuses the variant token.** `ecommerce/omit-fact/` is both the page-variant name and its recording dir; `records/missing-record/` likewise. No synthetic case names.

## Open-for-the-plan answers

- **Which capture script hosts the case:** `capture-website.ts` (D1).
- **Fixture product count:** 3 products, 1 category page (D2).

## Read-first paths

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — host driver, all extension points named above.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `runSession`, `recordSession`, `SessionOutcome`, `REPLAY_TEST_RELS`, `finishEvidenceRun`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts` — S6 review pattern (record → session → after → log → check → diff) the ecommerce review mirrors.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` — `LaneConfig`, `reviewHandoff`, `pinLabel`.
- `.claude/workflow/scripts/lib/phase-capture.ts` — `CaptureTarget`, `record`/`restore`, `writeSpecRoots`, `writeWorkspaceState`, `blueprintPhases`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — wireframe `template-type` keys IA `TYPE` (Step 2.6); ecommerce spec template at :558-611; `PRODUCT` → `product-page` at :689.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — review lane inputs; `writer_brief_path` from blueprint phase inputs.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — phase list (`content-writing-prep`/:36, `content-writing`/:39, `content-writing-review`/:50-55 with `writer_brief_path`), products folder layout :608-613.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/` — fixture shape to mirror (business/, inputs/{ia,wireframes,meta-mapping,writer-objective}, README).
- `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` — recording layout and replay conventions.
- `learnings/LESSONS.md` — fixture-pins-need-process.binding lesson noted; all new tests are in-process pure or recording-file reads, unaffected.

## Needed interfaces (names the implementation must export)

`capture-website.ts`:

```ts
export const ECOM_TARGET: WorkspaceTarget            // {workspace: 'website', blueprint: 'ecommerce-website'}
export const ECOM_PROJECT = 'granite-run-supply'
export const ECOM_PRODUCTS_REL = BUSINESS_REL + '/products'          // .spec/shared/business/products
export const ECOM_CONTENT_REL = WS_REL + '/deliverables/writing/pages/' + ECOM_PROJECT
export const ECOMMERCE_ROOT: string                  // fixtures/client-voice-spine/ecommerce
export function checkEcommerceFixture(dir: string): void             // fail() names each missing required file
export function copyEcommerceRecords(consumerRoot: string, variantDir: string): void // replace ECOM_PRODUCTS_REL with variantDir contents
export function applyEcommercePageVariant(consumerRoot: string, variantDir: string): string[] // overwrite matching basenames under ECOM_CONTENT_REL; returns written rels
```

`capture-review.ts`: `export interface LaneConfig` (already defined, add `export`) and `export function reviewHandoff(lane: LaneConfig, consumer: string, laneName: ReviewLane, handoffRel: string): JsonObject`.

`capture-shared.ts`: `SessionOutcome` gains `tier: TierCheck`.

`replay.ts`: `export const ecommerceRoot: string` + `export const ecommerceCaseDir = (caseName: string) => path.join(ecommerceRoot, caseName)`.

`client-voice-spine/ecommerce/` tree: `README.md`, `business/{business/info.md,brand/voice.md,products/catalog-overview.md,products/sample-products/{pantry-pack,cooler-tote,camp-kit}.md,voc/research.md}`, `inputs/{ia/ia.md,meta-mapping.md,writer-objective.md,wireframes/{category.md,product.md}}`, `records/{missing-record,missing-fact}/` (complete `products/` trees), `pages/omit-fact/pantry-pack.md`, `broken/` (`business/products/` without `catalog-overview.md`).

## Implementation notes

- 2026-10-18: Cherry-pick order inside wave 1 is U3 (fixture) → U2 (capture-review + replay exports) → U1 (capture-website driver), since U1 imports U2's `LaneConfig`/`reviewHandoff` signature. Worker worktrees need `flock $(git rev-parse --git-path akrogon-install.lock) sh -c 'bun install --frozen-lockfile --backend=copyfile'` before any bun run (worktrees ship no node_modules).
- 2026-10-18: Live-run units run inside their own detached worktrees at the committed lane HEAD (createReplayConsumer archives HEAD); each commits only its own `ecommerce/<case>/` recording dir.
- 2026-10-18: `capture-local.ts`'s only change is the `reviewHandoff` call site (moved to U2 with the signature); `runSlots`/`runSession`/`writeRecording` new params are all optional, so existing call sites compile unchanged.

## Checklist by wave

### Wave 0 (this seat, at plan commit)
- [x] `.claude/hooks/tests/capture-ecommerce.test.ts` — new file, committed red on this branch before product code (d6e2bd7).

### Wave 1
- **U1** `capture-website.ts` ecommerce case + flags + gate + verdict writer; `capture-shared.ts` `SessionOutcome.tier` + `REPLAY_TEST_RELS`; driver header usage/doc comment. Owns: the two script files.
- **U2** `capture-review.ts` `LaneConfig`/`LANE_CONFIG` export + `reviewHandoff(lane, …)` signature + call-site updates (own `runLane`, `capture-local.ts` S6); `replay.ts` `ecommerceRoot`/`ecommerceCaseDir`. Owns: three files.
- **U3** `ecommerce/` fixture inputs: `README.md`, `business/`, `inputs/`, `records/missing-record/`, `records/missing-fact/`, `pages/omit-fact/`, `broken/` (full fixture minus `products/catalog-overview.md`). Owns: `ecommerce/{README.md,business,inputs,records,pages,broken}`.

All three share wave 1 (disjoint owned paths, no shared test resource).

### Wave 2
- **U4** Live runs + recordings: `ecommerce` (good) and `--fixture broken` (expected pre-launch failure, report only). Owns `ecommerce/good/`.
- **U5** Live runs: `--records missing-record --prep-only` and `--records missing-fact --prep-only`. Owns `ecommerce/missing-record/` + `ecommerce/missing-fact/`.
- **U6** Live run: `--page-variant omit-fact`. Owns `ecommerce/omit-fact/` + `ecommerce/README.md` recapture block update if drifted.

Prerequisite: wave 1 committed (HEAD archive). Wave 2 holds three units sharing no owned path and no shared test resource; they run in parallel.

## Criteria → proof

| # | Criterion | Proof | Command | Size | Rerun trigger |
|---|-----------|-------|---------|------|---------------|
| 1 | Ecommerce case runs alone; existing cases unchanged | Recorded `ecommerce/good/` exists (replay assert); existing website/local/review recordings byte-identical to main (`git status --porcelain` clean after wave 2) | `bun test ./.claude/hooks/tests/capture-ecommerce.test.ts`; live runs below | hours (live); seconds (replay) | script or fixture change |
| 2 | Run keeps records, handoffs, specs, pages before/after review, review log, argv, transcript, tier, cost | Replay asserts `ecommerce/good/` layout D7 | same test file | seconds | recording layout change |
| 3 | Record variant → real prep; prep-only ends after prep, artifacts kept | Replay asserts `ecommerce/missing-record/` + `ecommerce/missing-fact/`: one `01-prep` dir, no `02-*`, `artifacts/business/products/` variant | same | seconds | recording layout change |
| 4 | Planted page reaches real review | Replay asserts `ecommerce/omit-fact/review/planted-page.json` + `before/pantry-pack.md` equals variant; `0N-review` session | same | seconds | variant or recording change |
| 5 | Missing inventory file fails by name before launch | Unit test `checkEcommerceFixture('ecommerce/broken')` throws naming `catalog-overview.md`; run `--case ecommerce --fixture broken` exits ≠0 with no session dir | same + CLI | seconds | fixture gate change |
| 6 | Verdict recorded with revision/date/command + facts-per-page | Replay asserts `ecommerce/good/verdict.md` holds revision, date, command, three fact names | same | seconds | verdict writer change |

Recorded red at plan time: `check criterion-tests: 1` — `Export named 'ecommerceCaseDir' not found in module .../replay.ts` (implementation log `implementation/check-criterion-tests-1792310533799-1471081.log`); `check broken-fixture-gate: 2` — usage line, `ecommerce` not yet a case (log `implementation/check-broken-fixture-gate-1792310536168-1474755.log`).

Live-run commands (wave 2, operator-granted `claude -p` launches per readiness proofs):

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-record --prep-only
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-fact --prep-only
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --fixture broken   # expected: exit 1, error names catalog-overview.md
```

## Doc line

Affected docs: `ecommerce/README.md` (new — fixture layout, recapture commands); `capture-website.ts` header usage comment (new case + flags). No other doc is affected.

## Restart boundaries

Each `--case` invocation is one restart boundary: a failure keeps `failure-<case>-<ts>/` under the printed evidence root and leaves the committed recording untouched (fresh-run wipe happens only on success). A caller `--evidence-root` keeps that evidence; the case reruns from scratch — there is no `--from` resume for the ecommerce case.

## Known limitation

The verdict names fact presence per page but cannot prove purchase-facts routing (prep admission, spec carry, writer requirement, review fact-check) — those behaviors belong to purchase-facts, and this leaf's runs on the current product code may honestly report `absent` for a fact the writer never saw. That is the intended evidence for the sibling leaf.
