# Review B: repair-brief-projection

Date: 2026-11-08. Phase: initial check.review. Verdict: **ready**.

Base: `654ed8b6a2d920d8d03204aa5ca57e1d715e2786`.
Reviewed head: `9b79ac3695544d5544bd6db3e5a2387c1eadb225`.
Reviewed tree: `9c718c34a0e00e1e67e2f5b829d6d1f44d36407e`.

## Findings

No Fixes or Nits. No operator actions.

Reviewed the whole five-file diff against the brief, design, plan and implementation report. Both producers use the shared fresh-object projection. Repair composition replaces stale copied links, supplies synthesized page links and projects the full persona identity to the schema fields. Final page payloads are validated inside the existing halt-catching block. All composition finishes before the first repair write, and a halt removes control outputs and returns before dispatch.

Display and chrome contexts return before the shared page path. Choice envelopes remain outside page-schema validation. The normal choice slug is generated from cycle and idea IDs, independently of planned page slugs. No schema or allocator contract was weakened.

Flow evidence, read back with `akrogon log`:
`check review-b-flow: 0 implementation/check-review-b-flow-1794149028707-2385002.log`.
Allocator output and consumer-contract evidence:
`check review-b-final-contracts: 0 implementation/check-review-b-final-contracts-1794149097117-2435026.log`.

## Verification

Read the retained logs with `akrogon log`, including the pre-fix failures. The report's commands match the plan's runner, patterns and cases. No planned tests, assertions or runner configuration were removed, skipped or disabled by the diff. The final two-suite run follows the last test correction and covers all added cases. No proof-command correction was needed.

| Criterion | Evidence | Outcome |
|---|---|---|
| C1 | `check c1-topn-repair-assembles: 0 implementation/check-c1-topn-repair-assembles-1794148948754-2323377.log` | Copied and synthesized emitted specs reach real assembly, retain refreshed cycle ideas and produce the body link. |
| C2 | `check c2-non-topn-projection: 0 implementation/check-c2-non-topn-projection-1794148949330-2323792.log` | Non-top-N body projection and removal of absent/footer stale copies pass. |
| C3 | `check c3-bases-schema: 0 implementation/check-c3-bases-schema-1794148949951-2324214.log` | Emitted page bases pass the schema, including a full-identity synthesized base. |
| C4 | `check c4-invalid-brief-halts: 0 implementation/check-c4-invalid-brief-halts-1794148934307-2315066.log` | Named code, site, slug, path and schema error are checked. Neither repair brief nor control envelope is written, and log outcome is FAILED. |
| C5 | `check c5-prep-projection: 0 implementation/check-c5-prep-projection-1794148950959-2324995.log` and `check c5-prep-invalid-halt: 0 implementation/check-c5-prep-invalid-halt-1794148950439-2324631.log` | Prep preserves existing projection and rejects an invalid composed brief before writing it. |

Regression evidence: `check suites: 0 implementation/check-suites-1794148956575-2326647.log`, **201 pass, 0 fail**, 3207 assertions across both touched suites.

Pre-fix C1 demonstrably fails because `body_link_planning` leaks into the brief:
`check c1-topn-repair-assembles: 1 implementation/check-c1-topn-repair-assembles-1794148416128-2015130.log`.
Pre-fix C4 exits 0 and dispatches two repairs instead of halting:
`check c4-invalid-brief-halts: 1 implementation/check-c4-invalid-brief-halts-1794148417225-2015970.log`.
These fail-before/pass-after runs catch the original product defects. C5 protects an existing guard, so its pre-fix green result is expected.

Ran `akrogon verify`: exit 0, reused receipt `41729c52-8a1e-4193-9c68-f05d2e5c830b` for the exact reviewed tree. The receipt identifies the reviewed SHA, base and configured `bun run framework:verify:cheap` command. Its retained cheap log was read with `akrogon log`. No redundant suite rerun was needed.

## Test-Change trailers

Trailers listed from base..HEAD, using the installed `src/test-files.ts` path rule:

- T1, `77e34ed6e2`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts new repair-brief-projection cases per brief criteria 1-4 and design fork repair-projection 1a (four-field projection, stale-copy removal, synthesized-base schema pass, invalid-brief halt)`.
- T2, `77e34ed6e2`: `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts new prep schema-refusal case per brief criterion 5 (producer rejects a composed brief the page schema refuses)`.
- T3, `9b79ac3695`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts expectation corrected per real signature .claude/hooks/infrastructure/log-facts.ts parseLogFacts(content, context | null) returning LogFacts.outcome (case's own call passed one arg and read non-existent .result)`.

