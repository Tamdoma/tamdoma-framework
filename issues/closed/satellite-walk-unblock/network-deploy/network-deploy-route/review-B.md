# Review B: network-deploy-route

Date: 2026-11-01. Phase: check.review. Verdict: **ready**.

Base: `96998448691a551a577187c5fa1bb36202e498c9`.
Reviewed head: `1a23e50f952d2556efe00719da8de957165eaf57`.

Reviewed all six changed files against brief.md, design.md, plan.md and implementation/report.md. No Fixes, retained Nits or operator actions. No code changes or commits made during review. The peer's review was not read.

## Contract review

- F1: The real `satellite-network-v2` network-deploy phase now selects `per-network`, whose first entry is `phases/per-network`. `phaseRouteForSkill` and `resolveRouteEntries` preserve that route through `validateRouteContracts` to `resolveReceivingManifest`. The new receiver requires only `satellite-network` and the three network inputs, including the workspace-artifact-root binding for `network_root`. Its procedure invokes the existing `scripts/run-network.ts`. This satisfies criteria 1 and 3.
- F2: The receiver refuses `satellite`, while the unchanged default/per-site receiver still admits it. Per-site and per-pitch retain `[satellite, pitch]`. The full handoff test run exercises admission, refusal, preservation, manifest discovery and artifact-root bindings. This satisfies criterion 2.
- F3: Reviewed SKILL.md, kit/quickref.md, sibling phase procedures and the existing run-network implementation. The route map, catalog, delegated selection and network execution instructions name the new route/receiver. The skill-wide search `rg -n "routes|per-site|per-pitch|per-network|satellite-network" .claude/skills/dev-cf-pages-deploy/ -g "*.md"` found no stale whole-skill route enumeration. Per-site/pitch contracts intentionally describe their own lanes, shutdown is script-entry only, and Cloudflare route references describe a different surface. This satisfies criterion 4. No AREA.md changed.
- F4: Existing routing docs (`.claude/workflow/skill-shape-contract.md`, Named Routes) agree with this change. Plan claims about routed manifest replacement, Bun's explicit file path and process isolation were checked against their cited lesson history files and current code. No lesson removals or generated registry changes are present.

Inspection traces:

```text
check review-b-context: 0 implementation/check-review-b-context-1793516184076-843938.log
check review-b-diff: 0 implementation/check-review-b-diff-1793516188796-846082.log
check review-b-contracts: 0 implementation/check-review-b-contracts-1793516194057-850895.log
check review-b-evidence-index: 0 implementation/check-review-b-evidence-index-1793516202085-860865.log
check review-b-lessons: 0 implementation/check-review-b-lessons-1793516218538-870127.log
```

## Verification

Configured `checks.cheap` was already green on the reviewed head through `akrogon verify`, as recorded in implementation/report.md. Read back `implementation/check-cheap-1793516146812-795920.log` with `akrogon log`: it uses base `96998448691a551a577187c5fa1bb36202e498c9` and head `1a23e50f952d2556efe00719da8de957165eaf57`, runs the pinned Bun verification and includes passing skill scanning, contracts and typechecks. No code or runner configuration changed afterward. No full check rerun was needed.

The implementation report supplied filtered handoff runs rather than the full planned proof command. Review supplied the missing current full-file run, using the exact plan command after the configured locked setup. No proof-command correction or reduced test scope is accepted here.

```text
check review-b-setup: 0 implementation/check-review-b-setup-1793516207969-864852.log
check review-b-handoff-schema: 0 implementation/check-review-b-handoff-schema-1793516213269-866449.log
check review-b-blueprint: 0 implementation/check-review-b-blueprint-1793516213486-867154.log
check review-b-final-state: 0 implementation/check-review-b-final-state-1793516238265-879615.log
```

