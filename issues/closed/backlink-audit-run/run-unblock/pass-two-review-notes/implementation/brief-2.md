# Brief 2: contract docs — validators write result files, notes replace pass 2

## 1. Goal

Implement plan D3/D4/D5 doc surface for leaf `pass-two-review-notes`: rewrite
the two validator subroutine contracts and their consumers so anti-ai-smell
pass 2's model-verdict machinery is gone with no skip branch, pass 1 and
source-citation stay blocking through per-report result files, and the
operator reads advisory notes at review. Wave 1 unit; disjoint paths from
siblings; the wave-2 recording session reads these docs verbatim so precision
matters.

## 2. Numbered acceptance criteria

1. `subroutines/validation/anti-ai-smell.md` contains none of: `Pass2Verdict`,
   `Pass2Finding`, `structured_output`, `structured output`,
   `structured-output`, `temperature`, `max_tokens`, `VALIDATION_BLOCKED`,
   `PASS_2_MEDIUM_HIGH`, `PASS_2_STRUCTURED_OUTPUT_INVALID`, `sonnet`. Pass-1
   contract unchanged; result-file + note contract per section 4 present.
2. `subroutines/validation/source-citation-check.md` gains the four
   `analysis/` result files in `outputs_written` and a Result File Contract;
   everything else unchanged.
3. `SKILL.md` validator table rows for both validators describe pass-1
   blocking + result files + advisory notes (anti-ai-smell) and citation
   blocking + result files (source-citation-check); no pass-2 model wording.
4. `subroutines/phases/whole-skill-analysis.md` calls
   `scripts/check-analysis-completion.ts` as the analysis exit gate after
   step 20; `outputs_written` lists the notes and four result files; HALT
   token defined.
5. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`: the
   `backlink-analysis` intent and Analysis -> Review handoff name the
   completion script and tell the operator to read
   `pass-2-note-team.md` + `pass-2-note-client.md` with the reports before
   approving; the pass-2 validator wording is gone there.
6. `subroutines/finalize/promote-deliverable.md` treats `analysis/` exactly
   like `raw/`: explicit exclusions + step 9 ignores the `analysis/` subtree.
7. Both subroutines' failure/HALT language consistently says validators
   write per-report result files instead of HALTing on findings (HALT only
   for `MISSING_INPUT`); no contradiction between sections.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` (rewrite target)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (validator table, near "validation/anti-ai-smell")
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (backlink-analysis intent, Analysis -> Review handoff)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md` (exclusions + step 9)
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts` (the binding contract your docs must produce verbatim — read the artifact names and field shapes)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

anti-ai-smell.md rewrite:
- frontmatter description: pass-1 hard-fails/density caps stay blocking via
  per-report result files; advisory review notes replace the pass-2 gate.
  `outputs_written` gains `analysis/validation-pass-1-team.json`,
  `analysis/validation-pass-1-client.json` (keep the two note paths).
