# Intake: emdash-launch-fleet

## Scope

EmDash launch, first-boot, acceptance, Access gate and fleet scripts work on subfolder apps and real accounts: paginated R2 listing, one app root for Wrangler and the token, a truthful gate proof that is saved, a token that survives recovery, documented commands that run, health that ignores visitor disconnects, one logo rule, schema-built first-boot fixture, escaped-title acceptance with revert, and the red go-live-ready doc test.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#891
- GitHub: Tamdoma/tamdoma-framework#892
- GitHub: Tamdoma/tamdoma-framework#895
- GitHub: Tamdoma/tamdoma-framework#896
- GitHub: Tamdoma/tamdoma-framework#899
- GitHub: Tamdoma/tamdoma-framework#901
- GitHub: Tamdoma/tamdoma-framework#902
- GitHub: Tamdoma/tamdoma-framework#903
- GitHub: Tamdoma/tamdoma-framework#904
- GitHub: Tamdoma/tamdoma-framework#906
- GitHub: Tamdoma/tamdoma-framework#907
- GitHub: Tamdoma/tamdoma-framework#908
- GitHub: Tamdoma/tamdoma-framework#909
- GitHub: Tamdoma/tamdoma-framework#911
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#891

# `listR2Buckets` reads only the first page of R2 buckets, so bring-up halts on accounts with more than 20

Source: Tamdoma/tamdoma-framework#891
URL: https://github.com/Tamdoma/tamdoma-framework/issues/891

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

