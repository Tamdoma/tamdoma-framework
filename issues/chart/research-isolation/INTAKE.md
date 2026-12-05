# Intake: research-isolation

## Scope

Split from parked-needs at its shared opening map, 2026-12-03 (A, Full autopilot). Reports: Tamdoma/tamdoma-framework#856. Destination repo: framework. Base: satellite-state-truth/forks/unit-outputs.md (Q3 read scope landed; Bash isolation off route; provenance rule rejected at :62).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#856
- Operator: 2026-12-03 door messages (needs answers and switch-on), copied from parked-needs/INTAKE.md

## Source: operator 2026-12-03 door messages

Needs answers: "n5 - they're already there. I approve the buffalo-live-readback | n6 - they seem to be good, but you can always check if they need to be improved | n7 no test deploys, do your best | n8 yes, allowed | n9 - agents can read other people's folders for this particular task."

N8 follow-up: "try doing it without me, pleas"

Switch-on, answering A's question "Should I start the chart pass for #795, #809 to #811, #848, #855, #856 and #858 now, on Full autopilot with B and C?": "yes, go full autopilot"

## Source: Tamdoma/tamdoma-framework#856

# Satellite network-research worker built its pools from another client network in a sibling folder; build-pools and every check passed and only the operator caught it

Source: Tamdoma/tamdoma-framework#856
URL: https://github.com/Tamdoma/tamdoma-framework/issues/856

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11`, the first `network-research` run (2026-11-17, release 9c8aae0f4) read other client repositories next to the consumer repo. The worker transcript shows it loading `provider-observations.json` and `pool-observations.json` from one sibling med spa client, listing that network's page records by group, and then loading QA questions from three sibling networks and citations from a list of ten. The resulting page records, subjects and sources were reused from the sibling network. The run logged `result: DONE`, `coverage: complete`, and all checks passed. The operator rejected the topics and the phase was redone.

The r1 handoff did not tell the worker to use other networks. It did mention that prior networks halted INSUFFICIENT_AUTHORITIES and asked for enough citations. The r2 handoff explicitly forbade reading, copying or adapting other networks' pools. The r2 result shared 2 of 65 topics word for word with the sibling network.

## Location

- `.claude/skills/arch-discover-providers/SKILL.md`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`

## Reproduction

Run `network-research` in a consumer repo whose parent folder holds other consumer repos with satellite networks in the same industry. Seen once. Whether it repeats is not known.

## Expected behavior

Research for a network comes from that network's own web search, and reuse of another client's research is not recorded as complete.

## Urgency

High. Reuse gives different clients' networks the same topics, titles and sources, and crosses client boundaries. Workaround: put a "do not read other networks" line in the research handoff by hand and compare afterward.

## Suspected cause

The worker has Bash and can read the parent folder. The skill has no text naming other networks or sibling folders as out of bounds: a search of arch-discover-providers at upstream main 093980a491 for "other network", "another client", "sibling", "other client" and "cross-network" returned one unrelated hit. The pool rules require an https `source_url` and `observed_at` on each entry. A copied entry also has these, so it can satisfy them. The citation quantity pressure in the handoff may have contributed.
Whose view: both. The operator rejected the reuse, and the agent traced the mechanism.
Files read: search-pools-citations.md (search hits) and the SKILL.md tools line, from upstream ref 093980a491; the r1 worker transcript, handoff and log.
Not inspected or would disprove: whether `build-pools.ts` compares observations to the session's own searches.
Related reports: Tamdoma/tamdoma-framework#730 (closed, another client ranked as a provider), #732 (closed, editorial identities repeat across one operator's networks), #575 (closed, design recipes converge across clients); different mechanisms. Searched Tamdoma/tamdoma-framework for "research reuse", "page records another client", "topic reuse networks", "sibling network pools", all states, limit 6.

## Agent findings

- Shared opening map: parked-needs/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md (2026-12-03, main 7277b65be1).
