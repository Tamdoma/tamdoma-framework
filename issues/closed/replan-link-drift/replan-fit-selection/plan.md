# Plan: replan-fit-selection

## Decisions

D1. `selectFitSites(args: PreviewArgs, source: FitPageSource): Promise<DrawPreview>` in `.claude/skills/_shared/scripts/site-draws.ts` is the one dispatcher: `'recorded'` returns the `recordedFitSites` wrap; `'plan'` returns `emittedTitleSites((await previewSiteDraws(args)).sites)` packaged into the same `DrawPreview`. `FitPageSource = 'plan' | 'recorded'` is exported there. `fitPageSelection` is deleted: every former caller passes an explicit source, so the ledger inference the leaf removes exists nowhere.

D2. `projectEmittedTitles(draw: SiteDrawResult): Sitemap` in `site-draws.ts` is the shared final-title projection, returning the sitemap `network-plan` writes for a successful draw: load `snapTitles` from `draw.snapshot.tree_root + '/03-ia/sitemap.json'` when present, then `display_title = snapTitles.get(slug) ?? (slug === 'home' && draw.business_name !== undefined ? draw.business_name : page.display_title)`; a draw without `sitemap` returns unchanged. Correctness: `planSites` computes exactly this over `draw.sitemap` (`snapTitles.get(page.slug) ?? (page.slug === 'home' ? personaDoc.business_name : page.display_title)`, network-plan.ts ~line 986), and `personaDoc.business_name === draw.business_name` is enforced by `PLAN_DRAW_MISMATCH` before the write, so `draw.business_name` substitutes. `planSites` replaces its inline `snapSitemap`/`snapTitles` block with `projectEmittedTitles(draw)` (appended pages are still joined by `planSites` after the retitle); `plannedFitSites` (D1) sets each preview site's `sitemap` to `projectEmittedTitles(draw)`, so the fit input, the gate's expected set and the written sitemap share one title form.

D3. `dilutor-fit.ts`, `topic-facts.ts` and `build-pools.ts` take `--pages <plan|recorded>`; absent means `recorded` (maintenance). `boundFitInput(config, outDir, ledgerPath, source)` and `boundFactsInput(..., source)` dispatch through `selectFitSites`; a failing `'plan'` preview throws `HALT: DILUTOR_FIT_PREVIEW_FAILED` inside `boundFitInput` before any mode body runs, so `--check` under `plan` never reports `OK` on recorded pages (criterion 4). `build-pools.ts` `parityGate` takes `pages: FitPageSource`; `runCheck`/`runRecordedCheck` pass the CLI choice, the `build`-mode parity call always passes `'plan'` (it only runs on unrecorded networks, which the recorded selection would halt). `factsVerdict` passes the same source to `boundFactsInput`.

D4. `network-plan.ts`'s `!updateRun` fit gate expects `projectEmittedTitles(preview.sites)` unconditionally: the `isPlanRecorded ? recordedFitSites : preview.sites` branch and the `drawnTitleSites` second-chance map are removed, leaving one home-title form per the design. The gate still runs before per-site writes, so a refused fit leaves artifacts untouched.

D5. `loadSwapContext` calls `recordedFitSites` directly instead of `fitPageSelection`: swap/rebalance only run on recorded networks, the same-site list feeds `sitemaps` and `pagesHash` unchanged, and prospective-only evidence still refuses `PLAN_FIT_STALE` through `assertFitCurrent` (criterion 2). `isPlanRecorded` stays for the `runCheck`/`runRecordedCheck` shape split and `network-plan`'s recorded-pair preservation.

D6. Docs: `arch-discover-providers/SKILL.md` and the three `finalize/*` subroutines carry the caller's source in their command blocks — `--pages plan` on the research path (initial discovery and replan research), the default on the citation-refresh path. `arch-plan-satellite-network/SKILL.md` states the gate binds the emitted-title draw on cycle-free reruns. `runbook.md` gains one sentence naming the replan order (research with `--pages plan`, then `network-plan`) after provider or pool changes; the swap/rebalance order needs no flag text since the default already binds recorded pages.