EmDash bring-up halted with `EMDASH_RESOURCE_CREATE_FAILED` ("r2 bucket was not found after create"), although the bucket had been created. The account had 32 R2 buckets. `GET /accounts/{id}/r2/buckets` returns 20 per page with `result_info.cursor`. `listR2Buckets` reads one page, so a bucket on a later page is never found.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:357-365`
- The same call is used by the admin-emdash-fleet setup (`run-setup.ts:75`), register (`run-register.ts:72`) and restore-drill (`run-restore-drill.ts:421`) read-backs.
- Release c0a508e25.

## Reproduction

On an account with more than 20 R2 buckets, run EmDash bring-up for a new site. The bucket's name sorts after the first page.

Seen once on Linux.

## Expected behavior

The listing follows the cursor to the last page.

## Urgency

It blocks bring-up on larger accounts, after the gate is open. The local fix follows `result_info.cursor` (and adds the field to `CfResultInfo`).

## Suspected cause

Supported: a single-page read of a paginated endpoint.
- Agent's view.
- Files read: `cf-rest.ts`, `cf-transport/index.ts`.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#892

# admin-emdash-fleet scripts run Wrangler from the repo root and ignore `repo_subdirectory`

Source: Tamdoma/tamdoma-framework#892
URL: https://github.com/Tamdoma/tamdoma-framework/issues/892

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

For an EmDash app in a repo subfolder (`worker.repo_subdirectory: website`, Wrangler installed only in `website/`), these fleet scripts halted `WRANGLER_NOT_INSTALLED`: `run-setup`, `run-watch-install`, `write-heartbeat`, `write-health-heartbeat`, `health-site` and `run-alert-test`. They give Wrangler the repo root (`process.cwd()`). `backup-site`, `run-register` and `run-restore-drill` already use the app root.

The backup and health timers of one site failed this way from at least 2026-11-14. `run-setup` also applied a relative `--repo` twice (`website/website/...`), because Wrangler is spawned with the app root as cwd.

## Location

- `.claude/skills/admin-emdash-fleet/scripts/health-site.ts:131`, `write-heartbeat.ts:28`, `write-health-heartbeat.ts`, `run-setup.ts`, `run-watch-install.ts`, `run-alert-test.ts`
- Release c0a508e25 (no `appRoot` use in these six).

## Reproduction

Register a subfolder EmDash site in the fleet and run the health timer: `WRANGLER_NOT_INSTALLED`.

Seen on two sites.

## Expected behavior

Every fleet script runs Wrangler from the app root (repo plus `repo_subdirectory`).

## Urgency

Hourly health and the daily backup heartbeat fail for every subfolder site. The local fix uses `ctx.appRoot` and resolves `--repo` to an absolute path.

## Suspected cause

Suspected: #197 moved backup and restore-drill to the app root, but not these call sites.
- Agent's view.
- Files read: the six scripts and `backup-site.ts`.
- Related reports: Tamdoma/tamdoma-framework#197 (closed, completed) fixed the same mismatch for backup and restore-drill only.

## Source: Tamdoma/tamdoma-framework#895

# admin-emdash-fleet handoffs declare the operator's absolute fleet file as `type: path`, so honest handoffs are refused

Source: Tamdoma/tamdoma-framework#895
URL: https://github.com/Tamdoma/tamdoma-framework/issues/895

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

The register, backup, health and schedule-install phases declare the fleet file input as `type: path`. The fleet file lives outside the repo (for example `~/.config/emdash-fleet/fleet.yaml`, absolute). The handoff validator accepts only repo-relative paths, so a handoff that names it is refused (`handoff-schema-invalid`).

## Location

- `.claude/skills/admin-emdash-fleet/subroutines/phases/backup.md:9`, `health.md`, `register.md`, `schedule-install.md`
- Release c0a508e25.

## Reproduction

Dispatch admin-emdash-fleet backup with the documented fleet file path.

Seen on Linux.

## Expected behavior

The documented fleet file location is accepted.

## Urgency

The phases cannot be dispatched as documented. The local fix uses `type: string`, still required and non-empty.

## Suspected cause

Suspected: `path` means repo-relative in the validator.
- Agent's view.
- Related reports: none found (#836 and #741 are other path checks).

## Source: Tamdoma/tamdoma-framework#896

# The fleet watch alert sender is fixed to the CMS sender domain plus the account label

Source: Tamdoma/tamdoma-framework#896
URL: https://github.com/Tamdoma/tamdoma-framework/issues/896

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

watch-install sets the alert sender to `alerts@<senderDomain>` with name `<account label> alerts`. The domain comes from the same env the CMS sender and preflight use. An agency cannot send fleet alerts from its own domain without changing the CMS sender of the sites. One watch serves all sites with one sender.

## Location

- `.claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts:62`
- Release c0a508e25.

## Reproduction

Not a failure. Install the watch and read the sender of an alert.

## Expected behavior

Not provided.

## Urgency

Low. The local change adds an optional registry `emdash.alert_sender` (name and email), and watch-install halts when that domain has no zone or no Email Sending.

## Suspected cause

No defect. The sender is derived by design. Reported because the local change would otherwise be lost on update.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#899

# Launch preflight requires `public/images/brand/logo.*` by name while write-profile takes any logo path

Source: Tamdoma/tamdoma-framework#899
URL: https://github.com/Tamdoma/tamdoma-framework/issues/899

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Launch preflight fails unless a brand file matches `/^logo\..+/`. write-profile takes the admin logo from `site-chrome.json` `logo.src`, which can have another name (for example `/images/brand/<brand>-logo.png`). Such a project passes convert and fails preflight.

## Location

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts:226`
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (logo from site-chrome)
- Release c0a508e25.

## Reproduction

Use a brand logo named other than `logo.*` and run preflight.

Seen on one consumer site.

## Expected behavior

Both steps use the same logo source.

## Urgency

Low. Workaround: a byte copy named `logo.png`.

## Suspected cause

Suspected: two steps with different logo rules.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#901

# The Access gate service token lives 24 h, and gate-close-recovery has no refresh step

Source: Tamdoma/tamdoma-framework#901
URL: https://github.com/Tamdoma/tamdoma-framework/issues/901

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

A gate-close-recovery started more than 24 h after the gate opened halted with `LAUNCH_RECOVERY_UNSAFE` ("placeholder-serving ... answered 401"). The gate's service token is created with a 24 h duration. Recovery does not refresh it, and the message does not name the expiry. One `POST /access/service_tokens/{id}/refresh` made recovery pass.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts:49`, `:187`
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (recovery probes)
- Release c0a508e25.

