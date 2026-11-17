# Brief: ia-thin-band

## What

The IA merge decision applies the operator's bands (3+ shared pages merge, 0-1 keep, else model) to pairs with a read under 3 competitors too. Today a thin read returns shared 0 and is forced to keep; this leaf computes the real shared count. A thin pair shares at most 2 pages, so the reachable change is shared 2 moving from forced keep to model (C, D T1). The thin flag stays for title suggestions.

## Why

The thin band below 3 competitors is "the planner's pick" (arch-research-keywords/data/settings.yaml), not the operator's E9 answer, and E9 calls a thin read inconclusive while the code forces keep (audit-B P15).

## Done-criteria

1. A pair whose read has under 3 competitors and 2 shared pages gets the model band, and one with 0 or 1 shared pages gets keep. Proof: own test at the ia-plan script boundary, fail-first (B F9, D T1).
2. For a model pair the IA session decides merge or keep on the printed counts and records the reason where it already does (`arch-create-ia/subroutines/mapping/local-pages.md` record). Proof: function checks on the record; reviewing seat reads it on an existing recording. No paid call.
3. The committed IA recordings still replay: the report states whether any recorded thin pair (Buffalo has one, Sanborn fleas) has 2 shared pages. If none does, the replay passes unchanged. If one does, its decision becomes a model choice the recording lacks, and the seat stops with the operator-blocker exit for a re-record grant rather than patching the recording (D T2).
