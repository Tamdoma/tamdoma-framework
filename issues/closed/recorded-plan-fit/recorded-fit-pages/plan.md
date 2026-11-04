# Plan: recorded-fit-pages

One exported page-selection function `fitPageSelection` in
`.claude/skills/_shared/scripts/site-draws.ts` decides which pages every dilutor-fit
consumer binds: when the ledger `phase_log` contains an entry with `phase:
'network-plan'` and `status: 'completed'` the recorded `03-ia/sitemap.json` of every
configured site, in config order, with per-page dilutor counts from the existing
digest formula over the recorded `sitemap.seed`; otherwise `previewSiteDraws` as
today. The function returns a `DrawPreview` so every existing `pagesHash` /
`fitInput` / `assertPreviewUsable` / `drawReport` / `shortageLines` call site keeps
its shape.

## Decisions

- D1 (design Q1, open item resolved): `fitPageSelection` lives in
  `site-draws.ts` beside `previewSiteDraws` — not `dilutor-contract.ts`.
  `dilutor-contract.ts` imports `site-draws` type-only today; putting the selection
  there would need `previewSiteDraws` + `loadSitemap` + `digestMod` + `siteSeed` in
  a skill-boundary file whose only runtime imports are leaf-level, creating a new
  cross-skill edge (and `site-draws.ts` already imports everything the recorded
  branch needs: `loadSitemap`, `digestMod`, `previewSiteDraws`). No cycle either
  way; `site-draws.ts` is the home that adds zero new edges.
- D2 (design open item, staged-network branches): callers read the marker from the
  ledger they already loaded (`existsSync` → parsed `NetworkLedger | null`, same as
  `boundFitInput`/`parityGate` do today). `run-fixture-network.ts` steps take both
  branches for free: `execDilutorFit`/`execTopicFacts` run pre-plan (draw), the
  fit-gate inside `runPlan` and `execDilutorFitAssert` run post-plan (recorded).
  `arch-discover-providers/test/{dilutor-fit,topic-facts,build-pools}.test.ts` and
  `fit-helpers.ts` stage ledgers with no marker or no ledger — draw branch,
  unchanged. Only the two opener suites need a `phase_log` marker added (D9).
- D3 (open item, committed fixtures): none re-frozen. `homepage-chain/seed`
  carries a marker ledger plus bound eligibility/facts but no chain stage calls a
  fit consumer; `pilot-trials/snapshot` ledger is `network-init`-only (draw
  branch). If a re-freeze is ever needed it goes through
  `dilutor-fit.ts --freeze --judgments` / `topic-facts.ts --freeze`, never a
  hand-edit (design rule).
- D4 marker predicate: `ledger.phase_log.some((e) => e.phase === 'network-plan' &&
  e.status === 'completed')` — any completed entry, not the last; a later
  `failed`/`halted` entry leaves the network recorded (criterion 3's failed-replan
  arm; rejected marker-on-latest is in the fork).
- D5 recorded branch output: `SiteDrawResult[]` in config order, each
  `{ site_id, status: 'drawn', sitemap: <loadSitemap result>, appended: [],
  dilutor_counts: { [page.slug]: dilutorDigestCount(page.slug, sitemap.seed,
  range) } }`; `DrawPreview = { status: 'certified', missing_inputs: [],
  run_failures: [], sites }`. `status: 'drawn'` because `assertPreviewUsable`
  (dilutor-fit.ts L136, topic-facts.ts L498) and `drawReport` (build-pools.ts
  L766) reject `failed`/`blocked` only; no new `DrawStatus` variant.
- D6 count expression: extract the L899-900 closure into a module-level
  `dilutorDigestCount(slug, seed, range)` = `digestMod(slug + '|' + seed,
  range.max - range.min + 1) + range.min`; draw path calls it with the live
  `siteSeed(configHash, siteId)` seed (identical formula, byte-identical counts),
  recorded path calls it with `sitemap.seed` — the seed the plan drew under.
- D7 recorded halt: `loadSitemap` throws `ArtifactLoadStop` whose message carries
  `file=` but not the site id. Wrap per site: on `ArtifactLoadStop` from
  `loadSitemap`, re-throw `new Error('HALT: ' + stop.code + ': ' +
  site.site_id + ' ' + sitemapPath + ': ' + stop.field + ' ' + detail)` naming
  site id and file path; non-`ArtifactLoadStop` errors propagate.
