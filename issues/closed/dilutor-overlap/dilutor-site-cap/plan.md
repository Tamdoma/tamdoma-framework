# Plan: dilutor-site-cap

One shared rule — a dilutor URL may sit on at most 3 sites — enforced at the
plan draws: the fitted fresh draw (`allocateEligibleDilutors`), the
appended-page draw (`allocateDilutors`), and the pending-candidate tally that
reserves URLs before they land in files. The cap counts *site* admissions, not
page uses: a site that already carries a URL reuses it freely; only a new
site–URL pair needs projected carriers below 3. Sibling leaf
`dilutor-rebalance` owns the repair path (opener CLI, candidate filter, verify
halt); `dilutor-cadence-admission` owns the cadence engine. This leaf ships
the rule, the shared helpers and the draws both leaves build on.

## Handoff note (F1)

All three dilutor-overlap leaf briefs landed 0 bytes on disk (open issues and
the chart-door scratchpad). This leaf's `brief.md` was reconstructed verbatim
from the chart-door transcript (record 517 writes, 577 review corrections,
590 `(A,B,C)` tags) and written back. `dilutor-rebalance/brief.md` and
`dilutor-cadence-admission/brief.md` are still empty; both siblings are
`blocked-by: dilutor-site-cap` per their state.yaml, so this does not delay
them, but their plan/implement passes need the same restore before they can
read a brief.

## Read-first

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` —
  `allocateEligibleDilutors` (~line 261): per-page `digestMod` counts,
  `hashOrder(eligible, '', seed).slice(0, count)` draw, the
  `INSUFFICIENT_AUTHORITIES` refusal shape; `allocateDilutors` (~line 214):
  appended-page draw with `excludeUrls`; `hashOrder`/`digestMod` helpers.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` —
  `planSites` draw loop: `preservedDilutors` (line 385) for update sites,
  `allocateEligibleDilutors` call (~1005), appended-page block (~1027–1049:
  `usedUrls`, `state.fitBySlug` verbatim branch, `allocateDilutors` call),
  `affectedSet` partitioning. `runPlan` (519) picks `affected` for fresh vs
  update runs.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` —
  home of the new rule module (already holds `loadDilutorEligibility`).
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` —
  `loadDilutors`/`parseDilutors`; `ArtifactLoadStop` codes
  `DILUTORS_MISSING`/`_UNREADABLE`/`_INVALID` come from
  `_shared/libraries/artifact-contract.ts` `loadJsonArtifact`.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` —
  `UpdateCycle`/`CycleSite` (`state: 'open'|'deployed'|'discarded'`),
  `dilutor_refresh` idea `{replace_url, candidate_urls}`, `outcome.status
  'pending'` — the reservation input.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` —
  `currentSnapshot(networkId, siteId)`; the new `deployedSiteIds` helper sits
  beside it (new `lib/deployed-set.ts`).
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`
  `main` (~lines 85–99) — the inline deployed-set loop being moved.
- `.claude/skills/_shared/scripts/site-draws.ts` — `drawSeedHash`
  (ledger `config_hash` is the update-run seed), `readPlanCitations`.
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` —
  the staging harness (`stage`, `buildInputs`, `seedFitted`, `writeEligibility`,
  `runPlan`, `siteDilutors`, `citations`) the new cases reuse.
- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`
  — `makeRepo`, `seedThreeSites`, `writeEligibility`, `runOpener`, `lastCycle`.
- `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/files/seo/satellite-network/fixture-network-2026-q1/00-network/` —
  `dilutor-eligibility.json` (4 sites, 75 pages, 82 URLs, every set ≥ 2) and
  `citations.json` for the criterion-3 real-pool fill.
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test`
  paths need `./`.

## Decisions

- **D1. Rule module in `dilutor-contract.ts`.** Pure functions over parsed
  inputs, exported for plan, verify, both openers and cadence:
  - `DILUTOR_MAX_SITES_PER_URL = 3` (code constant, no config field).
  - `projectedDilutorTally({savedFiles, cycles}): Map<string, Set<string>>` —
    URL → carrying site ids. `savedFiles` is `{site_id, urls: Set<string>}[]`
    (parsed outside); `cycles` contributes each `candidate_urls` URL of every
    `dilutor_refresh` idea with `outcome.status === 'pending'` on sites whose
    `state === 'open'`. Rejected/done ideas and deployed/discarded sites
    reserve nothing (a deployed site's pending idea is already counted through
    its file or is no longer live).
  - `admitDilutorUrls(tally, siteId, urls)` — mutates in place; the same-run
    reservation.
  - `maySiteTakeUrl(tally, siteId, url)` — true when the URL's carrier set
    already contains `siteId`, or its size is below the constant.
  - `dilutorKeepers(carriers, deployedSet, configOrder)` — deployed carriers
    in config order, then never-deployed carriers in config order, first 3.
    Consumed by `dilutor-rebalance`, not this leaf's draws.
  - `dilutorsUrlSet(file)` — URLs a `DilutorsFile` records.

