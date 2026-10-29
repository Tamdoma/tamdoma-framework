# Brief 2 — forms-empty-map U3: empty-map expectations in the build-wiring proof

Worktree: `/home/ivan/.akrogon/worktrees/framework/forms-empty-map-u3`
Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Make the Formspark build-wiring proof's no-form cases expect the written
empty `form-keys-v1` map instead of an absent file: `no-form-control`
specifies `expect_forms: []`, `verdictCase` fails a no-form verdict when the
map carries rows, and the `real-landing-noform` case asserts the empty map
plus published batch assignments. Plan decision D5; brief done-criterion 4.

## 2. Numbered acceptance criteria

1. `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`
   (already committed on the branch) passes in your worktree, including the
   case `verdictCase expects the empty map on a no-form case: absent file or
   stray rows fail` — currently red only on the `form-keys-not-empty: 1` arm.
2. `no-form-control` has `expect_forms: []` (empty expectation list = file
   written, zero rows). `problems-before-api`, `upload-unclear` keep
   `'absent'` and `pending-path` keeps `null`: those halt before Step 3, so
   no file is written.
3. `verdictCase` pushes `form-keys-not-empty: <n>` when
   `spec.expect_forms.length === 0` and `evidence.form_keys.forms` is
   non-empty (`n` = row count). Existing failures unchanged:
   `form-keys-missing` when `evidence.form_keys === null`,
   `form-keys-unexpected` still only under `'absent'`.
4. `real-landing-noform`: the `no-form-keys` assertion renamed
   `form-keys-empty` and changed to require `formKeysRows(...) !== null` with
   length 0 (detail shows the row count when it fails); a new
   `batch-assignments` check asserts `assignmentsRows(bc.consumer.root,
   bc.workspace, spec.projectName) !== null`.
5. Comment updates where the old behavior is described: the `expect_forms`
   field comment names the empty-list = written-empty-map case; the
   `verdictCase` `'absent'` comment/behavior stays for pre-publish halt
   cases. Typecheck must stay clean.

## 3. Read-first list

- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` —
  `CaseSpec` (~line 305), `verdictCase` (~line 318), CASES `no-form-control`
  (~line 527), `formKeysRows`/`assignmentsRows` (~line 1002), real case
  `landing-noform` (~line 1659).
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` —
  the committed assertions you must satisfy.
- Pattern to copy: `check(assertions, 'forms-yaml-empty', ...)` at ~line 1735
  for the empty-map assertion shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path (this unit only):
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`

Interfaces:
```ts
expect_forms: FormKeyExpect[] | 'absent' | null; // [] = file written with zero rows
interface FormKeysCheck { pass: boolean; failures: string[]; forms: Record<string, unknown>[] | null }
function formKeysRows(root, workspace, project): Array<Record<string, unknown>> | null  // null = absent
function assignmentsRows(root, workspace, project): Array<{batch_id; unit_ids}> | null
```

Exact `verdictCase` change inside the `else if (spec.expect_forms !== null)`
block, after `failures.push(...evidence.form_keys.failures)`:
```ts
      if (spec.expect_forms.length === 0 && evidence.form_keys.forms !== null && evidence.form_keys.forms.length > 0) {
        failures.push('form-keys-not-empty: ' + evidence.form_keys.forms.length);
      }
```

The real-case edit sits in `realCase('landing-noform', ...)`: replace
`check(assertions, 'no-form-keys', formKeysRows(...) === null);` with a
`form-keys-empty` check binding `const rows = formKeysRows(...)` once, plus a
`batch-assignments` check on `assignmentsRows(...)`.

No other files, no new helpers, no test edits.

## 5. Do-not, reasons and exceptions

- Do not edit the check test or any test file: planned tests are A's; a red
  arm is your red/green evidence, not something to fix by editing tests.
- Do not change `problems-before-api`/`upload-unclear`/`pending-path`
  `expect_forms`: halts precede the publish step.
- Do not touch `verifyFormKeys`: the zero-row check lives in `verdictCase`.
- Do not widen `'absent'` semantics or rename `form-keys-unexpected`.
- Mismatch, not scope change: an unmet criterion returns the conflict and
  evidence; the only exception is a revised brief from A.
- Restated: the leaf's code surface is one file; exclusions hold so the
  verdict language stays locked.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Baseline: run the section-7 command — expect exactly the
   `form-keys-not-empty` arm red (already shown by A; no need to re-record).
3. Edit `run-formspark-build-wiring-proof.ts` per section 4 (criteria 2-5).
4. Re-run the command; all tests pass (criterion 1).
5. `bun run hooks:typecheck` only if your diff touches an exported signature —
  it should not; report whether you ran it.
6. Commit the single-file diff; return commit id.

Advisory size: 1 file, under 12 turns.

## 7. Commands

```
akrogon run-check --name u3-verdict -- bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts
```

Cite the printed `check u3-verdict: <exit> <path>` line.

## 8. Done-when, evidence and report

Green run on your committed diff; `verdictCase` and `no-form-control` match
section 4; commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
