# Sub-brief 1: social-card.ts — U1

Worktree: `/home/ivan/.akrogon/worktrees/framework/social-preview-card-u1` (detached at `67cc870e`, leaf `social-preview-card`, repo framework).

## 1. Goal

Implement plan decisions D1, D2, D10(partial): the dev-build-astro `site-media-publish` step writes `public/og-image.jpg` — a 1200×630 JPEG under 300 KB showing the site name in `semantic.colors.<mode>.brand.onAccent` on `brand.accent` from `tokens.yaml`. Halts naming the missing input when the site name or either color is absent. Brief done-criteria 1–3.

## 2. Numbered acceptance criteria

1. `bun social-card.ts --project-path <dir> --design-system <dir>` writes `<dir>/public/og-image.jpg`: sharp metadata reports jpeg, 1200×630, <300 KB, bytes differ from a flat-fill 1200×630 JPEG (name actually rendered). The committed test uses `meta.project` "Café Ñandú & Co." — accented Latin and `&` must not break XML rendering.
2. Tokens missing `meta.project`, `semantic.colors.light.brand.accent`, or `semantic.colors.light.brand.onAccent`: exit 1, stderr names that dotted input, no `public/og-image.jpg` written.
3. Rerun after `brand.accent` changes → new card bytes; every other file under `public/` byte-identical.
4. `site-media-publish.md` documents the card step + halt; `seo-structured-data.md` "OpenGraph Images" names the `/og-image.jpg` default + the sitemap-shape gate.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/test/social-card.test.ts` (the locked test — do not edit)
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` (lines ~330–365: how `--design-system` resolves a dir-or-file path; CLI arg style `flagValue`)
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` (tokens shape: `meta.project`, `meta.theme_mode` ∈ dark|light|both, `semantic.colors.<scheme>.brand.accent/onAccent`)
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md`, `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` (docs to edit)

## 4. Change list and needed interfaces

Owned paths (this unit only):

- NEW `.claude/skills/dev-build-astro/scripts/social-card.ts` — `bun` script, no classes. Args: `--project-path <dir>` (required), `--design-system <dir-or-file>` (required), `--name <str>` (optional override). Resolve design-system arg: if it's a file use it, else `<arg>/tokens.yaml`; parse with `js-yaml` (`import yaml from "js-yaml"`, root dep). Site name = `--name` else `tokens.meta.project`. Scheme: `meta.theme_mode` `light`→light, `dark`→dark, `both`→light; anything else/missing → the needed `semantic.colors.<scheme>.brand.*` keys are absent → halt. Missing input → `console.error("SOCIAL_CARD_INPUT_MISSING:<dotted token path>")` for tokens (e.g. `meta.project`, `semantic.colors.light.brand.accent`) or `SOCIAL_CARD_INPUT_MISSING:site name` for a resolved-empty name, exit 1, nothing written. Missing tokens.yaml file → `SOCIAL_CARD_INPUT_MISSING:tokens.yaml:<path>` same shape. Render: build an SVG string 1200×630, `background` = accent, `<text>` in onAccent with font-family `DejaVu Sans, sans-serif`, XML-escape the name (`&` `<` `>` `"`), auto-fit: start ~110px, wrap on word boundaries to ≤3 lines, shrink font size until the longest line fits inside ~1000px width (measure ~0.6×font-size per char — a lazy heuristic is fine, the gate only checks bytes/dims), vertically center the block. `sharp(Buffer.from(svg)).jpeg({ quality: 80 })` → `<project>/public/og-image.jpg` via `.toFile`. Write only that file; mkdir `public/` if absent.
- EDIT `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` — after "Step 1: Run the publish command" add a short "Step 1b" (or extend Step 2 list): run `bun .claude/skills/dev-build-astro/scripts/social-card.ts --project-path <output_path> --design-system <design_system_path>` after publish succeeds; it writes/regenerates `public/og-image.jpg` from `tokens.yaml`; a missing input halts `SOCIAL_CARD_INPUT_MISSING:<input>` before any write. Add the code to the Errors table and the file to Outputs.
- EDIT `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — under "## OpenGraph Images" add: the default card `/og-image.jpg` is generated at site-media-publish from the design tokens (`social-card.ts`); the blocking `sitemap-shape` gate checks every non-404 page's `og:image`/`twitter:image` (present, absolute, identical, same-site, resolves to a real JPEG/PNG ≥1200×630 ≤8 MB).

Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `social-card.test.ts` or any fixture — tests are locked; a red test means the code is wrong or return a mismatch.
- Do not add a font subsystem, file reads beyond `tokens.yaml`, config flags, or fallbacks — plan locks exactly the two inputs + optional `--name`. Do not write any file but `og-image.jpg`.
- Do not touch `verify-sitemap.js`, crawl-compare, the emdash layout, or anything under `dev-build-emdash/` — other units own those.
- Return a mismatch (conflicting requirement + evidence + smallest brief correction) instead of widening scope; the exception is a revised brief from A.
- Restated: locked tests are A's; scope creep and sibling-file edits are returned as mismatch, never silently fixed.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (needed for sharp/js-yaml).
2. Read the test + token template; write `social-card.ts` (criterion 1–3).
3. Run the test command below; fix until green.
4. Also manually verify once: run on a tmp project where `tokens.yaml` holds `meta.project: "Plain Co"` — confirm `public/og-image.jpg` lands and `stderr` is empty.
5. Edit the two docs (criterion 4).

Advisory size: ~3 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name social-card -- bun test ./.claude/skills/dev-build-astro/test/social-card.test.ts`

Run only this. `akrogon verify`, criterion proofs and `checks` belong to A.

## 8. Done-when, evidence and report

All test assertions green through the cited `check` line; commit(s) on detached HEAD containing only owned paths; report the commit ID. `Test-Change:` trailers needed only if you touch a test-matched path — you must not.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
