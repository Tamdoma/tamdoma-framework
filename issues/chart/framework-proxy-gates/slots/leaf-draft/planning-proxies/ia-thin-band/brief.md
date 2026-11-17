# Brief: ia-thin-band

## What

The IA merge decision applies the operator's bands (3+ shared pages merge, 0-1 keep, else model) to every pair, including pairs with a read under 3 competitors. Today a thin read returns shared 0 and is forced to keep; this leaf computes the real shared count for thin reads. The thin flag stays for title suggestions.

## Why

The thin band below 3 competitors is "the planner's pick" (arch-research-keywords/data/settings.yaml), not the operator's E9 answer, and E9 calls a thin read inconclusive while the code forces keep (audit-B P15).

## Done-criteria

1. A pair whose read has under 3 competitors gets the band its real shared-page count gives: 3 or more merge, 0-1 keep, 2 model. Proof: own test in the IA band test with one fail-first case.
2. For a model pair the IA session decides merge or keep on the printed counts and records the reason where it already does (`arch-create-ia/subroutines/mapping/local-pages.md` record). Proof: function checks on the record; reviewing seat reads it on an existing recording. No paid call.
