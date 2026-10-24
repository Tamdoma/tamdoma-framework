# brief-3: site-dist derivatives + body-face preload (U3, wave 3)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-renderer-1-10-3-u3

## 1. Goal

Plan D5+D6 in `.claude/skills/dev-render-satellite/scripts/site-dist.ts` only: emit WebP hero derivatives with `Bun.Image`, fill `PlacedPhoto.srcset`, and preload the body family's 400 face instead of `profileFaces[0]`. Plus one line in `kit/quickref.md` documenting hero derivatives.

## 2. Numbered acceptance criteria

1. For each `hero-background` photo, `ctx.photos` carries `srcset: [{width, href}, ...]` ascending by width: generated WebP derivatives at `HERO_SRCSET_WIDTHS = [640, 1024]` filtered to `w < photo.width`, then the copied source as the final candidate `{ width: photo.width, href: <copied source href> }`.
2. Derivative files land under `dist/assets/` named `<source-basename>-<w>w.<content-sha16>.webp`, produced by `new Bun.Image(fileBytes).resize(w, 0, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 })` — `Bun.Image` is a Bun global (no import; the frozen bundle's importCheck rejects non-built-in imports). Source photo bytes and `photos.json` are never written.
3. `design-profiles.test.ts` criterion-4 loop passes including the new assertion: every page's single `<link rel="preload" as="font">` href contains the `fonts.json` face file with `family === profile.fonts.body.family && weight === 400`, for every pool profile.
4. `fontPreload` is computed once by a helper: `const fontPreload = (faces: FontFaceSrc[], profile: DesignProfile | null): string[] | undefined` — picks `faces.find(f => f.family === profile.fonts.body.family && f.weight === 400)?.href`, returns `[href]` or `undefined` when absent. BOTH `ctx.assets` branches (prepare :833 and dist :903) use it; prepare's `fontPreload` field already exists.
5. `hero-photo.test.ts` criterion-5 test fully green; criterion-3 tests stay green.
6. Photos with other placements get no `srcset`; a `hero-background` source narrower than 640 emits `srcset` with only the source candidate.
7. `kit/quickref.md` gains one line documenting that `hero-background` photos emit `Bun.Image` WebP derivatives at 640/1024w plus the copied source.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadPhotos` (:560), `ctx.photos` map (:906), `copyHashedAsset` (:430), `fontPreload` sites (:833, :903), `sha256Hex` import.
- `.claude/skills/dev-render-satellite/templates/context.ts` — `PlacedPhoto.srcset` (added by U2, wave 2; verify it exists before coding).
- `.claude/skills/dev-render-satellite/scripts/profiles.ts` — `FontFace`, `FontFaceSrc`, `fontFacesFor`.
- `.claude/skills/dev-render-satellite/test/hero-photo.test.ts` criterion-5 — the srcset contract (ascending, all-but-last `.webp` in dist/assets, last === src === copied `.jpg`).
- `.claude/skills/dev-render-satellite/test/design-profiles.test.ts` ~:310 — the preload assertion.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Verified on this host (Bun 1.4.3): `new Bun.Image(bytes).resize(w, 0, {fit:'inside', withoutEnlargement:true}).webp({quality:80}).buffer()` returns a `Promise<ArrayBuffer>`; `.metadata()` gives `{width, height}`. If the API differs, test it in a 3-line `bun -e` first.

## 4. Change list and needed interfaces

Owned paths: `scripts/site-dist.ts`, `kit/quickref.md`. Land first: U2's `PlacedPhoto.srcset` field + hero `<img>` markup. Shared file: `test/hero-photo.test.ts` is A's — never edit.

Implementation: in `runPipeline`'s dist branch, replace the synchronous `photos.map(...)` with a `for`/`Promise.all` that (a) copies the source via `copyHashedAsset` as today, (b) for `photo.placement === 'hero-background'`, loops `HERO_SRCSET_WIDTHS.filter(w => w < photo.width)`, derives each webp via `Bun.Image`, writes `<basename>-<w>w.<sha>.webp` (same hash-suffix scheme as `copyHashedAsset`, which is sync — replicate its naming or extract its naming line), and builds `srcset`. `loadPhotos` keeps returning `filePath`; the map already has it. Export nothing new except `HERO_SRCSET_WIDTHS` if a test needs it (it doesn't — keep it module-private const).

`fontPreload` helper near `copyProfileFonts` or inline as a module function; both `ctx.assets` initializers call it.

## 5. Do-not, reasons and exceptions

- Do not touch render-page.ts, context.ts, styles.ts, any test file, profiles.ts or the photo gate — wave isolation.
- Do not generate derivatives for non-hero placements or `prepare` mode.
- Do not import `sharp` or any module — `Bun.Image` global only (frozen bundle constraint).
- Do not change the single-preload count or `font-display: swap`.
- A test that stays red after correct code is a returned mismatch, never a test fix. Restated: return a mismatch instead of changing scope/interfaces; the exception is a revised brief from A.

## 6. Ordered steps

1. `ls node_modules/.package.json` — if absent, `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Verify `PlacedPhoto.srcset` exists in context.ts (U2 landed); if not, stop and report (do not implement context.ts yourself).
3. Apply changes per section 4.
4. Run section-7 commands; iterate to green.
5. Commit site-dist.ts + quickref.md. Return the report.

Advisory size: 2 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name u3-srcset -- bun test ./.claude/skills/dev-render-satellite/test/hero-photo.test.ts -t 'srcset'`
- `akrogon run-check --name u3-preload -- bun test ./.claude/skills/dev-render-satellite/test/design-profiles.test.ts -t 'each built dist carries'`
- `akrogon run-check --name u3-hero-all -- bun test ./.claude/skills/dev-render-satellite/test/hero-photo.test.ts`
- `akrogon run-check --name u3-emission -- bun test ./.claude/skills/dev-render-satellite/test/photo-emission.test.ts` — all green except the one stale hero-background case A is correcting (report it, don't fix it).

Do not run akrogon verify or the whole test dir.

## 8. Done-when, evidence and report

Section-7 commands green except the documented-stale photo-emission case. Commit on detached HEAD: `feat(satellite-renderer-1-10-3): Bun.Image hero webp srcset + body-face font preload (#371/#372)`. Cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
