# Design: provider-exclusion-list

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, A's picks)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### #730 provider exclusion (issues/chart/operator-network-spread/forks/provider-exclusion.md)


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

### Split (issues/chart/operator-network-spread/forks/split.md)


A's pick under full autopilot, 2026-11-19, not operator words: **1a**.

Reason: signpost 4a and 5a. A refused paid launch parks only the re-record. #732 stays open until both its literal footprints are gone, the reason sentences being the last.

Rejected: 1b, which parks the deterministic title leaf on a grant it does not need.

Recorded only: #732's Expected line asks for no repeated identity draw across networks. The taken design lets ids repeat with no literal footprint. Homepage-angle convergence is under Off route.

Excluded: forks/identity-text.md (leaves network-about-titles and about-reason-own-words).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: the filter is a script decision with one right answer, a literal comparison against the operator's list (host equality, exact normalized name), with precedent in the exact client-name match. The search skip is a model instruction. It records no choice, and no done-criterion rests on it. Proofs are synthetic observations built in the test, with no live call and no model stage. No real client names or review text in fixtures.

## Leaf architecture

Owned: `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`buildProviders`, a new sibling pure function for the drops, `runCheck`, `main`), a new `schemas/excluded-providers.schema.json`, `subroutines/discovery/search-providers.md`, `subroutines/finalize/build-providers-file.md`, SKILL.md (Process step 2 and its checklist line, provider build inputs), `kit/quickref.md` (the `--check` exit lines), and the skill's tests.

- File shape: `{ "entries": [ { "domain"?: string, "name"?: string, "reason"?: string } ] }` with at least one of domain or name per entry, closed schema. The CLI parses it once at the boundary.
- Path: the CLI derives `<root>/excluded-providers.json` from `--network-config` only when the file is named `satellite-network-config.json` and its parent folder name equals `config.network_id`. Otherwise, or when the file is absent, the list is empty, as `operator-ranking.json` is optional.
- `buildProviders(observations, config, opts)` takes the parsed list in `opts` and keeps its `ProvidersFile` return, because 27 call sites across 13 files expect it. A sibling exported pure function returns the dropped entries for the same inputs. `buildProviders` filters through it, and `main` calls it to print the drops on a build. `runCheck` keeps its single verdict line.
- Order in `buildProviders`: config validation, then the client-listed halt (before the no-review-city early return), then the filter, then the `min_providers` count and the ranking.
- `runCheck` under-minimum: when the rebuild would halt under minimum and at least one exclusion applied in that city, print `MISSING providers <city>` and exit 3. Consumer: SKILL.md Process step 2 routes exit 3 to `discovery/search-providers` then `finalize/build-providers-file`. Step 2, its checklist line and kit/quickref.md gain the new verdict string. search-providers.md gains a top-up rule: on `MISSING providers <city>`, keep the recorded observations and add providers for the named city only. The rule is model-facing and unproven, like the skip rule.
- search-providers.md states the list path with the CLI's two conditions verbatim (file name `satellite-network-config.json`, folder name equals `network_id`), so script and session read the same file or none.
- `validateProviders` is unchanged. Its one-argument callers (arch-differentiate-satellite-anatomy provider-contract test) stay valid.
- Callers that pass no list keep main's behavior: record-topic-ownership.ts (`buildProviders(obs, config, {minProviders: 8})`) and every test caller. run-satellite-live-replay.ts runs the CLI on a canonical-layout config (run-satellite-live-replay.ts:352) in a scratch consumer that holds no list, so it sees an empty list. Open for the plan: whether a cadence or update replay invokes the CLI on a canonical path whose root could hold a list.
- Exclusions: no config schema change (hash-locked at init), no hosting-ledger change, no search recorder, no change to provider-observations.json schema.
