# Brief 3: route instruction docs

## 1. Goal

Implement plan decisions D10–D13: the write-content and write-review-copy instructions state the reconcile route consistently with the shipped commands (criterion 4). Doc edits only — no code.

Worktree: `/home/ivan/.akrogon/worktrees/framework/unit-inventory-reconcile-u3` (detached at leaf HEAD `8efc6962d8`). Edit only there.

## 2. Acceptance criteria

1. `init-manifest.md` Rewrite Mode declares optional inputs `add_unit_ids` and `retire_unit_ids`, and after writing the `rewrite` mark runs the real command:
   `bun .claude/skills/_shared/scripts/batch-lane.ts reconcile [output_path]/manifest.yaml [spec_path]/_batch-assignments.yaml --skill write-batch --retire <comma ids> --add <comma spec paths>` (each `--add` value is `<spec_path>/<id>.yaml` per `add_unit_ids` entry). It then reports the printed ids as the dispatch set for `batch-lane.ts rewrite --units`, and an empty printed set means `rewrite --units` is skipped (retire-only change). Omitting flags that carry no ids is the stated form.
2. `extract-unit-specs.md` Rewrite Mode rule 1 becomes: every `rewrite_unit_ids` id must map an IA page, else `HALT: REWRITE_UNIT_UNKNOWN`; an id the IA maps but with no existing spec file is an add — its spec is written new, and reconcile writes its `batch:` block (re-specced units still keep their `batch:` block verbatim). The published `_batch-assignments.yaml` immutability sentence (~line 888) now reads that assignments change only through `batch-lane.ts reconcile` after publication.
3. `write-content/subroutines/targeted/apply-change.md` states: a unit-lifecycle change (retire a page, add a page, re-spec a unit) ends with a prep handoff carrying `retire_unit_ids`, `add_unit_ids` and `rewrite_unit_ids`, not a residue log.
4. `write-content/SKILL.md`: the `rewrite_unit_ids` optional-input description updated to reflect that a prep dispatch may also carry `add_unit_ids`/`retire_unit_ids` handled by init-manifest's reconcile call (do NOT add new input keys at skill level — they live on the subroutine).
5. `write-review-copy/subroutines/lanes/website.md`: when the review handoff carries a unit selection, the reviewer resolves each unit id to its page through `manifest.yaml` beside the pages dir (`units[].path`), batches only those pages, and passes `--units <ids>` to BOTH the `record` and `check` invocations of `check-review-edit.ts` (the script's real flag; see its usage line). No selection → today's whole-directory record/check, unchanged.
6. Command spellings in every edited doc match the real usage lines: `batch-lane.ts reconcile <manifest> <batch-assignments> --skill <worker> [--retire <id>[,<id>...]] [--add <spec>[,<spec>...]]` and `check-review-edit.ts record|check <lane> <target> <record.json> [--units <id>[,<id>...]]`.

## 3. Read-first

- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — frontmatter inputs + Rewrite Mode + Step 5.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Rewrite Mode (lines ~95–110), spec `batch:` note (~line 107, 879), immutability sentence (~line 888), frontmatter.
- `.claude/skills/write-content/subroutines/targeted/apply-change.md` — whole file (44 lines, thin wrapper).
- `.claude/skills/write-content/SKILL.md` — `rewrite_unit_ids` input (~line 54).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — whole file (33 lines).
- `.claude/skills/_shared/scripts/batch-lane.ts` — header usage lines (~line 10) for exact reconcile spelling.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — usage lines (top comment + CLI usage string) for exact `--units` spelling.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owns: the five docs above. Do not touch `_shared/subroutines/targeted/apply-change.md` — the handoff contract is write-content-specific (its parent skill's prep flow), and the shared skeleton stays generic.

- `init-manifest.md`: frontmatter `inputs.optional` gains `retire_unit_ids`, `add_unit_ids` (array, description); Rewrite Mode gains a step after the mark write running the reconcile command above, then Step 5 prints the mark and the reconcile printed set; state that empty printed set → caller skips `batch-lane.ts rewrite --units`.
- `extract-unit-specs.md`: Rewrite Mode rule 1 rewritten per criterion 2 above; Step-3/batch note: an added spec carries no `batch:` block — reconcile writes it; :888 immutability sentence names reconcile as the only post-publication writer.
- `apply-change.md`: add the end-state paragraph naming the three handoff fields (the prep handoff dispatch replaces residue for unit-lifecycle changes).
- `SKILL.md`: `rewrite_unit_ids` description mentions the route takes `retire_unit_ids`/`add_unit_ids` on the prep handoff through init-manifest's reconcile step.
- `website.md`: selection paragraph + the `--units` flag in the exit command block shown with a placeholder like `<selection ids>` alongside the no-selection form.

## 5. Do-not, reasons and exceptions

- Do not edit code or tests — docs only.
- Do not add `retire_unit_ids`/`add_unit_ids` to SKILL.md `inputs:` or `extract-unit-specs.md` frontmatter required/optional keys — init-manifest is the only subroutine that consumes them (extract-unit-specs learns adds by spec absence). Exception: if `validateHandoffSchema` fails on undeclared optional keys in a targeted run you make, return that as a mismatch instead of adding the key.
- Do not invent flag names or reorder the usage spellings — copy them verbatim from the scripts' usage lines.
- Do not touch blueprint files — the walk path is already sanctioned there.
- Keep every edit minimal and consistent with each file's existing voice; no restyling of surrounding text.
- Exceptions: a revised brief from me authorizing a change.

## 6. Ordered steps

1. Read the five docs and the two usage blocks.
2. Make the edits per section 4.
3. Run the section-7 checks.

Advisory size: 5 files, under ~20 turns.

## 7. Commands

- `akrogon run-check --name 'instruction-checks' -- bun test ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/thin-admission.test.ts ./.claude/hooks/tests/capture-purchase-facts.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/deliverable-verification.test.ts`
- `akrogon run-check --name 'reconcile-usage' -- bun ./.claude/skills/_shared/scripts/batch-lane.ts reconcile` (expect usage exit 2; compare spelling)

## 8. Done-when, evidence and report

All instruction checks green and doc spellings verified against the scripts' usage output. Commit only the doc files on your detached HEAD with message `docs(unit-inventory-reconcile): reconcile route in write-content and review lane instructions`, return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
