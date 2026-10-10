# Map C (consultant, blind)

Repo HEAD abf845de2, read 2026-10-10. All citations are live main. Tiers: operator, practitioner (seed reporter or consumer run), better-than-training (web/docs), model (my knowledge).

## 1. Seed verification

| Seed | Status | Evidence |
|---|---|---|
| #176 | real | `deploy-core.ts:341-345` `assetsDirectoryFor` takes repo-root-relative `output_dir` and halts otherwise; `emit-deploy-config.md:86-89` input text names neither base; `kit/quickref.md:44` example `output_dir: dist` beside a subdirectory reading. |
| #177 | real | `runPrep` (`deploy-core.ts:1826+`) never calls `readRegistry`; bring-up does (`:2579`) via `readYaml(..., registrySchema)` (`:707`); schema requires `workers_dev_subdomain` (`deploy-accounts.schema.json:13`). Prep writes `workers_dev_url` unchecked (`:369,399`). Schema check is a plain throw, not `halt(INVALID_CONFIG)`. |
| #178 | real | Static bring-up path `:2579-2600` goes deploy → `connectRepository` with no `ls-remote`; `verifyRemoteProductionCommit` exists (`libraries/repo-provision.ts:214-216`) but is called only from review deploy (`:2093`). `builds-wiring.md:3` still says "already pushed". |
| #179 | real | `check-credentials.md:232` uses `AskUserQuestion` (a fork cannot); `business-write-gate.ts:280,321` opens business writes only in info-gathering or for a declared output with `agentId`; `arch-create-analytics-config/SKILL.md` declares no `google-analytics.yaml` output; blueprint `local-business-website.md:1252,1549` requires the file to exist. |
| #180 | real | `execute-api-sequence.md:8-16` requires `desired_state`, `workspace_path`, `container_path`; route `execute` = `[apply/execute-api-sequence, apply/declined-import]` (`SKILL.md:175-177`); routed subroutine manifests replace the skill manifest (LESSONS 2026-09-12). |
| #181 | real | `skill-completion.ts:1010-1025` `resolveGateArg` binds `log_path`/`deliverable_dir` raw from handoff outputs; no `resolveRepoPathField`. `verify-analytics-apply.js:73` `path.resolve`s it. (Function was renamed from `resolveTemplateValue`; defect unchanged.) |
| #183 | real | `dev-cf-workers-deploy/SKILL.md` routes: default/prep/bring-up/go-live only; blueprint pins `route: bring-up` on `deployment-bringup` (`local-business-website.md:233`) and `:1203` dispatches that phase with `deploy_action: review_deploy`. `SKILL.md:211` fallback to action only fires when the route has no entries. |
| #184 | real | `audit-core.ts:143-144` `urls?`, `:923-925` filters `dilutors.urls`; producer example `dilutors.example.info_or_blog.json:10` has `pages`. No probe. |
| #185 | real on paper | `preflight/index.ts:87` `["whoami","--json"]`; `data/wrangler-version.txt` = `4.54.0`. Wrangler not installed in this checkout, and no web source confirms when `whoami --json` landed (searched 2026-10-10). Practitioner evidence only (reporter ran it). `dev-cf-workers-deploy` never calls whoami; it uses the registry's `resolved_account_id` (`deploy-core.ts:2534`). |
| #186 | real | `write-profile.ts:339-342` literal siteTitle; `:443` reads `site-chrome.json`; `:588` `startsWith(".")` guard; `:50` `STATIC_FAMILIES`; `:52` `CHROME_FILES`. |
| #188 | partly fixed / partly stale | Point 1 stale as written: network root config is `network-config.json` by contract (`run-drip-cadence.ts:773`, `cast-satellite-status-report/scripts/lib/state-types.ts:140`, `admin-satellite-publish-cadence/SKILL.md:33`); `satellite-network-config.json` is the control-root operator config (`workspaces/seo/satellite-network/lib/network-paths.ts:17`). Two files, two roots; the engine reads a file nothing in the v2 blueprint writes (grep: only fixtures, teardown, status report). Point 2: page-inventory removed by cadence-apply (closed, plan D13), pools still required (`run-drip-cadence.ts:787` `approved_authority_pool_path`), no producer. Point 3 real: `:595` `local-deterministic`, `:660` `seasonal guide`, `:715` `old-dilutor.example`. |
| #190 | real | `fixture-harness.ts:21-23`, `replay-consumer.ts:41,61`, `root-meta.fixtures.ts:19`, `schema-gate.fixtures.ts:14`, `transition-*.fixtures.ts:27` use `new URL(...).pathname` (percent-encoded); `network-fixture.ts:332` unquoted `BUN_OPTIONS=--preload <path>`. No `fileURLToPath` in those tests. verify-speed CHART Off route names #190 as separate. |
| #191 | fixed on main | 79465165d (2026-10-07) deleted `pretool-bash-astro-init.ts` and 563 lines of `browser-policy.ts`; `classifySegment`/`BLEPSIS_PATH_TOKEN_PATTERN` gone; remaining static pattern (`browser-policy.ts:43`) matches only `node|bun ... blepsis.mjs`. Operator 2026-10-07 "2a" stands. Close at intake once the release carrying 79465165d ships. |
| #192 | real | `skill-registry.ts:450-458` returns null pin when `effort` missing; `effort-guard.ts:97-98` blocks null; nine `lane: script` skills carry `model:` only (e00fd7e46 "drop effort pins from inline skills, gate checks to forks" removed them). Guard still runs for inline/script dispatch (`pretool-skill.ts:181-229`). |
| #193 | real | `render-page.ts:462,492,495` canonical/og:url `siteUrl+urlPath`; `site-dist.ts:355,358,870`; `cf-workers-deploy/index.ts:105-108` assets block has no `html_handling`. Workers default `auto-trailing-slash` serves `/about/index.html` at `/about/` and 307s `/about` (model, Cloudflare static-assets docs). |
| #194 | real | Schema `const "0.6.0"`, `additionalProperties: false` (`satellite-network-config.schema.json:6,37-38`); runbook `:91` freezes 0.3.0 ledgers to shutdown; `admin-satellite-decommission/SKILL.md:39` regenerates STATUS.html; status report validates config against that schema (`cast-satellite-status-report/scripts/lib/paths.ts:16`). Blueprint `satellite-network.md` deleted (3c0a2ce8f remove-legacy-route); `runbook.md:6,12,89` name only v2; no state.md migration found. Decommission on a 0.3.0 network is unverified by the reporter and by me. |
| #195 | 1 and 2 superseded, 3 real | 1: `validate-placeholders.ts` and `TEMPLATE_PATHS` no longer exist (placeholder-scope closed 2026-10-07, lexical blocking retired). 2: `image-slot-coverage/scripts/lib/handoff.ts:197-204` now binds `inputs.dist_root` only (verifier-boundaries `dist-root-binding`); the `deliverable_dir` fallback is gone. 3: `repo-paths/index.ts:117,131` `REPO_ROOT_MARKERS = {.spec,.claude,.temp}`; `/website/...` still resolves native-absolute; no `isRepoRootSegment`. Consumer still carries the diff → `unmatched-overlap` persists for file 3 and, until the consumer rebases, for 1 and 2 too. |
| #196 | real | `backup-site.ts:148` plain `d1 export --remote --output`; fixture `export-raw.sql` has FTS migration rows (`:40,65`) but no virtual table. D1 export refusing FTS5 is consistent with SQLite dump semantics (better-than-training: sqlite.org forum on FTS5 dumps; Cloudflare docs list `--table/--no-schema/--no-data` filters). |
| #197 | real | `backup-site.ts:157` `gitShow(ctx.repoRoot, commit, "package.json")`; `run-restore-drill.ts:205` installs at worktree root; no `repo_subdirectory` in any fleet script. |
| #198 | real | `run-schedule-install.ts:57,79` unquoted `ExecStart=`. systemd splits on whitespace and expands `%` (model). |
| #200 | real | same units set no `Environment=PATH`; `run-backup.ts:57,74` and `run-health.ts:51,68` spawn bare `"bun"`. |
| #201 | partly covered | `verify-nav-closure.js:92,164` flags dangling nav hrefs from the navigation spec only; no dist-wide internal href check (breadcrumbs, body). `test-audit-technical-seo` content-cluster check is planning-side. |
| #202 | real | `kit/pattern-optimized-image-template.astro` is local-image only; `performance-checklist.md:145,662` are checkbox prose; no remote-image rule or byte gate. |
| #203 | real | no "stretched link"/tap-target rule in `design-create-components` or `dev-build-astro/kit`; only impeccable reference prose (`impeccable-design-contract/reference/critique.md`). |
| #204 | real | `ecommerce-website.md` has no first-screen rule; render checks don't measure it. |
| #205 | real | `ecommerce-website.md:613,642,735` product intake lists price/specs/images only. |
| #206 | out of repo | Framework has no browser-core/blepsis skill dir; blepsis lives at `/home/ivan/Work/infra/blepsis` (`scripts/render.mjs:346` `--headless=new`; `cdp-core.mjs:1642` notes headless mouseWheel never resolves). Hidden-tab behaviour is a blepsis runtime fact. |
| #207 | real, half out of repo | Framework side: `issues/config.yaml` `checks` lack lint/typecheck/schema-bumps (confirmed) and `merge_covers` unset. Orchestration side (DRIFT, BASE, admission) is seeded in akrogon (`akrogon/issues/seeds/62-68,71,72`). |
| #208 | real, narrow | `run-fixtures.ts:200-216` walks `.claude/skills` and `.claude/workspaces/seo/satellite-network` and skips only `/test/`, `/examples/`, `/fixtures/`, `/renderers/`; 40 test files write `.temp/` (repo root, outside the walked roots). The one confirmed race (fixture beside source) is fixed in 5b7da1ff5. Residual class: any test writing under `.claude/skills/**` outside those four dirs. verify-lanes plan `:70` admits its shared-write list is static. |
| #209 | real | `package.json:165-166` `--no-exit-on-error` on `framework:verify`, `:fast`, `:core`. |
| #210 | real, door step | `issues/config.yaml` has no `merge_covers`; akrogon supports it (`akrogon/src/config.ts:50-73`, `docs/guide/merge.md:3`). verify-speed round 4 fork 3 already specified the exact operator step: `merge_covers: [parity, contracts, test, test_changed, selftest]`. Not a leaf. |
| #211 | real | `run-with-root-state-guard.ts` records no duration; verify-lanes 2a recorded one run in the leaf, not per run. |
| #212 | real | `config.yaml` `test`/`test_changed` = parity && contracts; `run-test-changed.ts` and `test-changed-ownership.json` exist and are wired as `test:changed` (`package.json:11`) but not in config; akrogon `brief-template.md:37` tells workers to run only `test_changed`. |

