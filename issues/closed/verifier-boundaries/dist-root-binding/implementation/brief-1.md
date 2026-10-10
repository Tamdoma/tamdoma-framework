# Worker brief U1 — shared dist-root reader

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-root-binding-u1

## 1. Goal

Rewrite `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` from "join a folder name under the project" into the single shared reader every built-output verifier imports. Plan decisions: D1 (one input `dist_root`, CLI flag `--dist-root <abs-path>`), D4 (reader API + error codes + fixed validation order), D5 (`--dist-dir` refused, defaults deleted).

## 2. Acceptance criteria

1. `parseDistRoot(argv)` returns `{ distRoot }` or `{ error: { code, message } }`; never throws. `--dist-root` absent or followed by nothing/`--flag`/empty string → `DIST_ROOT_MISSING`. `--dist-dir` present anywhere in argv (with or without a value) → `DIST_ROOT_LEGACY_FLAG`. Each message carries the offending argument or absence, e.g. `DIST_ROOT_MISSING: no --dist-root supplied`.
2. `assertDistRoot(projectPath, distRoot)` returns `{ distRoot: <resolved abs path> }` or `{ error: { code, message } }`; never throws on expected failures. Checks in this exact order, first failure wins: nonexistent path → `DIST_ROOT_NOT_FOUND`; exists but not a directory → `DIST_ROOT_NOT_DIRECTORY`; zero files anywhere beneath it → `DIST_ROOT_EMPTY`; `<distRoot>/.build-origin.json` missing/unparseable OR `<projectPath>/.build-published.json` missing/unparseable OR their `build_id` fields differ → `DIST_ROOT_FOREIGN_BUILD`. Messages carry the path received and the expected identity (pointer `build_id` value, or "no published build" / "no build record" when a file is absent).
3. `readPublishedBuild(projectPath)` returns the parsed `.build-published.json` object or `null`. Exported for future consumers (gate-route-binding).
4. `module.exports` exposes `parseDistRoot`, `assertDistRoot`, `readPublishedBuild`, `DIST_ROOT_CODES` (frozen array/set of the six codes). `DEFAULT_DIST_DIR`, `parseDistDirName`, `resolveDistDir` are deleted; nothing joins a name under `projectPath`.
5. `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts` rewritten to cover all of the above: happy path (fabricated record + pointer, nondefault folder name), each error case, two-populated-builds case (dist B has a record whose `build_id` differs from the pointer that A's newer build published), `--dist-dir` refusal. Fixture trees built under `mkdtempSync`/`tmpdir`, not repo paths.
6. Tests green: `bun test ./.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts` exits 0.

## 3. Read-first list

- The file you are rewriting: `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (16 lines today).
- The test you are rewriting: `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts`.
- Consumers to keep compatible: `.claude/skills/dev-build-astro/scripts/verify-404.js` (simplest caller shape today — they all change in a later wave, but your API must match the shape below).
- Copy pattern: same-file helper style already in `dist-dir.js` (plain `require('path')`/`require('node:fs')` CJS, no deps).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Record shape (written by a different unit; you only read it):
- `<built_root>/.build-origin.json`: `{ site, base, built_root, build_id, built_at, routes[] }`
- `<project_root>/.build-published.json`: `{ site, base, built_root, build_id, built_at, routes[] }` — the published authority.

API the later waves will call (this is the contract — keep these exact names):

```js
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
// verifier main:
const parsedFlag = parseDistRoot(process.argv.slice(2));
if (parsedFlag.error) { console.error(`${parsedFlag.error.code}: ${parsedFlag.error.message}`); process.exit(1); }
const dist = assertDistRoot(projectPath, parsedFlag.distRoot);
if (dist.error) { console.error(`${dist.error.code}: ${dist.error.message}`); process.exit(1); }
const distPath = dist.distRoot;
```

Notes:
- `projectPath` may arrive relative; resolve both sides with `path.resolve` before comparing or reading.
- `.build-origin.json`/`build_id` equality is a string compare — the reader never rehashes the tree.
- Zero files = recursive walk finds no regular files (a dir containing only empty subdirs is empty).
- Do not validate `site`/`base`/`routes` fields — only `build_id` participates in the foreign check.

Owned paths: `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`, `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts`. No deps on other units; wave 2 imports your exports.

## 5. Do-not, reasons, exceptions

- Do not edit any verifier, gate json, fixture dir, or doc — later units own them. If your API can't serve the call shape in section 4, return a mismatch with the smallest brief correction instead of widening scope.
- Do not import TypeScript or add dependencies — `.js` CJS, Node builtins only; pattern files are copied byte-unchanged into consumer projects.
- Do not keep any project-join fallback or `dist` default — that is the bug class this leaf deletes.
- Reasons/exceptions restated: scope edits beyond the two owned files need a mismatch return; the reader must stay dependency-free CJS; no fallback paths anywhere.

## 6. Ordered steps (~2 files)

1. Write the new `dist-dir.test.ts` cases first (watch them fail against the old module — record red output).
2. Rewrite `dist-dir.js` to the section-4 API.
3. Run the test file; iterate to green.
4. Deliberate-break check (new behavior): flip one fixture `build_id` and confirm the FOREIGN case goes red, then restore.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts
```
AKROGON_BASE=10aedf84ce91d1162fa8ce99663f217f79c4ccd1 (export it). Run all from the worktree root.

## 8. Done-when, evidence, report

Module + test landed and committed on top of HEAD in your worktree (one commit). Commit message ends with `Test-Change: .claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts rewritten for the dist_root reader contract; old join/default expectations removed (leaf plan D4/D5)` trailer — the file is under `test/` so the trailer is required. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
