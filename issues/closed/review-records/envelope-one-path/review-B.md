# Review B: envelope-one-path

Date: 2026-11-12. Phase: check.review, initial blind review.
Base: `bb97317f0bdf854e729791e32a1372ae38f395ed`.
Reviewed head: `e6c25ecebad0f15e95d42584b66682719f6ac0ea`.
Verdict: **nits**. No blocking Fixes. No operator actions.

## Scope and contract review

Read the brief, locked design, full plan, readiness, implementation report, check-issue references and all 20 changed files. Reviewed independently without reading or contacting the peer. Grounded through `docs/reference-index.md`, the skills/workflow area entries, the rendered-review subroutine, discard skill, shipped satellite-network-v2 blueprint and orchestrator repair lane. The plan's claim that the configured index does not exist is stale: the index exists and was used here.

The writer validates the handoff before deriving the network, removes the canonical envelope before comparison or review checks, writes through the exported helper, derives acceptance.review_record from it and stamps the full repairs array. All discovered executable callers use the one-argument signature. Replay review legs omit report_dir and keep inputs.network_id. The literal content-verify paths belong to another gate and remain in scope as unchanged behavior.

Traced advance-phase's receipt search and gate_handoff_id binding, batch-lane's receipt-directory membership and log refusal, approval's canonical parser and reviewed-build freshness, STATUS, discard and the captured-consumer ledger. Other gates' receipt candidates and gateRunDir remain unchanged. The blueprint uses the batch repair lane, so its direct-owner run-dir command needs no change. One rendered-envelope reader still bypasses the helper, recorded as N1 below.

The changed subroutine documents the one-argument command, inputs.network_id requirement and pre-/post-write failure distinction correctly. The unchanged discard step 4 still describes the actual deletion correctly, so its planned textual edit is unnecessary. No AREA.md or lesson-retirement change appears in the reviewed diff.

## Findings

### N1: update replay's re-entry reader still duplicates the canonical path

Location: `.claude/workflow/scripts/run-satellite-update-replay.ts:2230`.

Source/trace: the update replay's AC7 reject/re-entry scenario calls `updateRunToGate(ctx, 'c2re', { atPhase: 'review-prep' })`, then reads its rendered-review envelope with `path.join(paths.artifactRoot, '08-review', 'repairs.json')`. This is a real reader of the writer's envelope, unlike the other remaining literals used by content-verify or fixture writers.

Concern: the brief's single-owner requirement and the design's explicit instruction to convert replay envelope-read literals are not fully implemented. The file already imports reviewEnvelopePath and its review gate legs use it.

Why deferred: `reviewEnvelopePath(paths.artifactRoot)` returns exactly the same path today. This reader still reaches the written envelope, so no current misrouting, missing result or done-criterion failure is established. Under the Fix/Nit rule this is non-blocking. No extra test or issue is requested. Evidence that a supported replay source causes the reader and writer to resolve different paths, or another concrete present consequence, would promote it to a Fix.

