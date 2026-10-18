# Merged fork map: satellite-current

Sources: [forks-map-A.md](forks-map-A.md), [forks-map-B.md](forks-map-B.md). Repo at origin/main edf36f806. E = `run-drip-cadence.ts`, NP = `network-paths.ts`.

## System
- Config: v2 keeps `satellite-network-config.json` and `ledger.json` in the control root (NP:12-18). E:773-774 reads `network-config.json` and `ledger.json` under `--network-root`. Nothing writes that file. B P4 reproduced the halt (A,B).
- Page inventory is already derived from sitemap and weave manifest (E:414). The intake's `page-inventory.json` is obsolete. A's copied-inventory concern does not apply (B S4).
- Site domains duplicate the ledger (E:790-792) (A,B).
- Pools: research freezes sourced citations (BP:569) without `topic_category`, rationale or curation dates, which E:120, E:139 and E:548 require. No production writer of the approved envelopes exists. The missing piece is a judgment, not a copy (B S5-S6).
- Bans: E:544 rejects a valid empty list (B P6). Two representations are unioned (E:791) (A,B).
- Ideas: canned file or hard-coded drafts (E:585-602, E:660, E:687, E:715). The admin skill calls E over Bash and forbids Skill. No v2 cadence phase (A,B).
- Recency: E:403 reads per-site `drip-history.json` that nothing writes (B F4).
- Wrong sensors: the update replay seeds a config alias and canned ideas (UR:1667, UR:1675), and the cadence suite generates its pools, bans and domains (`regenerate-fixture.ts:98-136`). Every check feeds the engine what production never makes (A,B).

## Forks
- Q-paths:
  - B O3: canonical resolution through NP plus explicit `--network-config-path` and `--ledger-path` (#214), repo-relative, network identity checked before mutation, site artifacts and snapshots still by network id (B D1).
  - A: canonical resolution by network id only. Flags invite a second config authority, and the #214 layout (`pbn-network-config.json`) predates v2.
- Q-inputs: E derives domains from the ledger and candidates from the frozen research citations. The approved-pool envelopes are removed as inputs. Topical fit and authority judgment move into the cadence producer per proposal, not into a second pool file (B O2, A; envelope removal proposed by A).
- Q-bans: one policy list in the control config, `[]` valid, missing still fails. Sibling exclusion derives from the ledger. Respect the `config_hash` refusal (B D2, A).
- Q-ideation: the admin entry dispatches the existing `write-satellite-publish-cadence` model skill (Sonnet 5.5 high), which saves a structured proposal. E validates and commits it. A missing production proposal fails. Canned output stays for tests only. No stub (B O5, A).
- Q-update-fit: the same producer judges appended-page and swap dilutor fit, and network-plan's append and swap paths consume it (`network-plan.ts:1122`, `:1131`). Existing allocations stay. The current-body dilutor choice stays (B D3, F3). This absorbs the satellite-plan-fit off-route referral (A,B).
- Q-recency: derive refresh and link recency from the ledger cycles E already writes, not an unwritten history file (B F4, A pick).
- Q-boundary: E derives domains from URLs, checks pool membership and page identity, and binds proposals to their inputs (B F5). Missing expected published pages fail against the deployed snapshot. Valid empty work passes (B F6).

## Proposed leaves
1. cadence-inputs (#188, #214): paths, derived domains and candidates, ban policy, schema and runbook alignment, recency from ledger. Deterministic, proven against real framework-produced network artifacts (B L1, A).
2. cadence-capture (prerequisite): a bounded local capture from the normal admin entry through proposal, append and swap, stopping before purchase and deploy, with no canned ideas (B L2, P3).
3. cadence-ideation (#188): producer dispatch, proposal boundary, update fit, recordings and replay. Blocked by 1 and 2 (B L3).

## Proof
- Launch: admin is Opus 5.5 medium (`admin-satellite-publish-cadence/SKILL.md:11`), the cadence skill Sonnet 5.5 high, both via `--dangerously-skip-permissions` (`session-trace.ts:161`). Opus medium is recorded in satellite-plan-fit. Sonnet high is pending the operator probe.
