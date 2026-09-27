# Brief 2: Mockup skill A (motion reference + SKILL routes + deletes)

## 1. Goal

Land plan D4 and the D11 SKILL half. After this, the engine libraries are gone, `motion-reference.md` exists on demand only, and `design-create-mockup/SKILL.md` carries new routes + batching.

## 2. Numbered acceptance criteria

1. New `libraries/motion-reference.md` holds short examples with capability notes (never a menu/quota), seeded + F15-corrected; it is in no `context_loading` target and no `batch.libraries` (plan A6).
2. Deleted: `libraries/motion-patterns.md`, `libraries/gsap-patterns.md`, `libraries/animation-strategy.md`, `libraries/variant-html-template.md`, `subroutines/phases/whole-skill-homepage-variants.md`; grep over owned files returns nothing (plan A6).
3. `design-create-mockup/SKILL.md`: description updated, engine `libraries.required` + `context_loading` entries gone, `units_per_agent_per_round: 1`, routes delete `homepage-variants` / keep `variant-planner: [prep/variant-planner]` / add `variant-finalize: [finalize/variant-assembler]`, template ref 282 gone, `landing-variants` untouched (plan A6/A13).

## 3. Read-first list

- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/libraries/motion-patterns.md`
- `.claude/skills/design-create-mockup/libraries/gsap-patterns.md`
- `.claude/skills/design-create-mockup/libraries/animation-strategy.md`
- `issues/chart/design-homepage-variants/sources/motion-techniques.md`
- `issues/chart/design-homepage-variants/slots/motion-design-merged.md` (F15)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files:
- NEW `.claude/skills/design-create-mockup/libraries/motion-reference.md`.
- DELETE the 5 files in criterion 2.
- EDIT `.claude/skills/design-create-mockup/SKILL.md` only on owned lines (description, libraries block ~77-82, context_loading engine entries, line 159 batching, routes 176-182+187-190, line 282). PRESERVE the `kit: contracts: kit/contracts.md` line added by brief 1; do not remove it.

F15 corrections (copy in): complete the view-progress formula (plan/fragment in source 37-39 is incomplete — write the full clamped 0-1 form), name opacity + SVG stroke alongside transform/clip-path, scope one-shared-rAF-pass to bespoke JS only (not CSS timelines), drop 4.x layout techniques.

## 5. Do-not, reasons and exceptions

- Do not touch `landing-variants` route (183-186), model/effort pins, `prep/variant-planner` one_of: sibling-owned; exception is a revised brief.
- Do not edit `variant-builder.md`, kit, page, assembler docs: brief 3 owns them; exception is a revised brief.
- Do not leave any reference to the 5 deleted paths in owned files (SKILL table row 204, local-plan fallback line 221, discriminator row 243, Sources 272 all in scope); return mismatch if a reference lives outside owned lines.
- Do not add motion-reference to any `context_loading` target: on-demand Read only; exception is a revised brief.
- Restated: exclusions protect sibling lines and the on-demand rule; only a revised brief from B authorizes a change.

## 6. Ordered steps

1. `motion-reference.md` (criterion 1): write examples-first content from seed + useful Tier-2/3 snippets with F15 fixes. Verify it reads as examples, no quotas/menus.
2. SKILL.md (criterion 3): edit description, libraries, context_loading, batching, routes, template ref. Verify with grep per line group.
3. Deletes (criterion 2): delete 5 files. Run `grep -rn "gsap-patterns|motion-patterns|animation-strategy|variant-html-template|whole-skill-homepage-variants"` over `.claude/skills/design-create-mockup/` + `.claude/skills/design-variant-batch/`; expect empty (red before deletes, green after).
4. Run section 7 command.

Advisory size: about 3 files + 5 deletes, under 28 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`. Run from the worktree root. No full suite.

## 8. Done-when, evidence and report

Done when criteria 1-3 pass with pasted grep results and the new reference path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
