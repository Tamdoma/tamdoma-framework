# Review B: nested-substitution-scan

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: 9b0039e0c (leaf branch `nested-substitution-scan`)

## Scope reviewed

- `.claude/hooks/infrastructure/browser-policy.ts` — `splitShellSegments` gains a local `substitutionDepth` counter: `$(` opens depth, unquoted `(`/`)` adjust it while depth > 0, separators split only at depth 0, and a depth-0 `)` cannot decrement.
- `.claude/hooks/tests/write-lane-reachability.test.ts` — new test `Bash classifier keeps separators inside $(...) unsplit`: four classifier shapes (pipe, `&&`, outer `;`, criterion-1 command) plus spawned-hook exit 0 / exit 2 assertions.

## Verification evidence

- `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts`: 34 pass / 0 fail (worker red→green: `TypeError: null is not an object` at `shellSeparators` before the fix).
- `bun run hooks:selftest`: 1317 pass / 0 fail.
- `bun run hooks:typecheck`: clean.
- `bun run hooks:parity && bun run contracts:verify`: pass (pre-existing `contracts: warn` lines on `test-audit-backlink-portfolio` are unrelated).
- Independent probe of 12 edge shapes (nested `$(`, unclosed `$(`, `$((`, `case ... in a)`, quoted `"a|b"`, write through `$(...)`): all classify without throwing; the schema-bound write still blocks `spec-bash-write-blocked`.

## Findings

None.

- Root cause fixed in the shared splitter; all three callers (`browser-policy` ×2, `integration-write-non-canonical`, `classify-spec-bash-mutation` ×2) get complete fragments. No classifier policy touched, no block code relaxed, no early return on null added — matches plan D1–D4 and brief exclusions.
- `${...}` expansions still crash identically; explicitly scoped out by design and recorded as the plan's open limitation. Not a Fix.
- No `AREA.md` in the diff; `.claude/hooks/AREA.md` and `docs/reference-index.md` name neither touched file, so no index updates owed.
- Tests assert behavior (no throw, allowed, exit codes, `spec-bash-write-` prefix) — no mocks of the unit under test, no wording assertions.

## Verdict

ready