- D8 fresh-plan gate: do NOT call `fitPageSelection` inside `network-plan.ts`'s
  fresh arm — a second `previewSiteDraws` inside `runPlan` is a wasted draw when
  the caller already holds one. Gate computes
  `expectedSites = <marker? recorded sites : preview.sites>` by calling
  `fitPageSelection` only when `isPlanRecorded(ledger)` — so export the marker
  predicate `isPlanRecorded(ledger: NetworkLedger | null): boolean` as a second
  named export and let `fitPageSelection` take an optional `drawn?: DrawPreview`
  to reuse a caller-computed preview on the draw branch? NO — simplest: export
  `isPlanRecorded` plus `recordedFitSites(config, artifactRoot): SiteDrawResult[]`
  and `fitPageSelection(args)` that composes them; the gate uses
  `isPlanRecorded(ledger) ? await recordedFitSites(...) : preview.sites`. The
  recorded loader is then also directly usable by `loadSwapContext` (D10), and
  `fitPageSelection` stays the one function `boundFitInput`/`boundFactsInput`/
  `parityGate` swap in for `previewSiteDraws`.
  (D8 keeps three exports; D8's rejected alternative was a `drawn` parameter —
  optional-arg mode switching in a public seam.)
- D9 restaging (design standing-design clause): `writeLedger` in
  `predeploy-dilutor-swap.test.ts` and `rebalance-dilutors.test.ts` writes
  `phase_log: []`; today their inline-sitemap pagesHash passes. Under the new rule
  a marker-less ledger takes the draw branch and `previewSiteDraws` on a
  pools-less staged repo fails. Add one `network-plan:completed` entry in both
  `writeLedger` helpers (synthetic entry, same shape as the `09-deploy` entries
  they already write, `site_id: null`), and merge-not-replace where tests later
  overwrite `phase_log` (predeploy F1 `09-deploy` leg, rebalance L422 deploy leg
  — prepend the marker entry to the arrays they set). Inert under current code
  (`loadSwapContext` never reads `phase_log` today).
  Second restage surface, found by the rerun tests: any test that calls a second
  `runPlan` (or a fit consumer) after the first plan must run the recorded refit
  first, because the pre-plan artifact is draw-bound and recorded pages differ on
  the home `display_title` ('Home' preview vs the business name written to the
  sitemap). Refit means deleting `dilutor-eligibility.json` and re-running the
  real producer (`execDilutorFit`, `writeAllEligible`, or `boundFitInput` +
  `buildEligibilityFile` + `writeJsonFile`), and deleting `topic-facts.json`
  before re-running `execTopicFacts` — never hand-patched bytes. Applies to:
  `network-plan.test.ts` both byte-identical tests (re-fit via `writeAllEligible`
  before the rerun; the first test then compares identical hashes on runs 2 and
  3 since the refit changes the artifact set) and
  `run-fixture-network.test.ts` both fixture-planning tests (the staged-judgment
  test moves its synthetic eligibility authoring after the first
  `execNetworkPlan`).
