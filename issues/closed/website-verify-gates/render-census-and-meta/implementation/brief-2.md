# Brief 2: section-content.ts kit reader

## 1. Goal

Plan D7: `.claude/skills/dev-build-astro/kit/section-content.ts` is the single reader of `{shape, content}` section blocks (A100: `sectionParts` / `sectionBody` / `sectionProse` / `itemText` / `firstLink`), copied into consumer projects at `src/utils/section-content.ts`; kit templates and assembly docs use it; `dev-assemble-batch` forbids page-local block parsing.

## 2. Acceptance criteria

1. `kit/section-content.ts` exists, strict-typed, no external deps beyond what a consumer Astro project has. Exports:
   - `sectionParts(entry): SectionBlock[]` — all `blocks[]`, never truncated; non-block input → `[]`
   - `sectionBody(entry): string` — joined block `content` strings
   - `sectionProse(entry): string[]` — block `content` split into paragraph strings (blank-line split)
   - `itemText(item): string` — text of one item (string → itself; `{text|title|label|content}` → first present string field; else `''`)
   - `firstLink(entry): {text, href} | null` — first link-shaped value (`{href|url, text|label}`) found in the entry's own link fields (`cta`, `link`, `button`, `links[]`)
2. `pattern-page-template.astro` demonstrates importing the reader for section access (replace the ad hoc `pageData` section example with a `data.sections` + `sectionParts` example consistent with contracts.md storage).
3. `page-assembly.md`: the inline `blocks.filter(...)` example (the `SectionSpecialtyBody` snippet ~line 255-275) is rewritten to use `sectionParts`/shape-filter helpers from the reader; the CUSTOM and TEMPLATE "Structured data consumption" paragraphs name `src/utils/section-content.ts` as the single reader and forbid hand-rolled `block.items`/`block.intro`/`entry.body` access; a copy step is added (kit → `src/utils/section-content.ts`).
4. `dev-assemble-batch/SKILL.md` gains one rule: page files never parse section blocks locally; all block access goes through `src/utils/section-content.ts` helpers (A100).
5. `kit/README.md` gains a `section-content.ts` entry in the same style as `asset-base.js` (copy target `src/utils/section-content.ts`, purpose, when to use).
6. `kit/contracts.md` Section D gains one line naming `src/utils/section-content.ts` as the canonical reader satisfying obligation 1 (iterate all blocks).

## 3. Read-first list

- `issues/open/website-verify-gates/render-census-and-meta/plan.md` D7
- `.claude/skills/dev-build-astro/kit/{contracts.md,pattern-page-template.astro,pattern-asset-base.js,README.md}` — storage shapes + copy-into-project precedent + README style
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — ad hoc access to replace (CUSTOM ~line 131-155, TEMPLATE ~line 223-275)
- `.claude/skills/dev-assemble-batch/SKILL.md` — where the rule lands
- `issues/chart/skill-lane-rebuild/INTAKE.md` F39/A100 — the defect class (`block.items`, `block.intro`, `block.outro`, `entry.body`, `links[]` gating)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- New `.claude/skills/dev-build-astro/kit/section-content.ts` — the five exports above; `SectionBlock { heading?: string; content: string; shape?: string }`.
- `kit/pattern-page-template.astro` — reader-based section example.
- `kit/contracts.md` — one line in Section D.
- `kit/README.md` — one template entry.
- `subroutines/phases/page-assembly.md` — reader usage + copy step + forbid hand-rolled access.
- `.claude/skills/dev-assemble-batch/SKILL.md` — one forbidding rule.

## 5. Do-not, reasons and exceptions

- Do NOT create a shared `_shared/libraries` module — the reader is copied into consumer projects; consumer code cannot import framework paths (kit precedent: `pattern-asset-base.js`).
- Do NOT add markdown parsing to the reader — `set:html`/`md()` rendering stays the page's obligation (contracts.md D2); the reader returns raw block content.
- Do NOT redesign the block schema — `{shape, content, heading?}` is locked by contracts.md.
- Do NOT edit `verify-*` scripts or fixtures — this unit is docs + one kit module.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from B.

## 6. Ordered steps

1. Write `kit/section-content.ts`.
2. Update `pattern-page-template.astro`, `contracts.md`, `README.md`.
3. Update `page-assembly.md` (both consumption paragraphs + the filter example + copy step).
4. Update `dev-assemble-batch/SKILL.md`.
5. Typecheck the new file the way the repo typechecks kit TS (check `tsconfig.skills.json`/`skills:typecheck` coverage; if kit `.ts` files aren't typechecked, verify syntax with `bun build --no-bundle` or `tsc --noEmit` on the single file).
6. Run the changed-tests command.

Advisory size: ~6 files, under 25 turns.

## 7. Commands

`AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All criteria pass; the reader file compiles; docs consistently name `src/utils/section-content.ts` as the single reader.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
