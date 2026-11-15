# Brief 3: backlink audit fails no report on a prose tell (U3)

## 1. Goal

The backlink audit's anti-ai-smell step becomes advisory pass-2 notes only. The pass-1 result file and its gate go, the fixture checker stops loading humanizer rules, and the humanizer contract rule texts become advice. Plan decisions D6 to D11 (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/humanizer-retirement/humanizer-refusals/plan.md`, read D6-D11 in full).

## 2. Numbered acceptance criteria

1. The analysis exit gate passes a run root with no pass-1 file and still fails a missing, failing, empty, malformed or mismatched source-citation result. Proof: `bun run test:backlink-analysis-completion` and `bun run test:backlink-audit-spine` pass (the planned test edits are already committed by A).
2. The fixture checker passes without loading humanizer rules and still fails a report with a source-citation miss. Proof: `bun run test:backlink-validation-fixtures` passes, and the retirement test's "fixture checker loads no humanizer rule and keeps only the clean anti-ai-smell seed" case passes.
3. The instruction text tells the agent to fail no report on a prose tell or density count and to write no pass-1 result file. Proof: the retirement test's "audit instruction text ...", "humanizer contract rule texts ..." and the `check-analysis-completion.ts` half of "the completion gate and the capture ..." pass. The capture half (`capture-analysis-validation.ts`) belongs to unit U4 and stays red in your worktree; that is expected. Wording quality is judged by review, so write plain current-state text, not history.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` (204 lines)
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (row near line 285; frontmatter near 181)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` (step 19 at line 70, step 20 checklist at line 96)
- `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md`, `kit/fixtures/validation/INDEX.md`, `kit/fixtures/validation/anti-ai-smell/`
- `.claude/skills/test-audit-backlink-portfolio/scripts/check-analysis-completion.ts`, `scripts/verify-validation-fixtures.py`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` lines 131, 193
- `.claude/skills/_shared/libraries/humanizer-contract/` (all except `SKILL.md`); `rules/filler-substitutions.md` shows the target advisory frontmatter shape
- `.claude/hooks/tests/humanizer-retirement.test.ts` (the exact tokens checked)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `check-analysis-completion.ts`: `RESULT_STEMS = ["source-citation"]`; header comment says both pass-2 notes and both source-citation results bind to the report sha256 (D8).
- `verify-validation-fixtures.py` (D9): remove `HUMANIZER_RULE_ROOT`, `parse_frontmatter`, `detection_section`, `terms_from_detection_list`, `load_humanizer_rules`, `HUMANIZER_RULES`, `density_match`, `anti_failures`. Add a constant `SOURCE_STATEMENT_PHRASES` = `["experts argue", "industry observers", "studies show", "many sources note", "a recent survey found", "industry reports", "observers have cited", "some critics argue", "several sources", "several publications"]` and use it in place of `HUMANIZER_RULES["vague-attribution"]["terms"]` for `UNSUPPORTED_CLAIM`. `verify_case`: `actual = source_failures(case_dir)` for every case, plus `disavow_contract_failures` when the validator is source-citation. The file must not contain the word `humanizer` in any case (comments included). Drop now-unused imports.
- Fixtures (D10): delete `kit/fixtures/validation/anti-ai-smell/02-...` through `09-...`. Keep `01-clean-both-reports`; do not touch its `report-team.md`, `report-client.md`, `expected.json` or `input.json`. Reword its `INDEX.md` Coverage line (for example, "Seed reports for the pass-two-review-notes capture; clean source citations.") keeping the `Expected: pass` line. In `kit/fixtures/validation/INDEX.md` delete rows 02-09, reword the 01 row's coverage the same way (keep the `| anti-ai-smell | 01-clean-both-reports | pass |` prefix exactly), and update the intro so it does not call anti-ai-smell a validator of these fixtures. No `pass-1` / `pass 1` text may remain in this INDEX.
- `anti-ai-smell.md` (D6): advisory pass-2 note step only. Frontmatter description and outputs name only the two notes. Remove the hard-fail sentence, rule loader, severity table, pass-1 result file, finding-code union (`RULE_SCHEMA_MISMATCH`, `HARD_FAIL_MATCH`, `DENSITY_CAP_EXCEEDED`), the HALT and `VALIDATION_FAIL: anti-ai-smell`, pass-1 checklist lines and history notes about removed behavior. Keep the note contract (leading `---` frontmatter with `report_sha256`, then located concerns with suggested rewrites, or an explicit no-concerns conclusion) and that notes never block. It may point to `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` as advice on what to look for. No `pass-1` / `pass 1` text. Keep any frontmatter keys the subroutine schema needs (check by running `bun run skills:scan` and `bun run sections:scan`).
- Backlink `SKILL.md` (D7): the `validation/anti-ai-smell` row says it writes advisory pass-2 review notes and blocks nothing. Check the frontmatter near line 181 for any pass-1 output listing. No `pass-1` / `pass 1` text in the file.
- `whole-skill-analysis.md` (D7): step 19 runs `validation/anti-ai-smell` and writes only `pass-2-note-team.md` and `pass-2-note-client.md`. The step 20 checklist says both reports exist, both `analysis/source-citation-{team,client}.json` results record `status: "pass"` bound to the report sha256, and both notes are bound.
- `kit/INDEX.md`: keep the `humanizer-contract` row unless it calls the contract blocking.
- Blueprint (D7): line 131 stays a step name; line 193 says the source-citation check has cleared, both pass-2 notes exist, and `check-analysis-completion.ts` exits 0.
- Humanizer contract (D11): the nine pass-1 rule files (`banned-words`, `chatbot-artifacts`, `em-dash`, `formatting-tells`, `formulaic-sentences`, `hedging`, `knowledge-cutoff`, `promotional-tone`, `vague-attribution`) and the `INDEX.md` YAML entries set `severity: advisory`, `binds_to_pass: 2`, `blocks_phase: false`; the INDEX table's severity and pass columns match. Bodies lose "hard-fail"/"blocks" wording, density caps used as gates and every "Failure fixture(s)"/"Failure proxy fixture(s)" pointer (including `formulaic-sentences` pointers to `10`-`12`). Detection lists and failure-mode text stay as advice. `two-pass-audit.md`, `caveat.md`, `exceptions.md` lose blocking wording (pass 1 is no longer a blocking pass; notes are advisory). `filler-substitutions.md` changes only where it says something blocks. Do not touch `SKILL.md` (must stay byte-identical).
- Owned paths: `.claude/skills/test-audit-backlink-portfolio/**` except `scripts/capture-analysis-validation.ts`, `scripts/verify-analysis-completion.ts`, `kit/fixtures/recordings/**`; `.claude/skills/_shared/libraries/humanizer-contract/**` except `SKILL.md`; `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`. No shared test resource. No prerequisite.

