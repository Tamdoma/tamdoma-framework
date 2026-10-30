# Plan: dilutor-cadence-admission

The 3-sites-per-URL dilutor rule (merged by `dilutor-site-cap`) reaches publish
cadence: the engine refuses any proposal `dilutor_fit` URL or `dilutor_refresh`
candidate that would newly admit a URL to a site past the cap, and the producer
context shows each site's carried URLs, its non-keeper over-cap targets and the
remaining admissions per URL, computed by the same functions.

## Handoff note (F1, inherited)

All three dilutor-overlap leaf briefs landed 0 bytes on disk. This leaf's
`brief.md` was restored verbatim from the chart-door transcript
(`~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/43a4a797-*.jsonl`,
same record that holds the site-cap brief) before planning.
`dilutor-rebalance/brief.md` is still empty; its plan pass needs the same
restore. Noted for review, not a stop: the design is complete and the brief's
four done-criteria are recovered.

## Read-first

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` —
  `validateSiteEntry` (dilutor_fit count + `requireCitation`, refresh
  `candidates` dedup, `consumed` provenance); `main` site loop over `runs`
  (ledger order), `openCycleId` gate before any validation,
  `updateNetworkLedger`/`applyCadenceCommit` as the only ledger write.
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts` —
  the shared engine/context module (`assert`, `DripCadenceError`,
  `recencyForSite`, `loadProposal`). Home of the new derivation.
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts` —
  context printer (`main` sync, becomes async) writing the per-site map.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` —
  merged rule: `DILUTOR_MAX_SITES_PER_URL`, `projectedDilutorTally`
  ({savedFiles, cycles}), `admitDilutorUrls`, `maySiteTakeUrl`,
  `dilutorKeepers`, `dilutorsUrlSet`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` —
  `loadDilutors` (`ArtifactLoadStop` `DILUTORS_*` codes).
- `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` —
  `deployedSiteIds(networkId, config, ledger)`; keeper input.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` —
  `siteArtifactRoot(networkId, siteId)` + `04-content/dilutors.json`.
- `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` —
  the boundary harness (`buildFixture`, `upgradeToProposalSurface`,
  `validProposal`, `mutateSite`, `runEngine`, `hashFile` byte-compare) the new
  describe block reuses; new `writeDilutorsFile`, `runContext` helpers.
- `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` —
  `recordedProposal` fixture correction (fixture answer below).
- `.claude/skills/write-satellite-publish-cadence/kit/quickref.md` and
  `subroutines/phases/per-site.md` — the producer instructions (criterion 4).
- `learnings/history/2026-10-05-leaf-worktree-needs-bun-install.md` —
  `bun install` before any test run (done this pass).

## Decisions

