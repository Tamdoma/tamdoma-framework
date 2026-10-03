# Review B: emdash-access-gate

Date: 2026-09-30. Phase: initial `check.review`. Verdict: **fix**.

Base: `384c2599f50283875587ec62d9128e34dddadc17`.
Reviewed head: `759bdf2cb5717055063a6297d3b255e4a8a0ede9`.
The worktree was clean at review entry. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read.

## Fixes

### F1 [P1]: A failed record rewrite destroys the recovery record

Locations: `scripts/libraries/access-gate.ts:145-146`, `scripts/run-access-gate.ts:85,95`, under `.claude/skills/dev-cf-workers-deploy/`.

Both writers overwrite `access-gate.json` in place. After all creates and proofs, the CLI rewrites the record before deleting anything. An interrupted or failed write can truncate the only file containing the resource IDs. `close` then fails during JSON parsing and performs no deletes.

Reproduced with the real `runCheck` and `createCfRestClient`, faking only HTTP. Run the child with `RLIMIT_FSIZE=1024` and SIGXFSZ ignored. The open record fits, but the larger proof record fails with EFBIG. The resulting file is 1024 bytes of incomplete JSON. The real `runClose` raises SyntaxError with zero DELETE calls.

Broken contract: brief criterion 4 and the design's crashed-run recovery promise. N5's statement that a crash between plain writes is recoverable is false. Preserve the last complete record when an update fails, including the CLI proof write, and add a failure test. An existing atomic JSON writer is at `.claude/skills/_shared/libraries/atomic-write/index.ts`.

### F2 [P1]: Read-back accepts the wrong allowed identity

Locations: `scripts/libraries/access-gate.ts:131-133`, `scripts/libraries/cf-rest.ts:68`.

The read-back type and checker retain only each policy's decision. An `allow` policy for another email, extra included users, or a `non_identity` policy for another token still matches the expected decisions. The anonymous and service-token probes never test the admin identity, so a wrong email can survive the entire proof.

