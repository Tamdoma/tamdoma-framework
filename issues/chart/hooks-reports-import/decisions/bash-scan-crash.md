# Is the Bash scanner fix limited to the crash, or does the nested-interpreter spec-write policy change too?

## Question
`pretool-bash-astro-init.ts` converts a scanner exception into a block. A command carrying a spec-folder path and a separator inside a `$(...)` substitution throws a null dereference at `classify-spec-bash-mutation.ts:885` and is blocked. The report also complains that python and bun one-liners touching `.spec/` are blocked while `sed -i` and redirects pass. Repair the crash only, or also change that policy.

### Carries
- Import boundary resolved 2026-09-12: all thirteen reports are in scope.
- `classify-spec-bash-mutation.ts:944-976` (schema-bound copy, non-reconstructable content, opaque interpreter) is current policy.

## Findings
- (both) Reproduced through the real hook on 2026-09-13; exit 2 with `null is not an object (evaluating 'command.slice(offset).match(...)')`. The same command against `/tmp` passes, so the trigger is a spec-folder signal plus a separator inside the substitution.
- (B) Cause chain: `browser-policy.ts:130` splits separators without tracking substitution nesting, `classify-spec-bash-mutation.ts:426` drops the incomplete fragment, `:885` rebuilds offsets from the fragments and dereferences a null match.
- (A) It blocked this chart's own map-writing command in this session.
- (both) A null-match early return that silently skips a mutation is not a fix; the test must carry the spec folder and a separator inside the substitution.

## Resolution
Operator 2026-09-13: "1a". Repair the crash only: the scanner tracks substitution nesting and the regression test carries a spec-folder path plus a separator inside the substitution. The nested-interpreter, schema-bound copy and non-reconstructable content blocks stay as they are. Foreclosed: relaxing the one-liner rule.
