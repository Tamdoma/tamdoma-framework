# Brief 3: migration rewrites document-bound pageshow/pagehide + docs teach window form

Worktree: created by A at commit 3172e712f (bfcache-window-events leaf, test
commit). Edit only this worktree.

## 1. Goal

Plan D3 + D7, criteria 3 and 6. `migrate-to-baseline.js` must rewrite the
kit's old `document.addEventListener('pageshow'|'pagehide', ...)` lines to
`window`, idempotently, leaving other document listeners alone — and the four
libraries must teach the `window` form.

## 2. Acceptance criteria

1. `scripts/migrate-to-baseline.js` `classifyLayoutShape` gains a
   `documentEvents` marker:
   `/document\.addEventListener\(\s*['"](pageshow|pagehide)['"]/`.
   A `.astro` file with the marker and no router markers classifies `legacy`
   (not `migrated`). The existing clean check gains the document-listener
   marker: marker still present after `transformLayout` → `unrecognized`
   (so a shape the transform cannot rewrite is refused, never corrupted).
2. `transformLayout` gains a rewrite (after or beside rule 4) that turns
   `document.addEventListener(` into `window.addEventListener(` only when the
   first argument is the literal `'pageshow'` or `'pagehide'` (either quote
   style). All other `document.addEventListener` calls are untouched.
   Rewrite preserves the rest of the call verbatim.
3. `module.exports` gains `classifyLayoutShape` and `stepRouter`
   (`transformLayout` is already exported).
4. `node test/version-migration/lifecycle-events.test.mjs` exits 0 in your
   worktree — it proves classification, the rewrite, idempotency, untouched
   other listeners, and `stepRouter` writing the file.
5. The four libraries — `libraries/motion-mount-guide.md`,
   `astro-syntax-quickref.md`, `view-transitions-guide.md`,
   `prohibitions.md` — have zero occurrences of
   `document.addEventListener('pageshow'|'pagehide'` and at least one
   `window.addEventListener('pageshow'` each. Add one short line per doc
   stating browsers fire `pageshow`/`pagehide` at `window` only and
   `DOMContentLoaded` stays on `document` (best spot: beside the lifecycle
   rule sentence that already exists in each).
6. `node scripts/verify-mockup-prefix.js --self-test` — in your worktree the
   library asserts inside `kit-lifecycle-window` pass; asserts naming the
   three kit templates may stay red (sibling unit owns them).
7. `transformLayout`'s page-load bridge replacements (the
   `astro:page-load` → MPA listener rewrite) now emit `window.` bindings for
   `pageshow`/`pagehide` — its emitted text builds
   `document.addEventListener('pageshow'...` strings today; route them
   through the same rule or emit `window.` directly so the migration never
   reintroduces the dead form.

## 3. Read-first list

- `scripts/migrate-to-baseline.js`: `classifyLayoutShape` (~line 319),
  `transformLayout` (~line 655), `stepRouter` (~line 711), exports (~line
  1258), `NON_PAGELOAD_ASTRO_EVENTS` (~line 39)
- `test/version-migration/lifecycle-events.test.mjs` — your proof; DO NOT
  edit (committed test)
- `libraries/motion-mount-guide.md` lines ~20-50, `astro-syntax-quickref.md`
  ~330-345, `view-transitions-guide.md` ~55-215 (every lifecycle snippet),
  `prohibitions.md` ~68-97
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

You own:

- `scripts/migrate-to-baseline.js`
- `libraries/motion-mount-guide.md`, `libraries/astro-syntax-quickref.md`,
  `libraries/view-transitions-guide.md`, `libraries/prohibitions.md`

Interfaces: `classifyLayoutShape(content)` returns `{ state, markers?, note? }`;
`stepRouter(projectDir, layoutFiles)` returns `{ applied, note, perFile }`;
`transformLayout(content)` returns `{ text, changes }`. Signatures unchanged.

Shared test resource: none. Chunks that must land first: none (wave 1).
`subroutines/phases/version-migration.md` line ~86 describes the page-load
rewrite at contract level ("pageshow-persisted re-run") — no edit needed.

## 5. Do-not, reasons and exceptions

- Do not edit `test/version-migration/**` or
  `scripts/verify-mockup-prefix.js` — committed tests / sibling-owned.
- Do not rewrite `document.addEventListener` for any other event name — the
  criterion rewrites only the kit's own `pageshow`/`pagehide` lines.
- Do not weaken `NON_PAGELOAD_ASTRO_EVENTS` or any other classifier rule.
- `libraries/typed-nav-rendering.md` and `subroutines/phases/layouts.md` need
  no edit — they name events without a target; out of this unit's files.
- Write and edit no test; never `git stash`; WIP-commit + `git reset --soft`
  for set-aside; mismatch over scope change; revised brief is the exception.

## 6. Ordered steps

1. `classifyLayoutShape`: `documentEvents` marker + clean-check clause
   (criterion 1).
2. `transformLayout`: the document→window rewrite rule; make the emitted
   page-load bridge text use `window.` too (criteria 2, 7).
3. Exports (criterion 3).
4. Run `lifecycle-events.test.mjs`; green (criterion 4).
5. Edit the four libraries (criterion 5).
6. Run the mockup-prefix self-test; check which records pass (criterion 6).
7. `git diff` review; commit on the detached HEAD, one commit. Message like
   `fix: migrate-to-baseline rewrites document-bound pageshow/pagehide to window; docs teach window form`.

Advisory size: 5 files, ~30 changed lines, under 20 turns.

## 7. Commands

    node test/version-migration/lifecycle-events.test.mjs
    node scripts/verify-mockup-prefix.js --self-test

Run from the worktree root.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
