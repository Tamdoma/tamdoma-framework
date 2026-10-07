# Scope merged notes (A,B,C) 2026-10-07

Operator correction mid-exchange, verbatim: "Approach this whole issue from the systems thinking perspective. We need to find the stock the flow, the sensors and the appropriate reinforcing loops. The goal is not to just patch up something. Everything in the system that should be removed should be removed, based on how advanced today's models are."

## System model (A, from map-merged evidence)
Stocks
- S1 Rule text: blueprint, quickref, contracts, templates, 16 units, principles, humanizer, Wiebe formula file, journey reservoirs, satellite tic lists, gates.
- S2 Client knowledge: voice, owner copy, audience, services, facts. Customer words: empty (testimonials "none").
- S3 Page copy. S4 Cost (tokens, minutes).
Flows
- Rule inflow: one rule per symptom (R1-R26). R2 edited 14 files for one rule. Outflow: almost none.
- Knowledge inflow: intake forms only. No producer for customer words (`skill-dependencies.yaml:43-55` producer_skill null). Leak: prep keeps 5 phrases and 10 words, batch writers may not read the folder (`write-batch/SKILL.md:74`).
- Copy flow: write, form gate, repair, rewrite. A subset rewrite cannot be dispatched (`batch-lane.ts:90-109`).
Sensors
- Present sensors measure form: word and sentence counts, banned substrings, density, evidence tables, depth floors, title keyword. The model optimizes to them.
- Missing sensors: fact matches its source, sense and voice read, operator or client verdict, cost per page.
Loops
- L1 rule ratchet (reinforcing, bad): bad copy, new ban, model avoids the whole form, new bad copy (R1, R9, R13, R16).
- L2 reservoir re-seeding (reinforcing, bad): copies in many files bring a removed rule back (R2 list, LESSONS 2026-09-18).
- L3 gate-repair cost loop (reinforcing, bad): `advance-phase.ts:385-388` blocks until repairs are empty, auditors invent new criteria (R24-R25).
- L4 approved-copy loop (reinforcing, wanted): approved owner copy and mined customer words accumulate in the client folder and feed the next write.
- L5 truth and voice check (balancing, wanted): one read against client sources, concrete findings fixed, new requirements go to the operator, never into a rule file.
Leverage: change the goal (voice first), cut rule inflow, replace form sensors with truth and voice sensors.

## Q1 lanes
- 1a website, landing, pitch and satellite prose, each lane keeping its own voice owner (client folder for client copy, `editorial_identity` for satellites). (A,B)
- 1b website only now, landing and pitch after one measured run, satellites separate. (C)
- Evidence: landing and pitch bind the Wiebe formula file as their only library (`write-draft-landing-copy/SKILL.md:21-30`, `write-draft-pitch-copy/SKILL.md:32-41`) (C). Satellite bans are LLM-tic lists, `arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` ("delve", "landscape", "elevate", "robust") plus `arch-define-entity/data/voice-pools/universal-bans.json`, substring matched with reroll budgets (`content-weaver-contract.ts:255-280`). "landscape" blocks a landscaping page. That is an older-model tic control, not a footprint control (A verified, contra C). Satellites already carry `editorial_identity` (`prepare-briefs.ts:797`) (B,C).
- Pitfall: client voice replacing satellite editorial identity. Removed by: each lane keeps its voice owner (B, A agrees).
- Pitfall (C): landing and pitch keep a formula file someone later copies back. Under 1a it is removed, under 1b it needs a named follow-up.

## Q2 journey reference files
- 2a remove the page-copy mechanics and the "governs page copy" claims, keep journey and usability analysis, delete a file left with only mechanics. (A,B)
- 2b delete only the two claim sentences (`usability-readability.md:11-12`, `r1-r7-execution-method.md:447`). (C)
- Pitfall: L2 re-seeding from seo-conversion-manual's 12 principles. 2a removes it, 2b leaves it for the later SEO framework (C).

## Q3 issue-named fixes
- Partial rewrite round: real, unowned. `validatePartition` needs every manifest unit, `batch-size-fit.ts:83-105` drops existing files. (A,B,C)
- Prep provenance: real, unowned. `extract-unit-specs.md` declares no `outputs_written`, `init-manifest.md:19-21` needs the assignment path first. (B,C)
- Spec truncation: no framework cap found. Add complete-input acceptance for rewrite workers. (B)
- Missing log (R1): worker fault, `write-batch/SKILL.md:72` already requires it. A real run proves it. (B,C)
- Render fit (R3): owned by composition-contract and hero-role-fields. The writing brief keeps hero hook, value proposition and CTA line. (B,C, A concedes)
- Duplicate extracted text: real at `extract-template-family.ts:315-331`, owned by composition-contract. (B; C says consumer-side)
- Satellite persona: real mismatch, `personaPromptFragment` only called by tests, page-kind subroutines expect fields the brief schema forbids. Goes with Q1's satellite lane (B), or its own satellite seed (C).
- Hub sibling context: part of the brief and prep decisions. (B)
- .spec Bash block: owned by bash-guard-removal. (A,B,C)
- Options: 3a include partial rewrite round, prep provenance and complete inputs as their own parallel issue here, satellite persona with the satellite lane, render fit stays with its owners (A,B). 3b rules only, everything else to separate seeds (C, except the rewrite round as separate destination).
- C extra question, moved to voice-voc: does mockup-refine write-back of approved copy go through the brief, and can a later repair revert approved copy?

## Rebuttals applied
- C moves to 1a, 2a, 3a because of the operator correction (scope-rebuttal-C R1-R3). B's correction strengthens its 1a (scope-rebuttal-B R5).
- R3 symptoms: only the duplicate hero projection is confirmed upstream (`extract-template-family.ts:323-325`), and duplicate storage does not prove duplicate rendering (B R1).
- Satellite defect stated as producer/consumer mismatch: `prepare-briefs.ts:797` vs `page-kind-home.md:5-15` (B R2).
- 3a carries integration conditions: complete rewrite inputs, saved source and log, sync through apply-change and extraction owners, real rendered values (B R3).
- Real component capacity may inform the writer, no clamps or word budgets (B R4).
- L1 is the recurring failure mechanism, not every revision (B R5).
- Proper-noun matching and the methodology-word check are truth sensors to keep in L5 (C R5).
- fact-pool depends on the partial rewrite round (C R3).
- C R4 cite: `write-batch/SKILL.md:74` says "Never read ... business folder", plus `kit/contracts.md:7-58`. Both stand.
