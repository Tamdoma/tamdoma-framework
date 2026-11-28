# Report R1 — thin-note pattern guidance (worker 1 of 2)

Commit: d2d739a933 (one commit, detached HEAD of worktree thin-states-declared-r1)

Changed files and reasons:
- .claude/skills/dev-build-astro/kit/pattern-thin-note.md — rewritten per criteria 1-4: the own-root rule now teaches one literal root element per component file carrying the component's OWN data-section in every form (capture reads (data-section, data-state) pairs as identity; verify-mockup-fidelity rejects duplicate keys including two same-key literals in one file), the shared SectionNote is inner markup only (a <div> card, never a root element), the stacking block lists exactly the fixture's eight utilities verbatim (the five predecessor-side [--role-*] remaps removed) with the note-form-only inclusion rule, the prose-fallback section states the real paragraphGroups merge rules and corrects the intro-plus-question / question-plus-outro examples (an outro never creates a second group; multi-group shapes are a multi-paragraph intro or more than one plain prose line before the item heading), and the canonical example shows a single-root declaring FAQ component with conditional data-state/data-thin-form/class, branching inner content, items as ### headings, intro assembly included.
- .claude/skills/dev-build-astro/subroutines/phases/component-build.md — item 7 and the validation checklist line sharpened (criterion 5): both still point at the pattern and now state the one-root rule in their own words. Found before editing: item 7 said the thin branch delegates "to the shared note form" (ambiguous about root ownership) and the checklist line said data-thin-form lives on "note-form card roots" (the card is inner markup; the marker is on the component's own root). Neither file anywhere stated data-section is note; no other contradictions found.
- .claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md — NOT edited. It mentions thin_form only as a field to extract in Step 2 and states no thin mechanics or root identity, so nothing contradicts the repaired rules.
- kit/pattern-section-container.astro — NOT edited. Its header comment already matches the one-root rule (data-state/data-thin-form on the thin-form root); reported as required, no contradiction.

Tests run:
- akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name r1-docs -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/thin-states-declared-r1 && bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts'
  Result: check r1-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/check-r1-docs-1795628881029-649478.log (14 pass, 0 fail)
- Manual verification beyond the test: the stacking block and the canonical example's thinNoteClasses string match the repaired fixture's utility set exactly (8 utilities, same order, none missing, none extra; the five predecessor-side role remaps absent); grep scan confirms no remaining statement that the thin root's data-section is note or that the note form owns a root.
- Note: bun install was run once in the worktree (dependencies were not installed); it touches node_modules only, no tracked files.

Known limitations:
- thin-docs.test.ts is lenient about this unit's surface (existence plus keyword presence); the strict parts of criteria 1-4 (verbatim utility set, corrected grouping examples, single-root example shape) are verified by the manual checks above, not by the test. If the fixture utilities change again, nothing mechanical catches pattern drift.
- The pattern keeps the walk's SectionNote card shape (H2 inside the card, heading passed in) while the fixture's SectionNote is fixture-scale (copy only, H2 outside); per the brief, fixture-scale simplifications are not framework guidance, so the walk shape stands.

Unverified criteria: none.
