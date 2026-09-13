# Sub-brief 2: blocking map step in four HTML-writing subroutines

## 1. Goal

Wire the Reference Section Mapping contract (defined in `kit/contracts.md` by brief-1) into every subroutine that writes mockup HTML (plan D4).

## 2. Acceptance criteria

1. `subroutines/build/variant-builder.md`: new blocking step inserted immediately before "### Step 9: Build Complete Homepage HTML" (renumber or label consistently with the file's existing style — the file uses `Step 9.5` for a mid-sequence insert, so `### Step 8.5: Map Reference Sections (BLOCKING)` fits). Step text: resolve the reference source from `reference_site_path` or `reference_url` in the master handoff, then apply `kit/contracts.md` → "Reference Section Mapping" before writing any HTML; unmapped sections are recorded as `UNMAPPED_REFERENCE_SECTION` findings, not silently dropped.
2. `subroutines/build/page-builder.md`: same step inserted before "### Step 6: Compose Page HTML" as `### Step 5.5: Map Reference Sections (BLOCKING)`, same contract reference.
3. `subroutines/phases/whole-skill-homepage-variants.md`: same step inserted before "### Step 5: Build Each Variant" as `### Step 4.5: Map Reference Sections (BLOCKING)`, same contract reference.
4. `subroutines/phases/whole-skill-page-mockups.md`: same step inserted before "### Step 7: Compose Each Page HTML" as `### Step 6.5: Map Reference Sections (BLOCKING)`, same contract reference.
5. Each file's validation checklist gains one line: `- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing` (place near the existing census/data-section lines).

## 3. Read-first

- `issues/open/content-authoring/mockup-reference-contract/plan.md`
- `.claude/skills/design-create-mockup/kit/contracts.md` — the mapping section written by brief-1
- The four subroutine files listed above
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Four markdown files, one inserted step + one checklist line each. The step references `kit/contracts.md` → "Reference Section Mapping"; it does not duplicate the procedure.

## 5. Do-not

- Do not touch `phases/whole-skill-mockup-refine.md` (edits existing HTML, preserves base inventory), `prep/*`, `finalize/*`, `targeted/*`, `validation/*`, SKILL.md, contracts.md, or quickref.md — other briefs own those or they are out of scope.
- Do not renumber existing steps wholesale; use the `.5` insert convention already present in these files.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1–4. Edit each file in the order listed in section 2.
5. Run section-7 command.

Advisory: 4 files, under 20 turns.

## 7. Commands

```
: "20816b5b316de5a424eba23bb91363577a4fd98d" && AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All five criteria hold; commands pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
