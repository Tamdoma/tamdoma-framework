# Worker R3 — thin-note pattern: distinct shared-card name + restored foreground overrides (round 2)

## Task
Repair the thin-note pattern guidance for review findings F6 and F7 (round 2). This is your second round on this file — the round-1 rewrite is yours; this round corrects two defects the review found in it.

## Files you own (edit only these)
- `.claude/skills/dev-build-astro/kit/pattern-thin-note.md` — the repair target
- `.claude/skills/design-create-components/component-build.md` — item 7 guidance if it needs the same naming/foreground corrections (read it first; edit only if it carries the same defects)

## Do not touch
Everything else. In particular not the fixture test file, not section-content.ts, not comp-section-note.md.

## Read first
1. `kit/pattern-thin-note.md` — your round-1 rewrite
2. `design-create-components/libraries/canonical-sections/comp-section-note.md` — the STANDALONE bindable note component: `comp-section-note` is a canonical component with its own prop interface `{ heading, body }`, bound for `section-intro` members, rendered as its own section root.
3. `kit/section-content.ts` lines ~341-351 — `surfaceStyle` sets BOTH `background-color` AND `--role-{body,heading,muted,link,inverse}` inline per the composition surface. This is the mechanism behind F7.
4. The walk's proof: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/styles/variant.css` lines ~421-425 — adjacent note sections get `background-color: var(--surface-canvas) !important` AND `--role-*: var(--surface-canvas-*)` remaps on BOTH the predecessor and the successor.
5. The fixture truth: `.claude/hooks/tests/thin-build.test.ts` — the `thinNoteClasses` constant inside COMP_FAQ/COMP_FEATURES now carries the exact corrected utility set (read it; it is the exact string the doc must teach): `[[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [&:has(+[data-thin-form=note])]:bg-surface-canvas!` plus five predecessor remaps `[&:has(+[data-thin-form=note])]:[--role-{body,heading,muted,link,inverse}:var(--surface-canvas-{role})]!`.

## Findings being repaired

**F6 — the shared inner card must not take the canonical note's identity.** Your round-1 rewrite named the rootless shared card `SectionNote.astro` and identified it as `comp-section-note`. That is wrong: `comp-section-note` is a standalone canonical component with its own section root, section id, and `{heading, body}` prop interface — compositions bind it directly for section-intro members (see the canonical doc's composition example). A builder following the pattern would overwrite the standalone component with a rootless partial. The repair: the shared thin inner markup lives under a distinct name — the fixture uses `NoteCard.astro` — and the doc must say explicitly: the shared card is NOT `comp-section-note`; the canonical `comp-section-note` keeps its own root and prop contract; the two coexist in one project (the fixture proves exactly this: thin faq/features notes render beside a standalone comp-section-note).

**F7 — the first stacked note's foreground must move to the canvas surface too.** Your round-1 rewrite dropped the predecessor-side `--role-*` overrides, keeping only the predecessor background override. Because `surfaceStyle` sets role variables INLINE per the composition surface, forcing only the background to canvas leaves the first note rendering its old surface's foreground (e.g. white panel text) on the new light canvas. The walk applies the role remaps to both roots. The repair: restore the full predecessor override set in the exact fixture form, and explain the mechanism (inline role variables) in one sentence — prose facts, no command lines.

## Pattern content after repair
Keep everything correct from round 1 (one literal root per component, own data-section, marker-only utilities, real paragraphGroups semantics, the canonical examples). Change exactly:
1. Every mention of the shared card: `SectionNote.astro` → `NoteCard.astro`; remove any identification of the card with `comp-section-note`; add the coexistence rule (standalone comp-section-note keeps its own root/contract; the shared card is inner markup under a distinct name).
2. The canonical example: `import NoteCard from '../NoteCard.astro'` / `<NoteCard copy={copy} />` (the fixture's exact usage — check COMP_FAQ in the test).
3. The stacking utility block: the full 8-utility fixture string including the five predecessor role remaps; update the prose to say the pair overrides background AND foreground roles because the surface is applied inline with role variables.
4. Do not weaken anything else.

## Verification
```bash
cd /home/ivan/.akrogon/worktrees/framework/thin-states-declared-r3
bun test --isolate ./.claude/hooks/tests/thin-docs.test.ts
```
Must pass. NOTE this scan is lenient — you must additionally verify by hand: (a) no mention of SectionNote.astro as the shared card remains; (b) the exact fixture utility strings appear verbatim; (c) the comp-section-note coexistence rule is present. Diff the utility strings against the fixture character-for-character.

## Report
Write `$LEAF/implementation/report-r3.md` (the REAL leaf path, not inside the worktree): what changed, hand-verification results, docs test result, deviations.
