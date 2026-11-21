# Review A: loader-props-forms

Reviewed head `31e025d906` over base `1fb08dce994cbf0ca4dfcd1589a7a1f17b06883e` (leaf branch, 2 commits: `653fff7b` tests, `31e025d9` fix). Blind review; peer verdict unknown to A.

## Evidence checked

- `bun run test:check-extracted-entries` on head: all 41 dirs pass incl. `props-type-forms`, `props-type-forms-absent`, `props-forms-unreadable`, adapted `object-prop` (log check-check-extracted-entries-1795245306461-618364.log).
- `bun test --isolate ./.claude/skills/design-create-compositions/test/` on head: 20/0 incl. both new `props-forms.test.ts` tests (log check-props-forms-candidate-1795245308341-625309.log).
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` on head: 110/0 (log check-composition-spine-1795245349216-645138.log).
- `akrogon verify` on head `31e025d906`: green.
- Direct probing of `loadComponentProps` on head: interface plain/empty, `type` literal/empty, intersection, alias-ref, `import type/value/default` Props, `extends` (empty/non-empty/multi) all behave per D1/D4; `shape: null` on `cta?: CtaProp`, `array` kept on `Array<CtaLink>`; `union string|CtaLink` → shape null, tsType 'string'.
- `component-build.md` Step 2 names the readable forms and the `props-unavailable` consequence (criterion 2 satisfied).
- No `AREA.md` files in the diff; `component-loader` header comment updated correctly; trailers carry one `Test-Change:` line per changed test file.

## Findings

F1 — Fix: `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:84-88` header doc still documents the pre-leaf contract: `loadComponentProps(astroSource) parses an .astro file's frontmatter "interface Props" via @babel/parser ... Returns {} when the file declares no Props interface and null when the source cannot be parsed.` The leaf changed this function so `type Props = {...}` parses and `null` also means "a Props contract declared in an unreadable form"; a `type Props`-only source now yields a populated map, not `{}`. Realistic source: the leaf's own diff — the comment documents the exact function changed; a seat or implementer reading the exported contract (e.g., while judging `props-unavailable` or writing a `.astro` consumer) takes `type Props` as unread and `null` as parse failure. Consequence today: misreading of `null` (unreadable contract vs parse failure) and of `type Props` support on the leaf's own surface. Criterion: criterion 1's readable-forms contract (plan D1/D4). Same class, one repair: `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:99-102`'s props-unavailable enumeration (`empty or missing astroComponent, a directory, an unparseable file, a Props interface yielding no props, or no bound --component-root`) omits the new unreadable Props forms; update in the same commit.

## Nits

N1 — `component-loader/index.js` header still lists `verify-composition-coverage.js` as a consumer; that script no longer requires the library on main. Pre-existing staleness, not introduced by this leaf; deferred because it predates the diff and touches only the comment's example set. Promotes to a Fix if a seat starts depending on that listed consumer for semantics.
N2 — `import type { Props }` alongside a local readable `interface Props` returns the local props map, not `null`, while plan D1's wording says the unreadable verdict wins over a readable declaration. Deferred: the combination is a TypeScript compile error, so it has no realistic source on a real build; the unreachable outcome diverges from plan wording only.

## Verdict

fix — one doc-contract Fix (F1); Nits are non-blocking.
