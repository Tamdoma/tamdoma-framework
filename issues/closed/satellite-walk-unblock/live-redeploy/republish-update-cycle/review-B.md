# Review B: republish-update-cycle

Date: 2026-11-01
Phase: check.review, initial blind review
Base: `96998448691a551a577187c5fa1bb36202e498c9`
Reviewed head: `356e3ea411cc2c89ca310132861641bf471e3797`
Verdict: **fix**

## Fixes

### F1: Recheck the live state inside the ledger lock

Location: `.claude/skills/admin-satellite-republish/scripts/republish.ts:57-63`, with the stale prerequisite read at lines 31-38.

Real source: overlapping `/satellite-republish` and `/satellite-mark-handoff` for the same live site. The handoff skill writes `handed_off` through `writeHandoffState` (`satellite-ledger.ts:406-418`) under the same ledger lock. Republish checks `live` before reading the snapshot and waiting for that lock, then its mutate checks cycle entries and deploy hashes but never checks the current site's state. The previous implementation's `writeSiteState` rechecked the legal transition under the lock.

Reproduction uses the real republish, snapshot publisher and handoff writer on a temporary 0.4.0 fixture. Hold the ledger lock, start republish, let it reach lock contention, release the lock, complete `writeHandoffState`, then let republish acquire the lock. The recorded intermediate state is `handed_off` with zero cycles. The reviewed head then returns `republished` and writes an open entry for that handed-off site. No product functions are mocked.

Consequence today: republish mutates a non-live site despite brief criterion 8 and the skill's live-only contract. The entry also selects that site through `affectedSites`, while `run-network.ts` refuses `handed_off` as `not_ready`. The cycle remains open and cadence refuses `UPDATE_CYCLE_OPEN` until it is discarded. This is a regression: the same interleaving using the base republish implementation rejects `handed_off -> built` and leaves zero cycles.

Repair: validate the current site's live state within the locked mutate before either the already-open return or a cycle write. Add the concurrent state-change reproduction to the republish boundary tests. This needs no design change or new live action.

Evidence, read back with `akrogon log`:

- `check review-b-state-race-actual: 1 implementation/check-review-b-state-race-actual-1793516857158-1373887.log`
- `check review-b-state-race-base: 0 implementation/check-review-b-state-race-base-1793516878153-1386135.log`
- Source/consumer traces: `check review-b-locks: 0 implementation/check-review-b-locks-1793516746735-1285859.log`, `check review-b-contracts: 0 implementation/check-review-b-contracts-1793516733180-1268778.log`, `check review-b-consumers: 0 implementation/check-review-b-consumers-1793516943073-1409597.log`.

The retained reproduction is `implementation/review-b-state-race.ts`. Run from this leaf's worktree with `akrogon run-check --name review-b-state-race -- bun <leaf>/implementation/review-b-state-race.ts`. It expects refusal, fails on the reviewed head, and cleans its fixture in `finally`. The base comparison used `git show <base>:.claude/skills/admin-satellite-republish/scripts/republish.ts` with its relative import pointed at the unchanged ledger implementation. Temporary comparison files were removed.

## Verification and scope

Read brief, design, plan, implementation report, installed check-issue references, standing design, reference index and affected skill/runbook docs before judging the diff. Reviewed all eight changed files, the cycle/snapshot helpers, build selection, preflight, network deploy, Wrangler invocation recording and idea consumers. No AREA.md or lesson file changed.

The baseline, join, busy, closed-cycle, digest and pre-upload directory behavior follow the design. Empty ideas contribute no new work to the inspected consumers. Keeping `run.pending === null` alongside the new upload-attempt guard preserves the existing reconciliation protection. The help skill has only the command listing, so omitting its planned edit leaves no stale behavior claim. The updated docs describe the cycle path.

Read the stored planned red and green runs through `akrogon log`:

| Proof | Kept result |
|---|---|
| Planned republish red run | `check republish-tests: 1 implementation/check-republish-tests-1793516251654-885181.log`, 8 fail / 5 pass |
| Planned deploy red run | `check redeploy-reconcile-tests: 1 implementation/check-redeploy-reconcile-tests-1793516342284-919174.log`, 2 fail / 22 pass |
| C1-C5, C8 on reviewed head | `check republish-tests: 0 implementation/check-republish-tests-1793516616982-1154190.log`, 13 pass |
| C6-C7 on reviewed head | `check redeploy-reconcile-tests: 0 implementation/check-redeploy-reconcile-tests-1793516628998-1154192.log`, 24 pass |
| Deploy regression suite | `check deploy-core-tests: 0 implementation/check-deploy-core-tests-1793516638356-1169838.log`, 54 pass |
| Configured checks through implementation's akrogon verify | `check cheap: 0 implementation/check-cheap-1793516659815-1172848.log`, reported green at reviewed head |

