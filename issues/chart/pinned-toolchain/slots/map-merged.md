# Opening map merged, chart pinned-toolchain

A merged slots/map-A.md, map-B.md, map-C.md, map-D.md on 2026-11-12. Tags name the slots whose own map states the line.

## Verified at HEAD 07d7438ba6

- #605 true: `run-factory-update.ts` `runInstall` runs `bun install --frozen-lockfile --ignore-scripts`; it runs when the staged `bun.lock` differs or `node_modules` is absent (`needsInstall`) (A,B,C,D). Reproduced in a scratch project: placeholder `bun.exe`, "Bun's postinstall script was not run" (A,D).
- `buildStagedLock`'s `--ignore-scripts` runs are `--lockfile-only` in a temp dir, not part of the defect, keep them (A,B,C,D).
- A later plain `bun install --frozen-lockfile` does not finish a package left unfinished ("no changes"); `--force` does (A, observed). Removing the `bun` dependency from the manifest prunes the package even under `--ignore-scripts`, after which `bun run` uses system bun (D, observed).
- Same flag skips `ffmpeg-static`'s `install` script, which downloads its binary, used by `_shared/scripts/video-intake-optimizer.ts` (A,C; D raised it as unverified). `ffprobe-static` has no lifecycle script and ships its binary, so its `trustedDependencies` entry does nothing (C; A confirmed `scripts: {test}` and `bin/linux/x64/ffprobe` present).
- No reason for `--ignore-scripts` in the real install is recorded; it was carried from the lockfile-only regeneration by 2054847267, and leaf-review-B U10 of framework-update-snapshot asked for lifecycle behavior to be specified (A,D).
- The bun pin's own retirement condition is met: 4ecbcc8d93 "Move to exact 1.4.3 when it ships"; the upstream stall repro passes on released bun 1.4.3 (A, observed, revision c6da4a4d) and 1.4.4 (A,C,D). Pin checks: `bun-runtime-pin.test.ts` revision prefix `620b50f6a`, `hooks/scripts/verify-bun-pin.ts` (canary suffix, in `framework:verify:cheap` as `bun:verify-pin`) (B,D).
- Hook commands in `.claude/settings.json` already run on PATH bun; the pin only covers `bun run` scripts (D).
- `engines.bun` (`>=1.3.4`) is enforced only by the updater (`root-files.ts` refuses when the running bun fails it); `bun run` ignores it (A observed, C,D).
- The updater re-executes the incoming release's runner, so a changed `runInstall` acts in the same update (D; B notes `runReleaseRunner` uses `process.execPath`).
- `planPackage` merges `devDependencies` and unions `trustedDependencies` into consumers, so a root wrangler devDependency reaches consumers through the updater (B,C,D).
- #590 true: pages `wrangler-runner.ts` `createWranglerRunner` and `assertWranglerVersion` spawn bare `wrangler` from PATH; a missing binary is reported as `WRANGLER_VERSION_MISMATCH`; pin 4.54.0 in `data/wrangler-version.txt`, read by `deploy-core.ts` and `shutdown-core.ts`; no root wrangler (A,B,C,D). This machine has no wrangler on PATH today, so a pages deploy would halt now (C,D).
- Second bare-PATH spawn: `.claude/workflow/scripts/run-satellite-update-replay.ts` `stageLive` probes `wrangler --version` (B,D). `recording-capture.ts` takes an explicit `--wrangler-bin` (B,D).
- Workers already resolves `<project_root>/node_modules/.bin/wrangler` and halts `WRANGLER_NOT_INSTALLED`; pin 4.143.1 in two files, also in the Astro and EmDash kit package files and `EMDASH_BASELINE` (A,B,C,D: six places, D).
- Pages recordings are keyed to 4.54.0 (`data/recordings/wrangler-4.54.0`, captured 2026-10-16) (C,D).
- Project-local wrangler runs without install scripts and with a minimal PATH (A observed 4.143.1). Wrangler 4.54.0 needs Node >= 20, 4.143.1 Node >= 22 (B, registry).

## Mechanism (A,B,C,D agree)

A pinned tool is declared in one place and placed on disk by another step that does not honor the declaration: the updater's only real install switches off the install scripts the release itself trusts, so trusted packages land unfinished and a later install does not finish them, and `bun run` puts the unfinished project bun ahead of the working system bun. Pages wrangler is declared only as a version text file that nothing installs, so the shell's PATH supplies it, and missing is reported as a wrong version.

## Positions

- bun pin: remove (A,C,D); exact 1.4.3 stable pin (B). Floor: raise `engines.bun` to `>=1.4.3` (A,C,D), C says it changes what blocks and goes to the operator.
- `--ignore-scripts` in `runInstall`: drop (A,B,C); keep unless ffmpeg is needed (D) — ffmpeg-static is used (A).
- Repair of already unfinished consumers: `--force` on the updater install (A); removal prunes bun (D); prove old-canary to new update (B).
- Pages wrangler: root exact devDependency resolved from the repo root (A,B,C,D). Shared resolver with workers (A, C R4 if it makes the leaf smaller); copy the pattern without merging the larger runner API (B).
- Version: keep 4.54.0 (A,B,D); unify on 4.143.1 with a recapture leaf (C).
- Version record: keep pin file and assert, split the halt (B,C); read expected from root `package.json`, delete the pages pin file (D); open (A).
- Split: updater install, bun pin, pages wrangler as independent leaves sharing `package.json`/`bun.lock` (A,B,C,D); C adds a recapture leaf under 4.143.1.

## Outside operations (free)

- `bun install` from the npm registry in scratch copies (A,B,C,D).
- `wrangler --version` from a project-local install (A done; B,C,D).
- Pages commands on 4.143.1 would need a Cloudflare token and a new needs row (A,C).
