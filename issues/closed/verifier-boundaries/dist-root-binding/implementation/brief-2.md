# Worker brief U2 — completed-build record writer

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u2

## 1. Goal

Make the build publish a completed-build record (plan decisions D2 record+pointer pair, D3 content-hash `build_id`). Update `pattern-build-origin.cjs`, its byte-identical copies, its config template comments, and `crawl-compare.ts` so the crawled `dist-emdash` tree carries the same contract.

## 2. Acceptance criteria

1. `pattern-build-origin.cjs` `astro:build:done` hook writes `<outDir>/.build-origin.json` containing `{ site, base, built_root, build_id, built_at, routes }` AND `<project_root>/.build-published.json` containing the same fields (`built_root` = absolute path of `outDir`). Project root = `config.root` captured at `astro:config:done` (fileURLToPath).
2. `build_id` is a sha256 over the emitted tree with this exact byte format: sort all regular files under `outDir` by posix relative path; for each file a line `<relpath>\0<sha256-of-bytes>`; join lines with `\n`; sha256 the joined string. (Format must match `.claude/skills/_shared/libraries/tree-hash.ts` `treeHashSync` — reimplement inline; the pattern is copied byte-unchanged and cannot import TS.) Compute BEFORE writing `.build-origin.json` so the record file itself is never inside the hash.
3. `routes` = sorted pathname strings from the `astro:build:done` hook's `pages` argument (`pages.map(p => p.pathname)`), fallback `[]`. `built_at` = `new Date().toISOString()`. Existing `{site, base}` capture at `astro:config:done` is unchanged.
4. Byte-identical copies updated: `test/mpa-navigation/build-origin.cjs`, `test/emdash-kit/site/build-origin.cjs`, `dev-build-emdash/test/fixture/build-origin.cjs`, `dev-build-emdash/test/fixture-simple-banner/build-origin.cjs` (verify with `diff` against the pattern).
5. `crawl-compare.ts` (~:312): after writing `dist-emdash`, write `.build-origin.json` with the full record shape (`build_id` = hash of the tree just written — import `treeHash` or `treeHashSync` from `_shared/libraries/tree-hash.ts`, this file is TS so importing is allowed) and `<projectPath>/.build-published.json` with the same fields. `routes` = the crawled route list it already collects.
6. `verification-gates.json` fixtures: every `dev-build-emdash/test/gates/fixtures/**` project gets `dist-emdash/.build-origin.json` + project-root `.build-published.json` with a literal `build_id` (e.g. `"fixture-<name>"`) — reader compares strings only, no hashing. Check which fixture folders actually hold a `dist-emdash/` tree (`fixtures/crawl-pass` at minimum) and cover all of them; also extend `crawl-compare.test.ts` assertions if it inspects `.build-origin.json` shape.
7. Comments in `kit/pattern-astro-config-template.mjs` and `kit/emdash/pattern-emdash-astro-config.mjs` updated to name the record fields (still `dist/.build-origin.json`, now "site/base/built_root/build_id/built_at/routes").

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` (the file).
- `.claude/skills/_shared/libraries/tree-hash.ts` (byte format lines 46-69; TS twin not importable from .cjs).
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts:256-313` (outDir block).
- `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` and `test/gates/fixtures/` layout.
- `.claude/skills/dev-build-astro/test/mpa-navigation/astro.config.mjs` (how the integration is installed).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: the six files named in criteria 1/4/7, `crawl-compare.ts`, `crawl-compare.test.ts` (only if it asserts record shape), `dev-build-emdash/test/gates/fixtures/**` record files. Another unit owns verifier-side fixtures — do not touch `dev-build-astro/scripts/fixtures/`.

Sync-write inside the hook (today's code uses `writeFileSync`; keep sync so the hook cannot exit before writing). One code path builds the record object, then two `writeFileSync` calls.

## 5. Do-not, reasons, exceptions

- Do not change `.claude/skills/_shared/libraries/build-record.ts` or `tree-hash.ts` — satellite contract excluded by design.
- Do not add schema validation beyond what these files already do.
- Do not touch `sitemap-finalizer.cjs` or any verifier.
- Do not create helper files; the hash walk is a small local function in the pattern.
- Reasons/exceptions restated: satellite library is a separate contract (excluded in design); pattern files must stay dependency-free CJS for byte-copy installs; fixtures fabricate records (no hashing needed); anything beyond owned paths needs a mismatch return.

## 6. Ordered steps (~8 files)

1. Add the inline tree-hash walk + record construction to `pattern-build-origin.cjs`; write both files in `astro:build:done`.
2. Copy to the four clone locations; `diff` each to confirm byte-identical.
3. Update `crawl-compare.ts` writes; extend its test if it asserts the record.
4. Add record+pointer files to every gate fixture holding `dist-emdash/`; check `run-gates.test.ts` fixture expectations still hold.
5. Update the two config template comments.
6. Verify: `diff` all `build-origin.cjs` copies equal; `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts`; run a smoke `node -e` that loads the pattern and calls its `astro:build:done` hook on a scratch dir with fake `pages`/`dir`/`config` — confirm both JSONs parse and `build_id` recomputes (reproduce the hash on the tree minus `.build-origin.json`).

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run from the worktree root.

## 8. Done-when, evidence, report

Committed on top of HEAD. If you changed `crawl-compare.test.ts` or fixture files, the commit message ends with one `Test-Change: <path> <reason>` trailer per changed existing test file (they match the test-file rule), e.g. `Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts asserts new record fields (leaf plan D2)`. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
