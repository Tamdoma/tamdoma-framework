# Intake: satellite-topic-facts

## Scope

Destination (proposed, open for this chart's forks): `info_or_blog` and `local_qa` satellite pages state topic facts, each backed by checked source evidence, so a page answers its own title question, while unbacked claims stay refused. Handed under autopilot as one of nine mirrored seeds.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#380
- Operator: 2026-10-23 door pane wA:pMT, autopilot switch-on message

## Source: operator 2026-10-23 wA:pMT

I just pulled nine issues from GitHub. I need you to chart them out. Use slot B which is already an active pane inside of your herder tab. Use autopilot mode.

## Source: Tamdoma/tamdoma-framework#380

# write-satellite-content: info_or_blog and local_qa pages cannot state any topic fact, so every page is a thin "questions to ask" list while the 40 link-checked citations never reach the writer

Source: Tamdoma/tamdoma-framework#380
URL: https://github.com/Tamdoma/tamdoma-framework/issues/380

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On network `cvva-pbn-2026-q4` (vein clinic client, 10 sites: 6 `info_or_blog`, 4 `local_qa`, 0 review, Linux), content-writing finished 13 of 38 batches (about 100 of 272 pages). Every sampled page avoids stating any topic fact and only lists what the reader should check or ask a doctor.

Example: `seo/satellite-network/cvva-pbn-2026-q4/site-2/04-content/pages/are-varicose-veins-hereditary.md` is 293 words and says "This page does not give a percentage or a rule", then lists questions to ask a doctor.

An info or Q&A site that cannot state a single fact gives readers and search engines no reason to use it.

At the same time, `00-network/citations.json` holds 40 link-checked sources from arch-discover-providers (NHS, MedlinePlus, Cleveland Clinic, NIH, CDC, SVS, RadiologyInfo). They are used only as dilutor links. No writer brief or batch handoff receives them as fact sources.

## Location

- `.claude/skills/write-satellite-content/kit/quickref.md:34-35` (writing brief fact rule)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:370` (`SuppliedFacts` type)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:641,849,856` (brief fact fields)
- Blueprint `satellite-network-v2`, phases content-prep and content-writing (write-satellite-batch)

## Reproduction

1. Configure a satellite network with only `info_or_blog` and `local_qa` sites (no `review_or_comparison`).
2. Run foundation-init, network-research, network-plan, content-prep.
3. Dispatch content-writing batches.
4. Read any finished page body. It states no causes, risks, outcomes, costs, timelines or rules.

Frequency: every sampled page across 13 batches.

## Expected behavior

Info and Q&A pages can state topic facts that are backed by a checked source, so the page answers its own title question.

## Urgency

High for any non-review satellite network. Every info/QA page ships thin, which defeats the network's purpose. Workaround: none inside the framework. The operator can only supply author identity facts, not topic facts. Content-writing for this network is paused at batch 13 of 38.

## Suspected cause

The writing brief allows facts only from `supplied_facts` and `provider_context`. quickref.md:34-35: "Facts come only from the brief's `supplied_facts` and `provider_context` ... Anything those facts do not back is never stated as fact: no general claims about causes, risks, outcomes, costs, timelines or rules. Write it as what the author did (from `supplied_facts`) or as something the reader should check or ask."

Main condition: neither source can carry topic facts. `SuppliedFacts` (content-weaver-contract.ts:370) holds only `author_name`, `narrator_headcount` and `background`, and is read from the site config (prepare-briefs.ts:641). `provider_context` is the review geography (prepare-briefs.ts:849). With no review sites, providers.json is inactive with 0 observations.

Contributing condition: the citations the research phase already checks are wired only into dilutor allocation, not into briefs.

The rule likely exists to stop invented science, as reported for write-content in #187. That guarantee is valid, but the satellite lane has no sourced-fact path to replace it.

Whose view: reporter and agent.

Files read: quickref.md, content-weaver-contract.ts (SuppliedFacts, normalizeSuppliedFacts), prepare-briefs.ts (grep of fact fields), satellite-network-config.schema.json (grep), the example page. Files read from the consumer repo's framework copy installed by the updater, not the destination source checkout.

Not inspected: whether any page-kind subroutine for info_or_blog/local_qa overrides the rule, and git history of the rule. A page-kind subroutine that already allows cited facts would disprove the main condition.

Related reports (repo Tamdoma/tamdoma-framework, state all, limits 6-8; queries "supplied_facts", "thin content satellite", "citations writer", "quickref facts", "provider_context", "satellite content facts", "general claims", "info_or_blog facts", "citations.json", "local_qa facts", "write-satellite-content quickref", plus filer reports since 2026-10-21):
- Tamdoma/tamdoma-framework#187: write-content invented science and other defects. Likely origin of the no-facts rule. Different skill and different defect.
- Tamdoma/tamdoma-framework#292: dilutors unrelated to page topic. Same citations, different use.
- Tamdoma/tamdoma-framework#82: personas lacked author identity. Origin of `supplied_facts`, does not cover topic facts.

## Agent findings

Shared opening map (covers #378, #379, #380): /home/ivan/Work/infra/tamdoma/framework/issues/chart/pruned-child-recovery/slots/map-A.md and map-B.md, sections "#380".

- `write-satellite-content/kit/quickref.md` Writing brief allows facts only from `supplied_facts`, `provider_context`, subject entities and the noun allowlist, and sends unsupported causes, risks, outcomes, costs, timelines and rules into checks or questions (A,B).
- `SuppliedFacts` (`scripts/content-weaver-contract.ts`) and `data/page-brief.schema.json` `supplied_facts` hold only author name, narrator headcount and background, read from site config by `prepare-briefs.ts`. `provider_context` is review geography from the provider dossier (A,B).
- `arch-discover-providers/schemas/citations.schema.json` items carry URL, title, publisher and observation provenance only, with no claim or excerpt. `build-pools.ts` checks reachability, not claim support. Citations reach briefs only as dilutor URL/title pairs (A,B).
- `write-satellite-batch/SKILL.md` limits batch writers to item paths and assembly/hashing, so prep must supply the evidence (B).
- Page-kind templates for article, question_detail, topic_hub, topic_cluster, geo_cluster and blog_post inherit quickref's fact rule. None overrides it (B).
- `assertClaimBindings` resolves provider/dossier bindings and printed numbers. It is not a general fact checker, and it raises `OUTBOUND_LINK_UNPLANNED` for unplanned links, which a source link outside dilutor allocation would hit (B).
- Commits `a45313d84` and `d57ecec4a` (2026-10-08) introduced the narrow fact rule. `issues/chart/client-voice-writing/INTAKE.md` R13/R21 records the earlier overrestrictive-rule failure (B).
- The consumer observations (40 sources, 13 of 38 batches, the 293-word example) are unverified (B).
