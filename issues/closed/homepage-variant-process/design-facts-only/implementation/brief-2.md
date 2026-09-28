# Brief 2: design-create-design-system SKILL.md rewrite

## 1. Goal

Rewrite the design-system SKILL.md to client facts per plan D2, D4, D5. Depends on brief 1 only for wording consistency; no file overlap.

## 2. Numbered acceptance criteria

1. No aesthetic prose: the Design Thinking / Frontend Aesthetics material (today lines 114-150) is gone, replaced by a short facts-only statement of what the skill records.
2. No Design DNA reference (today 152, 324) and no motion-primitive exception (today 324); tokens list (today 318) drops motion.
3. Step 4 records client fonts from `existing_brand_guidelines` and `brand_assets_path` only, covering any source, and picks no fonts when the client supplies none.
4. Catalog row for `tokens/typography-scale` (today 207) matches the brief-1 subroutine (record client fonts, no Google enforcement).
5. Operator-tooling system-font mode (`typography_class: "system-fonts-operator-tooling"`) still works and is recorded per brief-1 system entry; font validation section (today 401-406) matches, with no Google mandate.
6. Step 4.5 (today 297-310), `media_path` description (today 94), and photo checklist (today 408-409) define no overlay, filter, aspect-ratio, object-fit, or radius defaults; Step 4.5 writes `photo_treatment` only from client-supplied image rules, each naming its source.
7. Owned-files Google grep returns nothing in SKILL.md.

## 3. Read-first list

- `.claude/skills/design-create-design-system/SKILL.md` (lines 56-100, 114-160, 200-220, 280-340, 395-432)
- `.claude/skills/design-create-design-system/subroutines/tokens/typography-scale.md` (as rewritten by brief 1; copy its wording for Step 4 and validation)
- Copy this existing pattern: the Step 5 dual-output wording style already in SKILL.md for concise step prose.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Single file: `.claude/skills/design-create-design-system/SKILL.md`.
- Delete lines 114-150 prose; keep Purpose/When Used structure. Purpose keeps "brand identity guardrails: colors, typography, accessibility" minus the DNA sentence.
- Step 4: sources are `existing_brand_guidelines` + `brand_assets_path`; any `source` literal allowed; empty `fonts: []` when none supplied; system-mode exception with the exact stacks from brief 1.
- Step 4.5: inventory awareness stays; token defaults deleted; write `photo_treatment` only from client image rules with named source; skip entirely when no rules.
- Validation checklists: font rows check recorded-from-client + system exception; photo rows check source-named rules only.

## 5. Do-not, reasons and exceptions

- Do not touch kit files (brief 1 owns them); reason: avoid collisions; exception: none.
- Do not change the input manifest keys; reason: D4 keeps inputs, only the `media_path` description changes; exception: none.
- Do not touch `admin-bootstrap-operator-ds-core.ts`; reason: out of scope, it only passes `typography_class`; exception: none.
- Do not reintroduce taste, DNA, or motion language anywhere in the file; reason: the leaf removes them; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: kit files, manifest keys, the bootstrap connector, and taste/DNA/motion language are all out; scope or interface conflict means mismatch, fixed only by a revised brief from B.

## 6. Ordered steps

1. Apply the deletions and Step 4/4.5 rewrites (criteria 1-6). Verify by reading each edited range.
2. Run the owned-files Google grep over SKILL.md; expect zero matches (criterion 7). Red evidence: grep before edits, paste matches.
3. Run section 7 command.

Advisory size: 1 file, under 8 turns.

## 7. Commands

In `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-facts-only`, with `AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c`:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only this command plus the section 6 grep. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold and the section 7 command passes. Paste the grep output (before/after) and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
