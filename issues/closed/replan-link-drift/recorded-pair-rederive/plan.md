# Plan: recorded-pair-rederive

## Decisions

D1. In `network-plan.ts` pass 2 phase A, the `!updateRun && isPlanRecorded(ledger)` branch becomes derive-then-compare. The pair is computed through the identical call sequence the fresh `else` branch uses today — `eligibility.get(siteId)` → `preservedDilutors` fallback or `allocateEligibleDilutors(drawnSitemap.pages, …, fitted, maySiteTakeUrl(dilutorTally, siteId, ·))`, then `allocateSiteLinks({ sitemap: drawnSitemap, siteId, citations, clientUrl: effectiveTarget, clientName, seed, dilutorRange, placement, anchorType, rankSlug, homeSlug, dilutors: siteDilutors, now })`. The recorded pair is then loaded with the existing `loadLinkPlan`/`loadDilutors` loaders (missing or invalid still halts with the loader code, unchanged). On masked equality the recorded objects are used; on mismatch the derived ones. Neither branch reorders the appended/swaps/stage sequence that follows.

D2. Masked comparison: `stableJsonForHash` of each document with every `generated_at` and `verified_at` key removed at any depth, array order kept. Both files decide together: one shared masked-equality verdict over the pair; a mismatch in either file replaces both.

D3. Open-for-the-plan answer (tally): no pre-pass over all affected sites. The existing per-site `admitDilutorUrls(dilutorTally, siteId, dilutorsUrlSet(dilutors))` already admits the surviving pair's URLs once, in config order, after the appended/swaps block — positionally identical to a fresh run, which admits each site's final drawn pair at the same point. Induction over config order: when site *i* derives, the tally holds exactly the final URLs of sites `< i` (recorded-kept and replaced alike) plus peer seeds, so each derive sees a fresh run's tally. Nothing is added.

D4. Allocation refusal semantics unchanged: `allocateEligibleDilutors` throws `LinkAllocatorError INSUFFICIENT_AUTHORITIES` inside the phase-A site loop; phase B renames only after every affected site stages, so no final file is renamed; `runPlan`'s catch appends the `failed` entry. The recorded pair is read only for the compare/keep decision — never an allocation fallback.

D5. Scope guard: the `updateRun` branch, `eligibility` gate, appended-page block, `applyDilutorSwaps`, `checkDrift`, peer tally seeds and `preservedDilutors` are untouched. The surviving objects feed the existing downstream chain (`emittedPages`, `state.swaps`, `admitDilutorUrls`, `parseLinkPlan`/`parseDilutors`, `staged`) so cycle-free runs share fresh-run semantics for post-pair steps (all no-ops there) and update runs see zero diff.

