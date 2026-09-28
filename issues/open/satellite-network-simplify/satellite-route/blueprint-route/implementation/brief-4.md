# Brief 4: offline Cloudflare seam + transport lookup

## 1. Goal

Build the offline test seam and production transport lookup (plan D5) that deploy/purchase tests run on. Covers plan steps 14-15 and the seam halves of C14, C15.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/libraries/cf-transport/transport.ts` exports `CloudflareTransport { fetch, lookup, resolveNs }` and `cloudflareTransport()` returning the preloaded transport when `Symbol.for('tamdoma.cloudflare.transport')` is registered, else real `fetch` / `node:dns` lookup / resolveNs. Re-exported from index.ts. No env flag, no test branch in production code.
2. `requestCloudflareWorkersApi` (cf-workers-deploy), `checkLiveness` (via LivenessDeps), and the per-network purchase route's registrar fetch + `adoptExistingZone` resolveNs all go through `cloudflareTransport()`.
3. `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` exports `installOfflineCloudflare(root, world, controls)`, `setOfflineControls`, `readOfflineWorkers`, `readOfflineCalls` with the design's `OfflineWorld`/`OfflineControls` shapes; refuses when state exists; controls rewritable between runs.
4. The generated `wrangler` stub (chmod 0755) answers `--version` (4.54.0), `whoami --json`, `deploy`, `versions upload`, `versions deploy`, `deployments status --json`, `versions view --json`, `delete`; persists versions/deployments in state file; honors `kill_parent_after` by killing its parent after that command succeeds.
5. The preload answers world hostnames/zones/NS and Cloudflare API endpoints used by the callers, records every other non-local request as unmatched + fails it, logs every argv/request to the calls file.
6. A seam self-test proves: install, control rewrite, wrangler version/deploy round-trip, version tag round-trip through status/view, unmatched recording, kill behavior — all green.

## 3. Read-first list

- `.claude/skills/_shared/libraries/cf-transport/index.ts` (existing envelope API; add alongside, re-export)
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (`requestCloudflareWorkersApi` to rewire)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (LivenessDeps) and `scripts/libraries/wrangler-runner.ts` (spawn path, PATH use)
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` + wrangler-shim precedent (chmod 0755 per lesson 2026-09-13 fixture-shim-chmod-path-spawn)
- Design.md "Offline Cloudflare seam" section (exact shapes; authoritative)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/skills/_shared/libraries/cf-transport/transport.ts`; edit index.ts for re-export only.
- Edit `cf-workers-deploy/index.ts`: use `cloudflareTransport().fetch` instead of global fetch (keep retry/backoff/redaction logic untouched).
- Edit liveness `checkLiveness`: default `deps.lookup` and fetch fall back to `cloudflareTransport()` (explicit deps still win).
- Edit purchase registrar call sites + `adoptExistingZone` default resolveNs to `cloudflareTransport()` members (coordinate shape with brief-3: brief-3 owns core logic, this brief owns transport defaults; if brief-3 already landed, adapt to its call sites).
- New `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (+ generated stub/preload sources it writes; keep the generator in the one file unless a second file is clearly smaller).
- New `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` (criterion 6).
- Wrangler CLI spellings from design (verified against wrangler 4.54.0): `versions upload --config <path> --tag <attempt> --message <attempt>` prints `Worker Version ID: <id>`; `versions deploy <id>@100% --name <worker> --yes --message <attempt>`; `deployments status --name <worker> --json`; `versions view <id> --name <worker> --json` with `annotations["workers/tag"]`, `metadata.created_on`; first-publish `deploy --config <path>` prints `Current Version ID:` and attaches the custom domain.
- Runner passes `BUN_OPTIONS=--preload <preload>` and prepends `bin_dir` to PATH (document in the seam's header comment; brief-5 consumes it).

## 5. Do-not, reasons and exceptions

- Do not add env-flag switching in production code: the design requires preload-or-real with no test branch. Exception: none.
- Do not change retry/backoff/redaction semantics while rewiring fetch: transport swap only. Exception: none.
- Do not hardcode world state in the stub: world in state file, controls reread per call (reruns reconcile against surviving remote state). Exception: none.
- Do not grow scope into deploy-core or purchase logic: seam + lookup only; consumers belong to briefs 3/5. Mismatch with evidence on interface clash. Exception: revised brief from B.
- Restated: no test branches or semantic changes in production paths (seam purity), no state hardcoding (reconcile needs surviving state); consumer logic stays out unless B revises the brief.

## 6. Ordered steps

1. Transport lookup + re-export (criterion 1): unit test red/green (preload present/absent).
2. Caller rewiring (criterion 2): one caller at a time, existing tests green after each.
3. Stub + preload generator (criteria 3-5): install/readers first, then command coverage red/green.
4. Self-test (criterion 6) green + section 7 commands.

Advisory size: about 5 files and under 20 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/ ./.claude/skills/_shared/libraries/cf-transport/
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results. Report the exact import paths and env/flags brief-5 must use.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