Reusable judgment recorded, uncommitted, in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-11-12-canonical-path-consolidation-review.md`. No existing active lesson matched this cause and scope. This is a judgment lesson, so no seed is required.

## Verification evidence

Read kept output using `akrogon log`. The following names are relative to this leaf's `implementation/`; their check_end entries in `issues/timings.jsonl` confirm the recorded exit status.

| Proof | Kept log | Result |
|---|---|---|
| C1 canonical write | `check-c1-blueprint-write-1794489389524-2565938.log` | exit 0, named blueprint case passes |
| C1 phase close | `check-c1b-advance-close-1794489396118-2566602.log` | exit 0, canonical receipt close passes |
| C2 halted rerun | `check-c2-halt-no-envelope-1794489399263-2567726.log` | exit 0, stale envelope removed |
| C4 design count | `check-c4-stamp-design-1794489402298-2568356.log` | exit 0, final envelope count matches stamp |
| Full planned audit command | `check-audit-suite-1794489493890-2570435.log` | exit 0, all 256 cases pass, including the four new cases, chrome count and design acceptance |
| C1/C2 approval and regressions | `check-spine-tests-1794489429199-2571410.log` | exit 0, 204 pass across spine, resolve-gate, manual-gate-entry, phase-advance, receipt adapter and ledger |
| C3 STATUS/discard | `check-status-and-discard-1794489444851-2581068.log` | exit 0, status fixtures and 50 discard tests pass |
| C3 captured-consumer ledger | `check-ledger-consumer-1794489014090-2406515.log` | exit 0, 16 pass |
| C5 writer refusal | `check-u2-verify-unit-1794489375901-2562445.log` | exit 0, 27 pass |
| C5 receipt dirs | `check-receipt-dirs-1794489050066-2434568.log` | exit 0, 33 pass |
| Network regression | `check-satellite-network-tests2-1794490082763-2816849.log` | exit 0, 201 pass |
| Fixture network regression | `check-fixture-network-1794490103366-2889136.log` | exit 0, contract, boundary, negative, pool, rendered-pairs and chain checks pass |
| Hooks typecheck | `check-typecheck-final-1794490108375-2891362.log` | exit 0 |
| Configured checks on reviewed head | `check-cheap-1794490209746-2906769.log` | exit 0, hooks/skills typechecks and configured cheap checks complete |

The configured verify record `f0376e0f-6110-4c6e-a0cf-e1a6a1174ef7` names the reviewed head and base, has pending:false and status 0. The report's configured-check table links the earlier red log `check-cheap-1794490158563-2895441.log`, not the final green log above. The final evidence exists and was verified, so that mistaken link is not a correctness or verification blocker. The intervening e6c25eceba change narrows a TypeScript type without changing runtime behavior or any test/helper/fixture.

The full planned audit command ran without --only, so the preliminary filtered runs do not replace its evidence. The combined hook command includes the planned files. No runner configuration, skip or filter was added to bypass a planned case, and no proof-command correction was needed. Added/changed test cases and helpers predate the cited passing runs. The later refresh changed commit identities without changing their code, as reported.

Read red-first logs `check-c1-blueprint-write-1794488561240-2216391.log`, `check-c2-halt-no-envelope-1794488566719-2220138.log`, `check-c4-stamp-design-1794488636425-2266380.log`, `check-c5-network-id-refusal-1794488640498-2267357.log`, `check-c6-receipt-dirs-1794488646612-2267719.log` and `check-c7-ledger-consumer-1794488657149-2269687.log`. They fail for the intended missing behavior: noncanonical write, surviving stale envelope, 0 versus 2 stamp count, wrong writer refusal, missing canonical receipt candidate and empty consumer failed_units. The pre-integration `check-t1b-advance-close-1794489279551-2542723.log` is also recorded red before the receipt-dir implementation joined the writer changes; its later close proof is green.

No known-red exemption is used. Both abandoned capture pairs have nonblank cleared records naming their discovery and absence checks. Grants are empty and the proofs use local fixtures. No paid/live operation, fixture resource or retained external resource is unexplained. This review launches no covered operation and reruns no already-proven check because there is no code change, missing material evidence or unresolved failing scenario.

## Test-Change trailer audit

Path classification checked against installed akrogon `src/test-files.ts`. All seven changed existing test files are covered. Exact trailers in base..HEAD:

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts verifyRenderedReview call sites drop the networkId arg and reviewGateHandoff loses outputs.report_dir; no existing expectation changed
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts T5a calls drop the networkId arg; no existing expectation changed
Test-Change: .claude/hooks/tests/satellite-review-spine.test.ts gateHandoff gains inputs.network_id and drops report_dir, call sites drop the id arg; no existing expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts chainGateHandoff gains inputs.network_id and the call drops the id arg; no existing expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts gate handoff gains inputs.network_id and the call drops the id arg; no existing expectation changed
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts adds four red-first cases: blueprint-shaped handoff writes canonical repairs.json, blueprint advance-phase closes from the canonical dir, halted rerun removes a stale envelope, gate log stamp counts design repairs.
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts adds INVALID_GATE_HANDOFF refusal tests for missing and non-string inputs.network_id.
Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts adds gateReceiptDirs tests: canonical 08-review first for a bound network-review-verify handoff, no candidate for unbound network_id, unchanged for other phases.
Test-Change: .claude/hooks/tests/satellite-trial-ledger.test.ts adds a consumer-root test asserting the canonical 08-review receipt resolves.
```

The four planning trailers add cases without changing existing expectations. Their sources are the brief's criteria 1-5 and locked design's red-first scenarios. The five implementation trailers adapt the writer call signature and handoff shape required by design, including correcting the spine gate skill to the shipped blueprint. Existing assertions are preserved. No unrelated test expectation, fixture output or regression guard was removed.

## Disposition

