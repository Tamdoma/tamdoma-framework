# Intake: consumer-tooling

## Scope

A consumer's framework tools are installed or the run halts by name before work starts (no silent hang, no post-spend halt), and seo-spider ships list-mode crawls so a consumer's local edit no longer blocks framework:update.

Split at the session opening map (issues/chart/merge-suite-truth/slots/map-merged.md, 2026-11-23).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#799 (mirrored seed issues/seeds/799-seo-spider-pull-has-no-list-mode-a.md)
- GitHub: Tamdoma/tamdoma-framework#803 (mirrored seed issues/seeds/803-satellite-network-build-hung-33-min-with.md)
- Operator: 2026-11-23 /chart-issues in door t1xr

## Source: operator 2026-11-23 /chart-issues

I just pulled 67 issues. I need you to consolidate them, categorize them, and then chart them out. The slot B consultant will be Claude Fable 5.2 high effort, and slot C consultant will be AGY Neon high effort. Simplicity, clarity, and elegance. Where you can remove code and redundancies to fix the problem, do that rather than adding new code. Only add new code when necessary. Look at all of the issues from the system's perspective. Look at all of the reinforcing and balancing loops and then the stock and flow analysis. See where the actual problem is and fix it and make it that nothing else breaks. Look at the previous merges and see what the mistakes were. Do not create flaky tests and any other redundancies, just for the sake of solving the current problems fast. You are a systems thinker first.The consultants should be as well. Full autopilot mode, even the signposts.
## Source: Tamdoma/tamdoma-framework#799

# seo-spider pull has no list mode; a consumer's local --list <file> (Screaming Frog --crawl-list) edit blocks framework:update as dirty

Source: Tamdoma/tamdoma-framework#799
URL: https://github.com/Tamdoma/tamdoma-framework/issues/799

Origin repo: MDConsultingNY/face-med-store

Unverified intake.

## Observation

`bun run framework:update` (release updater from cddfcc1156e954a901704b54b426ae5b0a132941) stopped with:

```
refusal: integrations/seo-spider/README.md dirty
refusal: integrations/seo-spider/shared.ts dirty
```

The local edits add a `--list <file>` option to `seo-spider pull`. Neither the release commit nor `tamdomasource/main` has it (`grep -c crawl-list integrations/seo-spider/shared.ts` = 0 on both). Overwriting removes the option from the consumer.

What the option does:
- Crawls only the URLs in a local text file (one per line) with Screaming Frog `--crawl-list` instead of `--crawl <url>`.
- Uploads the file to the run folder `list\` on the VPS (shares one `uploadToRunFolder` helper with the approved-profile upload).
- `--url` still names the site folder.
- A list run does not move `latest.json`, so the latest full crawl stays the analysis input.
- Refused with `--skip-crawl`. A missing list file is an error.

The consumer used it on 2026-11-03 for two URL-list validation runs (an old-crawl URL list and 1,000 Search Console pages) and a 3-URL proof run.

## Location

`integrations/seo-spider/` (`shared.ts`, `commands/pull.ts`, `README.md`) and `integrations/tests/seo-spider-shared.test.ts`, run as `bun run integration seo-spider pull --url <site> --list <file>`.

## Reproduction

1. Have the diff below applied in a consumer.
2. Run `bun run framework:update`. It refuses the two dirty files.

## Expected behavior

The framework ships list-mode crawls, so `framework:update --overwrite` doesn't remove a feature the consumer uses.

## Urgency

Low. Blocks the framework update until the consumer chooses to overwrite and lose list mode. Workaround: overwrite now, re-apply the diff by hand when it is needed.

## Suspected cause

The feature was built locally in the consumer and never sent upstream. Whose view: agent. Files read: the local diff below, `integrations/seo-spider/shared.ts` at cddfcc11 and at `tamdomasource/main`. Not inspected: whether upstream has a different, planned way to crawl URL lists. Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "seo-spider list" and "crawl-list", limit 10, plus @me since 2026-11-19).

Full diff:

```diff
diff --git i/integrations/seo-spider/README.md w/integrations/seo-spider/README.md
index 164d2db17..414723b4f 100644
--- i/integrations/seo-spider/README.md
+++ w/integrations/seo-spider/README.md
@@ -35,6 +35,7 @@ Runs a crawl on the VPS and downloads the results to your local project. This is
 Options:
 - `--config <name>` — use a saved crawl profile (see [spider-config.md](docs/spider-config.md)). A name listed in `settings.approved_profiles` uploads the committed `profiles/<name>.seospiderconfig` into the run's `profile\` folder and binds `structured_data_extraction`; any other name resolves on the VPS as before.
 - `--export-tier <core|extended|full>` — control how much data to export (default: `full`)
