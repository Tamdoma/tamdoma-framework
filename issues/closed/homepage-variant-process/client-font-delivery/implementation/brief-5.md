# Brief 5: components and mockups font docs

## 1. Goal

Move the components and page-mockup docs from `tokens.yaml` fonts and Google imports to the font note. Covers plan D2, D10 and AC1, AC2.

## 2. Numbered acceptance criteria

1. `component-construction.md` Step 1 reads the chosen variant's `<script type="application/json" id="font-delivery">` note, copies local files into `_font-assets/` beside `_component-map.json`, and writes the note as `_font-delivery.json` with `assets_root: "_font-assets"` and unchanged `files[].path` values. The component library loads fonts from that note.
2. The `tokens.yaml` font-family and Google-URL lines are gone from `component-construction.md` (lines 71-72) and from `design-create-components/.../whole-skill-default.md` Step 3 (line 141).
3. `design-create-components/kit/contracts.md` gains a `_font-delivery.json` section after Naming Convention (lines 392-402) stating location, `assets_root`, and the load-from-note rule.
4. Page mockups load fonts from `_font-delivery.json`: `whole-skill-page-mockups.md` (lines 150, 196), `page-builder.md` (line 187), `page-assembler.md` (line 105), and `design-create-mockup/kit/contracts.md` (line 115) no longer require a Google Fonts import.
5. The `page-assembler.md` validation row checks font-note evidence instead of `fonts.googleapis.com`.
6. No `google_fonts_url` read remains in any touched file.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Worktree `.claude/skills/design-create-components/subroutines/build/component-construction.md` lines 60-90
- Worktree `.claude/skills/design-create-components/kit/contracts.md` lines 380-402
- Leaf `plan.md` Interfaces, D2, D10
- Leaf `design.md` Interfaces section (note schema, `assets_root` values)

Open the grounding index only if a path above is missing.

## 4. Change list and needed interfaces

Edit in the worktree, staying inside the listed lines per D10 (confirm each line number by grep before editing):

- `.claude/skills/design-create-components/subroutines/build/component-construction.md` lines 71-72.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` line 141 (leave line 137 to variant-code-carry).
- `.claude/skills/design-create-components/kit/contracts.md` after line 402: new `_font-delivery.json` section.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` lines 150, 196.
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md` line 187.
- `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md` line 105.
- `.claude/skills/design-create-mockup/kit/contracts.md` line 115.

Needed facts: variant note lives in `<script type="application/json" id="font-delivery">` in the chosen variant `<head>` with `assets_root: "assets"`; components write `_font-delivery.json` with `assets_root: "_font-assets"` beside `_component-map.json`; `files[].path` values never change; entry fields include `family, faces, source, files, embed_url, license_evidence, access, chosen_by`.

## 5. Do-not, reasons and exceptions

- Do not edit outside the listed lines (especially line 137 of components `whole-skill-default.md`). Reason: sibling leaves own adjacent lines. Exception: none.
- Do not change the note schema, `assets_root` values, or file locations. Reason: briefs 1, 2, 4, and 6 depend on them verbatim. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Do not touch code, fixtures, or `package.json`. Reason: other briefs own them. Exception: none.

Restated: reasons are locked line scope, verbatim cross-worker contracts, and single-writer files. The only exception path is a mismatch return leading to a revised brief from B.

## 6. Ordered steps

Advisory size: about 7 files, under 28 turns.

1. Components edits (criteria 1-3): construction step, phase step, contracts section.
2. Mockups edits (criteria 4-5): the five Google-import lines across four files.
3. Grep verify (criterion 6): `google_fonts_url` gone from all touched files; `fonts.googleapis.com` gone except intentional per-source examples (none expected in these files).

## 7. Commands

Run from the worktree root. This is the only regression command:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted check used inside the steps: the step-3 grep commands.

## 8. Done-when, evidence and report

Done when all six criteria hold, the greps are clean, and the section-7 command passes. Paste command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
