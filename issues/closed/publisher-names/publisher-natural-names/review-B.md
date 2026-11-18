# Review B: publisher-natural-names

Date: 2026-11-17. Phase: check.review. Verdict: **fix**.

Base: `7aa04d702ba1dedc95d59c649c7784e724982570`.
Reviewed head: `093dd864bc8165e48dac8548bbfee9477fb63c37`.

Reviewed the brief, design, plan, implementation report, six-file diff and affected contracts independently. No peer review was read. No code was edited or committed.

## Fixes

### F1: Preview misses capitalized error-page tokens

Location: `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:625`.

Realistic source: the discovery/finalize session captures a citation URL or targeted-search URL, then previews its capture. A source URL already used by the topic-facts fixture, `https://www.epa.gov/plumbing-note-site-1-1`, currently returns HTTP 404 with title `Page Not Found | US EPA`. An unauthenticated read of that actual response, passed through `buildCaptureRecord`, produced `error_page_tokens: []`. Case-insensitive matching on the same normalized text found `not found` and `page not found`.

Trace: `runCapture` preserves letter case through `normalizeCaptureText`, `readCaptures` reads that text unchanged, and the new preview filter compares it directly against lowercase `ERROR_PAGE_TOKENS`. The original consumer in `build-pools.ts:175` lowercases fetched titles before matching this same list.

Consequence today: preview omits error-page evidence that is present in a real captured response. The model receives an empty list for that source. Non-2xx refusal still works, so this finding does not claim an invalid fact was admitted. This breaks plan D3 and the new documented preview contract to print the error-page tokens found in capture text.

Boundary reproduction: copied the current topic-facts test to `$TMPDIR`, resolving its imports and fixture root to the worktree, and changed only its error-page example from `page not found` to `Page Not Found`. The existing preview assertion failed with `Expected to contain: "not found" / Received: []`, while the other eight cases passed. The temporary file was deleted after the run.

- `check review-b-token-case: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/publisher-names/publisher-natural-names/implementation/check-review-b-token-case-1794937343994-2225007.log`
- `check review-b-error-response: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/publisher-names/publisher-natural-names/implementation/check-review-b-error-response-1794937399880-2306079.log`

Both logs were read back with `akrogon log`. The dependency-using reproduction first ran the configured frozen install under the repository install lock. The response read used Bun fetch with a 15-second timeout and printed only URL, status, title, token matches and a public text prefix. It changed no external resource.

Repair: match error-page tokens without case sensitivity, preserving stored capture text, digests and excerpt matching. Add the real capitalized response case to the preview test and show red before and green after the fix.

## Verification and criteria

- Criterion 1: traced discovery `publisher` through `build-pools.ts`, `readPlanCitations`, citation-before-capture publisher resolution, prepared fact records, `page-brief.ts` and `unknownProperNoun`. The two test boundaries collectively prove publisher precedence, real-name inclusion, allowed copy and rejection of an invented name. The chain exists at base. The report explicitly states that previously frozen values remain until the next freeze.
- Criterion 2: short 2xx text supplies a fact, `chars` prints, absent excerpts halt `TOPIC_FACTS_EXCERPT_ABSENT` without writing facts, and non-2xx/PDF captures remain unusable. Removed `CAPTURE_MIN_CHARS` references were checked across consumers. The original floor assertion was a proxy expressly removed by the brief and design, with its retained protections covered separately.
- Read current-head proof logs via `akrogon log`: `check-impl-c2-topic-facts-1794937121739-2073435.log` has 9 pass / 0 fail, and `check-impl-c1-briefs-1794937122796-2073616.log` has 62 pass / 0 fail. These use the exact planned commands after the last test/helper changes.
- Read the deliberate-break logs for restoring the floor, removing token output, dropping the status/text clauses, dropping citation precedence and dropping the fact publisher map. Each fails the intended mechanical assertion. The later implementation runs prove the restored current code passes.
- Required verification receipt `7a0fa8e3-d90a-4875-a3b6-5a0dfac86eaa` records setup exit 0 and cheap exit 0 on the reviewed head and tree `cea17f4f6bb463b6b00294908f2178c2176bfc4d`. Its kept log is `implementation/check-cheap-1794937146159-2074234.log`, read through `akrogon log`. No configured runner, case or test was skipped, filtered or disabled in the diff. No proof-command correction was recorded or needed. Required checks were not rerun on an unchanged head.

