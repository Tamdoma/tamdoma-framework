# Authoring rules audit: merged (A, B, C, D), 2026-12-05

Sources: authoring-audit-{B,C,D}.md.

## Duplicates (B, C, D)
- Skill skeleton in 4 to 7 places: `skills/_template/SKILL.md`, meta-create-skill `kit/skill-template.md`, `kit/partitioned-skill-template.md`, inline in `subroutines/phases/whole-skill-default.md`, plus `guides/creating-skills.md`, `docs/creating-components.md`, `workflow/guides/skill-partitioning-migration.md`. Different from each other.
- Step skeleton in 4 to 6 places: `_template/subroutines/_example*.md`, meta-create-skill `kit/{feature,unit}-subroutine-template.md`, meta-update-skill-subroutines `kit/feature-subroutine-template.md`. Different.
- List 2 shape stated about 20 times (same shape).
- Dispatch rules in the rulebook, `_shared/common-boilerplate.md` and `dispatcher-contract.md` (not compared line by line, B).

## Conflicts, code is the truth (B, C, D)
- C1 Which skeleton: `whole-skill-default.md:115` says `_template`, `:195,222,385` and meta-create-skill `SKILL.md:38-42` use the kit templates. Code checks only `_template` (`contracts-verify.ts:645-655`).
- C2 Loader lines: rulebook and `_template` have ten; both kit templates have zero. 77 of 77 handoff skills have ten. A skill made from the kit templates starts with no instructions.
- C3 Routes: required by rulebook and loader (`context-build.ts:189`); missing from the kit templates, a comment in `_template:68`. 47 of 47 skills with steps have routes.
- C4 Missed route: `common-boilerplate.md:93` says a missing phase route means default; the loader refuses it (`context-build.ts:157-172`) (D).
- C5 Step header: rulebook silent; the creator's template has none, the updater requires one. 406 of 561 have one. Code accepts both (D: do not add dummy headers).
- C6 Orphan template: creator `kit/feature-subroutine-template.md` is named by nothing, yet holds the apply-change and metadata-boundary rules the used copy lacks (B C5, D).
- C7 Quickref/contracts required in docs and the creator checklist; optional in code; 42 and 8 of 100 skills have them.
- C8 `docs/creating-components.md:48` shows `model: sonnet` with no effort; code expects an effort and the opus pin (B C7).
- C9 `deliverable_dir` shown as always required; admission requires it only for non-log outputs (D).
- C10 Stale pointer: `workflow/patterns.md:123` names a skill that does not exist (B C8).

## Proposal (B, C, D agree)
- One rulebook: `workflow/skill-shape-contract.md` owns every shape rule once, including the Q3 step field and the step header rule.
- One skill skeleton: `skills/_template/SKILL.md` (code checks it; people copy it). Fix first: real `routes:` block, positional vs handoff start.
- One step skeleton: `_template/subroutines/_example.md`, taking the unique parts of both feature templates first (apply-change, metadata boundary, files written vs returned). Specialty examples only where the generic one cannot show it.
- Delete after merging unique parts: creator `kit/{skill-template,partitioned-skill-template,feature-subroutine-template}.md`, updater `kit/feature-subroutine-template.md`, `unit-subroutine-template.md` after a compare, the inline skeleton in `whole-skill-default.md`; cut the three guides to a pointer or delete; fix `common-boilerplate.md:93` and `patterns.md:116,123`.
- Each meta skill keeps its procedure only, pointing to the three owners. The updater keeps its spec format (its input).
- Do it with or just before the Q3 loader change, so the list 2 text is removed once (B, D). Proof: create one positional skill, one handoff skill, and add one step at creation versus later update; compare the route, files and outputs (D). No new check (B).

## Research
- fagerbergj dotagents, 2026-11-26: "Duplicate rules | Maintenance debt and contradiction risk | Single source of truth per rule" (B).
- Langfuse #21039, 2026-11-27: copies "add reading and can drift independently"; check identity before removing (D).
- hyperresearch changelog, 2026-11-16: one rendered source of truth (C).
