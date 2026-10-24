# Plan: satellite-review-pinned-modules

Synthesis, slot A, `debate: no` — planned directly from `brief.md`, `design.md` and live surfaces. No outside, model or paid call is under test; every criterion is proven by the leaf's own `bun:test`/`run-fixtures` cases on hand-built network fixtures.

## Read first

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — prep entry: `unitFor`, `requirementsFingerprint`, `CAPTURE_CONTRACT_VERSION`, resume block.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `mergeReviewFindings` (the failed-review branch that builds repairs), `GateHalt`, `verifyRenderedReview` review loop (lines ~700-760) where `siteRoot` is already in hand.
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `loadVariantModuleTable(version)`, `modulesPathFor`, `VARIANT_SLOTS`, the existing `VARIANT_ASSIGNMENT_INVALID` wording the new halt mirrors.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:153` — `resolveRendererVersion({ siteRoot, siteId })`, the exact call `apply-review-repair.ts:200` makes.
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts` — `applyReviewRepair` resolves version+table through the two functions above; prep and gate resolve through the same pair (design's one-table rule).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — Step 3 module-id enumerations plus the findings table.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `reviewNet`, `writeReviewNetwork` (has `rendererVersion` spec option), `stageReviewNetwork`, `expectVerifyHalt` (already asserts `repairs.json` absent on halt), `evaluateAttempt` resume harness.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `requestIdFor` hashes the manifest units (a new unit field enters request identity for free); `unfinishedUnits` keys reuse on request_id.
- `.claude/skills/dev-render-satellite/renderers/1.8.7/modules.json` — the pinned table in the bug report (`hero-band` absent; latest `modules.json` ships it).
- `learnings/LESSONS.md` — reviewed; none of the listed lessons binds this leaf.

## Decisions

- **D1 — Carrier is a unit field `pinned_modules`.** Each review-manifest unit gains `pinned_modules: { renderer_version, modules: { header_nav, hero, columns, footer } }` holding the ids of that site's own pinned frozen table. Chosen because batch-lane copies manifest units verbatim into `work.items`, so the dispatch manifest stays valid with no schema work; and `requestIdFor` hashes units, so the handed table is inside request identity automatically (design's requirement). Rejected: objective text (one objective serves all sites in a batch — a per-site table needs per-unit granularity) and a per-site file (a second path to version, resolve and keep honest).

- **D2 — One resolution path.** `prepareRenderedReview` resolves each planned site once, up front: `version = await resolveRendererVersion({ siteRoot, siteId })`, `table = loadVariantModuleTable(version)`; `unitFor` drops the four listed slots into `pinned_modules`. `verifyRenderedReview` resolves lazily only for reviews with `result === 'fail'` (peers' failed reviews already halt `PEER_REVIEW_STALE`; only affected failures reach merge). Unbuilt sites fall back to `RENDERER_VERSION` — the same fallback `applyReviewRepair` inherits from `resolveRendererVersion`, preserving the one-table rule.

- **D3 — Old requests cannot resume: bump `CAPTURE_CONTRACT_VERSION` to `"4"`.** The handed contract changed, and the constant already exists exactly for "stored request under the old contract recaptures instead of resuming." The fingerprint mismatch forces recapture, a new manifest (new `request_id`) and re-dispatch of every unit — a completed old request's outcomes sit under the orphaned request id and are never reused (criterion 4A). An unchanged new-contract run still resumes (4B, existing machinery unchanged). No new fingerprint input is needed: `pinned_modules` derives deterministically from the version, and a repin always changes `build_record_hash`, which the fingerprint already hashes.

- **D4 — Gate check: direct table membership, new `GateHalt` code.** In `mergeReviewFindings`, for each failed site with `assignments.length > 0`, check every `finding.slots` entry against the site's resolved table immediately before the `bySlot`/`ASSIGNMENT_CONFLICT` scan. Membership check chosen over reusing `variant-assignment.ts` strict parse (design's open point): the strict validator needs a complete five-slot record, `site_id` and profile — a write-shaped validation for a read-time check. Direct `table[slot].includes(module)` is exact: `parseSiteReview` already rejects unknown slot names and empty ids, so every slot reaching merge is a `VariantSlot` and every proposed module a non-empty string.

- **D5 — New typed code `REVIEW_MODULE_NOT_PINNED`.** Message: `site=<siteId> slot=<slot> module=<module>: not in renderer <version> modules.json; module unavailable under the site's pinned renderer requires renderer_upgrade`. Covers site, slot, module, pinned version and the `renderer_upgrade` route name verbatim, and no repairs entry is written because the halt precedes `repairs.push`.

