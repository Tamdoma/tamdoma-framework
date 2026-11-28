# Sub-brief U4 — build/kit lane (thin-states-declared)

Worktree: `/home/ivan/.akrogon/worktrees/framework/thin-states-declared-u4` created at commit `766e928288` (leaf head after wave 1)
Owned paths: `.claude/skills/dev-build-astro/kit/pattern-thin-note.md` (new), `.claude/skills/dev-build-astro/kit/pattern-section-container.astro`, `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`, `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`, `.claude/skills/dev-build-astro/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`

## 1. Goal

Implement plan decisions D14, D15, D17: the kit thin-note pattern document (the build-side port of the Buffalo walk's thin-state rendering), component-build guidance pointing at it, and the required-field rule texts scoping `blankShownCovered` to scalar props.

## 2. Numbered acceptance criteria

1. New `.claude/skills/dev-build-astro/kit/pattern-thin-note.md` — a guidance document (the thin form is component-specific assembly, not byte-copyable code) holding all of:
   a. the count rule: the thin form renders when the component's rendered member count across its collection props is 0 or 1;
   b. the own-root rule: the component's literal `data-section` root carries `data-state="empty"|"single"` and `id={sectionId}`; note card markup inside is `<div>`-based, never a nested `<section>`;
   c. the note card markup itself as a copyable block, ported from the walk's SectionNote card (H2 left, markdown body right, tinted card — read the walk source at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/components/layout/SectionNote.astro`);
   d. the copy rule: thin copy is heading + intro + the single item's text, assembled per component kind, with the FAQ one-question shape as the canonical example (heading question over its answer);
   e. the prose fallback: `paragraphGroups(copy).length > 1` renders as prose with no `data-thin-form` and no note card (`paragraphGroups` already exists in `kit/section-content.ts` lines 384-398 — point at it);
   f. note-form roots carry `data-thin-form="note"`;
   g. stacking as adjacency utilities on the root: a note-form root preceded by a note-form root drops its top padding and both share the canvas surface — Tailwind important-marked arbitrary-variant utilities selecting `[data-thin-form="note"]`, ported from the walk's `[[data-section=note]+&]:pt-0` plus its variant.css surface remap (`!important` because inline `style` backgrounds otherwise win);
   h. the own-form rule: a component whose `thin_form` is its own ID renders its own thin layout (the walk's trust-signals shape: head, intro, the one item's copy as prose) with `data-state` but never `data-thin-form`, so it never stacks.
   The test asserts the file contains at least the strings `data-state`, `data-thin-form`, `paragraphGroups`, `comp-section-note` — but write it as real guidance, not keyword stuffing: a component author copying it must produce the fixture components in `.claude/hooks/tests/thin-build.test.ts` (read that test's SECTION_NOTE/COMP_FAQ component strings as the reference implementation).
2. `component-build.md` gains thin-form guidance as a new item in Step 4 (the conversion step owning conditional markup): read `thin_form` from the component map; when declared, build the thin branch copying `kit/pattern-thin-note.md`; the validation checklist gains one line. The test asserts the file contains `pattern-thin-note.md` and `thin_form`.
3. `component-library-analysis.md` Step 2's extraction list gains `thin_form` beside `consumes_shape`.
4. `kit/pattern-section-container.astro`'s header comment documents that a thin-form root also carries `data-state`/`data-thin-form` — one or two comment lines only; the pattern itself is slot-only and stays unchanged.
5. `kit/contracts.md` Section G and `content-extraction.md` Step 3c are reworded: `blankShownCovered` exempts only scalar props; a blank collection prop is judged by the component's declared `thin_form` alone (valid when declared, `SECTION_FIELD_EMPTY` when not, unjudged in check mode). The test asserts each file matches `/blankShownCovered[\s\S]{0,300}scalar|scalar[\s\S]{0,300}blankShownCovered/i` AND `/collection prop[\s\S]{0,400}thin_form|thin_form[\s\S]{0,400}collection prop/i`. Scalar coverage prose is preserved verbatim where possible.
6. `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts -t "kit thin-note pattern"` passes (2 tests) and the two "required-field rule texts" tests for your two files pass. Tests for design-create-components files in the same file are U5's and stay red in your worktree — ignore them.

## 3. Read-first list

- `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/components/layout/SectionNote.astro` — the walk source being ported.
- `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/components/layout/SectionFaq.astro` — the canonical copy-assembly example.
- `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/styles/variant.css` lines 419-426 — the surface remap being translated into utilities.
- `.claude/hooks/tests/thin-build.test.ts` — the reference fixture implementation (SECTION_NOTE, COMP_FAQ, COMP_TRUST strings).
- `.claude/skills/dev-build-astro/kit/section-content.ts` lines 384-398 — `paragraphGroups`.
- `.claude/skills/dev-build-astro/kit/contracts.md` Section G and `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3c — current coverage prose.
- `.claude/skills/dev-build-astro/kit/pattern-section-container.astro` — header comment style.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan.md D14, D15, D17: `/home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/plan.md`

## 4. Change list and needed interfaces

Docs-only lane: no code. The pattern document is guidance with copyable markup blocks, not a runnable component. Match the tone and structure of sibling kit docs (read `kit/pattern-*.md` neighbors if any exist).

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture file — tests are locked. Exception: none.
- Do not edit files outside your owned paths — in particular nothing under `design-create-components/` (U5) and no script files. Exception: none.
- Do not run `git stash`. To set work aside: WIP commit, before returning `git reset --soft 766e928288` and make one commit.
- Do not stop processes by command-line pattern.
- Restating: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the walk sources and the fixture reference implementation.
2. Write `pattern-thin-note.md` (criterion 1).
3. Edit `component-build.md`, `component-library-analysis.md`, `pattern-section-container.astro` (criteria 2-4).
4. Reword the two required-field texts (criterion 5).
5. Run the tests, iterate to green.
6. Commit once, message `docs: kit thin-note pattern and component-build thin-form guidance` (or similar). No Test-Change trailer.

Advisory size: 6 files (one new), under 30 turns.

## 7. Commands

Run through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name <label> -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/thin-states-declared-u4 && <cmd>'` and cite the printed `check <label>:` line:

- `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts -t "kit thin-note pattern"` (label u4-pattern)
- `bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts -t "required-field rule texts"` (label u4-texts)

Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Acceptance outcomes: criteria 1-6 green; one commit on `766e928288`; clean status; report the four lines plus commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
