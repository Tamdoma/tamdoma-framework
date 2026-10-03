# Brief R2-B: scope-correct array resolution

## 1. Goal

Resolve array identifiers through a true lexical scope chain. Recheck finding F10; plan notes R7 (N2 paragraph).

## 2. Numbered acceptance criteria

- R2-B.1: `scripts/verify-emdash-queries.ts` gives every block, function body, and the source file its own binding scope; function parameters are recorded in their own function scope (never the enclosing scope); identifiers resolve outward through lexical parents. Both B repros flag `ID_ARRAY_FILTER` (exit 1): outer `const ids = ['a','b']` + `where: { id: ids }` stays flagged when an unrelated `function unrelated(ids: string)` exists, and when an unrelated `{ const ids = 'scalar'; }` block exists.
- R2-B.2: Legitimate inner scalar shadows stay silent: a `where:` identifier resolving to an inner scalar binding (param or block `const`) in a file whose outer bindings hold no array for that name exits 0.
- R2-B.3: Fixtures + tests: two exit-1 fixtures for the R2-B.1 repros, one exit-0 fixture for R2-B.2, wired into `queries.test.ts` with the existing exact-code assertion style.

## 3. Read-first list

- `plan.md` notes R7 (leaf folder, read-only reference)
- Landed: `scripts/verify-emdash-queries.ts` (binding pass ~lines 145-198), `test/emdash-kit/queries.test.ts`, `test/emdash-kit/negative/queries/`
- Verified facts: current code records params at the function's parent scope and collapses block declarations into function/file scope (the two reported defects); the `ponytail:` ceiling (imports, call returns, member access out of reach) stands.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: `scripts/verify-emdash-queries.ts`, `test/emdash-kit/queries.test.ts`, `test/emdash-kit/negative/queries/**` (new fixture files only; existing fixtures keep their verdicts). No prerequisites; independent of R2-A.

## 5. Do-not, reasons and exceptions

- Do not change any other detector: only the binding/scope model moves. Exception: none.
- Do not resolve imports, call returns, or member access: documented ceiling. Exception: none.
- Do not alter existing fixtures' verdicts. Exception: none.
- Do not touch other units' files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: scope model only; ceiling kept; existing verdicts frozen; own files only; mismatches come back to A.

## 6. Ordered steps

1. Add the three fixtures + tests first, run red (the two R2-B.1 cases exit 0 pre-fix). (~5 files, under 24 turns.)
2. Implement the lexical scope chain (R2-B.1–R2-B.2), run the queries suite green plus the checker on the committed `site/` (must stay exit 0).
3. Run section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/queries.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when R2-B.1–R2-B.3 hold with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
