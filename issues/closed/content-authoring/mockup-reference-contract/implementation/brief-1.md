# Sub-brief 1: SKILL.md inputs + contracts.md mapping + quickref rows

## 1. Goal

Declare the reference-site contract on `design-create-mockup` (plan D1, D2, D3, D6).

## 2. Acceptance criteria

1. `SKILL.md` `inputs.optional` gains `reference_site_path` (`type: path`, description: path to the built reference site — `src/components` plus `dist` or rendered output; never a static mockup when a built site exists) and `reference_url` (`type: string`, description: live URL of the reference site; alternative to `reference_site_path`).
2. `SKILL.md` `inputs` gains `one_of: [{mode: exactly_one, keys: [reference_site_path, reference_url], description: "Provide exactly one reference site source: reference_site_path OR reference_url"}]` — copy the `one_of` shape from `.claude/skills/design-create-design-system/SKILL.md` (sibling of `required`/`optional`, inside `inputs:`).
3. `SKILL.md` `shared_inputs` adds `reference_site_path` and `reference_url`.
4. `SKILL.md` Universal Rules table gains one row: rule "Reference site is a constraint", invariant "the reference site's section inventory and order bind the mockup; it is not inspiration — only `handoff.objective` may authorize deviations", executable owner naming the four HTML-writing subroutines (`build/variant-builder`, `build/page-builder`, `phases/whole-skill-homepage-variants`, `phases/whole-skill-page-mockups`).
5. `kit/contracts.md` gains a `## Reference Section Mapping` section containing: source resolution (path → built site `src/components` + `dist` or rendered HTML; URL → fetched live page; never a static mockup when a built site exists), enumerate reference sections in document order, map every reference section to a mockup `data-section` before writing HTML, preserve reference section order and spacing treatment one-to-one, record each unmapped reference section as `UNMAPPED_REFERENCE_SECTION: [name]` in the execution log and the notes file (`_mockup-notes.md` / `_page-mockup-notes.md`).
6. `kit/contracts.md` Per-Variant Validation Checklist and Page Mockup Validation Checklist each gain one line: `- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing`.
7. `kit/quickref.md` inputs table gains rows for `reference_site_path` (path, "Exactly one of path/url") and `reference_url` (string, "Exactly one of path/url").

## 3. Read-first

- `issues/open/content-authoring/mockup-reference-contract/plan.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/kit/contracts.md`
- `.claude/skills/design-create-mockup/kit/quickref.md`
- `.claude/skills/design-create-design-system/SKILL.md` — `one_of` precedent
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Three files, edits only. `one_of` keys must match the declared optional keys verbatim or the manifest is malformed (`validate-handoff-schema.ts:552`).

## 5. Do-not

- Do not touch subroutine files — brief-2 owns them.
- Do not add `when_mode`, do not move the inputs to `required`, do not edit `skill-dependencies.yaml`, do not change model/effort.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Edit `SKILL.md` frontmatter (criteria 1–3) and Universal Rules (criterion 4).
2. Edit `kit/contracts.md` (criteria 5–6).
3. Edit `kit/quickref.md` (criterion 7).
4. Run section-7 command; expect `contracts: verify` clean (frontmatter findings would flag malformed `one_of`).

Advisory: 3 files, under 15 turns.

## 7. Commands

```
: "20816b5b316de5a424eba23bb91363577a4fd98d" && AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All seven criteria hold; commands pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
