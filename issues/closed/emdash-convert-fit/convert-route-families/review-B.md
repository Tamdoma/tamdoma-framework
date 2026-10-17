# Review B: convert-route-families

Date: 2026-10-16
Phase: check.review (initial, blind)
Base: `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`
Reviewed head: `f28d3db54195b47fd8b9086e1fd69a608fe63458`
Verdict: **fix**

Read brief, design, plan including implementation notes, implementation report, check-issue and ponytail instructions. Debate is disabled, so positions-B.md and rebuttal-B.md do not exist. No peer review was read. Worktree was clean and no product or test files were changed during review.

## Fixes

### F1: Generated offer output is mistaken for a site-owned collision

Location: `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts:368-382`.

Realistic source: run the supported write-profile CLI with `--offer-slug spring-sale` on the existing fixture plus the existing landing fixture's `src/offers` and `public/offers`, then repeat that exact command on its successful output. The first run creates the offer page and variant directory and records generated files. `offerUrlFindings` checks existence without checking conversion ownership, so the second run rejects its own generated `src/pages/spring-sale.astro` with `OFFER_URL_TAKEN`.

Consequence today: an unchanged, successfully converted offer site cannot rerun write-profile. This breaks the existing rerun contract (`write-profile.test.ts`, “rerunning on converted output succeeds (F9)”) when combined with the supported offer option. The new collision check must distinguish recorded, unchanged converter output from site-owned pages/directories, while retaining refusal for genuine collisions and edited generated files.

Evidence: `check review-b-live-probes-current: 0 implementation/check-review-b-live-probes-current-1792144844417-3827026.log` (read back with akrogon log). Product results: first run exit 0; identical second run exit 1, `CONVERT_UNFIT`, `OFFER_URL_TAKEN src/pages/spring-sale.astro`. Add a regression at the real CLI boundary showing red before and green after the repair.

### F2: Root and collection entry routes have no dropped-behaviour fit check

Locations: `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts:97-102,294`; `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:46-53,780-807`.

Contract: design's “Fork: fit scope” explicitly assigns this leaf the check for components or behaviour dropped from root and family `[slug]` routes. The scan only checks SSR status for converter-written routes. `readKeptRoutes` skips those routes, and the pre-existing `REPLACEMENT_PATTERNS` does not include root or family `[slug]` files. Thus neither path performs the required check.

Realistic source and trace: a site author mounts a route-local CartDrawer on a templated location route. This is the same cart integration already represented by `test/negative/write-profile/REPLACED_FILE_EXTRA/files/src/components/CartDrawer.astro`, but mounted on the family route rather than the layout. The review copied that existing component into the fixture and imported/rendered it in the existing `locations/[slug].astro`. The location template contains only hero, body and FAQ sections, so the drawer has no equivalent in the seed or replacement route. write-profile exited 0 and the written family route contained no CartDrawer. No import or fit finding stopped the loss.

Consequence today: conversion silently removes route-local functionality outside the composition map. This is the precise dropped-behaviour outcome the locked design requires this leaf to refuse. Add the root/family check using composition-backed components as the allowed surface, and retain normal fixture conversion. Prove refusal before writes for extra behaviour at both owned entry-route surfaces.

Evidence: `check review-b-live-probes-current: 0 implementation/check-review-b-live-probes-current-1792144844417-3827026.log` reports family conversion exit 0 and `cartDrawerRetained:false`. `check review-b-fixtures: 0 implementation/check-review-b-fixtures-1792144802820-3810266.log` shows the fixed replacement list, existing CartDrawer fixture and the location composition. `check review-b-replaced: 0 implementation/check-review-b-replaced-1792144793396-3801075.log` shows the replacement check and the real location route. All logs were read back.

### F3: Criterion 9 is represented by a prohibited prose test

Location: `.claude/skills/dev-build-emdash/test/write-profile.test.ts:768-774`.

