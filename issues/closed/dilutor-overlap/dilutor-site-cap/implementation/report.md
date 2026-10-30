# Implementation report: dilutor-site-cap

Mode: serial-solo (plan D7 — one unit). No workers, no sub-briefs.

## Changed files and reasons

- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` —
  new shared rule block: `DILUTOR_MAX_SITES_PER_URL = 3`,
  `DilutorTallyInput`/`DilutorTally`, `projectedDilutorTally` (saved files +
  pending `dilutor_refresh` candidates on open cycle sites),
  `admitDilutorUrls`, `maySiteTakeUrl` (K1 carrier reuse), `dilutorKeepers`
  (deployed first in config order, then config order, first 3),
  `dilutorsUrlSet`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` —
  `allocateEligibleDilutors` gains optional trailing `takeable?` predicate:
  per-page `hashOrder(eligible,'',seed)` list drops URLs not in the per-call
  `siteTaken` set and failing the predicate; `INSUFFICIENT_AUTHORITIES`
  details gain `at_cap` (skipped URLs in eligible order) while `candidates`
  counts the filtered remainder. `allocateDilutors` unchanged.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` —
  `planSites` builds `dilutorTally` once: fresh runs seed unaffected peers'
  `04-content/dilutors.json`, update runs seed every configured site's file
  (absent → empty, unreadable → `ArtifactLoadStop` halt); fitted draw gets
  `maySiteTakeUrl` predicate; appended-page block admits `fitBySlug` URLs
  before drawn pages and unions non-takeable citation URLs into `usedUrls`;
  each site's final `dilutorsUrlSet` admits in config order.
- `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` — new
  `deployedSiteIds(networkId, config, ledger)`: `09-deploy` completed
  phase_log entry or non-null `currentSnapshot`.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` —
  `main` calls `deployedSiteIds`; inline loop removed, same behavior.

## Commits

- `4e3e811057` test: criterion tests (planned red) + `Test-Change` trailers.
- `20d6115770` test: corrections of planned expectations (trailers cite
  real allocator semantics — synthetic URLs not in the citation pool crash
  `citations.find`; an all-at-cap page refuses rather than drawing a partial
  set; keeper order is config order not insertion order).
- `142c073739` feat: rule module, allocator predicate, plan threading,
  deployed-set helper move.

## Refresh

- Initial rebase onto `origin/main` moved base `2d6e813f3d` → `8c89b42d01`
  (planning ran on the older base; the test commit replayed cleanly).
- Post-commit refresh: already current at `8c89b42d01`; no moves after.
- Committed head: `142c073739`.

## Proof results (all on `142c073739` unless noted)

| Criterion | Command (via `akrogon run-check`) | Result |
|---|---|---|
| C1 (cap ≤3, counts, reuse) | `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts -t 'criterion 1'` + contract `criterion 1 reuse arm` | green (`impl-fit`, `impl-contract`) |
| C2 (below-cap identical) | `dilutor-fit.test.ts -t 'criterion 2 \(cap\)'` | green (`impl-fit`) |
| C3 (fixture fill + refusal) | `dilutor-site-cap.test.ts` (`criterion 3 fill`) + `dilutor-fit.test.ts -t 'criterion 3 \(cap\)'` | green (`impl-contract`, `impl-fit`) |
| C4 (fresh-arm skip; update seed/skip/fit) | `dilutor-site-cap.test.ts` (`criterion 4*` two cases) + `dilutor-fit.test.ts -t 'criterion 4 \(cap\)'` | green (`impl-contract`, `impl-fit`) |
| C5 (pending candidates; absent file) | `dilutor-site-cap.test.ts` (`criterion 5*` two cases) | green (`impl-contract`) |
| C6 (keeper order) | `dilutor-site-cap.test.ts -t 'criterion 6'` | green (`impl-contract`) |
| C7 (helper move, same behavior) | `predeploy-dilutor-swap.test.ts` full file | green (`impl-predeploy`) |
| Regression | `link-allocator.test.ts` + `network-plan.test.ts` + `dilutor-liveness.test.ts` | 99 pass (`impl-alloc`) |
| Full suite | `akrogon verify` (fresh checkout of `142c073739`) | green — `verify leaf 142c073739…: green` |
| Typecheck | `bun run hooks:typecheck` | clean |

