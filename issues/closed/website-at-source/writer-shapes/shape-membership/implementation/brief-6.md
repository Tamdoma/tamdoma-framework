# Brief 6 — U6: canonical sections for the verified Buffalo components

## 1. Goal
Author `libraries/canonical-sections/comp-section-text-units.md` and `comp-section-note.md` from Buffalo's verified composition bindings (plan D6). Worktree: `/home/ivan/.akrogon/worktrees/framework/shape-membership-u6`.

## 2. Acceptance criteria
- Both files exist under `.claude/skills/design-create-components/libraries/canonical-sections/`, following `client-gallery.md`'s section structure (Purpose, Prop Interface, Accessibility Contract, Responsive Layout, Composition Example, Verifiers, Migration Note).
- `comp-section-text-units.md` names `comp-section-text-units`, `body-prose`, and its verified props (`heading`, `intro`, `items`).
- `comp-section-note.md` names `comp-section-note`, `section-intro`, and its verified props (`heading`, `body`).
- `subroutines/build/component-construction.md` (~L120) gains the two new reference templates in its canonical-sections instruction **only if** that sentence enumerates the available templates as a closed list; leave it if it names only coverage-contract components.

## 3. Read-first
- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` (structure to mirror)
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/buffalo-cut/composition-maps/templates/location.json` (note: `section-intro`, props `heading`, `body`) and `industry.json` (text-units: `body-prose`, props `heading`, `intro`, `items`)
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` L115-125
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: the two new files + possibly `component-construction.md`. Blocks on: nothing. Created at commit: `a17689d334897d49411ab1dac8f9c56068ec2e56`.

## 5. Do-not
- Do not invent props beyond the verified bindings and reasonable accessibility/responsive prose.
- Do not touch contracts.md, phases, or tests.
- Never `git stash`; WIP commit then `git reset --soft a17689d334897d49411ab1dac8f9c56068ec2e56` into one commit.

## 6. Steps
1. Write both reference templates from the Buffalo evidence.
2. Assess component-construction.md L120 against criterion 4; extend only if it reads as an open list of available templates.
3. Run section 7.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/shape-membership-contract.test.ts` — the `canonical sections` test passes; remaining reds are other units' (components-step `["hero"]`/`block_shapes` if U5 is still in flight — not a mismatch).

## 8. Done-when / report
One commit; report commit id and results.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
