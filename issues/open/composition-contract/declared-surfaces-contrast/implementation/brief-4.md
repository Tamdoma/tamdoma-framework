# Brief U4 — dev-build-astro consumption + check removal

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u4` (run `bun install` there first).

## 1. Goal

The Astro build consumes the three-state section `background` (D2): omitted/empty inherits, `"<declared-name>"` applies class `bg-surface-<name>` (D1), `{component_owned:{component,variant}}` gets no added background. Legacy `bg-surface-base|card|elevated` values resolve by name match. Build-side parity enforcement (Check 16's Check 3) and alternation mandates are removed (D3). Leaf criteria served: brief 2, 3.

## 2. Acceptance criteria

1. `libraries/tailwind-integration.md` and `tailwind-integration-reference.md`: the closed `bg-surface-base|card|elevated` list becomes "one `bg-surface-<name>` utility per background the design system declares"; the emission pattern (each class sets background + all five `--role-*` vars; `text-role-*` reads nearest surface var; dark scheme replaces the full variable set under `meta.theme_mode: both`; no independent `dark:bg-*` pairing) is preserved per declared name.
2. `page-assembly.md`: the one-line "Apply `background` classes from composition" (:194) becomes three-state resolution: empty/absent → inherit (no class); string → `bg-surface-<name>`; `component_owned` → emit nothing, note the painting component+variant. Examples (:218,:340) show declared names.
3. `composition-checks.js`: the Check 3 block (:221-233, template-branch `routeContent.includes(section.background)`) deleted entirely; Checks 16/17/18 function names and export shape unchanged; no renumbering.
4. `whole-skill-default.md:296-297` (Phase 3C) updated to the three-state contract; :885 transitional-subsection mandate softened to guidance; `content-separation-patterns.md:394-430` transitional-background rules become guidance text; `mockup-to-components-guide.md:195` alternation sentence removed.
5. Kit `.astro` templates and `generate-status-pages.mjs` keep their `bg-surface-*` literals (D1: identical class names from declared backgrounds base/card/elevated) — verify only; `kit/contracts.md:120-141,195-196` examples updated to three-state text.
6. `bun run test:sb-arch-selftests` green in the worktree.

## 3. Read-first

- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md:45-128`
- `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md:41-126`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:184-200,215-245,335-400`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js:200-255`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:290-300,880-890`
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

Per acceptance criteria. `kit/contracts.md:132,138` example `"background"` values → declared names (or one `component_owned`); :195-196 className example → `bg-surface-<declared>` + `text-role-*`.

Needed interfaces (locked by the plan): `background: undefined|""|"<declared-name>"|{component_owned:{component:string,variant:string}}`; emitted class `bg-surface-<name>`; `bodyBackground` takes a declared name only.

## 5. Do-not

- Do NOT add re-alternation or any background re-derivation — the build applies what the composition declares, nothing else.
- Do NOT touch `page-measure.mjs`, `dist-dir.js`, verification-gates.json, or any test-verify file — wave-2 sibling unit and later units own those.
- Do NOT touch `composition-checks.js` outside the Check-3 block; the rest of Check 16 stays.
- Do NOT change kit template class literals (bg-surface-base in layout/footer/skip-link) — D1 keeps them valid.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (advisory: ~9 files, ~40 turns)

1. Read composition-checks.js around :221-233; delete the Check 3 loop, leaving the comment numbering sane.
2. Rewrite the tailwind-integration surfaces/Runtime Binding sections for declared names.
3. Rewrite page-assembly.md :194 + examples + checklist.
4. Update whole-skill-default, content-separation-patterns, mockup-to-components-guide, kit/contracts.md.
5. Run `bun run test:sb-arch-selftests` — green.
6. Run the section-7 command; commit.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u4 && bun install && AKROGON_BASE=148482e13f14200191a612a986f774c62574cf7c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All acceptance criteria green; arch selftests green; commit on the detached worktree. If you change an existing test file (path rule in `src/test-files.ts`), end the commit message with `Test-Change: <path> <source and reason>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
