# Sub-brief: deferred-form-action U1 — Gate 12 marker admission

Worktree: `/home/ivan/.akrogon/worktrees/framework/deferred-form-action-u1`

## 1. Goal

Implement plan D1 + D2: admit the `{ literal: "formspark" }` deferred provider marker at Gate 12
(`check-candidate-bindings.js` → `lib/candidate-binding.js`) only on a form action with its
submit binding. Red today: `unresolved-ref action=formspark` (#248).

## 2. Acceptance criteria

1. Fixture `marker-deferred-ok` passes: exit 0, zero findings, UNVERIFIED record
   `UNVERIFIED page1 form delivery-unverified formspark`.
2. Fixture `marker-unknown-provider` stays green: `unresolved-ref action=netlify`.
3. Fixture `marker-missing-submit` stays green: `unresolved-ref action=formspark` +
   `blank-shown submitLabel`.
4. Fixture `marker-link-href` stays green: `unresolved-ref ctaHref=formspark`.
5. All 27 pre-existing fixture cases and `action-function-regressions.test.ts` keep passing.
6. `PROVIDER_MARKERS` is exported on `module.exports` of `candidate-binding.js` — `action-check.js`
   will require it in a later unit (do not touch `action-check.js`).

## 3. Read-first list

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — propBound
  literal loop `:895-920`, CTA/form rule and `isForm` `:966`, constants `ACTION_PROP` `:105`,
  `SUBMIT_PROP` `:143`, `targetVerdict` `:630`, `valueBlank` `:552`, `module.exports` tail `:1148`
- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` — imports from
  candidate-binding at its head (the export consumer pattern)
- `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/marker-deferred-ok/`
  — the red case this fixes
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` only.

- Near the prop regexes: `const PROVIDER_MARKERS = new Set(['formspark']);` with a one-line
  comment naming the deferred pre-provision intent token.
- In `checkBinding`, before the `for (const [prop, bound] of Object.entries(propBound))` literal
  loop: hoist the existing `isForm` computation
  (`Object.keys(props).some((name) => ACTION_PROP.test(name) || SUBMIT_PROP.test(name))`) to here
  and delete its later declaration at the CTA rule; add
  `const submitBound = Object.keys(props).some((name) => SUBMIT_PROP.test(name) && propBound[name] && !valueBlank(propValues[name]));`
  and inside `checkValue`, after `typeof value !== 'string'` guard and before the verdict:
  `if (ACTION_PROP.test(prop) && isForm && submitBound && PROVIDER_MARKERS.has(value)) return;`
  — the marker skips the URL verdict, every other literal is unchanged.
- Export: add `PROVIDER_MARKERS` to the existing `module.exports` object at the file tail.

Interface: `PROVIDER_MARKERS: Set<string>`; `checkBinding` signature and option surface
unchanged; no change to finding emission.

## 5. Do-not, reasons and exceptions

- Do not touch `action-check.js`, `check-candidate-bindings.js`, or any file under `test/` —
  another unit owns provenance; the tests are committed and locked. Exception: a red test that is
  wrong returns a mismatch, never a test fix.
- Do not whitelist `'formspark'` for non-action props or for a section without a bound submit —
  the fork locked both rejections; skipping outside that shape is a deliberate narrowing, not a
  bug. Exception: none.
- Do not add flags to the CLI — Gate 12 stays flag-free. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception
  is a revised brief from A authorizing that change.

Restating: all exclusions above stand as written; only a revised brief from A authorizes a change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Run `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` —
   confirm `marker-deferred-ok` red with `unresolved-ref action=formspark`.
3. Apply the section-4 edits to `candidate-binding.js`.
4. Re-run the fixture verifier — `marker-deferred-ok` green, all others unchanged.
5. Run `bun test ./.claude/skills/design-create-compositions/test/action-function-regressions.test.ts`.
6. Commit `candidate-binding.js` alone with message
   `fix(deferred-form-action): admit deferred provider marker at gate 12` (#248).

Size: 1 file, under ~12 turns.

## 7. Commands

Run inside the worktree, keep output via `akrogon run-check`:
- `akrogon run-check --name marker-gate12 -- sh -c 'node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js && bun test ./.claude/skills/design-create-compositions/test/action-function-regressions.test.ts'`
(The three `--forms-config` provenance marker cases stay red in this run — another unit owns them;
run the verifier alone if needed for iteration and keep the failing output.)

## 8. Done-when, evidence and report

All criteria in section 2 observed, the commit lands, and the run-check line cited. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
