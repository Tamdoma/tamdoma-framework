# Config evolution

## Question

Q1 (#302): Configs written before dda95eaaa carry `drip_cadence.banned_outbound_domains_path`, `site_domain_list_path`, `page_inventory_path_pattern` and `page_inventory_freshness_threshold_days`, and lack the now-required inline `banned_outbound_domains`. Their bytes are hash-bound (`config_hash`, `_identity_binding_hash`). How does an in-flight network with such a config load and continue, and what happens to the banned-domain policy its old path file holds?

Q2: The README rule (`.claude/workspaces/seo/satellite-network/README.md` section `## Schema Versions`) says a required-field change bumps `_schema_version`, and nothing enforces it. What, if anything, keeps the next config schema change from breaking in-flight networks the same way?

Q3 (#304): One network must link different sites to different client pages (2 sites to each of 5 location pages in a 10-site network). Where does a per-site client link target live in the config, and what single rule decides which value a site uses?

Q4 (#304): Which consumers follow a per-site target, and which stay on `client.primary_site`: link allocation and anchors, `schema-mapper.ts` JSON-LD client identity, audit origin checks, provider and gate checks? May a per-site target sit on a different origin than `client.primary_site`?

Q5: How does the work split into leaves, and how is each part proven?

### Carries

- Lock, satellite-network-operations [config-migration](../../satellite-network-operations/forks/config-migration.md) Taken (operator 2026-09-13, "4a"): load-time schema validation in `readSatelliteConfig` only; a migration walk is foreclosed.
- Lock, satellite-current [drip-inputs](../../satellite-current/forks/drip-inputs.md) Taken 2-3 (A's autopilot pick, 2026-10-18): domains derive from the ledger, no copied lists; bans are one policy list in the control config, `[]` is valid, a missing list still fails; config changes respect the `config_hash` refusal.
- Precedent ba0d5b76c: retired `approved_*_pool_path` keys kept schema-optional, `deprecated: true`, ignored.
- Opening map C2 and B rebuttal R3, R6: [map-merged](../../satellite-audit-blockers/slots/map-merged.md), [map-rebuttal-B](../../satellite-audit-blockers/slots/map-rebuttal-B.md).
- Operator autopilot words, verbatim in [INTAKE.md](../INTAKE.md) `## Source: operator 2026-10-19 autopilot`.

## Findings

Peer exchange: [A](../slots/config-evolution-A.md), [B](../slots/config-evolution-B.md), [merged](../slots/config-evolution-merged.md), [B rebuttal](../slots/config-evolution-rebuttal-B.md).

- Research Q1: better-than-training, git dda95eaaa, d0e4ab171, ba0d5b76c (read 2026-10-19): before d0e4ab171 the engine read `banned_outbound_domains_path` through `resolveFromCwd` and required it non-empty; dda95eaaa dropped four keys under unchanged 0.6.0 with `additionalProperties: false`; B's Ajv probe: the historical fixture fails the current schema with exactly five violations. Recorded paths are repo-relative `.spec/...` (example at dda95eaaa~1). Changed: legacy ban policy must be read, not ignored.
- Research Q2: better-than-training, `satellite-ledger.ts:253-286` one const 0.6.0 schema; both drip shapes exist under 0.6.0. Changed: guard the behaviour with frozen configs, not a version stamp.
- Research Q3/Q4: better-than-training, `network-plan.ts:605,916`, `link-allocator.ts:170,333-359`, `schema-mapper.ts:380`, `build-providers.ts:390`, `audit-core.ts:1050,1651,1836` (read 2026-10-19): one URL feeds every allocator call; the rendered-link gate filters by host only. Changed: added a full-href compare.
- No local consumer copy of the held CVVA network was found under `/home/ivan/Work` (search 2026-10-19).

## Taken

2026-10-19, A's pick in autopilot (not an operator answer): `1a 2a 3a 4a 5a`, after the merge and B's rebuttal.

1. Legacy configs load unchanged. The schema accepts `banned_outbound_domains_path`, `site_domain_list_path`, `page_inventory_path_pattern` and `page_inventory_freshness_threshold_days` as deprecated optional properties. Exactly one ban source is present, the inline `banned_outbound_domains` or the legacy path, and both or neither fail at the shared config boundary; `[]` is valid. One resolver returns the ban list (the inline array, or the legacy file's `domains`) and is used by `proposal-context.ts` and `run-drip-cadence.ts`; the engine still rejects a banned target at apply. A relative legacy path resolves against the repo root, an absolute path is used as is; a missing or malformed legacy file refuses, naming the path. The three other retired keys are ignored. The config object is never rewritten, defaulted or deleted, so `config_hash`, seeds and `_identity_binding_hash` hold. Limit (B R1): a legacy relative path that only resolved from a non-root cwd is not supported. Reason: keeps the operator's no-migration lock and drip-inputs Taken 3 (missing list fails). Rejected: missing = `[]` (drops policy), rewrite and rebind (lock 4a, changes seeds), refuse until hand edit (edit breaks binding), prioritised dual sources (two authorities), hash excluding `drip_cadence` (re-hashes every live network).
2. Frozen historical configs (pre-dda95eaaa and current inline 0.6.0), kept separate from current examples, run in the blocking checks through `readSatelliteConfig`, the canonical hash and the ban resolver; a newly required unsatisfied field turns them red. 0.6.0 stays. Rejected: docs only, a version-bump check (0.6.0 already holds both shapes), a schema-diff linter.
3. Optional `sites[].client_target_url`; effective target = site value ?? `client.primary_site`, resolved once in planning and passed to `allocateSiteLinks`, never written into config. Not in `per_site_overrides`. Adding or changing it on a bound network remains a hash mismatch. Rejected: overrides or both surfaces, a network-level table.
4. Routing only: link-plan `client_url`, client link URLs and URL-derived anchor handling follow the effective target; naked anchor text stays the hostname. JSON-LD client identity, author url/sameAs, provider discovery and dossier stay on `client.primary_site`. The target must share `primary_site`'s normalized origin, validated at the shared config boundary before writes. The audit's rendered client-link check compares the full href with the planned URL. Rejected: cross-origin targets, identity following the target, allocation-only change.
5. One issue `satellite-config-evolution`, two parallel leaves, no blocked-by: `legacy-config-compat` (1, 2) and `site-client-target` (3, 4). Proof through existing suites and deterministic stage fixtures; no outside calls or paid launches. Adoption into the held CVVA consumer network is A's scope choice to leave off route (B R2): its binding state is unknown, and these leaves do not claim to unblock it.

Standing dissent: none beyond B R1 and R2, both taken into the pick.

