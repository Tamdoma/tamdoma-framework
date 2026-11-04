# Review B: deploy-log-facts

Date: 2026-11-01
Phase: check.review
Base: `96998448691a551a577187c5fa1bb36202e498c9`
Reviewed head: `b42995e4d63c3dd8c5d497db8bf0197c5966558b`
Verdict: **ready**

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed the entire six-file diff against the brief, design, plan and implementation report, without reading the peer review. No code changes or commits made.

The writer serializes with the existing YAML dependency and calls the existing parser with the resolved dispatch context before creating directories or writing bytes. All five deploy-core completion writes and both network terminal writes use it. The original text remains the body. FAILED with complete coverage remains valid. Units are empty for these handoffs, and a dispatched units mismatch is refused rather than written.

Opened the shared log-facts contract, the deployment skill's Process and Handoff Requirements, the pitch procedure, hooks AREA and the completion reader. No documented contract changed. Producers now satisfy the existing frontmatter contract, while the skill's `DONE`/`Log:` reply contract still applies to the agent reply. No AREA.md changed, so no changed-area path listing is required. The cited null-context lesson is supported by its history and the live completion reader. No lesson lines changed or reusable Nits remain.

## Verification

Read the retained logs below with `akrogon log` using absolute leaf paths. The three criterion test files are unchanged after test commit `630f994ad4b2a9d2d6b8c0f0232b367490cc340d`, and their green runs follow that commit. The full-file runs include every case selected by the plan's narrower filters. No planned case or runner configuration was skipped, disabled or changed.

| Criterion | Evidence read back | Result |
| --- | --- | --- |
| C1 and C2 | `check network-deploy-log-facts: 0 implementation/check-network-deploy-log-facts-1793516577483-1121663.log` | 10 pass, including the actual network script's DONE and FAILED logs through the dispatch-context reader. |
| C3 | `check deploy-core-log-facts: 0 implementation/check-deploy-core-log-facts-1793516583236-1127141.log` | 56 pass, including per-site and per-pitch completion through the dispatch-context reader. |
| C4 | `check log-facts-writer: 0 implementation/check-log-facts-writer-1793516572196-1120665.log` | 36 pass, including field round-trip, contradiction refusal and dispatched-unit refusal with no output file. |

Red-first logs confirm the actual missing-format failure for C1–C3 and the absent writer for C4:

- `check network-deploy-log-facts-red: 1 implementation/check-network-deploy-log-facts-red-1793516284030-907484.log`
- `check deploy-core-log-facts-red: 1 implementation/check-deploy-core-log-facts-red-1793516288231-909486.log`
- `check log-facts-writer-red: 1 implementation/check-log-facts-writer-red-1793516279473-905134.log`

Read the deliberate-break logs for V1–V4. They fail on the intended wrong-skill, FAILED-refusal and null-context violations, respectively:

- `check v1-wrong-skill-red: 1 implementation/check-v1-wrong-skill-red-1793516448875-1029188.log`
- `check v2-failed-refusal-red: 1 implementation/check-v2-failed-refusal-red-1793516437956-1015377.log`
- `check v3-wrong-skill-red: 1 implementation/check-v3-wrong-skill-red-1793516457403-1037207.log`
- `check v4-null-context-red: 1 implementation/check-v4-null-context-red-1793516428608-1004122.log`

Additional retained evidence: `check redeploy-reconcile: 0 implementation/check-redeploy-reconcile-1793516597984-1138864.log` reports 22 pass across reconcile, hash-identical and interrupted completion paths. The existing `akrogon verify` cheap run on the reviewed head is green, with its retained output at `implementation/check-cheap-1793516638090-1156325.log` showing the reviewed base/head and completed hook/skill typechecks and other configured checks. No source change warrants repeating it.

The report's bare `tsc` invocation failed because that executable was unavailable outside the package runner, then its `bunx tsc` invocation passed. This was not a criterion-test correction. To close the separate D5 evidence gap, B ran the exact named planned command after the configured locked setup: `bun run test:migrate-deploy-workers:typecheck`. It passed on the reviewed head: `check review-b-planned-deploy-typecheck: 0 implementation/check-review-b-planned-deploy-typecheck-1793516754699-1290920.log`.

Final scope inspection confirms a clean worktree and clean `git diff --check`: `check review-b-final-scope: 0 implementation/check-review-b-final-scope-1793516788730-1333386.log`. An initial attempt to read retained logs by relative path returned `nomatch`; absolute leaf paths succeeded. That inspection error was not a product or test failure.

## Test-Change trailers

Commit `630f994ad4b2a9d2d6b8c0f0232b367490cc340d` contains all three required trailers under the installed `src/test-files.ts` path rule:

```text
Test-Change: .claude/hooks/tests/log-facts.test.ts adds the writeLogFacts describe (round-trip under the dispatch-context reader, contradiction refusal, units-context refusal); no existing expectation changed
Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts adds the per-site and per-pitch dispatch-context reader cases and the seedDeployDispatchContext helper; no existing expectation changed
Test-Change: .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts adds the run-network DONE/FAILED dispatch-context reader cases and the seedDispatchContext helper; no existing expectation changed
```

Each is supported by the additive diff and the brief's #511 failure and C1–C4 outcomes. No existing assertion, fixture or recorded output was changed or deleted. The product commit changes no test file and needs no trailer.

## Merge attempt 2026-11-01