- Keep "Pass 1 Contract" verbatim. Replace "Pass 2 Contract" + "Pass 2 Prompt"
  + both schema blocks + "Reconciliation With Kit" pass-2 sentence with:
  - `## Review Notes Contract`: the agent reviews each report for residual
    AI-writing tells (flat rhythm, elegant variation, trailing -ing,
    significance inflation, assistant residue). Writes
    `[run_root]/pass-2-note-<team|client>.md`: YAML frontmatter with
    `report_sha256` (sha256 of the report file's bytes) then located concerns
    with suggested rewrites, or an explicit no-concerns conclusion. Advisory
    severity — notes never block by content; missing/empty notes fail the
    analysis completion check.
  - `## Result File Contract`: for each report write
    `[run_root]/analysis/validation-pass-1-<team|client>.json` with
    `{report: "report-<side>.md", status: "pass"|"fail", findings: AntiAiSmellFailure[], report_sha256: <64-hex>}`;
    `status:"fail"` iff findings non-empty.
- Failure Record: keep the interface; `case` union keeps only
  `RULE_SCHEMA_MISMATCH`, `HARD_FAIL_MATCH`, `DENSITY_CAP_EXCEEDED`.
- Procedure: run pass 1, write both result files, write both notes, emit
  `VALIDATION_OK`/`VALIDATION_FAIL` — findings never HALT the phase (the
  completion script is the exit gate); `HALT: MISSING_INPUT: [key]` stays.
  HALT Conditions: `MISSING_INPUT` + `VALIDATION_FAIL` only.
- Drop Cost Note; trim Implementation Notes bullets that describe the removed
  runtime contract; Verification checklist swaps pass-2 items for result-file
  and note items.

source-citation-check.md: add `outputs_written` entries
`analysis/source-citation-team.json`, `analysis/source-citation-client.json`;
add `## Result File Contract` identical in shape (validator-named files,
SourceCitationCheckFailure findings); Procedure writes result files and
emits VALIDATION_OK/FAIL without HALTing on findings (MISSING_INPUT still
HALTs); keep everything else verbatim.

whole-skill-analysis.md: new step 21 `Run scripts/check-analysis-completion.ts
--run-root <run_root>; a nonzero exit HALTs the phase as
HALT: ANALYSIS_INCOMPLETE with the script's FAIL lines verbatim.` renumber log
to 22; `outputs_written` adds the two note files + four result files;
Verification checklist gains the script-clear bullet; HALT propagation keeps
validator behavior wording consistent (validators report via result files).

SKILL.md table: anti-ai-smell row purpose = "Runs humanizer pass-1 checks and
writes per-report result files plus advisory pass-2 review notes." use-when =
"Analysis exit needs pass-1 validation evidence and review notes for both
reports." key outputs = result files + notes. source-citation-check row
purpose = "Runs citation/claim checks and writes per-report result files."
key outputs = the two analysis/ result files.

blueprint backlink-portfolio-audit.md: `backlink-analysis` intent gains
"writes pass-2 review notes and per-validator result files; the
analysis-completion script gates exit"; Analysis -> Review bullets: add
"`check-analysis-completion.ts` has cleared with all four result files and
both notes bound by sha256" and "the operator reads `pass-2-note-team.md` and
`pass-2-note-client.md` with the reports before approving". Promotion
Contract's "never contains" list already covers notes — leave it.

promote-deliverable.md: exclusions add `analysis/validation-pass-1-team.json`,
`analysis/validation-pass-1-client.json`, `analysis/source-citation-team.json`,
`analysis/source-citation-client.json` (or one `analysis/**` line matching the
`raw/**/*` style) and step 9 ignores the `analysis/` subtree beside `raw/`.

## 5. Do-not, reasons and exceptions

- Do NOT touch scripts, fixtures, INDEX.md files, or package.json — siblings
  own them.
- Do NOT leave any pass-2 gate residue: no "skip pass 2", no
  `pass_2_enabled`, no kept-but-dead schema. The token list in criterion 1 is
  literal — `verify-analysis-completion.ts` scans your docs for it.
- Do NOT rename `pass-2-note-*.md` (existing contract names stay) and do NOT
  change the validators' pass-1/failure enum semantics.
- Do NOT add new HALT conditions beyond `ANALYSIS_INCOMPLETE` at the phase
  level and existing `MISSING_INPUT`/`VALIDATION_FAIL`.
- Exception to every exclusion: a revised brief from A; otherwise return a
  mismatch naming the conflicting requirement and evidence.

## 6. Ordered steps

1. Read `verify-analysis-completion.ts` for the exact artifact contract.
2. Rewrite `anti-ai-smell.md` (criterion 1; grep the file for every banned
   token after editing — zero hits).
3. Edit `source-citation-check.md` (criterion 2).
4. Edit `whole-skill-analysis.md` (criterion 4).
5. Edit SKILL.md table rows (criterion 3).
6. Edit blueprint (criterion 5).
7. Edit promote-deliverable.md (criterion 6).
8. `bun install --frozen-lockfile --backend=copyfile`, then section-7 command.
9. Commit `docs(pass-two-review-notes): validator result files and review notes`; report.

Size: 6 files, under 30 turns.

## 7. Commands

`AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun run test:changed`

`test:backlink-analysis-completion` stays red (missing recording seeds +
fixtures a sibling hasn't cleaned); that red is expected, not yours. All
other selected scripts must pass. `test:backlink-validation-fixtures` may
still be green here — the fixture cleanup is the sibling's wave-1 unit.

## 8. Done-when, evidence and report

Criteria 1-7 with pasted evidence: the banned-token grep showing zero hits on
your two subroutine docs, a paste of each edited table row/step, and the
test:changed tail. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
