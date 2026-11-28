# Merged map: emdash-launch-fleet

Sources: map-A.md, map-B.md, map-C.md (same folder). Tags name the slots that wrote the line. All agree (A,B,C): main at 7197f08c06 fixes none of the thirteen; #911 is red on main; nothing moves to emdash-static-parity; #896 not charted (signposts 3a, N1).

## Charting observations by A (2026-11-28, identity: registry account tamdoma-primary, read-only, logs under ../direct/)

- P1 R2 paging (`check-cf-read-probes-*.log`, `check-cf-read-probes-2-*.log`): `GET /r2/buckets` on a 10-bucket account returns all 10, `result_info: {total_count}` and no cursor. `?per_page=1` returns `result_info.cursor` and `per_page`; following `&cursor=` gives the next bucket. `?per_page=9` then cursor gives the last 1 bucket with no `cursor` in `result_info`. So: loop while `result_info.cursor` is present.
- P2 service tokens (`GET /access/service_tokens`): two leftover framework gate tokens show `duration: "24h"`, `expires_at` = `created_at` + 24 h. So the create call's `duration` sets the token lifetime. API reference (developers.cloudflare.com, Create a service token, read 2026-11-28): `duration` optional, default 8760h, Go duration format.
- P3 Access answers (`check-access-denial-shape-*.log`): two Access-gated hosts on the account answer an anonymous GET and a GET with made-up `CF-Access-Client-Id/Secret` the same: 302 to `tamdoma.cloudflareaccess.com` plus `www-authenticate: Cloudflare-Access resource_metadata=...`. No host with a service-token policy is reachable, so a bad-token 401/403 was not observed. Changelog 2026-10-02 (strict service token authentication): with strict mode Access answers 401 or 403 to a failed service token instead of redirecting.
- P4 GraphQL `workersInvocationsAdaptive` grouped by status, 7 days, whole account: `success` 89017, `clientDisconnected` 73, `scriptThrewException` 6.
- P5 EmDash 1.0.1 source (`node_modules/emdash/src/astro/middleware/auth.ts`): every non-public `/_emdash/api` route answers its own 401 `NOT_AUTHENTICATED` without a session; `/_emdash/api/health` is public (PUBLIC_API_EXACT). Placeholder worker answers 200 on every path (`dev-build-emdash/kit/placeholder-worker/index.ts`).
- Recorded only: two expired gate tokens and three Access apps for `emdash-upgrade-v1.tamdoma.ai` (host no longer resolves) are left on the account from 2026-10-02; not this chart's work.

## Shared causes and proposed picks