Attempt: `84e866c2-dca5-4476-8f07-dcf30ffbde31`.
Rebase target: `cefeb208bca4842aec4bdd55bf9b75f1e967fca9`.
Prior reviewed base/head: `96998448691a551a577187c5fa1bb36202e498c9` / `b42995e4d63c3dd8c5d497db8bf0197c5966558b`.
Applied and tested head: `4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3`.

The command already applied the rebase. The worktree is clean. B made no fetch, rebase, code change or commit. B's range-diff shows both leaf commits unchanged across the rebase: `check merge-b-rebase-diff: 0 implementation/check-merge-b-rebase-diff-1793519145208-2766416.log`.

The rejected land verify is run `b4d9521a-ffba-495d-9d3e-7272f1d3f53b`, configured command `bun run framework:verify`, exit 1, retained log `implementation/check-verify-1793519113689-2575559.log` (read with `akrogon log`). Its narrow failing command is `bun run test:satellite-update-discard`, expanding to `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`. It ran 50 tests: 46 pass, four fail:

- F1: `discard envelope > repairs.json is deleted, restored review bytes equal the snapshot, and approve then fails envelope-invalid`.
- F2: `approve --from-recorded-intent > approves on full match, consumes the intent in the same run, and a rerun is a no-op success`.
- F3: `approve --from-recorded-intent > a failing re-review envelope refuses with the envelope error and leaves gate plus intent`.
- F4: `approve --from-recorded-intent > a cycle needing purchase caps refuses PURCHASE_CAPS_MISSING`.

Observed failure excerpt: `SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30`. F2 expected exit 0 but got 1. The other cases expected their later gate errors and received stale-audit instead.

Cause judgment: no cause in this leaf's six-file diff. The unchanged discard fixture sets `FIXTURE_NOW` to October 1 and audit TTL to 30 days. Its approval subprocess calls the real CLI, whose `approveSatelliteGate` uses the current date by default and checks freshness before the review envelope. The approval skill documents that freshness rule. November 1 is outside the fixture's window. This is an existing fixture-clock failure, not a log-facts regression.

The required unchanged-head merge retry, run `99f9f9ad-b541-4775-ad87-a40ad3bf5db1`, invoked with `akrogon verify --attempt 84e866c2-dca5-4476-8f07-dcf30ffbde31`, completed red with the same F1–F4 failures. Receipt: `verify verify: 1 implementation/check-verify-1793519427494-2767049.log`. B read it through `akrogon log` and confirmed runner completeness: the same 50 discard tests ran, with 46 pass and four fail. No other failing test was reported.

B then invoked `akrogon verify --attempt 84e866c2-dca5-4476-8f07-dcf30ffbde31 --known-red`. Base comparison run `cc18903b-73db-4628-a59f-0e3ac091486c` completed the same `bun run framework:verify` command on `cefeb208bca4842aec4bdd55bf9b75f1e967fca9`, comparing the completed red head run above. Its receipt is `verify verify: 1 implementation/check-verify-1793519694593-2948451.log`. B read the base log with `akrogon log`: the same 50 discard tests completed, 46 pass and the same F1–F4 fail with the same stale-audit cause. No additional failing test was reported. Runner completeness and causal fit agree with the command's `verify known-red 4256d3ca732e2a2ffdf89e0d013c4a5c304f4be3: pass` result (exit 0). These failures affect none of this leaf's done-criteria. No test expectations, proof commands or code were corrected.

### Lifecycle intake

Applied seed-issue's Lifecycle filing rule for this one shared fixture-clock defect. The consumer root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`; every named failure path exists in this repository. Files read before authoring: `discard-update.test.ts`, `intent-approve.test.ts`, their shared `fixture.ts`, the real `resolve-gate.ts` approval boundary, the approval skill contract and `package.json`.

Both required lookups failed with HTTP 401 Unauthorized / Requires authentication and were retried once with the same result:

- `gh issue list -R Tamdoma/tamdoma-framework --state all --author @me --search 'created:>=2026-10-30' --limit 40 --json number,title,state,body,url`: `check merge-b-intake-recent-retry: 1 implementation/check-merge-b-intake-recent-retry-1793519199972-2804621.log`.
- `gh issue list -R Tamdoma/tamdoma-framework --state all --search 'discard audit' --limit 10 --json number,title,state,body,url`: `check merge-b-intake-keyword-retry: 1 implementation/check-merge-b-intake-keyword-retry-1793519199994-2804620.log`.

The required creation attempt was `gh issue create -R Tamdoma/tamdoma-framework --title 'Discard approval tests fail with stale-audit errors in merge verification' --body-file -`, with the six-section intake body supplied as literal stdin. It failed with `HTTP 401: Requires authentication (https://api.github.com/graphql)`: `check merge-b-file-base-red: 1 implementation/check-merge-b-file-base-red-1793519720542-3129961.log`. Identity used: the existing `gh` session, which the server rejected before establishing a filing identity. No issue URL was returned and no creation is claimed. The error was not retried. An operator can restore GitHub CLI authentication with `gh auth login -h github.com`, then submit the retained intake body from that run's capture. Under merge-issue's base-red filing rule, this failed filing is recorded and adds no proof run or done-criterion gate.

Last operation: intake creation failed with HTTP 401, and both related-report searches failed with the same authentication error.
Next: none intake stopped because GitHub authentication is unavailable; merge pass continues under its accepted known-red receipt.

Gathered all eight leaf briefs under the completion owner's `satellite-walk-unblock` tree before the final merge action.

`akrogon phase deploy-log-facts merged --slot B --check --attempt 84e866c2-dca5-4476-8f07-dcf30ffbde31` returned `ok` on the unchanged tested head. The final push/completion action follows under that same attempt.
