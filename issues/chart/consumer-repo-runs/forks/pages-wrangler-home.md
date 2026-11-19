# Pages wrangler out of the root (#692)

## Question

1. Where does the pages deploy's wrangler 4.54.0 live?
   - 1a (recommended) In a framework-owned tool folder `.claude/tools/pages-wrangler/` with its own `package.json` (`wrangler: 4.54.0` exact) and `bun.lock`. The root `package.json` drops `wrangler`. One helper in `wrangler-bin.ts` gives the pages root, used by the pages runner, pages preflight and the pages replay stage; `TAMDOMA_WRANGLER_ROOT` still overrides; the workers lane is unchanged.
   - 1b Pages uses the site project's own wrangler.
   - 1c Same tool folder inside `.claude/skills/dev-cf-pages-deploy/`.
   - 1d One wrangler version for both lanes (4.143.1) and re-record pages.
2. How does the tool folder get installed?
   - 2a (recommended) Pages preflight: a missing binary halts `WRANGLER_NOT_INSTALLED` and a version mismatch halts `WRANGLER_VERSION_MISMATCH`, both naming `bun install --frozen-lockfile --cwd .claude/tools/pages-wrangler`. Works with any installed updater, old ones included. No updater change.
   - 2b Also add a tool-folder install to the updater's install step.
   - 2c A root `postinstall` script.
3. What happens to a consumer that already set root `wrangler` to 4.54.0 as the workaround?
   - 3a (recommended) The update removes `dep.wrangler` (HEAD equals installed, incoming lacks it), shown by `--check` as `removed=dep.wrangler`. No automatic restore, since the site's own spec cannot be derived. `admin-factory-update/SKILL.md` names the recovery once for any removed root dependency the site itself uses: restore the site's own spec from the commit before the update, then `bun install`.
   - 3b Rely on the `removed=` list and workers' existing halt text only.
   - 3c The updater keeps a dropped name when another root dependency lists it as a peer.

### Carries

