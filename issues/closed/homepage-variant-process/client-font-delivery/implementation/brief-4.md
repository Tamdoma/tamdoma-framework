# Brief 4: build-side font docs

## 1. Goal

Rewrite `font-setup.md` for per-source loading from the note, repoint the two `whole-skill-default.md` lines, and update the three build libraries for all four sources. Covers plan D9, D10 and AC3 plus the AC7 build-library part.

## 2. Numbered acceptance criteria

1. `font-setup.md` reads `_font-delivery.json` (the components-stage note), not `tokens.yaml`, for font families, faces, and sources.
2. It copies local files into `public/fonts/` keeping the same `files[].path` values and writes `<project_path>/font-delivery.json` with `assets_root: "public/fonts"`.
3. Per-source loading: `google` uses Fontsource with the recorded `faces` and `language_coverage`, falling back to a `<link>` to `embed_url` only when the package is missing; `local` writes `@font-face` rules for the recorded faces only; `provider-embed` adds a `<link>` to `embed_url` in `BaseLayout.astro`; `system` loads nothing. No hardcoded weight list or `latin` subset remains.
4. Frontmatter inputs, Input table, Process steps, and Step 7 are internally consistent with criteria 1-3.
5. `whole-skill-default.md` (dev-build-astro) line ~760 loads fonts from the note and line ~1035 consumes the per-source preload data in `BaseLayout.astro`.
6. `csp-security-guide.md` states per-source `font-src` and `style-src` origins: `'self'` for local and Fontsource, the Google origins for a google link, the provider origins for provider-embed.
7. `tailwind-integration-reference.md` font section and `performance-checklist.md` origins area no longer present Google as the only external font path and mention the four sources.
8. No `google_fonts_url` or `tokens.yaml` font read remains in the touched subroutine docs.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Worktree `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` (full, the file to rewrite)
- Worktree `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` lines 15-30, 65-80, 120-165
- Leaf `plan.md` Interfaces, D9, D10
- Leaf `design.md` Leaf architecture and Interfaces sections

Open the grounding index only if a path above is missing.

## 4. Change list and needed interfaces

Edit in the worktree, staying inside the listed lines per D10:

- `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md`: frontmatter (inputs: `font_delivery_path` plus `project_path`; outputs: `delivery_method`, `preload_imports`, `preload_links`), Input table, Process Steps 1-7, Step 7 recovery. Keep the prohibited-pattern section and verification section, repointed at the note.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`: line ~760 (Phase 5 font step) and line ~1035 (BaseLayout preload consumption). Confirm exact lines by grep before editing.
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`: lines 23, 72, 125, 143, 159-161.
- `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md`: lines 150-166.
- `.claude/skills/dev-build-astro/libraries/performance-checklist.md`: origins-list area (~line 755-765, confirm by grep for `fonts.googleapis.com`).

Needed facts: note container `{assets_root, fonts[]}`; entry fields `family, faces[{weight_min, weight_max, style}], language_coverage[], source, files[{path}], embed_url, license_evidence, access, chosen_by`; build `assets_root` is `public/fonts`.

## 5. Do-not, reasons and exceptions

- Do not edit outside the listed lines and sections. Reason: locked scope, sibling leaves own adjacent lines. Exception: none.
- Do not hardcode weights, subsets, or package names. Reason: the note is the source of truth. Exception: none.
- Do not change code or fixtures (briefs 1-3 own them). Reason: single writer per file. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: reasons are locked line scope, the note as source of truth, and single-writer files. The only exception path is a mismatch return leading to a revised brief from B.

## 6. Ordered steps

Advisory size: about 5 files, under 20 turns.

1. Rewrite `font-setup.md` (criteria 1-4, 8): frontmatter, Input, Process, Step 7. Derive each source path from the note fields.
2. Repoint `whole-skill-default.md` lines (criterion 5).
3. Update the three libraries (criteria 6-7): CSP per-source table and examples, tailwind font section, performance origins row.
4. Grep verify: `google_fonts_url` gone from touched subroutines; `fonts.googleapis.com` remains only in intentional per-source examples.

## 7. Commands

Run from the worktree root. This is the only regression command:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks used inside the steps: the two grep commands from step 4.

## 8. Done-when, evidence and report

Done when all eight criteria hold, the greps show only intentional mentions, and the section-7 command passes. Paste command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