Commands: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` (292 pass, zero fail) and `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` (all 17 checks PASS). Both logs were read back with `akrogon log`. The runs postdate the final test/helper changes and exercise the reviewed head. The final-state check confirms a clean worktree and clean `git diff --check`.

Read back the recorded base-red logs with `akrogon log`: `implementation/check-network-deploy-route-tests-1793515917673-664427.log` shows the real parsed blueprint selecting `default` and the validator refusing `satellite-network` with `expected one of [satellite, pitch]`; `implementation/check-network-deploy-route-per-site-kept-2-1793515958480-673363.log` shows the missing route; `implementation/check-blueprint-fixture-red-1793515990386-674690.log` shows blueprint-v2-frontmatter failing. The post-change logs `implementation/check-network-deploy-route-green-1793516105176-774626.log` and `implementation/check-per-network-refusal-green-1793516110374-781470.log`, also read back, prove these cases pass. The full review runs confirm current evidence without filters.

## Test-Change trailers

Target range: `96998448691a551a577187c5fa1bb36202e498c9..HEAD`.

Commit `4d4d94a607c77403dc3bc12ff4e7f42ab7bb963c` contains:

```text
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts new criterion cases and manifest rows for phases/per-network
Test-Change: .claude/workflow/scripts/test-satellite-network-blueprint.ts expectedPhasesV2 network-deploy route per-network
```

The hook-test trailer covers new cases and additive manifest rows, with no changed old assertion. The workflow fixture's changed route expectation is justified by brief criterion 3 and plan D3/D4. Its extra trailer is valid even though the script path does not match `src/test-files.ts` in the installed akrogon source. No planned tests, runner configuration, existing cases or assertions were disabled or deleted in the diff.

## Merge attempt 74067ade-bfa2-48be-a49d-637b6832f284 (2026-11-01)

Rebase target: `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`.
Prior reviewed base/head: `96998448691a551a577187c5fa1bb36202e498c9` / `1a23e50f952d2556efe00719da8de957165eaf57`.
Applied and tested top: `c87869b334d1c86df8797cfb614a80bf6b4cceda`.

`git range-diff` confirms both rebased commits are unchanged. Worktree is clean. Evidence:

```text
check merge-b-context: 0 implementation/check-merge-b-context-1793517334492-1644386.log
check merge-b-rebase-logs: 0 implementation/check-merge-b-rebase-logs-1793517340495-1644637.log
check merge-b-red-receipt: 0 implementation/check-merge-b-red-receipt-1793517344985-1644761.log
check merge-b-red-source: 0 implementation/check-merge-b-red-source-1793517363555-1645863.log
check merge-b-red-causality: 0 implementation/check-merge-b-red-causality-1793517380544-1651864.log
```

Initial merge verify run `3e511fa3-7a18-4c31-8203-514ff0c0bc20` ran exactly `bun run framework:verify` and exited 1. Read back `implementation/check-verify-1793517312776-1426822.log` with `akrogon log`.

- F5: `test:satellite-update-discard` has four failing tests: discard envelope invalidation, full-match recorded-intent approval, failing re-review envelope refusal, and missing purchase caps refusal. Three print `SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30`; the full-match case receives exit 1 instead of 0. The fixture sets readiness to `FIXTURE_NOW = '2026-10-01T12:00:00.000Z'` and invokes approval with the real clock. This leaf changes none of these files or that execution path. These tests are outside this leaf's done-criteria.
- F6: `hooks:selftest` fails `capture-verify.ts --case record keeps failure evidence at caller and default holders` at capture-failure-mode.test.ts:230,333 because its whole-checkout ignored-entry watch gains `!! seo/`. No touched file or plausible leaf cause was found. Attribution of the directory writer is not established.

No repair made. Per the merge retry rule, started `akrogon verify --attempt 74067ade-bfa2-48be-a49d-637b6832f284` on the unchanged top, run `946f8947-4090-41e3-9a1f-02b88e798d11`.

The completed retry exited 1 with the same four F5 failures and no other failing tests. Read back `implementation/check-verify-1793517639641-1646055.log` with `akrogon log`; it contains the three identical stale-audit messages and the same full-match exit mismatch. F6 passed on retry (`69232.28ms`), so F6 is inconsistent and is not filed as a base failure. Started `akrogon verify --attempt 74067ade-bfa2-48be-a49d-637b6832f284 --known-red`: comparison run `19ce4d6d-c171-443a-9f92-eb5bf2e2593a`, base `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`, compares completed head run `946f8947-4090-41e3-9a1f-02b88e798d11` using the same command `bun run framework:verify`.

Prepared lifecycle intake lookups under seed-issue. Routing is the consumer root `akrogon.yaml` value `issues_repo: Tamdoma/tamdoma-framework`; the failure paths exist in this repository. The following read-only commands each failed twice with `401 Unauthorized`, body `Requires authentication`, through the current gh CLI identity (authentication could not be established):

```text
gh issue list -R Tamdoma/tamdoma-framework --state all --author @me --search 'created:>=2026-10-30' --limit 30 --json number,title,state,body
gh issue list -R Tamdoma/tamdoma-framework --state all --search 'SATELLITE_APPROVAL_STALE_AUDIT discard' --limit 10 --json number,title,state,body
gh issue list -R Tamdoma/tamdoma-framework --state all --search 'capture-failure-mode seo' --limit 10 --json number,title,state,body
check merge-b-intake-recent-retry: 1 implementation/check-merge-b-intake-recent-retry-1793517415538-1698580.log
check merge-b-intake-stale-retry: 1 implementation/check-merge-b-intake-stale-retry-1793517415807-1699016.log
check merge-b-intake-capture-retry: 1 implementation/check-merge-b-intake-capture-retry-1793517416125-1699693.log
```

The known-red command completed with exit 0: `verify known-red c87869b334d1c86df8797cfb614a80bf6b4cceda: pass`. Read back base log `implementation/check-verify-1793517905038-1839977.log` using `akrogon log`. It runs the real suite to completion and names exactly the same four F5 tests, the same three stale-audit errors and the same full-match exit mismatch as the head retry. The base has no additional failing tests; F6 passes there too. Runner completeness and causal fit agree with known-red acceptance. These failures do not gate this leaf's done-criteria. The head retry also shows all three new route/validation tests passing, blueprint-v2-frontmatter passing, and 4805 hook tests passing across 317 files. No leaf changes were made.

Attempted the required lifecycle filing through seed-issue, grouping the four F5 cases under the shared fixed-clock hypothesis. Exact attempted submission: `gh issue create -R Tamdoma/tamdoma-framework --title 'Satellite discard approval tests fail with stale audit evidence on November 1' --body-file -` with the six-section intake on literal stdin. It exited 1 with `HTTP 401: Requires authentication (https://api.github.com/graphql)`. The log was read back with `akrogon log`:

```text
check merge-b-file-base-red: 1 implementation/check-merge-b-file-base-red-1793517932489-2022759.log
Last operation: intake creation failed, exit 1, HTTP 401 Requires authentication.
Next: none stopped with search and submission authentication failures; no issue created.
```

Filing failure changes no verification status. The operator can restore gh authentication with `gh auth login -h github.com` and file the recorded failure separately. It does not gate this leaf's done-criteria. Gathered every epic leaf brief before the final merge action (`check merge-b-completion-briefs: 0 implementation/check-merge-b-completion-briefs-1793517679641-1876437.log`).

`akrogon phase network-deploy-route merged --slot B --check --attempt 74067ade-bfa2-48be-a49d-637b6832f284` returned `ok` on `c87869b334d1c86df8797cfb614a80bf6b4cceda`. The receipt, ancestry, retired-lesson and test-trailer gates accepted this top.
