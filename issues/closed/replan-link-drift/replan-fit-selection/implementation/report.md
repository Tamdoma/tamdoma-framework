# Implementation report — replan-fit-selection (slot A, serial-solo)

## Head and base

- Committed head: `d456dad5a62897eae52b8fda3742d264cfefdbf8`
- AKROGON_BASE: `da9092d74c68b304232f199ec2a0f317a70ab1f8`
- Branch commits: `ba951d01b7` criterion tests, `d456dad5a6` implementation.
- Refresh history: opened on `654ed8b6` (head `8759a82f4`), rebased onto `03d6c3fa78` (head `583822dee4`, 5 upstream commits, no file overlap), rebased onto `da9092d74c` (head `d456dad5a6`, 5 upstream files in write-satellite-content scripts/tests — `verify-network.ts`, `prepare-briefs.ts`, `content-weaver-contract.ts`, `prepare-briefs.test.ts`, `verify-network.test.ts` — no overlap with this diff).

## Changed files and reasons

Product:
- `.claude/skills/_shared/scripts/site-draws.ts` — `FitPageSource = 'plan'|'recorded'`; `projectEmittedTitles(draw)` (snapshot-covered titles, then home <- business_name, then drawn titles); `plannedFitSites` (previewSiteDraws re-titled by the projection); `recordedFitPreview`; `selectFitSites(args, source)` dispatcher; `fitPageSelection` deleted so no caller can infer the source from the ledger; header comment updated.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `--pages <plan|recorded>` (default `recorded`); `boundFitInput` takes the source and calls `selectFitSites`; `--check --pages plan` certifies the prospective preview before hashing (`DILUTOR_FIT_PREVIEW_FAILED`), so it can never print OK on recorded pages.
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — same `--pages` flag (rejected for `--capture`); `boundFactsInput` takes the source; same certify-before-hash for `plan` checks.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `parityGate`/`runCheck`/`CliArgs` carry `pages`; `--pages` flag default `recorded`; build-mode parity gate hardcodes `pages:'plan'`; build output never takes the flag.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — fit gate compares the eligibility pages hash against `projectEmittedTitles(preview.sites)` unconditionally; `isPlanRecorded` branch and `drawnTitleSites` second-chance map removed; `planSites` uses `projectEmittedTitles(draw)` instead of its inline block.
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `loadSwapContext` binds `recordedFitSites` directly (swap/rebalance only run on recorded networks); `fitPageSelection`/`drawSeedHash` usage removed.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `boundFitInput(...,'plan')`.

Tests (all changes carry `Test-Change:` trailers in `d456dad5a6`):
- `test/fit-helpers.ts` — seed helpers take `pages: FitPageSource = 'plan'`.
- `test/pool-parity.test.ts` — `checkPools(pages='plan')` passes the flag; post-plan reseeds pass `'recorded'` (plus the criterion describe added at `ba951d01b7`).
- `test/dilutor-fit.test.ts`, `test/topic-facts.test.ts` — CLI wrappers append `--pages plan`; `boundFitInput(...,'plan')`.
- `test/topic-facts-snapshot.test.ts` — recorded artifact now legitimately reports `STALE pages` (old drawn-title binding); test refreezes via the real producer `--freeze --pages plan` and asserts OK.
- `test/build-pools.test.ts`, `write-satellite-content/test/readable-outbound-links-e2e.test.ts` — `--check` gets `--pages plan`.
- `write-satellite-content/test/recorded-fit-pages.test.ts` — `boundFitInput` named `'plan'`/`'recorded'`; 3d `writeEligibility(...,'recorded')`.
- `arch-plan-satellite-network/test/network-plan.test.ts` — 4 tests that mutate pools/personas after setup reseed `writeAllEligible` (plan source) before `runPlan` so the new gate sees bound evidence.
- `arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json` — eligibility/topic-facts hashes updated: binding now hashes emitted-title pages (product change).
- `workspaces/seo/satellite-network/test/run-fixture-network.ts` + `.test.ts` — `execDilutorFit`/`execTopicFacts(ctx, pages='plan')` thread `--pages`; `execPoolBuild` check passes `--pages plan`; post-plan refits name `'recorded'`.

Docs:
- `arch-discover-providers/SKILL.md` — research steps pass `--pages plan`; refresh path keeps the default; subroutine table and checklist updated.
- `subroutines/finalize/{dilutor-fit,topic-facts,build-pools-file}.md` — caller-stated page-source note under Procedure.
- `kit/quickref.md` — preflight command carries `--pages plan` (refresh drops it).
- `arch-plan-satellite-network/SKILL.md` — cycle-free replan gate expects emitted-title binding; replan research freezes under `--pages plan`.
- `workspaces/seo/satellite-network/runbook.md` — Rework preamble: provider/pool changes rerun finalize under `--pages plan` before re-entering `network-plan`.

## Proofs and commands

Done-criterion proofs (`implementation/check-*`, `capture-*` under the leaf):
- `check-impl-rebase-criterion-1794151877829-742418.log` — `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'replan-fit-selection'` on `d456dad5a6`: **5/5 pass** (~2s wall). Earlier green on `583822dee4`: `check-impl-final-criterion-1794151826727-701236.log`.
- Red-first evidence (planning): `check-plan-tests-red-*.log` — all 5 fail `unknown argument --pages` (exit 2) before product code.
- Deliberate break (planning): `check-plan-deliberate-break-1794148652458-2152110.log` — stubs accepting `--pages` while keeping recorded selection made T1/T2/T4 go false-green; reverted.
- `check-impl-final-suites-1794151818291-547898.log` — per-directory suite runs on `583822dee4`: arch-discover-providers 107/107, write-satellite-content 760/760, arch-plan-satellite-network 229/229, satellite-network 193/193. Wall times ~5s/17s/44s/166s.
- `check-impl-final-typecheck-1794151824493-698975.log` — `bun run hooks:typecheck`: exit 0.
- Intermediate fix rounds: `check-impl-poolparity-*`, `check-impl-suites-*`, `check-impl-fix{1..6}-*`, `check-impl-fix-all-*` — iterative suite runs while binding strictness fallout was repaired.
- `akrogon verify` on `d456dad5a6`: **green** (runs `cheap`: install + `akrogon guard own-modules` + `bun run framework:verify:cheap`, which includes `test:satellite-fixture-network`).

