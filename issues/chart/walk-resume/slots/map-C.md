# Territory Map — Slot C (`#232`–`#259`)

Inspected against `main` at `176e96f2d`.

---

## 1. Per-Report Verification (`#232`–`#259`)

### Summary Table

| Seed | Present on `main` | Size | Disposition |
| :--- | :--- | :--- | :--- |
| `#232` | `yes` | `medium` | New chart: `emdash-launch-bringup` (or dedicated fork within it) |
| `#233` | `yes` | `small` | Fold into open chart `emdash-convert-fit` |
| `#234` | `yes` | `small` | New chart: `emdash-launch-bringup` |
| `#235` | `yes` | `small` | New chart: `emdash-launch-bringup` |
| `#236` | `yes` | `small` | New chart: `emdash-launch-bringup` |
| `#237` | `yes` | `small` | New chart: `emdash-launch-bringup` |
| `#238` | `yes` | `small` | New chart: `forms-pipeline-parity` (or standalone `formspark-reapply`) |
| `#239` | `yes` | `small` | New chart: `emdash-launch-bringup` |
| `#240` | `yes` | `medium` | New chart: `workflow-resume-and-gates` (side item `#240.5a` folds into `script-lane-effort`) |
| `#241` | `yes` | `small` | New chart: `workflow-resume-and-gates` |
| `#242` | `yes` | `small` | New chart: `astro-content-and-audit-parsers` |
| `#243` | `yes` | `small` | New chart: `astro-content-and-audit-parsers` |
| `#244` | `partly` | `one-line` | Locked by handed-off `browser-core-path` + `blepsis-repo` (1-line stderr pass-through) |
| `#245` | `yes` | `small` | New chart: `forms-pipeline-parity` |
| `#246` | `yes` | `small` | Fold into open chart `form-uploads` (`forks/botpoison-csp.md`) |
| `#247` | `yes` | `small` | New chart: `forms-pipeline-parity` |
| `#248` | `yes` | `small` | New chart: `forms-pipeline-parity` |
| `#249` | `yes` | `small` | New chart: `release-and-update-hygiene` (or standalone `lens-pull-asset`) |
| `#250` | `yes` | `one-line` | New chart: `release-and-update-hygiene` |
| `#251` | `yes` | `small` | Fold into open chart `workers-deploy-run` |
| `#252` | `yes` | `small` | New chart: `astro-content-and-audit-parsers` |
| `#253` | `yes` | `one-line` | New chart: `astro-content-and-audit-parsers` |
| `#254` | `yes` | `small` | Fold into open chart `workers-deploy-run` |
| `#255` | `yes` | `small` | New chart: `release-and-update-hygiene` |
| `#256` | `yes` | `one-line` | Fold into open chart `script-lane-effort` (duplicate of `#192`) |
| `#257` | `yes` | `small` | New chart: `astro-content-and-audit-parsers` |
| `#258` | `yes` | `small` | New chart: `blueprint-entry-and-landing-copy` |
| `#259` | `yes` | `small` | New chart: `blueprint-entry-and-landing-copy` |

---

### Detailed Per-Report Findings

#### `#232` — `emdash-cms` has no safe path for an already-live site: extension selection is closed and launch replaces the production worker in place
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/workspaces/website/blueprints/local-business-website.md:285-287, 588` attaches `emdash-cms` at `after_phase: site-client-review` (index 44), right before `deployment-go-live` (index 45).
  - Once `current_phase_index` passes `site-client-review`, `.claude/skills/admin-select-extensions/SKILL.md:58-72` refuses with `"Cannot modify extension '<slug>': the workflow has already passed its attach point"` and directs the operator to `/admin-design-mini-blueprint` (`:69`).
  - `.claude/skills/admin-design-mini-blueprint/SKILL.md:96-138` only subsets and re-orders phases from the base blueprint (`local-business-website.md`), which does not contain the extension phases (`cms-convert`, `cms-launch`, `cms-verify`, `cms-handover` in `.claude/extensions/emdash-cms/extension.yaml:6-42`).
  - `.claude/skills/dev-build-emdash/scripts/launch-core.ts:209-220` (`runLaunchPreflight`) mutates live `deploy.yaml` in place (`worker.runtime = "emdash"`, `review.mode = "off"`) before conversion is proven.
  - `launch-core.ts:381-387` requires `config.worker.name` to already exist in Cloudflare (`LAUNCH_WORKER_NOT_FOUND`), and `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2469-2489, 2531-2539` (`runEmdashBringUp`) deploys the unseeded EmDash worker directly to `config.worker.name` with `workersDev: true, routes: []` and `SITE: emdash.site_url` (`workers_dev_url`), overwriting the live custom-domain worker before admin claim, seed import, or acceptance.
- **Simplest fix:**
  1. Allow `admin-select-extensions` (or `admin-design-mini-blueprint`) to splice an extension's phases into a post-go-live mini-blueprint walk when `current_phase_index` is at/after `deployment-go-live`.
  2. Do not overwrite a live custom-domain worker during `cms-launch`: when `config.go_live?.completed_at` is set (or by default for EmDash bring-up), deploy and verify EmDash on a staging worker name (`<worker.name>-cms` or `emdash.staging_worker_name`) on `workers.dev`, and only cut over the production worker / `custom_domains` in `deployment-go-live` after `cms-verify` passes.
  3. Move the `deploy.yaml` `worker.runtime: emdash` mutation out of `runLaunchPreflight` (`launch-core.ts:209-220`) so `deploy.yaml` is only updated once `convert` has succeeded.
- **Size:** `medium`

#### `#233` — EmDash converter: no project-level way to add section types beyond the 13 roles in `block-map.json`
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-build-astro/kit/emdash/block-map.json:1-395` defines only 13 roles (`hero`, `TextBlock`, `values`, `process`, `stats`, `faq`, `testimonials`, `pricing`, `features`, `comparison`, `team`, `gallery`, `cta`).
  - `.claude/skills/dev-build-emdash/scripts/build-seed.ts:78, 263-265` loads only `path.join(KIT_EMDASH, "block-map.json")` with no project override/extension path.
  - `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts:145-149` throws `ROLE_UNMAPPED` for any role not in `block-map.json`.
  - `block-mapping.ts:161` and `build-seed.ts:552` (`slugToComp`) deduplicate block types by `row.slug` and map each slug to the first-seen component name, collapsing distinct components that share a role unless each has its own slug.
  - Meanwhile, the runtime adapter `.claude/skills/dev-build-astro/kit/emdash/adapters.ts:206-223` (`foldFields` / `blockToSectionProps`) is already generic over arbitrary fields and repeaters.
- **Simplest fix:** Fold into open chart `emdash-convert-fit` (`#186`). Have `build-seed.ts:263` (and `add-offer.ts`) merge an optional project-owned `<projectDir>/src/emdash/block-map.json` (validated against `block-map.schema.json`) over `KIT_EMDASH/block-map.json`, or auto-derive passthrough block-type rows from each section's extracted JSON shape and component name when a role has no kit entry.
- **Size:** `small`

