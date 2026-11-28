# Intake: domain-ready-resolver

## Scope

Destination: framework (registered key `framework`). Proposed grouping at open 2026-11-24 (A): #871, grouped by shared mechanism; the map may change the split. Goal: A correctly delegated domain is not reported as a delegation mismatch because of a local resolver cache.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#871
- Operator: door message 2026-11-24 "We'll chart them" (the seeds #864-#871 listed by A), then "Ok, I'm back, do it." and "and restart the two consultants in this tab. The panes are still there."

## Source: Tamdoma/tamdoma-framework#871

# domain-ready after purchase resolves nameservers through the local system resolver, so a cached ENOTFOUND halts CF_ZONE_DELEGATION_MISMATCH on a correctly delegated domain

Source: Tamdoma/tamdoma-framework#871
URL: https://github.com/Tamdoma/tamdoma-framework/issues/871

Origin repo: MDConsultingNY/essex-union-podiatry

Unverified intake.

Network `essex-union-rahway-nj-2026-11` (blueprint `satellite-network-v2`, 10 sites, renderer 1.18.1, installed release cddfcc1).

## Observation

After 10 successful registrations, the first domain-ready run failed site-10 with `CF_ZONE_DELEGATION_MISMATCH`: "Domain nameservers could not be resolved; delegation is not verifiable.", `resolve_error: queryNs ENOTFOUND`. Public DNS already returned the zone's nameservers. The local resolver still held the negative answer from before the purchase. The later read-only rerun, at 18:45Z, passed with no change.

## Location

`.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`adoptExistingZone`, `resolveNsDefault`), `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts`, `.claude/skills/_shared/libraries/cf-transport/`.

## Reproduction

1. Look the name up locally before it exists, so the resolver caches the negative answer.
2. Register it and run domain-ready while the cache holds.

Frequency: 1 of 10 sites.

## Expected behavior

A correctly delegated domain is not reported as a delegation mismatch because of a local cache.

## Urgency

Low to moderate. The money is already spent when it halts and the code name points at the wrong problem. Workaround: wait and rerun.

## Suspected cause

Supported hypothesis: the NS check uses one system-resolver lookup, and a lookup failure is reported under the same halt code as a real nameserver mismatch. #608 fixed the same class for deploy liveness only.

Whose view: agent.

Files read (installed copies in the consumer; compared with `tamdomasource/main` 31ce50938 on 2026-11-23 where stated): `domain-purchase-core.ts` lines 427-460 (same on main), `domain-ready.ts` resolver wiring, `cf-transport.test.ts` ENOTFOUND case, the purchase r2 log.

Not inspected or would disprove: the `cloudflareTransport().resolveNs` body.

Related reports: Tamdoma/tamdoma-framework#608 (closed, deploy liveness resolver), Tamdoma/tamdoma-framework#19 (closed, go-live readiness gate). Searched Tamdoma/tamdoma-framework, all states, full title and body text of all 861 reports on 2026-11-23, plus the filing account's reports since 2026-11-21.

## Source: operator door message 2026-11-24 (signposts reply, switch-on)

1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip

## Agent findings

None yet. #872 arrived in the 2026-11-24T13:01:04Z pull after the operator's "We'll chart them"; A includes it as a seed of the same uncharted set.