- S1 one app root (#892, #906, run-setup `--repo`, setup.md `repo_root`) (A,B,C).
  - Runner: `createFleetRunner` takes `Pick<SiteContext, "account" | "appRoot">` so a repo root cannot be passed (A,C); the drill's worktree runner passes `{account, appRoot: worktree}` (A,B,C). B's O: a `siteRunner(ctx)` wrapper beside the raw factory. Proposed: A,C (type-level, no second entry).
  - `--repo`: delete it from run-setup and use `process.cwd()` like the other eight scripts, deleting setup.md's `repo_root` input (B). Removes the double-relative path; C's `path.resolve` in wrangler-bin and fleet.ts is then not needed (cwd is absolute).
  - #906 token home: `<appRoot>/.env`, where launch already writes `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY` (B,C); health-site reads it by path with launch's existing reader moved to `_shared/libraries/secret-env` (B,C). C adds a fallback to `process.env`; B has none. Proposed: B (no fallback; for a root site the app root is the repo root). A had proposed the repo-root `.env`; withdrawn: two subfolder sites in one repo would share one token line (C), and nine launch-side reads stay unchanged (B).
  - Why #197 missed it (signpost 6a): #197 fixed call sites, the root stayed a free string, and the pin test checked only that scripts avoid the raw wrangler factory (B F9, C). Removed by the signature.
- S2 gate token and proof (#901 #902 #903 #904) (A,B,C).
  - #901: stop using the 24 h session constant as the token lifetime (A,B). Proposed: a separate token duration `"8760h"` passed explicitly (P2 shows the field is honoured; explicit beats relying on an unobserved default). C's O1: refresh in recovery, keep 24 h. Dissent C. Gates already open with 24 h tokens: consumer state (signposts 4a, B R8).
  - #902: P5 shows EmDash itself answers 401 on `/_emdash/api`, so "not 401/403" breaks the path plan's authed `/_emdash/api` probe (B), and P3 found no stable Access marker on a bad-token 401. Proposed: an authed probe passes only on a status below 400 that is not the Access redirect; the path plan's authed probe for the `/_emdash/api` allow path targets `/_emdash/api/health` (public in EmDash, 200). Worker plan "/" answers 200 (site or placeholder). Covers Access 302, strict 401/403 and origin errors with one rule, no third verdict. B O1 (third verdict by marker) has no observed marker; B O3/C O2 rejected only because of `/_emdash/api` and placeholder 404, both now answered.
  - #903: `proveGate` takes `recordPath` and writes, like `openGate`/`closeGate`; delete `run-access-gate.ts:85` (A,B,C).
  - #904: `--registry` required for recovery like every other mode, doc gains `registry_path` and the flag, delete `discoverSiblingRegistry` and the `?? deployConfigPath` fallback (A,B). C: doc only. B shows the sibling lookup never matches the real layout.
- S3 fleet file type (#895): `type: string` on every host-absolute fleet-file declaration in backup, health, schedule-install, register (input and output) (A,B,C). setup.md `repo_root` goes away with `--repo` (S1).
- S4 launch rules: #899 delete `launch-core.ts:218-233` and the `readdir` import if unused; convert-fit is the one logo rule (A,B,C).
- S5 acceptance (#909): compare with the ASCII marker only, revert proofs use `absent: [marker]` (A,B); C decodes entities in `proveServedPage`. Revert: `mark` records and the run throws once after every step has run (B), versus a `finally` per step (A) or a LIFO cleanup stack (C). Proposed: B for both (fewest lines; between each write and its revert only non-throwing proofs and `mark` run, B checked `run-acceptance.ts:327-333`).
- #907: allow-list `success` and `clientDisconnected`; any other status fails (A,B,C). P4 confirms the spelling.
- #908: clone the home entry into `home.collection`, write the test strings into the first non-empty string field of an existing block (the pick run-acceptance already makes), delete the four-field loop and the four `body_prose` blocks, log the redacted non-201 body (A,B,C). C adds a markdown-vs-plain-field split; proposed: leave that to the plan only if the round-trip read compares rendered HTML.
- #911: delete the SKILL.md row assertions, keep the go-live-ready.md assertions (A,B,C).
- #891: `listR2Buckets` loops on `result_info.cursor` (P1); add `cursor?: string` to `CfResultInfo` and let cf-rest's envelope carry `result_info` (C: reuse `CfEnvelope`); delete the false comment (A,B,C). C's repeated-cursor guard: not proposed (trust the provider contract P1 observed). B P1 other single-page lists: recorded only, no report.

## Proposed split (A, merging B's 9 and C's 5)

Epic `emdash-launch-fleet`, four issues of one leaf each, no `blocked-by` (file overlap in launch-core.ts between 3 and 4 is not a dependency):
1. `r2-list-cursor` (#891)
2. `fleet-app-root` (#892 #895 #906 #907)
3. `gate-token-proof` (#901 #902 #903 #904)
4. `launch-checks-fit-site` (#899 #908 #909 #911)

## Pitfalls (merged)

- Another call site picks the wrong root: removed by the signature (A,B,C).
- Test stubs encode the defects (`access-gate.test.ts` 24h, `launch-recovery.test.ts` sibling registry, preflight "logo file missing", l5-gate recording): each leaf changes them red first (B R2).
- `proveGate` gains a parameter with three callers and the `LaunchDeps` type: typecheck (B R3).
- `dist_root` declared `type: path` with an absolute description (B R5): same class as #895, no report; recorded only.
- Other emdash scripts read `EMDASH_TOKEN` from `process.env` on subfolder sites (C P9): no report; recorded only.