#### `#234` — EmDash bring-up local build runs without `SITE`, failing with `EMDASH_BUILD_FAILED` and `"require is not defined"`
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2351-2362` (`buildEmdashProject`, called at `:2485`) runs `Bun.spawn({ cmd: [tool, "run", script], cwd: projectRoot, stdout: "pipe", stderr: "pipe" })` without passing `SITE` in `env`.
  - `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:13` contains bare `const { resolveSiteUrl } = require('./site-url.cjs');` inside an `.mjs` ESM file, where `require` is undefined in Node/Vite ESM unless created via `createRequire(import.meta.url)`.
  - Even with `createRequire`, `site-url.cjs` (`test/emdash-kit/site/site-url.cjs:1-6`) throws `SITE_URL_MISSING` when `process.env.SITE` is unset. By contrast, `run-restore-drill.ts:240` passes `env: { ...process.env, SITE: siteUrl }` and `deploy-core.ts:2399` asserts `SITE === siteUrl` on the remote trigger.
- **Simplest fix:** Pass `env: { ...process.env, SITE: emdash.site_url }` into `buildEmdashProject` (`deploy-core.ts:2353, 2485`), and replace bare `require('./site-url.cjs')` in `pattern-emdash-astro-config.mjs:13` with `createRequire(import.meta.url)('./site-url.cjs')`.
- **Size:** `small`

#### `#235` — `emdash launch --recover-gate-close` refuses with `LAUNCH_RECOVERY_UNSAFE` after a failed bring-up
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-build-emdash/scripts/launch-core.ts:634-637` writes `bringup: { startedAt: new Date().toISOString() }` to `launch.json` *before* calling `deps.runBringUp(...)`.
  - If `runBringUp` fails at any point (including locally at `buildEmdashProject` before `wrangler deploy` ever runs), `launch.json` has `bringup` set and `claim` absent.
  - `recoverGateClose` (`launch-core.ts:804-810`) checks `const safe = !hasBringup || hasClaim || hasVerifiedImport;` and throws `LAUNCH_RECOVERY_UNSAFE`.
  - Worse, rerunning `--launch` after fixing the error unconditionally calls `openGate` at `launch-core.ts:500` instead of reusing an already-open gate (`access-gate.json` with `closedAt === null`), leaking a new Cloudflare Access application and service token on every retry.
- **Simplest fix:**
  1. Reuse an existing open gate (`access-gate.json` with `closedAt === null`) in `runLaunch` (`launch-core.ts:496-515`) instead of calling `openGate` again on retry.
  2. Only record `bringup.deployedAt` in `launch.json` after `wrangler deploy` actually uploads the EmDash worker (or record `deployed: false` until deploy completes), so `recoverGateClose` (`:804-810`) knows no un-claimed EmDash worker was uploaded; if a worker *was* uploaded without claim, have `--recover-gate-close` probe `/_emdash/api/setup/status` (or redeploy placeholder/static) before closing the gate.
- **Size:** `small`

#### `#236` — EmDash bring-up needs `repo_connection_uuid` and `production_trigger_uuid` from an earlier static bring-up
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2523-2526` (`runEmdashBringUp`) throws `INVALID_CONFIG: Emdash bring_up requires builds.repo_connection_uuid in deploy.yaml` if `repo_connection_uuid` is missing, and `auditEmdashTriggers` (`:2380-2387`, called at `:2531`) throws `INVALID_CONFIG: Emdash bring_up requires builds.production_trigger_uuid in deploy.yaml` if `production_trigger_uuid` is missing.
  - Both checks execute *after* `launch-core.ts:500` opened the Access gate and `deploy-core.ts:2467-2522` allocated D1/KV/R2 and deployed the worker.
  - Meanwhile, static `runBringUp` (`deploy-core.ts:2632-2652`) provisions both via `client.connectRepository(config)` and `client.createBuildTrigger(...)` and persists them via `persistBuildResource`.
- **Simplest fix:** In `runEmdashBringUp` (`deploy-core.ts:2523-2537`), call the same `connectRepository` + `createBuildTrigger` + `persistBuildResource` provisioning flow from `:2632-2652` whenever `builds.repo_connection_uuid` or `builds.production_trigger_uuid` is absent.
- **Size:** `small`

#### `#237` — EmDash bring-up liveness checks `/` before content import, failing with `LIVENESS_HTTP_ERROR` (500)
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-build-emdash/scripts/launch-core.ts:637, 692, 758` runs `runBringUp` first, then `claimSetup`, then `runSiteImport`.
  - Inside `runEmdashBringUp` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2549-2556`), `checkLiveness` probes `config.worker.liveness_routes ?? ["/"]` while D1 is still empty.
  - `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-home-route.astro:49` queries D1 for `entryIds.home` and throws `new Error("home route: no pages entry for entryIds.home")` when D1 is unseeded, returning HTTP 500 and failing bring-up before claim or import can run.
- **Simplest fix:** In `runEmdashBringUp` (`deploy-core.ts:2549-2556`), check only `assertEmdashSetupReachable` (`/_emdash/admin/setup`) since D1 has no content yet; run `checkLiveness` on `liveness_routes ?? ["/"]` in `launch-core.ts` immediately after `runSiteImport` (`:764`).
- **Size:** `small`

#### `#238` — Formspark integration cannot update fields on an already-provisioned form
- **Present on `main`:** `yes`
- **Evidence:**
  - `integrations/formspark/commands/` contains only `doctor.ts` and `provision.ts`.
  - When a form already has an `id`, `integrations/formspark/provision-run.ts:208-216` logs `info: recipient-diff ... no re-apply performed` and never calls `PATCH /forms/{id}`.
  - `provision-run.ts:110, 248, 259, 379` and `integrations/formspark/settings.ts:62-95` (`diffApplied`) compare live remote settings against the creation-time snapshot `entry.applied` in `.spec/shared/business/integrations/formspark.yaml`, reporting `settings-drift` (`ok: false`) if the operator edited settings in the Formspark dashboard.
  - Note: `issues/chart/formspark-api/forks/form-settings.md:26` (D1 `1a`) locked create-once provisioning and explicitly noted: *"Re-applying a new policy to old forms is a separate operation the operator asks for."* That operation was never built.
- **Simplest fix:** Add `--reapply` to `provision.ts` (or `integrations/formspark/commands/update.ts`) that `PATCH`es `/forms/{id}` with `buildSettingsPayload(form.recipients, spamWords)` (and `name` if changed in `forms.yaml`), verifies read-back via `diffSettings`, and writes the new `entry.applied` snapshot to `formspark.yaml`.
- **Size:** `small`

#### `#239` — `dev-cf-workers-deploy` creates EmDash D1 databases without `--location`
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2293` calls `runAllocationCommand(wrangler, ["d1", "create", emdash.d1_database_name], "d1")` with no `--location` flag.
  - `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:213` calls `deps.runner.text(["d1", "create", name], ...)` with no `--location` flag.
  - `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:32-41` (`EmdashConfig`) and `data/project-deploy.schema.json:46-75` have no `d1_location` field.
- **Simplest fix:** Add optional `d1_location` (`wnam | enam | weur | eeur | apac | oc`) to `EmdashConfig` / `PrepHandoff.inputs` (`contracts.ts:32-41, 259-290`, `project-deploy.schema.json`, `deploy-handoff.schema.json`) and append `["--location", emdash.d1_location]` when present at `deploy-core.ts:2293` (and `run-restore-drill.ts:213`).
- **Size:** `small`

#### `#240` — Blueprint resume after `framework:update` cannot close a phase: stale phase tuple, ignored residue acceptance, slash-prefixed gate binding, and sticky unbound findings
- **Present on `main`:** `yes` (all 4 core items and all 3 side items are still present on `main`)
- **Evidence:**
  1. **Stale phase tuple (`240.1`):** `.claude/hooks/infrastructure/phase-actor.ts:452-481, 508-528, 707-711, 753-755` (`readEffectivePhaseSnapshot`) requires `resolution.phases[snapshot.currentPhaseIndex].name === snapshot.phase`. When `framework:update` adds/removes earlier phases in a blueprint (shifting e.g. `page-assembly-finalize` from index 32 to 36) or `phase_entered_at` is `null` from a pre-tuple walk, `advanceFromChecked` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:680-683, 701-711`) refuses (`missing-entry-time` or `noop`). Direct `state.md` edits are blocked by `.claude/hooks/validation/validate-progression-tuple.ts:29-95`, and `enter-blueprint.ts --at <phase>` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:768, 791-793`, `phase-actor.ts:373-389`) refuses with `ENTRY_PHASE_NOT_DECLARED` (and would wipe in-progress walk records at `:828-836`).
  2. **Accepted residue still blocks completion (`240.2`):** `.claude/hooks/scripts/recheck-completion.ts:122-128` calls `completeDispatch(..., { recheck: true })`, which re-runs `runVerificationGates` in `.claude/hooks/posttool/skill-completion.ts:278-294, 1113-1138, 1458-1474`. Unlike `advance-phase.ts:604-610` and `verification-gate-failure.ts:35-38`, `failGate` (`skill-completion.ts:1113-1138`) never checks `residueDisposition(state, problem.id, currentFreshness)` — it unconditionally calls `setPendingVerificationGate` and returns a non-null `failureEvidence`, keeping `completed_at = null`. The same missing disposition check exists for leftover declarations at `skill-completion.ts:254-258`.
  3. **Slash-prefixed handoff paths & `output_path` vs `project_path` (`240.3`):** `.claude/hooks/posttool/skill-completion.ts:970-978` (`resolveGateProjectPath`) and `:1029-1054` (`resolveGateArg`) pass raw handoff strings like `"/website"` and `"/.spec/..."` directly to gate scripts without calling `resolveRepoPathField` (which `:510-516` uses for deliverables). Gate scripts running `path.resolve("/website")` (`.claude/skills/dev-build-astro/scripts/lib/dist-dir.js:44`) resolve to filesystem root `/website/.build-published.json` (`GATE_DIST_ROOT_FOREIGN_BUILD`). Additionally, `.claude/skills/dev-build-astro/SKILL.md:14-18` and `page-assembly-finalize.md:14-17` declare `output_path` (not `project_path`), whereas `.claude/skills/dev-build-astro/verification-gates.json:6-175` binds `${project_path}`, causing `GATE_INPUT_UNBOUND` at `:975, 1443` when a handoff supplies only `output_path`.
  4. **Unbound findings never clear & voided acceptances deadlock PreToolUse (`240.4`):** `skill-completion.ts:1478` calls `clearGateFindings(skillName, gate.id)` only when `result.status === 0`. When a gate fails with `GATE_INPUT_UNBOUND` and on rerun fails with `CSP_STYLE_HASH_DRIFT`, the old `GATE_INPUT_UNBOUND` entry remains in `pending_verification_gates` and `triage_problems`. Furthermore, when a rebuild updates `website/.build-published.json` (`build_id`), `bindingsCurrent` (`.claude/hooks/infrastructure/residue-triage.ts:359-375, 417-425`) becomes `false` (`status: 'void'`); `record-residue-acceptance.ts:127-149` deletes `pending_verification_gates` without refreshing `problem.bindings` to the current workspace/build freshness, so `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:60-71` (`unmatchedProblems`) blocks every subsequent `Skill` PreToolUse call.
  5. **Side observations (`240.5`):**
     - `admin-project-status` `effort-pin-missing`: same root cause as `#256`.
     - `package.json:250` lists `"bun": "1.4.2-canary.20261008.1"` in `devDependencies`, and `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:636` runs `bun install --frozen-lockfile --ignore-scripts`, leaving `node_modules/.bin/bun` broken (`Bun's postinstall script was not run`) and shadowing system `bun` inside `bun run`.
     - `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts:125` runs `path.resolve(project, args.distRoot as string)` instead of `path.resolve(args.distRoot as string)` (unlike `dist-dir.js:24`), doubling the path to `website/website/dist` when invoked from repo root.
