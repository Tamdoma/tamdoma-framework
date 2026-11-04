# Review B: ranking-label

Date: 2026-11-03
Phase: check.review, initial independent review
Base: 09e80803763418b4852c06ad7fbd353df3fb4a66
Reviewed head: f3ad7b6d3dcdba8684da10abab65c50688094f62
Verdict: ready

## Findings

No Fixes, Nits, or operator actions. Reviewed the whole five-file diff against the brief, design, plan, implementation report, and live consumers. No code changes or commits made during review.

## Criteria and contracts

- C1: `loadProvidersDossier` validates every active geography before returning. A missing custom label throws `PROVIDERS_SCHEMA_INVALID` with the supplied dossier path, `target_city`, criterion, and label requirement. `prepare-briefs.ts:715` loads before its write work. The new loader cases cover both geography positions; the prep case checks absent briefs, manifest, assignments, handoffs, and an unchanged ledger. The recorded pre-fix run fails these four assertions for the intended missing behavior, then they pass on the reviewed head.
- C2: A supplied label is trimmed and retained. The custom-criterion loader and prep cases prove it reaches every brief's `provider_context`. Existing methodology cases exercise stored-label acceptance, raw-key rejection, and prose requirements. The unchanged consumers `sourcedProperNouns` and `runReviewPageChecks` read the result of `parseRanking`; its custom-label backstop also prevents raw-key derivation from baked briefs.
- C3: Both Google derivations retain their fixed names through parsing and dossier loading. The whole skill suite includes prep AC3.3 and verify-network criterion-label 4/5. The deliberate Google-name and trim violations were read back and make their existing assertions red.

The schema remains optional-label as excluded by design. Provider order, rank math, builder behavior, and printed bodies are unchanged. The only product changes since the test commit are in `content-weaver-contract.ts`; no planned tests, helpers, fixtures, or runner settings were subsequently changed or disabled.

## Verification evidence

All paths below are relative to this leaf's `implementation/`. Cited logs were read with `akrogon log`.

- E1: `check crit-tests-red2: 1 check-crit-tests-red2-1793663299566-62532.log` proves the raw-key return and successful prep on the pre-fix product. The failing cases are the parser halt, both loader geography positions, and halt-before-writes prep.
- E2: `check crit-proofs: 0 check-crit-proofs-1793663340108-64129.log`: 207 tests pass across the four changed test files. This consolidates T1–T4 using the same `bun test --isolate` runner, files, and cases, with no filtering. It changes no proof semantics and is not a correction of a wrong proof command.
- E3: `check satellite-content-regression: 0 check-satellite-content-regression-1793663356568-64446.log`: 569 tests pass across 34 files. This is the planned C3 whole-skill invocation with the same isolation and scope.
- E4: `check cheap: 0 check-cheap-1793663378899-67657.log` is the configured required check. Review ran `akrogon verify`, which reused receipt `534b3c54-dc0c-4891-af9e-fa198dd0d241` for tree `15cd174f61078c01887fe181a90d6f149951a4c1`. No new code or missing proof justified repeating the suites.
- E5: `check-probe-trim-violation-1793663197872-55471.log` fails the stored-label trim case. `check-probe-google-derivation-violation-1793663236338-57306.log` fails Google-name assertions at parsing, load, prep, assembly, and verify boundaries. These are deliberate plan-time violations, not unresolved check failures.
- E6: `check review-b-context: 0 check-review-b-context-1793663409059-95505.log` records the clean worktree, reviewed commits, diff scope, and trailers. `check review-b-evidence: 0 check-review-b-evidence-1793663441125-98631.log` confirms the test files did not change after their committed proof cases and records the live writer/builder instructions.

## Test-Change trailers

Commit `d0334387b7f7019dd62ea27afc550521e5bc5998` contains the following trailers. All four paths match `src/test-files.ts` in the installed command's registered source. The product commit changes no test paths.

- TC1: `Test-Change: .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts leaf criterion 1/2: new halt and stored-label cases; parseRanking case now expects the halt the design specifies`
  Accepted: brief C1 and design Q1 expressly remove the old raw-key result. Added loader cases preserve Google compatibility and verify custom-label acceptance.
