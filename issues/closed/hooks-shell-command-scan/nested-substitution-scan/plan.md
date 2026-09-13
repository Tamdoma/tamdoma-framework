# Plan: nested-substitution-scan

## Decisions

- D1: Fix lives only in `splitShellSegments` in `.claude/hooks/infrastructure/browser-policy.ts`. Track `$(...)` substitution depth during the scan so separators (`|`, `&&`, `||`, `;`) inside a substitution never split the command. No classifier policy changes; `shellSeparators` and `hasOpaqueInterpreter` in `classify-spec-bash-mutation.ts` stay as-is — once fragments are complete their offset reconstruction cannot hit a null match.
- D2: Depth semantics mirror the classifier's own `commandSubstitutionEnd` (classify-spec-bash-mutation.ts:296): on `$(` enter substitution at depth 1, then every unquoted `(` increments and every unquoted `)` decrements until depth reaches 0. Counting all parens (not just `$(`) keeps nested `$( (a) | b)` shapes aligned. Quoted and escaped characters stay literal via the existing `scanShellCharacter` state machine, which is unchanged.
- D3: Depth is a local `let` in `splitShellSegments`, not a new `ShellScanState` field — `scanShellCharacter` has no lookahead for `$(`, so the depth bookkeeping lives in the loop that already has `command[index + 1]`.
- D4: Regression tests go in the existing spec-bash test file `.claude/hooks/tests/write-lane-reachability.test.ts`, following its established style: direct `classifySpecBashMutation(command, 'website')` calls plus `spawnSync` of `pretool-bash-astro-init.ts` with `CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true'`.
- D5: `${...}` parameter expansions containing separators crash identically today (verified: `x=${y:-.spec/a|b}; echo $x` throws the same null-match error). Out of scope per the design's `$(...)` wording — recorded as an open limitation, not silently fixed.

## Read-first

- `.claude/hooks/infrastructure/browser-policy.ts` — `splitShellSegments` (:130), `scanShellCharacter` (:113), `shellSeparatorLength` (:124)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — `commandSubstitutionEnd` (:296), `splitAdditionalSegments` (:421, drops fragments on unclosed expansion), `shellSeparators` (:884, null-deref site), `hasOpaqueInterpreter` (:904), `commandSegments` (:456)
- `.claude/hooks/tests/write-lane-reachability.test.ts` — spec-bash test block (:593), spawned-hook pattern (:638, :790)
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — hook entry, `classifySpecBashMutation` call (:154)
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — artifacts go to the registered checkout, not the worktree issues/ tree
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test` needs `./` prefix on paths

## Interfaces

- `splitShellSegments(command: string): string[]` — signature unchanged; callers `browser-policy.ts` (:153, :171), `integration-write-non-canonical.ts` (:237), `classify-spec-bash-mutation.ts` (:457, :906) get complete fragments for `$(...)` shapes.

## Checklist

1. `.claude/hooks/infrastructure/browser-policy.ts` — add substitution-depth tracking in `splitShellSegments` so `$(` opens depth and unquoted `(`/`)` adjust it; separators only split at depth 0. Criterion: `splitShellSegments('x=$(ls .spec/foo | wc -l); echo $x')` returns `['x=$(ls .spec/foo | wc -l)', ' echo $x']`.
2. `.claude/hooks/tests/write-lane-reachability.test.ts` — add regression cases to the spec-bash test block: pipe inside `$(...)` with spec path, `&&` inside `$(...)` with spec path, `$(...)` followed by an outer separator. Each asserts `classifySpecBashMutation` returns a result (no throw) and allows the read-only shape. Criterion: all three pass.
3. Same file — add a spawned-hook case: `pretool-bash-astro-init.ts` with `x=$(ls .spec/workspaces/website | head -5); echo $x` exits 0, and a nested-substitution/interpreter write to a schema-bound spec file still exits 2 with a `spec-bash-write-*` code. Criterion: both statuses observed.

## Verification

- `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` — new cases pass, no existing case regresses.
- `bun run hooks:selftest` — exits 0.
- `bun run hooks:typecheck` — exits 0.
- Manual hook run: `echo '{"tool_name":"Bash","tool_input":{"command":"x=$(ls .spec/workspaces/website | head -5); echo $x"}}' | bun .claude/hooks/pretool/pretool-bash-astro-init.ts` exits 0.

## Acceptance criteria

1. Hook run with a piped spec-folder listing inside `$(...)` then echo exits 0.
2. Hook run writing into a schema-bound spec file through nested substitution or interpreter exits with an existing `spec-bash-write-*` code; no block code removed or relaxed.
3. At least three regression shapes (pipe in substitution, `&&` in substitution, substitution + outer separator), each carrying a spec-folder path, pass in `.claude/hooks/tests/`.
4. No early return on null match added; the splitter yields complete fragments for nested substitutions.
5. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.

## Open limitation

`${...}` parameter expansions with separators crash the same way (`x=${y:-.spec/a|b}; echo $x`). Design scopes the fix to `$(...)`; a follow-up would extend the same depth tracking to `${`/`}`.

## Notes for review

None — brief and design agree.
