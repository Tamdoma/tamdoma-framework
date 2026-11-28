# Map B: emdash-launch-fleet

Main at 7197f08c06, read 2026-11-28. Tiers: **BT** = read or run on main this session, **OP** = report text, unverified, **MK** = model knowledge, needs the named observation. Paths are relative to the framework root. `DEPLOY` = `.claude/skills/dev-cf-workers-deploy`, `EMDASH` = `.claude/skills/dev-build-emdash`, `FLEET` = `.claude/skills/admin-emdash-fleet`.

Summary: all thirteen reports are still real on main. None is fixed by a commit. None belongs to emdash-static-parity. Five shared causes cover ten reports. Seven of the eight proposed leaves delete code or a declaration.

## 1. Per report

| Report | On main | Smallest change |
|---|---|---|
| #891 | Real. BT `DEPLOY/scripts/libraries/cf-rest.ts:356-365` reads one page, and its comment says the envelope has no pagination. `CfResultInfo` has no `cursor` (BT `.claude/skills/_shared/libraries/cf-transport/index.ts:29-35`). Seven callers, all "does bucket X exist" (BT `DEPLOY/scripts/deploy-core.ts:2947,2950,3289`, `emdash-profile.ts:327`, `FLEET/scripts/run-setup.ts:75`, `run-register.ts:72`, `run-restore-drill.ts:421`). | Loop on `result_info.cursor` inside `listR2Buckets`, add `cursor?: string` to `CfResultInfo`, delete the wrong comment. Callers unchanged. |
| #892 | Real. Six scripts give Wrangler `repoRoot` (BT `FLEET/scripts/health-site.ts:137`, `write-heartbeat.ts:30`, `write-health-heartbeat.ts:29`, `run-setup.ts:113`, `run-watch-install.ts:186`, `run-alert-test.ts:88`). Three use `ctx.appRoot` (BT `backup-site.ts:268,279`, `run-register.ts:116`, `run-restore-drill.ts:473`). `appRoot` is built once in `FLEET/scripts/libraries/fleet.ts:45`. Cause: `createFleetRunner(account, dryRun, projectRoot)` takes the root as a free string (BT `fleet-runner.ts:11`), so each of 9 call sites picks one. | One `siteRunner(ctx)` in `fleet-runner.ts` that returns `createFleetRunner(ctx.account, false, ctx.appRoot)`. All nine site call sites use it. Only the drill's worktree runner (`run-restore-drill.ts:474`) keeps the raw factory. |
| #892 (`--repo`) | BT `run-setup.ts:110` is the only fleet script that takes `--repo`. The other eight use `process.cwd()` (BT `FLEET/SKILL.md:84`). A relative `--repo` is joined into `appRoot` and then used as cwd. | Delete `--repo` and use `process.cwd()` like the rest. This also deletes the `repo_root` `type: path` input in `FLEET/subroutines/phases/setup.md:8-10`, which has the #895 defect. |
| #895 | Real. BT `FLEET/subroutines/phases/backup.md:8-10`, `health.md:8-10`, `schedule-install.md:8-10`, `register.md:11-13` declare an absolute path as `type: path`. `validatePathInput` runs `validatePathSecurity` on every `type: path` value (BT `.claude/hooks/validation/validate-handoff-schema.ts:773-779`, `.claude/hooks/infrastructure/path-security.ts:48`). | Change the four declarations to `type: string`. No validator change. |
| #899 | Real. BT `EMDASH/scripts/launch-core.ts:218-232` requires `logo.*` and `favicon.*` by name. Fourteen lines later the same function runs `collectConvertFitFindings` (BT `launch-core.ts:234-247`), which already checks that `site-chrome.json` `logo.src` is under `/images/brand/`, that the file exists, and that a favicon exists (BT `EMDASH/scripts/lib/convert-fit.ts:200-226`). `write-profile.ts:369` reads the same `logo.src`. | Delete `launch-core.ts:218-232` and its header comment line 14. The fit check is the one logo rule. |
| #901 | Real. BT `DEPLOY/scripts/libraries/access-gate.ts:49` `SESSION_DURATION = "24h"` is used for the Access app session (`:109,118,125`) and also as the service token lifetime (`:187`). These are two different facts. `closeGate` deletes the token (`:319`). | Stop passing the session constant as the token lifetime. See F2. |
| #902 | Real. BT `access-gate.ts:281`: verdict is `gated` only on 302 to `*.cloudflareaccess.com`, anything else is `passed`. `satisfied` (`:243-246`) accepts any `passed` for an authed probe. | The authed probe must tell an Access denial from an origin answer. See F3. |
| #903 | Real. BT `access-gate.ts:300` sets `record.proofs.prove` in memory, and `proveGate` takes no `recordPath`. `openGate` and `closeGate` both write. `launch-core.ts:684` does not write after the proof. `DEPLOY/scripts/run-access-gate.ts:84-85` writes by hand after the call. The record on disk holds `prove: null` until close, and a crash before close loses the proof. | `proveGate` takes `recordPath` and calls `writeGateRecord`, like its two siblings. Delete the hand write at `run-access-gate.ts:85`. |
| #904 | Real. BT `EMDASH/subroutines/launch/gate-close-recovery.md` command has no `--registry`, and its inputs have no `registry_path`. `launch-core.ts:1381-1383` falls back to `discoverSiblingRegistry` (`:1308-1317`), which looks for `deploy-registry.*` beside the deploy config. The real registry is `.spec/shared/infrastructure/deploy-accounts.yaml` (BT `FLEET/scripts/libraries/fleet.ts:29`), so the fallback never matches a real layout. The other three modes require `--registry` (BT `launch-core.ts:1282-1295`). | Make `--registry` required for recovery, add `registry_path` to the doc and command, and delete `discoverSiblingRegistry`, `REGISTRY_SIBLING_NAMES` and the `?? deployConfigPath` fallback at `:1022`. |
| #906 | Real. Launch writes the token to `<project>/.env` (BT `launch-core.ts:448,760`). `run-health.ts:51,96` runs the child with cwd `repo_root`, and `health-site.ts:138` reads `resolveSecret("EMDASH_TOKEN")` from the environment Bun loaded there. | `health-site.ts` reads `EMDASH_TOKEN` from `<ctx.appRoot>/.env`, the file launch writes. See F1. |
| #907 | Real. BT `FLEET/scripts/libraries/health-checks.ts:215` fails on every non-`success` status with requests. | Treat `clientDisconnected` as a non-fault status in that one filter. Update `health.md` check 6 text. See F4. |
| #908 | Real. BT `EMDASH/scripts/verify-first-boot.ts:905-916` forces `title, eyebrow, heading, subheadline` and pushes four `body_prose` blocks. `:926` posts to the literal `pages` collection although the home record carries `home.collection` (`:868-871`). `:932-934` drops the error body. | Clone the home entry into `home.collection` and put the test text into one string field that already exists. See F5. |
| #909 | Real. BT `EMDASH/scripts/content-update.ts:846-853` uses `html.includes` on raw strings. The same raw compare breaks menu and block steps when the old value has `&` (BT `EMDASH/scripts/run-acceptance.ts:161,319`). `mark` throws at the first failed step (BT `run-acceptance.ts:84-86`), before the revert lines that follow each edit (`:330`). | Prove with the ASCII marker only, and make `mark` record and throw at the end. See F6. |
| #911 | Real. BT ran `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"`: 1 fail at line 1194. `SKILL.md:143,166` rows hold no inputs since e52c065536. | Delete the three row lines at `launch-sequence.test.ts:1193-1195`. The doc assertions on `go-live-ready.md` stay. |

