# recorded-pair-key: A's notes (2026-11-08)

## Pick

Re-derive the pair on every non-update rerun from current inputs, then compare the re-derived pair with the recorded pair with `generated_at` and every `verified_at` masked. Equal: keep the recorded bytes (no restamp, the reason the branch exists). Different: write the re-derived pair. The key is the derivation itself, so every input (drawn pages, fit eligibility, citations, placement, anchor type, client target URL, count range, seed) is covered without a hand-kept input list.
Cost: a framework release that changes allocation rules rewrites the pair on a rerun even when no input changed. That is loud (content-verify's planned-pages checks, PLAN_DRIFT for snapshot sites), and a rerun of network-plan on a planned network is rare.

## Rejected

- Slug equality of both files against the drawn sitemap, in order (reporter's measured patch). Fixes the reported case but misses a changed `client_target_url`, a changed placement or anchor type (assignSiteAnchors runs across all sites, so one site's redraw can move another site's anchor), and changed eligibility. Leaves the failure class open (signpost 5a).
- A recorded input hash stored in the files. Needs a schema bump and a hand-kept list of inputs that can drift from what the allocator really reads.
- Halt on mismatch and ask for a manual rebuild. Signpost 4a: no new repair commands; the rerun itself is the existing recovery.

## Evidence

- better-than-training · network-plan.ts planSites, recorded branch `if (!updateRun && isPlanRecorded(ledger))` loads both files with no comparison; the else branch is allocateEligibleDilutors + allocateSiteLinks over `state.drawnSitemap` (read 2026-11-08).
- better-than-training · link-allocator.ts: the only non-seeded values are `generated_at` and `verified_at` from `now`; allocation is hashOrder/digestMod over seed. network-plan.test.ts "a rerun with the same --now produces byte-identical artifacts" shows determinism for equal inputs.
- better-than-training · allocateEligibleDilutors refuses INSUFFICIENT_AUTHORITIES when a page's eligible set is short (eligibleBySlug.get(slug) ?? []).
- better-than-training · network-plan.ts fit gate: on a recorded network `expectedSites = recordedFitSites(...)`, i.e. the fit is checked against the recorded 03-ia/sitemap.json, not this run's draw. site-draws.ts header and issues/closed/recorded-plan-fit/recorded-fit-pages/brief.md say why (old networks' redraws fail or differ).
- operator-tier report · #574: sites 1-4 and 8-10 stayed byte-identical under the reporter's patch; the review sites 5-7 rebuilt.

## Pitfalls

1. Fit ordering deadlock (new, material). On a recorded network the fit binds the recorded sitemap. A rerun that redraws a site's pages finds no eligibility for the new slugs, so a correct re-derive halts INSUFFICIENT_AUTHORITIES in phase A, before the new sitemap is renamed into place. dilutor-fit then binds the same old recorded sitemap again, so the halt can never clear. The reporter escaped only because the buggy rerun wrote the new sitemap first. Removed by a separate fork (below); the leaf cannot ship the key without it.
2. Restamp churn: masking `generated_at`/`verified_at` before comparing keeps unchanged sites byte-identical. Done-criterion: an unchanged rerun with a different `--now` leaves both files byte-identical.
3. Appended pages and swaps run after the branch on the base pair; the comparison applies to the base allocation only, so appended dilutors and applied swaps keep today's behavior.
4. Update runs keep the live dilutors file verbatim; the key does not touch `updateRun`.
5. Snapshot sites: checkDrift still compares staged files to the snapshot, so a deployed site whose pair would change halts PLAN_DRIFT as today.

## Question the fork does not ask

How does a rerun that redraws a site's pages on a recorded network get a fit for those pages? Options I see: network-plan checks the fit against the drawn pages of affected sites and halts PLAN_FIT_STALE naming them; and dilutor-fit's recorded selection binds, per site, the pages the next network-plan would draw when that draw is certified, keeping the recorded sitemap otherwise. Needs its own fork.
