# Merged territory map: content writing constraints (#187, #189, #188 checked)

Sources: map-A.md, map-B.md, map-C.md (blind). Tags name the slots whose map states the line. A verified four contested facts after reading B and C (marked "verified").

## Findings

F1. The change is authority, not a better checklist. Contracts outrank client voice today (`principles-write.md:28`, `humanizer-seo-reconciliation.md:53`). Removing the blueprint alone leaves the same rules in quickref, contracts, templates, 16 unit files, write-batch libraries, audits and a hook. (A,B,C)

F2. Constraint layers (inventory detail in map-B F7-F54 and map-C F1-F65):
- Writer context: blueprint, reconciliation, humanizer INDEX, quickref :48-187, contracts :451-622, templates bracket prompts, 16 units with a paragraph pass and evidence table each, principles-write auto-injected. (A,B,C)
- Default route runs six style/research subroutines on every dispatch (`write-content/SKILL.md:199-203`). (C)
- Gates: content-quality-check phase in 3 website blueprints, paragraph-rhythm hook, test-audit-deliverable writing.md, title-keyword check, depth floors, meta-description 160. (A,B,C)
- Reservoirs: seo-conversion-manual, usability-readability, r1-r7 :447-519 claim to govern page copy. (A,B,C)

F3. Voice reaches the writer ranked last and compressed: 5 phrases and 10 words (`extract-unit-specs.md:240-267`), null voice gives "professional neutral tone", contracts demand a Core Theme/Tone/Vocabulary table the real voice file does not use (contracts :544-566), and batch workers may not read the business folder (`write-batch/SKILL.md:74`, verified after C rebuttal R5, plus `kit/contracts.md:7-58`). Specs already hit 40-75KB and truncation (R20), so dumping the whole folder is also wrong. (A,B,C; format table C; size B)

F4. The existing `copywriting/joanna-wiebe-methodology.md` is a formula list ("you" every sentence, Even If, PAS, fragments, best-friend tone). It conflicts with an editorial client voice and re-imports #187's defects. (A,B,C)

F5. Wiebe's method starts with customer language mined from interviews, surveys and reviews, including competitor reviews when the business has no customers. Sources: copyhackers.com/2014/10/amazon-review-mining (A,B), "super-speedy formula to find VoC" 2019 (A), copyhackers.com/2022/06/copywriting-research (C), Hans 2025 "AI's trust problem" (A). No primary Copyhackers page on zero-customer businesses found (C).

F6. The consumer folder holds owner voice and an inferred audience, but zero customer words (`media/testimonials.md:3` "none", `info.md:6`). (A,B,C) Evidence types: verbatim customer words, owner-written copy, audience inferences that may pick topics but never become quotes (A,C call these VOC tiers, B says only the first is customer language). Market review quotes never become client testimonials (B).

F7. The consumer patch f5f9e45a is evidence, not a cherry-pick. Its contracts drifted from framework in unrelated ways. (A,B,C)

F8. Removing form rules exposed truth and sense failures (R5, R13-R17, R21-R24). Every ban on a misuse became avoidance of the whole form (R1, R9, R13, R16). (A,B,C)

F9. #189 cost comes from task shape: per-page research, open-ended audits, auditor inventing criteria. A script checked 117 pool entries in under a second (R26). The R26 pool itself took 31 minutes and 11 agents. (A,B,C)

F10. Must stay, with named consumers: frontmatter page_type/slug/route (title is SEO data, not a proven parser need, B rebuttal R1), the writer's hero hook, value proposition and CTA line that hero-role-fields criterion 4 consumes (C rebuttal R3), section markers, heading roles, METADATA delimiter, manifest and batch assignments, render-ready values, real links, proper-noun evidence, verbatim legal source, logs and receipts, Markdown render parity. (A,B,C)

