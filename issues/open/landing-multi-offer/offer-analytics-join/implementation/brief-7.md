# Brief 7: implementation-guide offer gate lines (C6)

## 1. Goal

Add the C6 operator import gate to the "Loading gtm-container-import.json" section of the implementation guide template.

## 2. Numbered acceptance criteria

1. The section gains exactly these gate lines (using the template's existing `{placeholder}` style with an offer-slug placeholder): the operator exports the container first; the preview must show no Deleted rows and no overwritten resource whose name does not end with ` - <offer_slug>` unless the import file declares it as shared; the screenshot is saved as `gtm-import-preview.png` in the offer's analytics folder; then the after-export is saved and the workspace is published.
2. A format-render of the template with a sample slug shows the slug in those lines (one-off check; permanent assertions land in U6).
3. No other section of the template is touched.

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (step 10, N3)
- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `kit/templates/implementation-guide.md.j2`: "Loading gtm-container-import.json" section only.
- Chunks that must land first: none. Paths owned this wave: the template file only.

## 5. Do-not, reasons and exceptions

- Do not touch test files (U6 adds C6 assertions there); exception: none.
- Do not reword untouched sections; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: template only, no test edits, no rewording, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Read the section and add the gate lines (criteria 1, 3).
2. Render-check: substitute a sample slug into the section (small node one-liner over the template text) and show the slug in the gate lines (criterion 2).
3. Run section 7 command.

Advisory size: about 1 file, under 6 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted render output + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
