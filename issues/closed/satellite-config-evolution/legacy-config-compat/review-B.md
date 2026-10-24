# Review B: legacy-config-compat

Date: 2026-10-20
Base: `5ee9b523642b53cd4bad131d8dbefcc6f8273522`
Reviewed head: `41eb645cbda66657102c6ed24b5a126b0ee0f3a7`
Verdict: `fix`

Initial blind review. Read the brief, design, plan, implementation report, reference index, affected README and producer instructions. Debate is disabled, so positions/rebuttal are absent as expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: Producer preflight still refuses the supported legacy config

Real source: an operator invokes `admin-satellite-publish-cadence` on a pre-dda95eaaa network. Its SKILL.md step 3 dispatches `write-satellite-publish-cadence`, whose SKILL.md Validation paragraph and `subroutines/validation/preflight.md:20` explicitly require a `drip_cadence.banned_outbound_domains` array. `kit/quickref.md:39` repeats that refusal. The frozen historical config has only `banned_outbound_domains_path`.

Consequence today: the producer is instructed to halt `MISSING_INPUT` before writing a proposal even though the changed context CLI resolves the file successfully. This contradicts the brief's outcome that legacy networks run the cadence producer and engine unchanged. CLI smoke tests author the proposal themselves and do not cover this agent instruction. These are executable producer instructions, not an incidental README claim.

Correct the producer's inline-only refusal instructions to consume the context's resolved ban policy, accepting either supported source and an empty policy. Keep the shared resolver authoritative. The README compatibility sentence is accurate, but the plan's README-only docs assessment missed this live contract.

Trace: `check review-B-producer-contract: 0 implementation/check-review-B-producer-contract-1792448000470-1869671.log` (read back with `akrogon log`). It prints the historical drip keys, the real dispatch step, and all three inline-only refusal instructions. No model launch was needed or performed to establish the contract contradiction.

### F2: The frozen inline config is never exercised through the ban resolver

Criterion 7 explicitly requires both frozen configs through the config readers and ban resolver. In `legacy-config-compat.test.ts:71-75`, the inline fixture reaches both readers. Its parsed `inlineConfig` at line 32 is unused. Every resolver call at lines 150-176 receives the legacy fixture or a synthesized derivative. The inline-empty case is a modified legacy config, not the frozen inline file.

Consequence today: the required frozen-inline resolver check is absent, despite the implementation report claiming both frozen configs cover the resolver. Reader acceptance alone cannot catch a resolver regression for the frozen inline policy. This blocks on criterion 7's specified outcome, rather than a speculative additional edge case.

Add the missing case to the existing planned test using the frozen inline config unchanged, assert its resolved policy, and rerun the planned proof after the test change. No new runner is required. This is a missing case in existing proof machinery, which the repair split hands to A.

Trace: `check review-B-frozen-resolver-calls: 0 implementation/check-review-B-frozen-resolver-calls-1792448000602-1869727.log` (read back with `akrogon log`).

## Verification

- Provenance: `check review-B-frozen-provenance: 0 implementation/check-review-B-frozen-provenance-1792447983682-1866338.log`, read back with `akrogon log`. Both files are byte-identical to their stated historical sources: pre-dda95eaaa at `dda95eaaa~1`, inline at the review base.
- Read back `implementation/check-legacy-config-readers-1792447185608-1250482.log`: base red includes `SATELLITE_CONFIG_SCHEMA_MISMATCH` on the frozen legacy read, 4 pass / 5 fail. Read back `implementation/check-legacy-config-cadence-1792447195586-1253713.log`: base context fails `MISSING_INPUT` on the historical source. These are expected pre-fix evidence, not current failed checks.
- `check legacy-config-readers: 0 implementation/check-legacy-config-readers-1792447690923-1613609.log`, read back: 9 pass / 0 fail. The subsequent changes touch only the cadence fixture test, and the current-head satellite suite also reruns these reader tests.
- `check legacy-config-cadence: 0 implementation/check-legacy-config-cadence-1792447738326-1652246.log`, read back: `drip fixture smoke: ok`. This run follows the final change to run-fixture.ts.
- `check satellite-network-suite: 0 implementation/check-satellite-network-suite-1792447806429-1700754.log`, read back: 87 pass / 0 fail, including all nine new reader tests.
- `check drip-cadence-suite: 0 implementation/check-drip-cadence-suite-1792447824310-1763224.log`, read back: fixture and real-input scripts plus 16 pass / 0 fail across the two Bun test files.
- Existing `akrogon verify` receipt at the reviewed head reports green. Read back its `implementation/check-cheap-1792447909342-1819920.log` through `akrogon log`. No code change, missing configured-check evidence or specific configured-check concern requires another full run.

