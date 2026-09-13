# Brief: nested-substitution-scan

## What
Fix the shell splitting used by `classify-spec-bash-mutation.ts` so a command containing a spec-folder path and a `$(...)` substitution with a separator (`|`, `&&`, `;`) inside it is classified without throwing. Cause chain per the map: `browser-policy.ts:130` splits on separators without tracking substitution nesting, `classify-spec-bash-mutation.ts:426` drops the incomplete fragment, and `:885` rebuilds offsets from the fragments and dereferences a null match. Add regression cases to the existing spec-bash test that carry the spec folder and a separator inside the substitution. Outcome: the real hook allows such a read-only command and still blocks a write to a schema-bound spec file expressed through the same shape.

## Why
Any Bash command with `$(...)` containing a pipe or `&&` and mentioning the spec folder is blocked today with `null is not an object`, because the hook turns the scanner exception into a block. Reproduced through the real hook on 2026-09-13; it blocked this chart's own file writes.

## Operator inputs
None.

## Done-criteria
1. Running `pretool-bash-astro-init.ts` with a Bash command that assigns a piped listing of the spec folder inside `$(...)` and then echoes the variable exits 0.
2. The same hook run with a command that writes into a schema-bound spec file through a nested substitution or interpreter still exits with the existing `spec-bash-write-*` block codes; no block code is removed or relaxed.
3. A regression test in `.claude/hooks/tests/` posts at least three shapes (pipe inside substitution, `&&` inside substitution, substitution followed by an outer separator), each carrying a spec-folder path, and passes.
4. No code path returns early on a null match; the splitter yields complete fragments for nested substitutions.
5. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.