D6. One doc line: `arch-plan-satellite-network/SKILL.md` rerun paragraph states the cycle-free rerun re-derives the pair and keeps recorded bytes on masked equality, replacing both on mismatch. No other doc names the preserved-pair behavior (AREA.md's replan order line stays true).

## Read-first paths

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` recorded branch (~line 1068), fresh-path derive (~1080-1098), phase A/B stage boundary (~1035, 1180), tally seed + `admitDilutorUrls` (~749, 1160), fit gate (~855-885).
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `allocateEligibleDilutors` (INSUFFICIENT_AUTHORITIES detail), `allocateSiteLinks`, `DilutorsFile`/`LinkPlanFile` shapes.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `eligibilityForSites`, `maySiteTakeUrl`, `admitDilutorUrls`, `dilutorsUrlSet`, `pagesHash`, `staleAxis`.
- `.claude/skills/_shared/scripts/site-draws.ts` — `isPlanRecorded`, `projectEmittedTitles`, `drawSeedHash`.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `setupNetwork`, `writeProviders`, `artifactBytes`, `planError`, `readLedger`, new `recorded-pair-rederive` describe.
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` — `previewFitInput`, `writeEligibilityOnly`, `writeAllEligible` (producer-composed seeding).
- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — `replan-fit-selection` describe helpers (`stagePlanned`, `renameTopReviewProvider`, `runFitPages`, `writeJudgments`), new criterion-5 test.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `boundFitInput`, `main` modes.
- `learnings/LESSONS.md` — the 2026-10-05 leaf-worktree `bun install` lesson applied (first red run failed on missing `js-yaml` until `bun install --frozen-lockfile --backend=copyfile` ran). No other matching lesson.

## Interfaces

```ts
// network-plan.ts (private helpers, module scope)
function maskPairDoc(doc: LinkPlanFile | DilutorsFile): unknown;
//   recursive copy with every 'generated_at'/'verified_at' key removed
function recordedPairEquals(a: LinkPlanFile, b: LinkPlanFile): boolean;  // stableJsonForHash(mask) === stableJsonForHash(mask)
//   same shape for DilutorsFile; a site replaces when either file differs
```

No exported or cross-module surface changes.

## Waves

Single unit, serial-solo (every wave holds one unit by construction — one file owns the whole change):

- **U1 — `network-plan.ts` derive-then-compare + SKILL.md line.**
  Owns: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `.claude/skills/arch-plan-satellite-network/SKILL.md`.
  Shared test resource: none (only unit). The criterion tests are already committed on this branch by this planning pass.

## Doc checklist

- `.claude/skills/arch-plan-satellite-network/SKILL.md` — one line in the `network-plan` rerun paragraph (D6).
- No human/operator doc affected: `runbook.md` and `AREA.md` describe entry order only, unchanged by this leaf.

## Done-criteria → observation mapping

All proofs run through `akrogon run-check --name <label> -- <cmd>`; the runner `bun test` exists at AKROGON_BASE — no new proof machinery, no model or paid stage anywhere. Size: minutes each (in-process sandbox + fixture).

| Criterion | Test (new describe `recorded-pair-rederive` in `network-plan.test.ts` unless noted) | Boundary / state before→after / failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `criterion 1: a cycle-free rerun … leaves every pair byte-identical under a different --now` | `runPlan` ×2 on `twoCityConfig` (NOW then NOW_RERUN). Before: pairs stamped NOW. After: byte-equal files, `generated_at` still NOW. Catches a masked-compare or keep-decision that rewrites equal pairs. | minutes | pair derive/compare or allocator changes |
| 2 | `criterion 2: a provider_review change rebuilds only the semantically changed pair …` | `runPlan` → rename Naperville provider → `writeAllEligible --pages plan` → `runPlan`. Before: three recorded pairs. After: site-3 rebuilt (emitted slugs covered in order, NOW_RERUN stamps), sites 1-2 byte-identical. Catches reuse-without-compare, seeding from the recorded pair, and per-site selectivity loss. | minutes | derive, compare, fit-gate, tally changes |
| 3 | `criterion 3: a recorded pair holding an outdated client target is rebuilt …` | `runPlan` → rewrite site-1's `link-plan.json` `client_url`/`client_link.url` and one `dilutors.json` URL to stale values → `runPlan`. Before: stale pair on disk, config bound. After: effective `client_target_url` restored in `client_url` and every `client_link.url`, slugs unchanged, both files replaced together (`generated_at` = NOW_RERUN); site-2 kept. Catches an over-broad mask (keeping stale) and partial-pair replacement. | minutes | mask field set, pair-atomic replacement |
| 4 | `criterion 4: a rerun whose fit lacks eligibility …` | `runPlan` → `previewFitInput` + `writeEligibilityOnly` with one site-1 drawn page (count>0) judged `[]` → `planError`. Before: run-1 bytes + completed entry. After: `INSUFFICIENT_AUTHORITIES` naming the slug, `artifactBytes()` unchanged (no final rename), last ledger entry `network-plan`/`failed`, completed count unchanged. Catches skipped allocation and recorded-pair fallback (both complete the run on base). | minutes | refusal ordering, fallback introduction |
| 5 | `recorded-pair-rederive criterion 5: a plan-selection dilutor-fit freeze then network-plan …` in `pool-parity.test.ts` | Real `dilutorFitMain --preview/--freeze --pages plan` then `runPlan` on the staged fixture network after `renameTopReviewProvider`. Before: recorded sitemap holds `copper-state-rooter`. After: freeze leaves sitemap bytes untouched (asserted), `runPlan` accepts with no second fit, site-2 pair pages equal emitted sitemap slugs in order. Catches pair staleness behind the prospective binding. | minutes | fit gate, `--pages plan` binding, derive-compare |
| 6 | Existing tests — no new case | `dilutor-fit.test.ts` `criterion 5a` (snapshotted fitted network keeps drawn-page dilutors through an update except recorded swaps) and `criterion 5b` (legacy update keeps append and swap results); `network-plan.test.ts` `changed pools after a published snapshot halt PLAN_DRIFT before renames` and `a PLAN_DRIFT on the second affected site leaves every final path untouched (bytes + mtimes)`. Boundary: update path untouched by construction (D5). | minutes | any `updateRun`-path edit (none planned) |

Checked conditions, traced through each decision:

- D1 "derive through the ordinary fresh path, never seeded from the recorded pair": a seeded derivation would reproduce the recorded slugs — criterion 2's emitted-vs-pair slug equality fails (shown red at base: `link-plan` kept `fixture-provider-a-of-naperville`, check `rederive-tests-red2`); a skipped derivation completes criterion 4's run (`'plan completed'`, same log).
- D1/D2 "keep recorded on equality, replace both on mismatch": a write-derived-on-equality violation restamps `generated_at` — criterion 1 fails, shown by the deliberate break below; a partial replacement leaves `dilutors.json` recorded — criterion 3's `generated_at === NOW_RERUN` leg fails.
- D2 "mask exactly `generated_at` and every `verified_at`": an unmasked `generated_at` or any unmasked `verified_at` makes every rerun mismatched → criterion 1 red (the deliberate break exercises the same byte-drift the unmasked field produces; the masked-equality helper is a single recursive strip so partial-masking and no-masking share the failure); an over-broad mask (e.g. `client_url`, `url`) keeps a stale pair → criterion 3 red.
- D3 "admit the final pair's URLs once": admitting recorded URLs while staging derived ones is unrepresentable — `admitDilutorUrls` reads the same `dilutors` binding the stage serializes (traced). A missing admit is unobservable in criterion 2's ordering: affected sites are never pre-seeded and cap counts other sites' carriers, so site-3's derive is identical either way; a detection scenario needs two sites whose pairs both change, which no criterion requires. Recorded as a traced residual: URL-level divergence is judged by page coverage, not URL identity, consistent with the derivation-is-the-key decision.
- D4 "refusal before any rename, no completed entry, never falls back": both violations surface as `planError` returning `'plan completed'` — red at base; a rename-before-refusal ordering is structurally outside the phase A/B split and still caught by the full `artifactBytes()` assertion.
- D5 "update path and post-pair chain untouched": the `!updateRun` guard makes update-path drift unrepresentable inside the branch; existing criterion-6 tests (above) hold the line.
- Criterion 5's "no intermediate sitemap write / no second fit": asserted directly — the recorded sitemap still names the retired slug after freeze, and the gate accepting the frozen artifact proves no second fit is needed.

Deliberate break (recorded at planning, discarded before the test commit): `if (!updateRun && isPlanRecorded(ledger) && false)` made the rerun always derive and write. `check rederive-c1-break: 1 …/check-rederive-c1-break-1794154344011-3539369.log` — criterion 1 fails on `site-1 link-plan.json must stay byte-identical` (restamped bytes). Reverted. The standing-design named break, reuse-without-compare, is exactly the base behavior: criteria 2, 3, 4 and 5 are red at base (`check rederive-tests-red2: 1 …/check-rederive-tests-red2-1794154330535-3520565.log`, `check rederive-c5-red: 1 …/check-rederive-c5-red-1794154334216-3526723.log`).

Red runs (missing behavior, base code): `check rederive-tests-red2: 1 …/check-rederive-tests-red2-1794154330535-3520565.log` — criterion 2 fails on link-plan slugs missing `…-revisited`; criterion 3 fails on `client_url` staying `https://stale-target.example/old`; criterion 4 fails with `'plan completed'`; criterion 1 passes at base as expected. `check rederive-c5-red: 1 …/check-rederive-c5-red-1794154334216-3526723.log` — criterion 5 fails on the recorded pair keeping `copper-state-rooter`. (Earlier `check rederive-tests-red: 1` captured the same three reds plus a fixture bug — `client_target_url` origin mismatch — fixed before `rederive-tests-red2`; and a `js-yaml` failure before `bun install`, per the 2026-10-05 lesson.)

## Verification

Per-criterion commands (each through `akrogon run-check`):

```
bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'recorded-pair-rederive'
bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'recorded-pair-rederive criterion 5'
bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'PLAN_DRIFT'
bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts -t 'criterion 5'
bun test ./.claude/skills/arch-plan-satellite-network/test/
bun test ./.claude/skills/arch-discover-providers/test/
bun run hooks:typecheck
```

`checks.cheap` (`bun run framework:verify:cheap`) covers both touched suites via `test:satellite-fixture-network` plus typecheck; run it once at the end. The brief names no whole-suite requirement beyond `cheap`.

Restart boundaries: not a slow-run leaf — every test stage is in-process and minutes-scale; a rerun is re-invoking the test command from scratch.

## Limits

- A deployed cycle-free site whose pair would change still halts `PLAN_DRIFT` under `checkDrift` — the re-derive never lands past the snapshot check; consistent with "checkDrift keeps today's behavior". Criteria 2/3 scenarios are pre-deploy.
- `fitted === undefined` inside the derive keeps the existing `preservedDilutors` behavior (unchanged edge).
- The masked compare judges semantic equality minus stamps only; `mode`, `dilutor_count_range`, `anchor_summary`, `rank_topn_slug`, `total_pages` and page entries all compare.

## Credentials

The design names no environment variables or credentials; `akrogon status` shows `env_names: []` and no `Missing:` lines. No blockers.

## Notes for review

- No brief/design conflict found.
- Criterion 3 reads "a recorded pair containing an outdated client target": the staleness lives in the recorded artifact while config stays bound, matching the criterion's wording; the test builds it by writing stale bytes under the stable config hash.
- Test placement: criteria 1-4 extend `network-plan.test.ts` (sandbox owns rerun fixtures); criterion 5 extends `pool-parity.test.ts` inside the `replan-fit-selection` describe to reuse `stagePlanned`/`renameTopReviewProvider`/`runFitPages`/`writeJudgments`.
