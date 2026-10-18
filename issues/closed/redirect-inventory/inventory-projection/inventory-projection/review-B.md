# Review B: inventory-projection

Date: 2026-10-18
Phase: check.review (initial, blind)
Base: `cd84da88317d8ea41a020832ad63d16d67e81ae1`
Reviewed head: `60270e28d2e069edac25e711cb53b08fe2c9bb27`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed all six changed files against the brief, design and plan. Debate is off and no positions/rebuttal artifacts exist. No peer review was read. No code changed or commits were made.

The shared parser handles the recorded BOM. Classification precedes grouping, so excluded asset queries cannot collide. Eligible anchors retain serialized original URLs while sources and canonicals lose fragments. Query collisions and canonical disagreements report the path and all raw addresses. Coalescing, exclusion counts and emitted counts derive from the same classified rows. The unchanged schema validates emitted inventories, and the recorded-crawl proof feeds the written file to the real proposal reader. Existing createRedirectInventory callers were updated to the report shape; the buildInventory wrapper preserves its prior contract. The local --crawl-root replay path is the planned D7 proof interface, not evidence of the held run-binding outcomes.

Opened the prep subroutine, verifier subroutine, extension contract, shared parser, inventory schema and downstream proposal reader. The changed docs describe eligible HTML/PDF server paths, anchors, client-route exclusions and execution-log summary capture consistently with the implementation. No AREA.md or index files changed. No lesson removals occurred.

## Verification

Reused current saved evidence rather than rerunning unchanged checks. Read the cited logs with `akrogon log`.

- `check redirect-continuity: 0 implementation/check-redirect-continuity-1792287641431-830881.log`: planned `bun run test:redirect-continuity` ran typechecking plus all 35 fixtures successfully after the last test/helper change (`60270e28d`). This covers the six-row recording, schema/proposal consumption, synthetic exclusions, PDF, missing columns, anchors, canonical conflicts, hashbang, HTML/PDF query collisions and real CLI summary.
- `verify cheap: 0 implementation/check-cheap-1792287675293-833046.log`: the report's `akrogon verify` receipt targets the reviewed full head; its log confirms the configured cheap checks. No runner/configuration changes skip or filter planned checks.
- `check break1-private-parser: 1 implementation/check-break1-private-parser-1792287631546-827185.log`: restoring the private parser fails the recorded replay on the BOM-prefixed Address heading.
- `check break2-no-media-filter: 1 implementation/check-break2-no-media-filter-1792287634657-828321.log`: removing the filter fails the asset case on the two CSS query variants.
- `check break3-fragment-throw: 1 implementation/check-break3-fragment-throw-1792287638440-829966.log`: restoring fragment rejection fails both anchor cases. Final green proof follows all reverted breaks.

Review traces:

- `check review-b-diff: 0 implementation/check-review-b-diff-1792287705449-860810.log`: clean tree, full base/head, commit messages and product diff.
- `check review-b-contracts: 0 implementation/check-review-b-contracts-1792287717380-864923.log`: live callers, proposal inventory boundary and installed test-file path rule.
- `check review-b-evidence: 0 implementation/check-review-b-evidence-1792287726698-868066.log`: saved proof excerpts, prior real failures, changed-file list and recording checksum manifest.
- `check review-b-tests: 2 implementation/check-review-b-tests-1792287710533-862329.log`: review inspection used an incorrect path for propose-map.ts; this is an inspection error, not a failed configured check. The correct dev-build-redirects path was subsequently read in review-b-contracts.

No credentials or live mutations were needed. Public crawl and run-binding proof remain outside this leaf as specified by the brief.

## Test-Change trailers

`<target>..HEAD` contains these three trailers, all for `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`:

1. `2d275e1c87b2e4a9c2120bcc5d8eb81b26a943eb`:
   `Test-Change: .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts #267 inventory-projection brief: Content Type becomes required, query-variant message changes, parser import moves to scripts/lib/parse-csv, createRedirectInventory returns { inventory, summary }; nine criterion tests added, no surviving expectation changed`
   Accepted: the brief and plan explicitly require those column, diagnostic and interface changes. Existing origin, crawl-failure and query-provenance protections remain.
