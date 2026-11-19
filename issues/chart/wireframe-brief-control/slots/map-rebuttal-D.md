# Map rebuttal, slot D (2026-11-19)

## Disagreements

### D1. F3 citation (`claim_records`, source becomes `client_fact`) cannot catch the failure it is added for
- Fact: A's pick drops the card `claim` flag and any `CLAIM_UNBACKED` refusal (`slots/map-merged.md` "A's proposed picks" F3, 2026-11-19). Nothing then forces a claim topic into `claim_records`. A pool model that misjudges a claim as neutral simply does not list it and hosts it as consensus, exactly as today. Evidence that misjudgment is the live risk: RC6 in the same merged map (2026-11-19).
- Fact: for a listed topic, the existing `resolve` checks only that the cited file exists, plus a non-empty top-level YAML key when `#key` is given (`.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` `resolve`, read 2026-11-19). Buffalo ownership and years sit in markdown that lists them as unverified and conflicting (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/shared/business/business/info.md`, read 2026-11-19), so citing that file passes.
- Fact: writing the record ref into `source` overwrites the topic's evidence provenance with a second fact in the same field, and assembly gives every sub-point of the topic that same source (`.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` `pageSection`, read 2026-11-19). The writer chart's approved T1 treats topics sharing a `source.ref` as one subject (`issues/chart/writer-follows-spec/forks/seed-decision-722.md` T1, 2026-11-19), so unrelated claim topics citing one record file merge into one subject for the writer.
- Consequence if built: a misjudged claim such as "15+ years" passes the gate wearing a `client_fact` source, its sub-points inherit record backing they may not have, and the sidecar gains a second topic list to keep in sync. The citation adds a halt and a shape change without checking the one thing that matters, whether the record actually says the claim.

### D2. F4 "no sub-point filter" leaves operator and evidence bans half-applied
- Fact: assembly filters only hosted parent topics against the page's banned set; the card sub-points it then expands into `required_topics` are not filtered (`.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` `pageSection`, read 2026-11-19). The banned set includes operator `prohibited_topics` from overrides (same file, `prohibitedTopics` build, read 2026-11-19).
- Fact: "claims are their own topics" is a future topic-card instruction. Cards already recorded, and any card where the model still bundles a claim as a sub-point, keep the bundled form until that read's card unit reruns (`INTAKE.md` #712 observation, 2026-11-19).
- Consequence if built: an operator who bans a topic text that also appears as a sub-point of another hosted topic still sends it to the writer as a required topic. That is the #713 defect class, an operator fix silently missing pages, left in the same function this chart is already rewriting (`forks/seed-decision-713.md`, 2026-11-19). The filter is deterministic text matching in a script, not a new judgment gate.

### D3. F6 U2 recorded only keeps a known wrong provenance in every brief
- Fact: contracts define consensus and rare by how many winning pages hold the topic (`.claude/skills/arch-create-wireframe/kit/contracts.md` §Source Tiers, read 2026-11-19), but assembly stamps the section's tier on every topic in it while already holding the per-topic counts map and a `row()` lookup (`.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts`, read 2026-11-19).
- Fact: "no consumer branches on the tier" (`slots/map-merged.md` F6, 2026-11-19) is a statement about today's code. The briefs are permanent artifacts other charts read; place-pages and writer work both consume these sources (`issues/chart/place-pages/CHART.md` Destination, 2026-11-19).
- Consequence if built: the #713 leaf rewrites `pageSection` and knowingly re-emits a tier that misstates the evidence for every mixed section. Any later stage that starts trusting `source.kind` inherits wrong values that were one lookup away at creation.

## No disagreement

- F1 O1: no disagreement.
- F2 sidecar only: no disagreement.
- F3 pool decides, topic-card splits, B's typed list rejected: no disagreement apart from D1.
- F4 waive or operator prohibit, no new enum: no disagreement apart from D2.
- F5 and the non-library reading of Done-when: no disagreement.
- F6 U1 recorded, U3 moot under F1 O1, U4 in #712 leaf, U5 recorded: no disagreement apart from D3.
- Leaves with no blocked-by edges, including A's correction of my #712 proof edge: no disagreement.
