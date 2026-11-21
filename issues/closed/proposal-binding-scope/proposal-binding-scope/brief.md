# Brief: proposal-binding-scope

## What

`readRecordedDilutorFits` (.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts) binds a drip proposal only to open-cycle entries that carry a `new_article` idea, for both callers: `network-plan.ts` and the site-draws preview (`previewSiteDraws` in `_shared/scripts/site-draws.ts`). Entries opened or added by republish or the predeploy dilutor swap, and drip entries with no `new_article` idea, plan with no binding. A bound drip entry still refuses when its proposal entry changed.

## Why

Several writers fill `suggestions_sha256`; only drip apply stores a proposal hash. The reader checks every open entry, so a republish into an open drip cycle refuses PROPOSAL_BINDING_MISMATCH (Tamdoma/tamdoma-framework#725), and because drip-proposal.json is never removed, any later republish or swap cycle on a network that once ran drip refuses the same way. The binding only protects recorded fits, which are read only for `new_article` ideas.

## Done-criteria

1. An open drip cycle whose drip-proposal.json lists every site, with one site holding a bound `new_article` idea, one site added by `republishSite` and one site added by the predeploy dilutor swap, plans without PROPOSAL_BINDING_MISMATCH through `network-plan.ts` (a real plan run and `--preview`) and through `previewSiteDraws` called directly, and the real plan run gives the bound site's appended page its recorded fit. Proof: own test, failing on main first. [corrected: B D2, C 1]
2. A cycle opened by `republishSite` on a network whose drip-proposal.json remains from a closed drip cycle plans through `network-plan.ts` and `previewSiteDraws` without PROPOSAL_BINDING_MISMATCH. [corrected: B D1, rebalance covers only never-deployed sites, which no proposal lists] Proof: own test, failing on main first.
3. A bound drip entry carrying a `new_article` idea whose proposal entry was edited after apply still refuses PROPOSAL_BINDING_MISMATCH naming that site, through `network-plan.ts --preview` and through `previewSiteDraws` called directly. Proof: own test with one deliberate break (dropping the check) turning it red.