Source: the added “route-families convert doc describes classification and findings” test runs in the reported write-profile checks. It requires the word `prerender` and finding-code substrings in Markdown. It would accept a list of those tokens without classification rules or fixes, and it mechanically constrains prose instead of judging criterion 9's documentation outcome. The check-issue instructions explicitly reject tests of prose wording, and the supplied AGENTS.md reserves content quality judgment for an agent.

Required correction: remove the prose-word assertion/test and record human/agent inspection of the classification description and finding fixes. Diagnostic codes may remain covered through runtime findings. This changes a test expectation and therefore belongs to A under the repair split, rather than a new B reproduction test.

Evidence: `check review-b-detail: 0 implementation/check-review-b-detail-1792144768061-3760279.log` includes the added test; current green execution is in `check wp-route-families: 0 implementation/check-wp-route-families-1792144441535-3647171.log`. Both logs were read back.

## Verification and documentation

Required checks have current green evidence on the reviewed head. No test/helper/fixture changes follow those reported runs. No planned test command was disabled or narrowed by a runner/config change. Reused the evidence rather than rerunning the full checks without a new cause:

| Evidence | Result |
| --- | --- |
| `check wp-route-families: 0 implementation/check-wp-route-families-1792144441535-3647171.log` | 9 route-family tests pass |
| `check bs-route-families: 0 implementation/check-bs-route-families-1792144451121-3651331.log` | SSR seed case and blog case pass |
| `check wp-full: 0 implementation/check-wp-full-1792144533433-3655877.log` | 42 pass |
| `check bs-full: 0 implementation/check-bs-full-1792144590931-3661371.log` | 16 pass |
| `check export-test: 0 implementation/check-export-test-1792144480774-3653049.log` | 1 real export test passes |
| `check fl-cf-full: 0 implementation/check-fl-cf-full-1792144674562-3666171.log` | 5 fill-local/fit tests pass |
| `akrogon verify`, `implementation/check-cheap-1792144713231-3685940.log` | reported `verify cheap: 0`; kept log read back |

All above logs were read back with `akrogon log`. Base-first regression evidence was also read back from `check wp-route-families: 1 implementation/check-wp-route-families-1792143120509-3514917.log`: the old converter writes `src/pages/shop/[slug].astro`, contradicting criterion 1.

The supplemental CLI probe log is green because it records observed product outcomes, including the failing rerun. It does not replace required checks. Initial probe `implementation/check-review-b-live-probes-1792144820557-3814468.log` lacked explicit child env propagation and reached only ENV_MISSING; it proves neither defect. The corrected probe passes the test registry env names explicitly to the child. Dependency setup ran first under the configured install lock. Fixture copies were deleted in finally blocks. No live service, credentials, operator action or grant was needed.

Opened `docs/reference-index.md`, the affected `subroutines/convert.md`, the existing fit collector and affected conversion consumers. The doc adds the classification and six finding/fix rows plus the staging backstop. No AREA.md file changed, so no changed-area pointer listing applies.

Criteria 1–8 have current positive/negative CLI evidence, but the extra route-behaviour contract is missing (F2), and existing rerun behaviour regresses (F1). Criterion 9 was manually inspected instead of accepting its token test as sufficient evidence (F3). The scan/seed reuse is consistent on the current fixture; the report accurately discloses export's seed-based implementation rather than the plan note's proposed rescan.

## Test-Change trailers

Inspected all trailers in `251f9e4e9..HEAD` and the installed akrogon `src/test-files.ts` rule. Paths beneath `test/` are test paths. No old test or fixture deletion was hidden by a path outside that rule.

