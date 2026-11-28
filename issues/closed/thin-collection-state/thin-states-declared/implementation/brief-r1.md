# Repair brief R1 — thin-note pattern guidance (check.fix round 1, worker 1 of 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/thin-states-declared-r1. Creation commit: d08b1b883ac7c195d11d2b5f7da964f0c8819c9e.

## 1. Goal

Repair review-A Fix 1 and review-B findings F1, F2 and the doc half of F4 in the build-side guidance the leaf owns: `.claude/skills/dev-build-astro/kit/pattern-thin-note.md` and the thin-form passages of `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (step 4 item 7 and the checklist line) and `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md` if it references the thin form. Plan decision D14 and the plan.md `## Implementation notes` entry dated 2026-11-25 (check.fix round 1) are the contract; read that entry first.

The defects being repaired, verbatim from the reviews:

- The pattern's own-root rule says the note form renders a root whose `data-section` is `note`, and its delegation guidance tells declaring components to delegate their thin branch to a shared root-owning `SectionNote.astro`. Both are wrong: the thin form renders inside the component's OWN literal `data-section` root (a thin faq root is `data-section="faq"`), because capture reads `(data-section, data-state)` pairs as section identity, and because verify-mockup-fidelity rejects duplicate data-section keys — including two same-key literals in ONE file — so neither two thin-branch roots nor a separate root-owning note component can exist.
- The stacking utilities must exist only on note-form roots: a prose-fallback root never carries them and never joins a stack. The corrected selector set is exactly the one the repaired test fixture now uses (see below).
- The pattern's grouping example is wrong about `paragraphGroups`: read the REAL helper in `.claude/skills/dev-build-astro/kit/section-content.ts` (lines ~384-398) before writing — a heading starts a group and keeps everything under it (including a plain trailing outro line, so a FAQ outro NEVER creates a second group), and the first heading joins a single plain intro line before it. The prose fallback therefore engages only when the assembled copy forms two or more groups — a multi-paragraph intro, or prose ahead of the item heading beyond one plain line.

## 2. Numbered acceptance criteria

1. `pattern-thin-note.md` teaches: each declaring collection component renders ONE literal root element with its own literal `data-section` in every form (full, note thin, prose thin); thin adds `data-state` on that root; note-form roots add `data-thin-form="note"` on that same root; fidelity rejects duplicates so a second root element or a root-owning shared component is prohibited; a shared `SectionNote` inner-markup component (a `<div>` card or prose container, never a root element) is the shareable unit.
2. The pattern's stacking-utilities block lists exactly the utilities the repaired fixture uses (copy them verbatim): `[[data-thin-form=note]+&]:pt-0`, `[[data-thin-form=note]+&]:bg-surface-canvas!`, the five `[--role-*]` remaps, and `[&:has(+[data-thin-form=note])]:bg-surface-canvas!` — and states they are included in the root's class list only on the note-form branch (never the prose fallback, never the full form).
3. The pattern's grouping example matches the real helper: states the actual merge rules; corrects or removes the "an intro plus a question" / "a question plus an outro" two-group examples; gives the correct multi-group shapes (multi-paragraph intro; more than one plain prose line before the item heading).
4. The pattern's canonical example shows a declaring component (faq-style) with a single root element carrying conditional `data-state`/`data-thin-form`/class and branching inner content, and the copy assembly rendering each item as a `### heading` so the intro joins it as one group.
5. `component-build.md` item 7 and its checklist line still point at the pattern and state the one-root rule in their own words; no statement anywhere in these files still says the thin root's `data-section` is `note` or that the note form owns a root.
6. `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts` passes in the worker worktree.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/plan.md` — D14 and the 2026-11-25 implementation-notes entry.
- `.claude/skills/dev-build-astro/kit/pattern-thin-note.md` (the file being rewritten).
- `.claude/skills/dev-build-astro/kit/section-content.ts` lines 370-430 — the REAL `paragraphGroups`/`isPlainProse` semantics; the example must match this code, nothing else.
- `.claude/hooks/tests/thin-build.test.ts` in this worktree — the repaired fixture: `COMP_FAQ`/`COMP_FEATURES`/`COMP_TRUST`/`SECTION_NOTE` template constants are the exact shapes the pattern must teach. Copy its utility string verbatim.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` lines 155-225 — the duplicate-key rejection the one-root rule cites.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` lines 128-133 and ~181.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files this unit owns (no other worker touches them):
- `.claude/skills/dev-build-astro/kit/pattern-thin-note.md` — rewrite the own-root rule, delegation guidance, stacking block, prose-fallback grouping example, and canonical example per the criteria.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — adjust item 7 / checklist line only if they contradict the repaired rules; they currently do not name the root identity, so a small sharpening edit may suffice or no edit at all. Judge and report either way.
- `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md` — same: only if it misstates the thin mechanics.

Do NOT touch: any test file, any script, `kit/section-content.ts`, `kit/pattern-section-container.astro` (unless it contradicts the one-root rule — report instead), design-create-components files (another seat's surface), extract-template-family or composition scripts (worker 2's lane).

Prerequisite chunks: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit tests — a red or wrong planned test returns as a mismatch with evidence. Reason: tests are locked to A; exception: a revised brief from A.
- Do not weaken the thin contract (count rule, marker rules, prose fallback). Reason: the brief and design lock them; exception: none.
- Do not run any `git stash` subcommand — every worktree shares one stash. To check base behavior use a second worktree of the base instead. To set work aside: commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's returned commit once.
- Do not copy the fixture's component code verbatim into the pattern as "the" implementation — the pattern teaches rules plus one canonical example; fixture-scale simplifications (fixture `md()`, single-file components) are not framework guidance. Reason: the pattern guides real components; exception: the canonical example may adapt fixture shapes to realistic ones.

Restated: scope/interface conflicts return as a mismatch with evidence; the only exception is a revised brief from A. No stash ever; WIP commits fold into one returned commit.

## 6. Ordered steps

1. Read the read-first list. Verify your understanding of `paragraphGroups` by tracing these inputs by hand: (a) one intro line + `### Q` + answer (expect 1 group); (b) two intro paragraphs + `### Q` + answer (expect 2+); (c) `### Q` + answer + one plain outro line (expect 1).
2. Rewrite `pattern-thin-note.md` (criteria 1-4).
3. Adjust `component-build.md`/`component-library-analysis.md` only as needed (criterion 5); report what you found.
4. Run the targeted test; commit.

Advisory size: about 2-3 files and under 15 turns.

## 7. Commands

Targeted: `cd <worktree> && bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts`

Keep output through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name r1-docs -- sh -c 'cd <worktree> && bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts'` and cite the printed `check r1-docs: <exit> <path>` line.

## 8. Done-when, evidence and report

All six criteria green with the docs test passing; one commit on the worker branch; report the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
