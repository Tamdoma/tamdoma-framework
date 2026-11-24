# root-install merged notes (2026-11-24)

## Q1 options
- (a) root `bunfig.toml` `[install] auto = "disable"` (A,B,C). Reason: the hang has three steps, no `node_modules`, Bun silently loads packages from its global cache, sharp's native binary does not load from that layout so its wasm build runs and never returns; (a) removes step two for every package (B). One line in a framework-owned file the release ships (A,B,C); the repo already writes the same setting in `fixture-install/index.mjs` and `video-intake-optimizer.test.ts` (B,C). No hook (B).
  - With the line, the Skill and Agent hooks (settings `onFailure: block`) cannot load `js-yaml` and stop a walk at its first dispatch, before any work, while the Bash hook stays open so the install can run (B,C). A's note that guards fail open was wrong for these two.
  - Limit: Bun reads `bunfig.toml` from the working directory only; a process started in another folder is not covered. The reported case starts at the root (B,C).
  - Limit: Bun's error names the package, not the command (B,C).
- (e) also move the updater's existing `needsInstall`/`runInstall` block above its "Already at X, nothing to do." exit, so `framework:update` on a fresh clone at the current release installs, as `.claude/docs/commands.md` already says it does (B; signpost 1a). Two lines move.
- (b) walk-start check: rejected; no script every walk starts through (`admin-activate-workspace` is prose, `enter-blueprint.ts` is skipped on resume), the "older than bun.lock" half false-positives after its own fix (B probe) (A,B,C).
- (c) sharp guard: rejected; twelve or more product importers, one package of a class (A,B,C).
- (d) record only: rejected; the hang is reproduced (B).

## Evidence
- B probe, Bun 1.4.5, sharp 0.35.4, scratch folder, 2026-11-24: no `node_modules`, no setting: sharp loads, `sharp.versions` lists `emscripten`, the 96 px SVG-to-PNG call favicon-assign makes does not return in 60 s (exit 124, twice). With the setting: `error: Cannot find package 'sharp'` at once.
- C probe, Bun 1.4.5, 2026-11-24: with the setting and no `node_modules`, a root-cwd import of sharp exits 1 in under 50 ms; from a subfolder cwd it loads from the cache; `bun install --lockfile-only --ignore-scripts` and `--frozen-lockfile` still exit 0 under the setting (the updater's `buildStagedLock` copies `bunfig.toml` into its staging folder).
- B probe on a `git archive` copy of HEAD without `node_modules`: three of four hook entries exit 1 with `Cannot find package 'js-yaml'`.
- Bun docs (bun-types 1.3.14) auto-install.mdx and bunfig.mdx `install.auto` (A,B,C); sharp install page: wasm "use in single-threaded environments is unsupported" (B).
- `bunfig.toml` is not in `SHARED_ROOT_PATHS` and ships in origin/release (A,C).

## Pitfalls
- Write/Edit hook has no `onFailure: block`; in an uninstalled checkout writes are unchecked until the install, while Skill and Agent dispatch is blocked (B). Today the same hooks run off the global cache.
- Processes launched with another working directory are not covered (B: 77 of 173 bun spawn sites inherit cwd, rest unclassified; C: audit). 
- A test that copies the repo to a temp root and relies on auto-install: the merge suite runs with the line (B).
- A consumer that edited `bunfig.toml` meets the updater's local-edit stop once (B,C).

## Differ
- None on the pick. B adds (e).