Request merge with verdict nits. Code remains untouched and no commit was created. The lifecycle command owns the aggregate result and may wait for the other initial verdict.


## Merge attempt 0647ec61-bff1-457e-b284-9cc90e040c9f — 2026-11-12

Result: red merge verification, routed to check.fix. The command already applied the rebase. Rebase target / built_on: `bb97317f0bdf854e729791e32a1372ae38f395ed`. Prior reviewed head, applied top and tested head: `e6c25ecebad0f15e95d42584b66682719f6ac0ea`. Worktree is clean and HEAD matches the handed-off top. No fetch, rebase, code edit, commit or push was performed by B.

Verify run: `9785eed0-21c0-4330-8af6-19f2e4ddc6ae`, scope merge, pending:false. Exact failing configured command: `bun run framework:verify`, exit 1. Kept evidence: `implementation/check-verify-1794491047766-2946083.log`, read with akrogon log. Its timing entry records exit 1 after 514225 ms. The configured check ended through its own runner summary, not a kill or timeout.

Failing nested script: `hooks:selftest`, invoked by the package script as:

```sh
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

The hook suite reports 5026 pass, 19 fail and 1 error across 333 files. `framework:verify:core` and then `framework:verify` exit 1. Version-migration's MIGRATION_ORIGIN_UNBUILDABLE diagnostic is an expected negative control: that script finishes successfully and is not the cause of this red run.

### F1: new network_id reads fail the runner input contract check

Failing test: `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads`, `.claude/hooks/tests/validate-handoff-schema.test.ts:2055`.

Short failing-output excerpt:

```text
New runner input reads undeclared by the owning skill manifest:
.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:network_id
.claude/skills/_shared/scripts/gate-repairs.ts:network_id
```

Real source and causal fit: the configured merge check scans the live runner scripts. This leaf adds direct inputs.network_id reads to both named files and removes the rendered-review subroutine's network_id declaration. The scanner's actual result now includes these two newly undeclared reads. This is a red required check caused by the reviewed diff, not a base failure or intermittent result. Reconcile the input contract/scanner ownership with the handoff-only id design while preserving the existing guard's function. Any needed expectation correction belongs to A, not B at merge.

### F2: the new shared-module import breaks copied consumer closures

Real source: the existing `slot-render.test.ts`, `inject-context.test.ts` and `handoff-fit.test.ts` build private copies of the injector/validation module graph to avoid mutating the live checkout. The new top-level import in gate-repairs.ts reaches `workspaces/seo/satellite-network/lib/network-paths`, but these copies contain skills and hooks without that workspace module.

Short failing-output excerpt:

```text
Cannot find module '../../../workspaces/seo/satellite-network/lib/network-paths'
```

Consequences today: all 17 slot-render cases fail before their intended rendering/refusal checks, `inject-context.test.ts`'s `batch mode missing mapped file exits non-zero` sees the module-load error instead of the missing mapped subroutine, and `handoff-fit.test.ts` cannot load at all (the suite's one unhandled error). The logged failures name the private slot-render-copy, inject-context-copy and handoff-fit roots. This follows directly from the new gate-repairs import in this leaf. The required hook suite cannot pass until the actual dependency closures/module boundary are reconciled while preserving the shared canonical path owner and existing assertions.

### Repair handoff

Both causes are in this leaf's diff. No retry or known-red comparison applies. These require input-contract and consumer-fixture/module wiring work, not a mechanical generator/lint/version repair. B therefore takes the red-merge check.fix ending without changing tests or product code.

A must reproduce the rejected head with narrow failing commands through `akrogon run-check`, never the whole configured merge suite. The smallest relevant files are:

- `.claude/hooks/tests/validate-handoff-schema.test.ts` for F1.
- `.claude/hooks/tests/slot-render.test.ts`, `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/handoff-fit.test.ts` for F2.

Preserve the configured timeout and isolation semantics and use the checkout guard. For example, the existing runner can select one named file with:

```sh
akrogon run-check --name merge-input-contract-red -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/validate-handoff-schema.test.ts
```

Record the exact reproducing command and red result on the rejected head, then its green result on the repaired head, plus the base/head identities, in implementation/report.md. The N1 path-duplication finding remains non-blocking and is not part of these repairs. No operator action is open.


## Repair re-check B — 2026-11-12

Verdict: **nits**. F1 and F2 resolved. No new blocking finding or operator action.

Base: `bb97317f0bdf854e729791e32a1372ae38f395ed`. Prior reviewed/rejected merge top: `e6c25ecebad0f15e95d42584b66682719f6ac0ea`. Reviewed repaired head: `1b891e038ac548aea19935ec6cc66019eab35e00`.

Read the current brief, locked design, full plan, implementation report and check-issue references before reviewing the two repair commits and their three changed files. A reports no refresh: base remains unchanged, so the repair range is prior top..reviewed head and no refresh range-diff is required. No earlier product changes were reopened. Worktree is clean.

### F1 resolved: input declaration and scanner ownership

`test-audit-satellite-network/SKILL.md` now declares network_id required only for route rendered-review-verify. Traced variant matching in validate-handoff-schema.ts: other routes do not acquire that requirement. It matches the blueprint-propagated id and the writer's existing inputs-only contract. The script still takes only the gate-handoff argument.

The existing scanner infers shared-script owners by Markdown references, but gate-repairs reads the target gate handoff rather than every invoking skill's own inputs. The added known entry names only that concrete secondary-handoff read. The removed audit-core entry is now stale because the owning skill declares network_id, which the scanner collects across variants. This source explains the changed expected known set. Existing scanner assertions and the runner remain intact. The trailer says no expectation changed; more precisely, the expected known-defect set changed for the cited F1 source, while assertions did not. The source and reason are sufficient under the test-change rule.

Read `check-f1-input-contract-red-1794491592110-3504510.log`: rejected head reproduces the two undeclared network_id reads. Read `check-f1-check-green-1794491868357-3663762.log`: the intermediate run specifically rejects the newly stale audit-core entry. Read `check-f1-check-green2-1794491881068-3678008.log`: final expected set passes, 292 tests, zero failures. The final log includes the live-runner input-read guard passing.

### F2 resolved: private copies load again

The repair removes the workspace import from gate-repairs and uses the already imported shared repo-path module to resolve the receipt directory. The private copied closures no longer need a workspace module. Read `check-f2-copies-red-1794491597040-3505378.log`: rejected head reproduces 18 failures and one module-load error. Read `check-f2-check-green-1794491886594-3692132.log`: the same three files pass, 69 tests and no error, with no fixture, assertion or runner change.

Traced path equivalence: hooks/infrastructure/paths.ts re-exports the same resolveInRepo implementation now imported directly by gate-repairs; networkArtifactRoot joins `repoRoot()/seo/satellite-network/<id>`, and reviewEnvelopePath adds `08-review/repairs.json`. The repaired directory uses that same root and those same segments. Canonical precedence, malformed/missing-id handling and all other candidates are unchanged. This introduces the consolidation concern N2 below, but no current path mismatch.

### Remaining Nits

- N1 remains unchanged: the update replay re-entry reader at run-satellite-update-replay.ts:2230 bypasses reviewEnvelopePath while resolving the correct path. Its concern, deferral and promotion evidence remain as recorded in the initial review.
- N2: gate-repairs.ts:224 now duplicates the canonical receipt-directory derivation instead of importing reviewEnvelopePath, contrary to the locked single-owner shape. The real source is advance-phase/batch-lane's network-review-verify receipt lookup. Deferred because the shared root resolver and path segments are equivalent today, the canonical receipt and close proofs pass, and no current behavioral failure is established. A supported input that makes those derivations disagree, or another concrete present consequence, would promote this to a Fix. No new test or issue is requested. The matching judgment lesson's history was extended in the registered checkout, with no duplicate active line.

### Repair verification and report audit

The report includes the original command `bun run framework:verify`, exit 1 and its failing output description, rejected verify run/attempt, rejected base/head, both exact narrow reproducer commands and their arguments, red outcomes on the rejected head, green reruns of those reproducers on the repaired head and the unchanged rerun base. These are product/contract repairs, not a proof-command substitution. No proof-command correction or known-red exemption is claimed.

Kept logs read via akrogon log, relative to implementation/:

| Evidence | Result |
|---|---|
| `check-f1-input-contract-red-1794491592110-3504510.log` -> `check-f1-check-green2-1794491881068-3678008.log` | F1 fail-before/pass-after, 292 final pass |
| `check-f2-copies-red-1794491597040-3505378.log` -> `check-f2-check-green-1794491886594-3692132.log` | F2 fail-before/pass-after, 69 final pass |
| `check-fix-targeted1-1794491918982-3704052.log` | receipt adapter 33, consumer ledger 16, writer 27 pass |
| `check-fix-audit-only-1794491921606-3706569.log` | canonical blueprint write PASS |
| `check-fix-t1b-1794491930557-3708453.log` | canonical receipt phase close PASS |
| `check-fix-t2-1794491932991-3710426.log` | halted rerun envelope absence PASS |
| `check-fix-t4-1794491933922-3711684.log` | design-inclusive stamp PASS |
| `check-cheap-1794491968015-3716965.log` | configured cheap command exit 0 |

Timings confirm these completed results. Verify receipt `403bd2a5-e677-4e79-8d8f-1b8bfcb18ffa` records reviewed head `1b891e038ac548aea19935ec6cc66019eab35e00`, base `bb97317f0bdf854e729791e32a1372ae38f395ed`, leaf scope, pending:false and status 0. The narrowed reproductions preserve checkout guard, isolation, timeout and parallel settings, selecting the same failing test files rather than rerunning the merge suite. No planned case, check or runner configuration was disabled. Final proof follows the last change to the edited test; the prior intermediate red exposed the stale whitelist entry that the final version removes. No tests or helpers changed after that final green run. The two repair commits were made after testing and introduce no further code changes.

The changed skill manifest accurately describes the handoff-carried id. The unchanged rendered-review subroutine still documents the actual one-argument invocation and pre-/post-write envelope semantics. No other documented behavior changed and no AREA.md is in the repair diff.

Grants remain empty. No new paid/live launch or abandoned capture pair appears in this repair, and this re-check launches no covered operation. Existing valid proofs are reused without an unnecessary rerun. No code edits or commits were made by B.

### Repair Test-Change audit

The sole changed test file matches installed akrogon src/test-files.ts and has this repair trailer:

```text
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts adds gate-repairs.ts:network_id to KNOWN_RUNNER_KEY_DEFECTS (a gate-handoff read no owning manifest can declare) and drops the now-declared audit-core.ts:network_id; no expectation changed.
```

Its cited F1 source supports the scoped expected-set changes as judged above. Earlier trailers remain listed in the initial review. Request merge with verdict nits.


## Solo merge e3a4e773-0c7f-4345-bbdf-decb329460e9 — 2026-11-12

Prior reviewed base: `bb97317f0bdf854e729791e32a1372ae38f395ed`. Prior reviewed head: `1b891e038ac548aea19935ec6cc66019eab35e00`. Fetched rebase target: `d8314d882d1841fe0a1e36c6d88c334d9007a780` (origin/main). Resolved head: `aeb0b7f825a447cbbfa34158958c236261f52aa7`.

The worktree was clean. Rebased only this holder onto origin/main. One import conflict in gather-network-state.ts was resolved by retaining main's new status-facts imports and adding this leaf's reviewEnvelopePath to the existing network-paths import. No assertions, fixtures or expected output changed during resolution. The other eight commits replayed unchanged.

Kept range comparison: `check merge-range-diff: 0 implementation/check-merge-range-diff-1794492365448-3831300.log`, read via akrogon log. Command: `git range-diff bb97317f0bdf854e729791e32a1372ae38f395ed..1b891e038ac548aea19935ec6cc66019eab35e00 d8314d882d1841fe0a1e36c6d88c334d9007a780..aeb0b7f825a447cbbfa34158958c236261f52aa7`. Its sole changed patch is the STATUS import/context resolution described above.

Retired-lesson helper: `check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1794492365606-3831366.log`, read via akrogon log, result `none`. No retirement commit was needed. Required merge verification starts on the resolved head under the current attempt. Earlier F1/F2 remain repaired; N1/N2 remain non-blocking.


Merge verification completed: `akrogon verify --attempt e3a4e773-0c7f-4345-bbdf-decb329460e9` exits 0, reporting `verify merge aeb0b7f825a447cbbfa34158958c236261f52aa7: green`. Run `dd551867-4d61-4c46-91cb-abb098fdf97f` records the resolved head and rebase target, merge scope, status 0. Exact configured command `bun run framework:verify` passed. Kept result `verify verify: 0 implementation/check-verify-1794492938800-3832152.log`, read via akrogon log. The hook suite completed with 5051 pass and zero failures, and the full staged runner completed normally. No retry, known-red exemption, mechanical repair or advisory failure was needed. Completion-owner ISSUE.md and all three leaf briefs (records-tests, status-facts, envelope-one-path) were gathered before the merge call.
