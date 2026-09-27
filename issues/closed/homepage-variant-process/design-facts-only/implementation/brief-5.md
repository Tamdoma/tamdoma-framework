# Brief 5: audit fixtures (expected updates, client-font cases, blueprint fixtures)

## 1. Goal

Update audit fixture expectations to advisory non-blocking and add the new client-font and blueprint-smoke fixtures per plan D9, D10, D12. Depends on briefs 3-4 for the contract metadata and runner behavior; files do not overlap.

## 2. Numbered acceptance criteria

1. Fixtures 02, 07, 08, 09, 11 keep their `rule_ids` and flip to `"blocking": false`. Their `input.html` files are untouched.
2. Fixture `INDEX.md` purpose lines for 02, 07, 08, 09, 11 read as reported-advisory, non-blocking (no "hard-fail ... blocks" wording for those cases).
3. New fixture `15-client-font-exempted` (or next free number if taken): Inter page plus `client-fonts.json` listing Inter; `expected.json` has `"blocking": false, "rule_ids": []`.
4. Companion fixture `16-client-font-unlisted` (or next free number): identical Inter page, no `client-fonts.json`; `expected.json` has `"blocking": false, "rule_ids": ["overused-font"]`.
5. New `test/blueprint-fixtures/single-phase.md` with frontmatter phases `mockups`, `mockups-content-verify`, `mockups-impeccable-audit` passes the smoke.
6. New `test/blueprint-fixtures/phase-triple.md` with phases `mockups-prep`, `mockups`, `mockups-finalize`, `mockups-content-verify`, `mockups-impeccable-audit` passes the smoke.
7. A triple whose content-verify is named `mockups-prep-content-verify` fails the smoke (covered per the brief-4 inverted case; if brief 4 chose a fixture-file approach over in-memory, write that third fixture file here instead).
8. Density-capped fixtures (03, 12, 14), `01-pass-clean`, `04-non-renderable-svg`, and `05-waived-finding` are untouched.

## 3. Read-first list

- `.claude/skills/_shared/libraries/impeccable-design-contract/fixtures/02-hard-fail-gradient-text/expected.json` and `input.html`
- `.claude/skills/_shared/libraries/impeccable-design-contract/fixtures/09-hard-fail-overused-font/input.html` (copy this page for criteria 3-4)
- `.claude/skills/_shared/libraries/impeccable-design-contract/fixtures/INDEX.md`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (brief-4 version: `readBlueprintPhases` frontmatter shape, smoke paths, inverted-case approach)
- Copy this existing pattern: the `09-hard-fail-overused-font` input page and the live blueprint frontmatter in `.claude/workspaces/website/blueprints/local-business-website.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Five `expected.json` edits: `{"blocking": false, "rule_ids": [...]}` preserving each existing id list (02 keeps both `gradient-text` and `ai-color-palette`).
- `fixtures/INDEX.md`: five purpose-line edits.
- Two new fixture dirs with `input.html` (Inter `font-family` page matching the existing overused-font detection regex `/font-family\s*:\s*['"]?(?:Inter|...)/`), one with `client-fonts.json` = `{"families": ["Inter"]}`.
- `test/blueprint-fixtures/*.md`: markdown files with YAML frontmatter `phases:` list; each phase has `name`, `skill`, and `route` where the smoke requires it (`design-create-mockup` unit needs content-verify skill `test-verify` route `mockup-content`; audit skill `test-audit-design-impeccable`). Mirror the phase field shape from the live website blueprint exactly.
- Read the brief-4 runner first: if the inverted misname case reads a fixture path, create that exact path here; if in-memory, criterion 7 needs no file.

## 5. Do-not, reasons and exceptions

- Do not edit `run-fixtures.ts` (brief 4 owns it); reason: avoid collisions; exception: none.
- Do not edit live blueprints under `.claude/workspaces/`; reason: out of scope; exception: none.
- Do not rename existing fixture dirs (keep `hard-fail-*` names); reason: minimal diff, names are historical; exception: none.
- Do not touch `input.html` of existing fixtures; reason: detection inputs are locked; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: the runner, live blueprints, fixture renames, and existing inputs are all out; scope or interface conflict means mismatch, fixed only by a revised brief from B.

## 6. Ordered steps

1. Read the brief-4 runner to confirm smoke paths, frontmatter shape, and inverted-case approach.
2. Apply the five `expected.json` flips + INDEX lines (criteria 1-2, 8). Verify with `git diff --stat` that only those files changed.
3. Create the two client-font fixtures (criteria 3-4).
4. Create the blueprint fixtures, plus the misname file only if the runner needs it (criteria 5-7).
5. Run `bun run test:audit-design-impeccable` as evidence (this is the targeted check for this brief, not the full suite). Red evidence: run it before edits and paste the failures. Expect green after.
6. Run section 7 command.

Advisory size: about 12 files, under 20 turns.

## 7. Commands

In `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-facts-only`, with `AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c`:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run this command plus the section 6 step-5 targeted check. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold, the targeted fixture run is green, and the section 7 command passes. Paste before/after runner output and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
