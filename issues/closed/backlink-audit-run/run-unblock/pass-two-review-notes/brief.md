# Brief: pass-two-review-notes

## What
Analysis stops blocking on anti-ai-smell pass 2. Mechanical pass 1 and source-citation validation stay blocking. The analysis agent reviews both final reports and writes `pass-2-note-team.md` and `pass-2-note-client.md` in the run folder, each with located concerns and suggested rewrites or an explicit no-concerns conclusion. Pass 1 and the source-citation check stay agent-run and each now writes a named result file per report (`analysis/validation-pass-1-<report>.json`, `analysis/source-citation-<report>.json`) with status, findings and the report's sha256. Each note also records the sha256 of the report it reviewed. A new completion script computes and checks every binding. The operator reads the notes with the reports at `backlink-review`.

## Why
#226 item 1 and #228 item 1: pass 2 HALTs with `VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output` on every run (`.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md:85-93,198`), so analysis never reaches review.

## Done-criteria
1. On a clean report pair with both notes and all four result files present and bound, the analysis completion check passes.
2. A result file with a pass-1 hard-fail or a citation failure fails the completion check with that finding.
3. A missing or empty note or result file, or one whose recorded sha256 differs from the current report bytes, fails the completion check and names the file.
4. No pass-2 verdict schema, model/temperature runtime contract, runtime HALT or medium/high blocking gate remains in the validator, the skill table, the analysis exit contract or the blueprint, and no skip branch replaces them.
5. The notes are never part of the promoted pack.
