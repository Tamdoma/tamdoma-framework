# Provider exclusion (#730)

## Question

Q1. Where does the list of businesses to keep out of a network's provider dossier live: a per-network config field, a per-network `00-network/excluded-providers.json`, a repo-level file read by every network in the consumer repo, or a team D1 client registry?

Q2. What identifies an excluded business: website host only, or also a business name or place id?

Q3. Where does the exclusion bite: the provider build drops matching observations before count and ranking, the build halts for a research repair, or the search step is also told the list?

### Carries

- Signposts 3a, 4a, 5a, 6a and hard limits (forks/signposts.md). No seed decision section.
- Related: forks/identity-text.md (#732, same missing operator-level view).

## Findings

Merged notes with slot attribution: slots/fork-merged.md, Fork 1. Maps: slots/map-A.md, slots/map-B.md, slots/map-C.md. Rebuttals: slots/fork-rebuttal-B.md, slots/fork-rebuttal-C.md.

Rebuttal points adopted: B R1 and C 1 (the build takes no ambient repo-root read; it derives the repo-level path from the canonical network config location, and a missing file means an empty list, like `operator-ranking.json`). B R3 and C 3 (name matching is a literal operator reference, with precedent at build-providers.ts:233-240). C 4 (with 3a alone, a city that reached exactly `min_providers` through the excluded business hard-stops on `PROVIDER_SEARCH_INSUFFICIENT`, per build-providers-file.md, so the search step is told the list). B R4 (no search recorder exists, so the skip rule records nothing and its compliance is unproven).

## Taken

A's pick under full autopilot, 2026-11-19, not operator words: 1a 2a 3a.

- Q1 1a: one `excluded-providers.json` per consumer repo at the satellite-network control root's parent (`.spec/workspaces/seo/satellite-network/excluded-providers.json`). Every network of the repo reads it on every provider build. The build CLI derives the path from the canonical network config location (`<root>/<network_id>/satellite-network-config.json` → `<root>/excluded-providers.json`), and a missing file means an empty list, as `operator-ranking.json` does. `buildProviders` takes the parsed list as an option and stays pure.
  - Reason: it survives reruns, re-entry and the same client's new networks. It needs no shared state and no live call (signposts: simplicity, removing over adding).
  - Rejected: per-network file (does not carry to the next network); config field (hash-locked after init); team D1 registry (live schema change, credentials at research time, operator backfill).
  - Standing dissent: C (team registry). Recorded only, as an operator question in the pass-end line.
- Q2 2a: each entry is `{domain?, name?, reason?}` with at least one of domain or name.
  - Domain matches the website host or a subdomain of it, `www.` stripped, case-insensitive.
  - Name matches exactly, case-insensitive, with trimmed and collapsed whitespace.
  - Rejected: domain only (shared platform hosts), place id (only one URL form carries it, build-providers.ts:129-141).
- Q3 3a:
  - `buildProviders` drops listed observations before the `min_providers` count and the ranking, and prints each drop.
  - Validation refuses a listed provider in providers.json, so `--check` returns STALE and a late addition rebuilds without new research.
  - An entry matching the network's own client halts, naming the entry.
  - An under-minimum city halts, naming the excluded count.
  - search-providers.md reads the same file and skips listed businesses before any Maps read.
  - Rejected: halt-and-repair (dead-ends on late discovery).
- Binding avoidance mechanisms (from the round's pitfalls):
  - Test configs outside the canonical layout see an empty list.
  - The client-listed halt.
  - The excluded-count halt.
  - The search skip is the model's instruction. Its compliance is unproven because no search recorder exists and the fixture list is empty.

Correction 2026-11-19 from final-shape check (A's pick under full autopilot, not operator words; slots/final-check-B.md, slots/final-check-C.md):
- STALE comes from the rebuild comparison, not from validation. `runCheck` rebuilds through `buildProviders` and compares with the frozen file (build-providers.ts:533-552), so the filter alone makes a late addition exit 4. `validateProviders` is not changed: a refusal there exits 1 (build-providers.ts:583-587) and it has one-argument callers (provider-contract.test.ts:126-172) (B PD1, C P2).
- `buildProviders` stays pure. It returns the dropped entries to the CLI, which prints them on a build only. `--check` stdout keeps its single verdict line (C P1).
- The path derivation applies only when the config file is named `satellite-network-config.json` and its folder name equals `network_id`. Fixture `control/` configs therefore see an empty list (B, C P3).
- The client-listed halt runs before the no-review-city early return (build-providers.ts:409-412) (C P4).
- A late addition that drops a city under `min_providers` gives `--check` exit 3 (`MISSING providers <city>`). That routes to `discovery/search-providers`, which is told the list, instead of exit 1 dead-ending (build-providers.ts:514-528) (B PD2). A fresh build under minimum still halts, naming the excluded count.
- When the list holds a domain entry, a provider website that does not parse as a URL halts `PROVIDERS_SCHEMA_INVALID`, naming the provider. Without this it ends in a TypeError (B PD3).

Correction 2026-11-19 from leaf review (A's pick under full autopilot, not operator words; slots/leaf-review-B.md, slots/leaf-review-C.md):
- `buildProviders` keeps its `ProvidersFile` return. A sibling pure function returns the dropped entries for `main` to print. 27 call sites expect the return type (C L1-1).
- run-satellite-live-replay.ts uses the canonical layout (run-satellite-live-replay.ts:352). Its scratch root holds no list, so it sees an empty one (B PL1, C L1-2).
- Exit 3 `MISSING providers <city>`:
  - SKILL.md step 2 and kit/quickref.md name the new verdict (B PL3, C L1-3).
  - search-providers.md gains a top-up rule for it: keep the recorded observations and add providers for the named city only. The rule is model-facing and unproven.
- One path rule in two homes: search-providers.md states the CLI's two conditions verbatim (file name, folder equals `network_id`) (B PL4).
