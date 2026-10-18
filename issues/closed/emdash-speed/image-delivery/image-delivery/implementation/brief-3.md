# Brief 3: wrapper unwraps the delivery URL + doc lines

## 1. Goal

Plan D2 + docs (leaf `image-delivery`). The adapter (landed, U1) emits `src` as `/_image?href=<encoded file route>&w=1920&f=webp`. The wrapper must hand core `Image` the raw file route, not the transform URL, so the transform happens once.

In `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro`: compute the image value passed to `<Image>` so that when `image` is an object whose `src` parses (via `new URL(src, "http://placeholder")` or similar) to pathname `/_image` and carries a non-empty `href` search param, that `href` value is used as `src` instead; every other value passes through unchanged (including `href` absent/unparseable — pass `src` as-is). Applies to keyed records and string-derived objects alike — one rule, no branching on `meta.storageKey`.

Suggested shape (match file style): a small pure helper above the component, then `image={unwrap(image)}` or a `const imageValue = ...` before the `<Image>` tag.

## 2. Numbered acceptance criteria

1. A `src` of `/_image?href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2Fkey.png&w=1920&f=webp` reaches core as `src: "/_emdash/api/media/file/key.png"` (decoded file route).
2. Records with non-`/_image` `src`, `/_image` `src` without `href`, and non-string `src` pass through with all other fields intact (`id`, `meta`, `alt`).
3. Doc lines updated per section 4.
4. Fixture copy `.claude/skills/dev-build-astro/test/emdash-kit/site/src/components/EmDashImage.astro` stays byte-identical to the kit file.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro` — the whole file; keep the doc-comment style and prop contract.
- `node_modules/emdash/src/components/EmDashImage.astro` ~line 139 — core prefers `img.src` over storageKey, so the unwrapped file route is transformed once by core.
- `.claude/skills/dev-build-astro/kit/README.md` sections `### emdash/pattern-emdash-image.astro` (~line 395) and `### emdash/adapters.ts` (~line 459); `.claude/skills/dev-build-astro/kit/quickref.md` lines ~66 and ~76.
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` header comment (lines ~1-32).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro`: add the unwrap (helper or inline expression) + one accurate header-comment line describing it.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/components/EmDashImage.astro`: byte copy of the kit file (`cp`).
- `.claude/skills/dev-build-astro/kit/README.md`: update the `pattern-emdash-image.astro` **Purpose** line (one clause: unwraps the adapter's `/_image` delivery `src` to its `href` before core transforms it once) and the `adapters.ts` **Purpose** line (one clause: media values emit `src` as the `/_image` delivery URL `/_image?href=<file route>&w=1920&f=webp`).
- `.claude/skills/dev-build-astro/kit/quickref.md`: same two one-line updates (lines ~66, ~76).
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` header: extend the compare sentence/paragraph with one clause — images under `/_image` compare by the sha1 of the original behind `href` plus a served-image delivery check.
- `.claude/skills/dev-build-emdash/subroutines/convert.md` and `.claude/skills/dev-build-emdash/kit/quickref.md`: grep for `sha1`, `byte`, `image` first; edit only if a line describes the old served-byte image rule — otherwise leave untouched.
- Prerequisites landed: U1 (adapter emits the delivery URL). Owned paths: the files listed above.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture seed — a red or wrong planned test is a mismatch returned to A.
- Do not touch `adapters.ts`, `compare.ts`, or any other `.astro`/`.ts` file beyond the list.
- Do not add `srcset`, priority, or other unplanned behavior.
- Return a mismatch with evidence instead of changing an interface; the exception is a revised brief from A authorizing that change. Restated: scope and interface changes go back to the plan author, never into the diff.

## 6. Ordered steps

1. Edit `pattern-emdash-image.astro` (acceptance 1-2); `cp` to the fixture copy.
2. `bun install --frozen-lockfile --backend=copyfile`, then run the targeted check (section 7).
3. Edit the doc lines (acceptance 3), keeping each to one clause and the files' existing style.
4. Commit in one commit `feat(image-delivery): wrapper unwraps the /_image delivery src` (fixture copy is a test-surface file — check whether `src/test-files.ts` matches it; if so add the `Test-Change:` trailer naming the copy and the kit change as its source).

Advisory size: 5 files, under 20 turns.

## 7. Commands

Targeted checks only:

- `diff .claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro .claude/skills/dev-build-astro/test/emdash-kit/site/src/components/EmDashImage.astro` — must be empty.
- `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` — still green (touches nothing it reads, but confirms the fixture).

Keep kept output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Acceptance 1-4 hold; diff empty; commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