The targeted review failure is caused by the new case-sensitive filter. It is not a baseline red or an inconsistent check.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the discovery citation instructions, the changed skill page and `finalize/topic-facts.md`. The floor documentation matches the new usable rule. The new token-output claim is affected by F1. No `AREA.md`, index, lesson or runner configuration is changed in this diff.

The report names the changed model-facing preview/capture inputs and correctly records no re-recording. There are no grants, paid operations, bounded launches or operator actions to audit. No reusable Nits remain.

## Test-Change trailers

Inspected every commit in `7aa04d702ba1dedc95d59c649c7784e724982570..HEAD` and the changed-file rule in akrogon's `src/test-files.ts`. Both changed existing test files match that rule. Commit `a405e36338a9d3bfb41722551a8546e6a8d9a5da` has these two trailers:

```text
Test-Change: .claude/skills/arch-discover-providers/test/topic-facts.test.ts replaces the floor-proxy C2 case with criterion cases (2xx short capture usable, chars printed, fact supply, excerpt-absent halt, error-page tokens in --preview, citation-before-capture publisher precedence); a broken usable rule still fails the new 404 case, the PDF case and the precedence case
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts adds the #635 fail-first case (stored 'Cleveland Clinic' publisher reaches the guide-01 allowlist, unknownProperNoun passes it and refuses 'Invented Health Group'); a dropped fact.publisher map still fails it
```

The first is supported by brief criterion 2 and design V10/D5 removing the floor proxy. The second adds criterion-1 coverage tied to #635 without changing old expectations. Both are accepted. F1 concerns the new token case's missing real-input coverage, not the authorized removal of the floor test.

## Disposition

Requested `check.repair` with verdict `fix` for F1. The phase command's aggregate result determines the actual destination.

## 2026-11-17 check.repair

Read both initial reviews. A F1 and B F1 name the same product defect. Both are repaired. No finding requires a change to the brief, design, test expectations, proof commands or model choices.

Previous head: `093dd864bc8165e48dac8548bbfee9477fb63c37`.
Repaired head: `66eb1fc09518bb2725ae3dfbc06a6c0e08008936`.

### F1 repair and commits

1. `abd51be48675408b78d0d3b28b25d95f6c0e17b4` commits one reproduction test at the existing preview boundary. It seeds the real EPA title `Page Not Found | US EPA` observed in the review response, expects both matching canonical tokens and restores the original capture in `finally`. The new assertion fails before the product repair. No existing expectation changes. The commit's `Test-Change` trailer cites F1 and the actual EPA response.
2. `66eb1fc09518bb2725ae3dfbc06a6c0e08008936` lowercases text only for token comparison. Stored capture text, hashes and excerpt verification remain unchanged. Searching `ERROR_PAGE_TOKENS` and `error_page_tokens` found only the preview matcher and the original build-pools matcher, which already lowercases its input. No additional instance requires repair.

### Evidence