## Base reds filed (no cause in this diff)

- `Tamdoma/tamdoma-framework#577` — 7 v2 blueprint tests fail only inside the four-directory combined `bun test` run; identical 10-fail/3-error profile reproduced on detached base `03d6c3fa78` and on head `583822dee4`; every failing file passes standalone. Suspected cross-file blueprint/spec-root state pollution.
- `Tamdoma/tamdoma-framework#578` — `operator-invariants.ts` `loadSchema` resolves `.claude/schemas/operator-invariant.schema.yaml` against test CWD; three "Unhandled error between tests" ENOENT blocks whenever a pool-parity fixture's chdir precedes module load. Reproduced on base and head.
- One extra `satellite-network` directory-run failure appeared once (`impl-suites2` log), then green on two reruns — flaky instance of the same interference; covered by #577.

## Known limitations

- Fresh unrecorded network: the projected home title can differ from a legacy pre-leaf fit bound on drawn titles → `STALE pages` at the gate; remedy is the existing producer refit (`--freeze --pages plan`), demonstrated by `topic-facts-snapshot.test.ts`.
- `pagesHash` still covers `site.sitemap.pages` only (appended `new_article` pages excluded — unchanged).
- `--pages plan` on an open update cycle is legal but not a brief case (the fit gate skips update runs).
- `--capture` takes no page source; `network-plan` build output never carries the flag.

## Unverified criteria

None. All six done criteria are proven by the green criterion suite above; criterion 3's `boundFactsInput` equality is asserted inside T3.

## check.fix round 1 (2026-11-08) — B's F1

B handed one Fix: criterion 1's divergent-page facts leg had no discriminating proof (`review-B.md` §F1).

- Repair commit: `a07790a649` — `test(replan-fit-selection): F1 — divergent-page facts binding under plan selection`. `pool-parity.test.ts` criterion 1+5 gains: `checkPoolsPages('plan')` → `STALE pages` with a current prospective fit and recorded-bound facts; `topic-facts --preview/--freeze/--check --pages plan` over a seeded capture and supplied judgments; frozen `binding.pages_sha256` asserted equal to the prospective fit binding; frozen `pages` entries asserted equal to the preview's projected topic pages (final titles); `checkPoolsPages('plan')` then accepts. Two `boundFactsInput` calls now name `'recorded'`. `Test-Change:` trailer cites the check-issue missing-case exception.
- Deliberate break shown red before the test commit: `topic-facts.ts` `main` hardcoded `'recorded'` (a CLI that ignores `--pages`) → `check-checkfix-f1-break-*.log` fails at 'the facts preview binds the same prospective page set as the fit' (expected `16a1a8fa…`, received `b4f20e64…` = the recorded binding). Break reverted, never committed.
- Green on the repaired head `a07790a649`: `check-checkfix-f1b-*.log` (5/5 criterion), `check-checkfix-poolparity-*.log` (arch-discover-providers suite 107/107).
- `akrogon verify` on `a07790a649`: green (base unchanged, `da9092d74c`); earlier proofs rerun under the check.fix rule — only the criterion file changed, all other suite proof stands.
- Committed head after repair: `a07790a649d2ed15c4c45eb7bf646e80a7bce5ec`; base `da9092d74c68b304232f199ec2a0f317a70ab1f8`.

## check.fix round 2 (2026-11-08) — merge-red repair

Rejected merge run `1a6761cb-350c-4fe5-a204-511162fdb4a9`, attempt `e73fdb18-d08c-4e31-9592-7eb74ddf7eb5`; failing member `bun run framework:verify` exit 1 on tested head `a07790a649d2ed15c4c45eb7bf646e80a7bce5ec`, base `da9092d74c68b304232f199ec2a0f317a70ab1f8` (`implementation/check-verify-1794152982014-1460980.log`).

- F2 (leaf-caused): `editorial-identity-e2e.fixtures.ts:253` `build-pools --check` carried no page source; the recorded default reads recorded sitemaps and halts `SITEMAP_MISSING` before `runPlan`. Reproducing command red on the rejected head: `check-checkfix-editorial-source-*.log` (exit 1, `HALT: SITEMAP_MISSING: site-1 .../03-ia/sitemap.json`). Repair commit `737a3c5c4` passes `'--pages','plan'` at the single fresh-plan check call; no other un-sourced `--check` exists in that test tree. Green rerun of the same command on the repaired head: `check-checkfix-editorial-source-green-*.log` (exit 0, 561 expects).
- F3 (unclassified): `edge-cases.test.ts` discard timeout — retried narrow command `check-checkfix-discard-retry-*.log`: **green → inconsistent**.
- F4 (unclassified): `verify-variant-parity.ts --self-test` forced-fallback refusal — retried `check-checkfix-variant-retry-*.log`: **green → inconsistent**.
- Repaired head `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`; `akrogon verify` green on it. Suite proofs on the repaired head: `check-checkfix-adp-full-*.log` (107/107), `check-checkfix-entity-suite-*.log` (51/51, full `arch-define-entity` suite under `--isolate`).