D7. Test-side seeders follow the same explicit source: `fit-helpers.ts` adds `pages: FitPageSource = 'plan'` to `previewFitInput`, `writeEligibilityOnly`, `writeEligibility`, `writeAllEligible` (fresh-plan default), and callers on recorded networks pass `'recorded'`. `execDilutorFit`/`execTopicFacts` in `run-fixture-network.ts` and `seedEligibilityWhenAbsent` in `run-satellite-live-replay.ts` pass `'plan'` (they stand in for the research step on a fresh network); `execDilutorFitAssert` passes `'recorded'`. Fresh-network `buildPoolsMain --check` calls in `pool-parity.test.ts`, `topic-facts.test.ts`, `dilutor-fit.test.ts` gain `--pages plan`; `boundFitInput` calls in `recorded-fit-pages.test.ts` and `run-fixture-network.test.ts` name their source.

## Read-first paths

- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws`, `recordedFitSites`, `fitPageSelection`, `isPlanRecorded`, snapshot retitle block (~line 1090).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — fit gate (lines ~855-900), `planSites` inline retitle (~lines 980-992), `updateRun` split (~line 692).
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `pagesHash`, `fitInput`, `staleAxis`, `assertFitCurrent`.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `boundFitInput`, `parseArgs`, `assertPreviewUsable`, `runCheck`.
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `boundFactsInput`, `factsStaleAxis`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `parityGate`, `factsVerdict`, `runCheck`, `runRecordedCheck`, `runRecordedBuild`.
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `loadSwapContext`.
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts`, `pool-parity.test.ts` (`stage`, `hostingDeps`, `buildPools`, `checkPools`), `dilutor-fit.test.ts`, `topic-facts.test.ts`, `build-pools.test.ts`.
- `.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts` (boundFitInput call sites), `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` + `.test.ts`, `.claude/workflow/scripts/run-satellite-live-replay.ts` (~line 1300).
- Docs: `.claude/skills/arch-discover-providers/SKILL.md`, `kit/quickref.md`, `subroutines/finalize/{build-pools-file,dilutor-fit,topic-facts}.md`, `.claude/skills/arch-plan-satellite-network/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md`.
- `learnings/LESSONS.md` — no matching lesson; the env-vs-module-binding lesson (2026-10-10) is irrelevant here since the source is a parameter, not env.

## Interfaces

```ts
// site-draws.ts (new)
export type FitPageSource = 'plan' | 'recorded';
export function projectEmittedTitles(draw: SiteDrawResult): Sitemap;        // snapTitles ?? home business_name ?? drawn
export function plannedFitSites(args: PreviewArgs): Promise<DrawPreview>;   // projectEmittedTitles over previewSiteDraws sites
export function recordedFitPreview(args: PreviewArgs): DrawPreview;          // existing recordedFitSites wrap
export async function selectFitSites(args: PreviewArgs, source: FitPageSource): Promise<DrawPreview>;
// deleted: fitPageSelection

// dilutor-fit.ts
boundFitInput(networkConfig, outputDir, ledgerPath, source: FitPageSource): Promise<BoundFitInput>
CLI: [--pages <plan|recorded>]   // default 'recorded'

// topic-facts.ts
boundFactsInput(networkConfig, outputDir, ledgerPath, source: FitPageSource): Promise<BoundFactsInput>
CLI: same --pages flag; --capture does not take it (not bound).

// build-pools.ts
parityGate({ ..., pages: FitPageSource })
CLI: --pages on --check; build-mode parity gate internally uses 'plan'.
```

## Waves

Every wave holds one unit: U2–U4 all consume U1's new `site-draws.ts` exports, and U7 consumes the U2 API, so no wave can hold more than one — serial-solo run, A implements the plan itself with no workers (implement-issue rule).