- **D2. `deployedSiteIds` in `lib/deployed-set.ts`.** One async helper over
  `{networkId, config, ledger}` — or whatever minimal shape the callers share —
  implementing the moved rule verbatim: `09-deploy` completed `phase_log`
  entry or non-null `currentSnapshot`. `predeploy-dilutor-swap.ts` `main`
  calls it; behavior is byte-identical (C7 test pins the three cases: ledger
  entry, snapshot-only, neither).

- **D3. `allocateEligibleDilutors` gains a takeable predicate.** Signature
  gains a trailing `takeable?: (url: string) => boolean`; when absent the
  draw is today's (tests and any non-plan caller keep working). When
  present, per site call the allocator keeps a `siteTaken` set: each page's
  ordered `hashOrder(eligible, '', seed)` list drops a URL only when
  `!siteTaken.has(url) && !takeable(url)`; every drawn URL joins `siteTaken`.
  This makes K1 exact — a site reuses a URL it drew earlier in the same call,
  and the caller's predicate is just `maySiteTakeUrl(tally, siteId, url)`.
  The `INSUFFICIENT_AUTHORITIES` detail gains `at_cap`: the eligible-order
  list of URLs skipped for the cap (empty list when the shortage is a plain
  fit shortage). Existing fields (`site_id`, `page`, `subject`, `need`,
  `candidates`) stay; `candidates` keeps counting the filtered remainder.

- **D4. `allocateDilutors` unchanged; callers widen `excludeUrls`.** The
  appended draw already accepts `excludeUrls`; `planSites` computes the site's
  not-takeable set (`citations` URLs failing `maySiteTakeUrl`) and unions it
  into `usedUrls` for the call. `allocateSiteLinks` fallback needs nothing —
  its only `dilutors`-absent callers are tests (`link-allocator.test.ts`,
  `dilutor-liveness.test.ts`); the live call at network-plan.ts:1007 always
  passes the file. (Closes design open question 2.)

- **D5. `planSites` builds the tally once per run.**
  - Fresh run: seed from every unaffected peer's
    `<artifactRoot>/<site>/04-content/dilutors.json` read through the
    `existsSync` → `loadDilutors` pair: absent file contributes an empty set,
    unreadable/invalid propagates the `ArtifactLoadStop` halt. Then process
    affected sites in config order; after each site's file is produced,
    `admitDilutorUrls` its drawn URLs.
  - Update run: seed from *every* configured site's saved file (affected
    included) — same absent-vs-unreadable rule — before any appended draw.
    Per affected site, `state.fitBySlug` URLs admit to the tally before that
    site's drawn appended pages draw; a fit page keeps its recorded URLs
    verbatim regardless of the cap (cadence validated them when the proposal
    was recorded). Then the appended draw runs with the D4 exclusions.
  - `preservedDilutors` itself stays as-is (it is the write-side copy for
    update sites and already halts on missing files; the tally seed uses its
    own read so a configured site with no file contributes nothing).
  - `checkDrift` is unaffected: appended pages are new slugs absent from the
    snapshot sitemap, so no snapshot-covered page draws through the changed
    path. Confirmed by the C4 test running a real update plan end to end.
    (Closes design open question 1.)

- **D6. Refusal detail.** A page whose filtered eligible set is short refuses
  `INSUFFICIENT_AUTHORITIES` with `{site_id, page, subject, need, candidates,
  at_cap}`. No wider remedy exists — wider fit only, per K9 wording owned by
  the rebalance leaf.

- **D7. Test placement.** New file
  `.claude/skills/arch-plan-satellite-network/test/dilutor-site-cap.test.ts`
  (contract + allocator boundary, fixture pool). Extended:
  `dilutor-fit.test.ts` (three cap cases on the real `runPlan` plumbing),
  `write-satellite-content/test/predeploy-dilutor-swap.test.ts` (snapshot-only
  C7 leg). Serial-solo implementation: one unit owns the rule module, helper,
  allocator signature and plan threading — all small, all interdependent.

