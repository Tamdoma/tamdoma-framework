# launch-a verdict report — dev-build-emdash launch tests

## Verdict table

| file | check | verdict | evidence | proof |
|------|-------|---------|----------|-------|
| launch-preflight.test.ts | AC1 env: missing registry key / empty env halt naming variable, never value | keep | Secret-handling halt contract; names key not value | captureCoded + message includes/excludes |
| launch-preflight.test.ts | AC1 brand: missing logo/favicon halts naming file | keep | Preflight blocks launch without brand assets | halt code + path in message |
| launch-preflight.test.ts | AC1 import guard: verified launch.json halts at L10, rerun passes with runtime | keep | Join guard protects rerun path | halt names L10 + rerun writes runtime emdash |
| launch-preflight.test.ts | AC2 static: no emdash deps, no fetch, no OAuth leaks | keep | Proves preflight is pure (no Cloudflare API, no secret echo) | fetch spy throws + SENTINEL not in logs |
| launch-preflight.test.ts | AC3 complete: callback URL, deploy.yaml writes, preflight.json, verified-email note | keep | OAuth callback URL is the operator contract for GitHub app config; exact match justified | exact callback URL + written yaml fields + evidence redaction |
| launch-preflight.test.ts | AC3 review absent stays absent | keep | No phantom review block | yaml review undefined |
| launch-preflight.test.ts | AC4 pin: exact equal passes, range/unequal halt | keep | Pin = version skew guard on paid launch step | EMDASH_PIN_INVALID code |
| launch-preflight.test.ts | AC5 L4 empty secret env halts | keep | Secret precondition halt names env not value | EMDASH_SECRET_ENV_MISSING + redaction |
| launch-preflight.test.ts | AC5 L4 sender not enabled halts | keep | Sender domain precondition | EMDASH_SENDER_DOMAIN_INVALID + redaction |
| launch-preflight.test.ts | AC6 U4 failed preflight calls neither openGate nor runPrep | keep | Order guard: no gate opens on failed preflight | openCalls/prepCalls = 0 |
| launch-sequence.test.ts | runLaunch orders stubs and passes gated headers | keep | Exact dep call order protects a paid launch sequence (gate open before prep, close last); commitFiles = written_paths contract; sleeps assertion REPLACED (see map) | calls.order sequence + accessHeaders + launch.json shape |
| launch-sequence.test.ts | sleeps == [20000] | replace | Exact 20s was operator value, not the guarantee; guarantee is one positive post-close wait before probing a just-closed gate | new asserts sleeps.length==1 and >0; seed POST_CLOSE_WAIT_MS=0 fails, revert passes |
| launch-sequence.test.ts | commits tracked removed paths | keep | Data guarantee: conversion removals land in git | real git repo ls-tree/status |
| launch-sequence.test.ts | commits only written paths when removed_paths empty | keep | Guard against stray commit surface | commitFiles list + no listHeadFiles |
| launch-sequence.test.ts | rejects malformed removed_paths | keep | Receipt parse boundary | LAUNCH_GUARD_FAILED names removed_paths |
| launch-sequence.test.ts | repo-relative handoff paths for L4 | keep | Handoff files must stay repo-relative | isAbsolute false on recorded paths |
| launch-sequence.test.ts | persists import receipt beside package | keep | Receipt consumed by first-boot check 1 | .emdash/import-receipt.json verified fields |
| launch-sequence.test.ts | toRepoRelativePath rejects outside-repo | keep | Path-escape guard | throws "escapes the repository" |
| launch-sequence.test.ts | pushes nothing before prove passes | keep | Gate must prove before deploy | order stops at proveGate on failure |
| launch-sequence.test.ts | prove guard: paths plan / public destination / single policy / missing anonymous checks | keep (4 tests) | Access-gate shape guards: wrong plan opens the site | LAUNCH_GUARD_FAILED "prove" |
| launch-sequence.test.ts | claim guard: claimed status / non-admin role / viewer scopes | keep (3 tests) | Setup-claim preconditions guard admin bootstrap | LAUNCH_GUARD_FAILED "claim" |
| launch-sequence.test.ts | claim guard retries cold setup status | keep | Cold-worker retry bound (3 calls then proceed) | statusCalls==3, claimSetup reached |
| launch-sequence.test.ts | import guard: two admins / missing collection / unverified receipt without close | keep (3 tests) | Import preconditions + gate stays open on unverified receipt | LAUNCH_GUARD_FAILED + no closeGate |
| launch-sequence.test.ts | post-close guard: live setup / missing login redirect | keep (2 tests) | Post-close probes verify gate actually closed | LAUNCH_GUARD_FAILED "post-close" |
| launch-sequence.test.ts | rerun skips recorded claim on role 50 | keep | Idempotent rerun contract | second run omits claimSetup, claim.skipped |
| launch-sequence.test.ts | full run leaks no credentials | keep | Security: no token/secret in logs, .env, gate record, evidence, handoffs | scans all written files |
| launch-sequence.test.ts | invalid pin blocks openGate | keep | Pin precedes gate open | EMDASH_PIN_INVALID, order=[preflight] |
| launch-sequence.test.ts | failed preflight runs before pin | keep | Preflight precedes pin | order=[preflight] |
| launch-sequence.test.ts | recovery: closes on no-bringup / verified import / recorded claim; halts on bringup-without-claim; crash leaves unsafe | keep (5 tests) | recoverGateClose safety rules protect open gate from unsafe close | closed/closeCalls + LAUNCH_RECOVERY_UNSAFE |
| first-boot.test.ts | complete recording passes | keep | Full happy-path through stubbed live API | ok + findings empty |
| first-boot.test.ts | admin proof fails closed without client env | keep | Fail-closed security | FIRST_BOOT_SIGNED_IN_LEAK |
| first-boot.test.ts | collection drift: missing entry / bad receipt / crawl failure | keep (3 tests) | Import-integrity findings guard data correctness | FIRST_BOOT_COLLECTION_DRIFT checks 1/2 |
| first-boot.test.ts | lens widget / site url set / draft visible / publish slow on put conflict / sitemap stale | keep (5 tests) | Each finding guards one live-site guarantee | specific finding codes |
| first-boot.test.ts | field fixtures round-trip and cleanup deletes temp | keep | Field-type contract + cleanup guarantee (no orphan temp entries) | temp rec inspected + delete recorded |
| first-boot.test.ts | field create transport failure becomes finding not throw | keep | Error-to-finding mapping | FIRST_BOOT_FIELD_ROUNDTRIP |
| first-boot.test.ts | field roundtrip fails on boolean type and still deletes | keep | Cleanup on failure path | finding + delete recorded |
| first-boot.test.ts | field roundtrip fails on served content | keep | Served-content proof | FIRST_BOOT_FIELD_ROUNDTRIP |
| first-boot.test.ts | cron missing fails | keep | Cron evidence in tail | FIRST_BOOT_CRON_MISSING |
| first-boot.test.ts | signed-in leak on bad passkey via real openAdminSession | keep | Fail-closed on unparseable passkey | FIRST_BOOT_SIGNED_IN_LEAK |
| first-boot.test.ts | cache headers pass/fail/media via local server | keep (3 tests) | Real Bun.serve responses prove header parsing on wire text | finding codes absent/present |
| first-boot.test.ts | cache purge publishes home before MISS-then-HIT; stops on pending draft; no home entry without mutation | keep (3 tests) | Purge-before-probe ordering + pending-draft protection (never overwrite client draft) | callOrder index compare / no publish |
| first-boot.test.ts | media upload passes without listing; bad headers; upload failure | keep (3 tests) | Media check contract: upload-file-delete, no list dependency | call counts + finding codes |
| first-boot.test.ts | media stub rejects svg upload like the real allowlist | delete | Asserts stub-internal branch production never reaches (checker uploads PNG only); guarded no real guarantee | stub mutation (svg 400->201): all 37 remaining tests pass |
| first-boot.test.ts | cache stale HIT then MISS / permanent HIT fails | keep (2 tests) | Cache settle semantics | ok true / FIRST_BOOT_CACHE_HEADERS |
| first-boot.test.ts | sitemap unchanged-200 / presence-absence / read-after-delete stale / keeps listing deleted slug | keep (4 tests) | Sitemap freshness window semantics | SITEMAP_STALE variants |
| first-boot.test.ts | draft publication fails when same URL keeps cached 404 | keep | Edge-cached 404 blocks publish proof | FIRST_BOOT_PUBLISH_SLOW "temp not visible" |
| first-boot.test.ts | acceptance draft publication fails on cached 404 | keep | Same edge semantics for runAcceptance | throws "draft not served" |
| first-boot.test.ts | stale rev is rejected | delete | Asserts stub-internal _rev check production never sees; strict stub itself remains and still catches a dropped _rev in production PUT (seed below) | seed: drop _rev from verify-first-boot PUT -> "complete recording passes" fails; stub strict-mutation: all 37 pass |
| first-boot.test.ts | revert conflict fails | keep | Revert safety: conflict surfaces as finding | FIRST_BOOT_PUBLISH_SLOW "revert not applied" |
| first-boot.test.ts | token reads only via secret-env (source scan) | replace | Source lint pinned helper names; guarantee is tokens never surface unredacted; three behavioral proofs cover both token sources and runAcceptance | three redaction tests (env read, client-env file read, acceptance error body); seeds: bypass secret-env fails both files' tests |
| go-live-checks.test.ts | happy path disable_after_config_sync + 404 workers.dev | keep | Full green path | ok + empty findings |
| go-live-checks.test.ts | AC1 every fetch hits cloudflare-dns.com, every curl carries --resolve | keep | Pinned-DNS guarantee (checks must hit the domain IP, not stale resolver); bearer header presence | all urls host assert + argv --resolve spec |
| go-live-checks.test.ts | AC2 missing evidence / non-success domain halts before any poll | keep (2 tests) | Halts before any network on missing/unfinished deploy evidence | zero fetch/spawn calls |
| go-live-checks.test.ts | GO_LIVE_WORKERS_DEV 200-vs-404 both directions + keep_enabled pass | keep (3 tests) | Post-cutover workers.dev contract per config mode | GO_LIVE_WORKERS_DEV |
| go-live-checks.test.ts | SITEMAP_HOST / ROBOTS_HOST / SITE_URL / MEDIA_HEADERS x2 / GITHUB_SECOND_USER / OAUTH_UNLINKED / MANIFEST / ADMIN_REDIRECT | keep (9 tests) | Each finding = one go-live precondition on the live domain | specific finding codes |
| go-live-checks.test.ts | token never appears in findings | keep | Security redaction over serialized findings | detail + JSON.stringify free of TOKEN |
| go-live-checks.test.ts | unlinked OAuth runs agent domain proofs and retains result (x2) | keep | One failing check doesn't short-circuit remaining proofs | findings set + MISS/MISS/HIT + applyCalls==2 |
| go-live-checks.test.ts | unlinked OAuth does not bypass unsafe domain preconditions | keep | Unsafe manifest blocks domain mutations | no non-curl spawn, applyCalls==0 |
| go-live-checks.test.ts | GO_LIVE_CRAWL non-zero exit | keep | Crawl gate | GO_LIVE_CRAWL + --resolve spec |
| go-live-checks.test.ts | GO_LIVE_CACHE: second-not-HIT / MISS-after-purge-then-HIT / permanent HIT / publish fails / pending draft stop | keep (5 tests) | Cache purge semantics incl. pending-draft protection | homeReads sequences + no rev-1 publish |
| go-live-checks.test.ts | GO_LIVE_PURGE fails on proof failure and still reverts | keep | Revert guarantee on failed purge proof | applyCalls==2 |
| go-live-checks.test.ts | R6 full pass crawl+cache+purge green | keep | End-to-end green | ok + every argv --resolve |
| go-live-checks.test.ts | GO_LIVE_NO_PROJECT halts missing/empty projectRoot | keep | Precondition halt before polls | zero fetch/spawn |
| client-acceptance.test.ts | claim starts on the setup page | keep | Named contract: live empty-DB worker 404s on /; CLAIM_START_PATH is the consumed constant | constant equality |
| client-acceptance.test.ts | client acceptance on scratch local EmDash | keep | End-to-end security guarantee: invite role 40, editor cannot write settings/tokens, marker publish, 2-credential gate, disable blocks auth | live local worker assertions |
| client-acceptance.test.ts | openAdminSession two-session signCount proof | keep | Passkey replay protection: signCount must advance, raw restore at old count rejected | saved1>saved0>initial + rawStatus==401 |
| recordings/emdash-launch/* | spine fixtures | keep | Read-only recorded upstream outputs consumed by spine.test.ts (other unit) | unchanged |

## Mapping table

| old check | new proof | proof lands | old removed |
|-----------|-----------|-------------|-------------|
| expect(calls.sleeps).toEqual([20000]) | sleeps.length==1 && sleeps[0]>0 | same test, same commit | yes (same commit) |
| "token reads only via secret-env" source scan | three token-redaction behavior tests | first-boot.test.ts, same commit | yes (same commit) |
| "media stub rejects svg upload" | none — stub-internal, no production guarantee | n/a | yes |
| "stale rev is rejected" | strict stub retained; kept "complete recording passes" fails when production drops _rev | same commit | yes |

## Seeded breaks

| seed | red | green |
|------|-----|-------|
| POST_CLOSE_WAIT_MS 20_000 -> 0 (launch-core.ts) | "runLaunch orders stubs" fails sleeps[0]>0 — .temp/seed-sleep0-red.txt | passes — .temp/seed-sleep0-green.txt |
| readSecret -> raw process.env (verify-first-boot.ts) AND resolveSecret -> raw env (run-acceptance.ts) | env-echo + acceptance-echo tests fail (token literal in output) — .temp/seed-secretread-red.txt | all 3 pass — .temp/seed-secretread-green.txt |
| drop _rev from draft PUT body (verify-first-boot.ts) | "complete recording passes" fails ok==false — .temp/seed-norevput-red.txt | passes — .temp/seed-norevput-green.txt |
| stub drift: svg upload 400->201 AND PUT accepts stale _rev (test stub, not source) | n/a — deleted checks guarded stub only | all 37 remaining tests pass — .temp/seed-stubdrift-run.txt |
