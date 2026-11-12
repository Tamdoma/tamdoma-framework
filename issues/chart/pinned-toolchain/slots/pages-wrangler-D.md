# Fork notes, pages-wrangler, slot D

Blind notes, 2026-11-12, HEAD 07d7438ba6. Scratch runs were in the session scratchpad and are deleted.

Change from my map: I no longer propose deleting the pages `data/wrangler-version.txt`. See Q3.

## Q1. Where the pages deploy gets wrangler

Pick: root devDependency `wrangler`, exact version, run from `<repo root>/node_modules/.bin/wrangler`. The path resolver, the missing-binary halt and the version assert become one shared function that takes a root, used by both the pages and the workers lane. The two runner bodies stay separate.
Reason: satellite sites have no `package.json`, so the repo root is the only project that can hold it. The updater already merges `devDependencies` into consumers. The workers lane's `assertWranglerVersion(expected, projectRoot)` already has the right shape, so pages takes that part instead of a second port.
Cost: 179 MB in every consumer's `node_modules` (113 MB is `workerd`), also for consumers that never deploy a network. The pages tests put a shim on PATH today, so they must place it at the resolved path under a temp root. That test change is most of the leaf.

Rejected:
- Keep PATH and document a global install. The shell's node selection still decides whether a deploy runs.
- `bunx wrangler@<version>`. It installs at deploy time and depends on a cache outside the repo.
- Merge the two runners fully. They differ in 89 lines of 105 and 162, and the difference is lane behavior, not resolution.

## Q2. Which version

Pick: keep 4.54.0 for the pages lane.
Reason: nine recorded cases are keyed to it, and moving needs real Cloudflare replies that no needs row grants.
Cost: two wrangler versions stay in the framework. After this fork the later move is one dependency line plus a recapture.

Rejected:
- 4.143.1 now. It would make a free fix wait on a token and a recapture, and it needs Node 22 or later.

## Q3. The one record, its check, the missing binary

Pick: `dev-cf-pages-deploy/data/wrangler-version.txt` stays the record of the version the lane is tested against. The preflight assert keeps reading it. Root `package.json` carries the same exact version only so the install delivers it. One framework test ties them by running the real `node_modules/.bin/wrangler --version` and comparing with the file.
Reason: the file is not only a pin. `cases.json` names it as `pin_file`, the shared `recording-replay` tooling takes a pin file path, and `stageLive` reads it. In a consumer, root `package.json` is a merged file, so it cannot say what the framework tested.
Missing binary: halt `WRANGLER_NOT_INSTALLED`, naming the path and `bun install --frozen-lockfile` at the repo root. `WRANGLER_VERSION_MISMATCH` only when wrangler ran and printed another version, or exited non-zero, with its stderr. This is the workers lane's behavior.
Cost: the version is written twice in the framework repo. The test above fails when they differ.

Rejected:
- Read the expected version from root `package.json` (my map position). It needs changes to the recording tooling and its tests, and it compares a consumer's install with the consumer's own manifest.
- `package.json` and `bun.lock` alone, no assert. A `node_modules` that is stale after a `git pull` then fails later on parsed output instead of at preflight.

## Evidence

- E1 primary, scratch install of `wrangler@4.54.0` with `--ignore-scripts` and a `trustedDependencies` list that names none of its dependencies, 2026-11-12: Bun printed "Blocked 3 postinstalls" (esbuild, workerd, sharp). `wrangler --version` printed 4.54.0 with `PATH=/usr/bin` and an empty environment. `wrangler deploy --dry-run` on an assets-only config exited 0. Size 179 MB, install 0.6 s from a warm cache.
- E2 primary, `node_modules/wrangler/package.json` in that install: `engines.node >=20.0.0`, shebang `#!/usr/bin/env node`. This machine: node 26.13.0 at `/usr/bin/node`.
- E3 primary, repo read, 2026-11-12: `data/recordings/wrangler-4.54.0/cases.json` has `pin_file` set to the pages version file. `_shared/scripts/recording-replay.test.ts` and `test/_helpers/wrangler-replay.ts` name it as `PAGES_PIN`. `run-satellite-update-replay.ts` reads it as `WRANGLER_VERSION_REL`.
- E4 primary, read only: the two framework consumers found on this machine (`clinique-la-roya`, `formspark-proof`) have no `wrangler` in root `package.json`.
- E5 vendor docs, https://bun.com/docs/pm/lifecycle, read 2026-11-12: a declared `trustedDependencies` replaces Bun's default allow list.
- Not run by me: any real Cloudflare call, the pages replay tests against a local binary, and the updater carrying the new dependency into a consumer.

## Pitfalls and what removes each

- Wrangler's dependencies never get their postinstall in this repo (E5). Removed by E1 for `--version` and an assets-only dry run, and by a leaf done-criterion: the same two commands pass after an updater-style install in a scratch consumer.
- The local wrangler still needs a `node` on PATH. A missing node exits non-zero. Removed by part of the option: that case halts with wrangler's stderr under the mismatch code and never claims the binary is missing. A mise node switch can no longer lose wrangler, only a machine with no node at all.
- A consumer that already has a different root `wrangler` hits the updater's refusal for a consumer value at a release-declared name. Removed by a probe before handoff: grep every framework consumer's root `package.json` (E4 covers two). Owner of any conflict: the operator.
- Built consumers get the binary only on their next update, and only if the install works. Removed by a leaf done-criterion: after an update in a scratch consumer, the pages preflight wrangler step passes with a PATH that has no wrangler. This does not depend on the bun-install fork, because wrangler needs no install script.
- `stageLive` must run the consumer copy's local binary, so the replay consumer needs wrangler installed. Removed by part of the option: `stageLive` calls the shared function with `ctx.consumer.root`.
- The halt split changes how a block is named. It adds no new block, but it belongs in N4 for the operator.

## Questions the fork does not ask

- Should a consumer that never deploys a network carry 179 MB of wrangler? The alternative is an optional install step, which brings back the gap this fork closes. My answer: yes, carry it.
- Who owns the later move to one version: this chart or deploy-lane? My answer: deploy-lane, since it already asks for a Cloudflare target (N7).
