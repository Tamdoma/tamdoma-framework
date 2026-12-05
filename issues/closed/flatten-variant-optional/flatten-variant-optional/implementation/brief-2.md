# Brief 2: U2 validator variant-key refusal + test-file cleanup

## 1. Goal

Implement plan decisions D1 and D4: `validateManifestStructure` refuses a variant key other than `when` and `required`, and `.claude/hooks/tests/validate-handoff-schema.test.ts` loses the JSON cast and every `variants.optional` branch. Serves done-criteria 1 and 5 (handoff-schema part).

## 2. Numbered acceptance criteria

1. In `.claude/hooks/validation/validate-handoff-schema.ts` `validateManifestStructure`, inside the existing `manifest.variants` loop: for each key of the variant object other than `when` and `required`, push one error naming the skill, the variant index and the key, in the file's existing error style — `Malformed manifest at ${skillName}.inputs.variants[${i}]: key '<key>' is not allowed; variant keys are limited to 'when' and 'required'` or equivalent. The existing `when`/`required` validation is unchanged. Check keys before or after the existing checks — one consistent order, no double-reporting.
2. The two planned tests pass: `manifest-variant-key-refusal > variant holding optional is refused naming skill, variant index and key` and `manifest-variant-key-refusal > variant holding a key other than when and required is refused at its own index`. They are committed already and red today (base validator accepts stray keys with `errors: []`). You edit no test expectation.
3. In `.claude/hooks/tests/validate-handoff-schema.test.ts` (test-file cleanup is part of your unit because plan D4 names it; the `Test-Change` trailer rule below applies):
   - In `collectInputEntries` (~line 1670-1720): delete `const parsed: {...} = JSON.parse(JSON.stringify(variant));` and read `variant.required` directly; delete the loop that pushes `section: 'variants.optional'` entries; delete `'variants.optional'` from the `ManifestInputEntry['section']` union type.
   - In `requiredOptionalConflicts` (~line 1700-1720): delete every `entry.section !== 'variants.optional'` / `entry.section === 'variants.optional'` arm, keeping the `optional`-section logic intact.
   - In the build-env checks (~line 2004 and ~2013): delete the `|| ...section === 'variants.optional'` clauses.
   These are deletions of dead reads: after U1's flatten no manifest carries `variants[].optional`, and every former such key now lives in top-level `optional`, which the surviving code already reads.
4. The whole file passes: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` exits 0. This includes the `input-manifest-vocabulary` scan of all live manifests — if it fails on a live manifest, that is a mismatch returned to A, not something you fix by editing manifests.
5. `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateManifestStructure` (~line 487-560), its error message style.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — the two `manifest-variant-key-refusal` tests (~line 1000-1040) and the edit targets in criterion 3.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/validation/validate-handoff-schema.ts` — the refusal addition only. Signature unchanged.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — exactly the deletions criterion 3 names, nothing else. Do not touch the two `manifest-variant-key-refusal` tests or any other test.
- Prerequisites: U1 (manifest flatten) must be landed — A's wave ordering handles this; your worktree HEAD already contains it. Owns exactly the two paths above. Shared test resource: none. Worktree created at: 6fa89db263a5024fc8712b2b173aa0c820c88d5e.

## 5. Do-not, reasons and exceptions

- Do not edit any test expectation, add tests, or delete tests beyond the exact lines criterion 3 names: tests are locked after planning. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A with evidence, never a test fix.
- Do not change `ManifestVariant` in contracts.ts or any other file: scope is the two files.
- Do not refactor surrounding validator code: smallest diff wins; unrelated cleanup is forbidden.
- Never run any `git stash` subcommand: all worktrees of this repo share one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn; a harness denial of a command is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line, and a value you need that is not declared is a mismatch. The reason is that no human answers your commands; there is no exception.
- Reasons and exceptions restated: tests locked (exception: the criterion-3 deletions themselves, which plan D4 authorizes; anything else is a mismatch); two-file scope (exception: none, return a mismatch); stash shared (no exception); unattended commands (no exception).

## 6. Ordered steps

1. Install deps once: `bun install --frozen-lockfile --backend=copyfile`.
2. Add the variant-key refusal in `validateManifestStructure` (criterion 1).
3. Run the filtered test command in section 7 — the two planned tests go green (criterion 2).
4. Apply the criterion-3 deletions.
5. Run the whole-file command and typecheck until green (criteria 4-5). Note this file is large; a whole-file run can take several minutes — run it once in the foreground with a generous timeout.
6. Commit once: `feat(validate-handoff-schema): refuse variant keys other than when and required` with the trailer `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts brief item 4 and plan D4: removed the JSON cast and variants.optional branches; no existing expectation changed`. No co-author line.

Advisory size: 2 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u2-variant-key-tests -- bun test --isolate -t "variant holding" ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `akrogon run-check --name u2-whole-file -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

All three commands exit 0; cite each `check <label>: <exit> <path>` line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