- D10 `loadSwapContext`: one `fitPageSelection` call replaces both the inline
  `SiteDrawResult[]` cast and the second `loadSitemap` pass —
  `sitemaps` map becomes `new Map(selection.sites.map((s) => [s.site_id,
  s.sitemap!]))` on both branches (recorded sites carry the sitemap; drawn sites
  carry the draw's sitemap). `config_hash` arg: `drawSeedHash(ledger,
  configHash(configRaw), networkLedgerPath(networkId))` matching boundFitInput's
  update-cycle-seed rule. `assertFitCurrent` keeps `configHash(configRaw)` live
  bytes axis.
- D11 `parityGate` (`build-pools.ts` L824): swap `previewSiteDraws` for
  `fitPageSelection` wholesale (same args, same return type). `drawReport`,
  `POOL_DRAWS_FAILED`, `shortageLines`, `evidenceVerdict`'s `pagesHash(preview.sites)`
  and `factsVerdict` all then read recorded pages under the marker — that is the
  whole criterion-3 `OK` arm and changes no other build-pools behavior (Q2's
  recorded mode stays out).
- D12 `network-plan.ts` gate (L830-852, inside `if (!updateRun)`): replace
  `pagesHash(preview.sites)` with `pagesHash(isPlanRecorded(ledger)
    ? await recordedFitSites(config, cli.artifactRoot) : preview.sites)`. The
  plan's own draw at L756 is untouched (D8). First fresh run sees no marker →
  drawn sites, identical to today; reruns see the marker → recorded sites, whose
  pages are the written sitemaps (home `display_title` differs from the drawn
  'Home', so the gate passes only after the D9 refit restage).
- D13 count-source note (limitation to keep): a recorded site whose sitemap was
  drawn before plan D8's `appended`/`recordedFits` logic still binds exactly its
  recorded `sitemap.pages`; pending appended pages never enter the fit page list
  (design verbatim: "no pending appended pages").
- D14 test file home: `.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts`
  — the consumers needing `runMain`-style spec-root binding (openers) live in
  this skill; staged fixture uses the `makeRepo`/`writeConfig`/`writeLedger`/
  `writeSitemap` pattern from `predeploy-dilutor-swap.test.ts`, not
  `network-plan.test.ts`'s `setupNetwork` (no runInit needed except the fresh-leg
  case which reuses `run-fixture-network.test.ts`'s `createTempProjectRoot`
  + `execNetworkInit`-style init through `runInit` with `memoryHostingLedger`).
  Pools for the staged network are copied from
  `homepage-chain/seed/00-network/pools/` then adjusted per case (truncate QA
  files → undersized; lengthen every expected array → adequate).
- D15 naming: `fitPageSelection`, `recordedFitSites`, `isPlanRecorded`,
  `dilutorDigestCount` — exported from `site-draws.ts`.

## Read-first

- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws` (L484),
  `SiteDrawResult`/`DrawPreview` (L94-118), `drawSeedHash` (L471), digest count
  (L895-911), imports already cover `loadSitemap`, `digestMod`, `siteSeed`.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` —
  `pagesHash` (L151), `fitInput` (L176; reads `sitemap.pages`, `appended`,
  `dilutor_counts`), `assertFitCurrent`, `staleAxis`, `buildEligibilityFile`.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` —
  `boundFitInput` (L95), `assertPreviewUsable` (L135), `runCheck` (L165).
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` —
  `boundFactsInput` (L289, delegates to `boundFitInput`), its own
  `assertPreviewUsable` (L497).
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` —
  `loadSwapContext` (L70), inline sitemap→`SiteDrawResult` cast (L80-94).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` —
  plan draw (L756), `!updateRun` fit gate (L830-852).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` —
  `parityGate` (L815), `evidenceVerdict`/`factsVerdict` (L724, L746), `runCheck`
  size gate (L880-906), `drawReport` (L766), `shortageLines` (L791).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`
  — `loadSitemap`; `.claude/skills/_shared/libraries/artifact-contract.ts` —
  `ArtifactLoadStop` fields.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` —
  `PhaseLogEntry`, `NetworkLedger`, `SatelliteNetworkConfig`.
- Tests: `write-satellite-content/test/predeploy-dilutor-swap.test.ts` (staging
  pattern, `runMain` from `run-in-process.ts`),
  `write-satellite-content/test/rebalance-dilutors.test.ts` (same),
  `arch-plan-satellite-network/test/network-plan.test.ts` (`setupNetwork`,
  `writeSizedPools`, rerun byte-identity tests L511-528, L700-730),
  `arch-discover-providers/test/fit-helpers.ts` (`writeAllEligible`,
  `writeEligibility` seed eligibility + facts),
  `workspaces/seo/satellite-network/test/run-fixture-network.ts`
  (`execDilutorFit` L247, `execDilutorFitAssert` L263, `execTopicFacts` L292,
  `execNetworkPlan` L317).
- Fixture pools: `.claude/workspaces/seo/satellite-network/test/fixture-network/
  homepage-chain/seed/00-network/pools/` and its `sites/site-*/03-ia/sitemap.json`
  as recorded-sitemap shape reference.
- `docs/reference-index.md`, `learnings/LESSONS.md`, fork
  `issues/chart/recorded-plan-fit/forks/recorded-fit.md`, runbook remedy lines
  `docs` grep for `widen fit` / `PLAN_FIT_STALE`.

## Interfaces

- `isPlanRecorded(ledger: NetworkLedger | null): boolean`
- `recordedFitSites(config: SatelliteNetworkConfig & { dilutor_count_range:
  { min: number; max: number } }, artifactRoot: string): SiteDrawResult[]` —
  config order; `HALT` naming site + file on `ArtifactLoadStop` from `loadSitemap`.