| Commit | Trailer path and cited reason | Judgment |
| --- | --- | --- |
| `53a6a57b0` | `test/write-profile.test.ts`: adds criteria 1–9 cases | New cases need no source. Runtime cases are relevant; prose case is F3. |
| `53a6a57b0` | `test/build-seed.test.ts`: SSR seed proof and missing composition-maps argument | New proof is relevant; helper repair follows the actual write-profile required input. |
| `53a6a57b0` | `test/negative/write-profile/`: seven overlays | New fixtures for the brief's scenarios. |
| `53a6a57b0` | `test/preload/ssr-family-as-collection.ts`: break classification | Deliberately mocks classification, not the staging guard under test, as criterion 8 requires. |
| `f28d3db54` | `test/write-profile.test.ts`: replace dropped record expectation with scan verdict | Plan implementation notes remove the new record; no established regression expectation was weakened. |
| `f28d3db54` | `test/preload/ssr-family-as-collection.ts`: snapshot scan before mocking | Actual recursion error cited; preserves the intended guard proof. |
| `f28d3db54` | `test/build-seed.test.ts`: add matching blog route | Brief criterion 3 requires a route for a template. Original seed assertions remain. |
| `f28d3db54` | `test/export.test.ts`: composition-maps CLI argument | Actual required write-profile input since convert-fit-check. |
| `f28d3db54` | `test/fill-local.test.ts`: composition-maps on both calls | Same required CLI input; original assertions remain. |

Trailer paths in the table are relative to `.claude/skills/dev-build-emdash/`; the commits carry the full exact paths. Trailer inventory evidence: `check review-b-context: 0 implementation/check-review-b-context-1792144752089-3735902.log`, read back.

## Nits and operator actions

No deferred Nits. No operator actions. No lesson lines removed by this diff. No reusable Nit lesson is needed for this fix verdict.


## 2026-10-16 check.repair

Input head: `f28d3db54195b47fd8b9086e1fd69a608fe63458`.
Repaired head: `ee398f463`.
Read both initial reviews. A Fix 1 duplicates B-F1. No locked decision or live authorization changed. No operator action is open.

### Repairs

- **B-F1 / A Fix 1:** reproduction commit `76c07e985`, product fix `583008c69`. The collision check exempts the recorded offer page and a directory containing only recorded expected offer files. Site-owned page/directory collisions remain findings; generated-file drift remains checked by the collector. The reproduction uses the supported CLI on the existing fixture plus existing landing offer content and verifies the identical rerun succeeds and subsequent edited generated output is refused.
- **A Fix 2:** reproduction commit `9f5cf7698`, product fix `3ddfc5f9c`. Recorded page routes now keep the data-import exemption after adaptation. write-profile carries the prior validated ownership ledger forward when a rerun leaves an adapted route unchanged. An initial green attempt caught that second cause: rebuilding the ledger only from this run's writes lost ownership on the next run. The repair addresses both causes. The same test verifies a clean rerun preserves the route bytes, then rejects an edit as generated-file drift. This is the first repair round for this finding, not a repeated review finding.
- **B-F2:** reproduction commit `a805293e2`, product fix `ee398f463`. Reused the existing replaced-file import checker for the classification's root and collection routes. Composition processing now records the allowed entry components by collection, preserving ordinary composition-backed route content while refusing route-local imports the replacement drops. One regression test exercises both root and family entry paths and proves refusal before product writes. Added only the required dated plan implementation note for the design's already-required step missing from the original plan.

### Red-before / green-after evidence

Every log below was read back with `akrogon log`. Each behavior fix has a separate reproduction commit and product commit. All changed existing test files carry a `Test-Change` trailer naming their finding and realistic CLI/content source. No existing test expectations were changed by B.

| Finding | Before | After |
| --- | --- | --- |
| B-F1 / A Fix 1 | `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792145010142-3875974.log` | `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792145024174-3877332.log` |
| A Fix 2 | `check repair-b-a2-red: 1 implementation/check-repair-b-a2-red-1792145039530-3878527.log` | `check repair-b-a2-green-current: 0 implementation/check-repair-b-a2-green-current-1792145099378-3881836.log` |
| B-F2 | `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1792145085855-3880898.log` | `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1792145125678-3883987.log` |

Commands use `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` with respective filters `repair B-F1 reruns`, `repair A-F2 reruns`, and `repair B-F2 refuses route-local`. The superseded A Fix 2 attempt is `check repair-b-a2-green: 1 implementation/check-repair-b-a2-green-1792145055336-3879568.log`; it exposed ownership loss after the successful second conversion and prompted the ledger correction. It is not green evidence.