- **Simplest fix:**
  1. In `readEffectivePhaseSnapshot` / `advanceFromChecked` (`phase-actor.ts:452-481`, `hook-state-checkpoint.ts:680-711`) and `run-factory-update.ts`, reconcile `current_phase_index` to `resolution.phases.findIndex(p => p.name === snapshot.phase)` when the index drifted across a blueprint update, and backfill `phase_entered_at` from the phase's earliest dispatch (or current timestamp) when `null`.
  2. In `skill-completion.ts:254-258, 1113-1138, 1458-1474`, filter gate findings and leftovers through `residueDisposition(state, problem.id, currentFreshness) === 'accepted'` before calling `setPendingVerificationGate` or setting `failureEvidence`.
  3. Normalize path-valued inputs with `resolveRepoPathField` in `resolveGateProjectPath` (`:970-978`) and `resolveGateArg` (`:1029-1054`), and fall back `project_path` to `inputs.output_path`.
  4. Clear prior findings for `(skillName, gate.id)` at the start of each gate execution in `runVerificationGates` before recording the new run's findings, and refresh `problem.bindings` in `record-residue-acceptance.ts:127-149`.
  5. Remove `"bun"` from `package.json:250` `devDependencies` and change `verify-csp-freshness.ts:125` to `path.resolve(args.distRoot as string)`.
- **Size:** `medium`

#### `#241` — Skills started as user slash commands are never registered as dispatches, so log writes fail and dispatches stay open
- **Present on `main`:** `yes`
- **Evidence:**
  - Typing `/<skill> <handoff.json>` in Claude Code expands `SKILL.md` into the user prompt without invoking the `Skill` tool, so `.claude/hooks/pretool/pretool-skill.ts` never fires and `state.skill_dispatches` has no entry.
  - When the skill writes its log file, `.claude/hooks/validation/validate-log-route.ts:92-99` (`logFactsContextForLogPath`) blocks with `log-facts-context-missing`.
  - Conversely, when the agent calls the `Skill` tool, `pretool-skill.ts:395-406` appends a `skill_dispatches` record during `PreToolUse`; if the user denies the permission prompt, `PostToolUse` never runs, leaving an open dispatch (`completed_at: null`), and if the log file gets written later, subsequent `Skill` calls fail with `log-collision` at `pretool-skill.ts:290-307`.
  - `.claude/hooks/userprompt/userprompt-controls.ts:1-419` has no handler for user slash-command skill expansions.
- **Simplest fix:**
  1. In `.claude/hooks/userprompt/userprompt-controls.ts`, detect user-typed `/<skill> <handoff.json>` invocations for workflow skills and either register the dispatch via the same pretool handoff validation path or reject/instruct the agent to invoke the `Skill` tool via `additionalContext` before running any steps.
  2. In `pretool-skill.ts:290-307, 395-406`, allow a retry of the same `(skill, handoff_path)` to reuse/supersede an uncompleted dispatch record whose log was never completed, instead of blocking or duplicating.
- **Size:** `small`

#### `#242` — `render-coverage` reports image manifest fields and `Label: body` items as missing paragraphs
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:158-202` (`TYPED_SKIP_KEYS` and `collectTypedValues`) skips `src`, `href`, `url`, `id`, `role`, `variant`, `layout`, `icon`, `alt`, but walks into `images[]`, `image`, `treatment`, and `source`, extracting `aspectRatio` (`"16/9"`), `objectPosition` (`"center 55%"`), `schema` (`"media-manifest-v1"`), `objectFit` (`"cover"`), and `overlay` (`"linear-gradient(...)"`) with `typed: true`. Because `typed: true` bypasses `MIN_PROSE_CHARS` (20) in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts:8-10`, all of these fail as `RENDER_PARAGRAPH_MISSING`.
  - Second, `extractDataParagraphsFromObject` (`data-extractor.ts:87-109`) extracts *both* `blocks[].content` (`:91-97`) and projected `items[].title` / `items[].description` (`:102-108`). List items formatted `- **Label:** body` retain the literal colon in `blocks[].content` (`normalizer.ts:11-22`), so when a component renders `<dt>Label</dt><dd>body</dd>` as separate DOM elements without a colon (`mockup-extractor.ts:11-12`), `items[].title` and `items[].description` match while `blocks[].content` fails as `RENDER_PARAGRAPH_MISSING`.
- **Simplest fix:** In `data-extractor.ts:158-162`, add `'images'`, `'image'`, `'treatment'`, `'source'`, `'slot'`, `'media_path'`, `'aspectRatio'`, `'objectFit'`, `'objectPosition'`, `'overlay'`, `'schema'` to `TYPED_SKIP_KEYS`; and in `extractDataParagraphsFromObject` (`:87-109`), skip `block.type === 'list'` in `blocks[]` when projected `items[]` or `steps[]` are already present on the entry.
- **Size:** `small`

#### `#243` — `meta-plan-summary.js` splits titles on escaped pipes and reads per-page detail blocks as extra plan rows
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js:8-10` (`splitMarkdownRow`, used by `.claude/skills/test-verify/scripts/meta-plan-summary.js`) runs `.split('|')`, splitting on escaped pipes `\|` inside markdown table cells.
  - `meta-mapping.js:60-72` runs `parseQuickReferenceTable` and then unconditionally runs `parsePageMappingTables` (`:31-58`), which creates new rows in `records` whenever a `###` detail block formats a route with backticks (e.g. `` `/about` ``, since `normalizeRouteKey` at `:1-6` does not strip backticks) or contains non-page `###` tables with a ` field | value ` header.
- **Simplest fix:** In `meta-mapping.js:8-10`, split on `/(?<!\\)\|/` and unescape `\\|` to `|`. In `normalizeRouteKey` (`:1-6`), strip backticks before normalizing; and in `parsePageMappingTables` (`:31-58`), when `quickReferenceIndex !== -1`, only enrich `primary_keyword` on keys already in `records` instead of inserting new rows.
- **Size:** `small`

#### `#244` — `finished-site-review` halts with `BROWSER_UNAVAILABLE: blepsis is required`
- **Present on `main`:** `partly` (already locked and largely resolved on `main`)
- **Evidence:**
  - Handed-off charts `issues/chart/browser-core-path/` (`forks/fallback-gate.md:60-66`, G1/G2/G6) and `issues/chart/blepsis-repo/` locked `blepsis` as an external standalone tool on `PATH` and added the one-line install command to `.claude/skills/_shared/libraries/page-measure.mjs:23, 505` (`Install blepsis: git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install`).
  - The only remaining rough edge on `main` is `.claude/skills/test-verify/scripts/run-site-capture.ts:143-151`, which wraps `BrowserUnavailableError` as `CAPTURE_FAILED: BROWSER_UNAVAILABLE: ...`, whereas `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:69` instructs the agent to match `BROWSER_UNAVAILABLE` at the start of stderr.
- **Simplest fix:** In `run-site-capture.ts:145`, write `error.message` directly when `error instanceof BrowserUnavailableError` (without the `CAPTURE_FAILED: ` prefix), and treat the rest of `#244` as closed by the `browser-core-path` / `blepsis-repo` locks.
- **Size:** `one-line`