The schema retains strict properties and historical constraints, uses exactly one ban source, and does not enable AJV defaults or rewrite configs. Both callers share the resolver before writes. Existing proof covers hash/seed/binding preservation, bound-hash refusal, relative and absolute paths, banned targets, dual/neither sources, missing/malformed files, empty policies and ignored retired paths. The reported deliberate schema break is recorded in plan/report prose. No proof-command replacement was made. The planned commands and suite wiring remain unchanged. No AREA.md or lesson lines changed.

## Test-Change trailers

Target is the base above. All four trailers concern `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`, matched by `src/test-files.ts`'s test-path rule:

- `15a8dd40e`: `Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts added legacy cadence cases (path-sourced ban, foreign cwd, absolute path, refusal arms, empty policy, retired keys); no existing expectation changed`
- `bf693bf9c`: `Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts moved the legacy/banned-domains.json writes after the regenerate() calls that precede their legs (regenerate-fixture.ts rmSyncs fixtureRoot); no existing expectation changed`
- `9426c24fd`: `Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts added mkdirSync for fixture legacy/ before two domain-file writes that follow regenerate() wipes; no existing expectation changed`
- `41eb645cb`: `Test-Change: .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts fixed the empty-policy leg to parse the dry-run JSON sites array (sites_processed is wet-run output); no existing expectation changed`

Accepted: the initial commit adds new criterion cases. The three later corrections repair only newly added cases and agree with the fixture regeneration and engine dry-run output contracts. No pre-existing assertion, fixture or recorded output was changed or deleted. The final cadence proof postdates all corrections. No nits or operator actions are held.

## 2026-10-20 check.repair

Starting head: `41eb645cbda66657102c6ed24b5a126b0ee0f3a7`. Repaired head: `48cef3e0c20a8bc2f1836d2597d71905bf101524`. Read both initial reviews. A has no Fixes; B has F1 and F2. No branch refresh or rebase occurred.

### F1 repaired

Commit `48cef3e0c` changes only the producer SKILL.md, preflight subroutine and quickref. Before, the instructions classified a missing `drip_cadence.banned_outbound_domains` array as `MISSING_INPUT`. After, they consume the context's resolved `banned_domains`, accept `[]`, and propagate its ban-source refusal code. The quickref names neither source configured and missing legacy files as missing inputs. Searched the producer's Markdown for other inline-array absence requirements; none remain. No schema, config, resolver, fixture, test expectation or recorded output changed.

Appended the required dated implementation note to plan.md before editing, citing the brief's producer outcome and design decision 1. The design remains unchanged.

Before/after evidence: `check repair-B-producer-contract: 0 implementation/check-repair-B-producer-contract-1792448089943-1894806.log`, read back with `akrogon log`, preserves the complete three-file diff. The initial F1 trace remains the real source. This is an instruction correction, verified by semantic review of the changed rules rather than a test asserting prose wording. No live model action was added or performed; the leaf design specifies deterministic script proofs.

Planned proofs, written before this repair and rerun unchanged on the repaired head:

- `check repair-B-legacy-readers: 0 implementation/check-repair-B-legacy-readers-1792448089033-1893902.log`, read back: `bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`, 9 pass / 0 fail.
- `check repair-B-legacy-cadence: 0 implementation/check-repair-B-legacy-cadence-1792448094951-1893903.log`, read back: `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`, `drip fixture smoke: ok`. Includes real proposal-context, legacy ban rejection, path handling, refusal safety and empty-policy cases. This proves the unchanged script boundary, not a fresh model execution.