### Handed to A

- **B-F3:** remove/correct the prose-word documentation test at `write-profile.test.ts` and record manual review of criterion 9. This is a correction of an existing test expectation, explicitly reserved for A by check-issue's repair split. No product-code dependency blocks this correction.

### Scope and cleanup

No peer Nits were expanded into cleanup. No new test machinery, settings, dependencies or permanent helpers were added. Regression fixtures use the existing tracked scratch cleanup. No live service mutations or credentials were needed. Product changes stay in the named worktree; this report and the implementation note stay under the authoritative leaf. No reusable Nit remains held by B.


### Validation on repaired head ee398f4634a0702b9a6e48fd0900190313c1fd10

All changed-input proofs were rerun after the final product and test changes. The four commands below each ran configured dependency setup under the install lock before their test command. Existing planned proofs written by A pass on B's repaired head, independently of B's new reproduction tests.

| Command | Kept result |
| --- | --- |
| `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` | `check repair-b-wp-full: 0 implementation/check-repair-b-wp-full-1792145211828-3885717.log` — 45 pass, including all original route-family cases and three new regressions |
| `bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` | `check repair-b-bs-full: 0 implementation/check-repair-b-bs-full-1792145212828-3885718.log` — 16 pass |
| `bun test ./.claude/skills/dev-build-emdash/test/fill-local.test.ts ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` | `check repair-b-fl-cf-full: 0 implementation/check-repair-b-fl-cf-full-1792145239424-3885716.log` — 5 pass |
| `bun test ./.claude/skills/dev-build-emdash/test/export.test.ts` | `check repair-b-export-full: 0 implementation/check-repair-b-export-full-1792145183717-3885719.log` — 1 pass |
| `akrogon verify` | `verify cheap: 0 implementation/check-cheap-1792145208264-3890155.log`; `verify leaf ee398f4634a0702b9a6e48fd0900190313c1fd10: green` |

All cited test/check logs were read back with `akrogon log`. Total conversion tests: 67 pass. The full check set ran only through `akrogon verify`; no merge checks ran. `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792145179189-3890302.log` confirms separate commits/trailers, a clean worktree and no whitespace errors. `check repair-b-saved-state: 0 implementation/check-repair-b-saved-state-1792145255204-3902081.log` confirms the final committed head and clean worktree.

Remaining work is B-F3 only, assigned to A under the test-expectation exception. Product repairs and planned runtime proofs are complete.


## 2026-10-16 check.review after check.fix round 1

Verdict: **ready**.
Base: `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`.
Initial reviewed head: `f28d3db54195b47fd8b9086e1fd69a608fe63458`.
B repair handoff head: `ee398f4634a0702b9a6e48fd0900190313c1fd10`.
Reviewed head: `9a683dcc010270dba18cf4584492c503283609f2`.

Read the skill, ponytail reference, brief, design, plan and implementation report from disk for this phase. The report records no branch refresh or rebase, and A's repair is the single direct successor to B's handed-off head. No range-diff is needed. Reviewed A's `ee398f463..9a683dcc0` repair diff: exactly eight lines deleting the prose-token documentation test. No product code, other runtime assertion, fixture, helper, runner configuration or dependency changed in A's pass.

### Earlier findings

- **B-F1 / A Fix 1:** resolved by the recorded offer-ownership repair. A's diff leaves it intact; the current full write-profile run passes the offer rerun and edited-output regression.
- **A Fix 2:** resolved by preserving recorded-route import exemptions and the ownership ledger. The current full run passes the adapted-route rerun and edited-output regression.
- **B-F2:** resolved by the existing replacement checker covering root and collection entry routes with composition-backed component allowances. The current full run passes both entry-path refusal cases.
- **B-F3:** resolved by `9a683dcc0`. The deleted test only checked Markdown tokens, as the finding identified. Criterion 9 is now recorded by agent inspection in the implementation report. Independently reopened convert.md's classification paragraph, six finding/fix rows and SSR_WRITE_REFUSED paragraph. They cover the required documentation outcome. No documented behavior changed during A's repair. No AREA.md changed.

