# Review B: bash-scan-spans (check.review)

- Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
- Reviewed head: `595777c79` (branch `bash-scan-spans`, clean tree)
- Scope: 4 files, +82/-43. No `issues/` files on the branch. No AREA.md in
  the diff. No documented behavior changed (the splitter is internal with no
  doc page; plan's "no doc affected" holds).

## Findings

No Fixes. No Nits.

## Verification evidence (independent)

- `grep shellSeparators` over `.claude/hooks/`: zero matches; offset
  re-derivation is fully removed (plan D2, C3).
- Checksums diff vs base: only the 3 leaf entries differ
  (`browser-policy.ts`, `classify-spec-bash-mutation.ts` rehashed, new test
  file appended; the `validate-handoff-schema.ts` pair is an identical hash
  plus trailing comma). `_generated` untouched (plan D5 as revised in
  brief-3 r1 for the stale-at-base file).
- Live repro at reviewed head:
  `comm <(ls | sort) && ls .spec/x` -> `{"allowed":true}` (threw pre-fix).
- Negative: nested substitution plus guarded write -> `allowed: false`,
  `spec-bash-write` (brief C2, no bypass).
- Pipe pin: `cat .spec/x | python3 -c "import sys"` ->
  `spec-bash-write-unresolved` (brief C3, matches pre-change baseline).
- New test file: 3 pass / 0 fail.
- Report evidence accepted without rerun: typecheck clean, full
  `hooks:verify` exit 0, `contracts:verify` ok, projection byte-identity
  harness 19205/0 mismatches, fail-first via stash. Nothing in the diff
  contradicts it.

## Decision coverage

- D1 span primitive with `<(`/`>(` tracking + string projection: in diff,
  placement correct (depth-0 only, after quote handling, `<<` unaffected).
- D2 scanner consumes recorded separators: `|` maps to pipe exactly when the
  splitter recorded a single `|`; `||`/`&&`/`;`/`&`/`\n` map to other,
  matching the old alternation order semantics.
- D3 no catch, no new early return, no verdict changes outside substitution
  nesting; guarded branch, interpreter detection, schema blocks,
  READ_ONLY_COMMANDS, TRUSTED_RUNNERS untouched.
- D4 new per-module test file with brief C1-C3 tests: present, asserts real
  classifier verdicts on real command strings, no mocks.
- Brief C4: existing caller suites green unmodified per report; projection
  keeps strings identical for all inputs without process substitution.
- Brief C5: typecheck + verify green per report, worktree unchanged since.

## Verdict

`ready`
