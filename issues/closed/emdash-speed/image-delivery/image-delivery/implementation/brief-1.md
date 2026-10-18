# Brief 1: adapter `withAlt` emits the `/_image` delivery URL

## 1. Goal

Plan D1 (leaf `image-delivery`): `withAlt` in `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` emits `src` as `/_image?href=<encodeURIComponent(file route)>&w=1920&f=webp` for a stored media record with `meta.storageKey` and no string `src`, and for a root-relative string starting `/_emdash/api/media/file/`. The file route inside `href` is `/_emdash/api/media/file/${encodeURIComponent(storageKey)}` for records and the raw string for string values — the `href` value is then `encodeURIComponent`'d as a whole.

Unchanged values: records with a string `src`, records without `storageKey`, strings already starting `/_image`, absolute URLs, all other strings. `alt` folding behavior is untouched. The record keeps `id`, `meta.storageKey`, `meta` and every other field.

## 2. Numbered acceptance criteria

1. `blockToSectionProps` on a record `{ provider, id, meta: { storageKey: "key-123.png" }, width, height }` returns the same record plus `alt` and `src: "/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2Fkey-123.png&w=1920&f=webp"` (storageKey percent-encoded inside, whole route encoded as href).
2. `blockToSectionProps` on the string `"/_emdash/api/media/file/key-123.png"` returns `{ src: "<same delivery URL>", alt }`.
3. An `/_image` string, an `https://` string, and a record with a string `src` render unchanged (alt still applied).

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` — `withAlt` at ~line 180, `isRecord`, `blockToSectionProps`; copy the file's existing style.
- `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` lines 273-330 — the tests that must go green (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts`: change only the `withAlt` function — the `src` it computes for records gains the `/_image?href=…&w=1920&f=webp` wrapper, and the string branch wraps only `/_emdash/api/media/file/`-prefixed strings, passing everything else through as `{ src: value, alt }`. Keep the existing comments accurate or tighten them to the new contract; no new helpers unless one line is clearer.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/adapters.ts`: overwrite with a byte copy of the kit file (`cp`). The README/quickref contract requires the fixture copy to stay identical to kit code.
- Prerequisites landed: none — this is wave 1. Owned paths: the two files above, nothing else.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a red or wrong planned test is a mismatch returned to A.
- Do not touch `pattern-emdash-image.astro`, `Sections.astro`, seed files or `compare.ts` — other units own them.
- Do not add responsive `srcset`, hero priority logic, or other unplanned behavior — plan exclusions.
- Do not change the `alt` folding or the `{ alt }` handling for non-record non-string values.
- Return a mismatch with evidence instead of changing any interface; the exception is a revised brief from A authorizing that change. Restated: scope and interface changes go back to the plan author, never into the diff.

## 6. Ordered steps

1. Read `adapters.ts` and the test expectations; edit `withAlt` (acceptance 1-3).
2. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then run the targeted test (section 7); iterate until green.
3. `cp` the kit file over the fixture copy; rerun the targeted test.
4. Commit both files in one commit with message `feat(image-delivery): adapter emits the /_image delivery URL` (no test-file changes, so no Test-Change trailer).

Advisory size: 2 files, under 15 turns.

## 7. Commands

Targeted tests only:

- `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts`

Keep kept output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All three acceptance criteria hold: `bun test adapters.test.ts` exits 0; the kit file and fixture copy are byte-identical (`diff` empty). Commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
