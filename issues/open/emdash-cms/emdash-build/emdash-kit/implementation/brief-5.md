# Brief U5: query checker

## 1. Goal

Write the cache/listing static checker with one negative fixture per code. Plan decision D4 plus note N2; acceptance AC5.

## 2. Numbered acceptance criteria

- U5.1: `.claude/skills/dev-build-astro/scripts/verify-emdash-queries.ts <project>` scans `<project>/src/**/*.{ts,astro}` with the TypeScript compiler API. For `.astro` files it extracts the frontmatter fence (content between the first two `---` lines at file start) and parses that as TS. Path classifies the file: `src/pages/**` is a route, `src/layouts/**` a layout, `src/components/**` a component. Findings print as `CODE:file:line`, exit 1 on issues, 0 when clean.
- U5.2: Codes fire exactly: `Astro.cache.set` outside `src/pages/**` → `CACHE_SET_OUTSIDE_ROUTE`; a route containing `getMenu(` or `getEmDashEntry(` with first argument `"site"` or `getSiteSetting(` without `loadSiteSettings`, with no `Astro.cache.set` in its frontmatter → `SHARED_LOADER_WITHOUT_HINT` (N2); any `getSiteSettings(` or `getSiteSettingsWithCacheHint(` call → `SITE_SETTINGS_BATCH_READ`; any `Astro.locals.emdash.db` read → `LOCALS_DB_READ`; `getEmDashCollection` without a second argument carrying `limit` → `UNBOUNDED_LISTING`; `where:` initializer containing an array literal → `ID_ARRAY_FILTER`; `getEmDash*` call inside a loop or `forEach`/`map` callback → `FETCH_IN_LOOP` (AST ancestors).
- U5.3: One negative fixture per code under `test/emdash-kit/negative/queries/<CODE>/src/...` (each `<CODE>/` dir is a mini project root), plus `negative/queries/_valid/src/...` with a route that uses hint loaders plus frontmatter `Astro.cache.set` and exits 0.
- U5.4: `test/emdash-kit/queries.test.ts` runs the CLI against every negative fixture asserting its code, and against `_valid` asserting exit 0.

## 3. Read-first list

- `plan.md` D4, N2, AC5 (leaf folder, read-only reference)
- Binding API facts (verified emdash@1.0.1): loaders come from the `emdash` package root; the checker matches call names textually via the AST, it never resolves imports.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `.claude/skills/dev-build-astro/scripts/verify-page-map.js` (CLI shape, finding lines, exit codes).

## 4. Change list and needed interfaces

This unit owns (no prerequisites): `scripts/verify-emdash-queries.ts`, `test/emdash-kit/negative/queries/**`, `test/emdash-kit/queries.test.ts` (under `.claude/skills/dev-build-astro/`).

Detector table in U5.2 is the contract. `typescript` is a root devDependency; import it directly. Consumed output for U9: the seven codes with one-line meanings; record them in the report.

## 5. Do-not, reasons and exceptions

- Do not regex-scan sources for calls: comments and strings make regex wrong (recorded lesson). Exception: none; AST only, with the frontmatter fence as the sole textual cut.
- Do not resolve imports or follow them: name-plus-path matching is the specified heuristic. Exception: none.
- Do not excuse a code because a fixture "looks fine": every code keeps its failing fixture. Exception: none.
- Do not touch the fixture site or other units' files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: AST matching only; no import resolution; every code has its fixture; own files only; mismatches come back to A.

## 6. Ordered steps

1. Write `queries.test.ts` plus all negative fixtures and `_valid` first, run red. (~12 files, under 44 turns.)
2. Implement the checker (U5.1-U5.2), run green.
3. Prove each negative fixture from the shell shows its code and `_valid` exits 0, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/queries.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U5.1-U5.4 hold with pasted results. Record the seven codes with one-line meanings for U9.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
