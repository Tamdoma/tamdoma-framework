# Review B: parity-mockup-scope

## check.repair 2026-12-04: routing

Starting head: `a6e1e6048e30561a226eaabed1227ba4f1505b92`. Read both initial reviews. A has no Fixes. B F1 is missing C4 proof capture, repaired by B with the existing full `bun run test:variant-parity` command. The source is brief criterion 4 and its removed-flag contract. No assertion, case, fixture, proof command or permanent product byte needs changing. The deliberate break will temporarily disable only the removed-flag refusal, restore the original bytes in `finally`, and retain the actual test exit status. No item is handed to A and no operator action is open. No covered or paid operation is needed.

## check.repair 2026-12-04: result

**F1 resolved. Ready for merge.** Ending head remains `a6e1e6048e30561a226eaabed1227ba4f1505b92`, tree `98195498e4bdc7497d6a65d0c58030bc52def734`. This pass captures proof only, so no branch file, test or committed product behavior changes and no commit is needed.

Phase result: `akrogon phase parity-mockup-scope merge --slot B` exited 0 and printed `moved merge`. Merge execution belongs to the command. This pass does not claim the leaf has landed.

The deliberate break replaced the single refusal guard `if (opts[k] !== undefined) {` with `if (false && opts[k] !== undefined) {`. A Python command ran the full existing `bun run test:variant-parity`, returned its exit status, and restored the exact original bytes in `finally`. Its setup ran `flock <git-path akrogon-install.lock> sh -c 'bun install --frozen-lockfile --backend=copyfile'` first. The restored-code confirmation ran the same setup and full test command. No case, assertion, fixture or test scope was changed, skipped or filtered.

Red evidence, read back with `akrogon log`:

`check repair-b-c4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/parity-mockup-scope/parity-mockup-scope/implementation/check-repair-b-c4-red-1796341135921-1940547.log`

The run completed all fixture checks, clock-step, import-safety and the first three CLI rows. Both removed-flag assertions then failed for the intended reason:

```text
[FAIL] cli refuses removed --code flag: exit 0 namesFlag=false
[FAIL] cli refuses removed --record flag: exit 0 namesFlag=false
```

This is the deliberate negative control, not an unexplained red requiring a retry or known-red disposition.

Green evidence after byte restoration, read back with `akrogon log`:

`check repair-b-c4-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/parity-mockup-scope/parity-mockup-scope/implementation/check-repair-b-c4-green-1796341273247-1961594.log`

The same complete self-test finishes with both removed-flag rows passing. All five CLI rows, fixture rows, clock-step and import-safety pass. This supplies the missing C4 red/green evidence and confirms C1-C4 on the restored head. Earlier C5 proof remains current because no hook test, registry, manifest, blueprint or dependency input changed.

Ran `akrogon verify` on the committed head. It exited 0 with `reuse receipt 7e01e954-f314-4b45-b483-2f1e24164810 tree=98195498e4bdc7497d6a65d0c58030bc52def734`. The pass record is leaf-scoped, contains the configured `cheap` command and a completed status of 0, and binds the same tree as the current head. This reused the previous green leaf check rather than executing the suite again. No merge-check command was launched by this seat.

Final checks confirm a clean worktree, script SHA-256 `de2df52a805e85fd9f13792f1af800859c722e9e68699c79164d6d19cbcf0276` equal to the pre-break bytes, and absence of both self-test scratch roots (`run-m1Te5e/variant-parity-selftest-na5m6R` and `run-uGKioI/variant-parity-selftest-5r1X8o`). No temporary scripts or helpers were created. No documented behavior changed during repair.

A's N1 and N2 remain nonblocking concerns outside the named criterion proof gap. B adopts no additional reusable Nit: hypothetical missing-path behavior and extra existence-refusal coverage have no new real-source evidence in this pass. No lesson or issue is added. No Fix, operator action or item for A remains.

2026-12-04, slot B, initial check.review. Verdict: **fix**.

Phase result: `akrogon phase parity-mockup-scope check.repair --slot B --verdict fix` returned `recorded`. B's verdict is recorded and awaits the other initial verdict. This is not a completed move to check.repair.

## Reviewed range

- Target and merge base: `8ca0e66d85d6a1ce37428870992ae106dab40e05`.
- Reviewed head: `a6e1e6048e30561a226eaabed1227ba4f1505b92`.
- Worktree: `/home/ivan/.akrogon/worktrees/framework/parity-mockup-scope`, clean at review.
- The head and the report's verified head `a3e084a10b97774a2df50fe48a24d84d054d87d4` have the same tree, `98195498e4bdc7497d6a65d0c58030bc52def734`. The intervening commits add trailers only. Existing green evidence remains current.
- Read the brief, design, plan including implementation notes, report, installed check-issue references and standing design. Reviewed the whole initial diff independently. No peer review was read and no peer was contacted.