- E1 Before repair: `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/publisher-names/publisher-natural-names/implementation/check-repair-b-f1-red-1794937556605-2370935.log`. The new case expected `['not found', 'page not found']` and received `[]`. Other cases: 9 pass.
- E2 After repair, planned C2 proof `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts`: `check repair-b-c2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/publisher-names/publisher-natural-names/implementation/check-repair-b-c2-green-1794937573634-2379724.log`. All 10 tests pass, including A's original planned cases and the reproduction.
- E3 Planned C1 proof `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: `check repair-b-c1-briefs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/publisher-names/publisher-natural-names/implementation/check-repair-b-c1-briefs-1794937588739-2383154.log`. All 62 tests pass on the repaired head. Rerun because topic-facts is part of the facts dependency surface.

All three runs first installed frozen dependencies under the configured install lock. All logs were read back with `akrogon log`. The red run is the expected reproduction of the leaf's defect, not a baseline or inconsistent failure. Both A-authored planned proofs pass on the repaired head. No paid call, external launch or re-recording was needed. This repair changes the named model-facing preview token evidence to include capitalized matches.

`git diff --check` passes. Repair diff: two files, 17 insertions and one deletion. Worktree is clean. No extra tests, helper files or documentation were added. The only test B wrote is the F1 reproduction.

### Remaining items

No Handed to A items or operator actions. B holds no reusable Nit to record: A N1 concerns a future top-level use with no present failure, and A N2 describes the whole-text scan explicitly required by plan D3. Neither expands this repair.

Ready for the merge move's configured verification on the committed head. Its result is recorded below after the command completes.

The first merge move refused the frozen `scripts/topic-facts.ts` change because it also required a `Test-Change` citation. Added that factual F1/source citation to the fix commit, amending `1f0c441028d810ed5c5bc4f116026d12166c485b` to `66eb1fc09518bb2725ae3dfbc06a6c0e08008936`. This was a commit-message-only amendment with an identical tree, so E2/E3 remain current. No code, test or proof input changed.

The transition then required a green leaf receipt before moving. Ran `akrogon verify` on the final committed head: **green**, receipt `e352a79b-5593-4d8c-b18c-c11dacbe886d`, tree `8c76f8c3e918fb191d7365055d1d8af449428800`, setup 0 and cheap 0. Kept output: `implementation/check-cheap-1794937671897-2407894.log`, read back through `akrogon log`. No `merge_checks` ran. All Fixes are resolved and both done-criteria proofs pass.

## 2026-11-17 merge: red handoff

Attempt: `e659517b-62e0-48a6-b540-621f6a1c08ad`.
Rebase target: `10f779e460dbc9a04eb805a68627de8c2f8f88d1`.
Prior reviewed/repaired head: `66eb1fc09518bb2725ae3dfbc06a6c0e08008936`.
Applied and tested top: `e8ba3d4cd99c3b7392a037bd1f0b69979798b8e2`.

The command already applied the rebase. Worktree is clean at that top. B did not fetch, rebase, edit code or commit during this merge pass.

Initial merge verification receipt `ab3765e5-17c6-4a30-a08f-36f4563d1110`: configured command `bun run framework:verify`, exit 1. Kept output `implementation/check-verify-1794942440076-321732.log`, read through `akrogon log`.

The sole failed test is `scroll-0 evidence is identical with and without card measurement`, at `.claude/skills/test-verify/test/storefront-evidence.test.ts:266`, in `test:meta-content-coverage`. Its `expect(b.images).toEqual(a.images)` differs because the responsive gallery image is loaded in one browser capture and unobserved in the other: `current_src` `/assets/gallery-640w.png` versus `/product`, `bytes` 7923 versus unavailable, and natural dimensions 360 versus 0. That runner completed normally with 72 pass / 1 fail, and the outer verify ended with its own exit 1, not a kill or timeout.

Causal judgment: none of the leaf's six changed files touches the capture CLI, browser measurements, storefront fixture, test or runner configuration. The reviewed diff changes fact capture usability, printed tokens, related instructions and publisher tests. There is no plausible path from those changes to this image-load timing mismatch. Under the lifecycle red-check rule, launched the one unchanged-head retry with `akrogon verify --attempt e659517b-62e0-48a6-b540-621f6a1c08ad`, run `1f1f022a-e8ad-40be-98cc-4273e4e4d088`. Its outcome remains pending.

The retry's storefront runner has completed: the previously failing `scroll-0` test passes, with 73 pass / 0 fail across its 10 files. Full merge verification remains pending. The variant-parity log's reduced-motion FAIL line belongs to its expected-negative fixture and is not a runner failure.

### Retry result: inconsistent initial check

The unchanged-head retry finished **green**: receipt `1f1f022a-e8ad-40be-98cc-4273e4e4d088`, `bun run framework:verify` exit 0, head `e8ba3d4cd99c3b7392a037bd1f0b69979798b8e2`. Kept output: `implementation/check-verify-1794943130464-684310.log`, read through `akrogon log`. The storefront comparison passes and its runner completes 73 pass / 0 fail. The publisher allowlist case also passes within the 925-test satellite-content run.

Disposition: initial receipt `ab3765e5-17c6-4a30-a08f-36f4563d1110` is **inconsistent**, not a known-red cover. Both logs and their causal judgment are recorded above. No baseline-red filing or known-red run applies to a green retry. No merge repair, expectation change or extra retry was made. Proceeding to `merged --check` using the same attempt.

`akrogon phase publisher-natural-names merged --slot B --check --attempt e659517b-62e0-48a6-b540-621f6a1c08ad` returned `ok`, recording the green tested top. Both leaf criteria also pass in the rebased merge run: the short capture/excerpt case and capitalized EPA case in provider-discovery, plus the publisher allowlist case in satellite-content. Gathered the completion owner's brief before the final command-owned push.