- **D8. Test-commit order.** The three test files land first (red: new
  exports absent; C1/C3b/C4 fail on uncapped behavior). C2, C7 and all
  pre-existing tests stay green — they pin unchanged behavior. Product code
  lands second and turns the file green.

## Interfaces

- `allocateEligibleDilutors(pages, siteId, citations, dilutorRange, seed, now,
  eligibleBySlug, takeable?): DilutorsFile`
- `allocateDilutors(... , excludeUrls?)` — unchanged signature; callers widen
  the set.
- `deployedSiteIds(args): Promise<Set<string>>` — new lib export.
- `projectedDilutorTally | admitDilutorUrls | maySiteTakeUrl |
  dilutorKeepers | dilutorsUrlSet | DILUTOR_MAX_SITES_PER_URL` — new
  `dilutor-contract.ts` exports; `dilutor-rebalance` and
  `dilutor-cadence-admission` import the same set.

## Done-criteria → tests and proof commands

Runner: `akrogon run-check --name <label> -- bun test --isolate
./.claude/skills/arch-plan-satellite-network/test/<file> [-t <name>]` (and the
write-satellite-content file for C7). Every leg ran during this pass; logs
under `implementation/check-*`.

### C1 — capped fresh draw keeps counts and reuse

Cases (real `runPlan`, fixture plumbing):
- C1a, extension of existing criterion-1 test (`dilutor-fit.test.ts`): all-
  eligible four-site pool → every `dilutors.json` URL appears on ≤
  `DILUTOR_MAX_SITES_PER_URL` sites; at least one URL lands on exactly 3
  (K10's measured draw); reuse/uniqueness/count legs unchanged.
  Red today: constant absent (export missing → `undefined` comparison).
- C1b (`dilutor-site-cap.test.ts`, `criterion 1 reuse arm`): a carrier reuses
  its URL at cap; a non-carrier cannot newly take it.
  Red today: exports absent.

### C2 — below cap, draws identical

- `criterion 2 (cap)` in `dilutor-fit.test.ts`: per-site eligibility
  restricted so each URL is eligible on ≤ 2 sites; after `runPlan`, every
  written entry equals `hashOrder(eligible,'',seed).slice(0,count)` — the
  uncapped draw. Green today (correct regression leg: absent predicate keeps
  today's draw). Stays green iff the cap skips nothing below it.

### C3 — real-pool fill, refusal detail

- `criterion 3 fill` (`dilutor-site-cap.test.ts`): the real judged pool fed
  straight to `allocateEligibleDilutors` at `{2,2}` fills all 75 pages with no
  URL on > 3 sites. Red today (exports absent).
- `criterion 3 (cap)` in `dilutor-fit.test.ts`: a page whose only eligible
  URLs are planted on 3 sites → `runPlan` halts `INSUFFICIENT_AUTHORITIES`
  with `details` naming site, page, subject, need, `candidates: 0`,
  `at_cap = [the two planted URLs]`; no `dilutors.json` written for the site.
  Red today: plan completes (verified, exit 0 instead of halt).

### C4 — fresh-arm skip; update run: preserved seed + pending + fits

- `criterion 4 fresh arm` + `refusal detail` (`dilutor-site-cap.test.ts`):
  draw simulation — a 4th site skips a URL admitted by 3 earlier draws;
  an all-at-cap page takes only its takeable remainder.
  Red today (exports absent).
- `criterion 4 (cap)` in `dilutor-fit.test.ts`: real update run. First plan
  builds the network; the test then plants urlX (top-2 draw priority, forced
  via `hashOrder` on site-3's seed) into sites 1/2/4's files, urlW into a
  pending `dilutor_refresh` candidate on open cycle sites 1/2/4, and
  `dilutor_fit` URLs on a site-3 appended article. Shrunk `citations.json`
  (`{urlX, urlW, urlG, free0, free1, free2}`) makes the uncapped draw take
  urlX deterministically — it does today (verified red: the drawn page
  contains urlX and urlW). Under the cap: fit page verbatim (including
  urlG/free0 joining the tally before the drawn page), drawn page takes only
  takeable URLs at its `digestMod` count.

### C5 — pending-candidate tally; absent file carries nothing

- `criterion 5` pair in `dilutor-site-cap.test.ts`: open-cycle pending
  candidates reserve their site (rejected and deployed-entry ideas don't);
  a site with no saved file seeds nothing. Red today (exports absent).
  The absent-vs-unreadable halt itself rides the existing `loadDilutors`
  contract — no new test; the tally seed only adds the `existsSync` guard.

### C6 — keeper order

- `criterion 6` in `dilutor-site-cap.test.ts`: mixed deployed/never-deployed
  carriers → deployed first, then config order, capped at 3. Red today
  (exports absent).

### C7 — deployed-set helper, unchanged behavior

- `criterion 7` in `predeploy-dilutor-swap.test.ts`: site with a snapshot
  tree and no `09-deploy` entry lands in `not_covered` (deployed), not the
  cycle. Green today — pins the moved helper's semantics; the move itself is
  verified by the suite staying green with `main` calling the lib function.

## Deliberate-break evidence

- B1 (C1/C4, draw ignores cap): today's code is the break — C4's forced
  at-cap URLs land in the drawn page (verified in log).
- B2 (C5, pending candidates ignored): contract-level — call
  `projectedDilutorTally` with `cycles: []` against the same open cycle;
  reservations vanish, `maySiteTakeUrl(site-4)` flips to true. Reviewed at
  contract level rather than a source edit (the tally builder is one
  function; a missing cycle walk is visible in the red/green pair).
- B3 (C4 fit-URLs-not-admitted): untestable at single-site scope — no second
  appending site can consume a freed slot (site-4 cannot host new_article
  page kinds; sites 1/2 lack hub parents in the fixture). The fit-page
  verbatim leg pins the K-correction behavior that matters; the admission
  ordering is contract-covered via `admitDilutorUrls` sequencing in D5.
- B4 (C6 keeper order): temporary `dilutorKeepers` returning plain config
  order (deployed not first) → `criterion 6` red. Run at implementation when
  the function exists.

## Doc surface

- `arch-plan-satellite-network/SKILL.md` — if it describes the dilutor draw
  rule, add the cap sentence (check for a draw description; minimal edit only
  if the rule is already documented there).
- `write-satellite-content/SKILL.md` — no change (helper move is internal).
- No separate design doc; the rule module's exports are self-describing.

## Blockers / open notes

- F1 (above): sibling briefs empty — restore from transcript before their
  plan passes; not blocking this leaf.
- Sibling imports: `dilutor-rebalance` (K4,K5,K7,K8,K9) and
  `dilutor-cadence-admission` (K6) import `dilutor-contract.ts` helpers; the
  export set in D1 is the contract they build against — do not rename.
- `onThree >= 1` leg in C1a relies on K10's measured result (the fixture pool
  fills at 3 sites max with the real seed). If implementation's seeding
  differs and lands no URL on exactly 3, weaken to `<= cap` only and note it.

## Red-run records (this pass)

```
CONTRACT FILE — run-check cap-contract — exit 1
  SyntaxError: Export named 'admitDilorUrls'/'DILUTOR_MAX_SITES_PER_URL' not
  found in dilutor-contract.ts — natural red (planned API absent).
C1a — run-check cap-c1 — exit 1
  criterion 1 fails: maxSites undefined (constant absent); reuse legs pass.
C2 — run-check cap-c2 — exit 0
  sub-cap draws identical (correct green regression leg; 96 expects).
C3b — run-check cap-c3b — exit 1
  'plan completed' instead of INSUFFICIENT_AUTHORITIES — at-cap skip absent.
C4 — run-check cap-c4 — exit 1 (deterministic)
  drawn page took [urlX, urlW]: 3-carrier URL + 3-pending-candidate URL both
  drawn. Exact red the cap fixes.
C5/C6 + reuse arm — red via cap-contract run (exports absent).
C7 — run-check cap-c7 — exit 0
  snapshot-only site counts as deployed today; pins helper semantics.
EXISTING LEGS — run-check cap-fit-all — exit 1
  only the 3 new cap cases fail; all pre-existing tests green (8 pass).
TYPECHECK — bun run hooks:typecheck — clean.
```

## Implementation notes

- `siteTaken` in the allocator is a per-call `Set`, not a tally write: the
  tally admits once per *site* after its file is drawn (D5), so a site can
  never consume its own slot mid-draw.
- `freeRanked` derivation in the C4 test mirrors the allocator's pool filter
  exactly (same `hashOrder` + same exclusion set); if `allocateDilutors`
  gains the takeable param (D4 alternative accepted: filter inside the
  caller-side `excludeUrls` union), the test needs no change — it asserts
  outcomes, not the exclusion mechanism.
- The shrunk `citations.json` in C4 is written after the first `runPlan` —
  `readPlanCitations` reads it live per run, and update-site preserved files
  don't re-validate against it.