- TC2: `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts leaf criterion 1/2: new prep halt-before-writes and stored-label-propagation cases`
  Accepted: new boundary cases for C1 and C2, with no old assertion removed.
- TC3: `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts geography criterion switched to google_rating because a label-less custom criterion is illegal post-change`
  Accepted: design Q1 makes the prior `rating` fixture invalid. The author-name allowlist assertions remain intact and use the permitted Google derivation.
- TC4: `Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts pre-fix brief geography gains a stored label because a label-less custom criterion is illegal post-change`
  Accepted: design Q1 requires a stored label for this custom criterion. The test still exercises a baked allowlist without fact names and proves the fact person plus ranking label assemble. Google derivation remains covered by the existing label-less assembly case and parser/loader cases.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the affected skill's startup contract, top-N/comparison writer instructions, and the provider builder instructions. No documented behavior changed: writers already name `ranking.label`, and operator rankings already require a nonblank label. The removed raw-key fallback was undocumented. No `AREA.md` changes or lesson removals occur in this diff, and no reusable Nit remains to record.

## Merge attempt cb685b0c-20d4-4afc-93e2-3a6cd83b2e75

Rebase target: 09e80803763418b4852c06ad7fbd353df3fb4a66.
Prior reviewed head, applied top, and tested head: f3ad7b6d3dcdba8684da10abab65c50688094f62.
The command's applied rebase changed no commits. Worktree clean. No fetch, rebase, or repair performed by B.

M1: Land verify run `3b77abda-61cb-4604-88ab-2321b45a1f86` completed red. Its configured command was exactly `bun run framework:verify`, exit 1, log `implementation/check-verify-1793663776589-101708.log`, read with `akrogon log`. The failing nested command is `test:remote-image`: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`.

Failing excerpt:

```text
test:remote-image | [FAIL] no network attempts during build: GET /; GET /
test:remote-image | remote-image: 1 assertion(s) failed
test:remote-image | Exited with code 1
```

The separate `CONNECT cdn.shopify.com:443` failure in that log belongs to the deliberate negative control, which reports `remote-image proxy control: attempted fetch rejected`. It is not the failing ordinary build. The ordinary build's HTML checks pass but its local recording proxy receives two `GET /` requests. The runner copies the Astro fixture and builds under proxy environment variables; neither it nor that fixture imports the changed content-ranking contract. The five-file leaf diff touches no renderer, proxy, fixture-install helper, package, or lockfile. There is no plausible cause in this leaf's diff. All 569 content-skill tests pass in the same merge run.

Evidence: `check merge-b-context: 0 implementation/check-merge-b-context-1793663794704-312501.log` records the unchanged top and target. `check merge-b-red-record: 1 implementation/check-merge-b-red-record-1793663805846-313446.log` captures the completed verify receipt and command before a subsequent unrelated missing-file read. `check merge-b-proxy-trace: 1 implementation/check-merge-b-proxy-trace-1793663823123-315655.log` captures both proxy runners before a subsequent missing README read. Those inspection-command exits are not test results.

Following Shared endings, B started the single unchanged-head retry with `akrogon verify --attempt cb685b0c-20d4-4afc-93e2-3a6cd83b2e75`, run `a4f32ea6-1383-4deb-a201-c075973ebc17`. Its outcome is recorded below when complete.

M2: The unchanged-head retry completed green, exit 0: `verify verify: 0 implementation/check-verify-1793664099746-315495.log`; `verify merge f3ad7b6d3dcdba8684da10abab65c50688094f62: green`. The log was read back with `akrogon log`: the ordinary remote-image build reports `[PASS] no network attempts during build` and `remote-image: all assertions passed`. The negative proxy control still reports its expected rejection. All 569 content tests also pass. M1 is therefore **inconsistent**, with both complete logs retained. No known-red comparison or base-red filing is warranted, and no product repair was made.

M3: `akrogon phase ranking-label merged --slot B --check --attempt cb685b0c-20d4-4afc-93e2-3a6cd83b2e75` returned `ok` (exit 0). Completion context gathered from `sameness-contracts/ISSUE.md` and all four leaf briefs, recorded by `check merge-b-completion-briefs: 0 implementation/check-merge-b-completion-briefs-1793663837218-326166.log`. The tested head remains f3ad7b6d3dcdba8684da10abab65c50688094f62 with a clean worktree.
