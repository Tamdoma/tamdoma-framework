# Sub-brief U3: tell the designer the link-plan placement (D5)

## 1. Goal

`design-prep.ts` emits `client_link_placement` in each site's spec from `<siteRoot>/04-content/link-plan.json`'s `site_placement` (`null` when the plan or key is absent); `check-design-instructions.ts` `SITE_KEYS` accepts the new spec key; `site-design.md` `## Inputs` documents the field. Plan decision D5.

## 2. Acceptance criteria

1. `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` passes, including the committed case `the spec carries the site's client_link_placement` (fixture `clientLinkPlacement: "rank"` → spec `client_link_placement === 'rank'`).
2. `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` passes, including `a spec file carrying only declared fields passes` (VALID_SPEC now includes `client_link_placement: rank`) and `the site-design unit instructions name the spec's client_link_placement`.
3. Specs for sites without `04-content/link-plan.json` still emit (no halt): `client_link_placement: null` — the file is optional in `loadSiteInputs` precedent.
4. `site-design.md` gains the field inside its `## Inputs` Fields sentence only; the fenced rules block is owned by another unit — do not touch it.

## 3. Read-first

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the spec literal (~lines 519-537, `const spec: Record<string, unknown> = { unit: 'site', ... repairs_used }`), `writeSpec`, and how `siteRoot`/`netRel` join; `existsSync`/`readFileSync`/`readJsonIf` helpers already imported.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `SITE_KEYS` set (~line 19).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — `## Inputs` Fields sentence.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — the committed new case and `clientLinkPlacement` fixture option; it writes `{"site_placement":"rank","client_url":"https://client.example/","pages":[]}` at `04-content/link-plan.json`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (`SITE_KEYS` + `client_link_placement`), `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (`## Inputs` section only). No shared test resource. Depends on nothing in this leaf; lands wave 1.

- Read `join(siteRoot, '04-content', 'link-plan.json')` once per site inside the emitted-unit loop (or hoist — your call; one read per emitted site is the smallest diff). Parse `site_placement` only when it is `'footer' | 'rank' | 'home'`; else `null`. Do not hard-fail on absent/unparseable plan — the designer's field is informational; a malformed plan is `null`, not a prep halt. Keep the read tolerant in the existing style (`readJsonIf` or try/catch, whichever the file already does for optional artifacts — match it).
- Spec gains `client_link_placement: <placement | null>` as a declared key.
- `site-design.md` `## Inputs`: extend the Fields sentence to name `client_link_placement` (the site's link-plan placement — footer | rank | home | null) and one clause telling the designer chrome must carry `{{{client_link}}}` inside its footer when the field is `footer`. Keep it inside the existing sentence structure; the fenced rules block below is off-limits.

## 5. Do-not, reasons and exceptions

- Do not touch the fenced rules block in `site-design.md` or `site-design-repair.md`: `SITE_PACKAGE_RULES` drift is another unit's diff, and `check-design-instructions.ts` requires byte-equality — your edit would break the gate twice. Exception: none.
- Do not hard-fail a site lacking `link-plan.json`: the plan is optional upstream of the audit. Exception: none — emit `null`.
- Do not emit the field only for footer sites: the test asserts `rank` verbatim and designers of home/rank sites also need the fact. Exception: none.
- Do not add steering tokens the instruction gate forbids (`style_hints:`, `section_list:`, `layout_catalog:`, `layout:`) anywhere in `site-design.md`: the --check-subroutines gate scans it. Exception: none.
- Do not edit any test: committed and locked; a red planned test is a mismatch return, not a fix.
- No new dependencies; keep the spec literal flat as today.

## 6. Ordered steps

1. Edit `design-prep.ts`: read + parse the site's `link-plan.json`, add `client_link_placement` to the spec literal (AC1, AC3).
2. Edit `check-design-instructions.ts`: add `'client_link_placement'` to `SITE_KEYS` (AC2 first case).
3. Edit `site-design.md` `## Inputs` (AC4).
4. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree (deps).
5. Run both commands in section 7; both must exit 0.
6. Commit one commit on detached HEAD with message `feat(client-link-save-rule): emit client_link_placement in site-design specs`; return the commit id.

Advisory size: 3 files, under ~15 turns.

## 7. Commands

- `akrogon run-check --name u3-design-prep -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — exit 0.
- `akrogon run-check --name u3-design-instructions -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — exit 0.

## 8. Done-when, evidence and report

All acceptance criteria met; both run-check `check <label>: <exit> <path>` lines pasted; commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
