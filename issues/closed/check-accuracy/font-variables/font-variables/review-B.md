# Review B: font-variables

Date: 2026-10-17
Base: 96edc7a12f6df5e56cc28ecaf29257bc13189f80
Reviewed head: 29e133e6dcffc79b76f7aaf263d7897375794e71
Verdict: fix

## Scope

Initial blind review of the whole diff against brief, design, plan and implementation report. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. The worktree is clean. No code, fixtures or expectations were changed during review.

Read the live font gate instructions in variant-assembler.md step 6.6, publish.md step 2.9 and whole-skill-mockup-refine.md step 6.1. Both enumerated halt lists include FONT_VAR_UNRESOLVED and preserve full diagnostic output. The refine page describes only the unchanged stale-note consequence. No AREA.md or lesson removal is in the diff.

## Fixes

### F1. C2 has no test that exercises nested fallback resolution

Location: .claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-nested-fallback/variant-x.html:5-9, and its SELF_TEST_CASES row.

Criterion/gap: brief done-criterion 2 requires a family reached through a nested fallback to pass when delivered. Plan D4 and the C2 proof claim this fixture tests that outcome. Instead, --primary and --brand are both declared, so every fallback is bypassed. This exercises nested primary references, not nested fallback evaluation. The separate undeclared-fallback fixture has only literal families in its fallback.

Consequence today: the claimed C2 acceptance test cannot catch a complete loss of recursive fallback resolution. In a disposable copy of the actual script, replacing only `const resolved: string = resolveValue(fallback, props, seen, dead, touched);` with `const resolved: string = fallback;` leaves every self-test green, including synthetic-var-nested-fallback. This is a done-criterion proof gap, not a claim that the current resolver fails that behavior.

Evidence:
`check review-B-nested-fallback-coverage2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-review-B-nested-fallback-coverage2-1792269683909-4042556.log`

Read back with akrogon log. Output includes `[PASS] synthetic-var-nested-fallback`, `[PASS] font delivery fixtures verified`, and `Mutant self-test exit: 0`. The probe changes no repository file and its temporary directory was removed. The earlier review-B-nested-fallback-coverage log contains setup only because run-check did not forward stdin to Python; it is not behavioral evidence.

Required repair: add a labelled synthetic case using the existing fixture runner where absent primary variables force a nested fallback chain, for example `font-family: var(--missing-outer, var(--missing-inner, "Acme Sans", serif));`, with the reached family delivered. Run the planned test:font-inputs command after the latest fixture/test change and show that disabling nested fallback evaluation makes the case red. Under the check.repair split, this missing acceptance case belongs under Handed to A because the existing runner already supports it.

## Verification

Reused current-head evidence rather than rerunning unchanged checks. The implementation report's commands match the plan, and no diff skips, filters or disables a planned test or its runner. Product changes landed before these green runs.

- C1: read both retained logs, check-c1-mini-blueprint-1792269581023-3974012.log and check-c1-one-design-1792269581138-3974110.log, each recorded exit 0. These run the real recorded producer outputs directly. Both recording evidence.json files identify the sessions and revision.
- C2-C5: read check-c2-c5-selftest-1792269581258-3974226.log, recorded exit 0 through `bun run test:font-inputs`. It covers inline family extraction, inactive declaration union, undeclared literal fallback, named unresolved diagnostic, generic/empty scope and existing missing local-file behavior. Its nested fallback claim is rejected by F1.
- C4 instructions: read check-c4-halt-literals-1792269581367-3974355.log, recorded exit 0, one literal hit in each owned instruction page.
- Required checks: implementation ran `akrogon verify`, reporting `verify cheap: 0` and green for the reviewed head. Read retained check-cheap-1792269614273-3975645.log. No new product change or specific failing-check concern requires repeating that run.
- Red-before evidence: read check-font-inputs-synthesis-red3-1792269381756-3859412.log, recorded exit 1 with seven newly added cases red. This establishes the original var() extraction defect, but does not establish the unexercised C2 fallback behavior.
- Diff/trailers: `check review-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-review-B-diff-1792269647628-4018290.log`, read back with akrogon log.

All abbreviated evidence filenames above are under this leaf's implementation/ directory. No required check failed. The intentional mutation probe is acceptance-test sensitivity evidence, not a replacement for checks.

## Test-Change trailers

