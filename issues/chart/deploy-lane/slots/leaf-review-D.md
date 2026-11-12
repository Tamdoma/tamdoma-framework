# Leaf review and correction 2 check, chart deploy-lane, slot D

Code read at HEAD 84e53c1e11 on 2026-11-12 (no change to the cited files since aeb0b7f825). Paths are under `.claude/skills/` unless noted.

## 1. Correction 2

- H1, narrowed R3 strands a first-build site. The exception keys on "log records this attempt" plus "no open cycle". A first build has no cycle at all. Reachable state: a first publication crashes in `dev-cf-pages-deploy/scripts/deploy-core.ts` `finishActivatedDeploy` after the deploy log write and before `transitionToLive`. The exception fires, removes the holder "with no other step", and leaves the site `deploying` with no pending file. The next run sends it to `runSingleSiteDeploy` (`deploying` is in `DEPLOYABLE_STATES`), and `subroutines/validation/preflight/index.ts` `runPreflight` halts `LEDGER_STATE_CONTRACT_VIOLATION` on every run. The exception also fires when the dist is unchanged, where today's finish would have completed the state, snapshot and cycle steps. Fix: the exception applies only when inputs changed, the site is already `live`, and no cycle is open. Unchanged inputs always take the normal finish. A changed dist on a site still `deploying` takes the reset with debt.
- H2, same exception, missing snapshot. Changed inputs, site `live`, no open cycle, crash before the snapshot step on a first build: the holder is removed and no snapshot exists. `run-network.ts` `republishMissingSnapshot` then refuses with `SNAPSHOT_SOURCE_CHANGED`, which is today's rule for sources changed outside the update loop. This is acceptable, but the leaf should state it as the expected outcome so the implementer does not add a repair.
- Debt scope, error-string marker, discard refusal, address failover, URL-smoke resolve: none. No reader matches the `error` text of a `09-deploy` entry except `existingSkippedDeployLog` (`LIVENESS_SKIPPED`), which a debt entry cannot satisfy.

## 2. Leaf rebuilt-attempt-reset

- A1, criterion 5 and brief line 7 carry H1. Reword both to the three-part condition in H1 and add the first-build crash state as a named case under criterion 1 (it resets and redeploys).
- A2, criterion 1 "closed cycle taken from the rebuilt dist" cannot be met for a first publication, which has no cycle (`maybeHashIdenticalUpdate` comment, blueprint-route design D6). Fix: "and its cycle closed where one was open".
- A3, criterion 2 "a snapshot republish failure after the reset" is unreachable. A site that owes a deploy skips the `already_deployed` branch, the only caller of `republishMissingSnapshot`. Fix: "a later failed `09-deploy` entry of any kind neither clears nor creates debt".
- A4, owned surfaces miss the offline Wrangler fake. The design decides the fake "answers `deployments status` on that path", and that code is `dev-cf-pages-deploy/test/offline-cloudflare/index.ts` and `test/_helpers/wrangler-shim.mjs`. `test/wrangler-replay.test.ts` asserts no answer exists for an argv without a production caller, so it changes too. Add all three.
- A5, the `deploy-error.schema.json` question has an answer at HEAD: the schema is used only when writing (`writeJsonAtomic` in `deploy-core.ts` `writeFailure` and `scripts/shutdown-core.ts`), and `scripts/libraries/generate-schemas.ts` rewrites its enum from the code list. No reader validates an existing file. The enum value can go with the code. Replace the "Open for the plan" line with this.
- A6, owned surfaces miss `admin-satellite-discard/SKILL.md`, which describes the refusal. The discard tests exist (`admin-satellite-discard/test/refusals.test.ts`).
- A7, the design quotes R1, R2 and the first R3 in full although two corrections replace them. As the implementer I would have to diff three blocks to find the binding rule. Fix: one short "binding as corrected" list above the verbatim text.

## 3. Leaf pages-public-liveness

- B1, criterion 1 "no request in those checks resolves through the OS resolver" is false as worded. The DoH requests themselves resolve `cloudflare-dns.com` and `dns.google` through the OS. Fix: "no request to the site's hostname".
- B2, criterion 1 asks pitch deploy to pass URL smoke. `runPerPitchDeploy` runs liveness only. Fix: name liveness for pitch.
- B3, the per-request cap is fixed at "the smaller of 5 s and the caller's time left" in the brief, while the correction says the caller's signal bounds the query outside settle. The second leaf needs 30 s (`dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` `fetchDohAddresses`). Fix: the cap is a caller argument, and pages passes 5 s.
- B4, the query contract does not yet serve the second leaf, which says this leaf "accepts it in its brief". Missing: with types A and AAAA the result is kept per type and first-positive never cuts off the other type, and a caller can get every resolver's own answer or error (a one-resolver call is enough if stated). Add both to the interface line so the promise has an owner.
- B5, the pinned-connect proof needs a decision the design leaves implicit. I ran it today on Bun 1.4.4: a local `Bun.serve` TLS server with a test CA, `fetch` to `https://127.0.0.1:<port>/` with `Host`, `tls.serverName` and `tls.ca` returned 200, a mismatched `serverName` failed `ERR_TLS_CERT_ALTNAME_INVALID`, and no `ca` failed `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. So the pinned fetch must pass the caller's `tls` options through, or the test CA cannot reach the real transport without a test branch. State it in the interface. The readiness proof can cite this run in place of "as the Workers tests already do", since those use `tls.connect`, not `fetch`.
- B6, readiness proof 1 lists `workers.dev` and `example-pitch.workers.dev` as queried hosts and reports no result for them. Add the result, or drop the hosts and note the pitch `workers.dev` reply as not yet recorded.
- B7, passing addresses from liveness to smoke: `checkLiveness` returns `DeployLog["liveness_check"]`, which is written under `deployLogSchema`. The addresses must travel beside that value, not inside it, or the deploy log schema and `scripts/libraries/contracts.ts` become owned surfaces. State which.

## 4. Leaf shared-dns-query

- C1, criterion 1 "the same recorded evidence" includes each resolver's `error` text, built today in `fetchDohAddresses` ("DoH query failed with status N"). A shared query returns its own failure values. Fix: say the evidence shape and verdicts are unchanged and error wording may change, or require the shared query to expose HTTP status and DNS Status so readiness can keep its text.
- C2, criterion 3 "no file outside `cf-transport` sends a DoH request or parses a DoH JSON answer" is failed by the offline seam, which must answer DoH hosts, and by test fixtures. Fix: "no production file".
- C3, depends on B3 and B4. Until the first leaf's brief carries the caller cap, per-type results and per-resolver answers, criterion 1 cannot be met inside this leaf's owned surfaces.
- Lesson retirement, named files and tests: none. The lesson line exists (`learnings/LESSONS.md`, "DNS answer data does not establish record type") and all three EmDash test files exist.
