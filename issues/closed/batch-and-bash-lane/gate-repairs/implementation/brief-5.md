# Brief 5: audit gates repairs

## 1. Goal

Reorder `rendered-variant-review` to verdict-then-repairs and add the composition-slot audit (plan D1-D5, D7, D8, D10) for routes `mockups-impeccable-audit` and `composition-maps-impeccable-audit`.

## 2. Numbered acceptance criteria

1. `rendered-variant-review.md` runs measure, judge, summary plus `check-review-summary.ts` validation, then repairs via `gate-repairs.ts emit` from the summary verdicts, then verdict and log. P1 maps to `functional`, P2 to `distinctness`, taste stays advisory.
2. `BROWSER_UNAVAILABLE` and second-convergence HALTs in that file write no repairs file; the P2 revised-brief step is preserved in the new order.
3. New `phases/composition-slot-audit.md` runs when `handoff.phase` is `composition-maps-impeccable-audit`: it applies the mechanical slot checklist from `kit/contracts.md` over the composition JSON files, records findings, runs the adapter CLI, and writes `<run_dir>/repairs.json`. An unfilled slot maps to `missing_slots`; safety and shape findings are unmappable (blocked, no file).
4. The default route branches to the new doc on that phase only, and the SKILL dispatch note names the branch; all other phases keep byte-identical behavior.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (Steps 1-8) and `whole-skill-default.md`
- `.claude/skills/test-audit-design-impeccable/SKILL.md` (routes, dispatch)
- `.claude/skills/design-create-compositions/kit/contracts.md` (slot definition for the checklist)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (exact CLI and schema)
- Pattern to copy: the variant-review evidence-path precision for the composition doc's artifact paths.

## 4. Change list and needed interfaces

- `rendered-variant-review.md`: move the repairs step after summary validation; repairs derive from summary verdicts (`p1: fail` to `functional` entries, `p2: converged` to `distinctness` entries with the revised brief as `spec_path`); verdict/log last. Keep the envelope passthrough keys (`spec_path`, `tokens_path`, `content_files`, `ia_path`, `asset_paths`, `reference_path`) and `units_per_batch: 1`.
- New `phases/composition-slot-audit.md` with frontmatter matching the sibling docs (`name`, `parent_skill`, `inputs` with `phase_handoff_path`, `outputs` with the repairs path and execution log). Checklist over each composition file: section missing its content authority; image-variant section without `image`/`images`; `images` entry without `media_path`; empty `sections`. Unit derivation: page slug (custom) or template type (templates) from the composition file name; `spec_path` is the composition's unit spec or planner entry, grounded in the live handoff.
- `whole-skill-default.md` plus SKILL dispatch note: phase-conditional branch to the new doc. No blueprint edits, no new route key.
- `check-review-summary.ts` and the browser evidence path are untouched.

## 5. Do-not, reasons and exceptions

- Do not change P1/P2 judgment rules, taste advisory status, or summary state rules; reason: judging is locked. Exception: none.
- Do not edit blueprints, scripts, or tests; reason: out of scope / other briefs. Exception: none.
- Do not invent composition or handoff fields; reason: live shapes only. Exception: mismatch with live evidence when the unit derivation is underivable.
- Restated: judgment frozen, four files max, live shapes only; conflicts return as mismatches.

## 6. Ordered steps

1. Read the §3 files and the live composition-handoff shape for unit derivation.
2. Reorder variant review for criteria 1-2.
3. Write the composition doc plus the branch and dispatch note for criteria 3-4.
4. Self-check: `bun run skills:scan`, then the §7 command.

Advisory size: 4 files, about 16 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted check for §6: `bun run skills:scan`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold by doc content (quote the new step order, the mapping rows, and the branch condition in the report) with the scan result pasted. Runnable coverage comes from briefs 7 and 8.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
