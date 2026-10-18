# Review B: noindex-dist-root

Date: 2026-10-17
Base: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`
Reviewed head: `9af25bb9e8dce7e56d58eb7ca2f9f44d113a1eb7`
Verdict: `ready`

## Findings

No Fixes or Nits. Reviewed the whole diff against the brief, design, plan and implementation report. No debate artifacts exist for this leaf. No AREA.md or lesson files changed.

Both real static callers now use the existing deploy assets resolver. Prep preserves the finalizer requirement for missing and empty output and records those states separately. Bring-up names a missing required folder with its resolved path, preserves sitemap verification for empty/indexable output, and skips it for all-noindex output. Emdash takes its existing separate pipeline and dry-run performs no scan. Error registration, evidence types and evidence schema agree with the emitted values.

Opened the unchanged deployment SKILL.md invariants and phases/bring-up.md, plus the changed prep/emit-deploy-config.md and quickref. The prep input description now states the local build root and retains the repo-relative output_dir contract. The added halt code appears in the quickref. No changed AREA pointers need a path listing.

## Verification

- `check review-inspect: 0 implementation/check-review-inspect-1792270406464-649410.log` records the complete diff, commit messages and reference index.
- `check review-docs: 0 implementation/check-review-docs-1792270430968-658211.log` records live documentation, runner wiring and reviewed paths.
- `check review-fixture: 0 implementation/check-review-fixture-1792270440560-662271.log` confirms the good case runs the installed Astro producer and both real callers, with external deploy operations stubbed.
- `check review-deploy-suite: 0 implementation/check-review-deploy-suite-1792270507098-655510.log`: locked configured dependency setup, then `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. All 355 tests passed, with 2,083 assertions, on the reviewed head. Read the kept log back through `akrogon log`.

The current full deploy-core run covers criteria 1–5, including the real Astro root/subfolder builds, indexable subfolder, root-layout regressions, missing/empty states, dry-run, escape diagnostics and the modified existing bring-up fixtures. Criterion 6 is established by the live doc and the read-back `check c6-doc-grep: 0 implementation/check-c6-doc-grep-1792270278590-567949.log`.

Read back the pre-fix `implementation/check-scan-root-tests-1792269704920-4054782.log`: all six new boundary cases fail before the product repair, including the real producer-to-reader subfolder cases. Read back `implementation/check-c1-rerun-1792270326780-618449.log`: those six cases pass on the final head. The current full run also verifies the latest corrected missing-path assertion.

Read the kept configured check `implementation/check-cheap-1792270360185-620318.log`: it passed for this base/head. Correction to the report's evidence description: `framework:verify:cheap` does not run deploy-core.test.ts. The independent full deploy-core run above supplies that evidence. No planned test or runner configuration was disabled, skipped or changed to filter away a failure. The plan's focused commands map to the observed criteria, and the current unfiltered file run covers their complete scope.

Earlier worker timeouts used Bun's default five-second limit. The current run uses the repository's configured 30-second deploy test timeout and passes, including the previously timed-out join/upload case. There is no current red check to waive.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` matches the changed `test/deploy-core.test.ts`. Both test-editing commits in base..HEAD carry its exact path:

1. `71a3f1abd197ad8ff95dd15c58070d4535c41de1`: trailer cites the design's new missing/empty scan contracts and the real Astro subfolder case. Status expectation changes implement the binding decision replacing the old missing-as-indexable result. Existing bring-up fixtures gain required output so their original target assertions remain exercised. Accepted.
2. `9af25bb9e8dce7e56d58eb7ca2f9f44d113a1eb7`: trailer cites real existing-empty-directory output as the reason to point the missing assertion at the absent dist directory. This changes the input to match the named missing scenario without weakening its assertion. Accepted.

No operator actions or reusable Nits remain.

## Merge attempt 2026-10-18

Attempt: `2e4ee7a5-54ed-4614-93b6-21e26ab173a2`.
Rebase target / built-on base: `630ddf37a77b3de68d0700be5221dc4e7d96f725` (`origin/main`).
Tested stack head: `2a9770a99c6e6badf78294c2b809407e443f7fb5`.
Members: body-links, brand-override, preload-argv, page-draw-preview, file-url-paths, unit-runtime, upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs.

The command-applied top matched HEAD and the worktree was clean. No fetch, rebase, code edit or commit was performed. Gathered the completion-owner briefs before the attempted landing.

Ran `akrogon verify --attempt 2e4ee7a5-54ed-4614-93b6-21e26ab173a2`. Setup passed. The configured merge command failed:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792289255509-1678229.log`; read back with `akrogon log`. The fast stage stopped at `hooks:selftest`: 4,165 passed and 11 failed, so the core stage did not establish a green merge result.

