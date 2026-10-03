# Review B: emdash-deploy-profile

Verdict: **fix**. Initial blind review, slot B, phase `check.review`.

Base: `37ca7c8d231cb6d030451097d692de0b79b553c5`.
Reviewed head: `3154a25d3819075ffddd3e4ce7e2506d87125773`.
Worktree was clean before and after verification. No code changes made. No peer review read or peer contacted. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected.

## Findings

### F1: Go-live leaves deleted DNS unrestored when triggering or polling Builds fails

Fix, high priority. `scripts/deploy-core.ts:1183`, `:2358`, `:2451`, `:2507` under `.claude/skills/dev-cf-workers-deploy/`.

The EmDash attach path runs after occupied DNS records are deleted. `triggerBuild` can throw `BUILDS_TRIGGER_FAILED` and `pollBuild` can throw `BUILD_POLL_FAILED`. Neither code passes `shouldRestoreAfter`, so go-live exits with the original site records removed even though domain attachment has not been proved.

Verification: two temporary tests reused the existing fixture helpers and called the real `runGoLive`. Each configured one occupied `A` record for `www.example.test`, allocated D1/KV IDs, valid smoke, successful injected git operations, and a 15-second build budget. One client threw `BUILDS_TRIGGER_FAILED` from `triggerBuild`. The other returned `pending` throughout polling, with sleep replaced to finish promptly. Both rejected with the expected code, but each reported `deleted: 1, restored: 0`. Both assertions requiring restoration failed. Temporary tests and their fixture directories were deleted.

Contract: plan D10 keeps occupied-zone rollback and adds the source-build attach slot. The documented go-live invariant promises restoration when attach fails. The current tests exercise only successful EmDash go-live and omit these new failure paths.

Repair: ensure failures in the new attach operation restore deleted records. Add meaningful trigger-failure and poll-timeout tests that assert the original DNS records are recreated.

### F2: exportToFile replaces the SQL export with console output

Fix, high priority. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:56` and `:136`.

Wrangler owns the file named by `d1 export --output`. After Wrangler finishes, `spawnOnce` unconditionally writes its stdout to that same file. Remote stdout also contains the presigned download URL, so the resulting backup is console text rather than SQL and can carry the URL the wrapper was meant to discard. The current test supplies invented SQL on stdout and never models Wrangler writing the file.

Verification: used the installed project-local Wrangler 4.143.1 from `.temp/edd-live/project/node_modules`, with an isolated temporary project and local D1 only. Created a table and row, exported directly with `--local --output native.sql`, then exported through the real `exportToFile` to `wrapped.sql`. Result: `native_contains_table: true`, `native_contains_row: true`, `wrapped_contains_table: false`, `wrapped_contains_console_output: true`. Invocation stdout remained the required placeholder. Temporary script, database and project were deleted.

Installed CLI source at `wrangler-dist/cli.js:231423` writes the local SQL file. Its remote path at `:231472` writes downloaded SQL and separately logs the signed URL. This matches the [official D1 command contract](https://developers.cloudflare.com/workers/wrangler/commands/d1/).

Contract: brief AC4 and the exported backup interface promise discarded export logs. The backup is unusable even though the method reports success. Plan D7's assumption that stdout holds the export conflicts with the actual CLI and must yield to the working contract.

Repair: preserve the CLI-produced SQL file and discard console output from records. Replace the stdout-only fixture with an executable or real local export check that proves the SQL survives and console output does not replace it.

### F3: D1 and KV lists ignore pagination and break allocation/read-back

Fix, medium priority. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:249` and `:272`, consumed by `deploy-core.ts:1684` and `:1708`.

Both methods issue one GET without pagination parameters and return only `response.result`. A persisted resource on a later page appears missing. Allocation can attempt to recreate its name, or create a resource and then fail to find it during read-back. The preflight D1 count is also only the first page count.

Verification: temporary tests called the real REST client against a fetch fixture with ten resources on page one, the target resource on page two, and `result_info` declaring eleven total resources. Both D1 and KV made one request and returned no target. Both assertions requiring the target failed. The temporary tests were removed.

