# Fresh client-link words judged on update runs

## Question

Q3 · network-research judges new `client_links` words on an update run, and `network-plan.ts` ignores them when `updateRun`. Keep or stop?

### Carries

Signpost 1a. forks/anchor-source.md.

## Findings

slots/forks-merged.md Q3. `dilutor-contract.ts` `clientLinkSitesForPreview` fills `client_link_sites` for every fresh preview; `dilutor-fit.md` asks the model to judge words for each listed site; `network-plan.ts` skips `dilutor-eligibility.json` when `updateRun` (A, B, C).

## Taken

A's pick under Full autopilot, 2026-12-12 (signpost 1a, standing value removing over adding): an update cycle's preview lists no `client_link_sites`, so no words are judged that nothing reads. Fresh plans are unchanged. Open for the plan: whether an update cycle can add a site; if it can, only the added sites are listed (C).

Rejected: keeping the judging (paid work with no reader, and two sets of words on disk).

Dissent: none.

Correction 2026-12-12 (A, after the final-shape check, B 1 and C X1): the update-cycle rule lives inside `clientLinkSitesForPreview`, so both callers (`dilutor-fit.ts` preview and `build-pools.ts --check`) agree, and it returns an empty list, not an absent key, so `assertClientLinksUsable` refuses stray `client_links` judgments and the freeze writes an empty list.

Correction 2026-12-12 (A, after leaf review B 2 and C R4): the freeze writes no `client_links` key when the judgments hold none (an empty list only when they hold one); the field is optional, so stray words are still refused by `assertClientLinksUsable`.
