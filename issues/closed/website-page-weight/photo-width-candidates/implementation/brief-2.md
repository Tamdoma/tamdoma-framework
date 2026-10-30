# Brief U2 — Component `/media` form + wiring/perf docs (plan decisions D4, D6)

## 1. Goal

`kit/pattern-optimized-image-template.astro` accepts a non-absolute `/media/...` (or `/offers/<slug>/media/...`) string `src` with `candidates` and a caller `sizes`, rendering a plain `<img src srcset sizes width height alt loading fetchpriority decoding class>`; an opt-in `phoneSrc` (one candidate url) wraps that same `<img>` in `<picture><source media="(max-width: 767px)" srcset>`. Remote-URL and ImageMetadata forms emit byte-identical HTML to base. Four docs gain the wiring, component, phone-source and budget rules (criteria 2, 3, 5).

Worktree: `/home/ivan/.akrogon/worktrees/framework/photo-width-candidates-u2` (detached, leaf HEAD; criterion tests committed and red — the fixture build currently fails with `remote src must be an absolute URL, got "/media/photos/hero.webp"`).

## 2. Numbered acceptance criteria

1. `bun run test:remote-image` exits 0: the `Media` case emits `src="/media/photos/hero.webp"`, `srcset="/media/photos/hero-640w.webp 640w, /media/photos/hero-1024w.webp 1024w"`, `sizes="50vw"`, `width="1600" height="900"`, `loading="lazy"`; the `MediaPhone` case wraps that identical `<img>` (sizes 100vw, `loading="eager"` + `fetchpriority="high"` because `priority`) in `<picture>` whose `<source>` has `media="(max-width: 767px)"` and `srcset="/media/photos/hero-640w.webp"`; every pre-existing Shopify/Unsplash/local assertion stays green.
2. `bun run test:image-prop-wiring` stays green (prepared-data boundary unchanged).
3. `image-prop-wiring.md` Step 5 (or its equivalent): a `SectionImage` resolved through `site-media-map.json` gains `width`, `height`, `candidates` copied verbatim from the map entry; satellite `image-manifest-v1` images (`/images/...`) keep their current shape; the singular `image` alias (from `images[0]`) carries the same fields. `kit/contracts.md` `SectionImage` documents the three optional fields and the same copy rule/alias.
4. `component-build.md`: every site-media-map-resolved `SectionImage` renders through the kit `/media` form (both layers of a doubled hero included); `phoneSrc` only for full-bleed cover heroes under a scrim/gradient/overlay, chosen by the section component (never inferred from `treatment`); no `<link rel="preload" as="image">` hero preload for such an image — `fetchpriority`/`priority` instead.
5. `performance-checklist.md`: the `(max-width: 767px)` phone source is named the one exception to the painted-width `sizes` rule; the generic `Optimize hero image size (< 200KB...)` checklist row and the `Images (hero)` `< 200KB` budget row are both deleted, leaving Rule 3 the one hero byte budget.

## 3. Read-first

- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` — whole file: props, the absolute-URL check (`new URL`), remote/local branches, `loading`/`fetchpriority`/`priority` rules, class handling.
- `.claude/skills/dev-build-astro/test/remote-image/site/src/pages/index.astro` — the `mediaPhoto` fixture and `Media`/`MediaPhone` usages (already written; read-only).
- `.claude/skills/dev-build-astro/test/remote-image/run.js` — exact emitted-attribute assertions including the `picture`/`source` regexes and the `MediaPhone` eager/priority expectations.
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`, `component-build.md`, `kit/contracts.md`, `libraries/performance-checklist.md` — the four doc surfaces.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `pattern-optimized-image-template.astro`: add props `candidates?: { url: string; width: number }[]`, `phoneSrc?: string`. For a `src` that is a string and not an absolute URL (`new URL(src)` throws): when `candidates` is present, require `width`, `height` and `sizes` (throw a clear error naming the prop when missing, matching the file's existing error style); emit `<img src srcset="{c.url} {c.width}w", ... sizes width height alt loading fetchpriority decoding="async" class>` reusing the existing loading/fetchpriority attribute logic (non-priority → `loading="lazy"`, no fetchpriority; `priority` → `eager` + `fetchpriority="high"`). When `phoneSrc` is present, validate it equals one of `candidates[].url` (throw naming the prop otherwise) and wrap that same `<img>` in `<picture><source media="(max-width: 767px)" srcset={phoneSrc} />... </picture>`. `candidates` absent on a non-absolute string → the same plain `<img>` without `srcset`/`sizes` beyond what's authored. The remote absolute-URL and ImageMetadata branches are untouched — their emitted HTML must not change.
- Docs: the four files per criteria 3–5, in their existing voice and length discipline.
- No preceding units.

## 5. Do-not, reasons and exceptions

- Do not edit, move or add any file under `test/` — the fixture page and `run.js` are frozen; a red or wrong planned test returns as a mismatch with evidence.
- Do not alter the remote/ImageMetadata emitted HTML or the `new URL` check's behavior on absolute URLs — criterion 3 requires base-output equality.
- Do not add a `sizes` derivation, `currentSrc` handling, or infer `phoneSrc` from `treatment` — locked design picks the section component as the chooser.
- Do not touch `site-media-publisher.ts`, `verify-first-paint.js` or `hero-first-paint`/`site-media-map.md`/`site-media-publish.md` — other units own them.
- Do not run `pkill -f`/`killall`/`pgrep|xargs kill` — matches other leaves' processes.
- Return a mismatch instead of widening scope; the exception is a revised brief from A. Restated: tests read-only, remote/local output frozen, no inference; mismatch is the exit, not improvisation.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read the template and `run.js` assertions; implement the `/media` form and `phoneSrc` wrap (criterion 1).
3. Run `bun run test:remote-image`; iterate until green.
4. Write the four doc updates (criteria 3–5); rerun `test:remote-image` (it asserts the checklist's remote-images section) and `test:image-prop-wiring`.
5. Commit only your owned paths on the detached HEAD.

Advisory size: about 5 files and under 30 turns; clearly more returns a mismatch with evidence.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation --name u2-remote -- bun run test:remote-image`
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation --name u2-wiring -- bun run test:image-prop-wiring`

Cite the printed `check <label>: <exit> <path>` lines; read logs back with `akrogon log <path>`.

## 8. Done-when, evidence and report

Done when both commands exit 0, the four docs are updated, commit exists with only the owned non-test paths changed. Report: commit ID, the two `check ...` lines and the suite's pass/fail summary lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