The planned commands ran with their original arguments. The final runs follow the latest test changes, and no runner, helper, fixture, config or lockfile change invalidates them. The cheap log identifies the reviewed head. No proof-command correction, skipped planned test or configured runner change occurred. Existing green runs were reused, with only F1's specific proof added. Research commands that returned nonzero because of absent search results or mistaken read paths are not test/check failures. The earlier `review-b-state-race` stdin invocation executed no proof and is not evidence.

## Test-Change trailers

The path rule in akrogon's `src/test-files.ts` matches both changed old test files. All three applicable trailers are present in the final trailer blocks:

1. `88afb0808883ce843791ecf227a40a9cea360b66`: `Test-Change: .claude/hooks/tests/republish.test.ts brief criteria 1-8 and design corrections 2026-11-01 replace the live->built expectations with cycle-entry assertions; refusal, 0.3.0, unknown-site and --confirm expectations unchanged`. Accepted: the brief explicitly replaces the old transition. The phase-log/event_type and refusal coverage remain.
2. `88afb0808883ce843791ecf227a40a9cea360b66`: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts adds two cases for brief criteria 6-7; no existing expectation changed`. Accepted: the diff only appends the two criterion cases and imports.
3. `4fceb3589728367f91416c9c733a40b78aeb63b5`: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts real output (preflight STALE_BUILD_DETECTED changed_inputs=site_url) corrects the seeded build-record site_url; no criterion expectation changed`. Accepted: the fixture now uses the domain URL without a trailing slash, matching renderer/preflight URL normalization. It changes input fidelity, not the expected deploy outcome, and its subsequent green run proves the final case.

## Nits and operator actions

None. No live resources, credentials or external calls were needed. No product files were changed or committed during review.

## 2026-11-01 check.repair

Starting head: `356e3ea411cc2c89ca310132861641bf471e3797`
Repaired head: `017db8a92b99c4177da45904c907fc9c2db9588a`

Read both initial reviews. A recorded ready with no Fixes. B's F1 is repaired in two commits:

- `2c8110b6921b98f13625047181479faee19524a3`: one regression test using the real republish and handoff writers, the existing fixture/snapshot helpers and ledger-lock contention. It requires `SATELLITE_REPUBLISH_REFUSED` and an unchanged ledger after handoff. The final `Test-Change` trailer cites the concurrent operator commands traced in F1. No existing expectation changed.
- `017db8a92b99c4177da45904c907fc9c2db9588a`: extract the existing prerequisite checks into `assertRepublishable`, reuse them on the initial read and within the locked mutate before the already-open branch or cycle write. Both the CLI and imported callers use this function. No separate writer or caller fix is needed.

The reproduction was committed before the product fix. Evidence read back through `akrogon log`:

| Proof | Command and result |
|---|---|
| F1 before repair | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/republish.test.ts`; `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793517102076-1505695.log`, 13 pass / 1 fail. The new case reports that republish succeeded instead of refusing the completed handoff. |
| F1 and C1-C5, C8 after repair | Same planned command; `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793517114691-1521366.log`, 14 pass / 0 fail. The final committed product/test contents are the ones exercised. |
| C6-C7 after repair | `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`; `check repair-b-redeploy-proof: 0 implementation/check-repair-b-redeploy-proof-1793517143757-1540604.log`, 24 pass / 0 fail on the committed repaired head. These planned cases were written by A and remain unchanged. |
| Configured checks | `akrogon verify`: `verify leaf 017db8a92b99c4177da45904c907fc9c2db9588a: green`. Cheap output retained at `implementation/check-cheap-1793517169093-1565058.log`; read-back summarized by `check repair-b-verify-evidence: 0 implementation/check-repair-b-verify-evidence-1793517186908-1593656.log`. |
| Final diff | `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1793517149880-1566365.log`: only the republish script and its test changed, diff checks pass, worktree clean. |

All planned proofs affected by the republish/test change were rerun. The unchanged deploy-core-only regression evidence remains valid. Setup used the configured frozen-lockfile install under the install lock. No live or paid action, proof-command correction, design change, new machinery or changed test expectation was needed. The new test was B's only test addition. Fixture and lock cleanup complete through the test's `finally` and existing fixture cleanup. The retained review reproduction remains evidence, not a temporary worktree helper.

No Fix remains. Nothing is handed to A, no operator action is open, and no reusable Nit is held. Ready for merge.

## 2026-11-01 merge: matching base failure

Attempt: `2ba8c3b1-4bc6-46d5-971a-bd8334bac3fe`, handed over with `wake=red` and run `3d242dc3-8597-4ad5-bb1b-24898d45f99a`.
Rebase target / compared base: `69609e78ba7c12734af6d0598a327bb8dd16c7b9`.
Prior reviewed/repaired head: `017db8a92b99c4177da45904c907fc9c2db9588a`.
Applied and tested top: `49217fd227e9d045edc986e0b3de13a146c63a54`.

The command already applied the rebase. B neither fetched nor rebased. `git range-diff 96998448691a551a577187c5fa1bb36202e498c9..017db8a92b99c4177da45904c907fc9c2db9588a 69609e78ba7c12734af6d0598a327bb8dd16c7b9..HEAD` shows all five commits unchanged, including the F1 repair. Evidence: `check merge-b-rebase-diff: 0 implementation/check-merge-b-rebase-diff-1793521436359-4098092.log`. Worktree clean. No merge-time commit, expectation correction or proof-command change was made.

### Red command and judgment

Exact configured command: `bun run framework:verify`, scope repository root, command name `verify` in the merge receipt. Its nested failing unit is `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`, package script `test:satellite-update-discard`.

The command's original head run failed with exit 1. B's one unchanged-head retry, `akrogon verify --attempt 2ba8c3b1-4bc6-46d5-971a-bd8334bac3fe`, also exited 1. B then ran `akrogon verify --attempt 2ba8c3b1-4bc6-46d5-971a-bd8334bac3fe --known-red`, exit 0, reporting `verify known-red 49217fd227e9d045edc986e0b3de13a146c63a54: pass`.

Kept logs, each read through `akrogon log`:

- Initial head: `verify verify: 1 implementation/check-verify-1793521380358-3907852.log`, run `3d242dc3-8597-4ad5-bb1b-24898d45f99a`.
- Unchanged-head retry: `verify verify: 1 implementation/check-verify-1793521712646-4098643.log`, run `537886e9-cbf5-4984-8c8b-bdd6995b496f`.
- Compared base: `verify verify: 1 implementation/check-verify-1793521983628-88724.log`, run `fb0637ce-0e69-417d-a6d8-6273b537a469`, explicitly comparing the retry.
- Head/base read-back: `check merge-b-known-red-judgment: 0 implementation/check-merge-b-known-red-judgment-1793522001284-273615.log`.

Both completed command logs run the discard unit's 50 tests across seven files and fail exactly the same four named tests:

- `discard envelope > repairs.json is deleted, restored review bytes equal the snapshot, and approve then fails envelope-invalid`
- `approve --from-recorded-intent > approves on full match, consumes the intent in the same run, and a rerun is a no-op success`
- `approve --from-recorded-intent > a failing re-review envelope refuses with the envelope error and leaves gate plus intent`
- `approve --from-recorded-intent > a cycle needing purchase caps refuses PURCHASE_CAPS_MISSING`

The error excerpt is `SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30`. Three failures expose that error explicitly. The successful-approval case uses the same fixture and returns 1 instead of 0. The fixture fixes the audit date to October 1 while the real approval child checks the current clock on November 1. Inspected `fixture.ts:31,379,418,575-576` and `resolve-gate.ts:167-183`, and both failing test files. The leaf changes none of these or the runner configuration. Source and diff evidence: `check merge-b-base-red-cause: 0 implementation/check-merge-b-base-red-cause-1793521449604-4098719.log`.

Judgment agrees with known-red: real test names and complete runs match on head and base, and the expired audit fixture has no cause in this leaf. No done-criterion is among the failures. The full head run passes the republish cycle/baseline/refusal cases, F1 concurrency reproduction, real republished-site versions deploy, and preflight deploy-directory preservation. Proceed to the merge gate using the matching-base receipt.

### Lifecycle intake

Used seed-issue's Lifecycle filing rules inside this pass. All named failure files exist in this consumer repository. Root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`. Read the failing files and shared fixture/approval contract before authoring. Both required read-only issue searches failed twice with `401 Unauthorized`: states all, author `@me`, `created:>=2026-10-30`, limit 30; and states all, query `discard audit`, limit 10. Retry evidence: `check merge-b-search-retry-1: 1 implementation/check-merge-b-search-retry-1-1793521526099-4183162.log` and `check merge-b-search-retry-2: 1 implementation/check-merge-b-search-retry-2-1793521526101-4183167.log`.

Attempted `gh issue create -R Tamdoma/tamdoma-framework --title 'Discard approval tests fail with SATELLITE_APPROVAL_STALE_AUDIT' --body-file -` with the six-section unverified intake supplied on stdin. It named the leaf, exact command/scope, both SHAs, retry, four test names, excerpt and kept logs. Using this session's ambient gh authentication, no authenticated account could be established. Creation failed with `HTTP 401: Requires authentication (https://api.github.com/graphql)`. Evidence: `check merge-b-base-red-intake: 1 implementation/check-merge-b-base-red-intake-1793522031468-274016.log`. No issue was created and no ambiguous creation retry was made. This filing failure changes no verification status and does not hold merge.

Last operation: intake creation failed with HTTP 401; no covering report established because both searches also failed with HTTP 401.
Next: none stopped with authentication failure; merge pass continues under its known-red judgment.

Gathered all eight leaf briefs under completion owner `satellite-walk-unblock`: `check merge-b-completion-briefs: 0 implementation/check-merge-b-completion-briefs-1793521491022-4139503.log`.

Merge gate accepted the tested top under the current attempt: `check merge-b-gate: 0 implementation/check-merge-b-gate-1793522082397-274471.log`, output `ok`, read back with `akrogon log`. No missing trailer, retired-lesson, ancestry or receipt refusal remained.
