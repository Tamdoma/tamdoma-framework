# Review B: unrecorded-first-publish-reset

Date: 2026-11-05. Phase: check.review. Verdict: ready.

Base: `d2939bbfed10e02bfc49179aa38859a37b5456b9`.
Reviewed head: `1a59be7c350e6447e83c4fb9b919c5491a20130e`.

## Findings

No Fixes, Nits, unresolved questions, or operator actions.

The two-file diff implements the locked design directly. The unrecorded first-publication branch resets without consulting deployment time. The active version is never passed to finishing from that branch. The normal network loop reloads the reset ledger, performs a fresh flat deploy, and finishes with its parsed version id or null. No-active, recorded-id, and redeploy-tag branches remain unchanged. Removing `created_on` has no other consumer.

## Criterion and proof review

- C1: The post-attempt active-version case checks reset evidence, one fresh deploy, a second Worker deployment, pending removal, live state, and the fresh `ver-2` receipt. The existing replay selects the frozen `p1-deploy-existing` answer for this real Wrangler boundary. The source is the interrupted first publication in Tamdoma/tamdoma-framework#562, also described in the brief and chart findings.
- C2: The existing pre-attempt case seeds an active Worker and uses pending `started_at` in 2999. Its filtered planned command passes, as does the full file.
- C3: The fresh-id and missing-id subcases assert `ver-2` and null respectively. The output override removes the fresh deploy's version line after replay substitution. It does not mock reconciliation or deploy finishing.
- C4: The full file covers absent Worker reset, matching recorded-id finish, foreign recorded-id halt, and tagged redeploy recovery. These expectations were retained.
- C5: The original eight-field pending shape is written before the same recovery run. Neither pending contracts nor readers changed, so no migration is introduced.

The retained red proof fails on the old implementation at the recovery exit-code assertion. The green proof includes all final assertions, including the missing-id case, after the test's latest change. No helpers, fixtures, runner configuration, or planned tests were changed or disabled. No proof-command correction was made. The report omitted the planned full `test:cf-pages-deploy` run, so B supplied that missing evidence on the unchanged reviewed head.

## Verification evidence

All cited logs were read back using `akrogon log`.

- `check unrecorded-reset-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-unrecorded-reset-red-1793890165543-3069189.log`. Old implementation returns exit 1 where recovery requires exit 0.
- `check unrecorded-reset-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-unrecorded-reset-green-1793890263949-3087826.log`. Planned C1/C3/C5 command, 1 pass, 27 assertions.
- `check redeploy-reconcile-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-redeploy-reconcile-file-1793890275679-3088110.log`. Planned full-file command, 24 pass, 259 assertions.
- `check review-B-pre-attempt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-review-B-pre-attempt-1793890457444-3111528.log`. Planned C2 command, 1 pass.
- `check review-B-cf-pages-deploy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-review-B-cf-pages-deploy-1793890453276-3108164.log`. Configured locked setup followed by `bun run test:cf-pages-deploy`, 174 pass, 0 fail, 926 assertions across 11 files.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-cheap-1793890305437-3091450.log`. Existing `akrogon verify` receipt `8cd7c4be-d74c-429a-a2c7-53dedf952397` records successful setup and cheap checks for the reviewed SHA and tree `7922874d821382ea717273a8fb9cc002f446c610`. Receipt inspected in `check review-B-receipt-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/first-publish-attempt/unrecorded-first-publish-reset/implementation/check-review-B-receipt-audit-1793890456824-3111463.log`.

The final working tree is clean and HEAD is unchanged. `git diff --check` passes. No full-check rerun was needed because the existing successful receipt covers this head.

## Test-Change trailers

Rule inspected: `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The changed existing test file matches both the `test` directory and `.test.ts` basename rules. The sole trailer in base..HEAD is in commit `1d23dae4123bb51162854accb4d7f4d9882f0e21`:

> Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts brief criteria 1/3/5 flip the unrecorded sub-case to reset+redeploy with fresh-id and no-id assertions plus the legacy pending key set; recorded and foreign sub-cases keep their UNRESOLVED expectations

Accepted: brief criteria 1, 3, and 5 directly require the changed unrecorded expectation. Recorded and foreign expectations are unchanged. No regression assertion was deleted without a source.

## Docs and scope

Read the reference index, skills area entry, deploy `SKILL.md`, quickref, and per-network procedure. No documented behavior changed: these current docs describe reconcile-first ordering and fresh deployment without stating the removed timing halt, and remain accurate. The closed-leaf design is historical, as the locked design specifies. No `AREA.md` or lesson file changed. There are no reusable Nits to record.

No live or paid operation was launched or needed. The leaf's retained checks contain offline replay proofs and local verification only. No grants or launch counts apply. The accepted overwrite cost and unchanged `affectedSites` limitation remain within the design exclusions.
