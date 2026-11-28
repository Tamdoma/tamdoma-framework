# Map A: emdash-launch-fleet

All claims tier better-than-training (inspected main, 2026-11-28) unless marked. Main fixes none of the thirteen; #911 runs red on main (`bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"`: 1 fail at :1194).

## Per report

- #891 R2 list: `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` listR2Buckets reads one page (comment "Single page ... does not expose per_page pagination" is false per the report). `CfResponse<T>` (:44) has no `result_info`. Callers: deploy-core.ts bring-up allocation (:2947, :2950) and uploads bucket (:3289, would re-create an existing bucket past page 1 and halt UPLOAD_BUCKET_SETUP_FAILED, same cause), emdash-profile.ts:327 (permission read), fleet run-setup.ts:75, run-register.ts:72. Smallest change: listR2Buckets follows `result_info.cursor` (add the optional field to CfResponse). One function, every caller fixed. Alt: `GET /r2/buckets/{name}` presence read, needs 404 handling and 4 call-site edits; rejected as more change.
- #892 Wrangler root: `createFleetRunner(account, dryRun, projectRoot)` (libraries/fleet-runner.ts:11) takes any root; health-site.ts:137, write-heartbeat.ts:30, write-health-heartbeat.ts:29, run-alert-test.ts:88, run-setup.ts:113, run-watch-install.ts pass `process.cwd()`; backup-site, run-register, run-restore-drill pass `ctx.appRoot` (fleet.ts:45 builds it). #197 fixed call sites, so the next call site repeated the bug. Root-cause fix: `createFleetRunner` takes the site context (`{account, appRoot}`) instead of a free path, so no caller can pass the repo root. restore-drill's `deployRunner(worktree)` passes `{...ctx, appRoot: <worktree app root>}`. Also the double `website/website` in run-setup (`--repo` relative to the changed cwd): resolve `--repo` to absolute once at parse.
- #895 fleet path type: `type: path` on `fleet_path` in backup.md, health.md, schedule-install.md; register.md `EMDASH_FLEET_FILE`/`fleet_file`; validator resolves only repo-root-relative or in-repo absolute (hooks/infrastructure/handoff.ts:8-29). Fix: `type: string` for the out-of-repo absolute fleet file (report's local fix). Check setup.md `repo_root` too (consumer repo root; in-repo when run from it).
- #899 logo rule: launch-core.ts:218-233 checks `public/images/brand/logo.*` and `favicon.*` by name, then runs `collectConvertFitFindings` (:237) whose lib/convert-fit.ts:200-225 already checks `site-chrome.json logo.src` exists under /images/brand and favicon.svg|png. Fix: delete launch-core.ts:218-233. Pure deletion, one logo rule (convert-fit, which write-profile.ts:369 agrees with).
- #901 token lifetime: access-gate.ts:49 `SESSION_DURATION = "24h"` is used for both the Access app `session_duration` (:109,:118,:125, browser session, fine) and the service token `duration` (:187, token lifetime). Fix: stop passing a duration to the token (Cloudflare default 8760h per docs, model-knowledge, to observe) or a separate long constant. The token is deleted at close (:319), so a long life costs nothing. Removes the refresh step the report asks for. Recovery probes (launch-core.ts:987-1009) then keep working past 24 h.
- #902 authed probe: access-gate.ts:281 verdict is binary gated/passed; `satisfied` (:243-246) passes any non-gated authed response, 401/403 included. Fix: an authed probe expecting "passed" also needs a status that is not 401/403 (Access's own denial for a bad token). Open: what the worker root and allowPaths answer when authed (EmDash placeholder 200; `/_emdash/api` may answer its own 401/404), so the rule is "not an Access denial", not "200". Needs one observation of a bad-token response shape (Access 401/403 body or `cf-access-*` header).
- #903 proof not saved: proveGate sets `record.proofs.prove` (:300) in memory. run-access-gate.ts:85 writes after; launch-core.ts:684 does not (closeGate writes it later only when the same process closes). Fix: proveGate takes `recordPath` and writes, like openGate and closeGate; delete run-access-gate.ts:85.
- #904 doc flag: gate-close-recovery.md:35 omits `--registry`; launch-core.ts:1381 falls back to `discoverSiblingRegistry` and :1022 uses it for placeholder deploy. Two options: add `--registry <registry_path>` to the doc (one line) and keep the fallback; or make `--registry` required like every other mode (:1283-1295) and delete `discoverSiblingRegistry` (removes a fallback, matches the other modes). Pick: required + delete fallback + doc line.
- #906 token home: launch-core.ts:760 writes `EMDASH_TOKEN` to `<projectRoot>/.env`. Every reader takes `process.env` (content-update.ts:297, run-acceptance.ts:80, import.ts:339, verify-client-acceptance.ts:44, health-site.ts:138), i.e. the `.env` Bun loads from the cwd, which is the repo root (fleet children spawn in `site.repo_root`, run-health.ts:51; framework scripts run from the repo root). One home: launch writes the token to the repo-root `.env` (the git top level of the project). For a root site the two paths are the same file, so nothing changes there.
- #907 disconnects: health-checks.ts:215 fails on any non-`success` group. Fix: treat `clientDisconnected` as benign (allow-list `success` and `clientDisconnected`, so unknown new statuses still fail). Update health.md:35 check 6 line. Status values per Cloudflare GraphQL docs (model-knowledge: success, clientDisconnected, scriptThrewException, exceededResources, internalError) need one read-only observation or doc citation.
- #908 first-boot check 5: verify-first-boot.ts:862-930 copies home's live data (good, schema-valid) then adds `eyebrow/heading/subheadline` strings and four `body_prose` blocks and POSTs to hard-coded `/_emdash/api/content/pages` while it read home from `home.collection`. `body_prose` appears nowhere else in dev-build-emdash (grep), so the fixture fits only the kit fixture site. Fix options: (a) build the markdown values into a block type and string field that home's live data already holds (schema-valid by construction), POST to `home.collection`; (b) read the collection schema and pick a rich-text field; (c) skip check 5's block part. Pick (a) if home has a block with a string field; open for consultants.
- #909 acceptance: run-acceptance.ts `mark` (:84-87) throws on failure before every revert (block :154-162, add :206, image :300, menu :318, setting :325-333), so any failed edit step leaves the edit live, not only the setting. And proveServedPage (content-update.ts:826-848) matches raw strings; `setNew = setOld + " ACC-" + stamp` carries `&`. Fix: match only the unique marker `ACC-<stamp>` (no HTML-special chars, removes the escaping class), and run each step's revert in a `finally` so a failed proof still reverts before the throw.
- #911 doc test: test :1183-1196 asserts a SKILL.md row containing `launch/go-live-ready` and `project_path`; e52c065536 dropped input cells from catalogs (an operator-approved catalog change). Fix: delete the two SKILL.md row assertions (outdated expectation, reason: catalog no longer lists inputs); keep the doc assertions.
- #896: not charted (signposts 3a, N1).