Inspected 96edc7a12f6df5e56cc28ecaf29257bc13189f80..HEAD and the installed src/test-files.ts path rule.

1. 252be5c3f: `Test-Change: .claude/skills/_shared/scripts/check-font-delivery.ts font-variables plan.synthesis — new self-test case rows for criteria C1-C5 and the recording key that points checkDir at the live recordings tree; resolver implementation follows`. Source is the brief/plan's recorded cases and synthetic acceptance scenarios. Only new rows and harness routing were added. No existing expectation was altered.
2. c54cadcdf: `Test-Change: .claude/skills/_shared/scripts/check-font-delivery.ts font-variables implement — resolver implementation; no expectation changed`. Diff agrees: resolver/product changes, existing expectations unchanged.
3. 29e133e6d has no Test-Change trailer and changes instruction pages only.

The script path does not match the test-file rule. All fixture files are new. There is no changed old matched test file requiring an additional trailer.

## Nits and operator actions

None. F1 is the sole blocking finding.

## check.repair — 2026-10-17

Reviewed both initial reviews for head 29e133e6dcffc79b76f7aaf263d7897375794e71. A reports no Fixes and one deferred Nit (N1, a declared property resolving to no usable family). B's F1 is the only Fix. HEAD remains the reviewed head and the worktree is clean.

No product repair belongs to B: F1 lacks only an acceptance case that the existing fixture runner already supports. No machinery is missing, no locked decision needs changing and no operator action is open. No commits or code changes were made. Existing green evidence remains current for unchanged inputs; no checks were rerun before this handoff. A must run current proof after adding the missing case.

### Handed to A

- F1: brief C2, nested fallback resolution. Existing tool: `bun run test:font-inputs` and its `fixtures/font-delivery/` fixture runner. Missing case: absent primary variables must force resolution through a nested fallback to a delivered family. This is the check.repair exception for a criterion whose existing proof lacks only a case. Add the labelled synthetic case, demonstrate that disabling recursive fallback evaluation turns it red, then run the planned suite on the final test/fixture inputs and update implementation/report.md. Preserve the existing inline-style acceptance case.

Requested destination: check.fix for A's acceptance-proof repair.

## Re-check after check.fix — 2026-10-17

Base: 96edc7a12f6df5e56cc28ecaf29257bc13189f80
Prior reviewed head: 29e133e6dcffc79b76f7aaf263d7897375794e71
Reviewed repair head: 1d7a5006fdee0d5c705672515a1295ef2697aed2
Verdict: ready

Reviewed only the repair diff, commit 1d7a5006f. No branch refresh occurred, so no range-diff is needed. The worktree is clean. The repair adds one synthetic fixture and one self-test row. Both variables in the new fixture are absent, forcing evaluation of the nested fallback to the delivered Acme Sans family. The original nested-reference fixture and its inline-style case remain intact. Product code, existing expectations, runner configuration and halt instructions are unchanged. No documented behavior changed and no AREA.md or lessons file is touched.

F1 is resolved. Read back the retained deliberate-break log: disabling recursive fallback evaluation makes exactly synthetic-var-nested-fallback-missing fail. Read back the subsequent planned `bun run test:font-inputs` log: all 19 cases pass, including the new case. The green run includes the final fixture and self-test row; the repair diff contains no later test/helper changes. The report also records current-head `akrogon verify` green. No missing evidence or unresolved concern requires another run.

Evidence, all read with akrogon log:

- `check review-B-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-review-B-repair-diff-1792269858842-4146802.log`
- `check fix-f1-deliberate-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-fix-f1-deliberate-break-1792269796008-4117219.log` — intentional sensitivity proof, the new case reports FONT_NOTE_STALE for unresolved fallback text.
- `check fix-f1-selftest: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-fix-f1-selftest-1792269798143-4117907.log` — final suite green.
- C1 reruns: check-fix-c1-mini-blueprint-1792269804999-4120879.log and check-fix-c1-one-design-1792269805117-4121011.log, both recorded exit 0; C4: check-fix-c4-halt-literals-1792269805231-4121135.log, recorded exit 0 with one occurrence per instruction page. These abbreviated filenames are under implementation/.
- `akrogon verify` on 1d7a5006fdee0d5c705672515a1295ef2697aed2: report records `verify cheap: 0` and green; retained output read from implementation/check-cheap-1792269837353-4121937.log.

