# Implementation brief: nested-substitution-scan

## 1. Goal

Fix `splitShellSegments` so a separator inside `$(...)` never splits the command, repairing the `null is not an object` crash in the spec-bash classifier. Plan decisions D1–D5. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/nested-substitution-scan`.

## 2. Acceptance criteria

1. `classifySpecBashMutation('x=$(ls .spec/foo | wc -l); echo $x', 'website')` returns a result instead of throwing (fail-first: it throws `null is not an object` today at `shellSeparators`, classify-spec-bash-mutation.ts:884).
2. Spawned `pretool-bash-astro-init.ts` with `x=$(ls .spec/workspaces/website | head -5); echo $x` exits 0.
3. Spawned hook with `echo $(printf bad > .spec/workspaces/website/orchestrator/state.md)` still exits 2 with a `spec-bash-write-*` code.
4. At least three new regression shapes in `.claude/hooks/tests/write-lane-reachability.test.ts`, each carrying a spec-folder path: pipe inside `$(...)`, `&&` inside `$(...)`, `$(...)` followed by an outer separator.
5. No early return on a null match added anywhere; the splitter yields complete fragments.

## 3. Read-first

- `.claude/hooks/infrastructure/browser-policy.ts` — `splitShellSegments` (:130), `scanShellCharacter` (:113), `shellSeparatorLength` (:124)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — `commandSubstitutionEnd` (:296, the depth semantics to mirror), `splitAdditionalSegments` (:421), `shellSeparators` (:884), `hasOpaqueInterpreter` (:904)
- `.claude/hooks/tests/write-lane-reachability.test.ts` — spec-bash test (:593) and spawned-hook pattern (:638, :790) to copy
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/browser-policy.ts`: in `splitShellSegments`, add a local `let` depth counter. On a non-literal `$` immediately followed by `(`, enter substitution (depth 1) and skip the `(`; while depth > 0, unquoted `(` increments and unquoted `)` decrements; separators only split at depth 0. Guard the decrement so a depth-0 `)` (e.g. `case x in a)`) never goes negative. `scanShellCharacter` and `shellSeparatorLength` unchanged; signature unchanged.
- `.claude/hooks/tests/write-lane-reachability.test.ts`: one new `test(...)` block near the existing spec-bash tests with the criterion-4 shapes asserting no throw + allowed, plus spawned-hook assertions for criteria 2 and 3 (copy the `spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], ...)` pattern with `CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true'`).

## 5. Do-not, reasons and exceptions

- Do not change classifier policy, `shellSeparators`, `hasOpaqueInterpreter`, or any block code — the design limits the fix to the splitter; the offset reconstruction is correct once fragments are complete.
- Do not fix `${...}` parameter expansions (same crash class, verified) — the design scopes to `$(...)`; it is a recorded open limitation.
- Do not track backtick or depth-0 `(` subshell splitting — same reason.
- Do not write any file under the worktree `issues/` tree — artifacts live only in the registered checkout.
- Do not weaken or remove existing tests.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

These exclusions exist to keep the diff to the splitter plus tests; the only exception is a revised brief from B.

## 6. Ordered steps

1. Add the new test block first; run `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` and capture the red evidence (the pipe/`&&` shapes throw today). Criteria 1, 4.
2. Edit `splitShellSegments` per section 4. Criterion 5.
3. Rerun the test file; capture green. Criteria 1–5.
4. Run the section-7 blocking command.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Red/green: `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts`

Blocking (run from the worktree root):

```sh
AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

All five criteria verified with pasted command output: the red-then-green test run, and the blocking command's exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