#### `#245` — `forms-declaration` with no form entries and no `offer_slug` fails deliverable verification and handoff output-parity
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md:21-25` unconditionally declares both `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` and `/.spec/workspaces/[workspace]/deliverables/development/offers.yaml` in `outputs_written`.
  - Yet the prose in Step 1 (`:55`) instructs: *"When the `form_entries` block is absent or empty, write nothing ... Do not create `forms.yaml`"* and Step 2 (`:79`) states: *"When `offer_slug` is absent, `offers.yaml` is untouched."*
  - Consequently: (1) `.claude/hooks/validation/validate-handoff-schema.ts:296-381` (`validateSubroutineOutputParity`) rejects `outputs.deliverable_dir: /.spec/workspaces/website/deliverables/development/forms` with `output-parity-mismatch` because `offers.yaml` is in the parent `development/` directory; and (2) `.claude/hooks/infrastructure/deliverable-verification.ts:95-135, 336-367` fails PostToolUse because both files in `outputs_written` must exist on disk.
- **Simplest fix:** Have `forms-declaration.md` always write a valid empty `forms-config-v1` file (`schema: forms-config-v1`, `forms: []`) when a site has no forms (so `forms.yaml` is a deterministic artifact rather than a missing file), and remove `offers.yaml` from `forms-declaration.md:21-25` `outputs_written` (or gate `offers.yaml` on `when: inputs.offer_slug` / move `offers.yaml` updates to the offer flow).
- **Size:** `small`

#### `#246` — CSP `write-policy.ts`: `forms.yaml` contributions miss `https://api.botpoison.com` in `connect-src` and `'self'` / site origin in `form-action`
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:48, 136-160` (`formsContributions`):
    1. Sets `BOTPOISON_ORIGIN = 'https://unpkg.com'` (`:48`) and pushes it to both `script-src` and `connect-src` (`:150-159`), omitting `https://api.botpoison.com` in `connect-src` where `@botpoison/browser` POSTs challenges.
    2. Pushes only `urlOrigin(entry.action)` (`https://submit-form.com`) to `form-action` (`:136-143`). Because `form-action` does not fall back to `default-src` and Chromium checks `form-action` on the 302/303 redirect target (`https://<site>/thank-you/` or `/form-error/`), omitting `'self'` blocks post-submit redirects in Chrome.
- **Simplest fix:** Fold into open chart `form-uploads` (`issues/chart/form-uploads/forks/botpoison-csp.md`). In `write-policy.ts:136-160`, add `{ directive: 'form-action', source: 'self', ... }` whenever any form entry contributes `form-action`, and change the Botpoison `connect-src` source from `BOTPOISON_ORIGIN` (`https://unpkg.com`) to `'https://api.botpoison.com'`.
- **Size:** `small`

#### `#247` — `generate-status-pages.mjs` output fails `verify-astro-architecture.js` Check 2 without `StatusPanel.astro`, Check 6 warns on `<head>` comment, and page data has no producer
- **Present on `main`:** `yes` (all 3 parts present on `main`)
- **Evidence:**
  1. **Check 2 failure:** When `src/components/StatusPanel.astro` does not exist, `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs:30-39, 210-211, 330` emits `INLINE_SECTION` (`<section>`, `<p>`, `<h1>`, `<h2>`, `<a>`) directly into `src/pages/thank-you.astro` and `src/pages/form-error.astro`. `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js:39-72` (`checkInlineHtmlInPages`, Check 2) and `scan-helpers.js:4-12` (`DENIED_TAGS`) reject those tags in `src/pages/*.astro` (exit code 1 in `verify-astro-architecture.js:590-602`).
  2. **Check 6 false positive:** `.claude/skills/dev-build-astro/kit/status-lead.js:1` begins with `// Thank-you lead seed. Inlined in <head> on thank-you.astro...`. When `generate-status-pages.mjs:326` inlines that script inside `<script is:inline slot="head">`, `findSuspiciousTags(body)` (`scan-helpers.js:98-118`) scans raw file text (including `<script>` contents) and flags `<head` in the JS comment as a suspicious lowercase tag.
  3. **No page-data producer:** `generate-status-pages.mjs:268-285` reads `src/data/pages/thank-you.json` and `src/data/pages/form-error.json` and skips emitting the page (`STATUS_PROP_UNSATISFIED:title`) if the JSON file is absent; nothing in `dev-build-astro` creates those JSON files before Step 8 of `page-assembly-finalize`.
- **Simplest fix:**
  1. Have `generate-status-pages.mjs` auto-scaffold `src/components/StatusPanel.astro` when absent and always render `<StatusPanel data={data} />` in `src/pages/<stem>.astro` (removing `INLINE_SECTION`).
  2. Have `generate-status-pages.mjs` seed default `src/data/pages/<stem>.json` (`title`, `description`, `hero`, `block`, `home`) from `forms.yaml` / site defaults when the file does not yet exist.
  3. Reword `.claude/skills/dev-build-astro/kit/status-lead.js:1` to remove literal `<head>` (and strip `<script>`/`<style>` blocks in `scan-helpers.js:98-118` before running `findSuspiciousTags`).
- **Size:** `small`

#### `#248` — Gate 12 rejects the `forms-provision` `{ literal: "formspark" }` action marker, and `binding.shown` forces data fields the built form never renders
- **Present on `main`:** `yes` (both parts present on `main`)
- **Evidence:**
  1. **Gate 12 vs `forms-provision`:** `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:634` and `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md:81-86` specify `props.action: { literal: "formspark" }` in compositions as the pre-provision marker before a Formspark form ID exists. In `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:859`, `ACTION_PROP.test(prop)` forces `targetVerdict("formspark")` (`:445-461`), which rejects `"formspark"` with `unresolved-ref action=formspark` because it is neither a URL/route nor a resolved form ID.
  2. **`binding.shown` in `verify-composition-coverage.js`:** `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:135-140` (`shownFieldErrors`) requires every prop name in `section.binding.shown` to exist as a non-empty top-level key `entry[field]` on the extracted section data object in `src/data/pages/<slug>.json`. When `binding.props[field]` is a `{ literal: ... }` (e.g. `action`, `submitLabel`) or when `binding.shown` names component props (`heading`, `subheadline`) while the extracted section JSON stores prose inside `entry.blocks[]`, `shownFieldErrors` fails with `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>`.
- **Simplest fix:**
  1. In `candidate-binding.js:445-461`, allow known pre-provision provider markers (`"formspark"`) on `ACTION_PROP` when `--forms-config` is not supplied (i.e. during `design-create-compositions` before `forms-provision` runs).
  2. In `section-contract.js:135-140`, skip `shown` entries that have a `{ literal }` binding in `section.binding.props` or whose content is carried by `entry.blocks` / `SECTION_REQUIRED_FIELDS_BY_ROLE` (since Gate 12 `checkBinding` already validates `binding.shown` against component props and writer inventory).
- **Size:** `small`

#### `#249` — Lens integration does not register `pull-asset` command
- **Present on `main`:** `yes` (in fact, `integrations/lens/commands/pull-asset.ts` is completely absent from the framework repo!)
- **Evidence:**
  - `integrations/lens/config.yaml:23-39` and `integrations/lens/index.ts:1-47` register only `provision`, `status`, `push-source`, `render`, `Doctor`, `cancel`, `wait` — no `pull-asset`.
  - Furthermore, `integrations/lens/commands/` in the framework repo does **not** contain `pull-asset.ts`, and commit `76b36b75f` cited in the seed does not exist in the framework git history (`git cat-file -t 76b36b75f` fails). That commit was made locally inside a consumer repo; because `run-factory-update.ts:325-343` computes `ownedPaths = installed ∪ incoming`, the updater left the untracked-by-framework `integrations/lens/commands/pull-asset.ts` untouched in the consumer repo while flagging the consumer's edits to `integrations/lens/config.yaml` and `integrations/lens/index.ts` as `localEdits` on every update.
- **Simplest fix:** Port/implement the GET-only `integrations/lens/commands/pull-asset.ts` (fetching a rendered asset from an already-completed job via `GET /jobs/{id}` without triggering a render) into the framework repo and register `pull-asset` in `integrations/lens/config.yaml:34` and `integrations/lens/index.ts:11, 32, 40`.
- **Size:** `small`