## Fixes

### F1: C4 lacks the required deliberate-break evidence for the new removed-flag tests

Source: the real CLI called by the new self-test matrix in `verify-variant-parity.ts:505-508`, exercising the removed-flag refusal at lines 547-551. Brief criterion 4 requires `--code` and `--record` to fail naming the flag. The implementation adds this behavior and its assertions together in `f5c90becc2`.

The report records green matrix runs, but no run in which deliberately broken refusal behavior makes these assertions red. Plan D9 and C4 explicitly substitute earlier, composite reds. Those do not exercise these assertions: `check-c1c2-selftest-plan-red-1796337875598-1198066.log` stops in `fail-action-hidden` before reaching the CLI block, and `check-c2-missing-owner-red-1796337903492-1204463.log` invokes the old CLI on a missing selector. Its exit 1 is a parity failure, not the new assertion catching an accepted removed flag. The new matrix did not yet exist during either run.

Consequence today: the report claims completed acceptance without showing that the new C4 tests detect a breach of their contract. This is a verification gap under check-issue's rule that new mechanical behavior shows a deliberate break turning its test red. There is no demonstrated product defect.

Repair: keep the current tests and cases unchanged. Temporarily disable the removed-flag refusal, run the existing `bun run test:variant-parity` through `akrogon run-check`, and retain a completed red showing the removed-flag matrix assertions fail. Restore the product bytes and retain a current green run of the same command. Record both check lines and the exact temporary break in `review-B.md` or the implementation report. No new test, product feature or permanent product edit is requested. This is a missing proof capture that B can repair with the existing runner.

## Verification and criterion judgment

Read the cited logs back with `akrogon log`.

| Criterion | Evidence and judgment |
|---|---|
| C1 | `check u1-selftest-walk-green: 0`, `implementation/check-u1-selftest-walk-green-1796338853661-1308576.log`, covers the first checkpoint. `check u1-selftest-final-green: 0`, `implementation/check-u1-selftest-final-green-1796339565339-1828169.log`, and `check c1c2c34-selftest-final: 0`, `implementation/check-c1c2c34-selftest-final-1796340039290-1859066.log`, cover the input change. The final log reaches every fixture, clock-step, import-safety and all CLI rows. The measured 123 seconds is recorded. |
| C2 | The final self-test covers the missing-selector fixture's named failure and both-owner message assertion. The pre-change CLI log shows the original failure without owners. |
| C3 | `check c5-suites-final: 0`, `implementation/check-c5-suites-final-1796339912833-1856934.log`, shows actual stub launches through the real gate executor, registry arguments and required bindings. The final self-test shows matching, no-op and report-path CLI cases green. |
| C4 | Green assertions are current, but the deliberate-break evidence is missing. F1 blocks acceptance. |
| C5 | The six-file final run ends with 383 pass, 0 fail, including the three requested suites, the binding suites and blueprint bindings. The replay's deferred addition preserves the pre-registration recording's scope, rather than weakening a parity assertion. |

The report's configured `akrogon verify` ran setup and cheap green on `a3e084a10b`; the recorded cheap log is `implementation/check-cheap-1796340082056-1870421.log`. No planned suite, case, runner configuration or filter was disabled by the implementation. The final six-file run follows the lint correction and rebase resolutions, and the final self-test follows all script/fixture changes. No full-suite rerun was needed for review. No known-red judgment or covered operation occurred.

Independent read-only fidelity proof:

`check review-b-byte-fidelity-actual: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/parity-mockup-scope/parity-mockup-scope/implementation/check-review-b-byte-fidelity-actual-1796340493237-1906480.log`

It compares the six walk fixture folders against Buffalo `stash@{0}^3`, allowing only the prescribed input-file paths and the item-8 message addition. It also checks all 28 pre-existing manifest/record input bytes and `fail-layout-box/dist/index.html`. The first product checkpoint differs from the stashed walk script only in the planned message-needle harness and owner message. The two contract-document diffs match the Buffalo walk hunks unchanged. An earlier diagnostic passed a Python program on stdin, which run-check did not forward; its empty `check-review-b-byte-fidelity-1796340458170-1904310.log` is not proof and is superseded by the explicit `python -c` run above.

## Documentation and live contracts

