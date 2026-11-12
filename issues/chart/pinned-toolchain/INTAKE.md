# Intake: pinned-toolchain

## Scope

A tool the framework pins (bun, wrangler) is installed by the project's own install path and found from the project, so `framework:update` leaves every `bun run <script>` working and a shell node change cannot halt a deploy.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#605
- GitHub: Tamdoma/tamdoma-framework#590
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#605

# framework:update leaves every `bun run` broken: the updater installs with --ignore-scripts, so the pinned bun devDependency never runs its postinstall (suspected)

Source: Tamdoma/tamdoma-framework#605
URL: https://github.com/Tamdoma/tamdoma-framework/issues/605

Origin repo: MDConsultingNY/my-aesthetic-doctor

Unverified intake.

## Observation

After `framework:update` to release d44697f320ba408c73a1d3c332e0833e9b4a8410, every `bun run <script>` in the consumer repo fails before the script starts:

```
Error: Bun's postinstall script was not run.

This occurs when using --ignore-scripts during installation, or when using a
package manager like pnpm that does not run postinstall scripts by default.

To fix this, run the postinstall script manually:
  cd node_modules/bun && node install.js
```

`bun run framework:update` itself fails the same way, so the updater can only be started directly with `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts`. The same state was present before this update (the prior release 8b4e0973 left it too). After the update, `node_modules/.bin/bun -> ../bun/bin/bun.exe` was again the unfinished package binary.

## Location

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:652` (`runInstall`)
- Root `package.json`: devDependency `"bun": "1.4.2-canary.20261008.1"`, `trustedDependencies: ["bun", "ffmpeg-static", "ffprobe-static"]`
- Any `bun run <script>` in a consumer repo

## Reproduction

1. In a consumer repo, run `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts`.
2. Run any `bun run <script>` (for example `bun run framework:update --check`).
3. It fails with the error above. Happens on every update.

Environment: Linux, system bun 1.4.3 (mise).

## Expected behavior

After an update, `bun run <script>` works without manual steps.

## Urgency

Every package script is broken after every update until fixed by hand. Workaround: `cd node_modules/bun && node install.js`. After that, `bun run framework:update --check` works.

## Suspected cause

`runInstall` runs `bun install --frozen-lockfile --ignore-scripts`. `--ignore-scripts` also skips scripts of packages listed in `trustedDependencies`. The root `package.json` pins `bun` as a devDependency, and `node_modules/bun/package.json` declares `"postinstall": "node install.js"`, which places the platform binary. With the script skipped, `bun run` puts `node_modules/.bin` first on PATH and resolves `bun` to the unfinished package binary instead of the system bun. Contributing condition: the `trustedDependencies` entry for `bun` shows the postinstall is meant to run, but the only install the updater performs skips it.

View: both (reporter saw the failure, agent read the code).

Files read: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (lines 640-665), `.claude/skills/admin-factory-update/scripts/root-files.ts` (package.json key merge, lockfile install at lines 744-745 also uses `--ignore-scripts`), `package.json`, `node_modules/bun/package.json`. These are the consumer's installed copies from the release snapshot, not the framework source repo.

Not inspected: whether a plain `bun install` (without `--ignore-scripts`) on a fresh clone gives a working `node_modules/.bin/bun`. Not checked on macOS. Would disprove: a release where `runInstall` skips scripts and `bun run` still works with the bun devDependency present.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all, author @me created since 2026-11-09 (limit 30), and keywords "ignore-scripts bun postinstall", "run-factory-update install", "bun devDependency canary" (limit 10). Nearby but different: #316 (package.json changed without regenerating bun.lock, closed).

## Source: Tamdoma/tamdoma-framework#590

# dev-cf-pages-deploy resolves wrangler from global PATH and pins 4.54.0, but wrangler is not a project dependency, so a node version change halts every site with WRANGLER_VERSION_MISMATCH

Source: Tamdoma/tamdoma-framework#590
URL: https://github.com/Tamdoma/tamdoma-framework/issues/590

Origin repo: MDConsultingNY/younger-you-aesthetics

Unverified intake.

## Observation

Network `younger-you-sacramento-2026-11`. After the mise-managed active node changed to 26.13.0 (wrangler was installed only under node 26.8.2), every site halted `WRANGLER_VERSION_MISMATCH` in `validation/preflight` with the message "mise ERROR wrangler is not provided by the active node@26.13.0 ...".

`assertWranglerVersion` spawns the bare command `wrangler --version` with `env: { PATH: process.env.PATH }` and compares the result with the version in `data/wrangler-version.txt` (`4.54.0`). A non-zero exit is reported as `WRANGLER_VERSION_MISMATCH` carrying the stderr. wrangler is not listed in the repo `package.json`, and no doctor or setup document inspected says how wrangler is supposed to be installed.

## Location

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (`assertWranglerVersion`, about line 96)
- `.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md` (line 84, "pinned Wrangler version")
- Repo `package.json` (no wrangler entry)

## Reproduction

1. Install wrangler 4.54.0 globally under one mise-managed node version.
2. Switch the active node to a version without wrangler.
3. Run a real satellite network deploy.

Seen on every site in the run. Frequency otherwise: Not provided.

## Expected behavior

Not provided. The skill documents no supported way to install or locate the pinned wrangler.

## Urgency

Blocks every real deploy while the active node lacks wrangler. Workaround: prepend `~/.local/share/mise/installs/node/26.8.2/bin` to PATH before running the deploy.

## Suspected cause

Agent view. The pinned binary is found only through the operator's global PATH, with no project-local install, so any change to the shell's node selection removes it. The failure also surfaces as a version mismatch although the binary is missing. Contributing: no documented installation step for wrangler.
Files read: `wrangler-runner.ts`, `data/wrangler-version.txt`, `preflight.md`, `SKILL.md`, root `package.json` (grep for wrangler), `.claude/docs` (grep for install guidance).
Not inspected: other dev-cf-* skills' wrangler resolution (`dev-cf-workers-deploy` pins a different version in recordings, 4.143.1), and any installer outside the repo. Would disprove: an install or doctor step elsewhere that provisions wrangler per project.
Related reports: Tamdoma/tamdoma-framework#185 (closed) concerns the same pin (4.54.0) but a different defect (`whoami --json` unsupported), so not covering. #562 (closed) mentions a wrong Node version for wrangler only as an incidental machine issue. Searched Tamdoma/tamdoma-framework, states all, limit 10, queries "WRANGLER_VERSION_MISMATCH" and "wrangler PATH", plus own reports from the last two days: no open report covers this.

## Agent findings

Opening map 2026-11-12 by A, B, C, D: slots/map-merged.md. Both reports verified at HEAD 07d7438ba6. #605 reproduced in a scratch project; the same flag also leaves `ffmpeg-static` without its binary; the bun pin's own retirement condition (released 1.4.3 with the stall fix) is met. #590 verified; the workers lane already resolves wrangler from the project.