## 5. Do-not, reasons and exceptions

- Do not add an instruction that counts tells or fails a report on wording. Reason: the operator's binding decision forbids the refusal coming back as an instruction.
- Do not weaken the source-citation check, its subroutine `source-citation-check.md`, or its fixtures. Reason: the brief keeps citation failures as today.
- Do not edit any test file (`verify-analysis-completion.ts`, `backlink-audit-spine.test.ts`, `humanizer-retirement.test.ts` are A's planned tests) or anything under `kit/fixtures/recordings/`. Reason: tests and recordings are locked; recordings are never hand-patched. A red planned test is a mismatch you return with evidence.
- Do not touch `test-audit-design-impeccable` (it keeps its own `HARD_FAIL_MATCH`). Reason: separate contract, excluded by design.
- Do not touch `humanizer-contract/SKILL.md`. Reason: decision 4a keeps the copied file byte-identical.
- Do not touch `scripts/capture-analysis-validation.ts`. Reason: owned by U4.
- Exception to all of these: a revised brief from A. Otherwise return a mismatch with evidence.

## 6. Ordered steps

1. `check-analysis-completion.ts`; run the analysis-completion and spine tests (criterion 1).
2. `verify-validation-fixtures.py` and fixture deletions/INDEX edits; run the fixture checker (criterion 2).
3. `anti-ai-smell.md`, `SKILL.md`, `whole-skill-analysis.md`, `kit/INDEX.md`, blueprint (criterion 3).
4. Humanizer contract files (criterion 3).
5. Run the retirement test, `skills:scan`, `sections:scan`, `lint`, `git diff --exit-code HEAD -- .claude/skills/_shared/libraries/humanizer-contract/SKILL.md`.
6. Commit once (no `Co-Authored-By`, no test changes so no `Test-Change` trailer).

Advisory size: about 22 files, under 70 turns. Most are small frontmatter and wording edits.

## 7. Commands

Install first in the worktree: `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u3-completion -- bun run test:backlink-analysis-completion`
- `akrogon run-check --name u3-spine -- bun run test:backlink-audit-spine`
- `akrogon run-check --name u3-fixtures -- bun run test:backlink-validation-fixtures`
- `akrogon run-check --name u3-retirement -- bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts` (judge only the cases named in criteria 2 and 3)
- `akrogon run-check --name u3-scans -- sh -c 'bun run skills:scan && bun run sections:scan && bun run lint'`

## 8. Done-when, evidence and report

All criteria shown with the `check <label>: <exit> <path>` lines cited.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
