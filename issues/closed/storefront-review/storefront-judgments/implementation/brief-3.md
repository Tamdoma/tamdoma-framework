# Brief 3 — Unacceptable fixture: storefront product route with three seeded defects

Worktree: /home/ivan/.akrogon/worktrees/framework/storefront-judgments-u3

## 1. Goal

Add route `/products/drain-jetter` to the `unacceptable` finished-site-review fixture with one seeded defect per new judgment (plan D3/D4; criterion 1). You own only `.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/`.

## 2. Acceptance criteria

A real browser capture of the built fixture (already-tested machinery) must measure:

- `first_screen` on `/products/drain-jetter`: an action labeled "Add to basket" with `bounds.top >= 800`, and the first `price_candidates` entry with `visible_first_screen === false`. Achieve this by putting the price and Add to basket below the fold: place them under a specifications block tall enough that the price text element's rect starts at/above 800 CSS px at 360x800. Keep the product title near the top (title placement is free).
- `images.items`: at least one `img` with `oversized_pointer === true` — e.g. a 1600px-wide PNG rendered at ~320 CSS px (a plain product gallery image, NOT a cover crop, so the pointer is a real defect here).
- `cards.items`: a related-products card whose `photo_point.owning_anchor === null` and `title_point.owning_anchor === null` — photo and title have no link of their own; the card has a small "View" CTA link to the product. (Copy the dead-card shape from `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/cards.html` "Alpha" card.)
- All other judgments stay unseeded: page must not break colors/rhythm/status-page (match the fixture's existing surfaces: `#0b3d2e` topbar, `surface-light` `#f4f7f5`, `#10261e` footer, `action-primary` `#e8b13c`) and must not add a new missing-action (the page carries a buy action; it just sits low).
- `.build-origin.json` and `project/.build-published.json`: `routes` gains `/products/drain-jetter` (keep the array sorted); `build_id` recomputed as sha256 of the sorted routes joined by `\n`, identical in both files; `built_at` may stay or bump.
- PNG assets real: generate actual PNG files of the claimed pixel size (see step 3), e.g. `dist/assets/jetter-1600.png` (1600x1200) and `dist/assets/jetter-card-400.png`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist/index.html` and `services/drain-clearing.html` — copy the fixture's HTML/CSS style exactly.
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product-low-buy.html`, `product.html`, `cards.html` — proven markup patterns for the seeded defects.
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `EXPR_FIRST_SCREEN`, `EXPR_IMAGES`, `EXPR_CARDS` for exact measurement semantics.
- PNG generation: `python3 -c "import zlib,struct,..."` or Bun with a minimal PNG encoder, or ImageMagick `convert -size 1600x1200 xc:...`. Any tool may be used transiently; only the resulting .png files are committed (no generator scripts).

## 4. Change list

- New `dist/products/drain-jetter.html` (product page: topbar nav, product title, gallery incl. the oversized image, a long specifications section, then price + "Add to basket" button ≥800px down, then a related-products card grid containing the dead-photo/title card; footer).
- New `dist/assets/*.png` images it references.
- `dist/.build-origin.json` and `project/.build-published.json`: routes + build_id per criterion above.
Nothing else. Do not touch `acceptable/` (worker 4), capture.ts, docs or tests.

## 5. Do-not

- Do not make the price a lazy/deferred element — it must be a measured price candidate (currency text matching the capture's currency regex: `£`/€/¥/$ + amount, e.g. `£95.00`).
- Do not add links to the dead card's photo or title — its `elementFromPoint` owning anchor must be null at both centers.
- Do not seed a consent overlay — consent states stay unproven for this leaf (plan D6).
- Do not add a second product route or a `/products` index; exactly one new route.
- build_id formula is fixed; do not invent another scheme. If a file's role is unclear, return a mismatch rather than guess. Exception: a revised brief.

Restated: one route, three named defects, real PNGs, sorted routes + sha256 build_id, no consent.

## 6. Ordered steps

1. Write `products/drain-jetter.html` modeled on existing fixture pages: inline `<style>` matching their class style (site-topbar, surface-brand/light, action-primary, card grid). Product title "Acme Drain Jetter"; product image `<img src="/assets/jetter-1600.png" width="1600" height="1200">` rendered at ~320px (no srcset, no cover); a specifications list long enough to push a `<p class="price">£1,095.00</p>` and `<a class="action-primary" href="/thank-you">Add to basket</a>` below 800 CSS px (verify by measuring, see step 2); a related-products `<section>` with two cards, at least one with unlinked `<img>` + `<h3>` and only a `<a>View</a>` CTA.
2. Generate the PNG assets at true sizes.
3. Update both `.build-*.json` files (sorted routes, sha256 build_id).
4. Self-check (targeted, ~2-4 min): `cd /home/ivan/.akrogon/worktrees/framework/storefront-judgments-u3 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then run the real capture over the fixture:
   `akrogon run-check --name u3-capture -- bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff /tmp/u3-handoff.json --out /tmp/u3-capture`
   where /tmp/u3-handoff.json contains `{"inputs":{"dist_root":"<worktree>/.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist","project_path":"<worktree>/.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/project"},"outputs":{}}`.
   Read `/tmp/u3-capture/products-drain-jetter-360.json` and confirm every criterion-2 measurement holds; iterate until it does.
5. Commit the owned paths; report commit ID + pasted measured-JSON excerpts.

Advisory size: ~4 files (1 HTML + 2-3 PNGs + 2 JSONs), under 20 turns.

## 7. Commands

The real-capture command in step 4 above (its own check name). No bun test commands — A runs the criterion proof.

## 8. Done-when, evidence, report

Criteria 2 measurements all true on a real capture; files committed; report commit ID and the measured values.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
