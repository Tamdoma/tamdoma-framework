# Merged notes: operator-network-spread (maps A, B, C as blind fork notes)

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md, 2026-11-19, main 34b0efd19. Tags show which slots wrote each line.

## Fork 1: provider-exclusion (#730)

### Q1.1 Where does the exclusion list live?

- 1a A per-network config field `excluded_providers` (A, C as one source).
  - Cost: the whole config is hash-locked at init, so a later edit halts `CONFIG_HASH_MISMATCH` (init.ts:206-207, network-plan.ts:624, dilutor-contract.ts:169-171) (B, C).
  - #730 was found at content-verify, after init, so this option could not have taken the fix (B).
- 1b A per-network operator file `00-network/excluded-providers.json`, read by default path like `operator-ranking.json` (build-providers.ts:482-484) (B, C).
  - Not hash-locked. A change reaches the plan because `providers` feeds the plan input hash (network-plan.ts:646-650) (B).
  - Cost: it does not carry to the same client's next network (A).
- 1c A repo-level operator file beside the network folders, at the control root's parent `.spec/workspaces/seo/satellite-network/` (`networkControlRoot('')`, init.ts:123), read by every network of this consumer repo (A).
  - Survives reruns, re-entry and the same client's new networks, which matches the seed's Expected line (A).
  - Cost: each client repo still keeps its own list of the other clients (A).
- 1d A D1 `network_clients` table in the team hosting ledger, written at init and snapshotted to `00-network/sibling-clients.json`, plus a CLI backfill of about 35 clients (C).
  - Automatic across clients (C).
  - Cost: a live D1 schema change and a backfill only the operator can run (B, C).
  - Proof is limited to `memoryHostingLedger` under the hard limits (B, C).
  - Every ledger method sends `CREATE TABLE IF NOT EXISTS` through `ensure()` (index.ts:138-163), so even N5's "read-only" query sends DDL (B).
  - The ledger stores no client name or domain today (index.ts:25-33, 140-163) (A, B, C).
  - Precedent against it: cross-network-design rejected team D1 state (forks/diversity-source.md Taken 1a) (B).
- Picks: A 1c. B 1b, with 1d as an operator question (Q1). C 1d plus 1a plus 1b.

### Q1.2 What is matched?

- 2a Website host only: equal to the listed domain or a subdomain of it, `www.` stripped (A, B, C).
  - `website.value` is required on every observation (provider-observations.schema.json:143-165) (B).
  - Host equality has one right answer.
- 2b Plus a normalized business-name equality (B, C).
  - Covers a business whose website is a shared platform page (B), and DBA variants (C).
  - Cost: the name is model-recorded. Equality on it stands in for "same business", which standing-design's script-check line refuses (A).
  - The existing client match is exact `client.name` (build-providers.ts:233-240) (B, C).
- 2c Plus place id (C).
  - Only the `/maps/search/` URL form carries `query_place_id` (build-providers.ts:129-141). Not dependable (B).
- Picks: A 2a. B 2a+2b. C 2a+2b+2c.

### Q1.3 Where does it bite?

- 3a `buildProviders` drops matching observations before the `min_providers` count and the ranking, prints each one, and `validateProviders` refuses a listed provider in any providers.json (A, B).
  - Late discovery then routes through `--check` exit 4 STALE to a rebuild, with no research rerun (build-providers.ts:510-555, SKILL.md Process step 2) (B).
  - The count must move after the filter (build-providers.ts:418-425) (B).
- 3b The build halts `PROVIDER_EXCLUDED` and the search step repairs the observations (C).
  - Cost: dead-ends on late discovery, because preflight exit 1 halts (B).
- 3c The search subroutine is also told the list, so no Maps read is spent on it (B as leaf L2, C).
  - This is model-facing. provider-observations.json in the fixture is a recorded research output (fixture-network/README.md "Recorded inputs") (B).
  - No recorder script exists for the search stage (`.claude/workflow/scripts/record-*`: none for providers) (A, C).
- The client listed in the exclusion file halts, naming the entry (A, B, C).
- Picks: A 3a. B 3a+3c (separate leaf). C 3b+3c.

