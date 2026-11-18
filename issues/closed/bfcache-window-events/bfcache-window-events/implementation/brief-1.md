# Brief 1: kit templates bind pageshow/pagehide on window

Worktree: created by A at commit 3172e712f (bfcache-window-events leaf, test
commit). Edit only this worktree.

## 1. Goal

Plan D1, criterion 1. Browsers fire `pageshow`/`pagehide` at `window` only;
the kit binds them on `document`, so they never run. Move the bindings.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` binds
   `pageshow` and `pagehide` on `window` (exactly once each);
   `DOMContentLoaded` stays on `document`.
2. `kit/emdash/pattern-emdash-layout.astro` same (double-quoted style there:
   `window.addEventListener("pageshow", ...)`, `window.addEventListener("pagehide", ...)`).
3. `kit/typed-header-template.astro` moves its single `pageshow` binding to
   `window`; it gains NO `pagehide` and no other listener; `DOMContentLoaded`
   stays on `document`.
4. The `window`/`document` asserts of the `kit-lifecycle-window` record pass
   for all three files (see Commands; library asserts in that record belong to
   a sibling unit and may stay red in your worktree).
5. No other content of these files changes: comments, imports, handler bodies
   and formatting are untouched except the `document.`→`window.` target swap.

## 3. Read-first list

- `kit/pattern-layout-template.astro` lines ~195-225 (the `<script>` block)
- `kit/emdash/pattern-emdash-layout.astro` lines ~145-170
- `kit/typed-header-template.astro` lines ~355-370
- `scripts/verify-mockup-prefix.js` `kit-lifecycle-window` record (~line 235)
  for the exact asserts you must satisfy
- This skill folder's `ponytail.md` (read it before editing)

## 4. Change list and needed interfaces

You own exactly three files, no others:

- `kit/pattern-layout-template.astro` — in the lifecycle `<script>` block,
  `document.addEventListener('pageshow', (event) => {` → `window.addEventListener('pageshow', (event) => {`
  and `document.addEventListener('pagehide', teardownMotion);` → `window.addEventListener('pagehide', teardownMotion);`
- `kit/emdash/pattern-emdash-layout.astro` — same two swaps, double-quoted.
- `kit/typed-header-template.astro` — `document.addEventListener('pageshow', (event) => {` → `window.addEventListener('pageshow', (event) => {` only.

The `INLINE SCRIPT COMPLIANCE (MPA)` comment blocks in the two layout
templates name events without a target; leave them unchanged.

Shared test resource: none. Chunks that must land first: none (wave 1).

## 5. Do-not, reasons and exceptions

- Do not edit `scripts/verify-mockup-prefix.js`, `scripts/migrate-to-baseline.js`,
  `libraries/`, `test/`, or `motion-check.js` — sibling units own them;
  editing them makes your commit conflict with theirs. Exception: a mismatch
  return to A with evidence.
- Do not add a `pagehide` listener to the typed header — criterion 1 forbids
  it; the assert counts `pagehide` listeners as 0 for that file.
- Do not restyle or reword the scripts/comments — byte-minimal diff; the
  fixture's lifecycle script is byte-compared to this template's in wave 2.
- Write and edit no test. A planned test red or wrong is a mismatch returned
  to A, never a test fix.
- Never run any `git stash` subcommand — every worktree of a repo shares one
  stash and a pop can lift a sibling's edit. To set work aside: commit it as
  a WIP commit and, before returning, `git reset --soft <creation commit>`
  and make the unit's returned commit once.
- Return a mismatch (conflicting requirement, evidence, smallest brief
  correction) instead of changing scope or interfaces; the exception is a
  revised brief from A.

## 6. Ordered steps

1. Edit `pattern-layout-template.astro` (criterion 1).
2. Edit `pattern-emdash-layout.astro` (criterion 2).
3. Edit `typed-header-template.astro` (criterion 3).
4. Run the self-test command and confirm the kit-template asserts pass.
5. `git diff` review: exactly the listener targets changed, nothing else.
6. Commit on the detached HEAD, one commit. Message like
   `fix: kit layouts and typed header bind pageshow/pagehide on window`.

Advisory size: 3 files, ~8 line edits, under 15 turns.

## 7. Commands

    node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test

Expected in your worktree: `layout-template-contract` PASS and
`kit-lifecycle-window` FAIL only on library lines (the four `.md` files are a
sibling unit's work — asserts naming `motion-mount-guide.md`,
`astro-syntax-quickref.md`, `view-transitions-guide.md`, `prohibitions.md` may
stay red; asserts naming the three kit templates must pass).

## 8. Done-when, evidence and report

Return when the three files carry the window bindings, the kit-template
asserts pass, and the diff is minimal. Report under section 8:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
