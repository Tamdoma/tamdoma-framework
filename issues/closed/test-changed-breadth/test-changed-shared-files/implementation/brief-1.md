# Brief U1: read resolver + reference check + data (test-changed-shared-files)

## 1. Goal

Build `.claude/workflow/scripts/test-changed-reads.ts`: the read-set resolver, the path-map loader/generator, and the reference check CLI. Generate the committed `test-changed-paths.json` and retune `test-changed-ownership.json`. Plan decisions D1, D2, D5, D7.

## 2. Numbered acceptance criteria

AC1. `computeReadSets(scripts, repoRoot)` returns per-leaf `{ files, dirs, repoAll }` matching D2 semantics below.
AC2. `checkPathsFile` reports violations when: a non-`always` leaf resolves `repoAll`; a `map` key's listed leaves differ from the computed covering set; a `skip` entry is covered by a non-`always` leaf; a map key does not exist on disk.
AC3. CLI `bun test-changed-reads.ts --repo <root> --ownership <file> --paths <file>` exits 1 printing the violating entries; `--write` rewrites `--paths` `map` section deterministically (sorted keys and values), preserving `skip`.
AC4. Committed `.claude/workflow/scripts/test-changed-paths.json` is the `--write` output for the real repo; the check exits 0 on the real repo (so `test:changed-reads` will pass inside `framework:verify:cheap` once wired).
AC5. `test-changed-ownership.json` gains `always` for every leaf whose read-set is `repoAll`; existing entries may drop folders their leaf's file roots already cover (optional, only where provably redundant).
AC6. The planned tests in `run-test-changed.test.ts` that consume this unit pass in this worktree: `reference check fails when a leaf script reads a skip-listed path`, `reference check fails on a stale shared-file entry`, `unresolvable path read counts under its resolvable root`. Sibling-scope tests (selector `--paths`, package delta, checksums, cheap membership, replay) stay red — U2/U3 own them; do not touch them or the selector.

## 3. Read-first list

- `.claude/workflow/scripts/run-test-changed.ts` — `OwnershipMap`, `leafScriptNames`, `loadOwnership`, `assert`, `normalizeRepoPath` usage. Reuse, do not duplicate.
- `.claude/workflow/scripts/run-test-changed.test.ts` — the new `describe` block (tests at ~line 280+): fixtures use `mkRepo2`/`pathsPath` and spawn `test-changed-reads.ts` with `--repo --ownership --paths`.
- `.claude/workflow/scripts/contracts-verify.ts` — `reachableScriptNames`, `collectScriptPathsFromCommand` patterns.
- `.claude/workflow/scripts/test-changed-ownership.json`.
- `package.json` — leaf command shapes.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Create `.claude/workflow/scripts/test-changed-reads.ts`:

```ts
export interface ReadSet { files: string[]; dirs: string[]; repoAll: boolean }
export interface PathMap { skip: string[]; map: Record<string, string[]> }
export function computeReadSets(scripts: Record<string,string>, repoRoot: string): Map<string, ReadSet>
export function loadPathMap(filePath: string): PathMap
export function expectedPathMap(scripts: Record<string,string>, readSets: Map<string,ReadSet>, ownership: OwnershipMap): Record<string,string[]>
export function checkPathsFile(scripts: Record<string,string>, ownership: OwnershipMap, pathMap: PathMap, readSets: Map<string,ReadSet>, repoRoot: string): string[]
```

CLI (guarded by `require.main === module`): `--repo`, `--ownership`, `--paths` (all with defaults like run-test-changed), optional `--write`. Exit 1 per violation line, else 0.

**D2 resolver semantics (binding):**

- Seeds: repo-path tokens in each leaf's package.json command; `bun run <name>` edges union the target script's set (cycle-safe).
- Per source file (`.ts/.mts/.js/.mjs/.cjs`): resolve relative imports recursively; quoted repo-path literals resolve to existing file or `dir/`; `const`-bound `path.join/resolve/dirname` chains resolve when every segment resolves; rootish bases (`root`, `repoRoot`, `ROOT`, `defaultRoot()`, `__dirname`-derived module dir, similar names in a declared set) resolve against repo root or module dir.
- fs-read calls (`readFileSync|readdirSync|existsSync|statSync|readFile|readdir|Glob|watch|createReadStream` etc.) and subprocess calls (`spawn|spawnSync|exec|execFile|Bun.spawn`): literal repo-path args recorded; a path arg that cannot resolve to files counts under the resolvable root — the longest repo-dir prefix the expression resolves, else the union of repo dirs that same file resolves, else `repoAll`. A resolved repo root is `repoAll`. Bases outside the repo (`os.tmpdir()`, `mkdtempSync`, `/tmp`, `~`, `process.env.*`) contribute nothing.
- Call-site binding: when the leaf's own file closure binds an exported function's path parameter with resolvable literal args at every in-closure call site, those resolved roots count; any unresolvable call site falls back to the chain above.

**D1/D5 rules:** `map` keys = every read-root (file or `dir/`) of every non-`always` leaf; value = leaves covering that key (cover = file-root equality, or `dir/` containment either direction, or `repoAll` for non-`always` which the check forbids). `skip` entries are paths covered by no non-`always` leaf; `always` leaves are exempt from coverage assertions. Check asserts: non-`always` leaf with `repoAll` → violation (fix = `always` ownership); key not on disk → violation; listed set ≠ computed covering set → violation printing expected entry.

**Data:** run `--write` against the real repo to produce `test-changed-paths.json`; add `always` to `test-changed-ownership.json` for each `repoAll` leaf until the real-repo check exits 0.

## 5. Do-not, reasons and exceptions

- Do not edit `run-test-changed.ts`, `run-test-changed.test.ts`, `package.json`, or anything outside your owned paths — U2/U3 own them; exception: none, return a mismatch instead.
- Do not write or edit tests — planned tests are committed already; a red or wrong one is a mismatch to A, not a worker fix.
- Do not special-case the fixture tests: the check must hold on the real repo, not just fixtures.
- No new dependencies; regex/scanner analysis only (no TS AST dependency).
- Return a mismatch with evidence instead of changing scope or interface; the exception is a revised brief from A. Restated: ownership of paths, no test edits, real-repo correctness — all return mismatch to A rather than local deviation.

## 6. Ordered steps

1. Read listed files; extract resolver into `test-changed-reads.ts` per D2. (AC1)
2. Add `loadPathMap`, `expectedPathMap`, `checkPathsFile`, CLI. (AC2, AC3)
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree, then run the three AC6 tests — iterate until green. (AC6)
4. Compute real readsets; list `repoAll` leaves; set their ownership to `always`; run `--write` to emit `test-changed-paths.json`; verify check exits 0 on real repo. (AC4, AC5)
5. Commit only your owned paths.

Size: ~2 files + 2 data files, under ~40 turns.

## 7. Commands

Changed-test command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && bun test ./.claude/workflow/scripts/run-test-changed.test.ts` with `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`. Green means: the three AC6 tests pass; sibling-scope failures are expected and out of scope.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
