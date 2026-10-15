# Brief 3: drop HALT-mode pass-2 proof from the validation fixture corpus

## 1. Goal

Implement plan D4/D7 for leaf `pass-two-review-notes`: the anti-ai-smell
fixture corpus loses its HALT-mode `blocked` verdicts because the pass-2
runtime contract they covered is deleted. Keep only fixtures that still prove
pass-1 failures. Wave 1 unit; disjoint paths from siblings.

## 2. Numbered acceptance criteria

1. `kit/fixtures/validation/anti-ai-smell/pass-2-stability.json` is deleted.
2. `scripts/verify-validation-fixtures.py` contains none of: `Pass2Verdict`,
   `Pass2Finding`, `structured_output`, `structured output`,
   `structured-output`, `temperature`, `max_tokens`, `VALIDATION_BLOCKED`,
   `PASS_2_MEDIUM_HIGH`, `PASS_2_STRUCTURED_OUTPUT_INVALID`,
   `REQUIRED_HALT_FIXTURES`, `PASS2_STABILITY`, `PASS2_HALT_MESSAGE`,
   `pass2_proof`, `blocked`. (Literal — A's scan greps it.)
3. `01-clean-both-reports/expected.json` becomes `{"verdict": "pass",
   "validator": "validation/anti-ai-smell", "failures": []}`; its INDEX.md
   `Expected:`/`Coverage:` lines updated.
4. Each of `10-pass-2-elegant-variation`, `11-pass-2-flat-rhythm`,
   `12-pass-2-trailing-ing`, `13-pass-2-low-severity-only` is decided by
   running the verifier's own `anti_failures` simulation on its reports
   (snippets below): if it yields real pass-1 failures the fixture is kept,
   renamed without `pass-2-` (e.g. `10-elegant-variation`), expected.json
   becomes `fail` with the computed failure records, INDEX.md updated; if it
   yields none the whole fixture dir is deleted (redundant with 01).
5. `kit/fixtures/validation/INDEX.md` prose drops the pass-2-stability
   paragraph and its table rows match the surviving fixture set exactly.
6. `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`
   prints `validation fixture verification passed` with exit 0.
7. No `__pycache__/` or other tool debris left inside `scripts/` or fixtures.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`
  (everything from `PASS2_STABILITY` through `pass2_proof()` and the
  `blocked` branch in `verify_case`)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/validation/anti-ai-smell/`
  (fixture dirs 01, 10-13; each holds expected.json, INDEX.md, input.json,
  report-team.md, report-client.md)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/validation/INDEX.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

verify-validation-fixtures.py edits:
- Delete `PASS2_STABILITY`, `PASS2_HALT_MESSAGE`, `REQUIRED_HALT_FIXTURES`
  constants, the whole `pass2_proof()` function, the `proof` parameter of
  `verify_case` and its `proof = pass2_proof()` call site in `main()`.
- In `verify_case`, delete the `if expected_verdict == "blocked":` branch.
- Keep `verify_required_cross_cutting_fixtures()` and all pass/fail logic
  verbatim.

Fixture simulation snippet (run from repo root):
```python
import importlib.util
spec = importlib.util.spec_from_file_location("vvf", ".claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py")
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
from pathlib import Path
print(m.anti_failures(Path("<fixture dir>")))
```

INDEX.md: remove the `anti-ai-smell/pass-2-stability.json` paragraph
(the two sentences beginning "The anti-ai-smell corpus also contains");
update the anti-ai-smell table rows to the surviving set.

## 5. Do-not, reasons and exceptions

- Do NOT touch reports inside surviving fixtures — their content is the
  corpus's pass-1 surface.
- Do NOT touch `source-citation-check/` or `cross-cutting/` fixtures, SKILL
  docs, blueprint, or any `.ts` file — siblings own them.
- Do NOT add a replacement verdict mode (`note`, `advisory`, etc.) — the
  corpus now proves pass/fail only; new modes are invented surface.
- Do NOT rewrite `anti_failures` — it is the simulation that decides fixture
  disposition; changing it invents a different validator.
- Exception to every exclusion: a revised brief from A; otherwise return a
  mismatch naming the conflict and evidence.

## 6. Ordered steps

1. Run the simulation snippet on 01 and each of 10-13; record results.
2. Edit `expected.json` + `INDEX.md` of 01 to `pass` (criterion 3).
3. Apply the disposition rule to 10-13 (criterion 4): rename+fail or delete.
4. Edit `verify-validation-fixtures.py` (criterion 2).
5. Edit corpus `INDEX.md` (criterion 5).
6. `bun install --frozen-lockfile --backend=copyfile`; run the verifier
   (criterion 6), then the section-7 command.
7. `git status` — delete any `__pycache__/` (criterion 7).
8. Commit `test(pass-two-review-notes): drop pass-2 HALT fixture proof` and
   report.

Size: ~6 dirs + 2 files, under 20 turns.

## 7. Commands

`AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 bun run test:changed`

`test:backlink-analysis-completion` stays red — its seeds land in a later
wave and its banned-token scan targets docs a sibling owns; not yours. Every
other selected script must pass, including
`test:backlink-validation-fixtures` green after your edits.

## 8. Done-when, evidence and report

Criteria 1-7 with pasted evidence: the simulation output per fixture, the
verifier's `validation fixture verification passed`, the banned-token grep
on the verifier showing zero hits, test:changed tail. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
