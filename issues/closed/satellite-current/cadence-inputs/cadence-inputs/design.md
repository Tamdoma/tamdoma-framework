# Design: cadence-inputs

## Binding decisions, verbatim

### Drip inputs
Verbatim from [drip-inputs](../../../../chart/satellite-current/forks/drip-inputs.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-current/slots/forks-merged.md) and [B rebuttal](../../../../chart/satellite-current/slots/forks-rebuttal-B.md).

1. Paths: the engine resolves config and ledger only through `network-paths.ts` by network id, matching init and the shared ledger readers (B R1, A). No `--network-config-path` or `--ledger-path`: a cadence-only override could commit to a ledger the next phase never reads. #214's flag request is superseded by this choice. Noncanonical consumer layouts need separate adoption evidence and are off route.
2. Domains derive from the ledger. Candidates come from the frozen research citations with their source fields. No provisioning step and no copied lists (A,B).
3. Bans: one policy list in the control config. `[]` is valid, a missing list still fails. Sibling exclusion derives from the ledger. Config changes respect the `config_hash` refusal (A,B).
4. Page inventory stays derived from sitemap and weave manifest. Missing expected published pages fail against the deployed snapshot. Valid empty work passes (B).
5. Schema and runbook drop the obsolete page-inventory fields and name the canonical files (B).
6. The approved-pool envelopes, their preflight rules and their uses at E:709 and E:919 are retired by cadence-ideation together with the producer that replaces them, never before (B R2).
7. Rejected: a provisioning step (second copies that go stale), explicit path flags (second authority), relabelling research `observed_at` as a curation date (B).

### Other satellite-current decisions
Excluded: owned by the sibling leaves cadence-capture, cadence-ideation.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the committed pilot-trials snapshot, the input to network-plan (`.claude/workflow/scripts/fixtures/pilot-trials/snapshot/`: canonical config, ledger, research outputs, no site artifacts), restored as `run-satellite-live-replay.ts trial` restores it (`restoreSnapshot`, state checked at `:1659`), then the existing deterministic network-plan invocation (`:1195`) writes sitemaps and site artifacts. It holds no content or deployment, so weave manifests, bodies and deployed snapshots are labelled synthetic additions, and the approved-pool envelopes come from the existing fixture generator, labelled, until cadence-ideation retires them (B F1, F4).
- Synthetic, labelled: the empty ban policy, missing policy, added ledger site, removed published page and wrong-network variations.
- Deterministic code, so no model run.

## Leaf architecture
Owned surfaces: `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (argument parsing, config and ledger resolution, `validatePreflight` domain, ban and page rules, inventory completeness), `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (ban policy, page-inventory fields at `:342`, `:347`), `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/skills/write-satellite-publish-cadence/SKILL.md` and `admin-satellite-publish-cadence/SKILL.md` path lines, the cadence tests and fixture generator, `.claude/workflow/scripts/run-satellite-update-replay.ts` config alias seeding and its banned-domain and site-domain preflight (`:1607`, `:1667-1669`), the schema's `banned_outbound_domains_path` and `site_domain_list_path` requirements (`:345`) and affected config fixtures (B F3).

Literal interfaces: `networkConfigPath` and `networkLedgerPath` (`.claude/workspaces/seo/satellite-network/lib/network-paths.ts:12-18`), frozen citations (`.claude/skills/arch-discover-providers/scripts/build-pools.ts:569`), deployed snapshot (`.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:20`), `config_hash` refusal (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:105`).

States and their consumers: none new. Consumers: the cadence engine and cadence-ideation.

Exclusions: the approved-pool envelopes and their rules (cadence-ideation), ideation, recency, `--network-config-path` and `--ledger-path`, noncanonical consumer layouts.

Dependencies: none.

Open for the plan: the control config key name for the ban policy.
