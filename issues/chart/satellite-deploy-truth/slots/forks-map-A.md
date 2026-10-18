# Fork map A, satellite-deploy-truth (autopilot, origin/main 162fa4a30)

Facts gathered by Explore (Haiku), spot-checked by A at the lines marked (checked).

## Q-whoami
- `assertWhoami` runs `whoami --json`, reads `account_id` or `account.id`, halts `CF_ACCOUNT_FINGERPRINT_MISMATCH` when it differs from `resolved_account_id` (`dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:86-95`, checked).
- The Wrangler runner already sets `CLOUDFLARE_ACCOUNT_ID=resolved_account_id` and `CLOUDFLARE_API_TOKEN=resolved_api_token` on every call (`dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts:26-29`, checked). Wrangler cannot act on another account, so the fingerprint can only compare the resolved id with itself. The only failure it could sense is "token does not reach this account".
- The next preflight step, `assertProjectQuota`, already GETs `/accounts/<resolved_account_id>/workers/scripts` with the same token and halts on any non-2xx (`preflight/index.ts:97-110`, checked). That read fails when the token does not reach the account. So the sensor whoami was meant to be already exists one line later.
- Workers deploy has no whoami at all. It trusts `CLOUDFLARE_ACCOUNT_ID` (`dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:25,44`).
- Recorded 2026-10-16: `whoami --json` at 4.54.0 exits 1, "Unknown argument: json" (`shared-contracts/recordings/.../wrangler-4.54.0/p1-whoami-json/`). No plain `whoami` recording.
- Shutdown preflight runs version plus whoami only, no REST read (`preflight/index.ts:159-169`, checked).

Options:
- O1 delete `assertWhoami`. Run preflight keeps the quota read as the account sensor. Shutdown gets the same authenticated read (the scripts list GET, no quota math). Removes the broken call, needs no pin move, no new argv, no new recording. Nothing to re-capture at a `cf` move.
- O2 parse plain `whoami` text. Text format is not a contract, and the result is still the self-comparison above. Needs a new recording.
- O3 bump the Pages pin. Requires re-capturing every Pages recording and a live test (stub recordings 3a says a bump is its own decision). Fixes the symptom, keeps a redundant sensor.
- O4 a dedicated REST read (`/user/tokens/verify` or `/accounts/<id>`). Adds a call that duplicates the quota read.
- Pick O1. Live proof: the quota GET is an existing read already run by every real deploy. A proof call is one authenticated GET on the deploy identity, read-only. Needs operator identity confirmation, not a mutation grant.

Sensor: dry run skips version, whoami and quota (`preflight/index.ts:137-141`). The Pages fakes invent a `whoami --json` body (`test/_helpers/wrangler-shim.mjs:13-14`, `test/offline-cloudflare/index.ts:158-160`). With O1 the invented body loses its caller, and the held pages-replay draft drops its whoami argv and its criterion 3 blocker.

## Q-dilutor
- The check reads `urls` (`test-audit-satellite-network/scripts/audit-core.ts:145-147`) and filters `(dilutors.urls || [])` (`:1090-1094`, checked). No network call. The spec says visit every URL and halt on dead ones (`subroutines/validation/check-dilutor-liveness.md:32-33`).
- The producer schema `write-network-link-plan/dilutors.schema.json` has `pages[].dilutors[]`, `additionalProperties: false`, no `urls`. Only a test fixture writes `urls` (`run-fixtures.ts:579`). Second writer `write-satellite-content/scripts/finalize-network.ts:400-401,426-430` uses `loadDilutors`/`parseDilutors`.
- Wrong target: the balancing loop's goal is "no dead outbound link", but its sensor reads a field nobody writes and treats absence as zero failures. `|| []` turns a missing input into a pass.
- Reader: the existing `parseDilutors` (finalize-network) or the new-rules-pilot loader (sysmap R1 says blocked-by new-rules-pilot). Use one parser; absence of the file or a schema miss halts.
- Probe: GET each unique URL with redirects followed and a browser user agent. Verdicts: 2xx pass. Redirect to 2xx pass, with the final URL reported. 403 or 429 bot wall: warn, not halt, because the reporter's 4 bot walls were live pages, and a halt there blocks deploys on a third party's bot policy. 404, 410, 5xx, DNS or TLS failure: halt.
- Pitfall: network flakiness. One retry per URL before a halt.

## Q-slash
- Canonical and og:url are `siteUrl + urlPath` (`dev-render-satellite/scripts/render-page.ts:463-464,495,498`). Sitemap `<loc>` uses the same form (`site-dist.ts:359-360,902-906`). Internal links use `url_path` as-is (`render-page.ts:188,286,396,440`). Files are `<path>/index.html` (`site-dist.ts:355-357`). No emitter adds a slash at 162fa4a30, so the intake's sitemap `/about/` belonged to the older release.
- `renderWorkersStaticAssetsConfig` sets only `directory` and `not_found_handling` (`_shared/libraries/cf-workers-deploy/index.ts:94-114`, checked). Callers: Pages deploy `deploy-core.ts:249`, Pages shutdown `shutdown-core.ts:205`, Workers deploy (emdash) `deploy-core.ts:783,799,816` (checked).
- O1 add `html_handling: "drop-trailing-slash"` in the shared function for all callers. Emdash Workers serve through a Worker script and their own router, so assets html_handling reaches only static asset paths. Needs B's check.
- O2 add it only from the satellite callers (an input field). Keeps emdash unchanged.
- O3 emit slash URLs everywhere. Touches four emitters and the IA, and keeps the default.
- O4 `/about.html` files. Changes the dist layout and every consumer of it.
- Lean O2 unless B shows emdash is static-assets-only too. One config value matches the operator's proven live fix.
- Sensor: no audit check fetches canonical or sitemap URLs for status (grep found none). Add a post-deploy check that every sitemap `<loc>` and canonical answers 200 without redirect. That catches this whole class, including future emitter drift.
- Proof: the setting must be proven with the same config key on a throwaway Worker (Take rule). That is a mutation and needs a scoped grant from the operator. Held until granted.

## Leaf split
- L1 account-check: delete whoami, shutdown read. No dependency. Unblocks pages-replay.
- L2 dilutor-liveness: reader plus probe. blocked-by new-rules-pilot if its loader is the reader.
- L3 slash-handling: config plus the deploy URL check. Held on a throwaway-Worker grant.
- pages-replay (held draft): blocked-by recording-replay and L1.
