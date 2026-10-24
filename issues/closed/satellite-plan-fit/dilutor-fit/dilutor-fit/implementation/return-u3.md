# Return U3: network-plan eligibility consumer + verbatim update dilutors

Commit: `d4dc47ec0` (detached worktree `/home/ivan/.akrogon/worktrees/framework/dilutor-fit-u3`, one commit, no co-author)

## Changed files and reasons

1. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (only file)
   - Imports `assertFitCurrent`, `eligibleBySlug`, `loadDilutorEligibility`, `pagesHash`, `EligibilityFile` from `./dilutor-contract`, `allocateEligibleDilutors` from `./link-allocator`, `loadDilutors` from `./link-plan-contract`, `ArtifactLoadStop`.
   - New `eligibilityForSites(file, siteIds)`: keys the artifact per affected site, then per slug (`site_id/slug` prefix stripped, judged array order kept).
   - New `preservedDilutors(root, siteId)`: `loadDilutors(04-content/dilutors.json)`, re-halted as `HALT: <stop code>` naming the site and the stop's file/field message, so a missing or invalid live file never surfaces a raw ENOENT.
   - `planSites`, after the shared preview: a failed draw (`preview.sites[].status === 'failed'`) is re-raised first, with `planSiteId`, so `PAGE_RECORD_GROUP_CAPACITY`, `SLUG_POOL_TOO_SMALL` and `SLUG_POOL_MISSING` all still win over the fit gate (the per-site check in pass 1 is unchanged and remains the cast guard).
   - Fresh gate (`(initialLedger.update_cycles ?? []).length === 0` only): absent file → `HALT: PLAN_FIT_MISSING` naming the path and the resume route; `ArtifactLoadStop` → `HALT: PLAN_FIT_INVALID`; then `assertFitCurrent` with `configHash`, `sha256(raw citations.json bytes)`, `pagesHash(preview.sites)`. Sits after the preview, the pool/contact/chrome guards and the draw-failure check, before any persona draw.
   - Allocation: per affected site `allocateEligibleDilutors(drawnSitemap.pages, site_id, citations, dilutor_count_range, seed, now, fitted)` injected through `allocateSiteLinks({ ..., dilutors })`; on update runs the same field carries `preservedDilutors(root, siteId)` and the artifact is never read. `allocateSiteLinks` therefore does one draw, no throwaway allocation.
   - Appended block: `linkPlan` still gains every emitted page, but only pages the dilutors file does not already record draw (`unrecorded`), so a re-emitted `planned_slug` keeps its recorded entries instead of appending a duplicate and drifting. `usedUrls`, `allocateDilutors` arguments and `applyDilutorSwaps` are otherwise unchanged.

## Tests run

- `akrogon run-check --name dilutor-fit-final -- bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` → 4 pass / 2 fail (5a, 5b: `PLAN_DRIFT: site-1: 04-content/link-plan.json: home: page entry changed or missing`). Criteria 1, 2, 3, 6 green.
  `check dilutor-fit-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-dilutor-fit-final-1792344853586-1134099.log`
- `akrogon run-check --name plan-suite-final -- bun test ./.claude/skills/arch-plan-satellite-network/test/` → 153 pass / 4 fail (5a, 5b, plus the two test-side reds listed below). Baseline before my change was 151 pass / 6 fail; every test that was green at HEAD is still green, and `site-draws-preview` criteria 2-5, `network-plan.test.ts` (33 of 34), `link-allocator`, `appended-page-records-e2e` are green.
  `check plan-suite-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-plan-suite-final-1792344873785-1135824.log`
- `akrogon run-check --name typecheck-final -- bun run hooks:typecheck` → exit 0.
  `check typecheck-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-typecheck-final-1792344852048-1132577.log`
- `akrogon run-check --name dilutor-liveness -- bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` → 12 pass / 0 fail.
  `check dilutor-liveness: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-dilutor-liveness-1792344748176-1046627.log`
- `akrogon run-check --name contact-e2e-full -- bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` → 5 pass / 0 fail, including "a network larger than the contact pair count halts naming both counts" (`CONTACT_PAIRS_EXHAUSTED` still precedes the fit gate) and the five-site fitted plan/render chain.
  `check contact-e2e-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-contact-e2e-full-1792344764929-1048823.log`

## Known limitations

1. Criteria 5a/5b are red on a pre-existing planner defect outside this leaf's scope, as the parent confirmed. On an update run only the cycle sites are affected and the rest become peers, so `assignSiteAnchors` charges peer *placement capacity* against the type deficit (locked by `network-plan.test.ts` "anchor fallback beyond the deficit cycles placeable types, never exact_match"). In the fixture: run 1 assigns site-1 `partial_match` (all 4 sites affected, no peers); the update run assigns it `branded` (1 affected, 3 peers, `peerCapacity.home = 1` zeroes the partial deficit). `checkDrift` then halts on the link plan before the dilutor assertions. The same message fires at HEAD, before any of my changes.
   Isolation evidence: with only the link-plan branch of `checkDrift` temporarily skipped, `dilutor-fit.test.ts` was 6 pass / 0 fail, i.e. the dilutor half of both criteria is exact and only the link half blocks. That probe is reverted; the committed tree has no drift-guard change.
2. `network-plan.test.ts` "two affected sites draw disjoint record_ids, exclude the peer, and rerun byte-identical" is red: the sandbox appends spare page records after `setupNetwork` seeded eligibility, so the artifact is legitimately stale (`HALT: PLAN_FIT_STALE: pages differs`). The sandbox needs to re-seed after its pool mutation; parent owns it.
3. `site-draws-preview.test.ts` criterion 1 (baseline byte-diff) is red on the file *set*: the seeded `00-network/dilutor-eligibility.json` now appears in the artifact tree the baseline enumerates. Not a dilutor-byte mismatch; fixture re-record is parent-owned.
4. `preservedDilutors` re-halts on `ArtifactLoadStop` only; an OS-level read failure other than the loader's own cases propagates unchanged.
5. Update runs still compute (and discard) nothing extra: `allocateSiteLinks` receives the preserved file, so the shared-pool draw is skipped on update runs. No test depended on that draw firing.

## Unverified criteria

- Criterion 2 (update path) as far as update *planning* is verified only through the two blocked criteria plus `network-plan.test.ts` update tests (an open cycle affects only its sites, the re-emitted `planned_slug` replay, the peer-exclusion test) — all green. The two criteria that pin "verbatim page dilutors" end to end (5a, 5b) cannot execute their dilutor assertions until the parent restages them with every site in the cycle.