- **D6 — `mergeReviewFindings` stays synchronous.** New fourth parameter `pinned: ReadonlyMap<string, { version: string; table: VariantModuleTable }>`, resolved by `verifyRenderedReview`'s review loop (async resolution happens at the call site, not inside merge). Keeps the exported function's signature shape; the merge branch reads `pinned.get(siteId)` when `assignments.length > 0`.

- **D7 — Doc directs every proposal to the handed list.** `rendered-satellite-review.md` Step 3's two parenthetical module enumerations are replaced by a direction: the review item's `pinned_modules` names the compositions and is the only source for proposed ids; when nothing on the pinned list resolves the defect the reviewer proposes the module it would need, the verify gate halts `REVIEW_MODULE_NOT_PINNED` and routes the site to `renderer_upgrade`. Slot-pair and look-alike rules unchanged; findings table keeps its `slots` shape but points proposals at `pinned_modules`. No module id remains in the doc — proven by the criterion-3 test.

- **D8 — Delete `dev-render-satellite/test/review-doc-modules.test.ts`.** It requires the doc to enumerate every module of the newest root `modules.json` — a now-false expectation by design. Its negative counterpart moves into `test-audit-satellite-network/test/verify-rendered-review.test.ts` (the file already reads the doc for the rubric test).

## Interfaces

- `pinned_modules` (new, unit field on review manifests): `{ renderer_version: string, modules: { header_nav: string[], hero: string[], columns: string[], footer: string[] } }` — ids in frozen-table order.
- `mergeReviewFindings(networkId, siteIds, reviews, pinned)` — `pinned` is `Map<siteId, { version: string; table: VariantModuleTable }>`; unchanged returns.
- Halt code `REVIEW_MODULE_NOT_PINNED` on `GateHalt`, emitted only inside the `assignments.length > 0` merge branch.

## Checklist

### Wave 1 (3 units, disjoint paths, no shared fixture, no ordering)

- **U1** — `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`: import `resolveRendererVersion` + `loadVariantModuleTable`; resolve per planned site; `unitFor` emits `pinned_modules`; `CAPTURE_CONTRACT_VERSION` → `"4"` with the comment extended (D2, D3). Criterion: 1, 4.
- **U2** — `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: import `resolveRendererVersion`, `loadVariantModuleTable`, `VariantModuleTable`; build the pinned map for failed reviews; `mergeReviewFindings` new `pinned` param + membership halt before `ASSIGNMENT_CONFLICT` (D4–D6). Criterion: 2.
- **U3** — `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (Step 3 + findings table per D7) and delete `.claude/skills/dev-render-satellite/test/review-doc-modules.test.ts` (D8). Criterion: 3.

Doc impact: the subroutine doc changes under U3; no other agent or human doc is affected.

## Tests committed at plan

All in the worktree; run via `akrogon run-check`, committed as `db1459d81` before any product code.

- **T1** (criterion 1, in `run-fixtures.ts`): `captureCase` 'rendered-review prep hands each site its pinned module table' — `writeReviewNetwork` with `site-1` on `rendererVersion: '1.8.7'` and `site-2` on `'1.0.0'`; after `prepareRenderedReview`, each manifest unit's `pinned_modules.renderer_version` is its own version and `pinned_modules.modules` deep-equals `loadVariantModuleTable(version)` restricted to the four slots; the emitted handoff's `work.items` carry the same field verbatim. **Red on base**: `check pinned-cases-red: 1` — `site-1 pinned_modules mismatch: undefined`.
- **T2** (criterion 2, in `run-fixtures.ts` via `expectVerifyHalt`): 'gate halts a pinned-module violation naming site slot module version and route' — `site-1` on `'1.8.7'` fails review proposing `slots: { hero: 'hero-band' }` → halts with details `['REVIEW_MODULE_NOT_PINNED', 'site-1', 'hero', 'hero-band', '1.8.7', 'renderer_upgrade']` and `repairs.json` absent (helper already asserts). **Red on base**: `verifyRenderedReview did not halt`. Guard case 'gate merges an assignment proposal inside the pinned table' (`hero-split`) is green on base and locks the unaffected path.
- **T3** (criterion 3, in `verify-rendered-review.test.ts`): 'rendered-satellite-review.md enumerates no module ids and directs proposals at pinned_modules' — reads the doc plus the union of module ids across `readdirSync(renderers/)` tables; asserts no `\b<id>\b` appears and `pinned_modules` does. **Red on base**: `check doc-enumeration-red: 1` — `doc must not enumerate module id brand-left`.
- **T4** (criterion 4, in `run-fixtures.ts`): (4A) 'rendered-review prep re-dispatches a completed request written before pinned_modules' — stage a completed request under the old contract: old-shaped `review-manifest.yaml` (no `pinned_modules`) plus `request.json` recomputing the old fingerprint (`capture_contract: '3'` over the same site-hash inputs) and `requestIdFor` of that manifest; a hand-written handoff + DONE log through `evaluateAttempt` records `complete`. `prepareRenderedReview` must emit all units again. **Red on base**: `completed pre-pin request was reused: units=0 handoffs=0`. (4B) the existing 'renders-review prep resumes on a matching fingerprint' case gains a `pinned_modules` assertion (red via the same missing field).
- **T5** (`verify-rendered-review.test.ts` updates): every existing `mergeReviewFindings` call passes a `pinned` map built from real `loadVariantModuleTable` entries; `mod-a`/`mod-b` proposals change to ids from the passed table. Signature-adaptation only; shown red by the T3 run's doc failure, not asserted independently.

