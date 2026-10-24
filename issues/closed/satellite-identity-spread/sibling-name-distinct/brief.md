# Brief: sibling-name-distinct

## What

The shared draw preview allocates every site's `business_name` so no two sites in one network clash under the name rule, using one pure name function exported from `generate-persona.ts`. Unaffected peers' recorded names, snapshot-covered sites' recorded names and every configured `business_name_override` are reserved before any automatic draw. A site whose first candidate does not clash keeps it. network-plan writes the allocated name and its draw-mismatch check covers `business_name`. Candidates are traversed exactly, so a failure means no renderable name clears the reserved names; it is the site's preview failure, network-plan halts on it and `build-pools --check` refuses the same pool bytes (A,B,C). This leaf consumes deployed-persona-keep: a snapshot-covered site's kept persona carries its recorded name (A,B,C).

## Why

#322: in a 10-site network, sites 7 and 8 got "Patient Lip Enhancement Desk" and site 9 "Plain Lip Enhancement Desk". Nothing reserves or compares peer names (`generate-persona.ts` `renderBusinessName`, `network-plan.ts` `peerState`). The name is also the fresh home page title (satellite-page-titles).

## Done-criteria

1. A 10-site, one-topic network shaped like #322 (three `patient_teacher` `local_qa` sites) plans with no two names clashing under the rule.
2. The rule's binding examples hold: each listed clash pair clashes and each listed pass pair passes.
3. Every site whose base-commit name clashes with no earlier or reserved name gets the same name as on the base commit, and every site's cell, `persona_id` and `voice_seed` match the base commit.
4. An update where an affected site precedes an unaffected peer in config order never gives the affected site a name that clashes with the peer's recorded name; a snapshot-covered site keeps its recorded name.
5. A drawn name never takes a configured override's name, even when the override's site comes later in config order; two overrides on different sites that clash, or an override clashing with another site's recorded name, halt naming both sites (A,C).
6. Name allocation given pool data too small for the reserved names reports the failing site with need and have and reuses no name; with the real pools a 20-site one-topic network allocates every name (A,B,C).
7. A site failure from name allocation stops network-plan before any persona or site artifact is written (the existing failed phase-log entry stays) and makes `build-pools --check` refuse, reached through an override clash on the real entries (A,B).
