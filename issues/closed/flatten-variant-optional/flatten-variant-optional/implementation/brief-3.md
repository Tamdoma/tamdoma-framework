# Brief 3: U3 scan variant-key refusal

## 1. Goal

Implement plan decision D2: `checkSubroutineInputShape` in `.claude/hooks/scripts/scan-skill-shape.ts` refuses any variant key other than `when` and `required` instead of reading `variants[i].optional`. Serves done-criterion 2.

## 2. Numbered acceptance criteria

1. In `checkSubroutineInputShape` (~line 580-625 of `.claude/hooks/scripts/scan-skill-shape.ts`): delete the line `sections.push({ label: \`variants[${variantIndex}].optional\`, entries: record.optional });`. The `variants[i].required` section walk stays unchanged.
2. In the same variant walk, add: for each key of the variant object other than `when` and `required`, one finding via the existing `makeFinding` helper with kind `subroutine_input_shape`, the message naming `variants[<index>]` and the key — e.g. `Subroutine input manifest variant inputs.variants[${variantIndex}] holds key '<key>'; variant keys are limited to 'when' and 'required'` — with `subroutine.path` as the path and `null` line, matching surrounding style. One finding per offending key.
3. The planned test passes: `T50 subroutine variant holding optional is refused naming variants[1] and optional` in `.claude/hooks/tests/scan-skill-shape.test.ts` — committed already, red today (base scan exits 0 on the offending fixture). You edit no test file at all.
4. The whole file passes: `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` exits 0. This includes `T-LIVE`, which scans the real repo — U1's flatten (already in your worktree HEAD) is what keeps it green.
5. `bun run skills:scan` exits 0 on the real repo.
6. `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `.claude/hooks/scripts/scan-skill-shape.ts` — `checkSubroutineInputShape` (~line 580-625), `makeFinding`, `FINDING_CLASSIFICATION` (`subroutine_input_shape` is blocking).
- `.claude/hooks/tests/scan-skill-shape.test.ts` — the flipped T50 (~line 452-495) and T48/T49/T51 for the finding shapes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/scripts/scan-skill-shape.ts` — the only file you edit. No signature changes.
- Prerequisites: U1 (manifest flatten) landed — your worktree HEAD contains it. Owns exactly the one path above. Shared test resource: none. Worktree created at: 6fa89db263a5024fc8712b2b173aa0c820c88d5e.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked after planning. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A with evidence, never a test fix.
- Do not touch any other check in the scanner (size, catalog, residue, forked-tools): scope is the variant-key refusal only.
- Never run any `git stash` subcommand: all worktrees of this repo share one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn; a harness denial of a command is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line, and a value you need that is not declared is a mismatch. The reason is that no human answers your commands; there is no exception.
- Reasons and exceptions restated: tests locked (exception: none, return a mismatch); one-file scope (exception: none); stash shared (no exception); unattended commands (no exception).

## 6. Ordered steps

1. Install deps once: `bun install --frozen-lockfile --backend=copyfile`.
2. Edit `checkSubroutineInputShape` (criteria 1-2).
3. Run the section 7 commands until green (criteria 3-6).
4. Commit once: `feat(scan-skill-shape): refuse subroutine variant keys other than when and required`. No co-author line, no `Test-Change` trailer (you touch no test file).

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `akrogon run-check --name u3-scan-tests -- bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts`
- `akrogon run-check --name u3-skills-scan -- bun run skills:scan`
- `akrogon run-check --name u3-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

All three commands exit 0; cite each `check <label>: <exit> <path>` line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
