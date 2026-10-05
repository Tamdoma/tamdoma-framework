# Chart: skill-model-rewrite

## Destination
Every skill, library and injected document is rewritten for Opus 5.5 and Sonnet 5.5, skill by skill, and each rewritten skill passes all existing tests.

## Forks taken
- Target (operator 2026-10-04): 20-30% smaller with no information loss, modernised for Opus 5.5 and Sonnet 5.5, is acceptable. Evidence: slots/proto-arch-create-ia/report.md.
- Contradictions (operator 2026-10-04): every contradiction found inside a skill is fixed, not kept. Each needs the correct side chosen.

## Open forks
1. [conservation and proof](forks/conservation-proof.md) (K1+K8): what counts as information, no-loss vs 20-30%, size measure, loss audit, model runs. Round 1 presented 2026-10-05.
2. K2 scope: blueprints and workflow docs, authoring surface, client-facing template text, stale domain facts.
3. K3 protected text: register, silent parser, pinned wrong sentences vs "passes all existing tests".
4. K4 contradiction authority: who picks the side, separate commit, cross-skill contradictions.
5. K9 sequencing with #122: which skills wait, list from branch diffs.
6. K10 with K6: leaf shape, pilot (arch-create-ia), order, when the authoring path is updated.
7. K5 model style and rule set: which observed behaviours "modernise" fixes, G1-G10 corrections, one body for both models.
8. K7 shared text and dedupe reachability.
9. K11 rollout to consumer projects.

## Contradictions found (fix all)
Corrections from the map (B): C3 live templates use SECONDARY with 📄, not CUSTOM. C4 TYPE and pageType are separate columns. C6 and C7 may be two concepts (taxonomy vs URL depth, standard vs maximum). C9 may be intentional aliases, re-check after #122. More tensions: audit F14, F23, F29, F30, detection order (quickref vs business-scope). C1-C9 is not the full list.

arch-create-ia, from the prototype (report.md U1):
- C1 Policy pages FUNCTIONAL in one file, SECONDARY in another.
- C2 Pillar length 2,000-5,000 words vs 2,000-4,000.
- C3 About page has CUSTOM type with the 📄 icon in the templates.
- C4 Home is CUSTOM in PLB-4 but HOME in the checklist.
- C5 business-type says "Step 1", SKILL.md says Step 2.
- C6 Two e-commerce depth tables differ.
- C7 E-commerce max depth "3, exception 4-5" vs "3, max 5".
- C8 B2C nav last item differs between two files.
- C9 arch-create-analytics-config `default` and `plan` routes list the same subroutines (SKILL.md:157,163). Found in fork-context-size direct-mode round (slots/direct-C.md M2).

## Fog
- Contradiction count across the surface: about 200 to a few hundred, model tier from one sample.
- Real saving after the prototype's 30 losses are repaired: unknown until re-measured (probe offered in round 1).
- Exact test command per skill, including suites outside `framework:verify` and orphan verifiers.
- Full `framework:verify` baseline at HEAD `debdc6494`: not yet run.

## Off route

## Territory map
2026-10-05, slots/map-merged.md (A,B,C blind maps, B ledger audit, rebuttals in section 6). Main facts:
- 5.3 MB of markdown, 92 skills. Pins already name Opus 5.5 (78) and Sonnet 5.5 (14). Model and effort stay unchanged.
- No test runs a model. 55 skills have no test folder. The prototype lost 30 facts and 14 checklists with every test green.
- Code parses body text. One parser fails silently (`render-ready-core.ts:56-77`).
- Batch workers do not get the parent SKILL.md body automatically.
- #122 has four leaves in flight that edit the same files.
- Anthropic says existing prompts "should perform well without changes" on 5.5. The 20-30% target is the operator's.
