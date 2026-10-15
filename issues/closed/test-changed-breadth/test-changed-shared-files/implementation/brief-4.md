# Brief U4: tighten read resolver + regenerate map (test-changed-shared-files)

## 1. Goal

Narrow the read-set resolver in `test-changed-reads.ts` so point-check fs calls stop recording whole-directory reads, then regenerate `test-changed-paths.json` and re-tune `test-changed-ownership.json` so the reference check passes on the real repo and the frozen-range replay has headroom. Repairs plan decision D2's implementation against criterion 6.

## 2. Numbered acceptance criteria

AC1. fs-read calls whose path argument resolves to a literal existing path record that exact path (file literal → file; dir literal → the dir itself, NOT its subtree). Only an enumerating call (`readdirSync`, `readdir`, `Glob`, `glob`, recursive `watch`, directory `spawn` of a walker) or an unresolvable read widens to `dir/`.
AC2. The unresolvable-read fallback chain stays: longest repo-dir prefix the expression resolves → union of repo dirs the same file resolves → `repoAll`. A resolved repo root stays `repoAll`.
AC3. Regenerate `.claude/workflow/scripts/test-changed-paths.json` with `--write`; adjust `test-changed-ownership.json` `always` entries so `bun .claude/workflow/scripts/test-changed-reads.ts` exits 0 on the real repo.
AC4. The `.claude/` map key, if it still exists, lists far fewer than the current 111 leaves. Direction: leaves that only point-check `.claude` (existence/stat for repo detection) must NOT cover it.
AC5. All tests in `run-test-changed.test.ts` that were green before this repair stay green (21 pass now); the frozen-range replay test gets closer to or reaches green. Do not touch the test file — a red or wrong planned test is a mismatch to A.
AC6. `tsc --noEmit -p tsconfig.hooks.json` stays clean for your file.

## 3. Read-first list

- `.claude/workflow/scripts/test-changed-reads.ts` — your previous work; see `record()` (~line 315) where `unknown`/`under` results union `scan.resolvedDirs`, and the fs-read call classification.
- `.claude/workflow/scripts/test-changed-paths.json` — the generated map (625 keys today; `.claude/` key lists 111 leaves, `.claude/skills/dev-build-astro/` lists 72).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `claudeDir()`, `repoRoot()`, `resolveInClaude`, `resolveInRepo`, `resolveDeclaredArtifact`: the call patterns behind the `.claude/` explosion.
- `.claude/hooks/infrastructure/hash-canonical.ts` — param-rooted reads (`readdir(currentPath)`).
- `run-test-changed.test.ts` — do NOT edit; the unresolvable-root and check tests must keep passing.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Own: `.claude/workflow/scripts/test-changed-reads.ts`, `.claude/workflow/scripts/test-changed-paths.json`, `.claude/workflow/scripts/test-changed-ownership.json`.

- Split fs-read call handling into: point calls (`existsSync`, `statSync`, `stat`, `access`, `accessSync`, `realpathSync`, `readFileSync`, `readFile`, `openSync`, `createReadStream`, `copyFileSync`, `appendFileSync`, `writeFileSync`, `lstatSync`) record the resolved arg as a file/exact-path read — a dir literal records the dir itself only (so `existsSync(claudeDir())` does not claim `.claude/`); enumerating calls (`readdirSync`, `readdir`, `glob`, `Glob`, `watch`/`watchFile` with recursive intent, `spawn` of a literal script dir) record `dir/` as today.
- The `unknown`/`under` fallback in `record()` unions the same file's resolved dirs — keep, but dirs resolved through point calls no longer inflate that union unless nothing else resolves.
- Then: `bun .claude/workflow/scripts/test-changed-reads.ts --write` to regenerate the map; flip non-`always` `repoAll` leaves to `always` until the check exits 0 on the real repo. Prefer keeping `always` count honest (a leaf that truly reads repo-wide stays `always`).

## 5. Do-not, reasons and exceptions

- Do not edit `run-test-changed.ts`, `run-test-changed.test.ts`, `package.json` — other surfaces; return a mismatch instead.
- Do not weaken the check to force green — narrow the extraction semantics, not the assertions.
- Do not write/edit tests — mismatches come back to A.
- Return a mismatch with evidence instead of scope/interface changes; exception: revised brief from A. Restated: owned paths only, semantics fix not check weakening, no test edits — all mismatch to A.

## 6. Ordered steps

1. Read the listed files; locate where point fs calls feed `resolvedDirs`/`record()`. (AC1)
2. Split point vs enumerating read handling; rerun the three green check/resolver tests. (AC1, AC5)
3. `--write` the map; retune `always` entries; real-repo check exits 0. (AC3)
4. Report `.claude/` key size and the replay test status (run the full test file once). (AC4, AC5)
5. Commit only your owned paths.

Size: 1 code file + 2 data files, under ~35 turns.

## 7. Commands

Changed-test command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && bun test ./.claude/workflow/scripts/run-test-changed.test.ts` with `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`. Expected: 21 pre-repair greens stay green; the frozen-range test may still be red — report its select-all range count.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
