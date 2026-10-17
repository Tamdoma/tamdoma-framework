# Brief 4 — Acceptable fixture: storefront product route with valid variations

Worktree: /home/ivan/.akrogon/worktrees/framework/storefront-judgments-u4

## 1. Goal

Add route `/products/drain-jetter` to the `acceptable` finished-site-review fixture showing the valid variations every judgment must pass (plan D3/D5; criterion 2). You own only `.claude/skills/test-verify/kit/fixtures/finished-site-review/acceptable/`.

## 2. Acceptance criteria

A real browser capture of the built fixture must measure on `/products/drain-jetter` at 360x800:

- `first_screen`: an action matching /buy|basket|cart/i with `positioning` in `['fixed','sticky']` and `bounds.top < 800` — a sticky bottom buy bar visible at load that holds the price + "Buy now". At least one `price_candidates` entry with `visible_first_screen === true` (the price may live only in the bar).
- `images.items`: at least one image with `oversized_pointer === true` that is a valid `object-fit: cover` crop — a wide natural image (e.g. 1600px) rendered inside a narrow fixed-height crop container (`overflow:hidden` + `object-fit:cover`). Also one lazy image that never loaded: `loading="lazy"` placed well below the fold → `state: 'unobserved'`, `loaded: false`.
- `cards.items`: a related-products grid where EVERY measured card has `photo_point.owning_anchor` and `title_point.owning_anchor` non-null, covering three variants: (a) stretched title link — card `position:relative`, `h3 a::after{content:"";position:absolute;inset:0}`; (b) whole-card anchor — the `<a>` wraps the whole card content; (c) card with sibling control — photo+title inside one `<a>` and an "Add to basket" `<button>` as a sibling (this card must have `other_controls` non-empty). Copy the three shapes from `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/cards.html` (Beta/Gamma/Delta cards).
- No seeded defects: price+buy on first screen via the bar, no dead card links, no composition/rhythm/colors violations (match the fixture's existing surfaces: `#0b3d2e` topbar, `surface-light` `#f4f7f5`, `#10261e` footer, `action-primary` `#e8b13c`), no consent overlay (plan D6).
- `.build-origin.json` and `project/.build-published.json`: `routes` gains `/products/drain-jetter` (array stays sorted); `build_id` recomputed as sha256 of sorted routes joined by `\n`, identical in both files (note: the acceptable fixture's current build_id equals the unacceptable one's — the same formula over the same route list produces one value; recompute, don't copy).
- Real PNG assets of claimed size (e.g. `jetter-1600.png` 1600px wide for the crop; a `lazy-below.png`).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/acceptable/dist/index.html` — copy its HTML/CSS style.
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product-sticky.html`, `product.html`, `cards.html` — proven markup for sticky bar, image variants, card variants.
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `EXPR_FIRST_SCREEN`, `EXPR_IMAGES`, `EXPR_CARDS` (card candidate requires img + text + an interactive element; a stretched-link card qualifies via its anchor).
- PNG generation as in sibling brief: any transient tool; only `.png` files committed.

## 4. Change list

- New `dist/products/drain-jetter.html`: topbar, product title, sticky bottom bar (`position:fixed;bottom:0`) holding price + "Buy now", gallery containing the cover-crop image plus gallery thumbnails sized correctly, enough content to place a `loading="lazy"` image below the fold, specifications section, related-products grid with the three card variants, footer.
- New `dist/assets/*.png`.
- `dist/.build-origin.json` and `project/.build-published.json`: routes + build_id.
Nothing else. Do not touch `unacceptable/` (worker 3), capture.ts, docs or tests.

## 5. Do-not

- Do not seed any defect — every judgment must pass this page with zero findings.
- The cover-crop image must be the only oversized-pointer image and it must be a real cover crop; do not leave other unflagged oversized images.
- The lazy image must be genuinely below the fold and `loading="lazy"` so the browser never loads it — do not force-load it.
- No consent overlay, no second route, no `/products` index.
- build_id formula fixed. Unclear file role → mismatch, not guess. Exception: a revised brief.

Restated: one route, all variations valid, real PNGs, sorted routes + sha256 build_id, no consent.

## 6. Ordered steps

1. Write `products/drain-jetter.html` per criteria (sticky bar first — it guarantees the first-screen judgment passes).
2. Generate PNGs at true sizes.
3. Update both `.build-*.json` files.
4. Self-check (targeted): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` then
   `akrogon run-check --name u4-capture -- bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff /tmp/u4-handoff.json --out /tmp/u4-capture`
   with handoff `{"inputs":{"dist_root":"<worktree>/.../acceptable/dist","project_path":"<worktree>/.../acceptable/project"},"outputs":{}}`.
   Read `/tmp/u4-capture/products-drain-jetter-360.json` and confirm every criterion-2 measurement; iterate until green.
5. Commit owned paths; report commit ID + measured values.

Advisory size: ~4-5 files, under 20 turns.

## 7. Commands

The real-capture command in step 4 (own check name). No bun test commands.

## 8. Done-when, evidence, report

All criterion-2 measurements true on a real capture; committed; report commit ID and values.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
