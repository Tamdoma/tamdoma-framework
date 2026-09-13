# Sub-brief 3: INDEX.md + subroutine gate steps

## 1. Goal

Implement plan.md D9 and the INDEX.md contract rewrite: the two page subroutines invoke the coverage gate on their own output, and the library doc matches the shipped behavior.

## 2. Acceptance criteria

1. `.claude/skills/design-create-mockup/subroutines/build/page-builder.md` gains a gate step after Step 7 (Write Output): run `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <master_handoff_path> --pages <page_type>`; exit 0 = continue, exit 1 = `FAIL: MOCKUP_COVERAGE` listing the missing sentences from stdout/report, exit 2 = `HALT: <code>`. Validation checklist gains the corresponding entry.
2. Same file, Step 6 content rules gain: no headings inserted inside a writer paragraph; attributions verbatim.
3. `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md` gains a blocking gate step before the execution-log step: same runner without `--pages`; exit 1 = FAIL listing missing sentences, exit 2 = HALT. Validation checklist gains the entry.
4. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` rewritten to current contract: sentence units; `--handoff` accepts producer or test-verify handoff; `--pages` flag; report at `<deliverable_dir>/_coverage-report.json`; stdout one-line summary; invented = informational count of mockup sentences absent from writer copy; comment lines skipped; table rows and blockquote parts are units; markdown stripped before compare; exit codes and halt codes unchanged.

## 3. Read-first list

- `issues/open/website-verify-gates/mockup-coverage-library/plan.md` D6–D9
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` (current contract text)
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts` and `lib/coverage-core.ts` (shipped behavior — read the actual code, do not guess flags)
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md` (Step 6 content rules, Step 7 write output, Validation checklist)
- `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md` (Steps 6–7, Step 7.1 pattern for a blocking check, Validation checklist)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Docs only. Match each file's existing voice: page-builder uses `HALT: CODE` blocks and checklist items; page-assembler Step 7.1 is the model for a blocking post-build check. The runner CLI is `--handoff <path> [--pages <csv>]`; stdout is one line `COVERAGE <status> matched=N missing=N invented=N`; JSON detail at `<deliverable_dir>/_coverage-report.json`.

## 5. Do-not

- Do not touch `phases/whole-skill-page-mockups.md`, `variant-*` subroutines, `kit/contracts.md`, `SKILL.md`, or `test-verify/` files — out of leaf scope (plan lists them as limitations/review notes).
- Do not remove the advisory paragraph-census lines; the gate is additive.
- Do not change library code.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Read runner code to confirm exact flags/output.
2. Edit page-builder.md (gate step + content rules + checklist).
3. Edit page-assembler.md (gate step + checklist).
4. Rewrite INDEX.md contract sections.
5. Re-read the three files end to end for consistency with the shipped CLI.

Advisory size: 3 files, under 20 turns.

## 7. Commands

`AKROGON_BASE=dc6688cb7813a1607919f172d3d9706f75a6a743` then `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

All criteria met; the documented commands match the shipped CLI exactly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