## Reproduction

Open a gate, wait more than 24 h, then run `--recover-gate-close`.

Seen once.

## Expected behavior

Not provided.

## Urgency

Recovery is blocked with a misleading reason while the gate stays open.

## Suspected cause

Supported: a fixed `SESSION_DURATION = "24h"` and no refresh in recovery.
- Agent's view.
- Related reports: none found (#235 is a different recovery refusal).

## Source: Tamdoma/tamdoma-framework#902

# proveGate's authed probe counts a 401 as passed

Source: Tamdoma/tamdoma-framework#902
URL: https://github.com/Tamdoma/tamdoma-framework/issues/902

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

proveGate marks the authed probe "passed" for any response that is not a 302 to `*.cloudflareaccess.com`. A 401 from an invalid or expired service token passes the launch proof.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts:281`
- Release c0a508e25.

## Reproduction

From the code: run the proof with a revoked token.

## Expected behavior

Not provided.

## Urgency

The gate proof can pass while the token does not work.

## Suspected cause

Supported by the code: the verdict is binary on "gated" only.
- Agent's view.
- Not inspected: a live run with a bad token.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#903

# proveGate's proof is never written to `access-gate.json`

Source: Tamdoma/tamdoma-framework#903
URL: https://github.com/Tamdoma/tamdoma-framework/issues/903

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

After a passing proof, `access-gate.json` still has `proofs.prove: null`. proveGate sets `record.proofs.prove` in memory only, and launch does not rewrite the record after the proof.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts:300` (set), and the writes earlier and later in the same file
- Release c0a508e25.

## Reproduction

Run a launch and read `access-gate.json` afterwards.

Seen once.

## Expected behavior

Not provided.

## Urgency

Low: the evidence record is missing the proof.

## Suspected cause

Supported: no write after the assignment.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#904

# The gate-close-recovery doc command lacks the `--registry` flag the script requires

Source: Tamdoma/tamdoma-framework#904
URL: https://github.com/Tamdoma/tamdoma-framework/issues/904

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

`subroutines/launch/gate-close-recovery.md` gives the recovery command without `--registry`. When no deploy registry sits beside the deploy config, the script refuses with "USAGE: recover needs --registry <path>".

## Location

- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md`
- Release c0a508e25 (unchanged).

## Reproduction

Run the documented command in a repo whose registry is in `.spec/shared/infrastructure/`.

## Expected behavior

The documented command runs.

## Urgency

Low: add the flag by hand.

## Suspected cause

Supported: a doc and script mismatch.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#906

# Launch writes `EMDASH_TOKEN` to `<project>/.env`, while fleet health loads the repo-root `.env`

Source: Tamdoma/tamdoma-framework#906
URL: https://github.com/Tamdoma/tamdoma-framework/issues/906

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

For a subfolder EmDash site (project `website/`), fleet health failed every hour with `MISSING_ENV: EMDASH_TOKEN must be present in .env`. Launch writes the admin token to `<project>/.env`. `run-health.ts` runs each child in the site's `repo_root` with ordinary variables only, so Bun loads the repo-root `.env`, which does not hold the token.

## Location

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts:758` (`clientEnvPath` = project root)
- `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md:26`, `scripts/health-site.ts:138`
- Release c0a508e25.

## Reproduction

Launch a subfolder site, register it in the fleet, and run health.

Seen on Linux, one site.

## Expected behavior

The fleet finds the token that launch wrote.

## Urgency

Health for every subfolder site fails until the token is copied by hand into the repo-root `.env`.

## Suspected cause

Suspected: the two steps use different `.env` roots (project vs repo).
- Agent's view.
- Files read: `launch-core.ts`, `health.md`, `health-site.ts`, `run-health.ts`.
- Not inspected: the `.env` files themselves.
- Related reports: none found (#637 is a different env-file defect).

## Source: Tamdoma/tamdoma-framework#907

# Fleet health fails the worker-errors check on `clientDisconnected`

Source: Tamdoma/tamdoma-framework#907
URL: https://github.com/Tamdoma/tamdoma-framework/issues/907

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Fleet health failed a site on worker errors with `clientDisconnected:4`. The check fails on any group whose status is not `success` and has requests. `clientDisconnected` is the visitor closing the connection, not a site fault.

## Location

- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts:215`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md:35`
- Release c0a508e25.

## Reproduction

Any hour in which a visitor aborts requests.

Seen 2026-11-23 on one site.

## Expected behavior

Not provided.

## Urgency

False alerts. No workaround.

## Suspected cause

Supported: every non-success status counts.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#908

# First-boot check 5 assumes a `pages` collection with block `body_prose` and fields eyebrow, heading and subheadline

Source: Tamdoma/tamdoma-framework#908
URL: https://github.com/Tamdoma/tamdoma-framework/issues/908

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

verify-first-boot check 5 creates a test entry with block type `body_prose` and the fields `eyebrow`, `heading` and `subheadline` in the `pages` collection. On a site without them, create answered 409. By the EmDash source, an unknown block type is `UNSUPPORTED_FIELD_TYPE`, 409. The error body was not logged. A site with no `pages` collection cannot pass either.

## Location

- `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts:905-916`
- Release c0a508e25 (unchanged).

## Reproduction

Run first-boot on a converted site whose pages collection has no `body_prose` block.

Seen on one consumer site.

## Expected behavior

The check builds its fixture from the site's schema.

## Urgency

First-boot cannot pass on such sites.

## Suspected cause

Suspected: the fixture fits the kit fixture site only.
- Agent's view.
- Not inspected: the 409 body.
- Related reports: none found (#119 is a different first-boot failure).

## Source: Tamdoma/tamdoma-framework#909

# The acceptance setting-edit looks for the raw site title in HTML and does not revert on failure

Source: Tamdoma/tamdoma-framework#909
URL: https://github.com/Tamdoma/tamdoma-framework/issues/909

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

The acceptance setting-edit failed on a site title with `&`. proveServedPage looks for the raw string with `html.includes`, and the HTML has `&amp;`. run-acceptance does not revert on failure, so the changed title stayed live until it was reset by hand in the admin.

## Location

- `.claude/skills/dev-build-emdash/scripts/content-update.ts:826`, `:846-848`
- `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts`
- Release c0a508e25 (both unchanged).

## Reproduction

Run acceptance on a site whose title contains `&`.

Seen on one consumer site.

## Expected behavior

The check passes, and a failed step reverts its edit.

## Urgency

A client-visible changed title stays on the live site.

## Suspected cause

Supported: a raw text search in HTML, and no revert on the failure path.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#911

# The go-live-ready doc test is red: SKILL.md has no row with `launch/go-live-ready` and `project_path`

Source: Tamdoma/tamdoma-framework#911
URL: https://github.com/Tamdoma/tamdoma-framework/issues/911

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

`bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` fails at line 1194: `expect(row).toBeDefined()`, received `undefined`. The test looks for a SKILL.md line that contains both `launch/go-live-ready` and `project_path`. SKILL.md's subroutine rows no longer list inputs.

## Location

- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts:1183-1196`
- `.claude/skills/dev-build-emdash/SKILL.md`
- Release c0a508e25 (same test and SKILL.md lines).

## Reproduction

Run the command above. It fails every time.

## Expected behavior

The release's own test passes.

## Urgency

Low: a red test in the suite.

## Suspected cause

Suspected: commit e52c06553 ("drop key-inputs/key-outputs catalog cells from 44 skill catalogs") removed the cells and the test was not updated.
- Agent's view.
- Files read: the test, SKILL.md at HEAD and release, `git log` of SKILL.md.
- Related reports: none found.

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md (Taken 2b). 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).