- `fitPageSelection(args: PreviewArgs): Promise<DrawPreview>` —
  `isPlanRecorded(args.ledger)` → certified preview over `recordedFitSites`;
  else `previewSiteDraws(args)`.
- `dilutorDigestCount(slug: string, seed: string, range: { min: number; max: number }): number`
- `boundFitInput`, `boundFactsInput`, `loadSwapContext`, `parityGate` signatures
  unchanged; `network-plan` gate reads `isPlanRecorded` + `recordedFitSites`.

## Waves

Every unit below shares the leaf's one test file resource when A's committed
tests already cover it; units list owned paths only.

### Wave 1 — U1 (sole unit; run is serial-solo)

Implements all product code, docs, and runs verification. A implements per
serial-solo rule.

Owned paths:
- `.claude/skills/_shared/scripts/site-draws.ts` — new exports; draw path
  refactored to `dilutorDigestCount`.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` —
  `boundFitInput` swap + header comment.
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — header
  comment only (inherits through `boundFitInput`).
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` —
  `loadSwapContext` rewiring (D10).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — gate
  sites selection (D12).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` —
  `parityGate` swap (D11).
- Doc lines (one-line updates naming the recorded-vs-drawn split):
  `site-draws.ts` header, `dilutor-fit.ts` header, `dilutor-contract.ts` header,
  `dilutor-opener.ts` `loadSwapContext` comment. Human docs: none — runbook's
  "widen fit" text stays accurate (the remedy now works).

Prerequisites: none. Shared test resource: none (all staged fixtures are
per-test tmp dirs).

## Criterion → observation mapping

All commands run inside `akrogon run-check --name <label> --`. The new test file
is committed red before product code lands (`check recorded-fit-pages-tests: 1
implementation/check-recorded-fit-pages-tests-1793655466572-954573.log` — 7 fail,
2 pass on the pre-change head); restaged suites green pre-change (`check
restaged-suites: 0 implementation/check-restaged-suites-1793655478306-957852.log`,
80/80); cheap check green on the test-only diff (`check cheap: 0
implementation/check-cheap-1793655494440-958117.log`).

| # | Criterion (short) | Real boundary | Before → after | Product failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 | recorded fit input + freeze/check OK, undersized QA pools, shared QA slugs | `dilutor-fit.ts` CLI `--preview/--freeze/--check` over a staged recorded network | recorded sitemap pages on disk; today `--preview` exits 1 (pool shortage) or emits drawn pages → after: exit 0, `fit-input.json` lists exactly recorded pages in config order with digest counts over `sitemap.seed`; artifact `OK` | producer binding drawn/missing pages while a recorded plan exists | `bun test --isolate ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts -t 'criterion 1'` | seconds | any edit to `site-draws.ts`, `dilutor-fit.ts`, `dilutor-contract.ts`, `link-allocator.ts` `digestMod` |
| 2 | openers past `PLAN_FIT_STALE` | `predeploy-dilutor-swap.ts` + `rebalance-dilutors.ts` `main` via `runMain` on the same staged network | eligibility frozen by criterion 1; today opener binds drawn pages → after: both exit 0 with their normal receipts | consumer hashing a different page list than producer | same file, `-t 'criterion 2'` | seconds | `site-draws.ts`, `dilutor-opener.ts`, `dilutor-contract.ts` |
| 3 | halt naming site+file; unplanned ledger draws; failed replan stays recorded; `--check` OK on adequate pools | `fitPageSelection` boundary via `boundFitInput` and `build-pools.ts --check` | marker + missing/corrupt sitemap → `HALT … site-id … sitemap.json`; marker absent → draw pages ≠ recorded; `failed` after `completed` → recorded; adequate pools + staged bound artifacts → `--check` exits 0 `OK` | recorded branch skipping sites, marker on last entry only, silent draw fallback | same file, `-t 'criterion 3'` | seconds–minute | same + `build-pools.ts` |
| 4 | `topic-facts.ts --preview` binds recorded pages | `topic-facts` CLI `--preview` | today exits 1 on redraw → after: exit 0, `topic_pages ⊆ recorded pages`, `pages_sha256` = recorded `pagesHash` | facts producer still redrawing | same file, `-t 'criterion 4'` | seconds | `topic-facts.ts`, `site-draws.ts` |
| 5 | fresh plan still refuses a fit bound to other pages; `checkDrift` unchanged | `runPlan` on an unplanned staged network with a fabricated stale pages binding; suite byte-identity tests | bound eligibility mutated to other pages → `PLAN_FIT_STALE` (pages); checkDrift inputs untouched | fit gate accidentally passing recorded vs drawn or vice versa | same file, `-t 'criterion 5'` for the refusal; `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` for drift/byte-identity | minutes | `network-plan.ts`, `site-draws.ts` |
| — | restaged suite stays green (design standing clause) | whole touched files | marker added to staged ledgers; recorded branch = today's inline semantics | a rewired consumer diverging from old pagesHash | `bun test --isolate ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts .claude/skills/arch-discover-providers/test/topic-facts.test.ts .claude/skills/arch-discover-providers/test/build-pools.test.ts .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts .claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts .claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` | minutes | any owned-path edit |
| — | blocking cheap check | suite | — | — | `bun run framework:verify:cheap` (inside `akrogon run-check --name cheap` as configured) | tens of minutes | final gate |

Slow-run note: `framework:verify:cheap` is the only long command; restart
boundary is per-check via `akrogon run-check`, and `bun test --isolate` can be
re-run per file. No model or outside stage; no recording inputs to name.

## Acceptance criteria (derived)

- AC1 `fitPageSelection` exported from `site-draws.ts`; `boundFitInput`,
  `loadSwapContext`, `parityGate`, and the `network-plan` gate all derive
  expected pages through it (the gate via `isPlanRecorded` + `fitPageSelection`),
  with no second inline sitemap→hash composition left in `loadSwapContext`.
- AC2 recorded branch: config-order `SiteDrawResult[]` with `status:'drawn'`,
  `sitemap`, `appended: []`, `dilutor_counts` over `sitemap.seed`; missing or
  unloadable `03-ia/sitemap.json` → error naming site id and file path.
- AC3 draw branch: `previewSiteDraws` unchanged (no signature or semantics
  change); `checkDrift` untouched; `pagesHash` fields unchanged.
- AC4 `network-plan` gate never draws twice on the fresh path (uses its own
  `preview.sites` when no marker).
- AC5 test restaging limited to D9: the two `writeLedger` helpers, the two
  `phase_log` overwrites, and the post-plan refit blocks in
  `network-plan.test.ts` and `run-fixture-network.test.ts`; `fit-helpers.ts`
  unchanged.
- AC6 no changes to `checkDrift`, eligibility/facts schema, `pagesHash` fields,
  draw pages or home titles, Q2/Q3-owned code paths.

## Condition → case → red evidence

Rule cases each shown red at planning by a temporary edit making the violation,
discarded before the test commit; consumer-missing behavior is the intended red
(natural), recorded verbatim below. <FILLED AFTER RUNS>

| Condition (decision it checks) | Case | Violation shown red by | Observed red output |
|---|---|---|---|
| marker = any completed entry (D4) | staged ledger `completed` + trailing `failed` replan still binds recorded | temporary edit: `isPlanRecorded` checks only last `phase_log` entry | `(fail) criterion 3c` alone fails — all other 8 pass |
| every config site's sitemap must load (D5/D7) | recorded network, one site's `03-ia/sitemap.json` absent → HALT names site+file; corrupt JSON → HALT names site+file | temporary edit: recorded loader returns an empty page set instead of throwing | `(fail) criterion 3a` and `(fail) criterion 3a2` alone |
| counts over recorded seed (D6) | sitemap `seed` ≠ `siteSeed(configHash,id)` in fixture → counts must follow `sitemap.seed` | temporary edit: recorded branch uses `siteSeed(args.config_hash, id)` | `(fail) criterion 1` alone (liveSeedDiffers guard proves the two seeds differ in the fixture) |
| recorded pages in config order (D5/D13) | `pagesHash` is order-sensitive | temporary edit: recorded branch reverses `config.sites` | `(fail) criterion 1, 3c, 3d, 4` — caught at every consumer |
| drawn fallback absent marker (D4) | staged ledger w/o marker + adequate pools → `boundFitInput` returns drawn ≠ recorded | characterizer, already green on old code (draw path is today's only path) | `(pass) criterion 3b` on the pre-change suite — pins current behavior the recorded branch must coexist with |
| recorded fit input + freeze/check OK (D1–D8) | `--preview` exit 0 with recorded pages, `--freeze` then `--check` OK on undersized pools | natural red (missing behavior) | `HALT: DILUTOR_FIT_PREVIEW_FAILED: site-1: QA_TOPIC_POOL_TOO_SMALL…` exit 1 |
| openers pass recorded fit (D10) | swap + rebalance exit 0 on criterion-1 artifact | natural red (missing behavior) | `HALT: PLAN_FIT_STALE` inside `loadSwapContext` (expected 0, received 1) |
| `build-pools --check` verdict bound to recorded (D11) | adequate pools + `writeAllEligible` → exit 0 | natural red | `check output: STALE pages` → exit 1 |
| topic-facts binds recorded (D9 surface) | `--preview` exit 0, pages ⊆ recorded | natural red | `HALT: TOPIC_FACTS_INVALID: preview uncertified: site-1: QA_TOPIC_POOL_TOO_SMALL…` |
| fresh gate refuses other pages (D12) | fabricated stale pages binding → `PLAN_FIT_STALE` | already green on old code — pins the refusal path so the rewired gate cannot regress it | `(pass) criterion 5` on the pre-change suite |

Restaged-suite evidence: `network-plan.test.ts`, `run-fixture-network.test.ts`,
`predeploy-dilutor-swap.test.ts`, `rebalance-dilutors.test.ts` — 80/80 pass
pre-change, all pass post-change (137/137 across every touched suite).
| `checkDrift`/byte-identical reruns (criterion 5b) | existing rerun tests | unchanged suite = evidence | n/a |

## Verification

After implementation, all of:

1. `akrogon run-check --name leaf-tests -- bun test --isolate ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts`
2. `akrogon run-check --name leaf-suites -- bun test --isolate ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts .claude/skills/arch-discover-providers/test/topic-facts.test.ts .claude/skills/arch-discover-providers/test/build-pools.test.ts .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts .claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts .claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts`
3. `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''` (the configured `checks.cheap`).

## Doc lines

- `site-draws.ts` header: name the fit-page-selection role (draw until a
  completed `network-plan`, then recorded `03-ia` pages).
- `dilutor-fit.ts` header: "drawn or recorded" page set wording.
- `dilutor-contract.ts` header: binding pages wording.
- `dilutor-opener.ts` `loadSwapContext` comment: expected pages from the shared
  selection.
- Human docs: none changed; `runbook` widen-fit remedy text already describes
  the now-working route.

## Limitations kept

- `network-plan.ts` `checkDrift` still compares recorded files to the live draw
  (intended; it flags drift, leaf changes nothing there — criterion 5 second arm).
- Draw-preview home-title alignment stays out (correction 2026-11-02): a fit
  frozen pre-plan on a business-name home title goes `STALE pages` after
  planning; the recorded refit this leaf ships repairs it in one judgment cycle.
- Configured site added but not yet planned on a marker ledger has no sitemap:
  consumers halt naming it; the repair is the plan route.

## Implementation notes

- 2026-11-02 — D9's restage surface was wider than the plan listed. Two more
  test files staged marker-less live ledgers or post-plan draws and broke under
  the new rule: `write-satellite-content/test/verify-network.test.ts`
  (`writeLedger` marker + `deployedEntry` merge-not-replace; failure was
  `POOL_PATH_MISSING` inside `loadSwapContext`'s draw branch) and
  `arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` (post-plan
  `writeAllEligible` refit before its byte-stability rerun; failure was
  `HALT: PLAN_FIT_STALE: pages differs`). Both are the same D9 mechanism
  (marker staging / producer-helper refit), committed with `Test-Change:`
  trailers; no locked decision changed.
- 2026-11-02 — `ArtifactLoadStop` fields: the D7 halt string uses `stop.message`
  (which already carries `code: file=… field=…: detail`) prefixed with
  `HALT: <code>: <site_id> <path>:`, matching the recorded assertions (site id +
  `sitemap.json`).
- 2026-11-02 — A third D9 surface: the fixture chain's `dilutor-fit-assert`
  step runs after `network-plan`, so the step exec now removes the draw-bound
  eligibility and re-seeds through `execDilutorFit` before
  `execDilutorFitAssert` reads it (refit at the chain step, not inside the
  assert helper — the staged-judgment test drives the assert directly and must
  keep asserting its own staged file).
