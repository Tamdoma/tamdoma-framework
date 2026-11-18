# Plan: astro-fence-reader

## Decisions

- **D1** `splitFrontmatter(source)` in `scan-helpers.js` becomes a fence-line split: the opening fence is line 0 matching `/^---[^\S\r\n]*\r?\n/`; the closing fence is the next line matching `/^---[^\S\r\n]*(?:\r?\n|$)/m` (a fresh regex per call, no shared `lastIndex`). `frontmatter` is the text between the two fence lines with the single newline before the closing fence stripped (today's shape); `body` is everything after the closing fence line's terminator, original bytes and line endings kept. A closing fence at EOF (no trailing newline) matches through `|$`. `---\n---\n<body>` yields `{frontmatter:'', body:'<body>'}`. No match (no fence, or an opener never closed) returns `{frontmatter:'', body:source}` exactly as today, no throw. `---` inline inside a string never splits; a `---` on its own line inside a template literal still splits (design exclusion, kept as-is).
- **D2** `verify-href-gate.js` `frontmatterPrerendered`: for `.astro` files, `code` is `splitFrontmatter(source).frontmatter` instead of `indexOf('---',3)` slicing; non-`.astro` files keep `code = source`. This removes the `indexOf` mid-string cut that threw Babel's `Unterminated string constant` (#654).
- **D3** `composition-checks.js` `extractRenderOrder`: `templateBody` is `splitFrontmatter(pageContent).body` instead of `pageContent.split('---')`. For a no-fence file the body is the whole source, identical to today's `parts.length < 3` fallback; a `---` inside frontmatter text no longer leaks frontmatter tag text into `renderOrder`.
- **D4** Both call sites `require` `splitFrontmatter`: `verify-href-gate.js` adds `require('./lib/architecture/scan-helpers.js')`, `composition-checks.js` adds `require('./scan-helpers.js')` (same directory).
- **D5** Test surfaces: new file `.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js` added to the `test:sb-scan-helpers` script line in `package.json`; two new href-gate fixtures (`fence-string`, `fence-eof`) plus their `SELF_TEST_CASES` rows; one new case in `test/composition-page-map.test.ts` through `checkCompositionParity` (Check 16) since `extractRenderOrder` is private.
- **D6** The criterion-5 discriminating shape: the `---` and `<Decoy />` both sit inside frontmatter strings (a `---` on its own line is a real fence under D1, and `Decoy` is filtered out of `relevant` unless it is a composition-declared component). The decoy composition orders `comp-decoy` first so today the false read produces a green order match; after D3, Check 16 reports `Render count mismatch` for the usluga route.

## Read-first

- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js` (`splitFrontmatter`, line 21)
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` (`frontmatterPrerendered` ~251, `readServerPatterns` ~303, `SELF_TEST_CASES` ~581, `expectCase` ~493)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js` (`checkCompositionParity` ~103, `extractRenderOrder` ~204)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` (`pageImports` ~89 — raw regex, no frontmatter handling)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` and `css-checks.js` (other `splitFrontmatter` callers, unguarded destructure)
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts`, `test/scan-helpers-check2.test.js`, `test/scan-helpers-check5.test.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/href-gate/` (`ssr-pattern`, `ssr-missing`, `commented-prerender` as shapes)
- `issues/chart/built-output-gates/forks/gate-evidence.md` (F7 taken line), leaf `brief.md`, `design.md`

## Interfaces

- `splitFrontmatter(source: string) -> {frontmatter: string, body: string}` — shape and no-throw contract unchanged.
- `frontmatterPrerendered(filePath: string, defaultPrerender: boolean) -> boolean` — unchanged signature.
- `extractRenderOrder(pageContent: string) -> string[]` — private, PascalCase tag names in body order.
- `checkCompositionParity(projectPath, compositionMapsPath, strict, componentLibraryPath, mockupPath) -> {ok, message, files}` — unchanged.
- Self-test case rows `{name, status, missing?, grouped?, unproven?, errorPrefix?}` consumed by `expectCase` inside `verify-href-gate.js`.

## Units and waves

- **U1** `splitFrontmatter` rewrite (D1). Owns `scripts/lib/architecture/scan-helpers.js`. Proves criteria 3, 4 plus the criterion-2 unit case.
- **U2** `frontmatterPrerendered` switch (D2, D4). Owns `scripts/verify-href-gate.js`. Needs U1. Proves criteria 1, 2.
- **U3** `extractRenderOrder` switch (D3, D4). Owns `scripts/lib/architecture/composition-checks.js`. Needs U1. Proves criterion 5.

Waves: W1 = [U1]; W2 = [U2, U3] (disjoint paths, shared prerequisite U1, no shared test resource). `built-link-orphans` also edits `verify-href-gate.js` — merge-order only, per design.

Doc line: no agent or human doc is affected — no doc documents `splitFrontmatter` or fence semantics (grep over `dev-build-astro` libraries/subroutines finds only frontmatter usage notes).

## Criterion proofs

### C1 — `'---'` inside a string read without parser error, links checked (#654)

- Boundary: `verify-href-gate.js --self-test fence-string` running `verifyProject` over the committed fixture `scripts/fixtures/href-gate/fence-string/project` (`output:"static"`, `src/pages/locations/[slug].astro` frontmatter `const region = "NY --- NJ routes";` + `export const prerender = false`).
- Before: `indexOf('---',3)` cuts inside the string, Babel throws `Unterminated string constant`, the process exits non-zero having printed no `HREF_TARGET_*` line — links never checked.
- After: exit 1 with `HREF_TARGET_MISSING:/:/gone:no-built-file:/gone`, `HREF_TARGET_GROUPED:/gone:https://fixture-href-gate.test/gone:1`, `HREF_TARGET_UNPROVEN:/locations/[slug]@2` — the `missing`/`unproven` lines prove the link loop ran and the page was read as server-rendered.
- Command: `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-string` (red: `bun run test:href-gate` exits non-zero on the uncaught throw; the same case also runs inside `bun run test:href-gate`).
- Size: seconds. Rerun on any change to scan-helpers.js or verify-href-gate.js.

### C2 — closing fence at EOF after `export const prerender = false` read as server-rendered

- Boundary: `verify-href-gate.js --self-test fence-eof` — `[slug].astro` ends `export const prerender = false\n---` with no trailing newline, `output:"static"`. Expect exit 0 and `HREF_TARGET_UNPROVEN:/locations/[slug]@1` (the route enters server patterns only if `prerender = false` was read).
- Unit boundary: `splitFrontmatter('---\nexport const prerender = false\n---')` -> `{frontmatter:'export const prerender = false', body:''}` — red today (regex needs `\r?\n` after the close, so it returns `body` = whole file, `frontmatter=''`).
- Note: the script-level case is green at planning (old `indexOf` path finds the EOF fence); the red-first evidence is the unit case. A deliberate break of D1 (rejecting the EOF fence) turns both red at implement.
- Command: `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-eof` plus `bun test --isolate ./.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js`.
- Size: seconds. Rerun on splitter or `frontmatterPrerendered` changes.

### C3 — empty block and no-fence file valid for every `splitFrontmatter` caller

- Boundary: `splitFrontmatter` cases in `test/scan-helpers-frontmatter.test.js`: `'---\n---\n<main><Hero /></main>'` -> `{frontmatter:'', body:'<main><Hero /></main>'}` (red today: regex misses, returns whole file as body); `'<main><p>hi</p></main>'` -> `{frontmatter:'', body:source}` (green today).
- Every caller: the unchanged `{frontmatter, body}` shape plus the kept-green suites `bun run test:sb-scan-helpers`, `bun run test:sb-composition-page-map`, `bun run test:href-gate` cover all four caller files (`structure-checks`, `css-checks`, `generate-status-pages` callers share the same contract; `frontmatterPrerendered`/`extractRenderOrder` become callers under D2/D3). Traced: no caller's observable changes on an empty block (the old whole-file body has no tags, imports or text between the two fences), so the contract cases are the discriminating boundary.
- Command: `bun test --isolate ./.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js` and the three suite commands.
- Size: seconds. Rerun on splitter changes.

### C4 — unclosed fence keeps today's no-match, no throw

- Boundary: unit case `splitFrontmatter('---\nexport const x = 1\n<main />')` -> `{frontmatter:'', body:'---\nexport const x = 1\n<main />'}` — identical to today's result, no throw. Green before and after; the case pins the contract the unguarded destructuring callers rely on.
- Command: same `bun test` file. Size: seconds. Rerun on splitter changes.

### C5 — Check 16 sees only the body's real component order

- Boundary: new case in `composition-page-map.test.ts` materializing the usluga route with frontmatter `const s = "a --- b";` and `const t = "<Decoy />";` inside the block; `comp-decoy` (astroComponent `decoys/Decoy.astro`, imported) declared first in the composition, body renders `<AltHero /><AltList />`.
- Before: `split('---')` puts `"<Decoy />";\n---\n<html>…` into `templateBody`, `renderOrder=[Decoy,AltHero,AltList]` matches the expected order — Check 16 prints `[PASS]` while the page never renders Decoy (false green).
- After: Check 16 reports `Render count mismatch` naming the usluga unit in a `[FAIL]` block.
- Command: `bun test --isolate ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (the case runs `verify-astro-architecture.js --composition-maps-path … --strict --dist-root …` at its CLI via `spawnSync` inside the test).
- Size: seconds. Rerun on composition-checks or splitter changes.

## Condition checks

- C1/D2 "read without parser error AND links checked": the fixture's expected `missing` + `unproven` lines both prove the link scan executed after the read; the thrown `SyntaxError` today is the red record. No other decision can reach the read (D1 feeds it correct input).
- C2/D1+D2 "closing fence at EOF" + "read as server-rendered": the `unproven` line exists only when `frontmatterPrerendered` returned `false`, tracing the value from the fence read to the pattern list. Deliberate break: a splitter that rejects the EOF fence makes `frontmatter` empty -> `defaultPrerender` (true under `output:"static"`) -> no `unproven` line; planned at implement.
- C3/D1: both contract cases are checked by assertion of the exact `{frontmatter, body}` pair; the "every caller" reach is discharged by the unchanged shape plus the three green suites listed under C3.
- C4/D1: the case asserts the whole `body` equals the source, pinning no-match including no partial frontmatter leak.
- C5/D3 "sees only the body's real component order": the finding text asserts the count mismatch (3 declared vs 2 rendered), which exists only if frontmatter tag text is excluded; the existing criterion-1 test in the same file keeps real-order detection green.

## Red records

Recorded 2026-11-18 at base `def6a2465a` plus the test commit's additions. Intended planning reds only; nothing else failed.

- `c3-frontmatter-unit` (`bun test --isolate ./.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js`): exit 1. `accepts a closing fence at end of file` got `{frontmatter:'', body:whole source}` (expected `frontmatter:'export const prerender = false', body:''`); `accepts an empty block` got `body:whole file` (expected `body:'<main><Hero /></main>'`). The three unchanged-result cases pass. Log `implementation/check-c3-frontmatter-unit-*.log`.
- `c1-fence-string` (`node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-string`): exit 1, uncaught `SyntaxError: Unterminated string constant. (2:15)` from `@babel/parser` — the #654 crash before any link is checked. Log `implementation/check-c1-fence-string-*.log`.
- `c2-fence-eof` (`node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test fence-eof`): exit 0 today, `[PASS]` with `HREF_TARGET_UNPROVEN:/locations/[slug]:1:/locations/north-town` — regression pin for the move to `splitFrontmatter`; the red-first evidence for the EOF contract is the unit case above. Log `implementation/check-c2-fence-eof-*.log`.
- `c5-decoy-order` (`bun test --isolate -t "decoy component tag" ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts`): exit 1 — Check 16 printed `[PASS] Composition map parity verified` where the test requires `[FAIL]` with `Render count mismatch`: today's `split('---')` reads the frontmatter `<Decoy />` as render order, a false green. Log `implementation/check-c5-decoy-order-*.log`.
- `suite-scan-helpers` (`bun run test:sb-scan-helpers`): exit 1, 21 pass / 2 fail, only the two new contract cases. `suite-composition-page-map`: exit 1, 10 pass / 1 fail, only the decoy case. `suite-href-gate` (`bun run test:href-gate`): exit 1, aborts on the `fence-string` throw — the run is red at the seed's crash, no unrelated red. Logs `implementation/check-suite-*.log`.

Deliberate-break note for implement: reverting the splitter's EOF/empty-block handling turns the `c3-frontmatter-unit` and `c2-fence-eof` cases red; restoring `split('---')` in `extractRenderOrder` re-greens the decoy false-pass and restoring `indexOf` in `frontmatterPrerendered` re-crashes `fence-string`.

## Env / grants / blockers

`akrogon status astro-fence-reader` shows `env_names: []` and no `Missing:` lines; `grants: []` and none are needed — every proof is a local read-only run. No operator blockers.

## Merge-order and limits

- `verify-href-gate.js` is shared with `built-link-orphans` (design: merge-order only). `package.json` gains one file name on the existing `test:sb-scan-helpers` line.
- `dev-build-emdash/scripts/lib/route-families.ts`, the Babel retry loop, and lone `---` lines inside template literals stay excluded.