## Fork 2: identity-text (#732)

### Q2.1 What removes the cross-network repeat class?

- 1a Reporter patch: `excluded_identity_ids` plus 40 records (all three reject it).
  - It runs out after about 4 networks of 10 (A, B, C).
  - It is hash-locked on initialized networks (B, C).
  - It moves every draw pin (A, B, C).
  - Records ed-21 to ed-40 use care-service wording against the neutral-identities contract (closed neutral-identities brief.md:4) (B).
  - Hunks match main byte for byte (B F12, C 4.3).
- 1b A cross-network draw record in D1 plus a bigger pool. It still runs out at 350 draws (A, B, C).
- 1c The writer writes the About H1 at write time (A).
  - Defeated: sitemap.json, schema.json and `pages_sha256` in dilutor-eligibility and topic-facts freeze before content-prep, which splits the planned title from the rendered H1 (C).
- 1d Network-authored `about_title` per site, written in research and frozen under `00-network/`. The id draw is unchanged and the catalog loses `about_title` (B).
  - Precedent: discovery/topic-ownership is a network-wide model pass frozen by build-pools.ts (B, C).
  - The id pins stay (select-identity.test.ts:168-177) (B).
- 1e Whole identities authored per site (title, reason, focus, method, voice) and frozen, retiring the static draw (C).
  - Also removes homepage-angle likeness (C).
  - Cost: every page brief carries `site_reason` (page-brief.ts:107-117), so every recorded fixture page goes stale (B).
- Picks: A 1c (withdrawn after C's freeze-order finding, so A now leans 1d). B 1d. C 1e.

### Q2.2 How does `site_reason` stop being copied?

- 2a The writer rule changes from "state only their editorial_identity field" (page-kind-about.md:19, page-kind-home.md:19) to expressing it in the page's own words. About and home recordings re-record (A, B, C).
- 2b A per-network `site_reason` (C under 1e).
- 2c A script check that no body sentence equals the field. This is a new gate with no decision naming it (B).
- Picks: A, B 2a. C 2a and 2b.

### Q2.3 Where is the network title written, and how is it proven?

- 3a A new discovery subroutine plus a new recorder (B, C). A new recorder is machinery, so it needs a prerequisite leaf (A).
- 3b Inside the existing discovery/topic-ownership session, written into topic-ownership-judgments.json and frozen by build-pools.ts, re-recorded by the existing record-topic-ownership.ts under an N1 grant (A, after reading record-topic-ownership.ts:1-17).
  - The fixture network's ownership record is hand-written (fixture-network/README.md "Recorded inputs"). Seeding it with today's drawn catalog titles keeps the fixture About pages unmoved (C's seeding idea).
- Pick: A 3b.

## Pitfalls (merged)

- Excluded count drops a city under `min_providers`: the count runs after the filter and the halt names the excluded count (B, C).
- The client lists itself: halt naming the entry (A, B, C).
- Deployed networks: no migration under 6a. Kept personas keep their titles (network-plan.ts:1104-1107) (A, B, C).
- A fresh draw on a network with no title file: halt naming the file and the route that writes it. A kept persona needs none (B P6, P7, C P11).
- Two sites get one generated title: `assertAboutTitleCatalog` runs on the network file (B, C).
- Plan and preview disagree: both read one file, and `PLAN_DRAW_MISMATCH` guards it (B).
- Same-industry networks may still produce near-similar generated titles: stated as a limit (B).
- A sibling domain enters as a citation or dilutor link: not reported. Recorded only (B P5).
- Open leaf proposal-binding-scope edits network-plan.ts and site-draws.ts: rebase only, no dependency (B, C).

## Where slots differ

- Q1.1: C wants a team D1 registry, A and B keep it local. B wants per-network, A wants repo-level.
- Q1.2: B and C add name matching. A holds that it is a text match on model output.
- Q1.3: C halts, A and B filter. B and C want the search told.
- Q2.1: C authors whole identities, B only titles.
- Q2.3: only A placed the title in topic-ownership for recorder reuse.