T1 and T2 add criterion coverage and preserve previous assertions. T3 matches the actual `parseLogFacts` signature and returned `outcome` field at `.claude/hooks/infrastructure/log-facts.ts:368`, preserving the FAILED outcome assertion. All are accepted. History evidence, read back: `check review-b-state: 0 implementation/check-review-b-state-1794149013439-2376019.log`.

## Documentation and operations

Opened `docs/reference-index.md`, the skill entry point, `subroutines/phases/verify.md`, `targeted/repair-links.md` and `units/dilutor-choice.md`. No documented behavior changed: the producer now enforces the existing writer payload and halt contracts. No AREA.md changed and no lesson removal occurred.

No covered live or paid operation was launched. The recorded criterion checks use local fixture invocations, with no grant count to consume. No reusable Nit remains to record. No product files were edited or committed during review.

## Merge B, 2026-11-08

Attempt: `91bc3757-8de6-4b38-820e-818b1e42db0f`, solo.
Prior reviewed base: `654ed8b6a2d920d8d03204aa5ca57e1d715e2786`.
Prior reviewed head: `9b79ac3695544d5544bd6db3e5a2387c1eadb225`.
Fetched rebase target: `origin/main`, `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`.
Resolved head: `da9092d74c68b304232f199ec2a0f317a70ab1f8`.

The worktree was clean before rebasing. One conflict in verify-network.ts joined main's new withdrawn-link halt to this leaf's moved composition block. Kept the withdrawn-link halt inside the try, followed by repair composition and schema validation, with the single catch after both. No test expectations changed.

Rebase evidence: `check merge-b-rebase: 1 implementation/check-merge-b-rebase-1794149554865-2909728.log`, followed by `check merge-b-rebase-continue: 0 implementation/check-merge-b-rebase-continue-1794149570441-2918618.log`.

Ran `git range-diff 654ed8b6a2d920d8d03204aa5ca57e1d715e2786..9b79ac3695544d5544bd6db3e5a2387c1eadb225 03d6c3fa786c6e6f1c74d55c8e237c420a9f913a..da9092d74c68b304232f199ec2a0f317a70ab1f8`. Three commits are unchanged. The product commit differs only in its surrounding main context at the conflict resolution. The retained range-diff also records the resolved control flow, clean worktree and passing diff whitespace check: `check merge-b-range-diff: 0 implementation/check-merge-b-range-diff-1794149582229-2925396.log`.

Retired-lesson re-removal returned `none`: `check merge-b-lessons: 0 implementation/check-merge-b-lessons-1794149581933-2925245.log`.

First merge verification: `akrogon verify --attempt 91bc3757-8de6-4b38-820e-818b1e42db0f` returned 1 on resolved head `da9092d74c68b304232f199ec2a0f317a70ab1f8`, target `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`. Receipt/run: `ddf47001-a9d8-4c68-a0a6-97d47583551b`. Evidence: `verify verify: 1 implementation/check-verify-1794149953907-2937315.log`, read with `akrogon log`.

The full command failed in `test:homepage-design`: `design-prep attempt identities > a DONE plan-1 log raises the generation and legacy DONE site logs get cycle+revision ids pretool accepts`, design-prep.test.ts:999, timed out after 5000ms. Output reports Expected: 0, Received: 1, 190 pass / 1 fail. The satellite-content lane passed 776 tests, including this leaf's cases and main's withdrawn-link cases. The leaf changes only the five reviewed content files, with no homepage-design runner or fixture change and no plausible cause for that timeout. Taking the prescribed one unchanged-head full verification retry. No live or paid proof operation is required.

### Red merge handoff

The unchanged-head retry of `akrogon verify --attempt 91bc3757-8de6-4b38-820e-818b1e42db0f` also returned 1. Run `8e99a1d6-2c60-4426-aa3d-0cc3b0e1ad99`, head `da9092d74c68b304232f199ec2a0f317a70ab1f8`, target/base `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`. Configured failing command, exactly invoked: `bun run framework:verify`.

Evidence: `verify verify: 1 implementation/check-verify-1794150349120-3359012.log`, read with `akrogon log`. The earlier homepage-design case passed this time in 1226ms, and that suite finished 191 pass / 0 fail. Satellite-content again finished 776 pass / 0 fail. The retry instead failed `test:remote-image`:

```text
test:remote-image | [FAIL] no network attempts during build: GET /; GET /
test:remote-image | remote-image: 1 assertion(s) failed
test:remote-image | Exited with code 1
```

