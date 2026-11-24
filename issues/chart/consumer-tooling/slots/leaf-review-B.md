# Leaf review, slot B: consumer-tooling

Draft tree read on 2026-11-24 against code at HEAD cd021adb3d. Probes ran in the session scratch folder on Bun 1.4.5. No `.env` read, no VPS or Cloudflare call, no tracked file changed. Seven defects. None blocks a leaf. W3 and N1 change a done-criterion.

## Cross-leaf check (wrangler-self-install against no-auto-install)

none. The two leaves stay independent in either merge order.

- `admin-factory-update/test/project-wrangler.fixtures.ts`: the consumer gets a root install twice before criterion 4a runs, once from the seed `bun install` and once from the applied update. The probe script's package imports resolve from that `node_modules` with `auto = "disable"` in the consumer's `bunfig.toml`.
- Probe: `bun install` and a frozen install run under the setting, so the self-install's child process is not affected.
- Probe: a script that sits in an installed folder still resolves its packages when the working directory is another folder that holds the setting and no `node_modules`. Fixtures that run this repository's scripts against a temp consumer are not affected.
- `run-factory-update.ts`, `root-files.ts` and `release-build.ts` import only Node built-ins, so `publishFixtureRelease` and the updater run in an uninstalled clone.

This also answers the no-auto-install design's `Open for the plan:` item. Two fixtures in that folder run code inside a consumer: `bun-pin-drop.fixtures.ts` (the updater's `--check`, built-ins only) and `project-wrangler.fixtures.ts` criterion 4a (installed consumer). Outside that folder, `workflow/scripts/lib/satellite-replay-consumer.ts` `createReplayConsumer` runs `bun install --frozen-lockfile` in its consumer, and the two hooks tests that plant a `bunfig.toml` write their own `[test]` text. I found no harness that depends on auto-install. I did not read every test.

## list-crawl

L1. Wrong claim in the design, `## Leaf architecture`, "Consumers of changed state": it lists "`loadLatestManifest` callers" among readers that take a run by explicit id.

- `integrations/seo-spider/shared.ts` `loadLatestManifest(siteSlug)` reads `latest.json` and follows it. It takes no run id.
- It matters for the leaf's main property. These callers are the readers the pointer rule protects, because they can never see a list run.
- Smallest fix: move `loadLatestManifest` callers to their own sentence, "follow `latest.json`, so they never see a list run".

Nothing else. The owned surfaces cover every place that lists `pull` flags (`README.md`, `commands/pull.ts`). No reader outside the integration checks manifest keys strictly (`test-audit-technical-seo/scripts/check-ingest-input-completeness.ts` reads `export_tier` only). `commands/resolve.ts` passes named fields and no list.

## wrangler-self-install

W1. Wrong claim in the brief, What 4: "the one existing reader of `data/wrangler-version.txt`".

- Two module-private readers exist, both named `requiredWranglerVersion`: `dev-cf-pages-deploy/scripts/deploy-core.ts` and `scripts/shutdown-core.ts`. Neither is exported.
- Smallest fix: the brief says "through `deploy-core.ts`'s reader, exported". Under signpost 3a the second copy should import it too, which puts `scripts/shutdown-core.ts` in the owned surfaces. The design leaves that open, and one line settles it.

W2. Owned surface that does not exist: "the pages skill's preflight doc text that names the manual install".

- No markdown file in `dev-cf-pages-deploy` holds `frozen-lockfile`. `kit/quickref.md` lists the two halt codes by name only. The command text lives in `wrangler-runner.ts` and the tests.
- Smallest fix: drop the item.

W3. Criterion 3's proof joins two things that cannot meet: "the existing preflight halt tests ... plus the installer parameter showing zero calls".

- The existing tests reach `assertWranglerVersion` through `runPerSiteDeploy` and `runPreflight(run, requiredWranglerVersion)`. That path passes no installer, so those tests cannot observe a call count.
- Smallest fix: the criterion says "one direct call of `assertWranglerVersion` with a recording installer, on the fixture tool folder, shows zero calls". The existing tests keep only their updated message assertions.

W4. The installer's environment is a guess, and the probe behind it has no proof record.

- The brief and binding decision 1 fix the binary (`process.execPath`) but not the environment. The design's "Environment" line cites my PATH-only probe. `readiness.yaml` does not record it.
- The two existing installers differ from PATH-only: `run-factory-update.ts` `runInstall` inherits the process environment, and the replay passes `consumer.env`. A PATH-only install drops proxy and registry variables.
- Smallest fix: the design says the installer inherits the process environment, as `runInstall` does. Or the PATH-only probe gets a readiness record and the brief states it.

W5. A consumer of the changed state is missing from the design: the replay harness.

- `workflow/scripts/run-satellite-update-replay.ts`: it installs the real tool folder in a consumer copy, then `installOfflineCloudflare` puts a stub at `<tool root>/node_modules/.bin/wrangler`. This is the one tool folder that holds both a `package.json` and a stub, so binding decision 2's guard does not cover it.
- Today the stub answers `--version` with 4.54.0 (`dev-cf-pages-deploy/test/offline-cloudflare/index.ts`, header), so the probe is `ok` and nothing installs. If the stub ever fails its probe, the self-install removes it and installs the real wrangler under a harness that then deploys.
- Smallest fix: one line in "Consumers of changed state" naming the harness and the condition (the stub's probe must stay `ok`). No code.

Criterion 4 can be met inside the owned test file. `test/_helpers/network-fixture.ts` always plants the stub, and the test can remove it after the fixture is built. If the plan wants a fixture option instead, the helper file joins the owned surfaces.

## no-auto-install

N1. Criterion 3 claims repository health outside the leaf, and it does not cover the risk the design names.

- "The existing test suites run by `framework:verify:cheap` pass" spans more than twenty scripts the leaf does not own. It is also the destination's own blocking check (`issues/config.yaml` `checks.cheap`, `merge_covers`), so the criterion repeats the gate.
- The suites that build consumer copies are not in it. `test:factory-update` runs in `framework:verify:rest-b` (`package.json`).
- The property itself is small. Probe: a `bunfig.toml` with `[test] preload` and `[install] auto = "disable"` ran `bun test` with the preload loaded, 1 pass.
- Smallest fix: criterion 3 says "one existing test file that depends on the preload passes with the new `bunfig.toml`", and the plan names the file. The cross-leaf section above closes the open item on consumer copies.

N2. Unverified host behaviour stated as fact in the design, "Consumers of changed state": "hooks (`.claude/settings.json` commands run from the root)".

- Nothing in the repository fixes a hook's working directory. The commands only make the script path absolute through `$CLAUDE_PROJECT_DIR`. Tier: model-knowledge only, a hook runs in the session's current directory.
- If a session sits in a subfolder, Bun does not read the root `bunfig.toml`, and in an uninstalled checkout the hooks load from the cache as they do today. Decision 2 then has no effect for that session. The result is benign.
- Smallest fix: the sentence becomes "hooks, when the session's working directory is the root", under the recorded limit that already covers subfolders.