The [D1 list API](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/list/) and [KV namespace list API](https://developers.cloudflare.com/api/resources/kv/subresources/namespaces/methods/list/) explicitly paginate their results.

Contract: AC5 requires resource read-backs, and D9 plus the restart boundaries require reuse of persisted IDs. Paid accounts are not limited to a single response page. Existing tests cover only single-page results.

Repair: return the complete resource list or use a targeted lookup that reliably resolves the requested ID/name. Cover resources outside the first page and rerun reuse.

### F4: Deploy manifests break live hook validation and the required self-test

Fix, high priority. `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md:42`, `subroutines/prep/resolve-deploy-target.md:40`, `subroutines/validation/preflight.md:40`, and `SKILL.md:140`.

The three new placement descriptions are unquoted YAML plain scalars containing `mode: smart`. Their frontmatter cannot parse. Canonical static deploy handoffs are consequently rejected before the deploy script runs. In addition, the new `type: object` input is absent from the existing reviewed object-input catalogue, which causes a separate required check failure. Keep the intended structured placement contract when resolving that check.

Verification: `bun run hooks:selftest` returned exit 1, **1966 pass, 8 fail**. Isolated existing tests in `validate-handoff-schema.test.ts` reproduced all eight failures. Canonical deploy handoff errors report `subroutine-outputs-written-unparseable` and YAML `bad indentation of a mapping entry (41:52)`. The object-input test reports `dev-cf-workers-deploy:emdash_placement` as unlisted. Seven failures share the malformed-frontmatter cause, including blueprint deployment-prep and ordinary static handoffs. These are functional YAML and handoff checks, not prose wording checks.

Contract: `checks.selftest` is blocking. D2 requires the four manifests to remain usable and in sync, while AC1 preserves the default static flow. The report omitted this check and its assertion that no checks are blocked is incorrect.

Repair: make all three frontmatters parseable and reconcile the placement input with the real manifest check. Run the required self-test, including canonical static and EmDash dispatch.

### F5: Unqualified durability documentation describes the wrong EmDash go-live behavior

Fix, medium priority. `.claude/skills/dev-cf-workers-deploy/SKILL.md:257` and `kit/quickref.md:109`.

Both still promise that `config_declared` deploys a temporary config and writes durable `wrangler.jsonc` only after attachment succeeds. The new EmDash path writes durable `wrangler.jsonc`, commits it and pushes it before triggering/polling the Build. A failure therefore leaves the canonical-domain config saved and possibly pushed. The quickref's profile qualifier applies to its action bullets, while this later durability paragraph remains unconditional. Its artifact-authority paragraph at line 107 also still requires the static finalizer without an EmDash exception.

Verification: traced `attachEmdashGoLiveConfig` and opened both affected documentation pages plus the unchanged go-live subroutine. The F1 failure probes also execute the pre-build durable write.

Contract: plan D14 and Docs affected require profile qualifiers that leave no stale static-only claim. The check-issue documentation rule treats an incorrect behavior claim as a Fix.

Repair: scope the temporary-config guarantee to static and describe the actual EmDash source-build deployment and failure state. Qualify the remaining static artifact-authority paragraph. Documentation edits remain owned by A.

## Verification and coverage

Read plan, design, brief, implementation report, ponytail guidance, grounding index, skill area, changed docs and the affected unchanged go-live page before reaching the verdict. Reviewed the whole 51-file implementation diff, both test files, schemas, contracts, runner, REST changes, adapter fixtures and archived live evidence. No AREA.md is changed, so no changed-area path inventory is required. Grounding index pointers remain valid.

Archived bring-up evidence confirms Workers Paid, Images Paid, Wrangler 4.143.1, five entry-proof bindings, both OAuth secret names, preview deletion, first Build success and HTTP 200 in 25.84 seconds. Go-live evidence records the canonical EMDASH_SITE_URL and domain HTTP 200. These successful runs do not exercise F1-F4. No live resources were created or altered during this review.

Credited the report's existing parity, contracts, skill scan and skills:typecheck evidence without repeating passing checks. The report records 209 passing deploy tests and one failure reproduced on the base; that pre-existing build fixture issue is not charged to this leaf. Reran selftest because its required evidence was missing. Used targeted probes for the specific new correctness concerns. `git diff --check` reports trailing whitespace only in the recorded real dry-run stdout fixture, which is not a blocking configured check.

No tests mock the reviewed runner or deployment functions. The failing export fixture does, however, model the external CLI incorrectly as described in F2. Temporary review helpers were removed. Reusable lesson recorded in the registered checkout's learnings for the operator to commit.

Requested next phase: `check.fix`, implement-issue slot A. Actual phase result is supplied by `akrogon phase` after this review is saved.


## Repair round 1 re-check B

Verdict: **fix**.
Prior reviewed head / repair base: `3154a25d3819075ffddd3e4ce7e2506d87125773`.
Reviewed repair head: `15a379736185dfb2ee101521cfce04d2df8516a5`.

Reviewed only the two repair commits and their 13-file diff, plus the repair report and the earlier findings. No peer review read, no code edits, no external mutation. No AREA.md changed.

### Earlier findings

- F1 resolved. The rollback predicate now includes `BUILDS_TRIGGER_FAILED` and `BUILD_POLL_FAILED`. Both new tests call real go-live and assert that the deleted occupied DNS record is recreated. Both passed.
- F2 resolved for the original file-corruption defect. The runner no longer writes stdout into the CLI-owned output file. The replacement executable-shim test writes SQL to the output file while emitting distinct console text, then proves SQL preservation and placeholder-only invocation records. It passed, along with missing-output and dry-run cases. The new file-existence check introduces F6 below.
- F3 remains open. Page-two behavior is fixed and its test passes, but the repair silently truncates larger lists at 50 pages as detailed below.
- F4 resolved. All three frontmatters now parse, and the four legitimate structured placement inputs are catalogued. The 15 targeted existing hook tests passed, including canonical static handoffs and blueprint output declarations. The repair report supplies full `hooks:selftest` evidence: 1974 pass, 0 fail.
- F5 resolved. The durability paragraphs now explicitly describe the EmDash exception and its saved/pushed failure state, and the quickref declares the EmDash finalizer exception. These descriptions agree with the reviewed code.

### F3 repair defect: silent truncation after 5,000 resources

Fix, medium priority. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:148`.

The new helper requests 100 items per page, stops after page 50, and returns the partial list as success even when page 50 is full. This newly introduced ceiling still hides valid persisted D1 resources, which makes allocation try to create an existing name and makes the recorded account count incorrect.

Verification: a temporary test used the real REST client with 50 full pages and the persisted D1 on page 51. Result: `requests: 50`, `returned: 5000`, `target_on_page_51_found: false`. The assertion requiring the target failed. The fixture describes 5,001 resources, within the documented [Workers Paid D1 limit of 50,000 databases per account](https://developers.cloudflare.com/d1/platform/limits/). The added regression test covers only page two and does not test this new ceiling. The repair provides no account-size contract that makes truncation valid.

Contract: original F3, AC5 read-back, D9 rerun reuse, and the check-issue requirement to test any group-size-dependent check at its declared target. Repair by completing pagination or using a reliable targeted identity lookup. A successful list must not silently omit later resources. Cover the page-51 boundary.

### F6: new export check resolves relative paths from the wrong directory

Fix, medium priority, introduced by repair. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:135`.

Wrangler runs with `cwd: projectRoot`, but the added `existsSync(outputPath)` runs in the agent's current directory. For `exportToFile([..."--output", "export.sql"], "export.sql")`, Wrangler creates `projectRoot/export.sql`, then the wrapper throws `EMDASH_RESOURCE_CREATE_FAILED` claiming the file is missing. The exported interface imposes no absolute-path requirement.

Verification: a temporary test ran an executable shim through the real runner in an isolated project. The shim wrote valid SQL to relative `export.sql` and exited successfully. Result: `project_sql_exists: true`, `error_code: EMDASH_RESOURCE_CREATE_FAILED`. The assertion requiring success failed. The committed preservation test uses an absolute path and misses this permitted input.

Contract: AC4's runnable export interface and the shared runner's project-root cwd. Repair by resolving the output check against the same project cwd as the subprocess, and add a relative-output test alongside the absolute-output case.

### Verification

- Targeted repaired deploy/profile tests: **11 pass, 0 fail**, covering DNS restoration, export preservation/missing-output/dry-run, page-two lists, and added prep validation.
- Targeted existing hook tests: **15 pass, 0 fail**. These reproduce the previously failing handoff/frontmatter paths after repair.
- Specific new-boundary probes: **2 fail**, one for F3's page cap and one for F6's relative output. Both temporary test files were removed. The relative-export temporary project was removed.
- Credited the repair report's full suite, skills:typecheck, parity, contracts, scan, schema-bump and selftest results without repeating passing gates. The already established pre-existing consumer-build test failure remains outside this leaf.

No additional live rerun was needed to establish these two deterministic repair defects. The prior CLI-export lesson history was extended with the new subprocess-cwd evidence. Code worktree remains clean.

Requested next phase: `check.fix`, implement-issue slot A.


## Repair round 2 re-check B

Verdict: **ready**.
Prior reviewed head / repair base: `15a379736185dfb2ee101521cfce04d2df8516a5`.
Reviewed repair head: `8aafd0a04e51f9975420a38a67899bdcd97aba31`.

Reviewed only the three-file repair diff and the round-2 report. No code changes, peer contact or external mutation.

- F3 resolved. Pagination now continues until a short page instead of returning partial results at page 50. The new boundary test calls the real client for D1, KV and subscriptions, verifies 51 requests, and finds the 5,001st resource. Both pagination tests passed.
- F6 resolved. The output existence check resolves against the same project root used as Wrangler's cwd. The new executable-shim test writes SQL to relative export.sql and proves successful return, intact SQL, and placeholder-only records. Absolute-output, missing-output and dry-run cases also passed.
- F1, F2, F4 and F5 remain resolved by the prior repair. Their relevant code and documents are unchanged in this repair.

No new defects or nits found. No documented behavior or index pointers changed. No AREA.md changed.

Verification: `bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts -t 'exportToFile|paginated lists'` returned **6 pass, 0 fail**, with 354 assertions. `git diff --check 15a379736185dfb2ee101521cfce04d2df8516a5..HEAD` passed. Worktree remains clean.

Credited the round-2 report's full deploy-suite result (219 pass plus the already established pre-existing consumer-build failure), skills:typecheck exit 0, passing parity/contracts and hooks:selftest (1974 pass, 0 fail). Passing gates were not repeated. The deterministic client and executable-runner checks cover the repaired behavior without a live resource mutation. No temporary review helpers were created and no additional reusable lesson was found.

All B findings are closed. Requested next phase: merge, merge-issue slot B.


## Merge verification B

Prior reviewed head: `8aafd0a04e51f9975420a38a67899bdcd97aba31`.
Old base: `37ca7c8d231cb6d030451097d692de0b79b553c5`.
Rebase target and refreshed AKROGON_BASE: `42b90cbc0d29ac8016b1da489b5cbfb031b229f2`.
Rebased head: `384c2599f50283875587ec62d9128e34dddadc17`.

Fetched origin and rebased onto origin/main without conflicts. All 20 commits are patch-equal in range-diff. No outstanding code changes. No advisory commands are configured.

- `checks.parity`: `bun run hooks:parity` → exit 0, 0.86 seconds.

```text
 17 pass
 0 fail
 17 expect() calls
Ran 17 tests across 1 file. [853.00ms]
```

- `checks.contracts`: `bun run contracts:verify` → exit 0, 0.15 seconds.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
```

- `checks.test`: `bun run hooks:parity && bun run contracts:verify` → exit 0, 1.03 seconds.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
```

- `checks.test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` → exit 0, 1.01 seconds.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
```

- `checks.selftest`: `bun run hooks:selftest` → exit 0, 84.80 seconds.

```text
(pass) handoff-schema-subroutine-contracts > handoff-schema-skipped-phases > a declared-path input whose value does not match the template still fails [0.25ms]
(pass) handoff-schema-subroutine-contracts > wireframe-default-route-parity > missing ia_path still fails [0.97ms]
(pass) validate-handoff-schema-invariants > declaration then propagation passes [1.21ms]
(pass) validate-handoff-schema-invariants > canonical in-workspace path ref passes [0.26ms]
 1974 pass
 0 fail
 11194 expect() calls
Ran 1974 tests across 127 files. [84.78s]
```


Push confirmed: `git push origin HEAD:main` returned exit 0 and advanced origin/main from `42b90cbc0d29ac8016b1da489b5cbfb031b229f2` to `384c2599f50283875587ec62d9128e34dddadc17`. All configured merge checks passed on that unchanged head.
