# Forks merged, satellite-deploy-truth (autopilot, origin/main 162fa4a30)

Sources: [forks-map-A](forks-map-A.md), [forks-map-B](forks-map-B.md). Tags name the slots that wrote the line.

## Q-whoami
- `whoami --json` is refused at 4.54.0, recorded at `dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/p1-whoami-json/` (A,B).
- The Wrangler runner already pins `CLOUDFLARE_ACCOUNT_ID` and the token to the resolved values (`scripts/libraries/wrangler-runner.ts:26-29`), so the fingerprint compares the resolved id with itself (A,B).
- Preflight already GETs `/accounts/<resolved>/workers/scripts` with the same token (`preflight/index.ts:97-110`). That read is the access sensor (A,B).
- A 4.143.1 pin bump still fails: its whoami JSON has `accounts[]`, not the scalar the parser reads, and every Pages recording needs re-capture (B).
- Token verify is not account proof: the restricted token verified active but was denied the Workers list (`shared-contracts/slots/capture-run-report.md:28,31,37`) (B).
- Pick: delete `assertWhoami`. Split the scripts-list read from quota math. Run it in deploy and shutdown preflight. Parse the envelope at the boundary, with a valid empty list accepted and a malformed success refused (A,B).
- F1: shutdown passes the receipt account into `resolveAccount`, but `env-resolver.ts:8` resolves from env with no comparison. Refuse receipt id != resolved id before the access read (B).
- Proof: the existing capture report shows the identity and the list read. No new grant is needed for the leaf's design. Tests use recorded or labelled synthetic REST answers (A,B).

## Sensor and pages-replay
- Dry run skips version, account and quota (`preflight/index.ts:137`), and the dry runner fabricates `{}` for every call (`wrangler-runner.ts:18`) (A,B).
- recording-replay is closed. The helper is `_shared/scripts/recording-replay.ts` and the Pages recordings exist. pages-replay needs no new capture (B, A checked).
- After the pick, whoami has no production caller. pages-replay drops it from the argv list and its criterion 3 blocker goes (A,B).
- F3: real 4.54.0 answers 10007 for an absent Worker, and `deploy-core.ts:592` only matches "no deployments". A pending record before the first deploy plus a crash makes the rerun throw (B, already flagged in the held design).

## Q-dilutor
- The audit reads `urls`, which no producer writes, and `|| []` turns absence into pass. B reproduced it locally: real allocator output, real audit, `status: pass`, `fetch_calls: 0` (A,B).
- Wrong target: "no recorded failures" instead of "every expected URL observed" (A,B).
- Reader: the landed `loadDilutors` (`arch-plan-satellite-network/scripts/link-plan-contract.ts:20`). new-rules-pilot is closed, so no blocked-by (B, A checked).
- Both writers stay covered: network-plan (`network-plan.ts:1161`) and the finalize-network swap (`finalize-network.ts:401,430`) (A,B).
- Coverage equals the distinct expected URLs. A missing file halts (A,B).
- Verdicts: 2xx pass. Redirect ending 2xx passes, with original and final URL kept. 404, 410, persistent 5xx, transport failure or timeout halt. One retry before a halt (A,B).
- Disputed, 403 or challenge: A warn-and-pass, B halt as "liveness unverified".
- Disputed, method: A direct GET, B browser navigation through the existing browser capability (SKILL.md:6 promises browser-backed checks).

## Q-slash
- No current emitter adds a slash. Canonical, og:url, sitemap and links all use `siteUrl + url_path`. The intake's slash sitemap came from an older release (A,B).
- Pick: `html_handling: "drop-trailing-slash"` passed only by the satellite callers of the shared config writer. Pages deploy and redeploy (`deploy-core.ts:244,533`) and shutdown (`shutdown-core.ts:205`), not pitch (`:716`) or the Workers callers (A,B).
- 4.54.0's config schema already has `html_handling`, so no pin move (B).
- Sensor: a post-deploy smoke that requests every emitted page URL with redirects off and requires a direct 200 and a self-canonical (A,B).
- Proof: one disposable workers.dev Worker with real renderer output on the Pages pin. Slashless gets 200, slash redirects to slashless, unknown gets 404, then delete and confirm absence. Needs a new operator grant (A,B).

## Leaf split
- Agreed: account-access (L1), dilutor-liveness, url-serving (live proof needs a grant and L1), pages-replay (after L1).
- Disputed: B gives F3 its own leaf. A folds it into pages-replay, whose held design already offers a red-first fix there.
