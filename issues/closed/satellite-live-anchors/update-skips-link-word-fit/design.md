# Design: update-skips-link-word-fit

## Binding decisions, verbatim

### forks/update-word-fit.md, Taken

A's pick under Full autopilot, 2026-12-12 (signpost 1a, standing value removing over adding): an update cycle's preview lists no `client_link_sites`, so no words are judged that nothing reads. Fresh plans are unchanged. Open for the plan: whether an update cycle can add a site; if it can, only the added sites are listed (C).

Rejected: keeping the judging (paid work with no reader, and two sets of words on disk).

Dissent: none.

Correction 2026-12-12 (A, after the final-shape check, B 1 and C X1): the update-cycle rule lives inside `clientLinkSitesForPreview`, so both callers (`dilutor-fit.ts` preview and `build-pools.ts --check`) agree, and it returns an empty list, not an absent key, so `assertClientLinksUsable` refuses stray `client_links` judgments and the freeze writes no `client_links` key (an empty list only when the judgments hold one), which the field's optional schema allows (leaf review B 2, C R4).

### Signposts (A's picks, forks/signposts.md)

1a: what the client sees wins. 3a: cut at the source. 4a: a fix adds at most one step to an existing kept test, only under the keep rule.

Excluded here: forks/anchor-source.md and forks/retired-evidence-keys.md (owned by update-keeps-live-anchors).

### Standing design

/home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md

Reading for this leaf: proof is a recorded run of `dilutor-fit.ts` preview and check on a throwaway network built with existing helpers, red on base (the update preview lists the sites) and green after; criterion 2 is the same run on a fresh network. At most one step in the kept dilutor-fit test under the keep rule. No outside call.

## Leaf architecture

- Owned: `clientLinkSitesForPreview` (the one place the update-cycle rule lives, returning an empty list, B 1 and C X1) in `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`, its callers in `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` and `build-pools.ts` (unchanged unless the plan finds they need the ledger passed in), and `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md`.
- How the preview knows it is an update cycle: the ledger it already reads (`drawSeedHash(ledger, ...)`). Open for the plan: the exact ledger fact that marks an update cycle, matching what `network-plan.ts` uses for `updateRun`.
- Open for the plan: whether an update cycle can add a site; if it can, only added sites are listed.
- Consumers: `missingClientLinkWords` in `dilutor-fit.ts` and `build-pools.ts` find nothing to require; `assertClientLinksUsable` in `dilutor-contract.ts` refuses stray `client_links` against the empty list; the freeze writes no `client_links` key (an empty list only when the judgments hold one), which the field's optional schema allows (leaf review B 2, C R4).
- Excluded: `network-plan.ts` (owned by update-keeps-live-anchors).