Reproduced through the actual REST adapter: POST contains `expected@example.test`, while GET returns `unexpected@example.test` with the same two decisions. `openGate` succeeds and `proveGate` records four successful checks. [Cloudflare's policy contract](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/) makes the Include rules determine who can enter. The application GET [returns those rules](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/applications/methods/get/).

Broken contract: the design's allow list of only the configured agency admin and created service token, and read-back validation before the gate counts. Compare the authorization rules against the plan and token ID, and add mismatch tests at the HTTP seam.

### F3 [P1]: Absence proof ignores later list pages

Locations: `scripts/libraries/access-gate.ts:293-296`, `scripts/libraries/cf-rest.ts:301-320`.

`closeGate` treats the two list results as complete, but the existing REST methods request only the default page and discard pagination metadata. Both [applications](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/applications/methods/list/) and [service tokens](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/service_tokens/methods/list/) are paginated. This leaf introduces the invalid absence claim even though the list helpers predate it.

Reproduced with the real REST adapter: DELETE reports success without removing the objects. Each list returns 20 unrelated IDs on page 1, with `total_pages: 2` and the recorded object on page 2. Only one GET per list occurs, with no page parameter. `closeGate` nevertheless writes `closed_at`, `app_ids_absent: ["target-app"]`, and `token_absent: true`.

Failed done criterion: criterion 1 requires `ACCESS_DELETE_UNPROVEN` when resources still list after a successful delete. Enumerate all pages, or prove the recorded IDs through a complete equivalent lookup, and cover remaining objects beyond the first page. Existing `listPaginated` may be reusable without changing the public list shapes.

### F4 [P2]: Equivalent destination JSON is rejected

Location: `scripts/libraries/access-gate.ts:124-130`.

`destinationMatches` compares JSON serialization, including object property order. Expected `{type: "worker", worker_id: "review-worker-tag"}` and actual `{worker_id: "review-worker-tag", type: "worker"}` describe the same destination but compare unequal.

Reproduced through the actual REST adapter by changing only GET response property order. `openGate` halts `ACCESS_READBACK_MISMATCH` after creating and recording the resources. This is a reproducible false failure of the read-back contract. Compare destination type and its identifying value instead, with a test accepting reordered fields while still rejecting a changed destination.

## Verification and documentation

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`: 22 pass, 0 fail, 82 assertions. Those tests miss F1-F4.
- Four independent local reproductions above passed their assertions. They used actual gate functions, actual CLI functions, and actual `createCfRestClient`. HTTP was stubbed. F1 also used a real OS write limit. No production code was edited, and the temporary reproducer and its files were removed.
- Read-only TAMDOMA API verification at review time: Access apps 0, service tokens 0, Workers 30 with no `emdash-gate-proof`, domains 23 with no `emdash-gate-proof.tamdoma.ai`. Credentials were loaded by Bun's `--env-file`, with only presence and result counts printed. No env file was opened or printed.
- The committed paths fixture has 11 observations, including two propagation retries, all required final outcomes, three absent app IDs, an absent token, and `closed_at`.
- Existing report evidence for skills:typecheck, configured parity/contracts/selftest checks, live worker proof, and the independently reproduced base-only full-suite failure was reviewed. These checks were not rerun because their evidence is present and their code did not change during review. No separate check failure is attributed to this leaf.
- Opened the deploy skill, quickref, unchanged custom-domain-attach procedure, reference index, and skills AREA entry. All new Access paths named in the documentation exist. No AREA.md changed. No existing documented deploy behavior changed. The new Access recovery claim depends on F1 being fixed.
- The missing-dependencies lesson history was checked against the implementation report and current installed dependencies. `learnings/LESSONS.md` was not review input. A separate recovery-record lesson was left under the registered checkout's learnings/ for the operator to commit.

No Nits or operator blockers. The four concrete defects require repair before merge.


## Repair re-check, round 1 (2026-09-30)

Repair base: `759bdf2cb5717055063a6297d3b255e4a8a0ede9`.
Reviewed head: `dac218de33c789955e49d5e1f71a83caa55b8019`.
Verdict: **nits**, eligible for merge. Reviewed only the six-file repair diff and its verification evidence. No defect introduced by the repair was found.

### Earlier Fixes

| Finding | Result | Evidence |
| --- | --- | --- |
| B-F1 | Resolved | Every record write, including the CLI proof write, uses `writeGateRecord` and shared `writeJsonAtomic`. The failed-rewrite test preserves parseable JSON, resource IDs, null `closed_at`, and the prior proofs. The live fixture passes the new schema. |
| B-F2 | Resolved | Read-back compares policy decisions and Include values. HTTP-seam tests reject a wrong admin email and wrong service-token ID and accept matching rules with API metadata. The reported live worker re-proof accepted the real API echo. |
| B-F3 | Resolved | Both lists use the existing paginator. A fetch-stub test leaves recorded app/token IDs on page 2 and gets `ACCESS_DELETE_UNPROVEN`. The REST pagination tests cover both lists. |
| B-F4 | Resolved | Destinations compare type and identifying value. Reordered keys and additional API fields pass, while the changed-destination test still halts. |
| A-F1 | Resolved | Committed wire tests cover all five Access methods, encoded paths, request bodies, result mapping, and error codes. An intermediate-create failure test preserves the token and first app ID. |

Read A's previous initial review after repair to account for the aggregate findings. A-N2 is resolved by B-F4. A-N6 is resolved by the corrected plan sketch, including `baseUrl` and the three-argument builder.

### Carried non-blocking Nits

These are earlier A findings, unchanged by the repair. They do not reopen repair:

- A-N1: Direct library callers persist a completed proof only when they write the record or close the gate. The persistence contract could be clearer.
- A-N3: CLI path resolution and error presentation differ between check and close. Worker-plan path flags are ignored. These are loud failures or polish issues.
- A-N4: The skill describes check as using a throwaway surface, although the caller chooses the configured surface. The wording could be more precise.
- A-N5: A manually malformed record lacking `closed_at` can bypass the open guard. Machine-written records carry the field, now also enforced by the write schema. This remains optional hardening.

### Verification

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`: **79 pass, 0 fail, 636 assertions**. Tests ran in an isolated temporary directory that was removed afterward.
- `bun run skills:typecheck`: exit 0.
- `git diff --check 759bdf2cb5717055063a6297d3b255e4a8a0ede9..HEAD`: exit 0. Worktree clean at entry and after verification.
- Repair report evidence reviewed: full skill suite 256 pass with only the previously established base failure, parity 17/0, contracts pass, fresh live worker gate proof with five observations including one propagation retry, and cleanup. No additional full-suite or live-create rerun was needed after these passing checks.
- Independent read-only TAMDOMA cleanup recheck: apps 0, tokens 0, Workers 30 without the gate-proof Worker, domains 23 without the gate-proof domain. Only credential presence and result counts were printed through Bun's env-file loading.
- No AREA.md or documented behavior changed in the repair. The added schema path exists, and the recovery claim is now supported by atomic writes and a failure test. No new reusable lesson or operator blocker.


## Merge verification (2026-09-30)

Configured destination: `origin/main`.
Old AKROGON_BASE and fetched rebase target: `384c2599f50283875587ec62d9128e34dddadc17`.
Prior reviewed head and post-rebase head: `dac218de33c789955e49d5e1f71a83caa55b8019`.
`git rebase origin/main` reported the branch up to date. No conflicts or integration edits. AKROGON_BASE was refreshed from `akrogon config` afterward and remained the same.

Every configured checks command ran in the leaf worktree:

| Check | Command | Result |
| --- | --- | --- |
| parity | `bun run hooks:parity` | exit 0, 17 pass / 0 fail |
| contracts | `bun run contracts:verify` | exit 0, contracts ok |
| test | `bun run hooks:parity && bun run contracts:verify` | exit 0, 17 pass / 0 fail, contracts ok |
| test_changed | `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | exit 0, 17 pass / 0 fail, contracts ok |
| selftest | `bun run hooks:selftest` | exit 0, 1974 pass / 0 fail, 11194 assertions across 127 files, 87.38 seconds |

AKROGON_BASE was exported for the check commands. Contracts emitted the already reported backlink-portfolio warnings. No advisory commands are configured. The unchanged passing gate/profile tests and typecheck from the repair re-check remain valid.

Reusable Nit A-N1 was recorded as a persistence-ownership lesson and history file under the registered checkout, left for the operator to commit. These lesson edits were not added to the leaf worktree. No scoped changes were outstanding before rebase.


Push confirmed: `git push origin HEAD:main` exited 0 and advanced `origin/main` from `384c2599f` to `dac218de3` by fast-forward. Pushed head: `dac218de33c789955e49d5e1f71a83caa55b8019`. No force push, additional code edits, or conflict resolution.