1. F1: `handoff-schema-subroutine-contracts > leaf single-entry manifests resolve every touched subroutine declared keys` expects `network_root` for cadence dry-run, but the changed manifest requires `network_id`. The cadence-inputs stack diff changes that exact contract.
2. F2: `proof extraction check > recorded pair passes with zero findings` fails with `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the equivalent `blocks[2].heading=Complete: $19/mo`. The extracted-entries member changes the invoked checker. The recorded good pair now returns 1 instead of 0.
3. F3: Eight unit-outcome replay failures affect satellite-update and rendered-review stages 1–4. They report `seeded file sha mismatch` for their respective network config snapshots. Both snapshot config files are changed in the stack without matching recorded hashes.
4. F4: `real-cloudflare.test.ts leaves merge coverage with the reason recorded > test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path` fails because the expanded command omits `wrangler-replay.test.ts`. The pages-replay member adds this file while the existing explicit runner list does not include it.

Cause evidence: `check merge-cause: 0 implementation/check-merge-cause-1792289262673-1752681.log` and `check merge-cause-detail: 0 implementation/check-merge-cause-detail-1792289269228-1753598.log`. These record the stack diff, cadence contract change, changed snapshot paths and checker commits. The failures have plausible direct causes in the stack, so the unrelated-red retry/known-red exception does not apply. A stack with members cannot be repaired or committed in this seat. Returning the red attempt through `check.fix` without pushing or broadcasting.

Phase result: `akrogon phase noindex-dist-root check.fix --slot B --attempt 2e4ee7a5-54ed-4614-93b6-21e26ab173a2` returned `stack red; holder turn restarts alone`. The command rejected the batch and restored the holder for its next solo merge turn. This pass ends here.

## Memberless merge attempt 2026-10-18

Attempt: `5cf4d571-97ed-4cf6-ae55-61bfab9713ed`.
Base: `630ddf37a77b3de68d0700be5221dc4e7d96f725`.
Tested head: `991300d22343a1976025b23805a1f6cced7f7b86`.
No members. The supplied top matches HEAD, the worktree is clean, and the diff contains only the eight reviewed noindex files. No manual rebase or code edit occurred.

First `akrogon verify --attempt 5cf4d571-97ed-4cf6-ae55-61bfab9713ed` returned red: `verify verify: 1 implementation/check-verify-1792290109968-1761206.log`, read back with `akrogon log`. The exact configured merge command is the shell command recorded in the previous attempt above, unchanged. Fast checks and the Workers deploy suite passed. The remaining failure is `test:remote-image`, invoked as:

```sh
node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js
```

Its output includes `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `[FAIL] no network attempts during build: GET /; GET /`, followed by `remote-image: 1 assertion(s) failed` for each failing case. The remote-image code, fixtures, build code and runner configuration are untouched by this leaf. `check merge-remote-image-cause: 0 implementation/check-merge-remote-image-cause-1792290119297-2375431.log` records the complete eight-file diff and literal runner command. There is no plausible causal path from this leaf's deploy scan/evidence changes to these build-network observations. Started the required one unchanged-head verification retry before deciding disposition.

Reading the actual remote-image runner distinguishes the outputs: the CONNECT failure belongs to the expected negative control, which intentionally injects a fetch and requires exit 1. The blocking failure is the subsequent normal `run.js` build's `GET /; GET /` observations. `check merge-remote-image-trace: 0 implementation/check-merge-remote-image-trace-1792290171100-2401632.log` preserves that runner trace.

The one unchanged-head retry passed: `verify verify: 0 implementation/check-verify-1792290891215-2375530.log`, `verify merge 991300d22343a1976025b23805a1f6cced7f7b86: green`. Read the kept log back with `akrogon log`, including remote-image's normal no-network pass and the noindex boundary tests. Both runs used the same head and configuration without edits. Disposition: the first run was **inconsistent**. The green retry supplies the required merge receipt, so no known-red waiver is needed. No advisory commands are configured. Completion-owner context was gathered from every check-accuracy leaf brief in `check-merge-owner-briefs-1792289355588-1790558.log`.

`akrogon phase noindex-dist-root merged --slot B --check --attempt 5cf4d571-97ed-4cf6-ae55-61bfab9713ed` returned `ok`. The final matching `merged` call exited 0 and printed `moved merged` and `deployed 630ddf37a77b..991300d22343`. The tested head was pushed and the leaf moved to merged. No `issue complete` or `epic complete` line was printed, so no completion broadcast was due.