Opened `docs/reference-index.md`, the skill and hooks area entry points, unchanged `.claude/hooks/README.md` and `.claude/docs/validation.md`, and the edited skill, phase, blueprint and component-contract pages. Traced registry argument resolution, route applicability, build binding, execution and report output through `verification-gates.ts` and the CLI.

The registry owns the parity launch on build-verify, the phase requires the chosen variant, all four blueprint inputs agree with page assembly, SKILL.md preserves the optional input, and the prose command is removed. The ignore template and its instructions agree. No AREA.md or lesson file changes are present, so the changed-AREA path-listing and lesson-retirement rules have no targets. No additional documented-behavior conflict or dead pointer was found.

The default-route cut, direct build-verify refusal without a mockup, existing-project ignore limitation and directory-input currency limitation are stated design/plan boundaries. They do not add findings here.

## Test-Change judgment

The appendix lists every trailer in `8ca0e66d85d6a1ce37428870992ae106dab40e05..HEAD`. Judged against the brief's input-change, binding and prose-removal outcomes, the Buffalo byte comparison and design P7:

- `44f7c40f10` and `dfecb9b590` cite the new gate/input contract and obsolete prose expectation. The deleted final criterion-6 assertion is explicitly authorized by the brief. The retained absence test covers the new state.
- `a3e084a10b` cites the brief's required-in-phase, optional-in-skill contract. The lint exception changes the expectation to that locked contract and was covered by the final suite run.
- `48384d5625` and `a6e1e6048e` cite the prescribed fixture moves. Independent byte comparisons confirm the source for those relocations. The new destinations and no-op fixture implement the named input/no-op outcome. The no-op trailer calls it criterion 6, but the supporting outcome is brief criterion 3 and the CLI bullet. This mistaken ordinal does not obscure the source or change behavior.
- The script trailer describes its actual self-test edits and product changes. The installed `src/test-files.ts` classifies the paths under `test/` and `tests/`; it does not classify the script itself merely because it contains self-tests, contrary to the report's wording. Its extra trailer is harmless. No changed existing assertion lacks a supporting brief outcome or real source. F1 concerns proof evidence, not trailer coverage.

## Nits and operator actions

None. No reusable Nit or new lesson is held. No credentials, paid sessions or operator action are needed for F1.

## Test-Change trailers