F11. Verified traps:
- `paragraph-structure.yaml:7` `contract_source` points at `paragraph-validation.md`, which the removal deletes. `validators:rule-consistency` runs in verify:core. (C, verified)
- `rule-loader.ts:11`: an empty rule-ID list loads ALL rules. "Disable by passing []" turns everything on. (B, verified)
- `write-batch/SKILL.md:7-8` pins sonnet-5-5 high separately from write-content. `skill-effort-pins.test.ts` asserts pins. (B,C, verified)
- gate-run-receipts criterion 4: content-quality "keep working unchanged". (A,B,C, verified)
- The placeholder phrase list ("simpler than", `validate-placeholders.ts:79`) is already removed by placeholder-binding-scope. Not this chart's work. (B, verified. A withdraws its K4 item.)
- `_template` and skill-description SPO rules were deliberately left alone in #187:110 because they do not govern page copy. (B, verified. A withdraws its reservoir item.)
- Audit writing.md :142 expects `pages[]`, contracts use `units[]`. (B)
- Mockup refine writes changed copy back to writer source (`whole-skill-mockup-refine.md:175`), so it needs the same brief. (B)

F12. Issue-named fixes outside the rules:
- Render fit (R3): dead image fields, hero.body and eyebrow never render, duplicated extracted text, no clamps. Fix at source (A). B: site-local observations, not yet shown to be framework defects. Layout limits: no fixed minima or sentence counts (A,B), renderer-backed capacity may guide the writer (B), information only (A).
- Batch rewrite round (R19-R20): `batch-lane.ts:90` partition, prep `batch_assignments_path` provenance, spec read cap, md-only write needs JSON sync, hub spec lacks sibling hero text, missing log (R1). (A; hub-spec gap B)
- Satellite writer gets no persona (`prepare-briefs.ts:778-801`, `personaPromptFragment` uncalled) while banned-token rerolls still run. (A)
- Research can contradict the client folder (R14 distance). (B)

F13. Anthropic guidance: newer models overtrigger on aggressive rules, say what to do and why. (A)

## Forks (ordered by how many others they reshape)

K1. Scope: which writing lanes?
- O1 website only (write-content, write-batch, their gates, mockup refine). Proven by the consumer test. Leaves landing, pitch, satellite on formulas. (B pick for now; C took no scope position)
- O2 every client-facing copy lane: website, landing, pitch, satellite (with persona wiring). One stance. Touches different voice owners and recent satellite contracts. (A pick)
- B: decide landing and pitch right after, chart satellite and reports separately. B warns a satellite's editorial persona is not the client's commercial voice.
- Shared humanizer packages stay on disk while changelog and backlink use them (A,B,C). Whether report and changelog style rules change is a separate decision (B), left alone (A,C).

K2. Content-quality-check phase.
- O1 delete the phase, move kept checks to existing owners first. Fewer phases. Must amend gate-run-receipts criterion 4 and fix pinned tests. (A; B pick if owners exist)
- O2 keep the phase name, strip it to structural and truth checks. Receipts and gate-repairs untouched, fixtures still change (`run-fixtures.ts:179-181,396-416`, B rebuttal R8). Still one extra phase per run. (C pick; B fallback)
- Either way `workflow/patterns.md:82-84` says checkpoint true while the blueprint says false, and must be fixed. (C)

K3. Which checks survive.
- Keep structure, render-ready, proper-noun, coverage. (A,B,C)
- Meta-jargon check: keep (C), remove as a lexical block (A,B). C: it pairs with the prep rule that restates USPs as customer benefits (`extract-unit-specs.md:117,662-668`), so decide both together.
- Title must contain primary keyword: keep until the SEO framework (B,C), move to the SEO framework now (A).
- Meta description 160 chars: keep (C), ask the operator (B), move to SEO framework (A).
- Depth floors and competitor word targets: remove (B,C), C allows a lowered advisory.

K4. Wiebe carrier: a short method statement in the brief, voice file outranks Copyhackers tone notes, the 199-line file not bound to website writing. (A,B,C) What happens to that file for landing and pitch depends on K1.

K5. Source of customer words.
- O1 write from owner and business evidence, state VOC is missing, never label owner words as VOC. (B default)
- O2 one research pass per client mining public reviews of client and competitors into one sourced file, one testimonials path. (A pick; B when prep research is included; C as optional pool section)
- O3 halt until the client supplies words. (rejected by A,B,C)