- **U1 — `site-draws.ts`**: `FitPageSource`, `projectEmittedTitles`, `plannedFitSites`, `recordedFitPreview`, `selectFitSites`; delete `fitPageSelection`. Owns `.claude/skills/_shared/scripts/site-draws.ts`.
- **U2 — `dilutor-fit.ts`**: `boundFitInput` source param + assert, `--pages` flag threading preview/freeze/check. Owns `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts`. Needs U1.
- **U3 — `topic-facts.ts`**: `boundFactsInput` source param + `--pages` flag. Owns `.claude/skills/arch-discover-providers/scripts/topic-facts.ts`. Needs U2 (imports `boundFitInput`).
- **U4 — `build-pools.ts`**: `parityGate` + `factsVerdict` source, `--pages` on check, build-mode `'plan'`. Owns `.claude/skills/arch-discover-providers/scripts/build-pools.ts`. Needs U1 + U3 (`boundFactsInput` signature).
- **U5 — `network-plan.ts`**: gate expected-site set = `projectEmittedTitles(preview.sites)`; drop `recordedFitSites`/`isPlanRecorded` in the gate and the `drawnTitleSites` second form; `planSites` inline retitle → `projectEmittedTitles`. Owns `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`. Needs U1.
- **U6 — `dilutor-opener.ts`**: `loadSwapContext` → `recordedFitSites`. Owns `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`. Needs U1.
- **U7 — test-side wiring**: `fit-helpers.ts` `pages` param; source arguments in `recorded-fit-pages.test.ts`, `pool-parity.test.ts` (`checkPools('plan'/'recorded')`), `topic-facts.test.ts`, `dilutor-fit.test.ts`, `build-pools.test.ts`, `run-fixture-network.ts`, `run-fixture-network.test.ts`, `run-satellite-live-replay.ts`. Needs U2–U4 APIs.
- **U8 — docs**: SKILL.md ×2, `quickref.md`, three `finalize/*` subroutine files, `runbook.md`. Independent of code.

## Doc checklist

- `.claude/skills/arch-discover-providers/SKILL.md` — `--pages plan` on research-path commands (steps 2, 7, 8), default on the refresh path.
- `.claude/skills/arch-discover-providers/kit/quickref.md` — same flag in the preflight/finalize summary.
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` — `--pages plan` in the research preflight command block, default in the refresh path.
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` — `--pages plan` in the research preview/freeze/check blocks.
- `.claude/skills/arch-discover-providers/subroutines/finalize/topic-facts.md` — same.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — gate binds the emitted-title projection on cycle-free reruns (one home-title form).
- `.claude/workspaces/seo/satellite-network/runbook.md` — one sentence naming the replan order (`--pages plan` research then `network-plan`) when providers or pools changed.

## Done-criteria → observation mapping

All proofs run through `akrogon run-check --name <label> -- <cmd>`; the runner is `bun test`, which exists at AKROGON_BASE. No new proof machinery. Size: minutes each (in-process, no model, no paid stage).

| Criterion | Test (in `pool-parity.test.ts`, describe `replan-fit-selection`) | Observes | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (+5) | `criterion 1+5` | `dilutorFitMain --preview --pages plan` output pages == post-`runPlan` written sitemap `(site_id, slug, display_title, page_kind)`; home title == persona `business_name`; `--check --pages plan` prints `OK`; `runPlan` accepts prospective-frozen, throws `PLAN_FIT_STALE` …`pages` on recorded-frozen; `buildPoolsMain --check --pages plan` prints `STALE pages` (exit 4) on recorded-only fit; post-plan default `--check` prints `OK` on the same artifact (criterion 5). Boundary: real producer CLI + real `runPlan` on the planned fixture network. | minutes | changes to `site-draws.ts`, `dilutor-fit.ts`, `network-plan.ts` gate |
| 2 | `criterion 2` | default `--preview` pages == recorded sitemap pages; `loadSwapContext(NETWORK_ID)` resolves on recorded-frozen and rejects `PLAN_FIT_STALE` on prospective-frozen; `boundFactsInput` (default) `pages_sha256` == recorded preview hash and topic pages ⊆ recorded set. Boundary: real producer CLI + `dilutor-opener`. | minutes | `dilutor-opener.ts`, `site-draws.ts`, `dilutor-fit.ts` |
| 3 | `criterion 3` | unchanged network: plan vs recorded preview share `pages_sha256` and page list; `--check --pages plan`, `topic-facts --check --pages plan`, `buildPoolsMain --check --pages plan` all print `OK`/exit 0; eligibility bytes unchanged; `boundFactsInput('plan')` == `boundFactsInput('recorded')` `pages_sha256`. | minutes | projection changes |
| 4 | `criterion 4` | truncated `qa-questions.json`: `--preview --pages plan` and `--check --pages plan` exit ≠0 with `HALT` + `site-4`, no `OK`; `buildPoolsMain --check --pages plan` exit 1 naming `site-4`; default `--preview` exits 0 listing recorded pages. Deliberate break proven below. | minutes | preview-usable / dispatch changes |
| 6 | `criterion 6` | after `--freeze --pages plan` then `writeEligibility(...,'recorded')`: default `--check` + `topic-facts --check` print `OK`; `loadSwapContext` resolves; saved sitemap titles unchanged; artifact `pages_sha256` ≠ prospective hash. | minutes | `dilutor-opener.ts`, `dilutor-fit.ts` recorded path |

