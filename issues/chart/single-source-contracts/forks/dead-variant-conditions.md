# Dead variant conditions (#666)

## Question

1. What happens to input variants whose `when` can never match?
   - 1a (recommended) Delete the 14 `subroutines` variants and the 9 `target` variants in `dev-lens-connector`, repoint its Startup step 4 at subroutine front matter; record bindings output before and after; no new rule.
   - 1b Delete only the 14 (D). Cost: 9 more variants of the same kind stay, and Startup step 4 keeps pointing at them.
   - 1c Also add a manifest rule rejecting unknown `when` keys (E). Cost: no closed handoff-field list exists, so the rule needs a new hand-kept list.
   - 1d Also delete the 2 `mode: codebase` variants (C). Cost: `inputs.mode` is not rejected, so they are not proven dead.

### Carries

Signposts 2a, 3a, 4a, 6a, 7a (forks/signposts.md). Session message 4 (system check). Head d96cde15e4. Lesson `learnings/history/2026-09-14-variant-when-dead-after-field-removal.md` stays.

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md, slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-shape-check-{B..E}.md.

- better-than-training · 14 `when: {subroutines}` variants; `validate-handoff-schema.ts` rejects `subroutines` in handoff and inputs (A,B,C,D,E) · dead.
- better-than-training · 9 `when: {target}` in `dev-lens-connector`; no declared `target` input, nothing sets it; every route starts with a subroutine whose `inputs:` is the receiving manifest (C,E) · dead.
- better-than-training · matcher reads `inputs[key]` before `handoff[key]` (D) · `mode: codebase` unproven.
- better-than-training · service-page variant's `unit_id` is a work-item field, not a receiver input (B) · do not copy keys.
- measured · O5 in slots/final-shape.md.

## Taken

A's pick under full autopilot, not operator words: 1a, as final-shape P8. Rejected 1b (D dissent stands), 1c (E dissent stands), 1d (C dissent stands; recorded only).

Final-shape check corrections adopted: see slots/final-shape.md `## Final-shape check corrections` K1-K9 (B,C,D,E).

Leaf review corrections adopted: see slots/final-shape.md `## Leaf review corrections` (B,C,D,E).

## Charting observations
- the validator rejects `subroutines` in handoff and inputs (leaf dead-variant-conditions): command `grep -n "subroutines-removed" .claude/hooks/validation/validate-handoff-schema.ts`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result `handoff-subroutines-removed` and `inputs-subroutines-removed`; cleanup none; limits inspection.
- the binding scan is callable and gives a baseline (leaf dead-variant-conditions): command `bun -e "import {scanLiveProducerConsumerBindings} from './.claude/hooks/validation/validate-producer-consumer-bindings.ts'; ..."`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result keys `violations,compositionFailures,walkFindings,blockedFindings,operatorFindings,unmodelled,unmodelledCount,classes,coveredBlueprints`; 987 classes, 40 naming the four skills by string; slot C's keyed count via `parseAllSelectablePhases`: 182 classes on phases whose skill is one of the four, 6 walkFindings and 2 operatorFindings, and deleting the `design-create-design-system` variant removes 4 undetermined `design_system_path` entries; cleanup none; limits a string match over each class, not a keyed comparison; the leaf keys its own record.
- the bindings test passes at head (leaf dead-variant-conditions): command `bun test --isolate ./.claude/hooks/tests/producer-consumer-bindings.test.ts`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result 23 pass 0 fail; cleanup none; limits head only.
- the four manifests pass structure validation at head (leaf dead-variant-conditions): command `bun -e: validateManifestStructure(getSkillRegistry() entry .inputs, name) for write-content, dev-build-astro, design-create-design-system, dev-lens-connector`; identity door A local shell (t1xr); target framework main checkout; version 9797fd04e6; date 2026-11-18; result [] (no errors) for all four; cleanup none; limits head only; validateManifestStructure has no CLI, so the leaf calls it the same way.