#### `#250` — Release snapshot ships the framework's own `.github/workflows/release-branch.yml` into consumer repos
- **Present on `main`:** `yes`
- **Evidence:**
  - `.github/workflows/release-branch.yml:38-40` runs `git rm -rq --cached --ignore-unmatch -- issues` only, leaving `.github/workflows/release-branch.yml` in the published `release` branch tree.
  - `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:297-303, 325-343, 397-402` treats every path in the `release` tree (outside `PROTECTED_PREFIXES`) as framework-owned, installing `.github/workflows/release-branch.yml` into consumer repos (where pushing `.github/workflows/*` fails if the git credential lacks GitHub's `workflow` OAuth scope, and deleting it locally causes `framework:update` to halt with exit code 2 `localEdits`).
  - Note: `issues/closed/framework-update-snapshot/chart/forks/ownership.md:7-10` previously locked keeping `.github/workflows/release-branch.yml` in `release` under the assumption it was inert (`branches: [main]`). `#250` provides concrete operational evidence that shipping it breaks consumer pushes without `workflow` token scope.
- **Simplest fix:** Change `.github/workflows/release-branch.yml:39` to `git rm -rq --cached --ignore-unmatch -- issues .github/workflows/release-branch.yml`. Because `run-factory-update.ts:404-412` treats a path present in `installed` and absent in `incoming` as `{ kind: "remove" }` (and a path already deleted locally `h === undefined` at `:405-407` as a clean no-op), the next `framework:update` automatically cleans up all consumer repos.
- **Size:** `one-line`

#### `#251` — `dev-cf-workers-deploy` requires a string `zone_id`, so a `workers.dev`-only prep cannot represent "no zone yet"
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts:101, 269` (`zone_id: string`), `data/project-deploy.schema.json:21, 40, 82, 92`, `data/deploy-handoff.schema.json:57, 81`, and `scripts/deploy-core.ts:401` (`projectConfigFromPrep`) require a non-empty string `zone_id` during `prep`, even though `zone_id` is never read until `runGoLive` (`deploy-core.ts:3080, 3084, 3148, 3150, 3193`).
- **Simplest fix:** Fold into open chart `workers-deploy-run`. Make `zone_id` `string | null` (optional/nullable in `prep`, normalizing empty or `UNSET_*` strings to `null` in `projectConfigFromPrep` at `deploy-core.ts:401`) and enforce a real `zone_id` at `runGoLive` (`deploy-core.ts:3080`).
- **Size:** `small`

#### `#252` — `extract-template-family.ts` drops `faq` heading and empties descriptions for `**Lead-in.** body` list items
- **Present on `main`:** `yes`
- **Evidence:**
  - In `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`:
    1. `case 'faq':` (`:389-391`) sets only `entry.items = ...` and never sets `entry.heading = sectionHeading;`, unlike `values`, `process`, `stats`, `testimonials`, `pricing`, `features`, `comparison`, `team`, and `gallery` (`:361-442`), violating `.claude/skills/_shared/schemas/section-shape-contract.ts:42-51` (`heading` in `fields` and `component_props`).
    2. `splitTitleDescription` (`:301-306`) strips `**` *before* matching `^([^:—]+)[:—]\s*(.+)$`, so list items written `- **Lead-in.** body` (bold period, no colon/em-dash) put the entire paragraph in `title` and `''` in `description`.
- **Simplest fix:** Add `if (sectionHeading) entry.heading = sectionHeading;` in `case 'faq':` (`extract-template-family.ts:389-391`), and in `splitTitleDescription` (`:301-306`), match `^\*\*([^*]+?)\*\*[:.—]?\s+(.+)$` on the raw trimmed text before stripping `**` and falling back to `[:—]`.
- **Size:** `small`

#### `#253` — SEO schema library recommends `MedicalSpa`, which is not a schema.org type
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md:202` lists `MedicalSpa` under `HealthAndBeautyBusiness` (`BeautySalon, DaySpa, HairSalon, NailSalon, MedicalSpa`). Sole occurrence in the repository.
- **Simplest fix:** Remove `MedicalSpa` from `schema-structured-data-guide.md:202` (and note valid schema.org types `HealthAndBeautyBusiness`, `MedicalBusiness`, `MedicalClinic`, `DaySpa`).
- **Size:** `one-line`

#### `#254` — `dev-cf-workers-deploy` prep drops preview `noindex` and security headers, and `write-policy.ts` leaves `_headers` no slot for them
- **Present on `main`:** `yes` (Parts A/B/D unaddressed; Part C `output_dir` with `repo_subdirectory` is already in open chart `workers-deploy-run` `#176`)
- **Evidence:**
  - `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:380` overwrites `public/_headers` with `/*\n  Content-Security-Policy: <policy>\n` only, and `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1886-1896` copies `dist/_headers` into `public/_headers`.
  - Meanwhile, static `wrangler.jsonc` (`deploy-core.ts:626-639, 1906-1910`) is assets-only (`assets: { directory }`, no Worker `main`), and `loadAnalyticsHeaders` (`deploy-core.ts:1222-1235`) is dead code on `main` (never called by `runPrep` or `runBringUp`).
  - Consequently, neither `security.headers` from `analytics-config.yaml` (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options`) nor a host-scoped preview `X-Robots-Tag: noindex` rule (`https://<worker>.<subdomain>.workers.dev/*`) ever reaches `public/_headers`.
- **Simplest fix:** Fold into open chart `workers-deploy-run`. Have `write-policy.ts` (or `deploy-core.ts` during `prep`/`bring_up` when syncing `_headers`) include the non-CSP `security.headers` from `analytics-config.yaml` under `/*` and append the host-scoped `https://<workers_dev_host>/*\n  X-Robots-Tag: noindex` block so preview `workers.dev` URLs are non-indexable while custom domains are unaffected.
- **Size:** `small`

#### `#255` — `framework:update` leaves retired framework files behind permanently when migrating from merge-based updates without `.claude/installed-release`
- **Present on `main`:** `yes`
- **Evidence:**
  - In `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, when `.claude/installed-release` is absent (`readMarker` at `:194-210`, `installedTree = null` at `:752-755`):
    - `ownedPaths` (`:327-331`) only iterates `input.incoming.keys()`.
    - `planUpdate` (`:368-371`) skips any path where `n === undefined`.
    - `runUpdateWithGenesis` (`:787-798`) only adds `(path, mode, blob)` tuples to `wanted` when the path exists in *both* `incomingTree` and `headTree`.
  - Even though `readShippedTuples` (`:555-610`) already walks every release commit in `RELEASE_GENESIS..incoming`, files in `headTree` that were deleted in an earlier release are never checked against `shipped`, so all 363 retired files remain on disk permanently after `writeMarker` (`:985`) writes the new marker.
  - Because `.claude/hooks/infrastructure/enforcement/engine.ts:58` dynamically imports every `.ts` file in `.claude/hooks/infrastructure/enforcement/rules/`, retired rule files left on disk continue executing and break `hooks:typecheck`.
- **Simplest fix:** In `runUpdateWithGenesis` (`run-factory-update.ts:787-798`), also add `(p, h.mode, h.blob)` to `wanted` for non-protected `headTree` paths where `!incomingTree.has(p)`; and in `ownedPaths` (`:327-331`) + `planUpdate` (`:368-371`), when `input.installed === null` and `n === undefined`, if `input.shipped.has(tupleOf(h))` (proving the exact file in `HEAD` was shipped by a historical framework release and never locally modified), emit `{ kind: "remove", path: p }`. Also support a `--prune-retired` flag (or always prune unmodified historical-release blobs outside `incomingTree`) so consumers that *already* ran their first update and wrote `.claude/installed-release` get cleaned up on their next `framework:update`.
- **Size:** `small`

#### `#256` — Effort guard blocks `lane: script` skills called via `Skill` tool with `effort-pin-missing`
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/hooks/pretool/pretool-skill.ts:225-250, 273, 419` calls `getSkillEffortPin` (`.claude/hooks/infrastructure/skill-registry.ts:451-460`) and `evaluateDispatch` (`.claude/hooks/infrastructure/effort-guard.ts:97-99`), which blocks with `effort-pin-missing` whenever `effort` is absent in `SKILL.md` frontmatter, and prints a hint telling the user to add `model` and `effort` frontmatter (`pretool-skill.ts:71`).
  - Meanwhile, `.claude/workflow/scripts/contracts-verify.ts:386-391, 621-632` forbids `effort` on any skill without `context: fork`.
- **Simplest fix:** Duplicate of `#192` — fold directly into open chart `issues/chart/script-lane-effort/` (skip the effort-pin guard in `pretool-skill.ts:225-250` when `skill.context !== 'fork'`).
- **Size:** `one-line`

#### `#257` — `seo-spider` `full` export tier omits `Images:All`, `Content:All`, `Pagination:All`, `JavaScript:All`, and per-header security exports
- **Present on `main`:** `yes`
- **Evidence:**
  - `integrations/seo-spider/shared.ts:158-178` (`EXPORT_TIER_FLAGS.full.exportTabs`) exports `Internal:All`, `External:All`, `Response Codes:All`, `Page Titles:All`, `Meta Description:All`, `Meta Keywords:All`, `H1:All`, `H2:All`, `Canonicals:All`, `Directives:All`, `Hreflang:All`, `Structured Data:All`, `Sitemaps:All`, `Security:All`, `URL:All` — omitting `'Images:All'`, `'Content:All'`, `'Pagination:All'`, and `'JavaScript:All'`.
  - `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:100-121` (`images-all` at `:112`, `content` at `:117`, `pagination` at `:118`, `javascript` at `:120`) and `docs/consumer-design-notes.md:54, 68, 72, 76` require those 4 CSVs, and `:115` expects per-header security findings that Screaming Frog only emits via its `Security:Missing * Header` filter tabs (not `Security:All`).
- **Simplest fix:** Add `'Images:All'`, `'Content:All'`, `'Pagination:All'`, `'JavaScript:All'`, and the 5 `Security:Missing * Header` filter tabs (`Missing HSTS Header`, `Missing Content-Security-Policy Header`, `Missing X-Content-Type-Options Header`, `Missing X-Frame-Options Header`, `Missing Referrer-Policy Header`) to `EXPORT_TIER_FLAGS.full.exportTabs` in `integrations/seo-spider/shared.ts:158-175`, and update `spider-findings-ingest.md:115` to read those missing-header CSVs.
- **Size:** `small`

#### `#258` — Blueprint walk cannot leave phase 0 `project-init` (`skill: manual`, `checkpoint: false`, `actor: system`)
- **Present on `main`:** `yes`
- **Evidence:**
  - All 4 blueprints (`advertising-landing-page.md:14-17`, `local-business-website.md:15-18`, `national-brand-website.md:15-18`, `ecommerce-website.md:16-19`) declare phase 0 as `name: project-init, skill: manual, checkpoint: false, actor: system`.
  - When `enter-blueprint.ts` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:837-845`) enters at index 0, `armManualCheckpointGateForPhase` (`:217`) returns `null` because `entered.checkpoint !== true`.
  - From that state, every legitimate exit path refuses:
    - `posttool-core.ts:125-140` never matches `phase.skill === 'manual'`.
    - `advance-phase.ts:750-754` refuses `--from project-init` with `'this phase advances from its completion'` because `blueprintPhaseRecords` (`:134-153`) finds no `skill_dispatches` record for `project-init`.
    - `resolveCheckpointGate` (`hook-state-checkpoint.ts:477-483`) refuses because `checkpoint_gate` is `null`.
    - `enter-blueprint.ts --at info-gathering` (`:791-793`) refuses with `ENTRY_PHASE_NOT_DECLARED`.
  - Moreover, the prose in Phase 0 of all 4 blueprints (`advertising-landing-page.md:414-417`, `local-business-website.md:618-633`, etc.) instructs the operator to run `/admin-project-init`, `/admin-activate-workspace`, and `/admin-select-blueprint`, which have *already run* by the time `enter-blueprint.ts` executes!
- **Simplest fix:** Delete the vestigial `project-init` phase 0 from the 4 blueprints so `info-gathering` is phase 0 (and ensure `enter-blueprint.ts` / `admin-select-blueprint` creates `/.spec/shared/business/{brand,offers,compliance,integrations}` if absent), OR have `enterBlueprintChecked` (`hook-state-checkpoint.ts:837-845`) and `advance-phase.ts:750` treat an index-0 `skill: manual, checkpoint: false` phase as already satisfied upon blueprint entry. Deleting the vestigial phase 0 removes the dead concept entirely.
- **Size:** `small`

#### `#259` — `advertising-landing-page` blueprint blocks at `copy-prep`: `write-draft-landing-copy` requires `wireframe_path` but no phase produces one
- **Present on `main`:** `yes`
- **Evidence:**
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:26-35, 497, 1356` has no wireframe phase (replacing wireframing with `copy-prep` section sequencing).
  - Yet `.claude/skills/write-draft-landing-copy/SKILL.md:21-23, 118, 163` declares `wireframe_path` under `inputs.required`, and neither `subroutines/prep/*.md` nor `subroutines/sections/*.md` has YAML frontmatter `inputs:` overrides.
  - Consequently, `.claude/hooks/infrastructure/handoff-resolver.ts:145-168` (`activeRequiredEntries`) and `validate-handoff-schema.ts` require `wireframe_path` on both `copy-prep` (`route: prep`) and `copy-execution` (`route: execution`), halting with `status: MISSING, producer_skill: null`.
- **Simplest fix:** Move `wireframe_path` from `inputs.required` to `inputs.optional` in `.claude/skills/write-draft-landing-copy/SKILL.md:20-52`, and update `SKILL.md:118, 163` and `subroutines/sections/*.md` so section structure is read from `prep/section-sequence.md` when `wireframe_path` is omitted.
- **Size:** `small`

---

## 2. Grouping

### A. Fold into Existing Open Charts (5 reports)
1. **`script-lane-effort` (open chart for `#192`):**
   - Fold **`#256`** (and `#240` side item `admin-project-status` `effort-pin-missing`). Exact duplicate of `#192`.
2. **`emdash-convert-fit` (open chart for `#186`):**
   - Fold **`#233`**. `#186` already charts the EmDash converter (`build-seed.ts`, `block-map.json`, `block-mapping.ts`) for real project sections (`custom`, `offer_block`, `faq` heading). Adding project-extensible block-map / passthrough section roles belongs in the same converter pass.
3. **`form-uploads` (open chart with `forks/botpoison-csp.md`):**
   - Fold **`#246`**. `issues/chart/form-uploads/forks/botpoison-csp.md` is already modifying `formsContributions` in `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` for Formspark/Botpoison CSP rules.
4. **`workers-deploy-run` (open chart for `#175`, `#176`, `#177`):**
   - Fold **`#251`** (nullable `zone_id` during `prep`) and **`#254`** (preserve `analytics-config.yaml` security headers and preview `X-Robots-Tag: noindex` in `public/_headers`; Part C `output_dir` is already `#176`).

### B. Duplicate of Locked / Handed-Off Work (1 report)
- **`#244` (`finished-site-review` `BROWSER_UNAVAILABLE`):**
  - Already locked and resolved by handed-off charts `browser-core-path` (`forks/fallback-gate.md:60-66` G1/G2/G6) and `blepsis-repo` (external `blepsis` repo + exact install command in `page-measure.mjs:23, 505`). Only a 1-line stderr prefix pass-through in `run-site-capture.ts:145` remains, which can fold into `astro-content-and-audit-parsers` or close directly.

### C. New Charts to Write (5 charts covering 22 reports)

1. **`workflow-resume-and-gates` (`#240`, `#241`)**
   - **Observable outcome:** An in-progress project can run `framework:update`, reconcile its blueprint phase index/entry timestamp, accept residue or re-run verification gates with slash-prefixed or `output_path` handoffs, and invoke skills without getting stuck in an unclosable phase or open dispatch.
   - **Reports:** `#240` (all 4 core items + `package.json` bun devDependency + `verify-csp-freshness.ts` `--dist-root`), `#241` (slash-command vs `Skill` tool dispatch lifecycle).

2. **`blueprint-entry-and-landing-copy` (`#258`, `#259`)**
   - **Observable outcome:** A newly initialized blueprint walk starts cleanly at `info-gathering` without deadlocking on phase 0 `project-init`, and `advertising-landing-page` runs through `copy-prep` and `copy-execution` without requiring a nonexistent wireframe.
   - **Reports:** `#258`, `#259`.

3. **`emdash-launch-bringup` (`#232`, `#234`, `#235`, `#236`, `#237`, `#239`)**
   - **Observable outcome:** EmDash CMS can be added to a site (including an already-live site without clobbering production during bring-up), built locally with `SITE`, provisioned with repo connection/build trigger and D1 `--location`, claimed before `/` liveness is probed, and cleanly recovered via `--recover-gate-close` if bring-up fails.
   - **Reports:** `#232`, `#234`, `#235`, `#236`, `#237`, `#239`.

4. **`forms-pipeline-parity` (`#238`, `#245`, `#247`, `#248`)**
   - **Observable outcome:** Sites with or without forms pass composition Gate 12 (`{ literal: "formspark" }`), composition coverage (`binding.shown`), status-page generation + architecture verification (`StatusPanel.astro`, `status-lead.js`, default status JSON), `forms-declaration` deliverable verification, and Formspark settings re-apply (`--reapply`).
   - **Reports:** `#238`, `#245`, `#247`, `#248`.

5. **`release-and-update-hygiene` (`#249`, `#250`, `#255`)**
   - **Observable outcome:** Publishing `release` excludes `.github/workflows/release-branch.yml`, `framework:update` prunes retired historical framework files even when `.claude/installed-release` was absent (or written after a markerless migration), and `integrations/lens` ships the `pull-asset` command in the framework snapshot.
   - **Reports:** `#249`, `#250`, `#255`.

6. **`astro-content-and-audit-parsers` (`#242`, `#243`, `#244` 1-liner, `#252`, `#253`, `#257`)**
   - **Observable outcome:** Template extraction (`faq` heading, bold-period list items) and verification/audit checkers (`render-coverage`, `meta-plan-summary.js`, `seo-spider` full export tabs, `MedicalSpa` schema guide, `run-site-capture.ts` `BROWSER_UNAVAILABLE` prefix) produce zero false-positive failures on compliant sites.
   - **Reports:** `#242`, `#243`, `#244` (1-liner), `#252`, `#253`, `#257`.

---

## 3. Material Forks

### Fork 1 (`#232`): How should `emdash-cms` launch when a site is already live on a custom domain?
- **Option A (Pick — Staging Worker + Cutover at `deployment-go-live`):** When `config.go_live?.completed_at` is set (or always during `cms-launch`), `cms-launch` deploys and verifies EmDash on a separate staging worker (`<worker.name>-cms`) on `workers.dev`, and only cuts over the production worker / `custom_domains` in `deployment-go-live` after `cms-verify` succeeds. Also allow `admin-select-extensions` / `admin-design-mini-blueprint` to attach `emdash-cms` phases into a post-go-live mini-blueprint walk.
  - *Why:* Zero production downtime; if conversion, seed import, or visual verification fails, the live static site on the custom domain is untouched.
  - *What it could break or invite later:* Creates a temporary `<worker.name>-cms` worker that must be deleted on cutover or abort so the account does not accumulate orphan workers.
- **Option B (Mutate Production Worker In Place, Only Re-open Extension Selection):** Allow attaching `emdash-cms` after `site-client-review`, but keep `runEmdashBringUp` deploying directly to `config.worker.name`.
  - *What it could break or invite later:* Every post-go-live CMS migration takes down the live custom domain with an unseeded 500 worker (`#237`) and `SITE` set to `workers.dev` until `cms-launch`, `cms-verify`, and `deployment-go-live` finish.

### Fork 2 (`#233`, inside `emdash-convert-fit`): How should `dev-build-emdash` handle section roles beyond the 13 kit roles?
- **Option A (Pick — Project Overlay + Shape-Derived Passthrough Fallback):** Allow `<projectDir>/src/emdash/block-map.json` to extend/override kit rows, AND when a section's role/component has no explicit row, auto-derive a 1:1 passthrough block-type row from the extracted section JSON keys and component name (keyed by component slug rather than collapsing by role).
  - *Why:* `adapters.ts:206-223` (`foldFields` / `blockToSectionProps`) is already generic. Auto-deriving passthrough rows removes the failure class (`ROLE_UNMAPPED` and multi-component role collisions) with zero boilerplate for standard custom sections, while still allowing an explicit project `block-map.json` when custom EmDash field hints are wanted.
  - *What it could break or invite later:* Auto-derived fields default to basic string/repeater types in the EmDash admin UI unless overridden in `<projectDir>/src/emdash/block-map.json`.
- **Option B (Explicit Project `src/emdash/block-map.json` Only):** Require every project with a custom role (`custom`, `offer_block`, etc.) to hand-author `<projectDir>/src/emdash/block-map.json`.
  - *What it could break or invite later:* Every new section role still halts `cms-convert` until the agent authors another schema mapping file by hand.

### Fork 3 (`#240.1`): How should a blueprint walk recover when `framework:update` shifts phase indices in the blueprint?
- **Option A (Pick — Automatic Name-Based Tuple Reconciliation):** When `readEffectivePhaseSnapshot` / `advanceFromChecked` (or `run-factory-update.ts`) sees `resolution.phases[snapshot.currentPhaseIndex]?.name !== snapshot.phase`, look up `resolution.phases.findIndex(p => p.name === snapshot.phase)`. If found uniquely, update `current_phase_index` in `state.md` (and backfill `phase_entered_at` if `null`) automatically.
  - *Why:* `state.md` stores both `phase` (name) and `current_phase_index`. Phase names are stable across blueprint edits; array indices shift whenever a phase is inserted earlier in the blueprint. Reconciling the index from the phase name eliminates manual recovery after `framework:update`.
  - *What it could break or invite later:* If a blueprint *renames* the active phase itself, name lookup returns `-1`; in that case only, require an explicit `--reconcile-phase <new-name>` command that preserves walk history.
- **Option B (Manual CLI Flag `enter-blueprint.ts --reconcile`):** Keep failing in `advance-phase.ts` and require the operator to run a recovery command.
  - *What it could break or invite later:* Every `framework:update` that adds a phase to a blueprint breaks all in-flight consumer repos until manual intervention.

### Fork 4 (`#241`): How should user-typed `/<skill> <handoff.json>` slash commands be handled?
- **Option A (Pick — Register Dispatch in `UserPromptSubmit` When Valid, or Block Up Front):** In `userprompt-controls.ts`, when the user submits `/<skill> <path>.json` for a workflow skill (`argument-kind: handoff`), either run the pretool handoff-registration check right there so `state.skill_dispatches` is populated before the inline prompt runs, OR block/intercept at `UserPromptSubmit` with an instruction that triggers the `Skill` tool call before any work happens.
  - *Why:* Fails or registers *before* 20 minutes of skill work runs, instead of failing at the final step when writing `logs/<skill>/...` (`validate-log-route.ts:92-99`).
  - *What it could break or invite later:* If registered inline on `UserPromptSubmit`, `skill-completion.ts` must also run on `PostToolUse` of the log write (or `Stop`) to close the dispatch. Intercepting at `UserPromptSubmit` and routing through the `Skill` tool avoids duplicating completion hooks.

### Fork 5 (`#245`): How should `forms-declaration` behave when a site has no forms or no `offer_slug`?
- **Option A (Pick — Always Write `forms.yaml` with `forms: []`; Remove Unconditional `offers.yaml` from `outputs_written`):** Have `forms-declaration` always write `forms.yaml` (`schema: forms-config-v1`, `forms: []`) so downstream consumers (`write-policy.ts`, `generate-status-pages.mjs`, deliverables) have a single canonical file, and remove `offers.yaml` from `forms-declaration.md`'s unconditional `outputs_written` (since `offers.yaml` lives in the parent directory and is only touched when `offer_slug` is present).
  - *Why:* Per `learnings/LESSONS.md`, unconditional `outputs_written` must match unconditional writes, and all outputs in a subroutine with `deliverable_dir` must live under `deliverable_dir`. Writing `forms: []` is simpler and more uniform than conditional existence.
  - *What it could break or invite later:* Scripts reading `forms.yaml` (`write-policy.ts`, `generate-status-pages.mjs`) already handle `forms: []` cleanly (verified: `write-policy.ts:130` returns `[]`, `generate-status-pages.mjs:142` exits 0 with `SKIPPED_NO_FORMS`).

### Fork 6 (`#258`): Delete phase 0 `project-init` from the 4 blueprints or auto-advance it?
- **Option A (Pick — Delete Phase 0 `project-init` from All 4 Blueprints):** Remove the `project-init` entry from the phase table and prose of `advertising-landing-page.md`, `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md` so `info-gathering` is phase 0, and ensure `enter-blueprint.ts` creates `/.spec/shared/business/{brand,offers,compliance,integrations}` on entry.
  - *Why:* Phase 0's prose tells the operator to run `/admin-project-init`, `/admin-activate-workspace`, and `/admin-select-blueprint` — all of which have *already completed* before `enter-blueprint.ts` runs. Deleting the vestigial phase is simpler than teaching the state machine a special case for a phase that has no work.
  - *What it could break or invite later:* Shifts phase indices by `-1` in the 4 blueprints, which makes landing Fork 3 (`#240.1` automatic name-based index reconciliation) first or together essential so existing walks automatically adjust their `current_phase_index`.
- **Option B (Auto-advance `skill: manual, checkpoint: false` in `enter-blueprint.ts` / `advance-phase.ts`):** Keep `project-init` at index 0 and have `enterBlueprintChecked` immediately advance to index 1.
  - *What it could break or invite later:* Preserves phase index numbers, but keeps a dead phase in every blueprint and status display.

---

## 4. Pitfalls Over the Work's Lifetime

1. **Verifiers and hooks must share one path-normalization and residue-disposition helper (`learnings/LESSONS.md` — *"Verifier boundary"* / *"Generator / checker parity"*):**
   - In `#240.2` and `#240.3`, `advance-phase.ts:604-610` and `verification-gate-failure.ts:35-38` check `residueDisposition`, while `skill-completion.ts:254-258, 1113-1138` does not; `skill-completion.ts:510-516` calls `resolveRepoPathField`, while `resolveGateProjectPath` (`:970-978`) and `resolveGateArg` (`:1029-1054`) do not.
   - **What removes it:** Extract one shared helper for gate input path resolution (`resolveRepoPathField` + `output_path` fallback) and one shared helper for filtering findings against `residueDisposition(state, problem.id, currentFreshness)`, used identically by `skill-completion.ts`, `recheck-completion.ts`, `advance-phase.ts`, and `verification-gate-failure.ts`.

2. **Refreshing residue bindings on acceptance (`#240.4`):**
   - When an agent fixes a build issue and rebuilds (`website/.build-published.json` gets a new `build_id`), `bindingsCurrent` (`residue-triage.ts:359-375`) marks existing `triage_problems` as `void`. If `record-residue-acceptance.ts:127-149` records an acceptance without refreshing `problem.bindings` to the current workspace/build freshness, `verification-gate-failure.ts:60-71` (`unmatchedProblems`) immediately blocks the next `Skill` PreToolUse call.
   - **What removes it:** `record-residue-acceptance.ts` must snapshot and write current `collectCurrentFreshness` bindings onto the accepted problem at acceptance time, and `runVerificationGates` must clear prior findings for `(skillName, gate.id)` before recording a gate rerun's output.

3. **Single writer for `public/_headers` (`#246`, `#254` — `learnings/LESSONS.md` *"Single source of truth"*):**
   - After `csp-authority` made `write-policy.ts` overwrite `public/_headers` (`:380`), `dev-cf-workers-deploy`'s `loadAnalyticsHeaders` (`deploy-core.ts:1222-1235`) became dead code and security headers + preview `X-Robots-Tag: noindex` silently disappeared.
   - **What removes it:** Keep `write-policy.ts` as the single generator of `_headers` (reading `security.headers` from `analytics-config.yaml` and optional preview host `noindex` from `deploy.yaml` / CLI flag), and delete the dead `loadAnalyticsHeaders` function from `deploy-core.ts` so there is no second competing `_headers` writer.

4. **Generator and architecture checker parity (`#247`, `#248`, `#252` — `learnings/LESSONS.md` *"Generator / checker parity"*):**
   - `generate-status-pages.mjs` emitted inline HTML into `src/pages/*.astro` that `verify-astro-architecture.js` Check 2 forbids; `forms-provision` used `{ literal: "formspark" }` that Gate 12 rejects; `extract-template-family.ts` omitted `entry.heading` on `faq` that `section-shape-contract.ts` requires.
   - **What removes it:** Run `verify-astro-architecture.js`, `check-candidate-bindings.js` (Gate 12), and `verify-composition-coverage.js` directly in the unit/wiring tests of `generate-status-pages.mjs`, `run-formspark-build-wiring-proof.ts`, and `extract-template-family.ts`.

5. **Historical release pruning after markerless update (`#255`):**
   - Consumers who already ran `framework:update` once under the markerless genesis path now have `.claude/installed-release` written on disk *alongside* 363 retired files. If `#255` only fixes the `installed === null` branch, those already-migrated consumers will still keep the 363 retired files forever!
   - **What removes it:** In `run-factory-update.ts`, either run the `shipped`-tuple retirement check whenever a file in `headTree` is absent from `incomingTree` (even when `installed !== null`, if `shipped.has(tupleOf(h))`), or bump a migration check / `--prune-retired` pass so repos that already wrote `.claude/installed-release` also purge unmodified historical framework files.

---

## 5. Order of Execution

1. **First — Unblock Active Walks & Skill Dispatch (Immediate Force Multipliers):**
   - **Open chart `script-lane-effort` (with `#256` & `#240.5a`):** 1-line fix in `pretool-skill.ts:225-250`; unblocks all 9 `lane: script` skills across every repo immediately.
   - **`release-and-update-hygiene` (`#250`, `#255`, `#249`):** Fixing `release-branch.yml` (`#250`) and retired-file pruning (`#255`) ensures every subsequent `framework:update` cleanly removes retired enforcement rules and `.github/workflows/release-branch.yml` from consumer repos without git push or typecheck failures.
   - **`workflow-resume-and-gates` (`#240`, `#241`):** Unblocks in-flight projects resuming after `framework:update` and prevents stuck dispatches / unclosable phases.
   - **`blueprint-entry-and-landing-copy` (`#258`, `#259`):** Unblocks every newly initialized blueprint walk at phase 0 (`#258`) and unblocks `advertising-landing-page` at `copy-prep` (`#259`). *(Note: if `#258` deletes phase 0 `project-init`, land `#240.1` name-based phase index reconciliation in the same or preceding commit so existing walks reconcile their shifted index automatically.)*

2. **Second — Unblock Build, Forms & Verification Gates:**
   - **Open chart `form-uploads` (with `#246`)** + **`forms-pipeline-parity` (`#238`, `#245`, `#247`, `#248`):** Unblocks composition Gate 12, status page generation, `forms-declaration` on form-free/offer-free sites, post-submit CSP redirects, and Formspark recipient updates.
   - **`astro-content-and-audit-parsers` (`#242`, `#243`, `#244` 1-liner, `#252`, `#253`, `#257`):** Eliminates false-positive gate failures in `extract-template-family.ts`, `render-coverage`, `meta-plan-summary.js`, and `test-audit-technical-seo`.

3. **Third — Unblock Deploy & EmDash CMS Migration:**
   - **Open chart `workers-deploy-run` (with `#251`, `#254`)**: Unblocks `workers.dev`-only `prep` (`zone_id: null`) and restores security + preview `noindex` headers in `_headers`.
   - **Open chart `emdash-convert-fit` (with `#233`)** -> **`emdash-launch-bringup` (`#232`, `#234`, `#235`, `#236`, `#237`, `#239`):** Once converter section roles (`#233`) and deploy prep (`#251`) are in place, `emdash-launch-bringup` makes `cms-launch` build with `SITE` (`#234`), provision missing triggers (`#236`) and D1 location (`#239`), seed before `/` liveness (`#237`), recover gates safely (`#235`), and stage without overwriting a live production worker (`#232`).

---

## 6. Surprises, Contradictions, Out-of-Scope & Low-Confidence Items

1. **Surprise in `#249` (`integrations/lens/commands/pull-asset.ts` does not exist in `framework`):**
   - Seed `#249` states *"Commit `76b36b75f` added `integrations/lens/commands/pull-asset.ts`"* and assumes only `config.yaml` and `index.ts` are missing two registration lines. On `main` (`176e96f2d`), `git cat-file -t 76b36b75f` fails and `integrations/lens/commands/pull-asset.ts` does **not** exist in the framework repo. Commit `76b36b75f` was authored locally inside the consumer repo (`tamdoma/websites`), and `run-factory-update.ts` left the untracked file alone while flagging `config.yaml` and `index.ts` as `localEdits`. Charting `#249` therefore requires porting/writing `pull-asset.ts` into the framework repo, not just adding 2 registration lines.

2. **Reopened Lock in `#250` vs `issues/closed/framework-update-snapshot/chart/forks/ownership.md`:**
   - The closed chart `framework-update-snapshot` (`forks/ownership.md:7-10`) explicitly decided to keep `.github/workflows/release-branch.yml` in the `release` snapshot under the assumption that `on: push: branches: [main]` made it harmless in consumers. `#250` disproves that assumption with new operational evidence: GitHub rejects `git push` from consumer environments whose OAuth token lacks the `workflow` scope whenever `.github/workflows/*` is touched, and `framework:update` blocks if the consumer deletes the file locally. This justifies superseding that fork with the 1-line exclusion in `.github/workflows/release-branch.yml:39`.

3. **Already-Locked Scope in `#244` vs `browser-core-path` and `blepsis-repo`:**
   - Seed `#244`'s suggestion to add `@playwright/test` to `package.json` or auto-install `blepsis` during `framework:update` directly contradicts the locked decisions in `issues/chart/browser-core-path/forks/fallback-gate.md:60-66` (G1, G2, G6) and `issues/chart/blepsis-repo/`, which made `blepsis` a standalone tool on `PATH` and added the exact install command to `page-measure.mjs:23, 505`. Only the 1-line `CAPTURE_FAILED: ` stderr prefix in `run-site-capture.ts:145` should be changed.

4. **Already-Migrated Consumer Trap in `#255`:**
   - A naive fix for `#255` that only changes the `if (input.installed === null)` branch in `run-factory-update.ts` will **not** clean up consumer repos that already ran `framework:update` once and now have `.claude/installed-release` committed alongside 363 retired files. The fix must also prune paths in `headTree` that are absent from `incomingTree` and match `shipped` historical release blobs even when `.claude/installed-release` is already present.