+- `--list <file>` — crawl only the URLs in a local text file (one per line) in Screaming Frog list mode (`--crawl-list`). `--url` still names the site folder. A list run does not move `latest.json`, so the latest full spider crawl stays the analysis input. Cannot be combined with `--skip-crawl`.
 - `--skip-crawl <run-id>` — reuse a named prior run: download that run and write the manifest from its original `provenance.json`; a bare `--skip-crawl` or a missing remote run fails.
 
 ### `bun run integration seo-spider project --url <site>`
diff --git i/integrations/seo-spider/commands/pull.ts w/integrations/seo-spider/commands/pull.ts
index 0af47ddfd..3cbf9e107 100644
--- i/integrations/seo-spider/commands/pull.ts
+++ w/integrations/seo-spider/commands/pull.ts
@@ -18,7 +18,8 @@ const pull: IntegrationCommand = async (ctx) => {
     skipCrawl: typeof skipCrawlArg === 'string' ? skipCrawlArg : false,
     exportTier: resolveExportTier(ctx),
     config: typeof ctx.args.config === 'string' ? ctx.args.config.trim() : undefined,
-    authConfig: typeof ctx.args['auth-config'] === 'string' ? ctx.args['auth-config'].trim() : undefined
+    authConfig: typeof ctx.args['auth-config'] === 'string' ? ctx.args['auth-config'].trim() : undefined,
+    listFile: typeof ctx.args.list === 'string' ? ctx.args.list.trim() : undefined
   });
 
   return {
diff --git i/integrations/seo-spider/shared.ts w/integrations/seo-spider/shared.ts
index 90b982bb1..bcfb0aab6 100644
--- i/integrations/seo-spider/shared.ts
+++ w/integrations/seo-spider/shared.ts
@@ -99,6 +99,7 @@ interface CrawlExecutionOptions {
   exportTier?: ExportTier;
   config?: string;
   authConfig?: string;
+  listFile?: string;
 }
 
 interface BuildCommandOptions {
@@ -110,6 +111,7 @@ interface BuildCommandOptions {
   configName?: string;
   configPath?: string;
   authConfigName?: string;
+  listPath?: string;
 }
 
 interface DoctorStep {
@@ -588,8 +590,8 @@ export function buildScreamingFrogCommand(options: BuildCommandOptions): string
   const configDir = toRemoteWindowsPath(resolveRemoteSfConfigDir(options.settings.sfConfigDir, options.sshUser));
   const commandParts: string[] = [
     `& ${quoteForPowerShell(toRemoteWindowsPath(options.settings.sfCliPath))}`,
-    '--crawl',
-    quoteForPowerShell(options.url),
+    options.listPath ? '--crawl-list' : '--crawl',
+    quoteForPowerShell(options.listPath ?? options.url),
     '--headless',
     '--save-crawl',
     '--output-folder',
@@ -789,6 +791,7 @@ async function runRemoteCrawl(options: {
   configName?: string;
   configPath?: string;
   authConfigName?: string;
+  listPath?: string;
 }): Promise<void> {
   const remoteCrawlDir = joinRemoteWindowsPath(options.remoteRunRoot, 'crawl');
   const remoteConfigDir = toRemoteWindowsPath(
@@ -802,7 +805,8 @@ async function runRemoteCrawl(options: {
     exportTier: options.exportTier,
     configName: options.configName,
     configPath: options.configPath,
-    authConfigName: options.authConfigName
+    authConfigName: options.authConfigName,
+    listPath: options.listPath
   });
   const script = buildCrawlRunScript({
     remoteRunRoot: options.remoteRunRoot,
@@ -935,6 +939,35 @@ function computeStructuredDataExtraction(options: {
   return 'enabled';
 }
 
+async function uploadToRunFolder(options: {
+  runtime: RuntimeHooks;
+  sshParams: SshParams;
+  remoteRunRoot: string;
+  remoteRunRootScp: string;
+  folder: string;
+  localPath: string;
+  purpose: string;
+}): Promise<void> {
+  const mkdirResult = unwrapRemoteExit(
+    await options.runtime.sshExec({
+      ...options.sshParams,
+      command: buildPowerShellCommand(
+        `New-Item -ItemType Directory -Force -Path ${quoteForPowerShell(`${options.remoteRunRoot}\\${options.folder}`)} | Out-Null`
+      )
+    })
+  );
+  if (mkdirResult.exitCode !== 0) {
+    throw new Error(
+      `Could not create remote run folder for the ${options.purpose} upload: ${mkdirResult.stderr || mkdirResult.stdout || 'no output'}`
+    );
+  }
+  await options.runtime.scpUpload({
+    ...options.sshParams,
+    localPath: options.localPath,
+    remotePath: `${options.remoteRunRootScp}/${options.folder}`
+  });
+}
+
 export async function executeCrawlAndFetch(options: CrawlExecutionOptions): Promise<CrawlResult> {
   const runtime = getRuntime();
   const url = ensureUrlArg(options.url, 'pull');
@@ -973,6 +1006,15 @@ export async function executeCrawlAndFetch(options: CrawlExecutionOptions): Prom
     remoteConfigPath = joinRemoteWindowsPath(remoteRunRoot, 'profile', `${configName}.seospiderconfig`);
   }
 
+  const listFile = parseOptionalString(options.listFile);
+  if (listFile !== undefined && skipRunId !== null) {
+    throw new Error('--list cannot be combined with --skip-crawl: a skipped run reuses its original crawl input');
+  }
+  const listLocalPath = listFile === undefined ? null : path.resolve(listFile);
+  if (listLocalPath !== null && !fs.existsSync(listLocalPath)) {
+    throw new Error(`URL list file not found: ${listLocalPath}`);
+  }
+
   const staged = skipRunId === null
     ? null
     : await stageSkippedRun({
@@ -987,23 +1029,25 @@ export async function executeCrawlAndFetch(options: CrawlExecutionOptions): Prom
   const runDir = staged?.runDir ?? path.join(localCrawlsRoot, runId);
   if (staged === null) {
     if (approvedLocalPath !== null && remoteConfigPath !== undefined) {
-      const mkdirResult = unwrapRemoteExit(
-        await runtime.sshExec({
-          ...sshParams,
-          command: buildPowerShellCommand(
-            `New-Item -ItemType Directory -Force -Path ${quoteForPowerShell(`${remoteRunRoot}\\profile`)} | Out-Null`
-          )
-        })
-      );
-      if (mkdirResult.exitCode !== 0) {
-        throw new Error(
-          `Could not create remote run folder for the approved profile upload: ${mkdirResult.stderr || mkdirResult.stdout || 'no output'}`
-        );
-      }
-      await runtime.scpUpload({
-        ...sshParams,
+      await uploadToRunFolder({
+        runtime,
+        sshParams,
+        remoteRunRoot,
+        remoteRunRootScp,
+        folder: 'profile',
         localPath: approvedLocalPath,
-        remotePath: `${remoteRunRootScp}/profile`
+        purpose: 'approved profile'
+      });
+    }
+    if (listLocalPath !== null) {
+      await uploadToRunFolder({
+        runtime,
+        sshParams,
+        remoteRunRoot,
+        remoteRunRootScp,
+        folder: 'list',
+        localPath: listLocalPath,
+        purpose: 'URL list'
       });
     }
     await runRemoteCrawl({
@@ -1018,7 +1062,8 @@ export async function executeCrawlAndFetch(options: CrawlExecutionOptions): Prom
       exportTier,
       configName,
       configPath: remoteConfigPath,
-      authConfigName: parseOptionalString(options.authConfig)
+      authConfigName: parseOptionalString(options.authConfig),
+      listPath: listLocalPath === null ? undefined : joinRemoteWindowsPath(remoteRunRoot, 'list', path.basename(listLocalPath))
     });
   }
 
@@ -1031,11 +1076,13 @@ export async function executeCrawlAndFetch(options: CrawlExecutionOptions): Prom
     structuredDataExtraction
   });
   const crawlRelPath = path.posix.join('crawls', runId);
-  await writeLatestPointer({
-    artifactRoot: localArtifactRoot,
-    crawlRelPath,
-    timestamp: provenance.crawl_end
-  });
+  if (listLocalPath === null) {
+    await writeLatestPointer({
+      artifactRoot: localArtifactRoot,
+      crawlRelPath,
+      timestamp: provenance.crawl_end
+    });
+  }
   if (staged !== null) {
     await fsp.rm(staged.stagingDir, { recursive: true, force: true });
   }
diff --git i/integrations/tests/seo-spider-shared.test.ts w/integrations/tests/seo-spider-shared.test.ts
index 25737f202..06dfad71f 100644
--- i/integrations/tests/seo-spider-shared.test.ts
+++ w/integrations/tests/seo-spider-shared.test.ts
@@ -281,6 +281,21 @@ describe('seo-spider shared helpers', () => {
     expect(command).not.toContain('--export-format');
   });
 
+  test('switches to list mode when a list path is given', () => {
+    const settings = getSeoSpiderSettings(makeContext().settings);
+    const command = buildScreamingFrogCommand({
+      settings,
+      sshUser: 'crawlbot',
+      url: 'https://example.com',
+      remoteCrawlDir: 'C:/data/crawls/example-com/run-id/crawl',
+      exportTier: 'full',
+      listPath: 'C:\\data\\crawls\\example-com\\run-id\\list\\urls.txt'
+    });
+
+    expect(command).toContain("--crawl-list 'C:\\data\\crawls\\example-com\\run-id\\list\\urls.txt'");
+    expect(command).not.toContain("--crawl 'https://example.com'");
+  });
+
   test('uses the run profile path verbatim for an approved uploaded profile', () => {
     const settings = getSeoSpiderSettings(makeContext().settings);
     const command = buildScreamingFrogCommand({
```

## Source: Tamdoma/tamdoma-framework#803

# Satellite network-build hung 33 min with no output when root node_modules was missing (sharp fell back to wasm in favicon-assign.ts), and network-deploy halted NETWORK_INCOMPLETE because .claude/tools/pages-wrangler was never installed; no preflight checks either

Source: Tamdoma/tamdoma-framework#803
URL: https://github.com/Tamdoma/tamdoma-framework/issues/803

Origin repo: MDConsultingNY/rejuvenations-boutique-medspa

Unverified intake.

## Observation

Two missing-dependency failures in one satellite-network-v2 run.

1. **network-build (dev-render-satellite, renderer 1.18.1):** the first build hung for 33 minutes with no output. The worker reported that the repo had no `node_modules` because it is gitignored and was never installed. Bun loaded sharp from its global cache, where the native `sharp-linux-x64` binary could not find `libvips-cpp.so.8.18.6`. sharp then switched to its wasm build, which hung on the favicon rasterize step in `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`. After `bun install --frozen-lockfile`, with bun.lock and package.json unchanged, the rerun exited 0.
2. **network-deploy (dev-cf-pages-deploy per-network):** the first run halted `NETWORK_INCOMPLETE` on all 5 sites because `.claude/tools/pages-wrangler/node_modules` did not exist. The worker ran `bun install --frozen-lockfile` there and the second run deployed all 5. `bun run framework:update` to release cddfcc1156e954a901704b54b426ae5b0a132941 had run earlier the same day and did not install it.

## Location

`.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` (imports sharp); `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (resolves `<repoRoot>/.claude/tools/pages-wrangler/node_modules/.bin/wrangler`); `.claude/tools/pages-wrangler/package.json` (`wrangler` 4.54.0); `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`.

## Reproduction

Consumer checkout without root `node_modules` and without `.claude/tools/pages-wrangler/node_modules`. Run satellite-network-v2 through network-build and network-deploy. Seen once each.

## Expected behavior

A missing dependency install fails fast with a named halt before work starts. Or the framework installs its own tool folders, for example during framework:update. A build should not hang silently.

## Urgency

33 minutes lost on the build. The deploy failed at the last phase, after money had been spent on domains. Other sharp users (photo-intake-optimizer.ts, social-card.ts, site-media-publisher.ts) are exposed to the same hang. Workaround: run `bun install --frozen-lockfile` at the root and in `.claude/tools/pages-wrangler/`.

## Suspected cause

No preflight checks that root `node_modules`, or the pages-wrangler tool install, exists before scripts import sharp or spawn wrangler. When sharp's native binary is missing it falls back to wasm under Bun, so the import does not error and the rasterize step hangs. A grep of run-factory-update.ts for `pages-wrangler` / `tools/` finds nothing, so the updater appears not to install that folder.
Whose view: agent (build cause from the dev-render-satellite worker's report).
Files read: wrangler-runner.ts (header), pages-wrangler/package.json, grep for sharp imports and node_modules checks in dev-render-satellite and dev-cf-pages-deploy scripts, grep of run-factory-update.ts.
Not inspected: how this consumer was first set up without root `node_modules`. Exact NETWORK_INCOMPLETE stderr text (not kept).
Related reports: Tamdoma/tamdoma-framework#590 (closed; wrangler resolved from global PATH, which led to pages-wrangler), #605 (closed; updater install with --ignore-scripts). Searched Tamdoma/tamdoma-framework, all states, "wrangler", "node_modules", "sharp", "sharp libvips", "favicon-assign hang", "pages-wrangler install", "bun install", limit 5-6.

## Agent findings

See issues/chart/merge-suite-truth/slots/map-merged.md and map-A/B/C.md for the HEAD evidence behind this chart's group.
