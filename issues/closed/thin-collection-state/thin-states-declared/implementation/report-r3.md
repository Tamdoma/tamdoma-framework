# Repair report R3 — thin-note pattern: distinct shared-card name + restored foreground overrides (round 2)

Commit: de1214baeb on branch thin-states-declared (worktree thin-states-declared-r3), over r4's 0063381df7. Two files changed, 17 insertions / 10 deletions.

## What changed

### .claude/skills/dev-build-astro/kit/pattern-thin-note.md (F6 + F7)

F6 — shared card renamed and de-identified from comp-section-note:
- Every `SectionNote` mention removed (zero remain, verified by grep): the own-root rule, the note-card markup intro, the canonical example import/usage, and the shared-card source block all now say `NoteCard` / `NoteCard.astro`.
- New coexistence paragraph after the own-root rule: the shared card is NOT `comp-section-note`; the canonical `comp-section-note` is a standalone bindable component with its own `data-section="note"` root and `{heading, body}` contract, bound directly for section-intro members; `thin_form: "comp-section-note"` names the note form and does not render that component; both coexist in one project (thin faq/features notes beside a standalone comp-section-note), and authoring NoteCard never touches the standalone.
- Canonical example: `import NoteCard from '../NoteCard.astro'` per the brief; the shared-card block intro now reads "never a root element, and never the standalone `comp-section-note`".

F7 — full predecessor override set restored in exact fixture form:
- The stacking utility block now carries all 13 fixture utilities verbatim, including the five predecessor-side remaps `[&:has(+[data-thin-form=note])]:[--role-{body,heading,muted,link,inverse}:var(--surface-canvas-{role})]!`.
- The intro sentence now states the mechanism in prose: the composition applies the surface inline with role variables — `surfaceStyle` writes both the background and all five `--role-*` foreground variables as inline styles — so the pair overrides background AND foreground roles, and every utility is important-marked because inline styles otherwise win.
- The reading bullet updated: the ten `[--role-*]` lines (five successor + five predecessor) move the first note's foreground onto the canvas too, because a background-only override leaves it rendering its old surface's foreground (white panel text) on the new light canvas.
- The canonical example's `thinNoteClasses` string updated to the same 13-utility string.

Nothing else weakened: count rule, own-root rule, marker-only inclusion rule, prose-fallback paragraphGroups semantics, own-form rule, and the canonical example shape are unchanged.

### .claude/skills/dev-build-astro/subroutines/phases/component-build.md (item 7)

Carried the same naming defect (F6), no foreground defect: `SectionNote` replaced with `NoteCard` plus the coexistence clause in one line — never the standalone comp-section-note, which keeps its own root and `{heading, body}` contract. The validation checklist line was already defect-free and was not touched.

## Hand verification (beyond the lenient scan)

(a) grep: zero `SectionNote` mentions remain in pattern-thin-note.md; component-build.md line 130 now names `NoteCard` only.
(b) character-for-character: extracted both fixture `thinNoteClasses` strings from thin-build.test.ts (COMP_FAQ and COMP_FEATURES — identical to each other), split into 13 tokens, compared token-by-token against the pattern doc's canonical-example string AND the verbatim stacking block: exact match in both positions, no missing, no extra, no reordered tokens.
(c) the comp-section-note coexistence rule is present verbatim: "The shared card is NOT comp-section-note", "coexist in one project", "thin faq/features notes render beside a standalone comp-section-note".

## Test result

`bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts` — 14 pass, 0 fail (run in the worktree after `bun install`; node_modules only, no tracked files).

## Deviations and judgment calls

1. The brief's second owned file `.claude/skills/design-create-components/component-build.md` does not exist. The only component-build.md is `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — the file my round-1 commit edited, whose item 7 is the thin-form guidance the brief describes. Edited that one; noted here.
2. The brief calls the target "the full 8-utility fixture string"; the fixture at HEAD actually carries 13 utilities (the round-2 test commit already added the five predecessor remaps). Per the brief's own instruction to read the fixture for the exact string, the doc now matches the real 13-token fixture verbatim. "8" was a stale count, not a different target.
3. Worktree creation needed `git worktree add --force` — the branch is checked out in the parent worktree (and in r4's). Committed directly on thin-states-declared as instructed.
4. On arrival the worktree index held an in-progress revert of part of r4's extract-template-family.ts fix (leftover pre-commit WIP; HEAD 0063381df7 already contains the finished fix). I verified the fixture suite passes at HEAD (`verify-extract-template-family-fixtures.ts` — all PASS including fail-check-image-bare-variant), restored the file to HEAD, and committed only my two docs files. r4's committed fix is intact; no r4 content is in my commit.
5. The canonical example uses `<NoteCard heading={heading} copy={copy} />`, not the fixture's `<NoteCard copy={copy} />`. The fixture's NoteCard is fixture-scale (copy only, H2 outside the card); round 1 established per its own brief that fixture-scale simplifications are not framework guidance and the walk's card shape (H2 inside, heading passed in) stands. Dropping the heading at the call site would contradict the doc's own NoteCard props block two paragraphs later. The brief's `(the fixture's exact usage)` parenthetical pins the component name and import path, both of which match exactly.