- **D1. Engine tally.** In `proposal-inputs.ts` add
  `readDilutorCarriers(networkId, ledger)` → `Map<site_id, Set<url>>`: for
  every `ledger.sites` entry, `siteArtifactRoot` + `04-content/dilutors.json`,
  `existsSync` → `loadDilutors` → `dilutorsUrlSet`; absent file contributes
  nothing, unreadable/invalid propagates the loader's `ArtifactLoadStop`
  (same rule `network-plan.ts` ships; A,C's missing-file answer).
  `dilutorAdmissionTally(ledger)` → `projectedDilutorTally({savedFiles,
  cycles: ledger.update_cycles ?? []})`. The engine builds it once in `main`
  after the open-cycle gate and threads it into `validateSiteEntry` as the
  last parameter, like `seenTitles`/`consumed`. Cycles are passed even though
  the gate makes pending reservations unreachable (see traced condition T-C).
  "Configured site" = ledger site: `init.ts` writes `ledger.sites` from
  `config.sites` in order, and the cadence `NetworkConfig` type has no `sites`
  field (the committed fixture config carries none).
- **D2. Admission check inside `validateSiteEntry`.** In the second-half
  URL loops (after `requireCitation`/dedup, same style as existing):
  `assert(maySiteTakeUrl(tally, siteId, url), "DILUTOR_SITE_CAP",
  `${siteId}: ${idea.idea_id}: ${url}`)` then `admitDilutorUrls(tally,
  siteId, [url])`. Applies per `dilutor_fit` URL and per `dilutor_refresh`
  candidate, in proposal order; `replace_url` is never admitted. Reuse is
  free because `maySiteTakeUrl` passes for carriers. Check position: after
  the citation check (a URL must be a known citation before it reserves),
  inside the same loops so a mid-list refusal precedes only in-memory
  reservation — every refusal still precedes all writes.
- **D3. Context derivation.** In `proposal-inputs.ts` add async
  `dilutorCapContext(networkId, ledger)` → `{ carriedBySite: Map,
  overCapTargetsBySite: Map, remainingAdmissions: Map<url, number> }`:
  over-cap URLs = tally keys with `carriers.size > DILUTOR_MAX_SITES_PER_URL`;
  keepers via `dilutorKeepers(carriers, deployed, configOrder)`;
  `deployed = await deployedSiteIds(networkId, ledger, ledger)`;
  `configOrder = ledger.sites.map(site_id)` (ledger order = config order).
  A site's `over_cap_dilutor_targets` = over-cap URLs it carries without
  being a keeper. `remainingAdmissions[url]` =
  `max(0, 3 - carriers.size)` over tallied URLs only.
- **D4. `deployed-set.ts` param narrowing.** `deployedSiteIds(networkId,
  config, ledger)` reads only `config.sites[].site_id` and
  `ledger.phase_log[].{phase,status,site_id}`. The cadence `Ledger` type is
  structurally narrower than `NetworkLedger`, and `readSatelliteConfig`
  refuses the cadence fixture config on schema. Narrow the two params to
  `{ sites: readonly { site_id: string }[] }` and
  `{ phase_log: readonly { phase: string; site_id: string | null; status: string }[] }`
  so `deployedSiteIds(networkId, ledger, ledger)` type-checks with no cast.
  `SatelliteNetworkConfig`/`NetworkLedger` remain assignable; the
  `predeploy-dilutor-swap.ts` call is unchanged. Drop the now-unneeded type
  imports. (The alternative — casting the cadence ledger to
  `SatelliteNetworkConfig` — puts an `as` on a real value and is rejected.)
- **D5. `DilutorTallyInput.cycles` widened to `readonly UpdateCycle[]`** so
  `ledger.update_cycles ?? []` (typed `readonly UpdateCycle[] | null` in
  `proposal-inputs`) passes without a copy. Pure widening, no behavior change;
  the other contract types are already readonly.
- **D6. Context output shape.** `proposal-context.ts` adds per site
  `dilutor_urls: string[]` and `over_cap_dilutor_targets: string[]`, and a
  top-level `dilutor_url_remaining_admissions: { [url]: number }`. Field
  names are pinned by the criterion-3 test. `main` becomes `async` and
  `await`s `dilutorCapContext`. (Answers design open question 1: the context
  has no schema and no binding hash — `config_hash`/`ledger_updated_at`
  cover config and ledger only. dilutors.json is re-read at engine time, so
  the context stays advisory like `recency`: the engine is the authority.)
- **D7. Fixture correction — `run-real-inputs.ts`.** Only one replayed
  proposal breaks under the cap. Measured this pass by restoring the
  pilot-trials snapshot, running the real `network-plan` (each site lands 4
  dilutor URLs), and checking the authored proposal: it admits
  `citations[1..3]` to all 4 sites while no site carries them →
  `DILUTOR_SITE_CAP` on site-4. Correction inside `recordedProposal`: fit =
  first 2 URLs of the site's own `dilutors.json` (K1 reuse); candidates =
  first 2 citation URLs the site does not carry with `carriers < 3` across
  every planned file; asserts if the pools are short. Other replays are
  unaffected and need no data change: the committed recorded proposal
  (`test/recorded-cadence-chain.test.ts`) admits weather/epa on at most
  site-1, site-2, site-9 (3) under a file-empty fixture;
  `run-fixture.ts` and `proposal-boundary.test.ts` proposals admit to
  ≤ 3 sites. (Answers design open question 2.)
- **D8. Serial-solo.** One unit owns all product paths: `proposal-inputs.ts`,
  `run-drip-cadence.ts`, `proposal-context.ts`, plus the two minimal
  signature edits (`deployed-set.ts`, `dilutor-contract.ts`) and four docs.
  All interdependent; a second unit would share every file.
- **D9. Test placement and order.** One new describe block appended to
  `test/proposal-boundary.test.ts` (engine + context boundary, reusing its
  harness) plus the `run-real-inputs.ts` fixture correction. Tests and the
  doc assertions land on the leaf branch before product code.

## Interfaces

- `readDilutorCarriers(networkId: string, ledger: Ledger): Map<string, Set<string>>`
- `dilutorAdmissionTally(ledger: Ledger): DilutorTally`
- `dilutorCapContext(networkId: string, ledger: Ledger): Promise<{
  carriedBySite: Map<string, Set<string>>;
  overCapTargetsBySite: Map<string, string[]>;
  remainingAdmissions: Map<string, number> }>`
- `validateSiteEntry(..., consumed, tally: DilutorTally)` — appended param.
- `deployedSiteIds(networkId, { sites: readonly { site_id: string }[] },
  { phase_log: readonly { phase: string; site_id: string | null; status: string }[] })`
- Context fields: `sites[].dilutor_urls`, `sites[].over_cap_dilutor_targets`,
  `dilutor_url_remaining_admissions`.

## Checklist (serial-solo, one unit)

- [ ] `test/proposal-boundary.test.ts` — new "dilutor site cap (criteria 1-4)"
  describe (this pass, red)
- [ ] `test/run-real-inputs.ts` — `recordedProposal` cap-admissible data (this
  pass)
- [ ] `scripts/proposal-inputs.ts` — `readDilutorCarriers`,
  `dilutorAdmissionTally`, `dilutorCapContext` + imports
- [ ] `scripts/run-drip-cadence.ts` — tally build in `main`, `validateSiteEntry`
  param + two `assert`/`admitDilutorUrls` pairs
- [ ] `scripts/proposal-context.ts` — async `main`, three new context fields
- [ ] `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` — param
  narrowing (D4)
- [ ] `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` —
  `cycles` readonly (D5)
- [ ] `kit/quickref.md` — 3-site rule, free reuse, `over_cap_dilutor_targets` /
  `dilutor_url_remaining_admissions` fields, `DILUTOR_SITE_CAP` in Common
  failures
- [ ] `subroutines/phases/per-site.md` — the rule + prefer
  `over_cap_dilutor_targets` as `replace_url`
- [ ] `subroutines/mapping/suggest-dilutor-refresh.md` — `DILUTOR_SITE_CAP`
  among named refusals
- [ ] `SKILL.md` — engine-validation sentence names the 3-sites-per-URL cap
- [ ] Human docs: none. Runbook (:51) says "validates the proposal ... named
  code" generically — no edit. `subroutines/prep/load-proposal-context.md`
  says "use its output verbatim" — no edit.

## Done-criteria → tests and proof commands

Runner: `akrogon run-check --name <label> -- bun test --isolate
./.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts
-t "<name>"` for criterion tests; `akrogon run-check --name real-inputs -- bun
./.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` for
the corrected replay (a named `checks` surface: `test:drip-cadence`, which
stays required). Observation: engine subprocess exit code + stderr code +
ledger sha256 before/after, and proposal-context stdout JSON. Size: seconds.
Rerun trigger: any edit to `run-drip-cadence.ts`, `proposal-inputs.ts`,
`proposal-context.ts`, `dilutor-contract.ts`, `deployed-set.ts`, or the two
test files. No model stage and no outside call: criterion proofs are
deterministic engine/context runs over the regenerated fixture; the
model-facing instruction change (criterion 4) is asserted on the doc text —
the producer's recorded-proposal replay (`test:drip-cadence`) is the real
consumer and runs in this leaf's check set.

### C1 — fourth-site `dilutor_fit` refused, carrier reuse free, ledger unchanged

- Observation: `runEngine --apply` exit ≠ 0, stderr `DILUTOR_SITE_CAP`
  containing site-1, `site-1-new-1`, the at-cap URL; `ledger.json` sha256
  identical before/after; then exit 0 when the site carries the URL.
- Catches: cap not enforced on fit (committed cycle embeds the fourth
  admission), or reuse wrongly refused (every real network's own URLs
  refused).
- Conditions checked: (a) 4th fit refused — D2 assert, case T1a;
  (b) reuse free — `maySiteTakeUrl` carrier arm, case T1b;
  (c) ledger unchanged — refusal precedes `updateNetworkLedger`/`appendFileSync`,
  byte compare in T1a.
- Red at planning: run `cap-tests-red` exit 1 — engine committed
  `cycle_id=f868…` (fit) instead of refusing.

### C2 — fourth-site refresh candidate refused; one-slot run-order refusal

- Observation: `runEngine --apply` exit ≠ 0, `DILUTOR_SITE_CAP` naming
  site/idea/URL; with 2 prior carriers both sites proposing the URL, the
  later-run site (site-2) is refused and the ledger is unchanged.
- Catches: candidates unbounded (a pending idea's full candidate list
  overbooks a slot — the recorded repair route).
- Conditions checked: (a) 4th candidate refused — case T2a; (b) candidate
  reservation ordering — case T2b (site-1's candidate reservation is what
  blocks site-2); (c) ledger unchanged — byte compare.
- Red at planning: `cap-tests-red` exit 1 — `cycle_id=e0fe…` committed.

### C3 — context derives carried/keeper/remaining through the same rule

- Observation: `proposal-context.ts` stdout JSON — `site-4.dilutor_urls`,
  `over_cap_dilutor_targets`, `dilutor_url_remaining_admissions` values match
  the planted files; then an `--apply` run refreshing an over-cap target with
  an under-cap candidate exits 0 and the cycle idea carries the candidate.
- Catches: producer context drifting from the engine rule (a second
  implementation), keepers mis-ordered, remaining counts wrong.
- Conditions checked: (a) context fields correct — T3a asserts exact sets;
  (b) refresh of listed target with admissible candidate passes — T3b
  exit 0 + cycle `candidate_urls`.
- Red at planning: `cap-tests-red` exit 1 — `over_cap_dilutor_targets`
  `undefined` (fields absent).

### C4 — producer instructions state the rule

- Observation: `quickref.md` contains `DILUTOR_SITE_CAP`, "3 sites",
  `over_cap_dilutor_targets`, `dilutor_url_remaining_admissions`, reuse;
  `per-site.md` contains "3 sites" + `over_cap_dilutor_targets`.
- Catches: producer never told the rule (model writes proposals the engine
  must refuse — the whole point of the deployed route).
- Red at planning: `cap-tests-red` exit 1 — `DILUTOR_SITE_CAP` absent.

## Traced conditions (breakable states and their cases)

- T-A. Saved-file carriers feed the tally (D1). Cases T1/T2/T3 plant files
  and flip each arm; `cap-tests-red` records the natural red. Deliberate
  break at implementation: drop the seed leg → T1a/T2a commit cycles (red).
- T-B. Per-site in-run reservation (D2). Case T2b: site-2 red only if
  site-1's candidate reserved. Break: admit after validation instead of per
  candidate → site-2 passes (red).
- T-C. Pending-cycle reservations (K2, D1). Cannot break at the engine
  boundary: `openCycleId` refuses `UPDATE_CYCLE_OPEN` before the tally is
  built, so no reachable engine state validates with pending candidates.
  Cycles are still passed to keep one input contract (A,B). The reservation
  semantics themselves are proven in `dilutor-site-cap`'s criterion-5 case
  (`dilutor-site-cap.test.ts`, merged). No new case.
- T-D. Configured site with no `dilutors.json` contributes nothing (D1).
  Holds by construction in every test: the regenerated fixture ships no
  files, so all green legs pass only if absent files seed nothing. An
  unreadable file propagates the loader's `ArtifactLoadStop` — the existing
  `loadDilutors` contract, same as network-plan.
- T-E. Same function for context and engine (D3). Case T3a asserts exact
  derived values from planted inputs; the shared module import is structural.
  Break at implementation: context recomputing with a divergent rule flips
  any planted expectation (red).
- T-F. `replace_url` never reserved (D2). Guarded by check placement — the
  assert/admit runs on `candidates` only; T2b would flip if replace_url
  joined the tally (site-2's slot would vanish earlier or later).
- T-G. Context output is additive (D6). `run-fixture.ts`/`run-real-inputs.ts`
  consume context/engine unchanged; they stay green (verified at
  implementation via `test:drip-cadence`).

## Red-run records (this pass)

```
cap-tests-red — exit 1 (6 fail / 14 criterion-selected pass)
  C1a: engine committed cycle_id=f868b0ac-…, exit 0 instead of DILUTOR_SITE_CAP.
  C2a: engine committed cycle_id=e0fee54a-…, exit 0.
  C2b: engine committed, no run-order refusal.
  C3a: over_cap_dilutor_targets undefined — context fields absent.
  C3b: context leg asserts first — same absent field.
  C4: quickref.md lacks DILUTOR_SITE_CAP.
Log: implementation/check-cap-tests-red-1793304150607-707074.log
```

C1b (carrier reuse, exit 0) is the one vacuously-green leg: nothing enforces
or refuses yet, so it passes today and keeps passing when the rule lands. It
pins that the implementation never refuses a carrier's own URL.

## Open notes

- Sibling `dilutor-rebalance/brief.md` is still 0 bytes; restore from the
  same transcript record before its plan pass (F1).
- `deployed-set.ts` and `dilutor-contract.ts` get one-line signature changes
  owned here but shared with `dilutor-rebalance`; no behavioral rename.
- No env/credential blockers: `akrogon status` shows `env_names: []` and no
  `Missing:` lines; no design-named variables.

## Implementation notes

- 2026-10-29 check.repair B: scope fit/candidate duplicate detection to each idea so separate ideas can reuse a carried URL, as brief's "A URL the site already carries is always allowed" and design K1's "any page at any count" require (review B F1).