- Operator Q39 (issues/closed/update-ownership/root-files/design.md, "Q39 A"): every name in the installed or incoming release root manifest is framework-owned.
- root-dependency-ownership Taken 1a (A's, 2026-11-05): refusal text names the routes; accepted cost "a consumer with a root site must move it or move to the release versions".
- pinned-toolchain (#590): pages resolves a project-local wrangler, never PATH; nine pages recordings keyed to 4.54.0.
- Signposts 2a, 5a, 7a; hard limits (no live deploys, no paid calls).

## Findings

Exchange: slots/map-{A,B,C,D,E}.md, slots/map-merged.md, slots/rebuttal-{B,C,D,E}.md.

- Reproduced at HEAD: `planSharedRoot` refuses `dep.wrangler` exit 1 with and without overwrite for a root site with `^4.105.0` (B,C,D,E). Root 4.54.0 makes `dev-cf-workers-deploy` halt `WRANGLER_VERSION_MISMATCH: expected 4.143.1, got 4.54.0` (C reproduced). Pages 4.54.0 at the repo root and workers 4.143.1 at the project root cannot both pass in one `node_modules` (A,B,C,D,E).
- Both the old `281a0cd6` planner and HEAD's planner pass a root site's `^4.105.0` untouched when installed and incoming both lack `wrangler` (B, reproduced), so dropping the root name unblocks the first update for every cohort (B,C,D,E).
- npm alias at the root rejected: bun links `node_modules/.bin/wrangler` to the alias (D, scratch proof `alias/`).
- `skills:scan` (`scan-skill-shape.ts` `findMarkdownFiles`) walks every `.md` under `.claude/skills/` with no `node_modules` skip, so a tool folder there would feed npm READMEs to the scanner; `tsc -p tsconfig.skills.json` stays exit 0 with the folder at `.claude/tools/pages-wrangler` (C, 2026-11-18).
- `run-satellite-update-replay.ts:2583-2623` passes the copied consumer root straight to `wranglerBin` and `resolveWrangler`, so changing only `wranglerRoot()` misses the replay (B,C).
- The updater's `needsInstall` checks only the root lock and root `node_modules` (`run-factory-update.ts:631-641`), and `281a0cd6` cannot run a new install step at all (B,C,E).
- Removal of a workaround value: `planPackage` removes the key when HEAD equals installed and incoming lacks it, or exits 2 if HEAD was edited back first (`root-files.ts:404-430`) (B,C,D,E). `removed=` prints only in `--check` (`run-factory-update.ts:944-949`); a real run prints `Updated to ...` (A, checked). The site's spec is not derivable (B,D).
- Probe P1, 2026-11-18, A: scratch synthetic root site (`/tmp/claude-1000/.../scratchpad/wrangler-probe/site`, deleted after), root `devDependencies.wrangler: ^4.125.0`, tool folder `.claude/tools/pages-wrangler/package.json` with `wrangler: 4.54.0`. Commands: `bun install` at root (exit 0), `bun install` in the tool folder (exit 0, wrote `bun.lock`), `rm -rf node_modules && bun install --frozen-lockfile` in the tool folder (exit 0). `./node_modules/.bin/wrangler --version` printed 4.164.0, `.claude/tools/pages-wrangler/node_modules/.bin/wrangler --version` printed 4.54.0. Identity: local user, public npm registry, read-only, no credentials. Version: bun 1.4.4. Cleanup: scratch folder removed, absence checked with `ls`. Limits: does not prove a deploy, the recordings, the updater path or any scanner's behaviour on the folder.

## Taken

A's picks under full autopilot, 2026-11-18, not operator words: `1a 2a 3a`.

- 1a. Decided by signpost 2a (remove the fragile part, the shared root name) and Q39, which stays: the framework still owns every name it declares and declares one fewer. Pages keeps 4.54.0, so no recording changes and no paid call. Location outside `.claude/skills/` per C's scanner finding. Rejected 1b (site versions vary, recordings keyed to 4.54.0), 1c (skills:scan reads the folder's npm markdown), 1d (paid or live re-record without a grant, and a site's range still differs from an exact pin). No dissent.
- 2a. Decided by the updater delay (M7): only a preflight halt works for consumers whose installed updater predates the handoff, and it also covers a fresh clone and a later pin bump. Removing over adding: no second install path. Rejected 2b (adds a second install path that old updaters never run; the halt already covers it) and 2c (a root script name, the same collision class). Standing dissent: C would add a tool-folder install check to the updater.
- 3a. Decided by 5a: a named recovery, never a dead end, and no invented value. One general sentence where the operator's agent runs updates, not a wrangler-only rule. Rejected 3b (a removed-key list does not say what to restore; workers' halt fires only if that lane runs) and 3c (a guess at which names a site uses). No dissent after E's and B's rebuttals.

Binding avoidance mechanisms: the leaf's update fixtures cover both histories with synthetic names (pre-#590 root site with its own range updates exit 0 with its value untouched; workaround site sees `removed=dep.wrangler` in `--check`); the pages replay stage uses the same pages-root helper and never touches the site's binary (B); workers keeps `projectRoot` (E).

Correction 2026-11-18, A's, adopting the final-shape checks (slots/final-check-{B,C,D,E}.md), binding for 1a, 2a and 3a only:
- 1a: the pages-root helper takes an explicit repo root and returns `<root>/.claude/tools/pages-wrangler`; `TAMDOMA_WRANGLER_ROOT`, when set, is returned as-is (E). The update replay passes the copied consumer root to that helper for `prepareLiveWrangler`, `assertLiveWrangler`, the kill shim, `consumerBinDir` and the offline seam installer (`run-satellite-update-replay.ts` about 1201, 2425-2432, 2583-2623), and the replay consumer setup runs the tool-folder frozen install beside its root install (`lib/satellite-replay-consumer.ts` about 219) (B,C,E). The site's own `node_modules/.bin/wrangler` is never written by replay.
- 2a kept: no updater install step. #590's property "an updated consumer gains the pinned binary with no further step" is replaced by one named step: the first pages preflight after an update or a fresh clone halts with the install command, and the binary persists across later updates (the updater rebuilds only the root `node_modules`, `run-factory-update.ts` `runInstall`). `project-wrangler.fixtures.ts` is rewritten to that property: after update the preflight halts naming the command, the command runs, the tool binary reports 4.54.0 under a wrangler-free PATH and the site's binary is untouched (B,C,D). Standing dissent: D, and C earlier, would have the updater run `runInstall` for the tool folder.
- 3a: the recovery sentence says to restore the site's own version spec from the site's history before it was changed to the release's value, never from the commit just before the update, which may hold the workaround (B,C). B's request to simulate the manual restoration in a fixture is not taken: it would test git and bun, not framework code.

Correction 2026-11-18, A's, adopting the leaf review (slots/leaf-review-{B,C,D,E}.md), binding for 1a and 2a only:
- 1a: the helper is a pure `pagesWranglerRoot(root)` returning `<root>/.claude/tools/pages-wrangler`; the zero-argument `wranglerRoot()` returns `TAMDOMA_WRANGLER_ROOT` when set, else `pagesWranglerRoot(repoRoot())`. The update replay calls `pagesWranglerRoot(consumerRoot)`, so an inherited override never redirects its seam or kill shim (B,C). The tool-folder frozen install runs only in the update replay's materialize step, not in the shared replay-consumer constructor, whose other callers have no tool folder (B,C).
- 2a: `WRANGLER_NOT_INSTALLED` and the wrong-version `WRANGLER_VERSION_MISMATCH` name `bun install --frozen-lockfile --cwd <absolute tool folder probed>`, so the command works from any directory (D); the failed-probe branch keeps today's text (C).
