# Merged map: pr-blueprint-skills

Skipped batch (one consultant return, no relabelling). B: address t672, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-chart-pr-blueprint-skills--/2026-12-13T08-09-34-586Z_ccfdcbee-4e31-4df7-8b0a-11a3e9a2623a.jsonl, collected 2026-12-13T08:15:17Z. A: address t4vv, session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/6fbb4345-cb91-43a9-ae99-5140c7b7d1dc.jsonl. Returns: slots/map-A.md, slots/map-B.md.

## Destination (A, B)

Every work phase of `data-led-pr-campaign` dispatches through a registered framework handoff, so handoff schema, phase sequence, completion and the angle-approval refusal apply at runtime, and the walker can walk the chain. The two manual phases and all seven checkpoint stops stay. ChatGPT authors copy; the framework coordinates, extracts, verifies and renders. Blepsis stays the browser tool, not a phase owner.

## Cause (A, B)

- The blueprint puts a CLI in the phase `skill` field: `blepsis` since cf23cc03cb (2026-10-04), `browser-core` before; neither was ever a framework skill (A). `getSkillByName` returns null for all eight (A, B; B probed at 3a145c8fd0).
- Production bypasses rather than refuses: `pretool-skill.ts:566-582` allows an unregistered skill without enforcement; the handoff-schema rule and phase-sequence rule return early for non-framework skills; post-hook exits too, so no framework completion advances the phase (A, B).
- Approval check `validate-handoff-schema.ts:1002-1033` keys on literal `skill == 'blepsis'` and a literal file path. B's probe: file path gives four missing-input errors; `seo/data-led-pr-campaign` and bare `data-led-pr-campaign` give zero errors (B). Renaming the skill alone turns it off (A, B).
- The framework's own authoring rule requires phase skills to exist (`meta-create-blueprint/subroutines/validation/skill-existence.md`) (A).

## Options

### Q1 owner of the eight operations
- One narrowly defined PR coordination skill with explicit named routes, one per phase, each a phase-specific receiving procedure reusing `workspaces/seo/data-led-pr-campaign/` scripts, templates, schemas; browser work through `connectors/browser-automation` (A, B). Cost: eight route contracts written once; risk of a multi-mode skill.
- Split owners by distinct output or authority where a sibling route could run the wrong operation (B). Cost: more contracts, drift.
- One skill per phase (A). Cost: eight folders and manifests.
- Alias or special-case `blepsis` in registry or hooks (A, B). Cost: changes unrelated external calls; keeps the lane outside schema and completion; adds guard code.
- Turn work phases into manual stops (B). Cost: manual checkpoints arm on entry, not after work.
- Retire the blueprint (A). Cost: scope cut of a shipped product; operator's call.

### Q2 where approval binds
- Keep the phase-specific check, key it on `sameBlueprintIdentity` and phase `pr-research-build` instead of the skill literal and file path; keep the four required inputs (A, B).
- Move it into the new skill's receiving manifest (A, B). Cost: a route override or missing phase context can skip it (B).

### Q3 proof and coverage
- Focused offline run through the existing continuous walk plus updated existing approval examples; no permanent merge row (B).
- A full-chain data row in `test:blueprint-walk` (B). Cost: lane time and fixture upkeep.
- Extend one existing check by one step so an unresolved phase skill is caught (A). No current check catches it (`blueprint-phase-split.test.ts:135` skips phases without `route`).

## Pitfalls and what removes each

- Renaming without moving the approval literal silently disables it: Q2 rebinding (A, B).
- Approval check already misses bare-name handoffs: `sameBlueprintIdentity` (B; A flagged low confidence, B proved it).
- A new skill that drafts copy contradicts the earlier operator correction: routes extract and render only (A, B).
- Prompt sent is not delivery; revision or blocked output is not success; keep the no-interrupt rule; resume from the returned raw block without resubmitting (B).
- Keep runtime pack, client files and browser evidence distinct; reuse existing export, styling and rerun-date checks; no new PDF renderer, writers or verifier (B).
- Live ChatGPT runs are not needed for charting proofs; the walk synthesizes outputs and cannot certify live work (A, B).

## A's current leaning

Q1 one PR coordination skill with one named route per work phase; Q2 rebind the existing check to blueprint identity plus phase; Q3 a recorded run through the existing walk and the existing approval tests updated, plus the smallest kept check that catches an unresolved phase skill only if no kept test does.

## Not carried

- Alias or special-case `blepsis` (A, B): changes unrelated external calls and keeps enforcement off (repo fact, signpost 2a).
- Manual stops for work phases (B): manual checkpoints arm on entry (repo fact).
- One skill per phase (A): eight folders, bloat (operator standing words, signpost 2a).
- Retire the blueprint (A): a drop of shipped scope; not A's to pick under autopilot.
- Restoring the deleted manual-only walk row (B): operator removed it 2026-12-08.

## Open questions

- Whether a split of owners is needed where two routes hold different authority (B).
- Whether a permanent check for unresolved phase skills is wanted beyond the recorded run (A vs B).

## Where positions differ

- Q3: A leans to one small kept step catching unresolved phase skills across blueprints; B prefers no new assertion and a focused offline run.

## Rebuttal map-rebuttal (2026-12-13T08:16:39Z)

Skipped rebuttal batch: B, address t672, same session as above, collected 2026-12-13T08:16:39Z. Return: slots/map-rebuttal-B.md.

- B on Q1 (defends: settle owner only after the wrong-route case). Fact checked: `validateRouteContracts` accepts any declared route as an override with no match to the phase route (`validate-handoff-schema.ts:1341-1355`), and `resolveRouteEntries` takes the override first (`subroutine-registry.ts:156-168`). So with one owner, a handoff on phase `pr-prompt-intake` naming the research route would skip a phase-keyed approval check. Outcome: carried. The check binds to the resolved research route of the owner skill (any phase), not to the phase name. That removes the same failure without splitting owners; cost decides for the route binding.
- B on Q3 (defends: no all-blueprint policy; prefer full-chain row over lookup-only assertion if permanent coverage is needed). Fact checked: test (c) in `blueprint-phase-split.test.ts:130-146` asserts the skill exists and the phase route is in its routes map, for blueprints in `ENUMERATED_BLUEPRINTS` (`:21-28`), which excludes this blueprint. Outcome: no all-blueprint policy carried. Whether to add this blueprint to that list goes to the fork.
- B factual correction on alias (Q1 not-carried ground). Outcome: carried. A valid alias would return the registered target and enforcement would apply; the ground for rejecting an alias is that it intercepts unrelated `blepsis` calls and changes their argument handling.
