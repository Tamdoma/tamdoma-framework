# Brief R-C: checker identifiers and guide prose

## 1. Goal

Catch identifier-backed ID arrays and correct the canonical doc claim. Findings B-F7, B-F8; plan notes R6 (N2 paragraph). Acceptance AC5/AC1-doc parts.

## 2. Numbered acceptance criteria

- R-C.1: `scripts/verify-emdash-queries.ts` resolves `where:` identifiers through in-file `const`/`let` declarations initialized to array literals, unwrapping `as`/`satisfies`/non-null assertions, scope-correct per function body and file top level. The finding B-F7 example (`const ids = ['a','b']` + `where: { id: ids }`) exits 1 with `ID_ARRAY_FILTER`. A `ponytail:` comment records the ceiling (imported arrays, call returns, member access are out of static reach).
- R-C.2: Negative coverage: extend `negative/queries/ID_ARRAY_FILTER/` with the identifier-backed mini-project file; `queries.test.ts` asserts it fails with the code while all other fixtures keep their exact-code assertions.
- R-C.3: `libraries/emdash-runtime-guide.md` limits the no-canonical claim to the 404 route and describes canonical/og:url/twitter:url rendering as SeoMeta-driven (emitted whenever `seo.canonical` resolves, including noindex entries). Same correction in the corresponding comment in `kit/emdash/pattern-emdash-layout.astro` and fixture `site/src/layouts/BaseLayout.astro` (comment-only edits; no behavior change).

## 3. Read-first list

- `plan.md` notes R6 (N2 paragraph), findings B-F7/B-F8 (leaf folder, read-only reference)
- Landed: `scripts/verify-emdash-queries.ts`, `test/emdash-kit/queries.test.ts`, `test/emdash-kit/negative/queries/ID_ARRAY_FILTER/`, `libraries/emdash-runtime-guide.md`, layout pattern + fixture copy
- Verified facts: the loader emits one unchunked SQL IN list for ID arrays (design fog rule), so any statically identifiable array must flag; `getSeoMeta` emits canonical from explicit `seo.canonical` or `siteUrl + path` regardless of `noIndex` (emdash `src/seo/index.ts`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: `scripts/verify-emdash-queries.ts`, `test/emdash-kit/queries.test.ts`, `test/emdash-kit/negative/queries/ID_ARRAY_FILTER/**`, `libraries/emdash-runtime-guide.md`, the layout pattern comment, the fixture BaseLayout comment (all under `.claude/skills/dev-build-astro/`). No prerequisites; independent of R-A/R-B.

## 5. Do-not, reasons and exceptions

- Do not flag what cannot be proven statically: unresolved identifiers stay silent (documented ceiling). Exception: none.
- Do not change page behavior to match prose: the prose was wrong, the behavior is right. Exception: none.
- Do not touch other units' files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: proven-arrays only; prose follows behavior; own files only; mismatches come back to A.

## 6. Ordered steps

1. Add the identifier fixture + test first, run red. (~6 files, under 24 turns.)
2. Implement scope-correct array tracking (R-C.1), run green on all fixtures plus the committed `site/`.
3. Apply the three prose corrections (R-C.3), re-run the suite, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/queries.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when R-C.1–R-C.3 hold with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
