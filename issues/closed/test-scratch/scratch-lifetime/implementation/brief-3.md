# Unit U3: capture-failure-mode root registration + nested finally

## 1. Goal

Plan D4, brief criterion 3: in `.claude/hooks/tests/capture-failure-mode.test.ts`, prepared `cfm-*` roots are registered for removal the moment they exist, a throwing second `prepareRun` cannot strand the first root, and a failed `expectNoNewEntries` still removes roots while the check still runs first. The two committed red tests must go green.

## 2. Acceptance criteria

1. `prepareRun` (~:106-137) signature becomes `prepareRun(variant, spec, pending?: string[], preSpawn?: () => void)`: `scratch` is pushed onto `pending` immediately after `mkdtempSync` (before any other throwing step), and `preSpawn?.()` is invoked after all dirs/files are written, immediately before `spawnChild`.
2. The main test (~:245-292 after the planning commit) restructures: a `const pending: string[] = []` is declared before `try`; both `prepareRun(...)` calls move inside `try` and become `prepareAndRegister('caller'|'default', spec, pending)`; `finally` keeps `expectNoNewEntries(statusBefore, ...)` first, then `drainPending(pending)` in a nested `finally` so a failed check still removes roots and the check still runs before removal.
3. The misleading comment at the old `finally` ("In finally so a run that dirties the checkout fails this test too, not only the next one (bun:test expect failures do not abort).") is replaced with a correct one: `expect` throws and aborts the test; the `finally` still runs — keep the first sentence's meaning (the check belongs in finally so a run that dirties the checkout fails this test).
4. Both committed red tests pass: 'a failing second prepareRun still removes the first scratch root' and 'a failed new-entries check still removes prepared roots'. The existing big test still passes.
5. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/tests/capture-failure-mode.test.ts` — `prepareRun` :106-137; new helpers `drainPending`/`prepareAndRegister` + two new tests :196-254; main test :255-292.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/capture-failure-mode.test.ts` only.
- `PreparedRun` interface unchanged (`{ scratch, home, evidenceRoot, run }`).
- `prepareAndRegister` already exists in the file and calls `prepareRun(variant, spec, pending, preSpawn)` — update `prepareRun` to that signature.
- `drainPending(pending)` already exists; reuse it in the main test's `finally` instead of the two literal `rmSync` calls.
- Main test shape target:
  ```ts
  const pending: string[] = [];
  const statusBefore = gitStatus();
  const dirty = worktreeDirty();
  try {
    const caller = prepareAndRegister('caller', spec, pending);
    const fallback = prepareAndRegister('default', spec, pending);
    ...existing body...
  } finally {
    // comment: expect throws and aborts the test; the finally still runs, and
    // removal must survive a failed check — hence the nested finally.
    try {
      expectNoNewEntries(statusBefore, spec.name + ' caller+default run');
    } finally {
      drainPending(pending);
    }
  }
  ```
  (`caller`/`fallback` are only used inside `try` — keep their declarations inside it.)

## 5. Do-not, reasons and exceptions

- Do not edit the committed proof tests' expectations or `drainPending`/`prepareAndRegister` bodies — locked tests; a red after correct code is a mismatch to A.
- Do not change spawn envs, stub claude, evidence assertions or timeouts — scope is registration + finally ordering only.
- No new exported helpers or files; keep `prepareRun` non-exported.

Restated: signature extension + ordering only; anything beyond returns a mismatch.

## 6. Ordered steps

1. Read the file regions.
2. Extend `prepareRun` signature; push `scratch` onto `pending` right after `mkdtempSync`; call `preSpawn?.()` before `spawnChild`.
3. Restructure the main test per the target shape; drop the two literal `rmSync(...scratch)` lines (covered by `drainPending`); fix the comment.
4. Run the two lifetime tests and the full file test; run typecheck; paste outputs.

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts -t 'removes'`
- `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` (full file; ~1-4 min, stub children)
- `bun run hooks:typecheck`

If `js-yaml` errors appear, run `bun install --frozen-lockfile --backend=copyfile` first.

## 8. Done-when, evidence and report

All three tests green; typecheck clean; commit on the detached HEAD with `Test-Change:` trailer: `Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts <reason>` citing criterion-3 root registration and nested-finally ordering. Return commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
