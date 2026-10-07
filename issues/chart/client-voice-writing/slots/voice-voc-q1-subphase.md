# voice-voc Q1: research subphase (A draft for one focused check)

Operator 2026-10-07, verbatim: "1 - No it doesn't. We always force it to do it. It does have a mechanism for doing it itself, but please look into it. Basically the point is that we need to think about this from a systemic level. It's a stock and flow thing. The flow needs to be dynamic. Meaning all the other inputs can be either manual by us or by the agent itself if we ask of it. But the research should come at that specific point some time. Probably as a subphase after everything else is filled out. Look at the subphase mechanism."

This supersedes voice-voc-q1-reshape.md (inline research). Fixes from the earlier checks still apply where named.

## Live surface (A)
- Filling mechanism: info-gathering is a user phase. The orchestrator gathers by conversation or files (workflow/orchestrator/startup.md:55-104) and writes the business folder only when asked, allowed by business-write-gate.ts:309-310 (Write and Edit, Bash denied :305-307). Nothing runs research by itself.
- Subphase mechanism: sequential blueprint phases named `<base>-<suffix>`, with `scope` for same-skill disambiguation (schemas/blueprint.schema.yaml:49) and `route:` for dispatch sub-phases (workflow/orchestrator/parallel.md:363-370). Intermediate skill subphases auto-advance without typed confirmation (local-business-website.md:1578, phase-decomposition-rules.test.ts:227).

## System view
- Stock: the business folder (client knowledge). Every input in it has a dynamic inflow: the operator, or the agent when asked, during info-gathering.
- Customer research is a stock in the same folder with one fixed inflow: a subphase that runs once the other inputs exist, because it needs offer, audience, location and competitors.
- Outflow: every writing lane reads the folder. Reuse holds the stock: the file records the offer and audience it was built from and is reused while they match.

## Proposed shape
1. Blueprints LBW, NBW, ECOM and landing add `info-gathering-research` directly after `info-gathering`: skill phase, `checkpoint: false`. The next operator stop (IA checkpoint, landing's next checkpoint) shows the research with the rest.
2. Owner: one new single-purpose skill (proposal `write-research-voc`). Not a route on write-content or write-draft-landing-copy, since both lanes use it and a route would give a copy skill a second job.
3. Output stays in the stock: `/.spec/shared/business/voc/research.md` (landing already lists it, advertising-landing-page.md:394-395). business-write-gate opens for this subphase only to its declared output path, with symlink and from-client denials kept (B F5).
4. Method, entries, no-useful-quotes outcome, testimonials canonical path, voc-mining.md as the one method file, domain-routing.md:54 change: as recorded in the voice-voc fork Findings (reshape check).
5. Plumbing (from final-shape check): journey-strategy-buildout anchor moves after the subphase, new PCC rows without renumbering, index pins, phase-actor total, reference-index skill count, `voc_research_path` dependency key with producer_skill, business_data_path stays producer null.
6. Phase 1 text in all four blueprints says inputs come from the operator or the agent on request. Research is the subphase's job.

## Check
Report only disagreements or gaps with file:line evidence, under 15 lines, codes F1..Fn:
1. Does a skill phase named `info-gathering-research` fit the subphase mechanism and its tests, or does the naming or scope rule require something else?
2. Is the scoped business-write-gate opening sound, or does another hook (validate-orchestrator-work skill-output rules, deliverable verification) block or misclassify a skill output in the business folder?
3. Anything in the shape that is wrong or missing.
