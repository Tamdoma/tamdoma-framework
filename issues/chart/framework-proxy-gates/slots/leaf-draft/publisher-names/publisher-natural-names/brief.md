# Brief: publisher-natural-names

## What

topic-facts stores the publisher's real name, not a hostname, so `unknownProperNoun` passes correctly cited publishers and still refuses invented ones. `CAPTURE_MIN_CHARS` stops deciding whether a capture is usable; capture length prints.

## Why

Satellite writers could not name correct publishers such as Cleveland Clinic: the stored publisher field holds a hostname (topic-facts.ts, page-brief.ts), so the allowlist refuses the real name (#635). The 2000-character capture floor has no source; a fact's excerpt must still occur verbatim in its capture and the status must be 2xx.

Blocked-by: satellite-research-counts (outputs consumed are named in the design).

## Done-criteria

1. A satellite brief built from a capture of a named publisher carries the publisher's name, and copy naming it passes `unknownProperNoun`, while a name absent from the facts still fails. Proof: own test with a fail-first case from #635.
2. A 2xx capture under 2000 characters supplies a fact whose excerpt it contains; a fact whose excerpt is absent still halts `TOPIC_FACTS_INVALID`; capture length prints in the record. Proof: own test, both cases.