New Test-Change trailers in 1d7a5006f:

1. `.claude/skills/_shared/scripts/check-font-delivery.ts check.review F1 / brief done-criterion 2 — added synthetic-var-nested-fallback-missing self-test row; no existing expectation changed`.
2. `.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-nested-fallback-missing/variant-x.html check.review F1 / brief done-criterion 2 — new fixture forcing nested fallback resolution`.

Both match the diff and cite the actual acceptance outcome. No existing expectation was changed or removed. No new Fix, B-held Nit or operator action remains. Requested destination: merge.

## Merge attempt c89fe1a5-9ed9-4d74-8bf3-d673489cab0b — 2026-10-18

Applied stack: holder font-variables plus fidelity-wrapper-root, media-identity, motion-probe-scroll, noindex-dist-root, body-links, brand-override, preload-argv, page-draw-preview, file-url-paths, unit-runtime, upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp and extracted-entries.
Built on origin/main: 99543924cacc11e2309d0a0a41d8b70a02b46e71.
Tested head: be026c831ac134779b323bd47899667ccd861688.

Confirmed clean worktree and exact recorded top. Ran `akrogon verify --attempt c89fe1a5-9ed9-4d74-8bf3-d673489cab0b`; result: red, exit 1.

Failing configured merge command, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-verify-1792284564637-3538928.log`, read with akrogon log.

The hooks:selftest runner completed with 4148 pass and 10 fail. Failures fall into three causal groups:

- R1: validate-handoff-schema.test.ts, `leaf single-entry manifests resolve every touched subroutine declared keys`: `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. The stack changes that subroutine's required input from network_root to network_id; its existing contract test disagrees.
- R2: writer-proof.test.ts, `proof extraction check > recorded pair passes with zero findings`: exits 1 with `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the corresponding Complete: $19/mo finding. The stack changes the extraction checker that consumes this recorded pair. This also contradicts extracted-entries criterion 5's existing recording result.
- R3: unit-outcome-spine.test.ts, eight satellite-update/rendered-review stages fail `seeded file sha mismatch` for the u7-update-net or u7-review-net satellite-network-config.json. Both recorded fixture files are changed in the stack, so the failure is causally consistent with changed seed bytes and stale recorded hashes.

The stack has plausible direct causes for the red command, so the no-cause retry/known-red path does not apply. No repair may commit on a top carrying members. No push or merged --check was attempted. Collected every stacked issue owner's brief and the parent epic indexes before the ending; no completion was emitted and no broadcast was sent. Broadcast dependencies were prepared only.

Supporting retained evidence, read back with akrogon log:

- `check merge-stack-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-merge-stack-head-1792284484336-3538759.log`.
- `check merge-red-cause-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-merge-red-cause-diff-1792284572247-3592311.log`.
- `check merge-red-source-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-merge-red-source-trace-1792284578837-3592955.log`.

Ending: request check.fix under this attempt to reject the red stack and let the holder restart alone, as the applied-stack protocol requires.

Actual phase result: `stack red; holder turn restarts alone`. The command rejected the stack and restored the holder for a new merge turn. This was not a move to check.fix. Nothing was pushed.

## Memberless merge attempt 8eab1965-a818-4c84-b514-8246536445ac — 2026-10-18

Built on origin/main: 99543924cacc11e2309d0a0a41d8b70a02b46e71.
Tested head: 214021e271be66c6164098ff7efb8f7bdd722720.
Members: none. Confirmed clean worktree and exact recorded top; no fetch, rebase or code change was performed by this seat.

Ran `akrogon verify --attempt 8eab1965-a818-4c84-b514-8246536445ac`. Receipt: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-verify-1792285343877-3599880.log`; `verify merge 214021e271be66c6164098ff7efb8f7bdd722720: green`. Read back the retained log using akrogon log, including the font-inputs acceptance cases. The full configured framework:verify command completed successfully, including fast and core stages. No advisory command is configured. No repair was needed.

Head evidence: `check merge-alone-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/check-merge-alone-head-1792284616900-3599281.log`, read back with akrogon log.

Completion context gathered: font-variables/ISSUE.md and this leaf's brief. The completed outcome is font delivery checking through custom properties and nested fallbacks, preserving stale-family and missing-file failures and propagating a named unresolved-property halt through finalize and publish.

