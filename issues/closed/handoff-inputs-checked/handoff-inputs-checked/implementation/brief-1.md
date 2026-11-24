# Sub-brief 1: no-fill scan over every handoff inputs value (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/handoff-inputs-checked-u1` (created at commit `e99812fff3`).

## 1. Goal

Implement plan decisions D1–D3 of `handoff-inputs-checked`: refuse the `<filled-by-orchestrator...>` placeholder in any handoff `inputs` value before dispatch, independent of the skill manifest.

## 2. Acceptance criteria

1. `NO_FILL_VALUE_PATTERNS` contains exactly one new anchored whole-value entry matching `<filled-by-orchestrator>` and `<filled-by-orchestrator: any text>`; it does not match `"<pest> exterminator"`, `"defer <filled-by-orchestrator: units> naming to the orchestrator"`, or any string with leading/trailing content around the token.
2. `validateHandoffSchema` runs `validateNoFillInputValue` over every `h.inputs` entry (top-level call site, not inside manifest validation) so undeclared keys and skills with no `inputs` manifest are scanned; `objective`, `outputs`, `work` and every other top-level field are not scanned.
3. The per-entry `validateNoFillInputValue` call inside `validateManifestInput` is removed so each violation reports once with the existing `Invalid placeholder value for input <key>` message.
4. Planned tests pass: the five refusal cases in the `handoff-inputs-checked` describe plus the pass case; the existing no-fill cases in `handoff-schema-subroutine-contracts` still pass.

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — `NO_FILL_VALUE_PATTERNS` (~line 123), `validateNoFillInputValue` (~line 132), `validateManifestInput` (~line 865, contains the call to remove), `validateHandoffSchema` (main flow, near end of file).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `handoff-inputs-checked` describe at file end (the planned proof, do not edit).
- `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/` — committed proof fixtures.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Single file: `.claude/hooks/validation/validate-handoff-schema.ts`.

- Add `  /^\s*<filled-by-orchestrator[^>]*>\s*$/i` as the last element of `NO_FILL_VALUE_PATTERNS` (trailing comma style of the array).
- In `validateManifestInput`: delete the two lines `const noFillError = validateNoFillInputValue(value, input.key);` and `if (noFillError) return [noFillError];` (leave the remaining `MANIFEST_VALUE_VALIDATORS` line intact; `value` stays used by that line).
- In `validateHandoffSchema`: add the scan immediately after `errors.push(...envelopeResult.errors);` —
  ```ts
  if (isRecord(h.inputs)) {
    for (const [key, value] of Object.entries(h.inputs)) {
      const error = validateNoFillInputValue(value, key);
      if (error) errors.push(error);
    }
  }
  ```
  `isRecord` and `validateNoFillInputValue` are already in module scope; nothing new is imported. `validateNoFillInputValue` stays exported (tests import it).

Owned paths: `.claude/hooks/validation/validate-handoff-schema.ts` only. Lands-first: none. Shared test resource: none. Worktree creation commit: `e99812fff3`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture: planned tests are locked; a red planned test returns a mismatch, never a test fix. Reason: tests are A's proof surface. Exception: none.
- Do not scan `objective`, `outputs`, or any non-`inputs` field: the locked design excludes them (`objective` carries free text that legitimately holds `<`-shaped prose).
- Do not add a broad `<...>` pattern, a second module, or a call from `handoff-resolver.ts`: locked design exclusions 2b/2c.
- Do not run `git stash` or any git stash subcommand: every worktree shares one stash. To set work aside, commit it as WIP and `git reset --soft e99812fff3` before making the returned commit.
- Do not widen the diff: no comment edits, no refactors of neighboring code. One pattern, one removed call, one added call site.
- Any requirement conflict: return a mismatch with evidence instead of changing scope; a revised brief from A is the exception.

## 6. Ordered steps

1. Edit `NO_FILL_VALUE_PATTERNS` (AC1).
2. Delete the per-entry no-fill call in `validateManifestInput` (AC3).
3. Add the top-level inputs scan in `validateHandoffSchema` (AC2).
4. Run the targeted command in section 7; paste the tail of its output into the report.
5. Commit with message `fix: refuse filled-by-orchestrator placeholder in any handoff input` (no `Test-Change:` trailer — the touched file is not a test path).
6. `bun install --frozen-lockfile --backend=copyfile` first if `bun test` reports missing packages.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Targeted, via kept output:

```
akrogon run-check --name u1-schema -- bun test --timeout=60000 ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "handoff-inputs-checked|no-fill|placeholder"
```

Expect: all `handoff-inputs-checked` cases pass including refusals; pre-existing `no-fill validator` / `placeholder values` cases pass. Run no other suite — A owns the criterion proofs and checks.

## 8. Done-when, evidence and report

- AC1–AC4 hold; the section-7 command is green; the commit exists on the detached HEAD.
- Report the commit id, the `check u1-schema:` line, and the fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