No new defect was introduced by the repair. No outstanding Fix, held Nit or operator action remains. No reusable Nit needs a lesson entry. No code was changed or committed during this review.

### Evidence and test-change judgment

- `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792145424537-3916809.log`: clean worktree, full repaired head, exact deletion and A's commit/trailer. Read back with akrogon log.
- `check wp-full-after-f3: 0 implementation/check-wp-full-after-f3-1792145360209-3904776.log`: 44 runtime tests pass after the latest test-file change, including all three new product regressions. Read back with akrogon log.
- `akrogon verify` on `9a683dcc0`: current required cheap-check log `implementation/check-cheap-1792145399823-3909779.log` is green per A's recorded result and was read back with akrogon log. No required check failed, no planned runtime test was skipped or disabled, and no later test/helper/fixture change invalidates this evidence.
- Retain B's prior green build-seed, fill-local/fit and export evidence from the dated repair section: A's deletion changes none of those tests or their inputs. No redundant rerun was needed.

The only added `Test-Change:` trailer is `Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts review B-F3: delete prose-wording assertion; content judgment belongs to an agent, not a token check`. The path matches the installed test-file rule. Its source is the explicit B-F3 finding and the governing requirement to judge prose quality rather than its words. The deletion removes no runtime regression protection and preserves criterion 9 through direct inspection. The earlier trailer inventory and B repair trailers remain accepted.


## 2026-10-16 merge, solo attempt b7ac86f1-79cf-4ac1-ac85-d69ecf6ddc24

Prior reviewed head: `9a683dcc010270dba18cf4584492c503283609f2`.
Old base: `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`.
Fetched rebase target: `2a43edc3a7336485f8dc169e6d939fa230086cba` (origin/main).
Resolved head: `9bc74b0bb8e33d2d371a2f15feef4e76578563c5`.

Rebased the clean solo worktree. Preserved main's project block-map validation, registry-role fork detection and offer-page/offer-prefix handling while integrating this leaf's route scan and composition-backed entry-component allowances. The composition visitor now receives both the original page (for offer detection) and its collection (for replaced-entry allowances). The append conflict in write-profile.test.ts retained main's role-fork and malformed-row tests plus this leaf's offer-rerun regression. No test expectation was changed. No index conflict occurred.

Range comparison: `git range-diff 251f9e4e9411278f1e5c9fdd49d32fa866ed7277..9a683dcc010270dba18cf4584492c503283609f2 2a43edc3a7336485f8dc169e6d939fa230086cba..9bc74b0bb8e33d2d371a2f15feef4e76578563c5`.
Kept evidence: `check merge-b-range-diff: 0 implementation/check-merge-b-range-diff-1792145532453-3925668.log`; includes the exact changed patches, clean status and whitespace check. Re-removal helper: `check merge-b-retired-lessons: 0 implementation/check-merge-b-retired-lessons-1792145532576-3925777.log` reports `none`, so no lesson-removal commit is needed.


Merge verification: `akrogon verify --attempt b7ac86f1-79cf-4ac1-ac85-d69ecf6ddc24` completed green on `9bc74b0bb8e33d2d371a2f15feef4e76578563c5`. Receipt output: `verify verify: 0 implementation/check-verify-1792145846450-3926406.log`; `verify merge 9bc74b0bb8e33d2d371a2f15feef4e76578563c5: green`. The full configured merge check ran, covering cheap checks through merge_covers. Read the kept log back with akrogon log. No advisory or required command failed. Conflict range-diff and retired-lesson logs were also read back.

Gathered completion-owner context from `emdash-convert-fit/ISSUE.md` and all four leaf briefs (fit check, route families, project block rows, header parity), using `check merge-b-owner-briefs: 0 implementation/check-merge-b-owner-briefs-1792145561810-3928757.log`. The owner has an ISSUE.md rather than a root brief.md; the initial filename probe found no root brief, then the actual owner index and leaf briefs were read.