Deliberate break B4: `dilutorKeepers` temporarily returned plain config
order (deployed not first) → `criterion 6` red (`impl-b4-break`, exit 1),
then reverted; verified green after revert in `impl-contract`.

## Proof-command corrections (plan.synthesis rule)

None: every planned command ran as written. Two planned *expectations*
were wrong and corrected under the one-wrong-expectation rule, both in
commit `20d6115770` with `Test-Change` trailers:

1. `dilutor-site-cap.test.ts` fresh-arm/refusal cases used synthetic URLs
   absent from `citations`; the allocator resolves drawn URLs against the
   frozen citation list (caller invariant `eligible ⊆ citations`, enforced
   in production by `assertJudgmentsUsable`). Cases now draw from fixture
   citation URLs; the all-at-cap case asserts the refusal details
   (`site_id`, `page`, `need`, `candidates: 0`, `at_cap` list) since the
   brief's short-page rule is a halt, not a partial draw.
2. `dilutor-fit.test.ts` criterion-1 dropped `onThree > 0` (the all-eligible
   fixture draw converges below 3 sites — plan's own caveat anticipated
   this; binding is proven by C3-fill and C4 fresh-arm) and criterion
   3-cap pins one `digestMod` count-4 page per carrier site so eligibility
   becomes carriage.

## Known limitations / unverified

- K1 reuse *within* a single draw call is exercised in product (siteTaken)
  but its explicit test arm proves carrier-reuse from the seeded tally
  (`savedFiles`), not mid-draw admission — mid-draw same-run admission
  never blocks a new admission for the same site either way.
- B2 (pending-candidate omission) was contract-covered rather than a
  source-level deliberate break; B3 (fit-URL admission ordering observable
  only with a second appending site, impossible in the fixture — site-4
  cannot host new_article kinds and sites 1/2 lack hub parents) is
  review-covered. Both were recorded as such in plan.md.
- Sibling note: `dilutor-rebalance/brief.md` and
  `dilutor-cadence-admission/brief.md` are still 0 bytes on disk; their
  plan passes need the same transcript restore this leaf's brief got
  (plan.md F1).

## Docs

- `arch-plan-satellite-network/SKILL.md` — no edit: it describes the plan
  pipeline and loader stops but not the draw rule itself, so the cap adds
  no stale sentence (plan Doc surface decision).
- No AREA.md, agent or human doc otherwise affected.

## check.fix round 1 (review-B F1)

Finding: criterion 4 did not prove recorded-fit URLs join the tally before
appended draws — B's isolated break removing the admission passed all 24
tests (`b-fit-reservation-break`).

Repair commit `bd4c9e2d40` (test-only, `Test-Change` trailer): reworked the
criterion-4(cap) case so each tally source is independently load-bearing —

- urlG plants 3 preserved carriers; the recorded fit admission is what
  makes site-3 a carrier (K1 reuse), so removing the admission makes the
  top-priority draw skip urlG. Asserted `toContain(urlG)`.
- urlW holds no saved carrier; the 3 pending `dilutor_refresh` candidates
  are its only reservation.
- The drawn slug is chosen for seeded count 2, so the drawn set is exact.

Deliberate break evidence (required by B): removing the fit-admission loop
in `network-plan.ts` turns the case red on the urlG assertion —
`check fix-c4-break: 1`; restored green — `check fix-c4-restore: 0`.
Product code unchanged in the repair (diff of `network-plan.ts` empty
after restore).

Re-proof on `bd4c9e2d40`: `fix-criteria` 24 pass / 918 expects;
`akrogon verify` green. Refresh: branch already current on `8c89b42d01`;
no rebase moves this round. The earlier B3 limitation in Known
limitations is superseded: the ordering is now test-proven, not
review-covered.
