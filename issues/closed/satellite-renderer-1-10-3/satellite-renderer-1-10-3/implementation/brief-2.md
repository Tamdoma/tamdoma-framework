# brief-2: hero markup — <img> + scrim (U2, wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-renderer-1-10-3-u2

## 1. Goal

Plan D4 markup half: when a `hero-background` photo exists, the hero `<section>` gains `.hero-has-photo`, emits `<img class="hero-bg">` as its first child, and wraps the copy in `.hero-scrim`; the `.bg-surface-card` text wrapper and the `background-image` style attribute are gone. No-photo pages emit byte-identical markup to today. Files: `.claude/skills/dev-render-satellite/scripts/render-page.ts` and `.claude/skills/dev-render-satellite/templates/context.ts`.

## 2. Numbered acceptance criteria

1. For a `PlacedPhoto` with `placement === 'hero-background'` present in the page's photos (already filtered by `source.urlPath` at renderPage line ~512): every hero variant section carries classes `hero hero-<variant> hero-has-photo` (variant classes unchanged: `hero-lede` has class `hero`, `hero-split`/`hero-band` keep `bg-surface-elevated`), the first child is `<img class="hero-bg" src="<href>" width="W" height="H" loading="eager" fetchpriority="high" alt="...">`, and the section has NO `style=` attribute.
2. The hero copy sits inside `<div class="hero-scrim">`: hero-lede wraps `title + lede`; hero-plain wraps `title`; hero-split wraps `title + lede` INSIDE `.hero-text` (the `.hero-side bg-surface-card` aside stays outside the scrim and unchanged); hero-band emits `<div class="hero-band-card hero-scrim">` INSTEAD of `bg-surface-card` (band keeps its padding/radius class, swaps the surface card for the scrim).
3. `img.hero-bg` emits `srcset` ONLY when `photo.srcset` is defined and non-empty: `srcset="<href> <w>w, <href2> <w2>w, ..."` with candidates joined `, ` in array order. `fetchpriority="high"` always on hero-bg; `alt` = `photo.decorative ? '' : photo.alt` like `photoImg`.
4. With no `hero-background` photo, emitted hero markup is byte-identical to today (the no-photo committed test must stay green): `hero-split` keeps `<div class="hero-text"><div class="bg-surface-card">…` only when a background existed before — re-check: today `text()` wraps ONLY when a background exists, so no-photo markup already has no card wrapper; keep that exact behavior.
5. `hero-image` `img.hero-photo` rendering unchanged (it stays wherever the variant puts it — inside the scrim's parent, NOT inside `.hero-scrim` unless the copy container already held it: for hero-split the image lives in `.hero-text` OUTSIDE the scrim so the photo isn't under the dark box).
6. `PlacedPhoto` in `templates/context.ts` gains `srcset?: { width: number; href: string }[]` (optional; absent in all existing fixtures).
7. `photo-emission.test.ts` 'hero-background sets the image and wraps hero text in bg-surface-card' will be corrected by A after your commit to the new contract — do not edit any test.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `heroModule` (~:280), `photoImg`, `text()`, `backgroundAttr`.
- `.claude/skills/dev-render-satellite/templates/context.ts` — `PlacedPhoto`.
- `.claude/skills/dev-render-satellite/test/hero-photo.test.ts` — the committed proof (do not edit): regexes `/<img[^>]*class="hero-bg"/`, `/<section class="hero[^"]*" style="[^"]*background/` (must not match), `hero-scrim`/`hero-has-photo` containment, `srcset` candidate parsing (`url NNNw` comma-separated, ascending, last candidate url === src).
- `.claude/skills/dev-render-satellite/test/photo-emission.test.ts` — `photo()` fixture helper shape (~:360).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `scripts/render-page.ts`, `templates/context.ts`. Land first: U1's styles.ts commit (`.hero-has-photo`, `.hero-bg`, `.hero-scrim` rules exist so the browser assertions pass). Consumed by U3: it fills `PlacedPhoto.srcset` and emits the derivative files — your markup must already read `photo.srcset` per (3) so U3's data flows through unchanged. Interface added by you: `srcset?: { width: number; href: string }[]` on `PlacedPhoto`.

Markup mechanics: in `heroModule`, when `background` is defined: `sectionClass = existing classes + ' hero-has-photo'`; prepend `heroBgImg(background)` as the section's first child; replace the `text()` card wrap with `<div class="hero-scrim">` around the same inner content (for hero-band, fold `hero-scrim` into the existing `hero-band-card` div's class list); delete `backgroundAttr` and the `style=` attribute; keep `imageHtml` where the variant puts it today. When `background` is undefined: emit exactly today's markup — do not refactor the no-photo branches.

`heroBgImg` helper beside `photoImg`: emits `class="hero-bg"`, src, width, height, `loading="eager"`, `fetchpriority="high"`, optional `srcset` (`(photo.srcset ?? []).map(c => c.href + ' ' + c.width + 'w').join(', ')` — include the source candidate as the last entry ONLY if site-dist appends it; your code just renders the array order given, and when `srcset` is undefined emits no attribute).

## 5. Do-not, reasons and exceptions

- Do not touch styles.ts (U1 landed), site-dist.ts (U3 owns), or ANY test file — including the two tests that will go stale (photo-emission :378, operator-photos-e2e ~:228); A corrects them. If hero-photo.test.ts assertions look wrong for correct markup, return a mismatch with evidence, never a test edit.
- Do not change `hero-image`, `section-background` or `inline` photo rendering.
- Do not drop `bg-surface-elevated` or variant classes from the section — only the style attr and the card wrapper are removed.
- No new emitted classes beyond `hero-has-photo`, `hero-bg`, `hero-scrim`.
- Restated: return a mismatch instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps

1. `ls node_modules/.package.json` — if absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read render-page.ts heroModule and context.ts PlacedPhoto.
3. Apply the changes per section 4.
4. Run the section-7 commands; iterate until green except the two documented-stale tests.
5. Commit render-page.ts + context.ts. Return the report.

Advisory size: 2 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name u2-hero -- bun test ./.claude/skills/dev-render-satellite/test/hero-photo.test.ts -t 'criterion 3'`
- `akrogon run-check --name u2-hero-c5 -- bun test ./.claude/skills/dev-render-satellite/test/hero-photo.test.ts` — the criterion-5 test needs U3's derivatives; if it fails ONLY on srcset/derivative assertions (srcset attr absent or missing files), that's a documented pending, not a mismatch: report it as such. The markup assertions inside it (img tag, eager, sized, no style attr, photos.json/source unchanged) must pass.
- `akrogon run-check --name u2-photo-emission -- bun test ./.claude/skills/dev-render-satellite/test/photo-emission.test.ts` — expected: the one 'hero-background sets the image' test fails (stale expectation A will correct); every other test in the file must stay green, especially 'no-photo output' byte-identity.
- `akrogon run-check --name u2-viewport -- bun test ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts` — full file green (hero-plain selector change + no-photo identity).
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck` if that script exists in package.json; else `bun --version` note and skip.

Do not run akrogon verify or the whole test dir.

## 8. Done-when, evidence and report

All section-7 commands green except: photo-emission's single stale hero-background case (report its exact failure line) and hero-photo's criterion-5 srcset assertions (if they fail, name which sub-assertions: missing srcset attr vs missing files — that tells A whether U3 covers it). Commit on detached HEAD: `feat(satellite-renderer-1-10-3): hero-background renders prioritized img + scrim wrapper (#371/#366)`. Cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