## Open forks (only where a leaf changes)

1. #902 what "authed passed" must observe: not 401/403 (pick) vs exactly 200 vs absence of an Access header. Exactly 200 breaks on allowPaths whose origin answers 404/401 itself.
2. #908 fixture source: reuse home's own block/field (pick) vs schema read vs drop the block roundtrip.
3. #904 required flag vs doc-only.
4. #906 repo-root `.env` (pick) vs make every reader look in the app root. Readers are many; writer is one.
5. Split (below).

## Proofs

- Recorded/fixture tests at the boundary exist: cf-rest tests, access-gate tests, launch-sequence.test.ts, first-boot.test.ts, fleet tests (to locate). Each fix gets a fail-first case there.
- Outside contracts to observe once at charting (read-only, needs a Cloudflare API token with R2 read and Access read; signposts 5a): (P1) `GET /accounts/{id}/r2/buckets?per_page=1` returns `result_info.cursor` and a second page follows it; (P2) Access service token create default duration (doc read, or `GET /access/service_tokens` showing `expires_at` of a token created without duration; creating is a write, so doc citation only unless a throwaway token is granted); (P3) a bad-token request against an Access-gated host answers 401 or 403 (needs a gated host; may be cut to doc citation); (P4) GraphQL `workersInvocationsAdaptive` status enum (doc or schema introspection, read-only); (P5) EmDash content create 409 body for unknown block type (EmDash source read, local).

## Split (proposal)

Epic emdash-launch-fleet, leaves parallel, no dependencies:
- `r2-bucket-pages` (#891)
- `fleet-app-root` (#892 #895 #907): fleet scripts and phase docs
- `token-home` (#906): launch writes token where readers read (could fold into fleet-app-root; different owner file)
- `gate-token-proof` (#901 #902 #903 #904): access-gate.ts and recovery
- `launch-checks-fit-site` (#899 #908 #909 #911): preflight, first-boot, acceptance, doc test

## Pitfalls

- A fix at one call site again (#197 lesson): remove the free root parameter (fleet runner) so the class cannot recur.
- Recording-replay tests that encode the bug (spine replay of proveGate in spine.ts:421-456): update recordings where a fix changes outputs.
- Token default lifetime changing at Cloudflare: cite the doc with date; token deleted at close anyway.
- Marker-only matching could match a stale page holding an older marker: the stamp is unique per run.