## 2. Destinations

Dependency orders work; file overlap does not. Each destination is one chart.

### T1 workers-deploy blueprint run (#176, #177, #178, #183)
Why together: one blueprint pass through deployment-prep → bringup → site-client-review hits all four in sequence; each is a contract gap between what prep accepts/writes and what the next phase reads. No ordering between them.

Forks:
- F1 `output_dir` base: (a) repo-root-relative, intake seed changed to match, text says so; (b) subdirectory-relative, prep rewrites to repo-root for the closure check. (a) matches `assetsDirectoryFor` today and quickref; (b) matches what prep writes to wrangler and the intake seed. Either way the input description and quickref must name the base. (b) invites a second mapping for `/` subdirectory.
- F2 registry validation moment: (a) prep validates registry with `registrySchema` and checks `workers_dev_url` = `<name>.<subdomain>.workers.dev`, halting typed; (b) bring-up only, but typed `INVALID_CONFIG` plus stale-error-file replacement. (a) moves the failure before the checkpoint; it also means prep needs `registry_path` as an input (check handoff schema).
- F3 remote-branch proof: (a) preflight `ls-remote` + require `repo_subdirectory` at remote tip == local HEAD, typed halt, no Cloudflare mutation; (b) bring-up pushes via `pushProductionBranch` like review deploy. (b) changes bring-up from read-only on git to a writer; blueprint step commits are local so (b) is what the blueprint actually needs, but it widens the trust the operator gave bring-up. Ask the operator.
- F4 review-deploy route: (a) add `review-deploy: [phases/review-deploy]` route and have site-client-review dispatch `route: review-deploy`; (b) let the phase route stay `bring-up` and switch on `deploy_action`. (a) is the declared-coverage style the hooks expect; (b) keeps `phase-route-unknown` quiet but reintroduces action-switching inside one route. The blueprint phase table row `:233` and the gate row `:1611` need to agree.