Narrow reproducing command for A: `bun run test:remote-image`, whose current package command is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. Run through `akrogon run-check`, preserving its exit. A must reproduce and resolve this red, then record the rejected and rerun base/head and green evidence under the merge-red check.fix rules. No remote-image, homepage-design, fixture or runner file is touched by this leaf.

Ran `akrogon verify --attempt 91bc3757-8de6-4b38-820e-818b1e42db0f --known-red`: exit 1, `verify known-red da9092d74c68b304232f199ec2a0f317a70ab1f8: fail`. It reused the completed red head and skipped a new base run because base `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a` already has whole-green merge run `f7382995-472b-4152-8f40-96fb74a9220d` for the identical `bun run framework:verify` command. Read both head and base logs. The base log is available through `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/withdrawn-dilutor-swaps/withdrawn-link-halt/implementation/check-verify-1794149511502-2467786.log`, even after its owner moved. The base's expected negative control prints a CONNECT refusal, but has no extra `GET /; GET /` refusal and returns 0. Both logs ran real remote-image checks. The known-red failure judgment is correct, and no passing base-red exemption or filing applies. Receipt evidence, read back: `check merge-b-known-red-records: 0 implementation/check-merge-b-known-red-records-1794150384178-3798600.log`.

The prescribed retry and known-red disposition are exhausted. Handing the red merge to A through check.fix. No push, merge completion or broadcast occurred.

## B re-check after check.fix, 2026-11-08

Verdict: **ready**. No new Fixes, Nits or operator actions.
Prior merge-reviewed head and current head: `da9092d74c68b304232f199ec2a0f317a70ab1f8`.
Current base: `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`.
Current tree: `d2b175837f868f6c507d9fd6b9409d56aa810b6b`.

Read the current brief, design, plan and implementation report. A added no commits or code changes, and `git diff --exit-code da9092d74c68b304232f199ec2a0f317a70ab1f8..HEAD` is empty. Independently computed `git range-diff 654ed8b6a2d920d8d03204aa5ca57e1d715e2786..9b79ac3695544d5544bd6db3e5a2387c1eadb225 03d6c3fa786c6e6f1c74d55c8e237c420a9f913a..da9092d74c68b304232f199ec2a0f317a70ab1f8`. It confirms only the previously recorded rebase context change to the product commit. Checked the resolved flow again: main's withdrawn-link halt precedes composition, both remain inside the try, and schema validation precedes all repair writes. Evidence, read back: `check recheck-b-range-diff: 0 implementation/check-recheck-b-range-diff-1794150604733-3937382.log`.

The report records the rejected full command and failing output, rejected base/head, exact narrow reproducing command, and two green reruns with their unchanged base/head. Read both rerun logs:

- `check checkfix-remote-image: 0 implementation/check-checkfix-remote-image-1794150466410-3845567.log`.
- `check checkfix-remote-image2: 0 implementation/check-checkfix-remote-image2-1794150485316-3855536.log`.

Both ran `bun run test:remote-image`, preserving the proxy control and real build assertions. The recorded timing rows confirm exit 0 for both. The expected CONNECT refusal comes from the negative control, whose source explicitly asserts its child exits 1 before the parent succeeds. The rejected extra `GET /; GET /` refusal did not recur. Accept the narrow command's **inconsistent** disposition. No product repair or proof-command correction was made, so neither a new red reproduction nor command-equivalence correction record is required. This closes the red-merge handoff for re-review, while a green full merge receipt is still required on the next merge turn.

Ran `akrogon verify`: exit 0, reusing current-tree leaf receipt `1768c8e9-848b-4227-8c8b-7bf22c921313`. Its configured `bun run framework:verify:cheap` result is 0, with `implementation/check-cheap-1794150562585-3892272.log` read through `akrogon log`. Receipt evidence, read back: `check recheck-b-receipt: 0 implementation/check-recheck-b-receipt-1794150644858-3964378.log`. Original criterion inputs are unchanged, and both prior full merge runs already passed the satellite-content tests on this exact head, so their criterion evidence remains current.

Listed and checked the current `03d6c3fa78..HEAD` Test-Change trailers in the range-diff log. T1 and T2 now belong to `c3f4c33b84`, T3 to `da9092d74c`; their exact text and cited sources match the accepted initial review. No new trailer or test change exists.

Reopened the verify phase contract. No documented behavior changed during check.fix. No AREA.md or lesson changes exist. No reusable Nit remains and no covered operation was launched. B edited only this review artifact.