Checked conditions traced through each decision:

- D1 dispatch can break criterion 4 only if `'plan'` silently returns recorded pages — covered by the T4 preview-halt legs and the recorded-page equality legs of T2/T3; deliberate break demonstrated (below).
- D2 projection can break criterion 1's "final titles" if the projected and written title forms diverge — proven by T1's byte-equality of `input.pages` against the post-`runPlan` sitemap files plus the `business_name` home assertion, run in the same process the gate ran in. The snapshot-first branch (snapshot-covered page titles must beat `business_name`) is the condition a wrong-order implementation breaks; on the fixture no site is snapshot-covered, so the order is exercised only by D2's shared definition — the plan records it as a decision constraint rather than a test case, and a wrong order still fails T1 through the `runPlan`-emitted comparison whenever a covered slug exists.
- D4's removed dual home-title form can break criterion 3 (legacy recorded-fit acceptance) only if recorded and emitted titles can diverge post-commit — impossible: the recorded sitemap is written by the same projection; T3 proves equality on the real network.
- D5 keeps `loadSwapContext` on recorded input; a hypothetical recorded→prospective leak is caught by T2's reject leg.
- D3's `boundFitInput` assert is what makes `--check --pages plan` halt instead of reporting `OK` on recorded pages (criterion 4 second leg) — the T4 check leg exercises exactly that path.

Deliberate break (recorded at planning, discarded before the test commit): temporary stubs made the three CLIs accept `--pages` while still dispatching to `fitPageSelection` (the ledger-inferred recorded selection) — i.e. plan selection falling back to recorded pages. Log `implementation/check-plan-deliberate-break-*.log`: T4's preview leg expects `code ≠ 0` and got `0` (preview returned recorded pages, "never report OK on recorded pages" broken); T1's preflight expected `STALE` (exit 4) and got `OK 1 files pass`; T2's `loadSwapContext` reject leg resolved instead of throwing; T3's plan `--check` printed `STALE pages` (recorded-vs-plan mismatch surfaced); T6's restored-hash assertion tripped. Stub reverted; tests are red again on the missing flag.

Red run (missing feature): `implementation/check-plan-tests-red-*.log` — all 5 tests fail on `error: unknown argument --pages` / exit 2, and the `boundFactsInput` source argument is silently ignored.

## Verification

Per-criterion commands (each through `akrogon run-check`):

```
bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'replan-fit-selection'
bun test ./.claude/skills/arch-discover-providers/test/
bun test ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts
bun test ./.claude/skills/write-satellite-content/test/
bun test ./.claude/skills/arch-plan-satellite-network/test/
bun test ./.claude/workspaces/seo/satellite-network/test/
bun run hooks:typecheck
```

`checks.cheap` (`bun run framework:verify:cheap`) covers the touched suites via `test:satellite-fixture-network` plus typecheck/lint; run it once at the end. The brief names no whole-suite requirement beyond the repo's configured `cheap` check; `framework:verify:core` is not part of the leaf scope.

## Limits

- `--pages plan` on an open update cycle computes the update preview then projects titles — legal but not a brief case; the fit gate skips update runs anyway.
- `pagesHash` still covers `site.sitemap.pages` only (appended `new_article` pages are excluded from the projected set, same as the emitted sitemap's hash basis) — unchanged semantics; the fixture replan produces no appended pages.
- On a fresh unrecorded network the projected home title (`draw.business_name`) can differ from a legacy pre-leaf fit bound on drawn titles; that evidence reports `STALE pages` at the gate and refits through the existing producer remedy (design: legacy disagreement uses the existing remedy).
- No link-plan/dilutor allocation change; `recorded-pair-rederive` consumes the binding this leaf produces.

## Notes for review

- Design wins over brief on one point: the brief says the research preflight "reports recorded-only fit or facts as stale"; the parity gate prints fit first, so the test asserts `STALE pages` from the fit verdict — the facts stale leg needs no separate observation because both verdicts share `pages_sha256` and `boundFactsInput` equality is asserted in T3.
- `network-plan.ts` gate comment about accepting "either projection" and the `drawnTitleSites` fallback are removed with the dual form (design: prospective checks use the single canonical emitted-title projection).
- `fitPageSelection` deletion is the design's "never inferred from the ledger" made structural: after the callers thread the source, the inferred function has no callers.
