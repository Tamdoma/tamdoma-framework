# Implementation report: republish-update-cycle

Base: `96998448691a551a577187c5fa1bb36202e498c9` (origin/main, unchanged through the pass — refresh at start and after commits found the branch already on tip)
Head: `356e3ea411cc2c89ca310132861641bf471e3797`

## Changed files and reasons

- `.claude/skills/admin-satellite-republish/scripts/republish.ts` — `republishSite` keeps the site live and writes an open `CycleSite` entry (idea-less, republish digest `suggestions_sha256`, baseline = deployed snapshot revision + dist tree hash) inside one `updateNetworkLedger` mutate: joins the open cycle via `addOpenCycleSite`, opens `republish-<uuid>` via `openUpdateCycle` otherwise, returns `already_open` without writing when the site's entry is open, and halts `REPUBLISH_CYCLE_BUSY` / `REPUBLISH_BASELINE_MISSING` / `REPUBLISH_BASELINE_MISMATCH` per plan D1–D4. Returns `{ outcome, cycle_id }`; CLI prints the republished or already-open line. (brief 1–5, 8)
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — the terminal `09-deploy/` rename additionally requires `uploadAttempted(run)` (a `deploy` or `versions upload` invocation); the `run.pending === null` condition is kept, a refinement of plan D6's "replacing" wording: post-pending halts must stay protected. (brief 7)
- `.claude/skills/admin-satellite-republish/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/workspaces/seo/satellite-network/README.md`, `.claude/skills/write-satellite-publish-cadence/kit/quickref.md` — doc claims updated per plan D8; `admin-satellite-help/SKILL.md` named in the plan carries no republish-behavior row (checked: only the command list entry), nothing to change.
- Tests (planning commits): `.claude/hooks/tests/republish.test.ts`, `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`.

## Plan corrections / refinements

- D6 implemented as `run.pending === null && uploadAttempted(run)`, not a bare replacement: the pending-record check still protects post-pending halts; `uploadAttempted` adds the pre-upload boundary the criterion names. Same observable result, no scope change.
- Test expectation correction commit `4fceb3589`: the seeded rebuild's build-record `site_url` lost its trailing slash to mirror `rendererSiteUrl` (preflight/index.ts:82); real output `STALE_BUILD_DETECTED changed_inputs=site_url`, trailer on the commit.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1–C5, C8 | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/republish.test.ts` | `356e3ea41` | 13 pass / 0 fail — `check republish-tests: 0 implementation/check-republish-tests-1793516616982-1154190.log` |
| C6, C7 | `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | `356e3ea41` | 24 pass / 0 fail — `check redeploy-reconcile-tests: 0 implementation/check-redeploy-reconcile-tests-1793516628998-1154192.log` (~12 s wall) |
| touched-file suite | `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | `356e3ea41` | 54 pass / 0 fail — `check deploy-core-tests: 0 implementation/check-deploy-core-tests-1793516638356-1169838.log` |
| configured checks | `akrogon verify` | `356e3ea41` | `verify leaf 356e3ea411cc2c89ca310132861641bf471e3797: green` |

## Known limitations

- An open republish cycle blocks drip `--apply` (`UPDATE_CYCLE_OPEN`) until the redeploy closes it — standing behavior, recorded in plan.md.
- `republish` refuses a live site with no deployed snapshot; a missing snapshot is repaired by the `run-network` `republishMissingSnapshot` rerun path, not by republish.
- No unverified criteria; no worker delegation (serial-solo per plan).