```text
44f7c40f10b885c3983ebb1a2aeda22f8e467696
Test-Change: verify-variant-parity.ts self-test reads expect.json message needles from parity.log (harness only; no product behavior changes)
Test-Change: gate-route-binding-live-list.test.ts gains the parity registry-shape and launch tests and its build-verify handoff inputs gain chosen_variant_path because parity joins verification-gates.json and chosen_variant_path becomes required on build-verify in this leaf
Test-Change: gate-route-binding-replay.test.ts deferred set gains scripts/verify-variant-parity.ts because the recorded transcript predates the parity registry entry this leaf adds
Test-Change: one-gate-path.test.ts drops the parity assertion from criterion 6, corrects its title, and gains the post-build-gate.md parity-prose absence test because this leaf moves parity into the gate runner and deletes the hand-run step
Test-Change: validate-handoff-schema.test.ts gains the chosen_variant_path refusal test, the LEAF_DECLARED_INPUTS required row, and the input in the forms_path refusal handoff because chosen_variant_path becomes required on build-verify in this leaf
Test-Change: gate-input-sources.test.ts build-verify handoffs gain chosen_variant_path because it becomes a required build-verify input in this leaf
Test-Change: blueprint-phase-split.test.ts gains the four-blueprint development-build-verify chosen_variant_path binding test because the parity gate is its binding consumer in this leaf

dfecb9b590b13fdd73272cf4ea7ecec706be752b
Test-Change: .claude/hooks/tests/blueprint-phase-split.test.ts parity-mockup-scope plan: gains the four-blueprint development-build-verify chosen_variant_path binding test because the parity gate is its binding consumer in this leaf
Test-Change: .claude/hooks/tests/gate-input-sources.test.ts parity-mockup-scope plan: build-verify handoffs gain chosen_variant_path because it becomes a required build-verify input in this leaf
Test-Change: .claude/hooks/tests/gate-route-binding-live-list.test.ts parity-mockup-scope plan: gains the parity registry-shape and launch tests and the handoff input because parity joins verification-gates.json in this leaf
Test-Change: .claude/hooks/tests/gate-route-binding-replay.test.ts parity-mockup-scope plan: deferred set gains scripts/verify-variant-parity.ts because the recorded transcript predates the parity registry entry this leaf adds
Test-Change: .claude/hooks/tests/one-gate-path.test.ts parity-mockup-scope plan: drops the parity assertion from criterion 6, corrects its title, and gains the parity-prose absence test because this leaf moves parity into the gate runner
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts parity-mockup-scope plan: gains the chosen_variant_path refusal test, the LEAF_DECLARED_INPUTS required row, and the input in the forms_path refusal handoff because chosen_variant_path becomes required on build-verify in this leaf
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-layout-box/dist/index.html parity-mockup-scope plan: byte-verified walk fixture content from Buffalo stash@{0} covering the still-failing layout case under walk semantics

a5c6c13b1a9ac53932d5df455201fe848ba45fea

032a7bc46a1ad1cfc0659ec4c7e3f972babc1148

f5c90becc2638fbcc3ce6e66815f9c4bcd2ec7b2

a3e084a10b97774a2df50fe48a24d84d054d87d4
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts parity-mockup-scope brief: chosen_variant_path becomes a required input in phases/build-verify.md while dev-build-astro/SKILL.md keeps it optional because the default route and direct mode may carry no mockup (design P7/D6, locked); the lint's completeness expectation is wrong for this deliberate shape, so the conflict joins KNOWN_REQUIRED_OPTIONAL_CONFLICTS with its reason

48384d56253946aa3c7dc4fcd6fc69913e8f30c8
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/empty-record/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/empty-record/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/external-dependency/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/external-dependency/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-double-init/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-double-init/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-end-state/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-end-state/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-fallback-never-runs/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-fallback-never-runs/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-js-off-hidden/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-js-off-hidden/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-layout-box/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-layout-box/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-reduced-motion-hidden/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-reduced-motion-hidden/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unresolvable-target/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unresolvable-target/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/interaction-triggered/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/interaction-triggered/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/late-reveal/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/late-reveal/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/plain-css/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/plain-css/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/relative-asset-url/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/relative-asset-url/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/scroll-reveal/manifest.json parity-mockup-scope brief input change: the fixture file moves to _variant-code/manifest.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/scroll-reveal/record.json parity-mockup-scope brief input change: the fixture file moves to _motion-record.json with contents byte-unchanged (git rename at 100% similarity); no expectation, content or behavior changes

a6e1e6048e30561a226eaabed1227ba4f1505b92
Test-Change: .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts parity-mockup-scope plan D9 and U1 brief: the script is the leaf-owned product harness; the walk parity-scope bytes, the item-8 dual-reading message, the plan-time message-needle assertion machinery, the CLI matrix self-tests and the no-variant-code skip land here — the file is both product and test surface and every change is the leaf outcome cited
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/composition-owned-changes/manifest.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/composition-owned-changes/record.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-action-hidden/manifest.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-action-hidden/record.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-missing-selector/manifest.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-missing-selector/record.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unknown-action-arg/manifest.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unknown-action-arg/record.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/mobile-viewport-scenario/manifest.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/mobile-viewport-scenario/record.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/state-class-unmatched/manifest.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/state-class-unmatched/record.json parity-mockup-scope brief input change: the walk-copied fixture file moves to its new layout location with contents byte-unchanged (git rename at 100% similarity)
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/composition-owned-changes/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/composition-owned-changes/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-action-hidden/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-action-hidden/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-missing-selector/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-missing-selector/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unknown-action-arg/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unknown-action-arg/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/mobile-viewport-scenario/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/mobile-viewport-scenario/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/state-class-unmatched/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/state-class-unmatched/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/empty-record/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/empty-record/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/external-dependency/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/external-dependency/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-double-init/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-double-init/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-end-state/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-end-state/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-fallback-never-runs/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-fallback-never-runs/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-js-off-hidden/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-js-off-hidden/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-layout-box/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-layout-box/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-reduced-motion-hidden/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-reduced-motion-hidden/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unresolvable-target/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-unresolvable-target/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/interaction-triggered/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/interaction-triggered/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/late-reveal/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/late-reveal/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/plain-css/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/plain-css/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/relative-asset-url/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/relative-asset-url/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/scroll-reveal/_motion-record.json parity-mockup-scope brief input change: the record lands at the library-root location, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/scroll-reveal/_variant-code/manifest.json parity-mockup-scope brief input change: the manifest lands inside _variant-code/, byte-identical to the file it renames
Test-Change: .claude/skills/dev-build-astro/test/variant-parity-fixtures/no-variant-code/expect.json parity-mockup-scope brief criterion 6: new fixture file carrying exactly { "expect": "noop" }, the no-op contract the CLI matrix binds

```
