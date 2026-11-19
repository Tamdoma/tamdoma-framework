# Intake: consumer-repo-runs

## Scope

Destination repo framework. framework:update and framework:verify work inside a consumer repo: a root-level site with its own wrangler updates, and finding-records tests do not read the consumer origin as the framework base. Grouped by A under full autopilot (split by root mechanism, signpost 7a). Seeds #690 #692.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#690
- GitHub: Tamdoma/tamdoma-framework#692
- Operator: door t1xr 2026-11-18T17:46:05Z, message below

## Source: operator door t1xr 2026-11-18T17:46:05Z

chart all, full autopilot. Don't chart these ones, we'll chart them manually: [Image #3]. These are very important, so we have to go through those together later because I want to be involved in this process. These are the ones that are for fixing the information architecture and wireframing process that we built just recently, yesterday, and in the last seven days.

[Image #3, transcribed by A:]
Framework issues filed today:
- #694: IA v4 output drops the Page Summary and Template Registry, and page-plan.yaml has no TYPE or pageType.
- #696: page keywords keep "near me", hubs get no wider area, and geo service pages have no keyword rule.
- #697: the region is picked by volume alone, and regions that name an office city are refused.
- #703: no service-in-geo-area or commercial pages are planned, and the added ones fail the page plan check.
- #704: the page plan check refuses a homepage that is also the main office's landing page.
- #707: titles and H1s ignore the IA keyword (filed just now).

Context: the operator was answering A's offer "Do you want me to chart #685 to #704? Reply `chart all`, or name the issues to start with. Add `autopilot` if I should run it without asking."

## Source: Tamdoma/tamdoma-framework#690

# finding-records.test.ts fails in a consumer whose origin is its own repo: baseKinds() reads `git merge-base HEAD origin/main`, which resolves to a consumer commit without verify-network.ts

Source: Tamdoma/tamdoma-framework#690
URL: https://github.com/Tamdoma/tamdoma-framework/issues/690

Origin repo: MDConsultingNY/drc360

Unverified intake.

## Observation

`bun run framework:verify` in a consumer repo failed `test:satellite-content` twice in a row. `finding-records.test.ts` ran `git show 89c8833ae:.claude/skills/write-satellite-content/scripts/verify-network.ts`, and that path doesn't exist in that commit. `89c8833ae` is the consumer's own `origin/main` head ("Replace GTM container with GTM-5TLHQB6T"), from a client repo that holds only `landing-pages/`. The `write-satellite-content` `content-finalize` route runs `framework:verify`, so the failure left the finalize log as residue (`framework:verify passing (exit 1 in two full runs)`), and the operator had to accept it to move the phase on.

## Location

`.claude/skills/write-satellite-content/test/finding-records.test.ts`, `baseKinds()` (lines 82-96), run through `test:satellite-content` inside `framework:verify` from a consumer checkout.

## Reproduction

1. In a consumer repo, set `origin` to the consumer's own GitHub repo, as `/admin-factory-update` sets up: framework updates come from the pull-only `tamdomasource` remote. Merge in that repo's `main`.
2. Leave `AKROGON_BASE` unset.
3. Run `bun run framework:verify` (or `test:satellite-content`).
4. `baseKinds()` resolves `git merge-base HEAD origin/main` to a consumer commit, and `git show <rev>:<VERIFY_REL>` fails.

Frequency: every run in this setup.

## Expected behavior

The test should resolve the framework base in a consumer, for example from `tamdomasource/release` or the installed release, or skip the base-table comparison when no framework base is reachable. It shouldn't assume `origin` is the framework.

## Urgency

Low to medium. It doesn't affect content, but it keeps `framework:verify` red in consumer repos, and the content-finalize route turns that into residue that needs an operator acceptance on every network. The workaround is to accept the residue, or to run with `AKROGON_BASE` set to a framework commit.

## Suspected cause

When `AKROGON_BASE` is unset, `baseKinds()` falls back to `git merge-base HEAD origin/main`. In a consumer repo, `origin` is the consumer's own repo, as the getting-started flow and `admin-factory-update` set it up, with the framework on `tamdomasource`. So the merge base is a consumer commit that has neither `scripts/verify-network.ts` nor `scripts/finding-records.ts`. The test assumes it runs in the framework repo, where `origin/main` is the framework's main branch.
Whose view: agent, with the finalize worker's log.
Files read: `.claude/skills/write-satellite-content/test/finding-records.test.ts` (lines 76-96), `.claude/docs/getting-started.md` (lines 20 and 95, `origin` and `tamdomasource`) in the consumer checkout at framework release 9c8aae0f4eb315335b450774c6af05394271887b. These are installed consumer copies, not the destination source.
Not inspected: whether other tests in `framework:verify` use the same `origin/main` fallback.
Related reports: Tamdoma/tamdoma-framework#618 (closed) is the same class: a framework test that fails in every consumer repo, there because release-strip reads a stripped workflow file. The mechanism is different. #633 (open) covers `framework:verify` memory pressure and timeouts on consumer machines, which also showed up in these runs but is a separate cause. Searched: repo Tamdoma/tamdoma-framework, queries "finding-records git show", "merge-base origin/main", "finding-records test", "origin/main consumer test", state all, limit 5, plus the filing account's reports since 2026-11-16.

## Source: Tamdoma/tamdoma-framework#692

# framework:update exits 1 on a root-level site that already lists wrangler: 'dep.wrangler newly claimed consumer name' names no way out; setting the root value to 4.54.0 clears it but leaves @astrojs/cloudflare's peer range unmet

Source: Tamdoma/tamdoma-framework#692
URL: https://github.com/Tamdoma/tamdoma-framework/issues/692

Origin repo: Tamdoma/flexadur

Unverified intake.

## Observation

`bun run framework:update` on a consumer whose Astro site lives at the repo root stopped with exit 1 and wrote nothing:

```
$ bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts
refusal: package.json dep.wrangler newly claimed consumer name
refusal: package.json dep.wrangler newly claimed consumer name
error: script "framework:update" exited with code 1
```

- Installed release: 281a0cd640b9df8510d4ef00a27d11b9dab2c395. Its `package.json` does not list `wrangler`.
- Incoming release: 3fb0adb2f (`release: main 72abc1ff8d5b30cdae4d7e102cf7adc85553251a`). Its `package.json` has `devDependencies.wrangler: "4.54.0"`.
- Consumer root `package.json` had `devDependencies.wrangler: "^4.105.0"` (4.154.0 installed), added by the site itself in June 2026, with `@astrojs/cloudflare: "14.3.3"`.
- The refusal line is printed twice and names no route out. The installed `test/root-package-conflict.fixtures.ts` expects exit 1 with `--overwrite` too, so the skill's documented stopped-run path (seed the diff, rerun with `--overwrite`) does not apply.
- The incoming `root-files.ts` replaces the message with `ownedNameReason` ("move the site's own dependencies into the site folder's own package.json, or set the root value to the release value"), but the run is executed by the installed updater, so a consumer on the older release never sees that text.

Local fix that worked (verified on the consumer):

1. Set root `devDependencies.wrangler` to `"4.54.0"`, `bun install`, commit.
2. Rerun `bun run framework:update` → `Updated to de04f633b8afa73724b6fbb2219b18f95ca6cb76 (19301 files).`

Checked after step 1 and again after step 2: `npx astro build` completes, `node_modules/.bin/wrangler deploy --dry-run` completes, the site's tests and `astro check` pass.

Side effects of the fix seen on the consumer:

- `@astrojs/cloudflare@14.3.3` declares `peerDependencies.wrangler: "^4.125.0"`; the root now holds 4.54.0. The build still works because `@cloudflare/vite-plugin` carries its own nested wrangler.
- `wrangler deploy --dry-run` at 4.54.0 warns on the adapter-generated config: `Unexpected fields found in top-level field: "exports","connect","ai_search_namespaces","ai_search","agent_memory","artifacts","flagship","vpc_networks","previews"` and `Unexpected fields found in dev field: "generate_types"`.

## Location

`.claude/skills/admin-factory-update/scripts/root-files.ts`, `planPackage`, branch `hPresent && !iPresent && nPresent && !deepEqual(hVal, nVal)` (line 391-393 in the installed release). Command: `bun run framework:update`.

## Reproduction

Consumer on release 281a0cd6 with a root-level site and any `wrangler` spec other than `4.54.0` in the root `package.json`; run `bun run framework:update` against a release that lists `wrangler`. Happened on the first run; `--check` was not tried before the fix.

## Expected behavior

Not provided. The reporter expected either the update to complete or a stop that says how to continue.

## Urgency

Blocks every framework update for root-level sites that already list wrangler until the root value is hand-edited. Workaround above works. The remaining cost is a site running its Cloudflare adapter against a wrangler below the adapter's peer range, and a production deploy through wrangler 4.54.0 that has only been dry-run so far.

## Suspected cause

Supported hypothesis: the fix for #590 made the release declare `wrangler` 4.54.0 at the repo root, and the updater treats a consumer value at a newly release-declared dependency name as a hard refusal. A site that lives at the repo root shares that one `package.json`, so the framework's deploy pin (recordings under `dev-cf-pages-deploy/data/recordings/wrangler-4.54.0`) and the site's adapter requirement (`^4.125.0`) compete for the same key. The route "move the site's own dependencies into the site folder" does not exist for a root-level site without relocating the site.

Whose view: agent.

Files read: installed and incoming `.claude/skills/admin-factory-update/scripts/root-files.ts`, installed `test/root-package-conflict.fixtures.ts`, incoming `test/project-wrangler.fixtures.ts`, incoming `.claude/skills/_shared/libraries/wrangler-bin.ts`, incoming `dev-cf-pages-deploy/data/wrangler-version.txt` (4.54.0) and `dev-cf-workers-deploy/data/wrangler-version.txt` (4.143.1), incoming and consumer root `package.json`, `node_modules/@astrojs/cloudflare/package.json`. These are the consumer's installed copy and the fetched `tamdomasource/release` tree, not the framework's main branch.

Not inspected or would disprove: whether `dev-cf-workers-deploy` (pin 4.143.1, resolved at `<projectRoot>/node_modules/.bin/wrangler`) reports a version mismatch for a root-level site now that the root holds 4.54.0, which was not run. A real (non-dry-run) deploy at 4.54.0 was not run. Whether root-level sites are still a supported layout was not checked.

Related reports: Tamdoma/tamdoma-framework#590 (closed; its fix introduced the root wrangler pin), Tamdoma/tamdoma-framework#565 (closed; same updater refusing a root-level site's dependency versions under the markerless rule). Searched Tamdoma/tamdoma-framework, states all: author @me created>=2026-11-16 limit 20; "wrangler root package.json" limit 8; "newly claimed consumer name" limit 5; "factory update refusal dep" limit 5.

## Agent findings

- #690 reproduces at HEAD in a scratch consumer with no framework objects: `finding-records.test.ts` fails on `git show` of a consumer commit; the schema gate falsely passes against a site-only `origin/HEAD` or exits 1 without one; `content-batch-schemas.test.ts` fails without `c660cdb05e` (slots B, C, D, E; forks/verify-history.md).
- #692 reproduces at HEAD: the root `wrangler: 4.54.0` from #590 is claimed under Q39, and a root site can satisfy neither the refusal's routes nor both deploy lanes' exact pins in one `node_modules` (slots B, C, D, E; forks/pages-wrangler-home.md).
