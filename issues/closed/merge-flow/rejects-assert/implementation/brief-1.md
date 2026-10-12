# Sub-brief 1: rejects-assert — swap two `.rejects` assertions for try/catch

## 1. Goal

In `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, replace the two `await expect(...).rejects.toMatchObject(...)` assertions at lines ~6368 and ~6485 with try/catch capture plus `expect(thrown).toMatchObject(...)`. Plan decisions D1, D2, D3. This is the leaf's only unit (wave 1). Motivation: under Bun 1.4.x, awaiting browser capture inside `.rejects` makes each test take ~37s; the try/catch form takes ~4.7s.

## 2. Acceptance criteria

1. The `await expect(runPrep(...)).rejects.toMatchObject(...)` call inside test `"join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped"` (near :6368) is replaced by:
   ```ts
   let thrown: unknown;
   try {
     await runPrep(fixture.prepHandoffPath);
   } catch (error) {
     thrown = error;
   }
   expect(thrown).toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
   ```
   The object literal passed to `toMatchObject` is byte-identical to the one it had inside `rejects`.

2. Same replacement inside test `"join prep refuses an emdash hub when a protected live-built route is dropped"` (near :6485):
   ```ts
   let thrown: unknown;
   try {
     await runPrep(fixture.prepHandoffPath);
   } catch (error) {
     thrown = error;
   }
   expect(thrown).toMatchObject({
     code: "UNCHANGED_OUTPUT_NOT_COMPARED",
     context: { uncompared_routes: "/about,/emdash-hub,/offer-a" },
   });
   ```
   Matcher argument byte-identical.

3. Nothing else in the file changes: all fixture setup, gate/deployError/log assertions below each site, and every other `.rejects` use (e.g. :6599) stay untouched. The matcher stays outside the catch block — that is what makes a resolving `runPrep` still fail.

4. Both tests pass under the changed-test command in section 7.

## 3. Read-first

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — sites :6359–:6374 and :6476–:6508. Copy the existing sibling pattern at :6386–:6396 (test `"join prep refuses an emdash hub with uncompared protected routes"`) and :6458–:6468.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file owned: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Two contiguous blocks swapped. `runPrep` signature is already imported and used as `await runPrep(fixture.prepHandoffPath)`; `thrown` is declared `let thrown: unknown;` matching the sibling tests. No shared test resource; no dependency on other units (only unit in the leaf). `DeployHalt` is already imported at :27 — do not add or remove imports.

## 5. Do-not, reasons and exceptions

- Do NOT use `expect(thrown).toBeInstanceOf(DeployHalt)` + per-property asserts — the locked design mandates `toMatchObject` with the original matcher argument.
- Do NOT touch any other `.rejects` call, any other test, or any product file — scope is exactly these two assertions.
- Do NOT write, add, or edit tests — the edited tests are the planned proofs; a red or wrong planned test is a mismatch, not a repair.
- Do NOT move the `expect(thrown)` inside the `try` or collapse it — it must run when nothing throws.
- Mismatch instead of scope change: if the plan conflicts with live code, return a mismatch with evidence; the exception is a revised brief from A.

Restated: only the two named assertions change, only by the try/catch + `toMatchObject` form, and any deviation is a mismatch return.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree (deps are needed for the test run).
2. Edit site 1 (:6368) per criterion 1; run the section-7 command scoped `-t 'UNCHANGED_OUTPUT_FAILED'` — expect `(pass)`.
3. Edit site 2 (:6485) per criterion 2; run with `-t 'protected live-built route is dropped'` — expect `(pass)`.
4. Run the full section-7 command (`-t 'dropped'`) once — expect both pass.
5. Commit on the detached HEAD with the `Test-Change:` trailer from section 8 and return the commit ID plus the four report lines.

Advisory size: 1 file, ~8 turns.

## 7. Commands

```sh
bun test -t 'dropped' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

(Per-test timing filters for A's criterion proof: `-t 'UNCHANGED_OUTPUT_FAILED'` and `-t 'protected live-built route is dropped'` — A runs those, not you.)

AKROGON_BASE=83e0a1a21c774425d61b92464c2feeb393702383

## 8. Done-when, evidence and report

Both criterion blocks pass, the diff contains only the two swapped blocks, and the commit message ends with the final trailer block line:

```
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts leaf design 1a (issues/chart/merge-flow/forks/core-speed.md, Taken 2026-10-11): replace expect().rejects with try/catch + expect(thrown).toMatchObject at the two join-prep refusal sites; no expectation semantics changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