Practitioner questions: which base do existing consumer deploy.yaml files use (Stopsol used subdirectory-relative)? Does any consumer rely on bring-up never pushing?

Pitfalls over lifetime: any new input the handoff schema does not list is blocked before the skill runs (LESSONS 2026-10-07 recorded-consumer-seed-contract). Typed halts must replace the stale `workers-deploy-error.json` or diagnosis misleads again (#177).

### T2 analytics apply without OAuth (#179, #180, #181)
Why together: the declined/no-OAuth branch of analytics apply is unrunnable end to end; #179 blocks the election, #180 blocks the execute dispatch, #181 blocks the gate that would advance the phase. #181 is a hook defect that also hits every gate using `${deliverable_dir}`/`${log_path}`; fix it first (it is independent and tiny: wrap bound value in `resolveRepoPathField`, add a test with a `/.spec/...` output). No other order.

Forks:
- F5 where the election lives: (a) handoff inputs carry `analytics_apply.decision` and existing IDs; orchestrator asks the operator (it can) and writes the handoff; (b) declare `google-analytics.yaml` as a `produces:` output of check-credentials so the fork may write it; (c) open business writes in analytics phases. (a) removes the file dependency the blueprint lines 1252/1549 assert, so those rows change; (b) keeps the file but the fork still cannot ask; (c) widens the write gate class the business-write-grant chart narrowed. Prefer (a).
- F6 execute inputs: (a) `execute-api-sequence` drops `desired_state`, `workspace_path`, `container_path` from `inputs.required` and reads `gtm-desired-state.json` from `deliverable_dir`, resolving paths inside the API run; (b) split the execute route so the declined branch dispatches only `apply/declined-import`. (a) fixes both branches (orchestrator never knows GTM paths); (b) leaves the apply-elected branch broken.
- F7 gate arg resolution: (a) hook resolves repo-rooted forms to absolute (Stopsol patch); (b) gate scripts resolve relative to repo root themselves. (a) is one place; (b) is N scripts. Note `dist_root` already has a dedicated resolver at `:1014`.

Pitfalls: `contracts:verify` does not cross-check SKILL.md catalog rows against subroutine manifests (LESSONS 2026-09-19); dropping inputs leaves stale rows. Analytics-setup chart held #149 pending live GTM test; this destination needs no GTM call for the declined branch.

### T3 satellite served-URL and audit truth (#184, #185, #193)
Why together: all three let a satellite network pass its gates while live behaviour is wrong (dead dilutors unprobed, every page a 307, or no real deploy at all). Independent fixes; no ordering.

Forks:
- F8 dilutor liveness: (a) check reads `pages[].dilutors[]` and probes each URL via blepsis (`connectors/browser-automation`), halting on dead; (b) producer writes a `urls[]` liveness record at plan time and the check only reads it. (a) is what the subroutine spec says; it adds network time to every audit and must classify bot walls (reporter saw 4×403 bot protection on live-good URLs). (b) is cheap but stale by deploy time. Practitioner question: treat 403 bot-wall as pass, warn, or fail? LESSONS 2026-09-22 says a reachability probe counts only when it extracts real content.
- F9 trailing slash: (a) emit `html_handling: "drop-trailing-slash"` in `cf-workers-deploy/index.ts` for satellites; (b) render URLs with trailing slash everywhere (canonical, og:url, sitemap, hrefs); (c) write `/about.html` instead of `/about/index.html`. (a) matches the operator's live fix and touches one library shared with `dev-cf-workers-deploy` (website sites: check whether they already rely on auto behaviour before changing a shared default; scope the field per caller). (b) changes 0.3.0-frozen renderer expectations (LESSONS 2026-09-29 frozen bundles). Add a served-URL self-check at deploy: GET canonical, expect 200 not 3xx.
- F10 whoami: (a) replace `whoami --json` with an API call `GET /accounts/{id}` using the registry's token, as workers-deploy already avoids whoami; (b) bump the pin to a wrangler whose whoami supports `--json` and re-record every version-pinned fixture. (a) keeps the pin; (b) touches `WRANGLER_VERSION_MISMATCH` fixtures. Confirm against the installed wrangler before choosing; no doc confirms the flag's version.

### T4 live and frozen network maintenance (#188, #194)
Why together: both are "framework supports a live network after the blueprint ends" gaps. Different fixes, no ordering, but one practitioner question binds them: which network roots and config versions does the framework still promise to serve?

Forks:
- F11 drip inputs: (a) a v2 phase (or `admin-satellite-publish-cadence` prep) derives `network-config.json` plus pools from the control-root `satellite-network-config.json`, the frozen `providers.json`/`pools/` (arch-discover-providers), and the ledger; (b) rename the engine to read the operator config directly and drop the second file. (b) is simpler but the engine's `drip_cadence` block and pool paths are not in the 0.6.0 schema (`additionalProperties: false`), so the schema grows. (a) keeps schema stable and adds a generated artifact.
- F12 ideation: (a) model ideation via a forked worker, canned output kept for tests; (b) keep deterministic drafts but label them as placeholders and refuse `--apply` without a model record. Operator call: is drip cadence a product today or a stub? If stub, (b) plus a status note is honest and cheap.
- F13 frozen 0.3.0 networks: (a) status report and shutdown lane accept 0.5.0 configs via a read-only frozen loader (no mutation of recorded inputs), schema const stays; (b) a one-shot config upgrade 0.5.0→0.6.0 written as a new file beside the frozen one; (c) declare status unsupported for frozen networks, shutdown skips STATUS.html. (a) honours runbook `:91`; (b) alters recorded inputs (reporter's objection); (c) loses the status surface. Also decide blueprint rename: state.md `blueprint: satellite-network` → either alias v1 name to v2 in the resolver or a documented one-line state.md edit; today `unreadable-blueprint` forces direct mode.

Pitfalls: LESSONS 2026-10-03 (repeat determinism does not prove historical byte compatibility) and 2026-09-29 (new kind strands frozen suites). Test with the `network-0-3-0` fixture under `admin-satellite-network-decommission/test/fixtures/shutdown-proof/`.

### T5 emdash convert fit (#186)
Single seed, one chart. Overlaps emdash-cms chart L7 `emdash-conversion` (closed) which built write-profile; this is its first real-site contact.

Forks:
- F14 preflight: (a) convert-fit check in launch-preflight listing every incompatibility (siteTitle shape, `site-chrome.json`, alias imports, non-static dynamic families, dropped integrations) in one run; (b) fail-first as today. (a) is the seed's ask and matches LESSONS 2026-09-29 (serial defect discovery).
- F15 old sites: (a) migration step producing `site-chrome.json` from `navigation.json`+`footer.json`; (b) documented minimum dev-build-astro contract date, convert refuses older. (a) widens scope into dev-build-astro history; (b) is honest and small. Operator question: how many pre-2026-09-13 sites will ever be converted? Seebeyond is one; if it is the only one, (b) plus a hand route.
- F16 route families: configurable `static_families`/`ssr_families` from deploy.yaml or handoff; default stays products/categories. Never overwrite a `prerender = false` route.
- F17 layout replacement: (a) keep site `astro.config.mjs`/`BaseLayout` and inject EmDash integration; (b) replace and print a dropped-integrations report. (b) is the current shape; the Shopify cart and Tailwind loss is a production risk the seed names.

### T6 emdash fleet on real layouts and hosts (#196, #197, #198, #200)
Why together: all four are `admin-emdash-fleet` register/backup/schedule failing on a real consumer (search enabled, subfolder app, path with space, boot-time PATH). Independent; #196 and #197 both change `backup-site.ts` manifest/export but need no order.

Forks:
- F18 FTS export: (a) enumerate tables via `PRAGMA`/`sqlite_master` through `d1 execute --json`, export with `--table` for every non-virtual, non-shadow table, and record that FTS indexes are derived (rebuilt by EmDash migrations on restore, `039_fix_fts5_triggers`, `064_fts_plain_text` seen in fixture); (b) `--no-schema` data-only plus EmDash's own migrations to recreate schema. Restore drill must prove search works after restore (seed's expected behaviour). Add an FTS virtual table to `export-raw.sql`.
- F19 subdirectory: read `worker.repo_subdirectory` from deploy.yaml for `git show <commit>:<subdir>/package.json`, `bun.lock`, and run install/config/build/deploy inside the subdir in the drill. Fork: lockfile may live at repo root (workspaces) or in the subdir; detect by presence, record which.
- F20 unit rendering: quote every `ExecStart` argument (escape `\` `"`, double `%`) and add `Environment="PATH=<dirname(bunPath)>:<install-time PATH>"`. Fork: PATH captured at install (reporter's patch) vs a fixed minimal PATH plus bun dir. Install-time PATH leaks the operator's session (mise shims) but is what made the manual run work. Test fixture needs a path with a space and a `%`.

Pitfalls: LESSONS 2026-09-30 (wrapper writing stdout over the CLI's `--output` file), 2026-10-02 (new required manifest field invalidates retained backups under same schema version: bump `_schema_version` if the manifest gains `repo_subdirectory`). A framework update re-renders units and drops local patches (#200), so ship this before the next consumer update.

### T7 test harness paths with spaces (#190)
Single seed. Fix class: `fileURLToPath(import.meta.url)` in the eight sites and quote/escape the `--preload` path (Bun splits `BUN_OPTIONS` on whitespace; check whether it honours quotes before choosing). Add one CI fixture that clones the harness into a `mkdtemp` dir containing a space. verify-speed explicitly left this out. Related class but separate surface: #198 (T6). Do not merge them: different consumers, different fix.

### T8 script-lane effort pin (#192)
Single leaf. Fork: (a) `evaluateDispatch` skips `lane: script`/inline skills (matches e00fd7e46 intent "gate checks to forks"); (b) restore `effort:` on the nine skills. (a) is the intended design; (b) contradicts the inline-effort-unpin leaf. Check the `inline-effort-block` chart (open) before choosing; it may already own this.

### T9 upstream consumer repo-paths fix (#195 item 3 only)
Items 1 and 2 are superseded on main; the consumer's `--overwrite` would drop them without loss once it is on a release containing placeholder-binding-scope and dist-root-binding. Item 3 fork: (a) `isRepoRootSegment` context hook as the consumer wrote it; (b) extend `REPO_ROOT_MARKERS` with workspace artifact roots read from config. (a) is hermetic-safe, opt-in; (b) is global. Pitfall: LESSONS 2026-09-19 (guard on unresolved `..`) and 2026-09-30 (bound identity normalization collision). Operator step: tell the consumer which two diffs to drop.

### T10 built-site quality gates for commerce (#201, #202, #203, #204)
Why together: four production defects on one Face Med Store build, each a missing rule or gate in dev-build-astro/design-create-components; none depends on another. #201 is the only pure gate (dist-wide internal href → built page or redirect); #202-#204 are pattern rules plus a render check. Hold #205 separately (content intake, not build).

Forks:
- F21 link gate scope: (a) dist crawl of every `href` in built HTML against emitted routes plus `_redirects`/redirect map, blocking; (b) extend `verify-nav-closure` to breadcrumbs only. (a) catches body links; it needs the route inventory `test-verify` already derives (`routeForHtml`, LESSONS 2026-09-29 dual derivation) and an allowlist for intentionally external-looking internal hosts.
- F22 remote images: (a) kit pattern accepts a remote URL and emits width-param `srcset`/`sizes` per known CDN (Shopify `?width=`); (b) gate only, measuring rendered vs intrinsic size via blepsis, no pattern. (a) needs a CDN registry; (b) catches the symptom for any CDN. Both is the honest answer; order (b) first so (a) has a failing test.
- F23 card tap target: component contract rule "single-destination card = one stretched link, no nested links"; design-create-components contract plus an impeccable hard-fail or a dev-build-astro gate on nested anchors.
- F24 first screen: blueprint rule for product pages at 390×844 (price + primary action visible, chrome counted) and a render check. Fork: hard-fail vs report. Chrome height budget is a design decision; ask the operator.

### T11 ecommerce product intake facts (#205)
Single seed, blueprint and write-content product-page intake: pack quantity, storage/handling, bundle shipping split. Fork: required fields in the product record schema (blocks until supplied) vs optional with copy-time prompt. Practitioner question: which store types need which facts (pharma-adjacent needs storage; most do not).

### T12 pre-merge coverage and merge-turn cost (#207, #208, #209, #211, #212; #210 door step)
Why together: all change what runs before merge and how the merge turn spends time. verify-speed (closed 2026-10-08) owns speed of the full run and explicitly rejected a selector; this destination is about where checks run, not how fast. Dependency: #210 (set `merge_covers`) is an operator config edit on main that must land before #212 widens `checks`, otherwise the widened checks also run twice at merge. #207's orchestration half is akrogon (seeds 62-68, 71, 72); keep the framework half only.

Forks:
- F25 what seats run pre-merge: (a) `checks` gains `fast: bun run framework:verify:fast` (lint, typechecks, schema-bumps, selftest, parity, contracts in one) and `merge_covers` names it; (b) list each suite separately. (a) is one line and matches round-4 fork 3's reasoning; (b) gives per-suite bounce attribution. `framework:verify:fast` takes ~106 s (verify-shape round 4).
- F26 `test_changed`: (a) wire `bun run test:changed` (`run-test-changed.ts`, ownership map exists); (b) drop the key so briefs stop promising it. verify-speed rejected a selector as a merge-time mechanism, not as a seat-time one; confirm with the operator that round-3 1a does not bind seats. Pitfall: `run-test-changed.ts` correctness is uninspected (seed says so too); an unowned script refuses the run, so adding a suite without an ownership row breaks every seat.
- F27 fail-fast at merge: (a) a `framework:verify:merge` alias without `--no-exit-on-error` used only as `merge_checks.verify`, repair keeps the listing alias; (b) keep one script. verify-gate reporting-main-run 1a ("every failure shown") was taken for the main run; the merge turn is a different consumer. Operator decision because it reopens a taken fork.
- F28 duration record: `run-with-root-state-guard.ts` prints wall time and per-lane time to stderr and appends one line to a tracked or gitignored log; budget is a warning, not a fail (round 4 2a "no ceiling"). Fork: where the record lives (seat transcript only vs file).
- F29 shared-tree writes: (a) rule in `verify-pile-rules` that tests write only under `os.tmpdir()` or `.temp/`, enforced by a grep gate over `*.test.ts` for `mkdtemp(path.join(repoRoot` and sibling writes; (b) audit once. verify-lanes plan `:70` already names the gap; (a) closes it.

## 3. Flags

- Duplicates: none exact. #207 ⊃ #212 ⊃ #210 by mechanism; chart them as one destination with #212 the leaf and #210 the door step. #209 and #211 are the same surface (`framework:verify` script) and can share a leaf.
- Already fixed: #191 (79465165d). #195 items 1-2 superseded. #188 point 1 is a filename misreading, not a bug; point 2 half-fixed (page-inventory gone).
- Out of this repo: #206 (blepsis runtime, `/home/ivan/Work/infra/blepsis`); #207 orchestration half and #210's akrogon support (already landed: `config.ts:50-73`).
- Human-only prerequisites: #185 needs someone to run `wrangler whoami --help` on 4.54.0 and on the latest 4.x before the fork is decided; #193 (shared deploy library default) and #178 (bring-up pushing) need operator consent; #194 frozen-network policy (serve, upgrade, or declare unsupported) is operator policy; #210 is an operator edit on main; #212 F26 reopens a taken fork.
- Charts to check for ownership before opening: `inline-effort-block` (T8), `emdash-cms` (T5), `satellite-network-operations`/`satellite-update-loop` (T4), `verify-speed` Off route (T12), `media-delivery` (T10 F22, different scope: local media), `website-run-defects` (T10 generally).

## 4. Evidence lines

- operator · 2026-10-07 · #191 "2a", operator runs install in own shell · now moot after 79465165d.
- operator · 2026-10-08 · verify-speed round 3/4 ("1a | 2a | 3a | 4a", "1b | 2a | 3 fix it now | 4a") · no selector at merge, `merge_covers` step owed on main, no duration ceiling.
- operator · 2026-10-08 · bun-spawnsync-stall 1a 2a · Bun pin, no deadline; zombie stall in #207 class is that chart's.
- practitioner · Stopsol run 2026-10-06 · #176-#183 local fixes applied in consumer (routes block, `resolveRepoPathField`) · confirm the diffs match my proposed F4/F7 before reuse.
- practitioner · hoboken network 2026-10-06 · #184 sweep (35×200, 1 redirect, 4×403 bot wall), #193 live fix `drop-trailing-slash` on 10 sites, #185 preflight stack.
- practitioner · Face Med Store 2026-10-07/08 · consumer commits 37f86e5a7, 623314904, 2b481edff, f7fc58bb6, 30a63b5a1, 49a09fc4b, dfcaedef2 · source patterns for T10/T11 rules.
- practitioner · seebeyond fleet 2026-10-07 · #196-#200 journal lines and local patches (quoted ExecStart, Environment=PATH, subdir reads).
- practitioner · framework log 2026-10-07/08 · 34 bounces / 36 h, 12 DEFECT (10 first seen at merge), 10 DRIFT, 9 BASE, 3 INFRA; log.jsonl today shows 305 `check.fix` transitions total.
- better-than-training · Cloudflare D1 docs (import-export-data) · `d1 export` supports `--table`, `--no-schema`, `--no-data`; no mention of virtual tables · 2026-10-10.
- better-than-training · sqlite.org forum (FTS5 `.dump`) · virtual tables dump as `sqlite_schema` inserts plus shadow tables; index is derived · 2026-10-10.
- better-than-training · web search 2026-10-10 · no source states when `wrangler whoami --json` landed; treat #185's flag support as unverified.
- model · Cloudflare Workers static assets `html_handling` default `auto-trailing-slash` → `/about/index.html` served at `/about/`, `/about` 307s.
- model · systemd `ExecStart` whitespace splitting and `%` specifier expansion; user-manager PATH at boot excludes login shell additions.
- LESSONS cited inline: 2026-09-12 routed-subroutine manifest replacement; 2026-09-19 catalog row drift, guard on unresolved `..`; 2026-09-22 reachability probe; 2026-09-29 frozen mirror sync, dual derivation, last-leaf integration; 2026-09-30 CLI export file ownership; 2026-10-02 locked backup schema; 2026-10-03 snapshot compatibility; 2026-10-07 recorded-consumer seed contract.
