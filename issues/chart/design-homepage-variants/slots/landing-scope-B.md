# Landing scope — independent B round

Read 2026-09-23. Slot A was not read. Research authority is the operator's scope and taken answers, followed by the inspected execution contracts. These are repository-scope decisions, so external design advice cannot override them. `mockup/` below means `.claude/skills/design-create-mockup/`; `landing blueprint` means `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.

## Findings

- **F1 · Landing is already in scope.** `issues/chart/design-homepage-variants/INTAKE.md:4` names advertising-landing-page. Taken exploration Q4 explicitly fixes three variants in **all four blueprints** (`forks/exploration-freedom.md:26`). L2 therefore concerns applying an existing decision, not choosing a new count.
- **F2 · Different route name, shared planner.** `mockup/SKILL.md:183–188` maps landing-variants to the same planner as the website route, followed by above-the-fold/mobile validators. The planner still selects DNA (`subroutines/prep/variant-planner.md:111–138`) and groups eight units (`:201–215`). Keeping the current landing route unchanged cannot isolate it from DNA deletion.
- **F3 · Validation is ordered before generated output is available from that route.** The route lists prep then validation and requires entries to execute inline in that order (`mockup/SKILL.md:183–186,229`). The planner writes pending units, not completed variants (`subroutines/prep/variant-planner.md:219–230`). Both validators require a preview (`validation/above-the-fold.md:10,18`, `validation/mobile-first.md:10,18`). This is a contract mismatch, not evidence from an executed failing run.
- **F4 · Landing has useful business-specific inputs.** The blueprint produces approved headline/CTA alternatives, legal copy and form mapping (`landing blueprint:439–457`). The design phase consumes the main page and alternatives (`:490–494`). Its conversion objective is single-primary-action focus (`:509`), not a fixed layout. The writer's Rule of One says one CTA **action**, not one button (`.claude/skills/write-draft-landing-copy/subroutines/validation/rule-of-one.md:5,24`).
- **F5 · Old landing prose conflicts with the new process.** It specifies spacing/form/button tokens (`landing blueprint:480`), seven output files (`:497`), 7–10 layouts (`:508`) and no separate preview deployment (`:510`). Validators nevertheless require Cloudflare Pages and offer static fallback (`mockup/subroutines/validation/above-the-fold.md:18,32–50`, `validation/mobile-first.md:18,32–50`). P1 now requires browser evidence, while Q2 leaves spacing and visual composition to variants.
- **F6 · The review chain already matches the shared flow.** Landing runs mockups → content verification → impeccable audit → Lens → refinement (`landing blueprint:40–57`). No extra parallel review pipeline is needed to apply P1–P3.

## L1 · Adopt the new variant process or keep a separate landing process?

- **A — recommended:** Use the shared planner, three isolated builders and shared review path. Carry landing-specific audience, offer, conversion action, approved copy and form intent in its briefs. Point the blueprint to the common prep route and move useful landing review criteria into the existing post-build independent audit. Remove the obsolete prep-then-preview-validation route once its callers are updated. This removes duplicated sequencing while preserving the actual landing requirements (F2–F4, F6).
- **B:** Retain a thin `landing-variants` route name for caller compatibility, but have it use the same new planner/build process and post-build audit. It must not retain its own DNA rules or run preview checks immediately after prep. Valid if a real caller needs the route name, otherwise extra indirection.

A route label and the generation model are separate choices. An unchanged legacy landing process is not a viable option under the taken DNA/isolation locks. Do not add an alternate whole-skill build that bypasses isolation.

## L2 · Seven-to-ten variants or three?

- **A — recommended and already locked:** Exactly three. Reconcile the blueprint's output list and count prose, planner/manifest/batch outputs, finalization and Lens expectations. Q4 already names all four blueprints (F1).
- **B:** Retain 7–10 for landing. This would explicitly reopen Q4 and add a landing exception. It is not supported by the existing answers or by the shared planner, which currently selects three even while the blueprint says 7–10 (`subroutines/prep/variant-planner.md:132`, `landing blueprint:508`).

Do not confuse two-to-three approved copy alternatives with the number of visual designs (`landing blueprint:455`). The client chooses among three rendered directions, not a cartesian product of copy and layout alternatives.

## L3 · Which taken forks apply?

- **A — recommended:** Apply M1–M4, T1–T4, K1–K5 and P1–P3 to landing without a separate exception. Preserve conversion clarity and mobile usability as contextual review criteria. The settled choices govern shared machinery and the intake already includes this blueprint. Motion should serve the landing brief, font authority follows the client, context stays slim, and the independent audit checks all three before the existing Lens flow.
- **B:** Maintain landing-specific versions of those policies. This adds duplicate ownership and unresolved exceptions for shared code, with no operator-supported reason. Any departure would need an explicit change to the taken scope rather than being inferred from the route name.

Replace the validators' one-CTA-element/static-fallback assumptions with the approved conversion action and actual browser evidence (F4–F5). Repeated buttons performing the same action are not inherently a defect. Avoid mandatory nav removal, fixed hero composition or a maximum-animation rule. Preserve approved legal links and form intent. Local Lens simulation remains the chosen P3-B limit, not live-host smoke testing.

## L4 · Missing material question: may visual variants choose different approved headline/CTA alternatives?

The blueprint supplies both the main copy and alternative headlines/CTAs (`:490–493`), but the coverage verifier pairs **every** variant with the same selected writer corpus (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:18–25`). Writer selection filters manifest units by page identifiers, not by per-variant copy choice (`scripts/lib/writer-extractor.ts:28–41` in that library). It is unsafe to assume the current verifier already understands substitutions. This is a concrete input-authority decision the implementer would otherwise guess.

- **A — recommended:** Use the same approved primary copy and CTA wording for the three initial visual variants. Keep alternatives available for an explicit later copy-selection/refinement decision. This isolates visual exploration and avoids changing the coverage contract in this work.
- **B:** Allow each brief to select approved alternatives explicitly, with an exact per-variant copy mapping consumed by the coverage check. More landing experimentation, but requires scoped verifier support and prevents a clean visual-only comparison.

Never include every alternative on a page merely to satisfy coverage, silently paraphrase the primary copy, or waive missing paragraphs to hide an unmodelled substitution. This question concerns using existing approved copy, not expanding into copywriting-methodology changes.
