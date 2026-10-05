# Brief 1: repair the producer frontmatter slice guard

## 1. Goal

Implement plan decisions D1-D8 for leaf `slice-boundary-anchors`. The test at `.claude/hooks/tests/orchestrator-wrapper.test.ts` lines ~194-205 slices `design-create-design-system/SKILL.md` frontmatter between `- key: output_path` and `- key: business_name` with unchecked `indexOf` results; a missing or moved anchor yields an empty or wrong slice and the `path_class` check passes falsely. Replace that with one local checker function exercised identically by the live test and by mutated string copies.

## 2. Acceptance criteria

1. A module-level function `checkProducerOutputPathEntry(producer: string): void` exists in `.claude/hooks/tests/orchestrator-wrapper.test.ts`. It performs, in order, each as a bun `expect` carrying a distinct diagnostic message: `- key: output_path` present; `- key: business_name` present; the business_name index is greater than the output_path index; the resulting slice `startsWith('- key: output_path')`; the slice does not contain `path_class`. Diagnostic messages (exact substrings the negative tests match): `must contain '- key: output_path'`, `must contain '- key: business_name'`, `must follow '- key: output_path'`.
2. The frontmatter extraction `producer.slice(0, producer.indexOf('\n---', 4))` is preserved verbatim inside the checker. No fallback, no fence validation.
3. The existing test `'the shared producer input keeps no workspace-artifact-root path class'` keeps its name and becomes a call of the checker on `readRepoFile(SATELLITE_PRODUCER_SKILL)`.
4. One new test (placed after the live path_class test) builds four mutated copies of the live text and asserts each copy makes `captureThrownMessage(() => checkProducerOutputPathEntry(copy))` return a message containing the matching diagnostic substring. Before each guard call, an `expect` proves the copy's mutation took effect.
   - `dropped`: inject `path_class` into the output_path entry, then remove the `- key: business_name` entry lines entirely. Matches the missing-business_name substring.
   - `moved`: inject `path_class`, cut the business_name entry, re-insert it before the `- key: output_path` line. Matches the order substring.
   - `missingStart`: inject `path_class`, remove the `- key: output_path` entry. Matches the missing-output_path substring.
   - `injected`: inject `path_class`, anchors untouched. Matches the `path_class` prohibition diagnostic (name it so `includes` finds it distinctly, e.g. message text containing `path_class`).
5. Every pre-existing test and assertion in the file is preserved: no `test(` or `expect(` removed or edited except the body rewrite of criterion 3.
6. `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` passes: 8 tests, expect() calls >= 43 (baseline was 7 tests / 43 calls).

The injected value is `path_class: workspace-artifact-root` indented to match the entry, e.g. `live.replace("- key: output_path", "- key: output_path\n      path_class: workspace-artifact-root")` (verify the real indentation of the `- key:` lines is 4 spaces plus 2 for `      ` sub-keys — read the file). Removing an entry means deleting the whole `- key:` line and its indented `type:`/`description:` lines, not just the key line.

## 3. Read-first

- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — target test ~lines 194-205; reuse `captureThrownMessage` (lines 80-87), `readRepoFile`, `SATELLITE_PRODUCER_SKILL` (line 73). Pattern to copy: the missing-site negative at lines ~169-171 uses `captureThrownMessage` + `=== ` compare; this brief uses `.includes(substring)` instead.
- `.claude/skills/design-create-design-system/SKILL.md` — read-only; `- key: output_path` at line 60, `- key: business_name` at line 63, both under `inputs.required`. Never edit this file.
- `bunfig.toml` — test preload `./.claude/hooks/tests/harness/spec-sandbox-preload.ts`; runs from repo root.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/orchestrator-wrapper.test.ts` only.
- Adds: one function `checkProducerOutputPathEntry`, one new `test(...)`, the body of the existing path_class test.
- Needed interfaces: none new. Existing `readRepoFile(repoRelative: string): string`, `captureThrownMessage(run: () => unknown): string` (returns thrown message, `''` when nothing thrown — an `includes` match on `''` fails, which is what proves the throw happened).
- No prerequisites, no shared test resource, no consumed worker output. Single unit, wave 1 of 1.
- Dependencies: none to install; bun runs `.ts` directly.

## 5. Do-not, reasons and exceptions

- Do not edit `design-create-design-system/SKILL.md` or any file outside the one test file — the plan owns only the test; the skill is the protected text the guard reads. Exception: none.
- Do not change the frontmatter extraction line — the plan preserves `slice(0, indexOf('\n---', 4))` verbatim; a fence check or fallback is a separate leaf. Exception: a revised brief from A.
- Do not remove or rename the existing test — criterion 3 keeps its name; count-floor proof depends on every original test surviving. Exception: none.
- Do not pin full diagnostic prose in negative assertions — substring `includes` only, so message wording stays free. Exception: none.
- Do not export the checker, add a module, parse YAML, or touch other tests — single-file local repair. Exception: a revised brief from A.
- Do not use `toThrow` — the file's style and plan D3 use `captureThrownMessage` plus a matched substring. Exception: none.
- If any requirement conflicts with the real code (e.g. the anchors are not where stated, `replace` cannot produce a needed mutation), return a mismatch naming the conflict, the evidence, and the smallest brief correction instead of improvising. Exception: a revised brief from A authorizing it.

Restated: edit only the one test file; keep extraction verbatim, test names, and every original expect; substring assertions; no exports/YAML/`toThrow`; conflicts come back as a mismatch to A, and only a revised brief authorizes scope or interface change.

## 6. Ordered steps

1. Read the test file region 194-205, `captureThrownMessage`, and `SKILL.md` lines 55-70 to confirm anchor text, indentation, and entry shape (each `- key:` entry has `type:` and `description:` sub-lines).
2. Write the new negative test and checker first (tests-before-code order is satisfied because the checker IS the code under test): add `checkProducerOutputPathEntry` with the five asserts, rewrite the live test body, add the four-variant negative test.
3. Run `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` and confirm 8 pass, expect() calls >= 43.
4. Self-check criterion: temporarily comment out the order assert, rerun, confirm the `moved` variant fails — then restore. (One deliberate break turning its test red; do not commit the break.)
5. Commit on top of the detached HEAD with message describing the repair and this trailer in the final trailer block:
   `Test-Change: .claude/hooks/tests/orchestrator-wrapper.test.ts brief slice-boundary-anchors: added boundary/order/start asserts and counterexample test; no existing expectation changed`

Advisory size: 1 file, under 15 turns.

## 7. Commands

Changed-test command (run in the worker worktree):

```
AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run contracts:verify
```

plus the targeted run for this file: `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts`

## 8. Done-when, evidence and report

Done when: criteria 1-6 hold, the targeted run shows 8 passing tests with >= 43 expect() calls, the changed-test command exits 0, the deliberate-break self-check was performed and restored, and one commit exists on the worktree HEAD carrying the `Test-Change` trailer. Report links each criterion to the test/assertion proving it and pastes command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
