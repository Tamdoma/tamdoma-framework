# Review B: sitemap-root-alias

Date: 2026-10-21. Phase: check.review. Verdict: **fix**.

Base: `ff9c9a8ea9430bdcd39b21171804b97150d99f74`.
Reviewed head: `9aff4338718bdf377b98dbb4887d9e2f76bb6bd2`.

## Fixes

### F1: Prove that sitemap requests actually disable redirect following

Location: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:3154`, `:3209`, `:3245`.

The new sitemap fetch stubs consume only `input`, ignore `init`, and return constructed redirect responses regardless of the requested fetch mode. Consequently, removing `redirect: "manual"` from `fetchSitemapResource` leaves every new assertion unchanged. The request-count assertions count stub invocations, so they cannot detect requests made internally by automatic redirect following either. The existing redirect-option assertions elsewhere in this file cover liveness and EmDash readiness, not sitemap fetches.

Source and consequence: #351's real `public/_redirects` rule sends `/sitemap-index.xml` to `/sitemap.xml`. As recorded in the fork, Bun's default follow exposes 200 rather than 301. Without manual mode, this real bring-up path returns two 200 roots, halts `SITEMAP_MULTIPLE_ARTIFACTS`, and prevents smoke persistence. A redirecting chunk similarly appears as a successful 200 instead of the criterion-3 HTTP halt. Current product code sets the correct mode, but the acceptance proof does not catch losing the change that fixes the reported bug.

Blocking gap: brief criterion 1's alias acceptance and exactly two root requests, criterion 3's redirecting-chunk halt, and design decision 1a's manual fetch contract. This is missing proof of named outcomes, not a request for additional edge cases or a fresh Cloudflare deployment.

Smallest correction: capture the existing stubs' `init` argument and assert `redirect === "manual"` for both roots and the chunk. Show that restoring the old fetch options turns this assertion red, then rerun the affected planned proof commands on the final test version. Existing `fixtureFetch` already accepts `init`, so no new machinery is needed. Evidence is by code inspection, not an executed mutation experiment.

## Scope and contracts

The product diff matches the locked decisions: all sitemap fetches use manual mode, aliases require an allowed status and exact resolved URL equality with a 200 target, other redirects retain both statuses and raw locations, transport retries remain unchanged, and chunks reject non-200 responses. Evidence contracts and schemas are untouched. No product behavior defect found.

The changed SKILL.md invariant describes the alias behavior. Read its served-sitemap invariant, the quick reference, reference index, and the source fork. No AREA.md changed. No debate artifacts exist because debate is off. No peer review was read. No source files were edited or commits created.

## Test-Change trailers

`276aed9e5494648627a3160f9561342d814f1da4`:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts brief criteria 1-3 require root-alias acceptance, non-target-redirect SITEMAP_HTTP_ERROR context, and chunk-redirect location context; new cases stub globalThis.fetch like sibling verifier tests, shown red at base (SITEMAP_HTTP_ERROR on 301 roots, missing location keys).

The path matches `src/test-files.ts`. The cited brief supports the additions. Existing expectations, topology tests, transport tests, runner configuration and planned command scopes remain unchanged. The trailer is valid, with the proof gap in F1.

## Verification evidence

Read back the following kept logs with `akrogon log`. The planned commands and patterns match the implementation report. The red runs show classifier/context failures, and the green runs prove those changes, but none checks the fetch mode identified in F1.

- Criterion 1: `check c1-alias-roots: 1 implementation/check-c1-alias-roots-1792602396423-3415374.log`, then `check c1-alias-roots: 0 implementation/check-c1-alias-roots-1792602473192-3425643.log` (1 pass, 20 assertions).
- Criterion 2: `check c2-non-alias-redirects: 1 implementation/check-c2-non-alias-redirects-1792602400961-3417707.log`, then `check c2-non-alias-redirects: 0 implementation/check-c2-non-alias-redirects-1792602475583-3425766.log` (2 pass, 36 assertions, including transport retry behavior).
- Criterion 3: `check c3-chunk-and-dual: 1 implementation/check-c3-chunk-and-dual-1792602404261-3419632.log`, then `check c3-chunk-and-dual: 0 implementation/check-c3-chunk-and-dual-1792602475582-3425768.log` (1 pass, 3 assertions).
- Required checks: report records `akrogon verify` green at the reviewed head; `check cheap: 0 implementation/check-cheap-1792602524314-3426626.log` was read back. No code changed during review, so no full-check rerun.
- Review trace: `check b-review-diff: 0 implementation/check-b-review-diff-1792602566812-3434271.log` and `check b-review-context: 0 implementation/check-b-review-context-1792602580100-3436124.log`, both read back. These establish the complete diff, caller flow and fixture signature.
- Source trace: `check b-review-proof-source: 0 implementation/check-b-review-proof-source-1792602604178-3437626.log`, read back, includes the fork's recorded Bun follow/manual measurements and the search showing redirect-option assertions only for other consumers. Its attempted lesson-rule read used an unresolved symlink-relative path. The actual lesson rule was subsequently read from `/home/ivan/Work/infra/akrogon/skills/lesson-rule.md`. This diagnostic read error is unrelated to product checks.

No operator actions. No Nits. Request `check.repair` for F1.

## 2026-10-21 check.repair

Read both reviews for head `9aff4338718bdf377b98dbb4887d9e2f76bb6bd2`. A has no Fixes. B's F1 is the only open Fix. No product defect or operator action needs repair in this seat.

Confirmed the worktree is clean, the head is unchanged, and `fixtureFetch` already accepts the fetch init argument. Evidence, read back with `akrogon log`: `check b-repair-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/sitemap-root-alias/implementation/check-b-repair-scope-1792602693219-3441148.log`.

### Handed to A

- F1: criteria 1 and 3 lack assertions that roots and chunks receive `redirect: "manual"`. Existing `fixtureFetch` and the planned Bun test commands can run this proof. Add the missing fetch-init assertions, demonstrate red with the old fetch options and green with manual mode, then rerun all three planned criterion commands after the final test edit and `akrogon verify` on the committed head. Exception: check-issue's check.repair rule routes a criterion whose proof lacks only a case, capture or recording supported by existing helpers to A. This is a proof-only correction, so B writes no test or product change.

No commits or test reruns in this pass. Prior green evidence remains unchanged but does not close F1. Request `check.fix` for the handoff.

## 2026-10-21 check.review after check.fix

Verdict: **ready**. F1 is closed. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `ff9c9a8ea9430bdcd39b21171804b97150d99f74` / `9aff4338718bdf377b98dbb4887d9e2f76bb6bd2`.
Handed-off and reviewed base/head: `ff9c9a8ea9430bdcd39b21171804b97150d99f74` / `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`.

Reviewed only the repair diff. Independently ran `git range-diff ff9c9a8ea9430bdcd39b21171804b97150d99f74..9aff4338718bdf377b98dbb4887d9e2f76bb6bd2 ff9c9a8ea9430bdcd39b21171804b97150d99f74..fe67110eca45caaba9eda40035c46c2fa7b7d4bd`: both original commits are identical and only `fe67110ec` is added. Clean worktree. Evidence read back: `check b-recheck-diff: 0 implementation/check-b-recheck-diff-1792602851228-3468150.log`.

The repair captures `init` and asserts manual mode in all four affected stubs, covering both roots and index chunks without changing the prior outcome assertions or fixtures. Removing the mode now fails the proof. The recorded deliberate-break log shows `Expected: "manual", Received: undefined`; the existing fetch retry path wraps that rejected stub assertion as `SITEMAP_FETCH_FAILED`, so all three tests fail rather than silently passing. The product file is unchanged in the committed repair. No documented behavior changed in this repair; the served-sitemap invariant remains accurate. No AREA.md changed.

Repair trailer on `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts review F1: the stubs ignored init, so the alias proofs did not catch losing redirect: "manual"; each stub now asserts init.redirect === "manual" on every root and chunk request, shown red with the option removed (check fix1-manual-red: 1, SITEMAP_FETCH_FAILED after retries).

The trailer names the correct test path and F1 supports the added assertions. No existing expectation was removed or weakened, and no planned command, scope or runner configuration changed.

Read back all current proof logs with `akrogon log`:

- Deliberate break: `check fix1-manual-red: 1 implementation/check-fix1-manual-red-1792602756351-3450475.log` (three named tests fail on missing manual mode).
- Criterion 1: `check c1-alias-roots: 0 implementation/check-c1-alias-roots-1792602782816-3453926.log` (1 pass, 45 assertions).
- Criterion 2: `check c2-non-alias-redirects: 0 implementation/check-c2-non-alias-redirects-1792602785868-3454704.log` (2 pass, 52 assertions, including unchanged retry coverage).
- Criterion 3: `check c3-chunk-and-dual: 0 implementation/check-c3-chunk-and-dual-1792602785865-3454706.log` (1 pass, 8 assertions).
- Required checks: `akrogon verify` reported green on `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`; `check cheap: 0 implementation/check-cheap-1792602817787-3455097.log` read back.

The reported current runs follow the final assertion edits and match the planned commands. Existing valid proof and the current verify receipt are reused. No code changes or redundant test reruns in this re-check. Request `merge`.