Shared causes:

- S1, one app root (#892, #906, `--repo`): the site's app root exists once (`fleet.ts:45`) but callers can ignore it. One helper and one token file fix both.
- S2, gate token and proof (#901, #902, #903): all in `access-gate.ts`. One constant used for two facts, a two-value verdict, and one sibling function that does not write.
- S3, absolute paths declared `type: path` (#895, plus setup's `repo_root`).
- S4, launch has two rules for one fact (#899 logo, #904 registry lookup): both are fixed by deleting the second rule.
- S5, raw old-value compares in acceptance (#909 title, plus menu and block reverts).
- #891 has no sibling. The other list calls use page numbers through `listPaginated` (BT `cf-rest.ts:178-186`) or their own page loops (`:276-304`). `listWorkerScripts`, `listWorkerDomains`, `listDeployments` and `listEmailSendingSubdomains` read one page (BT `cf-rest.ts:246-262,307-315,465-474`). MK: `/workers/scripts` is not paginated. Observe once, see P1.

## 2. Open forks

**F1, #906 where the token lives and who reads it.**
- O1 (pick): the token stays in `<app root>/.env`. `health-site.ts` reads that file by path with the reader launch uses (`readEnvFileValue`, `launch-core.ts:468`, moved to a shared home). For a root-level site the app root is the repo root, so nothing changes there.
- O2: launch writes to the repo-root `.env`. Launch only knows `projectRoot`, and nine emdash scripts read the token from the project environment (BT grep `EMDASH_TOKEN` in `EMDASH/scripts`). Larger change, breaks them.
- O3: run the health child with cwd at the app root. The child then loses the repo-root `.env` that holds the Cloudflare credentials and `.spec`.
- Why O1: one home, written by launch, read by path, no dependence on cwd. Could break later: a second site in the same repo with its own subfolder works, since each has its own app root. A site whose token is only in the repo-root `.env` (the manual workaround) stops working, which is consumer live state (signpost 4a). The leaf states it.

**F2, #901 token lifetime.**
- O1 (pick): do not pass a duration when creating the token, and drop the `duration` parameter (`cf-rest.ts:380-390`, `access-gate.ts:187`). MK: Cloudflare's default is 8760h. The token dies at `closeGate`.
- O2: add a refresh step to recovery. New code, a new API call and a new permission for a case O1 removes.
- O3: keep 24 h and name the expiry in the recovery message. Recovery still fails after a day.
- Why O1: the 24 h token was a reuse of the session constant, not a decision (no record in `issues/chart/emdash-launch`, grep `24h` empty). Could break later: a gate left open keeps a valid token for up to a year. It only passes the gate's own Access apps, and the credentials file is 0600 beside the record (`launch-core.ts:495-496`). If the default is not accepted, pass an explicit long value instead.

**F3, #902 what a passing authed probe must observe.**
- O1 (pick): add a third verdict `denied` for an Access denial, identified by the marker the P3 observation records. An authed probe passes only on `passed`.
- O2: authed pass means status is not 401 or 403. MK: EmDash itself can answer 401 on `/_emdash/api` without a bearer, so this could fail honest path-plan proofs in `run-upgrade.ts:1378`.
- O3: authed pass means exactly 200. The worker plan records 200 (BT `EMDASH/test/recordings/emdash-launch/l5-gate.json:55-58`), but real path-plan origins may redirect to the EmDash login.
- Why O1: it names the thing the proof is about. Could break later: Cloudflare changes the denial shape. A recorded response in the test makes that visible. Fallback if P3 finds no stable marker: O3 for the worker plan only, O2 for the path plan.

**F4, #907 which statuses are faults.**
- O1 (pick): a small non-fault set, `success` and `clientDisconnected`, next to the other health constants. Others still fail.
- O2: an allow-list of fault statuses. A new Cloudflare fault status would pass silently.
- O3: a threshold on error share. New tuning knob.
- Could break later (O1): a new benign status causes a false alert, which is loud and cheap to add. P4 lists the current values. Ask in the leaf whether `responseStreamDisconnected` is also visitor-side.

**F5, #908 the check 5 fixture.**
- O1 (pick): clone the home entry into `home.collection`, and write all six test strings as one value into the first non-empty string field of an existing block, the same pick `run-acceptance.ts:125-142` uses on real sites. Delete the four-field loop and the four pushed blocks. Log the first 400 redacted characters of a non-201 body.
- O2: build the fixture from `/_emdash/api/manifest`. Needs a field-type to sample-value table, which is new code that must track EmDash.
- O3: skip check 5 when the schema lacks `body_prose`. The check then proves nothing on those sites.
- Why O1: it sends only block types and fields the site just returned, so the schema cannot refuse them. Could break later: the first string field is a constrained value (select, URL). `run-acceptance` already depends on the same pick, so both fail together and are fixed once. A home entry with no blocks fails with a named reason.

**F6, #909 compare and revert.**
- Compare. O1 (pick): expect only the marker (`ACC-<stamp>`), which has no characters HTML escapes. Revert proofs use `absent: [marker]` and drop `present: [old]`. O2: HTML-escape expectations before `includes`. The escape set must match the renderer. O3: decode entities in the page. Largest. O1 could break later: a revert proof no longer shows the old text is back. The applied status of the revert write still shows it.
- Revert. O1 (pick): `mark` records the failure and the run throws once at the end, so every revert line still runs. Between each write and its revert only `proveServedPage` (never throws) and `mark` run (BT `run-acceptance.ts:327-333`). O2: an undo stack run in `finally`. Covers thrown transport errors too, with about 15 new lines. O1 could break later: after one failed proof the run still makes the later edits. Each reverts itself.

**F7, #911.** O1 (pick): delete the row assertion. O2: restore inputs in the SKILL.md row. That undoes e52c065536 for one of 44 catalogs. O3: delete the whole test. Loses the three fixed-reference checks on `go-live-ready.md`. Nothing breaks later with O1.

**F8, #899.** O1 (pick): delete the preflight block, since the fit check runs in the same function. O2: preflight reads `logo.src` itself. Duplicates `convert-fit.ts:200-218`. Could break later with O1: the favicon rule narrows from `favicon.*` to `favicon.svg|png` (`convert-fit.ts:219`). That rule already runs on every preflight, so no project that passes today fails.

**F9, #892 why #197 missed it.** Not a choice, a required statement (signpost 6a). #197 was scoped to backup and drill (BT `issues/chart/emdash-fleet-snapshot/CHART.md:10`). The gap was seen and left as a seed (BT `issues/chart/emdash-fleet-unattended/CHART.md:23`). The script `main` functions are not under test, and tests pass a root by hand (BT `FLEET/test/wrangler-pin.test.ts:72-94`). The fix for that cause is the helper that takes the context, plus one test on a subfolder site.

## 3. Proof per outcome

| Outcome | Cheapest proof |
|---|---|
| #891 | Unit test through the cf-transport fake fetch: two recorded pages, first with `result_info.cursor`, bucket on page 2 is found. Recorded shape from P2. |
| #892 | Test: fixture site with `repo_subdirectory: website`, `siteRunner(resolveSite(site))` runs Wrangler with cwd `<repo>/website`. Extend `FLEET/test/wrangler-pin.test.ts`. Plus `grep createFleetRunner( FLEET/scripts` shows one caller outside `fleet-runner.ts`. |
| #906 | `FLEET/test/run-health.test.ts` or a health-site test: token only in `<repo>/website/.env`, check `scheduled-task` receives it. |
| #895 | `validateHandoffSchema` on a handoff with `/home/u/.config/emdash-fleet/fleet.yaml` for each of the four phases returns valid. Same call on main returns the refusal first (red, then green). |
| #899 | `EMDASH/test/launch-preflight.test.ts`: project with `logo.src` `/images/brand/acme-logo.png` and no `logo.*` passes preflight. |
| #901 | `DEPLOY/test/access-gate.test.ts:317` changes: the token create call carries no 24h lifetime. |
| #902 | Same test file: authed probe answered with the recorded denial halts `ACCESS_PROOF_FAILED`. Recorded 200 still passes. |
| #903 | Same test file: after `proveGate`, the file at `recordPath` has `proofs.prove` set. |
| #904 | `EMDASH/test/launch-recovery.test.ts`: the command line copied from the doc parses. Recovery without `--registry` exits USAGE. |
| #907 | `FLEET/test/health-checks.test.ts`: groups `success:10, clientDisconnected:4` pass. `scriptThrewException:1` fails. |
| #908 | `EMDASH/test/first-boot.test.ts`: fake site whose home collection is not `pages` and that answers 409 to `body_prose` passes check 5. |
| #909 | `EMDASH/test/served-page-proof.test.ts` and the acceptance test: title `A & B` served as `A &amp; B` passes. A failed setting proof still sends the revert write. |
| #911 | The report's own command passes. |

External observations at charting, each one read-only:

- P1, single-page list calls: `GET /accounts/{id}/workers/scripts` and `/workers/domains`, read `result_info`. Identity: any registry account token with Workers Scripts Read. Changes a leaf only if a cursor or `total_pages > 1` appears.
- P2, R2 list: `GET /accounts/{id}/r2/buckets?per_page=1` on an account with two or more buckets. Record where the cursor sits, the query parameter name, and the last-page shape. Identity: R2 read. MK: `result_info.cursor`, parameter `cursor`.
- P3, Access denial shape: `GET` a host behind any existing Access app with made-up `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers, `redirect: manual`. Record status and headers. No identity needed beyond the hostname. If no gated host exists, this needs an operator row, because opening a gate is a live change. OP says 401.
- P3b, token lifetime: `GET /accounts/{id}/access/service_tokens`, read `duration` and `expires_at` of existing tokens, and confirm in the API reference that `duration` is optional. Identity: Access Service Tokens Read. No refresh call is made.
- P4, worker status values: one GraphQL `workersInvocationsAdaptive` query grouped by `status` over 7 days on any account. Identity: Account Analytics Read. Confirms the spelling `clientDisconnected` and lists the others.
- EmDash content create (#908): no observation needed under F5 O1, since the check already posts a clone of the home entry today.

## 4. Leaf split

| Leaf | Reports | Depends on |
|---|---|---|
| L1 doc-test-green | #911 | none. First, red on main. |
| L2 r2-list-follows-cursor | #891 | P2 |
| L3 fleet-uses-app-root | #892, #906, setup `--repo` and `repo_root` | none |
| L4 fleet-file-is-string | #895 | none. `setup.md` is L3's. |
| L5 gate-proof-saved-and-true | #901, #902, #903 | P3, P3b |
| L6 launch-single-rules | #899, #904 | none |
| L7 health-ignores-client-disconnect | #907 | P4 |
| L8 first-boot-fixture-from-site | #908 | none |
| L9 acceptance-marker-and-revert | #909 | none |

L1 can fold into L6 (same skill, same test file) if fewer leaves are wanted. L8 and L9 both touch the block-string pick. L8 moves it to a shared export and L9 does not change it, so there is no dependency. No other file is shared between leaves except `health.md` (L3 line 26, L7 check 6 text), which is two separate lines.

Not charted: #896, per signpost 3a. No report here is closed as fixed on main. No report moves to emdash-static-parity. #899's surviving rule lives in `convert-fit.ts`, which that chart may edit, so it should know the launch preflight now relies on it alone.

## 5. Pitfalls

- R1, a tenth fleet script picks its own root again. Removed by `siteRunner(ctx)` being the only site entry and the grep done-criterion.
- R2, existing test stubs encode the defects: `access-gate.test.ts:317,321` asserts `24h`, `launch-recovery.test.ts:567` uses the sibling `deploy-registry.json`, preflight tests expect "logo file missing". Each leaf changes its stub in the same commit, red first.
- R3, `proveGate` gains a parameter and has three callers (`launch-core.ts:684`, `run-access-gate.ts:84`, `run-upgrade.ts:1378`) plus the `LaunchDeps` type (`launch-core.ts:357-361`). TypeScript catches a missed one. Run `bun run hooks:typecheck`.
- R4, catalog-wide edits leave per-skill tests red, as e52c065536 did. Out of scope here. Worth a seed: the commit gate did not run `EMDASH/test`.
- R5, `dist_root` is also declared `type: path` with an absolute description (BT `.claude/skills/dev-build-astro/SKILL.md:82-83`, `EMDASH/SKILL.md:66-67`). Same class as #895, no report. Check once at charting whether it is refused. If so it is a seed, not this chart.
- R6, `register.md:11-13` declares an environment variable name (`EMDASH_FLEET_FILE`) as a handoff input, and `register.md:15-16` declares the fleet file as a `type: path` output outside the repo. L4 should check whether output verification refuses it, and fix it in the same leaf if so.
- R7, sites that worked around #906 by copying the token to the repo-root `.env` lose health until the token is in the app-root `.env`. That is where launch wrote it, so only a hand-edited site is affected. The leaf says so.
- R8, gates opened before L5 still hold 24 h tokens. New walks only (signpost 4a). The report's one-time refresh call is the consumer's fix.
- R9, P3 may show Access answers the same 401 shape as an origin. Then F3 falls back as written, and the leaf must say the path-plan proof is weaker.