Dependency setup ran first under the configured install lock: `check repair-B-setup: 0 implementation/check-repair-B-setup-1792448084449-1892282.log`. Remaining earlier suite proofs retain unchanged code/test inputs. No reusable Nit is held by B and no operator action is open.

`akrogon verify` completed on the committed repaired head: `verify leaf 48cef3e0c20a8bc2f1836d2597d71905bf101524: green`; `verify cheap: 0 implementation/check-cheap-1792448129627-1898389.log`, read back with `akrogon log`. No merge_checks ran. The worktree is clean. F1 is repaired, F2 remains open, and this pass requests `check.fix` for A.

### Handed to A

- F2: Criterion 7 lacks only the frozen inline config's resolver case in the existing `legacy-config-compat.test.ts` Bun test. The check.repair missing-case exception assigns this to A. Pass the unchanged frozen inline fixture through the resolver, assert its policy and rerun the planned proof after the addition. No missing runner or prerequisite leaf is involved.

## 2026-10-20 check.review after check.fix

Verdict: `ready`.
Prior reviewed base/head: `5ee9b523642b53cd4bad131d8dbefcc6f8273522` / `41eb645cbda66657102c6ed24b5a126b0ee0f3a7`.
Current base/head: `a8c067be52198be91447528d6144e4a15580ed98` / `5fffc635d7c820b3e89e23c2652468a6b4357f6f`.

Computed the report's recorded ranges myself: `check recheck-B-range-diff: 0 implementation/check-recheck-B-range-diff-1792448250778-2101983.log`. The report repeats the old base for the refreshed branch, so that range includes four main commits. Confirmed all four belong to origin/main and excluded them from repair review. Then compared through B's repaired head against the actual refreshed base: `check recheck-B-rebased-repair: 0 implementation/check-recheck-B-rebased-repair-1792448270672-2120971.log`. Both logs were read back with `akrogon log`. All seven existing leaf commits match unchanged; only `5fffc635d` is new. No conflict resolution or altered implementation needs further review.

- F1 resolved: rebased commit `d542ba186` preserves B's three-file instruction correction exactly. Reopened the producer Validation paragraph, preflight and quickref. All consume the resolved context policy and accept empty lists.
- F2 resolved: the five-line addition passes `inlineConfig.drip_cadence`, parsed directly from the unchanged frozen inline fixture, through the real resolver and independently expects `['banned.example']`, matching that fixture. Existing reader tests cover the same fixture. No mocks or prior expectation changes.

Read back `check fix-f2-red: 1 implementation/check-fix-f2-red-1792448181133-1982323.log`: the new resolver case fails on the deliberate extra inline domain. Its targeted filter is appropriate for this deliberate break. Read back `check fix-f2-green: 0 implementation/check-fix-f2-green-1792448184702-1987267.log`: the unchanged planned command runs the complete test file after the break is reverted, with 10 pass / 0 fail and no filtered cases. The new case is present in that green run; its code matches the committed addition. This is added proof coverage, not a product repair requiring a pre-fix product reproduction.

Read back `verify cheap: 0 implementation/check-cheap-1792448232006-2006821.log`; the implementation report records `akrogon verify` green on committed head `5fffc635d`. The unchanged planned proof command and current configured-check receipt suffice. No further run is needed without a code change, missing evidence or specific concern. Earlier cadence proof inputs remain unchanged by the repair.

New trailer: `Test-Change: .claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts added the frozen-inline resolver case; no existing expectation changed`. Accepted under `src/test-files.ts`: this adds criterion 7's missing case and changes no existing expectation. Earlier four trailers are unchanged by rebase and retain the initial judgments. No AREA.md or lesson files changed. No new defects, nits held by B, operator actions or pending handoffs remain. Worktree clean; request `merge` with verdict `ready`.
