# Brief: satellite-research-counts

## What

Satellite research stops refusing on sourceless counts and patterns. pool-smell phrase patterns and the 0.05 repetition share print for the pool research session; exact duplicates still halt. Provider discovery has no default minimum of 12 (a passed `--min-providers` still halts). Group minimums (3 articles, 2 comparisons) print. Error-page title tokens on citations print for the research session; non-2xx status and bot-check tokens still reject.

## Why

None of these numbers or patterns has a source (audit-B P14, P17). A correct pool with a `top-N` slug, a city with fewer than 12 providers or a group with one good record halts the build with no one able to decide otherwise.

## Done-criteria

1. A pool with a `top-N` phrase or a repeated phrase key builds, with the hits and share printed; an exact duplicate still halts. Proof: own test, one deliberate break.
2. Provider discovery with no `--min-providers` flag does not halt on the count; with the flag above the count it halts as before. Proof: own test, both cases.
3. A group below 3 or 2 records builds and prints its count. A citation whose title contains an error-page token but has 2xx status and no bot-check token passes with the token printed; a non-2xx citation and a bot-check title still reject. Proof: own test per case. A group too small for the pages it must fill still halts `PAGE_RECORD_GROUP_CAPACITY` in generate-sitemap (D R2).
4. Where a printed count or pattern feeds a keep-or-rewrite decision, the pool research session records choice, reason and evidence weighed in a field of pool observations that the observations schema accepts. Proof: own test that the schema accepts the record and build-pools reads it; Proof: the record takes function checks only (present, keys valid, reason not blank); the reviewing seat reads the recorded choice on a run the leaf makes anyway or an existing recording, and where neither exists the report states the choice is unproven. No paid call. (B F7, C)