K6. Voice delivery. Owner-approved copy first, voice.md second, no phrase or word caps (A,B,C). Whole text and no neutral fallback (A,C). Enough evidence inside spec size limits, not the whole folder (B). Missing voice: warn and use audience plus owner copy, halt when both are absent (C), an open operator decision (B).

K7. Fact pool (#189). One prep research pass per site and a script check of facts against their records. (A,B,C)
- Strict distinct assignment per page, writers phrase only, plus a no-repeat script (A,C).
- Writers select from sourced material, no unique-fact or forced service-tie rule, research only missing or risky claims. Scripts prove record match, not truth or meaning (B).
- Pool covers location panels only, or every factual claim (A question).
- Hard budget on the pool run (C). An explicit cost boundary, no number set yet (B).

K8. Quality catch after the strip.
- One batched site-level read for sense, truth and voice using the writer's own brief, plus scripts. New requirements go to the operator, not into a repair loop. (A,B)
- Align test-audit-deliverable writing.md to the brief and move repeat judgment to the script. (C)

K9. Research contradicts the folder: business-owned facts go back to the client, externally checkable facts use sources, unresolved claims are omitted. (B)

K10. Writer model. Keep pins for a causal test, then decide from measured cost (B). Measure first (A). Opus 5.5 medium for prep, Sonnet high for batch (C). Both pins and the pin test move together. (B,C)

K11. Reservoirs. Retire or rewrite them (A). Keep journey-strategy analysis, remove only its claim to govern page copy (B,C).

## Pitfalls

P1. Ban generalization. The brief states intent and the failure, never a form ban. (A,B,C)
P2. Re-import through unit files, templates and reservoirs. Grep for principle names (C list: SPO, Trojan Horse, Russian Doll, Citation Nugget, Entity Anchoring, Bursty, Token Proximity, Simulated Specificity, Double Duty, 45 words, 21+ words, vectorized). A zero grep is not proof, inspect the spawned worker context. (A,B,C)
P3. Pinned tests: derive counts and phase indexes from YAML. (A,B,C)
P4. Shared users: gate-repairs mapping and humanizer for changelog and backlink. (A,B,C)
P5. In-flight collisions: composition-contract, apply-change-routes, privacy-context-record, gate-run-receipts, placeholder-binding-scope. (A,B,C)
P6. VOC vs mind-reading: quotes must have a source. (A,B,C)
P7. Truth overcorrected into no research (R13). (B,C)
P8. A script verifies record match, not meaning (R17 film date). (B)
P9. Pool overbuild (R26). (B,C)
P10. Writer and auditor criteria diverge. Same brief for both. (B,C; A in K8)
P11. The later SEO framework re-entering as sentence rules. Keep `inputs.seo` and `sections[]` as its attachment point (C). Build no seam now (A). (A,B,C on the risk)
P12. Client-specific rules leaking into framework text. (B,C)
P13. Unmeasured regression: a pilot on a real business compared with Archival Aesthetics before and after. (A,B)
P14. Inherited unsourced claims (R21, 18 clinical numbers). (B)
P15. Consumers with local edits on the next factory update. (A,C)

## Split (destination: framework) (A,B,C)

- writing-brief: brief, SKILL.md routes, delete blueprint, reconciliation, six subroutines, cut units and templates to skeletons, contracts, principles-write, write-batch libraries, voice passthrough. Line-scoped around locks. (A,B,C)
- copy-gates: rhythm hook, content-quality per K2, audit rules aligned, contract_source fix, tests derived from YAML. (A,B,C)
- fact-pool (#189), with the optional VOC section per K5. (A,B,C)
- batch-rewrite-round (A).
- render-fit, after checking composition-contract ownership and root cause (A).
- writer-model (A,C, inside integration for B).
- adjacent lanes per K1 (A,B).
- integration proof as its own leaf (B) or done-criteria in each leaf (A).
Dependencies: brief before fact pool and audit alignment (B,C). Hook removal independent (A,B,C).
Off route: #188 satellite cadence (A,B,C), R27 Astro config and deploy account (A,B,C).

## Rebuttals

rebuttal-B.md R1-R10 and rebuttal-C.md R1-R5 applied above. C R5 partly rejected: `write-batch/SKILL.md:74` does forbid the business folder.
