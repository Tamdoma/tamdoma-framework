# Brief 8 — fix unit F1: contract + prep surface

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Apply the accepted fixes for your assigned rows (plan D6; leaf `write-content-contradictions`). One commit per row covering every in-skill occurrence of the losing side.

## 2. Numbered acceptance criteria

1. Your rows (all `basis:` and side details in `<LEAF>/implementation/decisions.md`):
   - R2 — total_batches formula → `ceil(total_units / units_per_agent_per_round)`; files: `kit/contracts.md`, `subroutines/prep/init-manifest.md`
   - R3 — schema stands; drop the emitted `rounds` block; file: `subroutines/prep/extract-unit-specs.md`
   - R10 (k4-policy:) — widen `page_type` enum to emitted values; files: `kit/contracts.md`, `subroutines/prep/extract-unit-specs.md`
   - R13 (k4-policy:) — full principle names; files: `kit/contracts.md`, `kit/templates.md`, `kit/quickref.md`
   - R14 — `inputs.seo.keywords` flat list `[string]`; file: `subroutines/prep/extract-unit-specs.md`
   - R15 — `inputs.sections` kebab-case IDs; file: `subroutines/prep/extract-unit-specs.md`
   - R16 — manifest does not exist at extract time; Step 8.6 must not claim to update it; file: `subroutines/prep/extract-unit-specs.md`
   - R18 — "location in first 100 words" unconditional; file: `kit/contracts.md`
   - R19 — blueprint injected at spawn, not loaded on demand; file: `kit/quickref.md`
   - R20 — page contract (markers + METADATA + full frontmatter) beats mini-templates; file: `kit/quickref.md`
   - R21 — literal `### X Section` template headings are wrong; marker contract stands; file: `kit/templates.md`
   - R24 (k4-policy:) — `business.*` required inputs stand; templates/prep must emit them; file: `subroutines/prep/extract-unit-specs.md`
   - R32 — CTA location requirement unconditional; file: `kit/contracts.md`
   - R35 (k4-policy:) — `business_data_path` mandatory only for the 8 named content types; file: `subroutines/prep/extract-unit-specs.md`
   - R50 (k4-policy:) — legal-page required inputs stand; producer (extract) must emit `business_address`, `contact_email`, `effective_date`; file: `subroutines/prep/extract-unit-specs.md`
2. Commit shape (D6): one commit per row; message `<k4-policy: >R<n>: <short name>` (policy rows carry the `k4-policy:` prefix, evidence rows none). Commit with `git commit --only -- <paths>` restricted to the files the row edits.
3. After each row's edit, `grep -rn` the skill for the losing side's wording; every occurrence inside `.claude/skills/write-content/` must be in that row's commit or explicitly recorded in the report as sanctioned remaining (e.g. a different semantic context). Post-fix the skill states only the chosen side.
4. `<LEAF>/implementation/row-lines.md` gets one appended block per row: `R<n> | commit <sha> | files: <paths> | occurrences: <lines edited count> | notes`.
5. NEVER touch: `subroutines/units/**` files (F3 owns them), `subroutines/conversion|research|seo|structure|finalize|targeted/**`, `libraries/**`, `SKILL.md` (F2 owns all of those), the `description:` frontmatter value, the IA Page Type mapping table (`extract-unit-specs.md:602-620`), the local-business trigger (`extract-unit-specs.md:198`), and anything outside `.claude/skills/write-content/`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/implementation/decisions.md` (your rows verbatim: sides, notes, losing-side locations in scan.md), `<LEAF>/implementation/scan.md` (quote cites per row), `<LEAF>/implementation/pins.md` (byte-stable text + live readers)
- `<LEAF>/design.md` D6-D8 region and the leaf `plan.md`
- Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u1` — run `bun install` there first (no node_modules).

## 4. Change list and needed interfaces

Edits: only the files listed per row above, inside the u1 worktree. Report appends: `<LEAF>/implementation/row-lines.md` (create if absent, append-only). `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Disjoint from F2/F3 by file set. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch files owned by other fix units or outside the skill — cherry-pick conflicts and scope violations. Exception: none; a row needing an outside edit is returned as a mismatch.
- Do not change tests, fixtures, or byte-stable client text outside the row's named replacement; a row needing that is a mismatch returned to A (K4 two-direction proof is A's call). Exception: none.
- Do not edit `description:` frontmatter or the excluded surfaces (D1). Exception: none.
- Do not reword beyond the losing side → chosen side replacement the row names. Exception: minimal grammatical carry needed to keep the sentence parseable, recorded in notes.
- Byte-stable edits (templates.md skeletons, fenced examples, quoted strings) must produce a diff that is only the named replacement. Exception: none.
- Restated: only your files, only the named replacement, one commit per row, mismatches come back to A.

## 6. Ordered steps

1. `bun install` in your worktree. Read decisions.md rows and scan.md cites for your 17 rows.
2. Per row, in order R2→R50: re-read both sides at their lines; apply the chosen side to every in-skill occurrence (grep the losing wording first); verify zero losing occurrences remain; `git commit --only` with the row message.
3. Append the row's line to row-lines.md after each commit.
4. End state: `git log --oneline` shows 15 commits; `git status` clean.

## 7. Commands

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`; changed-tests command: `bun run hooks:parity && bun run contracts:verify` (run once after your last commit; markdown-only changes should not affect them, but a frontmatter touch can).

## 8. Done-when, evidence and report

All 15 rows committed, losing-side greps empty in your files (or sanctioned — the SKILL.md/units occurrences of shared rows belong to F2/F3/F4), row-lines.md complete, checks green. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
