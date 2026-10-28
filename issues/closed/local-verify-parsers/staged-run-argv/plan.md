# Plan: staged-run-argv

## Decisions

- **D1 — Spaced runner path via symlinked checkout.** A module-level `spacedHolder` is created with `fs.mkdtempSync(path.join(os.tmpdir(), 'spaced checkout '))` (the space sits in the directory name), `sourceRoot` is symlinked into it as `checkout`, and `spacedRunner = path.join(spacedHolder, 'checkout', path.relative(sourceRoot, stageRunner))`. `spacedHolder` is seeded into `cleanupPaths` so the file's existing `afterAll` removes it. Answers the design's open point: symlink, not copy — a copied runner would break the moment `run-verify-stages.ts` gains a relative import, and `fs.rmSync` on the holder removes only the symlink, never real files. Verified live: `bun "<spaced>/run-verify-stages.ts" -- ...` ran both stages green through the symlink.
- **D2 — The three staged-run cases launch the runner as argv; the `verify` script key is deleted from each fixture.** `spawnSync('bun', [spacedRunner, '--', 'bun', 'run', 'cheap', '--', 'bun', 'run', 'core'], { cwd: root })` replaces `spawnSync('bun', ['run', 'verify'], ...)`. No shell sees the path, so no space-split is reachable — same no-shell launch the runner itself uses for stages (`spawn(argv[0], argv.slice(1))`). All existing exit-code, output-line and marker-file assertions are kept verbatim; `cwd: root` is what makes the `core-ran.txt`/`core-a.txt`/`core-b.txt` markers land in the fixture root.
- **D3 — `stageRunner` stays for the "no stage groups" case.** That test spawns `bun [stageRunner]` directly, never interpolated into a script string, so it is out of the defect's shape and untouched. `spacedRunner` is derived from `stageRunner`, not a second literal, so a runner move breaks loudly rather than silently diverging.
- **D4 — One shared `spacedRunner` for all three cases.** Module-level, created once per file run; the cases need the same invariant and independent holders would triple the tmpdir count for no isolation gain.

## Read-first

- `.claude/hooks/tests/verify-aliases.test.ts` — the three staged-run fixtures, `fixtureRoot`, `cleanupPaths`, `stageRunner`.
- `.claude/hooks/scripts/run-verify-stages.ts` — argv-group parser (`--` separators, last token names the stage), no-shell `spawn`, self-contained (no imports).
- `package.json` — `hooks:selftest` owns this file's suite entry (`bun test --isolate --parallel=8 ./.claude/hooks/tests`).
- `.claude/hooks/AREA.md` — `bun test` runs from repo root; `bunfig.toml` preload sandboxes `.spec/`.
- `learnings/LESSONS.md` + `learnings/history/2026-10-24-test-change-trailer-single-line.md` — `Test-Change:` trailer must be one line per cited path.

## Checklist

Wave 1 — one unit (serial-solo: every wave holds exactly one unit, so A implements directly, no workers):

- `verify-aliases.test.ts` staged-run fixtures — owns `.claude/hooks/tests/verify-aliases.test.ts`; shared test resource: temp dirs under `os.tmpdir()` (per-case `fixtureRoot`, shared `spacedHolder`); depends on nothing.

Docs: no agent or human doc is affected — the change is confined to one test file.

## Criterion proof

**Criterion:** with `run-verify-stages.ts` reached through a directory whose path contains a space, the three staged-run cases give their current exit codes, marker files and stage reports.

- **Observation:** `spawnSync` exit status plus stdout/stderr stage lines and marker files, inside `bun test` at the fixture boundary — the real boundary is bun's package-script shell, which is exactly where the unquoted path split.
- **State before → after:** before, `verify` = `` `bun ${stageRunner} -- ...` `` splits at the space under `bun run` (`error: Module not found "/var/tmp/.../spaced"`); after, the runner path travels as one argv element and the three cases pass unchanged assertions.
- **Product failure caught:** consumer checkouts whose path contains a space (#425) — `hooks:verify` red there with Module not found.
- **Proof command:** `akrogon run-check --name verify-aliases-final -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/verify-aliases.test.ts` — runner exists at AKROGON_BASE; size: seconds (~0.3s file run). Rerun trigger: any edit to this file or `run-verify-stages.ts`; not a model or outside stage.
- **Test:** the three existing staged-run cases in `.claude/hooks/tests/verify-aliases.test.ts`, modified per D1–D3.

## Condition checks (decision × criterion conditions)

- **Condition: the runner must actually be reached through a space-containing path.** A helper that stops producing a space (e.g. tmpdir naming change) would silently un-test the criterion. Decision: D1/D4. Case: `expect(spacedRunner, 'runner is reached through a directory path containing a space').toContain(' ')` inside each of the three tests — fails in the same process where the launch happens. Red evidence: same launch, script-string variant, produced `Module not found "/var/tmp/akr-1000/6855/742b6e31/run-0D57Gw/spaced"` (check `staged-run-red: 1`, `implementation/check-staged-run-red-1793144861045-4091075.log`).
- **Condition: launch must be argv, not a script string.** Decision: D2. Case: the `verify` keys are deleted, so any regression to script-string launch cannot reach the runner through this file's fixtures; a returned script-string + spaced path is the demonstrated red above.
- **Condition: marker files and stage reports keep their current meanings.** Decision: D2 (`cwd: root` preserved). Case: the untouched `core-ran.txt` / `core-a.txt` / `core-b.txt` `existsSync` assertions and `verify-stage ... wall_time=\S+s exit_code=N` regexes — covered by the green run, no new case needed.

## Verification

- Red (recorded): `check staged-run-red: 1` — three staged cases fail under script-string launch through the spaced path; log shows `Module not found`.
- Green: `check verify-aliases-final: 0` — 28/28 pass in the full file run (`implementation/check-verify-aliases-final-1793144887150-4118777.log`).
- Commit: `test(verify-aliases): staged-run fixtures launch the runner as argv through a spaced path` with trailer `Test-Change: .claude/hooks/tests/verify-aliases.test.ts` (single line per the trailer lesson).

## Notes for review

- Brief and design agree; no conflicts.
- The standing-design's "fails before the change" is demonstrated at the defect's real layer: the same spaced runner path fails via the script-string launch form and passes via argv, both inside this leaf's own test file.