## Criterion → proof map

| # | Criterion | Boundary & observation | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Prep hands each site its own pinned table | `prepareRenderedReview` writes `review-manifest.yaml` + handoffs over a two-version fixture; before: no `pinned_modules`; after: units carry the 1.8.7/1.0.0 tables. Catches: reviewer handed newest-version ids again (the #360 defect). | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only pinned` (name substring) | minutes | prep or `unitFor`/`resolveRendererVersion` change; model-facing input: emitted manifest + handoff JSON; consumer: the review worker reading `work.items` |
| 2 | Gate halts off-table proposals; in-table passes | `verifyRenderedReview` over a staged network with a failed review; before: `hero-band` merged into repairs; after: `REVIEW_MODULE_NOT_PINNED` names site/slot/module/version/`renderer_upgrade`, no `repairs.json`; `hero-split` writes the entry. Catches: #360's `VARIANT_ASSIGNMENT_INVALID` at apply time. | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only pinned` | minutes | merge/gate or table-resolution change; consumer: `apply-review-repair` reading `repairs.json` |
| 3 | Doc enumerates no ids; newest-version check gone | text of `rendered-satellite-review.md` vs union of frozen tables; before: ids enumerated + `review-doc-modules.test.ts` requires them; after: none, direction to `pinned_modules`. | `bun test .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` | seconds | doc edit, renderer release; consumer: reviewer subroutine |
| 4 | Old completed requests never reuse; new ones resume | `unit-outcomes` store + `request.json` + emitted handoffs; before: '3'-fingerprint request resumes finished; after: full re-dispatch; unchanged new run emits only unfinished. | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only pinned` plus the existing `--only resumes` case | minutes | fingerprint inputs or resume logic change; consumer: batch-lane redispatch |

No new proof machinery: `run-fixtures.ts`, `expectVerifyHalt`, `captureCase`, `writeReviewNetwork`'s `rendererVersion` option, `evaluateAttempt` and `bun test` all exist at `AKROGON_BASE`. `--only` exists at `run-fixtures.ts:144`.

`checks` command covering the leaf's surfaces at merge: `test:audit-satellite-network` (run-fixtures + bun:test dir) and `test:render-satellite` (bun test on the dev-render-satellite test dir — must pass without `review-doc-modules.test.ts`). The leaf adds no `merge_checks` obligation; `framework:verify` remains the repo-wide gate.

## Risks

- **R1** — Recorded replay fixtures (`run-satellite-*-replay.ts`, `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/`) replay old-shaped manifests and handoffs; they copy recorded artifacts, and nothing in code reads `pinned_modules` off old data — only the reviewer doc consumes it. No breakage expected; the criterion-4 test covers the live path.
- **R2** — `mergeReviewFindings` call-site updates in `verify-rendered-review.test.ts` must keep the synthetic-table discipline (real `loadVariantModuleTable` ids, never hand-copied lists), or T5 silently tests nothing.
- **R3** — `CAPTURE_CONTRACT_VERSION` "4" forces one recapture per network on first post-merge prep — intended (criterion 4A) and documented in the constant's comment.
- **R4** — A site pinned to a renderer whose `renderers/<v>` dir is absent halts `RENDERER_VERSION_UNAVAILABLE` at prep/verify; same behaviour `applyReviewRepair` already had, no new failure mode.

## Open limitations

- The gate names `renderer_upgrade` as the route but does not open that intent itself; upgrade planning stays with `satellite-upgrade-recovery` / `satellite-upgrade-seed-release` per the design's exclusions.
