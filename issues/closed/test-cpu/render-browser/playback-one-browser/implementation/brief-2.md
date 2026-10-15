# Sub-brief 2 — playback-launch-failure.test.ts: one probe launch, not a whole-file rerun

## 1. Goal

Rewrite test 1 of `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` so the missing-binary proof is one `playback-probe.mjs` CLI launch, not a `bun test` spawn of the whole `playback-probe.test.ts` (plan D4). Implements leaf criterion 3.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` is green in your worktree on a machine with `google-chrome-stable` and `blepsis` installed.
2. Test 1 (`missing browser binary fails the proof with a named reason and cleans up`) spawns exactly one child: `process.execPath <CLI_PATH> --serve <copied playback-content dir> --map <dir>/playback-probe-map-variant-01.json --url-path variant-01-content.html --out <childTmp>/record.json` with env `TMPDIR=<childTmp>`, `CDP_BROWSER_BINARY=/nonexistent/browser/playback-to-core-missing`, `CHROME_PATH=''`. No `bun test` child, no spawn of `playback-probe.test.ts` remains anywhere in the file.
3. Test 1 still asserts: `run.status` ≠ 0 and ≠ 3; combined output contains `BROWSER_UNAVAILABLE`, the missing-binary path, and matches `/ENOENT|not found|launch/i`; zero `playback-control-`/`playback-persist-`/`page-measure-` dirs remain in `childTmp` after the run.
4. Tests 2 (`fails naming real Chrome when no Chrome-family binary exists`) and 3 (`records on a configured CHROME_PATH`) stay byte-identical.
5. The child exits fast (seconds, launch fails before any probe runs); the file's 150000 timeouts stay.

## 3. Read-first list

- The file itself: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` — the CLI (`--serve/--map/--url-path/--out`) and its `launchIsolatedBrowser` failure path
- `.claude/skills/_shared/libraries/page-measure.mjs` `launchIsolatedBrowser`/`resolveBrowserBinary` — `CDP_BROWSER_BINARY` set to a nonexistent path resolves to null and `fail()` throws `BrowserUnavailableError("BROWSER_UNAVAILABLE: CDP_BROWSER_BINARY=<path> does not exist")`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`. No other files.

- `CLI_PATH` and `FIXTURE_SERVE` already exist in the file (used by tests 2/3) — reuse them; they resolve to `lib/playback-probe.mjs` and `test/variant-review-fixtures/playback-content`.
- Test 1 body mirrors tests 2/3's spawn shape: `mkdtempSync(join(tmpdir(), 'plf-'))`, `cpSync(FIXTURE_SERVE, serve, { recursive: true })`, `spawnSync(process.execPath, [CLI_PATH, '--serve', serve, '--map', join(serve,'playback-probe-map-variant-01.json'), '--url-path', 'variant-01-content.html', '--out', out], { cwd: REPO_ROOT, encoding: 'utf8', timeout: 120000, env: { ...process.env, TMPDIR: childTmp, CDP_BROWSER_BINARY: MISSING_BINARY, CHROME_PATH: '' } })`.
- Keep `MISSING_BINARY`, `SCRATCH_DIRS`, `REPO_ROOT`; delete `PROOF_PATH` and the `bun test` argv.
- Keep the private-TMPDIR leftover scan and its assertion message wording; the CLI's `serveStatic` + browser runtime dirs write under `TMPDIR`, so the scan stays meaningful.
- Keep the leading comment explaining the proof, updated to describe one CLI launch (its "bun test reports the failure and exits normally" line becomes "the CLI exits non-zero, never 3").

## 5. Do-not, reasons and exceptions

- Do NOT touch `playback-probe.test.ts` (unit 1 owns it), `playback-probe.mjs`, `page-measure.mjs`, or any other file — scope is this one file. Exception: none without a revised brief from A.
- Do NOT keep any spawn of `bun test` on `playback-probe.test.ts` — the whole-file rerun is the cost this leaf removes (E load table row 153). Exception: none.
- Do NOT weaken any retained assertion — the exit-code, error-text, and cleanup checks are the criterion's proof. Exception: none.
- Do NOT write or edit any other test. A case that cannot go green under correct code is a mismatch: return it with evidence.
- If the brief conflicts with live code (e.g., the CLI flag names differ), return a mismatch naming the conflict, the evidence, and the smallest correction — exception is a revised brief from A.

## 6. Ordered steps

1. Read the file and `playback-probe.mjs`'s `cli()` to confirm the flag names and failure path. (criterion 2)
2. Rewrite test 1 per §4; delete `PROOF_PATH`; update the header comment. (criteria 2, 3)
3. Install deps once if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. (criterion 1)
4. Run `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` until green; paste the final output. (criterion 1)
5. Commit with message naming the change and a final trailer: `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts rewrite per plan D4: one CLI probe launch proves missing-binary failure (leaf done-criterion 3)`

Advisory size: 1 file, under 15 turns.

## 7. Commands

- Deps (once, only if needed): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Targeted test: `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`

Run nothing else — no `akrogon verify`, no `akrogon run-check`, no other test files. `CHROME_PATH`/`CDP_BROWSER_BINARY` must be unset in your environment.

## 8. Done-when, evidence and report

Green `bun test` output pasted, the commit hash returned, all five criteria met. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
