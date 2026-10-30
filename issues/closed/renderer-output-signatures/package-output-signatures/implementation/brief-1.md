# Sub-brief 1: stylesheet banners, required chrome.json, slug-named photos (U1)

## 1. Goal

Implement plan decisions D2 (drop the four renderer banner comments from
the emitted package stylesheet), D3 (make `04-content/chrome.json` a
required input of `loadSiteInputs` with a named `INPUT_MISSING` halt
before any dist write) and D5 (name emitted photo files from the page
slug, not the source basename). Product code only; the criterion tests are
already committed red.

## 2. Numbered acceptance criteria

1. `sig-c1` passes: emitted `dist/assets/site.*.css` contains none of the
   four banner strings (`package fonts (woff2, copied into
   dist/assets/fonts)`, `generated block: satellite design tokens`,
   `component rules: semantic carriers and renderer-owned behaviours`,
   `package stylesheet (verbatim; model-owned rules win by source
   order)`), no case-insensitive `satellite`, and the fixture package's
   own `/* fixture package comment stays verbatim */` survives verbatim.
2. `sig-c2-required` passes: rendering site-1 with `chrome.json` removed
   throws `SiteRenderHalt` with code `INPUT_MISSING`, message containing
   `04-content` and `chrome.json`, and a pre-seeded `07-build/dist/`
   marker file is untouched (the halt precedes any dist write/delete).
   `sig-c2-pinned` stays green untouched.
3. `sig-c4` passes: every emitted photo source and derivative is named
   `<page-slug>.<hash16>.<ext>` / `<page-slug>-<w>w.<hash16>.webp`,
   including the home page (`home.<h>.jpg`), and every `src`/`srcset` URL
   resolves to a real emitted file.
4. `site-dist-photos.test.ts` passes fully (its updated slug-name
   assertions).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/templates/styles.ts` —
  `packageStylesheetLines` (the four banner comments to remove; the
  package css is appended verbatim last — keep that).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` —
  `loadSiteInputs` (lines ~265–325: the `existsSync(chromePath)` optional
  branch, `readJsonFile`, `parseChromeJson` under `{kind:'routes'}`,
  `ChromeCopyHalt → SiteRenderHalt` wrap), `SiteInputs` interface
  (`chrome?: ChromeJson` at ~line 128), `loadPhotos` and
  `copyPhotosToAssets` (basename naming today).
- `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts`
  — the exact assertions you must turn green (read-only).
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` —
  updated slug-name assertions (read-only).
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `parseChromeJson`,
  `ChromeJson`, `ChromeCopyHalt`.

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

- `.claude/skills/dev-render-satellite/templates/styles.ts`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`

Changes:

- `packageStylesheetLines`: delete the four renderer banner comment
  lines. Everything else (font-face block, token block, component rules,
  package css appended verbatim last) stays byte-identical.
- `loadSiteInputs`: remove the `existsSync(chromePath)` guard; read
  unconditionally via `readJsonFile(chromePath, siteId, "INPUT_MISSING")`
  then `parseChromeJson` exactly as today (keep the `ChromeCopyHalt →
  SiteRenderHalt` wrap). The halt must fire before any dist write —
  `loadSiteInputs` already runs before `rmSync(distDir)`, keep it that
  way. Update the stale comment above the read. `SiteInputs.chrome`
  becomes `chrome: ChromeJson` (non-optional). Other callers read
  `loaded.chrome` as a possibly-optional field in this checkout — that is
  fine; the other unit's code handles the non-optional form.
- `loadPhotos`: add `slug: entry.page` to each returned row (the photos
  entry's page slug).
- `copyPhotosToAssets`: emitted names become `<slug>.<hash16>.<ext>` for
  the source copy and `<slug>-<w>w.<hash16>.webp` for derivatives, where
  `<slug>` is that photo's row `slug`. Hash scheme, widths, srcset
  strings and skip/warning behaviour stay identical. Two photos on one
  page sharing a slug is intended — they differ by hash.

Chunks that must land first: none. Shared test resource: none (temp-dir
fixtures). Units sharing this wave: U2 owns
`scripts/site-package-render.ts` and `_shared/libraries/site-design.ts`
— disjoint.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture: tests are A's surface; a wrong or
  red planned test is a mismatch return.
- Do not touch `site-package-render.ts`, `site-design.ts`,
  `render-sites.ts`, `renderers/`, `SKILL.md`: owned by other units.
- Do not add fallbacks for a missing chrome.json (the point of D3 is the
  halt); the only exception is the existing `ChromeCopyHalt` re-wrap.
- Do not keep basename naming anywhere for emitted photo files; photos
  carry no `slug` today only because nothing recorded it — record it.
- A red criterion test after your code is correct is a mismatch with the
  failing output pasted, not a test edit. `sig-c3`, `sig-c5`, `sig-c6`
  stay red — they prove the other unit's criteria, not yours.
  `site-dist-frontmatter.test.ts` also stays red until U2 lands (its
  og:image assertion is U2's surface); do not fix it and do not run it.
- Reasons restated: test edits are forbidden (mismatch instead), other
  units' paths are forbidden (disjoint ownership), chrome fallback is
  forbidden (D3's required-input contract), basename photo names are
  forbidden (D5's slug contract).

## 6. Ordered steps

Advisory size: ~2 files, under 14 turns.

1. `templates/styles.ts` — remove the four banner comment lines
   (criterion 1).
2. `scripts/site-dist.ts` — `SiteInputs.chrome` non-optional;
   `loadSiteInputs` unconditional read + halt (criterion 2).
3. `scripts/site-dist.ts` — `loadPhotos` adds `slug`;
   `copyPhotosToAssets` slug naming for source + derivatives
   (criteria 3–4).
4. Run the commands in section 7; iterate until the named tests pass.

## 7. Commands

Install deps first, once:

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```

Targeted tests (run from the worktree root; `bun test` paths need `./`):

```sh
akrogon run-check --name u1-sig -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts -t "sig-c1|sig-c2|sig-c4"
akrogon run-check --name u1-photos -- bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts
```

Expected: `u1-sig` green for sig-c1, sig-c2 (both legs), sig-c4; the
filter may also run no other tests. `u1-photos` fully green.

## 8. Done-when, evidence and report

All criteria in section 2 pass with pasted `check <label>: <exit>
<path>` lines. Commit only your two owned files with a conventional
message; your commit touches no test file so no `Test-Change:` trailer is
needed. Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
