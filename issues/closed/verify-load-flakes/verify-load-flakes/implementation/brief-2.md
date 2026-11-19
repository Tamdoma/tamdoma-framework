# Worker brief 2 — storefront fixture gallery size and lazy distance (W1-U2, D4)

## 1. Goal

The storefront capture fixture's gallery image is sized in markup and its lazy below-fold image sits beyond Chrome's largest lazy preload distance at a 360x800 viewport, so the lazy image's position never depends on whether the gallery image has loaded. Plan decision D4.

## 2. Acceptance criteria

1. `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html` gallery `<img>` (the one with `src="/assets/gallery-320w.png"` and the srcset of 320w/640w/960w candidates) carries `width="320" height="320"`.
2. The `.below-fold` rule's `margin-top` is `3300px` (currently `1600px`), so the lazy image top is beyond 800 px viewport + 2500 px preload distance = 3300 px.
3. No other line of `product.html` changes; the `sizes`, `srcset`, `loading="lazy"` and all other markup stay byte-identical.
4. Existing storefront assertions keep passing unchanged: lazy `state` `unobserved`, `loaded` false; gallery `current_src` matching `gallery-\d+w`.

## 3. Read-first list

- `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html` — `.below-fold` at :17, gallery `<img>` at :29.
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — the assertions at :156-190 that must keep passing (read only, never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html` only.
Prerequisites: none. No shared test resource. Worker worktree created at commit `a1413273c21979e5f9c8818ca84d3d912d46b651`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, `page-measure.mjs`, or `package.json` — other units own them; a red test returns as a mismatch with the failing output.
- Do not touch sibling fixture pages (`index.html`, `cards.html`, other product-*.html) or the `assets/` PNGs — only `product.html` is owned.
- Do not add attributes beyond `width`/`height`, reorder markup, or reformat — the diff is exactly the two criterion lines.
- Never run `git stash` in any form; to set work aside, commit it as WIP, then `git reset --soft a1413273c21979e5f9c8818ca84d3d912d46b651` and recommit once before returning.
- Return a mismatch instead of changing scope; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree.
2. Add `width="320" height="320"` to the gallery `<img>` (criterion 1).
3. Change `.below-fold { margin-top: 1600px }` to `3300px` (criterion 2).
4. Run the section-7 command (criterion 4).
5. Commit once; return the commit ID and results.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test --isolate --timeout=300000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "image evidence"`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. This test launches a real browser over the fixture; it must pass with assertions unchanged.

## 8. Done-when, evidence and report

Two-line diff on `product.html`; the image-evidence test passes; one commit on the detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