2. `8a3938601e77fded9c0def13501b80ab0dff62ec`:
   `Test-Change: .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts real output from u1 run: materializeMappingDecisions threw ENOENT on missing authoring file and collectAstroRoutes on missing pagesRoot; assert needed an assertion signature for TS18048`
   Accepted: the live proposal/materialization functions require those local files/directories; the saved u1 fixture log shows the missing.yaml ENOENT. Creating valid proof context and enabling type narrowing do not weaken an existing behavior expectation.
3. `60270e28d2e069edac25e711cb53b08fe2c9bb27`:
   `Test-Change: .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts tsc run check-redirect-continuity-1792287613278-820830.log: TS2775 assertions-require-declared-target on every assert call`
   Accepted: read the cited tsc failure. The function declaration corrects TS2775 without changing assertions; the subsequent planned tsc/fixture run is green.

The installed src/test-files.ts rule does not match this scripts/*-fixtures.ts filename, but trailers were supplied and reviewed anyway. New cases exercise the production projection, schema, proposal reader and CLI rather than replacing those units with mocks.


## Merge attempt 2026-10-18: stack red

Attempt: `46004fa6-c805-4876-918b-17584e1311e0`.
Rebase target / built_on: `acae84db0f90b94df7db2088421b380662c79c48`.
Tested stack head: `69398b4b0d788c8001cde6f339f05357e4c2e2a2`.
Holder prior reviewed head: `60270e28d2e069edac25e711cb53b08fe2c9bb27`.
Members: frozen-assignment, frozen-status-read, launch-inputs, image-delivery, media-range, forms-declaration-scope, preflight-transition, producer-walk-check, shown-prop-coverage, extracted-entries.

The live branch matched the assigned top and was clean. No fetch, rebase, code edits or commits were performed. Read the holder's brief, design, plan, implementation report and both reviews, plus the members' briefs and completion-owner contracts.

Ran `akrogon verify --attempt 46004fa6-c805-4876-918b-17584e1311e0`.
Result: `verify verify: 1 implementation/check-verify-1792307475178-2823851.log`, `verify merge 69398b4b0d788c8001cde6f339f05357e4c2e2a2: red`.
Setup passed: `verify setup: 0 implementation/check-setup-1792306706092-2823851.log`.
Read the failed log through `akrogon log`, including the real test names and errors below.

The failed configured command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

### Failing units and cause judgment

- F1: `bun run test:render-satellite`, `bun run test:satellite-fixture-network`, `bun run test:renderer-expectations`, `bun run test:entity-identity`, and `bun run test:satellite-content` fail through real fixture initialization. The stack's frozen-assignment change adds the mandatory distinct-account pool check in `arch-plan-satellite-network/scripts/init.ts:158-162`. The shared fixture runner calls runInit before adding its hosting pool at the later approval gate. The real four-site fixture therefore halts `INIT_HOSTING_POOL_EXHAUSTED: fixture-network-2026-q1: infrastructure.cf_hosting_pool has 0 distinct account_id for 4 sites`, then downstream artifacts are missing. Representative named failures include `chrome-copy e2e > verify, render, repair lane and negatives` and `prepare-briefs against live plan output > B2.1/B2.2: real pipeline artifacts feed real prep and every brief validates`. This is causally attributable to the stack, not an unexplained environmental red.
- F2: `bun run test:cf-workers-deploy` fails `media delivery > bring_up records the media check in the build evidence`. The media-range test introduced by the stack calls real runBringUp with no project/dist; it halts `BUILD_OUTPUT_MISSING` in `validation/sitemap-host`, naming that missing dist path. The new test and affected deploy-core are both in the stack diff. The suite reports 519 pass, 1 fail.
- F3: `bun run test:section-content-purity` fails the existing `pass-custom-hero-eyebrow-h1-pure-display` fixture with `SECTION_FIELD_EMPTY:homepage/hero:shown:eyebrow` and `SECTION_FIELD_EMPTY:homepage/hero:shown:heading`. The stack changes shown-prop resolution in section-contract.js and candidate-binding.js. The configured suite is red against that changed boundary.
- F4: `bun run test:satellite-anatomy` fails `pool-build negatives (plan C9 criterion 4) > combined records below summed need names file plus have plus need`: expected `/need 36/`, received `HALT: POOL_COUNT_INSUFFICIENT: page-records.json: have 12 need 44`. The stack changes this fixture's network config. The expectation requires review against that changed input, not a blind numeric replacement.

No retry/known-red exemption is used: the required configured command has demonstrated causes in the stack diff. With recorded members, merge permits no repair commit on this top. Routing through `check.fix --attempt` rejects the stack and restores the holder for its next solo turn. No push, completion or broadcast occurred.

Evidence traces: `check merge-stack-context: 0 implementation/check-merge-stack-context-1792306701062-2823564.log`; `check merge-red-diff: 0 implementation/check-merge-red-diff-1792307482989-3313624.log`; `check merge-init-cause: 0 implementation/check-merge-init-cause-1792307491883-3331707.log`; `check merge-red-command-map: 0 implementation/check-merge-red-command-map-1792307499747-3340483.log`.

Actual phase result: `stack red; holder turn restarts alone`. The leaf did not move to check.fix. The rejected batch is recorded and the holder restarts without members.


## Merge attempt 50217225-ccb2-4b2c-9d67-23c39cde63f1

Built_on / rebase target: `acae84db0f90b94df7db2088421b380662c79c48`.
Tested head: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Members: none. Clean worktree at the assigned top. No fetch, rebase, edits or commits.
Read the holder's current brief, design, plan, report and both reviews, and the redirect-inventory epic's leaf briefs. Run binding remains a separate incomplete leaf.

First `akrogon verify --attempt 50217225-ccb2-4b2c-9d67-23c39cde63f1` returned red:
`verify verify: 1 implementation/check-verify-1792308318037-3381412.log`.
Read that log through `akrogon log`. The sole failed lane is `test:remote-image`, invoked as:

```sh
node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js
```

Its control deliberately reports `CONNECT cdn.shopify.com:443`; the subsequent unmodified build reports unexpected `GET /; GET /` and `remote-image: 1 assertion(s) failed`, exiting 1. The enclosing configured command is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Cause judgment: the six-file leaf diff only changes redirect inventory projection, its fixtures and the coverage wording. It changes neither the remote-image fixture/runner, OptimizedImage build path, package configuration nor dependency pins. The real no-request assertion runs and fails, but no plausible cause is present in this leaf. Started the one required unchanged-head retry with `akrogon verify --attempt 50217225-ccb2-4b2c-9d67-23c39cde63f1`.

Context evidence: `check merge-memberless-context: 0 implementation/check-merge-memberless-context-1792307557330-3381258.log` (read back). `check merge-remote-image-boundary: 0 implementation/check-merge-remote-image-boundary-1792308364744-3849908.log` shows the actual runner boundary. An earlier inspection (`check merge-unrelated-red: 2 implementation/check-merge-unrelated-red-1792308360274-3849496.log`) used a nonexistent guessed script path after listing the correct command; the boundary inspection corrected that path. This inspection error is not a configured-check failure.


Retry result: `verify verify: 0 implementation/check-verify-1792309121889-3849554.log`, `verify merge 5319be6502399d03d1aa668cfd3b963a0cb1afb2: green`. Read the saved log with `akrogon log`: the ordinary remote-image build now reports no network attempts and its lane passes, while the deliberate fetch control still refuses as intended. Redirect-continuity fixtures pass. The prior remote-image red is **inconsistent**, with both kept logs above. HEAD and code are unchanged between runs. No advisory failures are configured. Proceeding with merged --check on the green receipt.
