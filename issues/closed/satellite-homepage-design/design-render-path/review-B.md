# Review B: design-render-path

Date: 2026-10-23
Base: `2fea010578747fcdcb273524262d362b71e4e785`
Reviewed head: `9ff4d046fae9397e836e1a5bed489cd8d701c761`
Verdict: **fix**

Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was edited or committed. No paid or live external action was needed.

## Fixes

### F1. Saved serif font stacks fail rendered review

`verify-rendered-review.ts:339–341` calls the historical `fontStack(family)` helper for design fonts, ignoring the manifest's `fallback`. `designStylesheet` emits that fallback. The existing production-render fixture itself chooses `Display Serif` with `fallback: serif`, so its stylesheet emits `'Display Serif', serif`, but review expects `'Display Serif', sans-serif`. `page-measure.mjs:148` measures the full computed stack and `measuredProfileFailures` compares the full stack, so the matching saved design is rejected as `RENDERED_PROFILE_DEFECT`.

Source: the saved design produced by `design-render-e2e.test.ts:155–171`, also representative of the unrestricted serif families explicitly allowed by design D9. Consequence: a correctly rendered designed homepage cannot pass the existing review gate. Violates brief criteria 2 (different design/profile families pass) and 7.

Evidence: `check review-b-font-repro: 1 implementation/check-review-b-font-repro-1792761333370-2186805.log`, read back with `akrogon log`. The proof calls the real stylesheet generator, expectedDesignProfile and measuredProfileFailures with the fixture's family/fallback. Output: `emitted: "'Display Serif', serif"`, `expected: "'Display Serif', sans-serif"`, `failures: ["design_profile field heading_family differs"]`. This is a direct code-caused red, so no unrelated-failure retry applies. Temporary inputs were removed in finally.

Derive the design expectation from its actual emitted stack. Add the missing planned review-path proof: matching saved-design capture passes and a planted mismatch fails. Current design-review-profile tests only call expectedDesignProfile and therefore miss this integration defect. The report's criterion-7 claim does not establish the planned requireProfileMeasured outcome.

### F2. Thirty earlier frozen renderer folders changed

The diff changes `runtimes.json` in every earlier frozen folder, adding Bun 1.4.4. For example, `renderers/1.10.3/runtimes.json` changes from `["1.4.3"]` to `["1.4.3", "1.4.4"]`. The report calls this sweep bookkeeping and also claims earlier folders are byte-identical. Those statements cannot both satisfy the locked result.

Source: the actual freeze/runtime registration sweep in this branch. Consequence today: the earlier frozen artifacts are different from the base. Brief criterion 1 explicitly requires **every earlier frozen folder** to be byte-identical, and design D18 repeats that boundary. Passing rendered expectation hashes does not prove folder byte identity.

Evidence: `check review-b-frozen: 0 implementation/check-review-b-frozen-1792761333498-2186999.log`, read back with `akrogon log`, lists the 30 earlier changed paths and their 2-added/1-removed diffs. `review-b-measure` also records the exact 1.10.3 diff. Restore the earlier folder bytes and prove the required historical runs under the permitted runtime arrangement. Changing this locked requirement belongs to A, not a repair-seat interpretation.

### F3. The halt proof runs the product before its before-snapshot

`test/render-fixture-run.ts:2328–2367` now calls the production resolver for every designed target before `callRender` takes its initial tree snapshot at :2398. It catches all resolver failures and deliberately keeps their writes. The broken-binding test then reads a repair file that can already exist before the production render invocation it purports to test.

Source: every broken-design case through the real fixture runner, including the new criterion-3 test. Consequence today: resolver writes are moved outside the observation window, so unexpected writes made by that resolver are present on both sides of the comparison. The assertion also does not establish that the production invocation created the repair request. This weakens the required halt evidence and executes the unit under test during setup. The Test-Change citation says it was required for tree identity, but the brief requires outputs to remain unchanged while explicitly requiring the repair request to be written. It does not require pre-running production code to make the entire tree unchanged.

Evidence: `check review-b-diff: 0 implementation/check-review-b-diff-1792761252164-2170469.log` and `check review-b-validation: 0 implementation/check-review-b-validation-1792761309092-2174734.log` trace the new pre-pass, snapshot placement and repair assertion. Inspecting the code establishes the contamination directly.

Remove this resolver pre-pass. Observe the actual invocation and account explicitly for the one permitted repair-file write while proving existing build outputs remain unchanged. Demonstrate the request starts absent and is produced by that invocation. Any correction of the existing snapshot expectation is handed to A under the repair split.

### F4. Script and manifest halt proofs omit output preservation

Brief criteria 4 and 5 require the named bad inputs to halt before outputs are replaced. The plan maps both to production e2e cases with tree/output preservation. The final e2e file has only four cases: render, chrome parity, broken binding and rerender. Script/handler/javascript and manifest-version negatives are tested only by calling resolveHomepageDesign in design-render.test.ts. That function neither owns nor replaces dist, so those tests cannot detect replacement before its caller invokes validation.

Source/scenario: the exact negative designs named by criteria 4 and 5, not an additional speculative case. Consequence today: no test catches failure of the output-preservation part of these done-criteria. The report substitutes unit halts for the planned production-boundary observation without proving the same result.

Evidence: `check review-b-measure: 0 implementation/check-review-b-measure-1792761280632-2172584.log` contains both test files. `check proof-unit: 0 implementation/check-proof-unit-1792760687585-2014052.log` and `check proof-e2e2: 0 implementation/check-proof-e2e2-1792761060505-2096054.log`, both read back, confirm which cases actually ran. Add these cases through the existing runner, checking named halt/file and preserved existing outputs. This needs cases the existing runner supports, not new machinery, and belongs to A under the repair split.

## Verification and scope

- Reused and read back the implementation's kept green logs: `proof-hash` (7 tests), `proof-unit` (8), `proof-e2e2` (4), `proof-render-suite2` (1115), `proof-expect2` (all historical versions and scenarios), `proof-review` (4) and `u3-audit` (57). Their full filenames are recorded in implementation/report.md and the implementation directory. The hash tests cover control-field exclusions, mutation staleness and old-record compatibility. The expectation sweep proves output compatibility, not F2's folder invariant.
- Read back `implementation/check-cheap-1792761177829-2157095.log`, the report's green akrogon verify evidence. No full-suite rerun was needed: the subsequent two commits only add commit-message citations, and no code changed during review.
- `check review-b-setup: 0 implementation/check-review-b-setup-1792761291593-2173404.log` ran the configured locked setup before the additional dependency-using proof.
- The additional font proof is red for F1. The audit command's current result is appended below.
- Opened the changed behavior's documentation: dev-render-satellite/SKILL.md and rendered-review-verify.md, plus docs/reference-index.md and the skills AREA entry. Their designed-homepage behavior is reviewed above. No AREA.md changed in this diff, so no changed-AREA path inventory applies. No lessons were removed. No unresolved Nit or operator-only item is held.
- `review-b-docs` exited 1 because its final `rg --files -g test-files.ts` found no akrogon source file in this framework repo. This was a read/search command, not a test/check failure. The installed command's rule was subsequently read from `/home/ivan/Work/infra/akrogon/src/test-files.ts` in `review-b-font-contract` (exit 0).

## Test-Change trailers in base..HEAD

Listed from `git log 2fea010578747fcdcb273524262d362b71e4e785..HEAD`, kept in `review-b-context`. Applied the path rule in akrogon's src/test-files.ts.

1. `7a24e78ce`: build-record.test.ts fixture gains design and expected key count grows to thirteen. Valid schema-interface update, required by criterion 6. Existing assertions remain functional.
2. `be387aa52`: design-render-e2e.test.ts palette probe reads the run root instead of immutable seed. Valid source correction: the design is written into that clone.
3. `cbe025ddc`: design-render-e2e.test.ts inner-page probe derives the contact URL from the sitemap. Valid source correction: the fixture pools contact slugs.
4. `e9d224a73`: photo-gate.test.ts spare steering sites avoid the planted migrated pair on both dimensions. Valid fixture correction for the renderer-version seed rotation described in the report. It preserves the intended assertion rather than weakening it.
5. `e9d224a73`: design-render-e2e.test.ts hero assertions use existing hero sections after removal of the added marker. Valid restoration of the pre-existing rendered-byte contract.
6. `e9d224a73`: fixtures/no-photos-page.html restored to base bytes after removal of site-hero. Valid restoration, with no final changed-file diff for that fixture.
7. `34d37478d`: render-fixture-run.ts citation for the resolver pre-pass. Rejected as evidence for the changed setup: F3 explains why it conceals effects the proof must observe.
8. `9ff4d046f`: fixtures/renderer-expectations/1.11.0.json freeze/re-freeze citation. Valid new-version expectation recording, not replacement of an earlier version's expected output.

The new tests' initial red runs are recorded in plan.md. The report's final e2e/unit runs follow the relevant test changes. F1 and F4 identify missing acceptance observations despite those green runs.

Current audit rerun: `check review-b-audit: 0 implementation/check-review-b-audit-1792761443564-2192980.log`, read back with akrogon log. Ran the exact `bun run test:audit-satellite-network` command, including its fixture runner and test directory. It passes, including historical rendered-profile mismatch cases, but contains no designed-homepage gate pass/mismatch case to resolve F1.

## check.repair — 2026-10-23

Starting head: `9ff4d046fae9397e836e1a5bed489cd8d701c761`. Read both initial reviews. No operator-only action is open. No model or outside stage was launched.

### Repaired

- **review-A F1:** added one reproduction test for broken binding → repaired input → successful resolution → absent obsolete request. Test commit `be95600df`; fix commit `a1dd41044`. The shared resolver now removes the request after all bindings validate, covering network pre-pass, source pipeline and frozen pipeline through the same function. Re-froze only the new 1.11.0 bundle and closure. Search `repair-b-clear-search` confirmed there was no existing cleanup and that the resolver owns the request writer. This is an initial repair, not a repeated failed repair. The plan's Implementation notes now name the request-lifecycle completion required by design D13.
- **review-B F2:** commit `25f614dc5` restores all 30 earlier runtime manifests to their base bytes. The configured `bun run test:renderer-expectations` uses the project's pinned Bun 1.4.3, which is already allowed by those manifests. Its normal expectation sweep registered that proven runtime in the new 1.11.0 manifest only. No earlier renderer or expectation was widened, and no runner/proof-command correction was needed.

### Repair evidence

All cited logs below were read back with `akrogon log`.

- Setup: `check repair-b-setup: 0 implementation/check-repair-b-setup-1792761566708-2212820.log`, configured install under the install lock before dependency-using proof.
- A F1 before: `check repair-b-request-red2: 1 implementation/check-repair-b-request-red2-1792761582730-2213824.log` — 8 pass, the new regression fails because the obsolete request still exists. After: `check repair-b-request-green: 0 implementation/check-repair-b-request-green-1792761592036-2214569.log` — all 9 pass. The eight pre-existing planned cases also pass, so acceptance is not solely a test written by the repairing seat. The first attempted run (`repair-b-request-red`) lacked Bun's leading `./` and matched no file. It is not bug evidence; red2/green use the identical corrected explicit file path.
- Freeze: `check repair-b-refreeze: 0 implementation/check-repair-b-refreeze-1792761599245-2214954.log`. No expectation file changed.
- B F2 before: `check repair-b-frozen-before: 1 implementation/check-repair-b-frozen-before-1792761688007-2275559.log`. After: `check repair-b-frozen-after2: 0 implementation/check-repair-b-frozen-after2-1792761701546-2278107.log`. Both use `git diff --exit-code <base> -- renderers :(exclude).../1.11.0`, directly comparing every earlier frozen file with the base. The first restoration command supplied Python through stdin, which run-check does not forward; it made no changes and its following comparison stayed red. `repair-b-restore-frozen2` passed code with `-c`, restored 30 paths and produced the cited green comparison.
- Historical proof after restoration: `check repair-b-expect-restored: 0 implementation/check-repair-b-expect-restored-1792761718769-2278367.log`, exact planned `bun run test:renderer-expectations`: all 31 versions, current-source parity and both named scenarios pass on pinned Bun 1.4.3.
- Hash compatibility: `check repair-b-hash: 0 implementation/check-repair-b-hash-1792761625298-2217247.log`, 7 pass.
- Audit/profile regressions: `check repair-b-audit: 0 implementation/check-repair-b-audit-1792761695220-2217246.log`, exact planned `bun run test:audit-satellite-network`, fixtures plus 57 tests pass.
- Initial full renderer run: `check repair-b-render: 1 implementation/check-repair-b-render-1792761684625-2217245.log`. It began concurrently with the first expectation sweep before that sweep registered pinned Bun 1.4.3 for the freshly rebuilt 1.11.0 bundle. Fifteen integration cases refused `RENDERER_RUNTIME_UNTESTED` (tested: 1.4.4). Commit `25f614dc5` includes the sweep's proven 1.4.3 registration. This is an identified leaf-input cause, not a known-red or unrelated-flake exemption. The exact renderer command is rerun on that committed input below.

### Handed to A

- **review-B F1:** correcting `expectedDesignProfile` to honor manifest fallback also requires correcting the existing `design-review-profile.test.ts` assertion `fontStack("Fraunces")`, which currently encodes the wrong sans-serif fallback. Exception: correction of a test expectation. Also complete criterion 7's matching/mismatching designed-homepage capture cases through the existing rendered-review fixture tools. No new machinery is needed. B leaves this finding unmodified rather than landing a partial fix that makes the existing planned test red.
- **review-B F3:** remove the runner's resolver pre-pass and correct the existing whole-tree identity assertion to account for the permitted repair-file write while proving prior outputs stay unchanged. Exception: correction of a test expectation. The existing runner provides before/after tree snapshots and supports the case. Prove the repair file starts absent and is created by the actual production invocation.
- **review-B F4:** criteria 4 and 5 lack script/handler/javascript and unknown-manifest-version halt cases observing preserved outputs through existing render-fixture-run.ts + designedSeed/runChild helpers. Exception: missing cases supported by existing machinery; A owns those additions.

B wrote only the one reproduction test for review-A F1. No existing assertion, fixture expectation, design decision or proof command was corrected. No code was delegated. The three handed findings remain blocking, so this pass requests check.fix, not merge.

Final committed repair head: `25f614dc588affd765631afd8705f044c39678ec`.

- `check repair-b-render2: 0 implementation/check-repair-b-render2-1792761790172-2282225.log`, read back: exact planned `bun run test:render-satellite`, 1116 pass / 0 fail, including the existing four production-design e2e cases and the eight original design unit cases. No case was filtered or disabled.
- `check repair-b-final-state: 0 implementation/check-repair-b-final-state-1792761826365-2336945.log`: clean worktree, no whitespace errors, and every earlier frozen folder still matches the base after the historical sweep and renderer tests.
- Required gate: `verify cheap: 0 implementation/check-cheap-1792761845332-2335944.log`, read back with akrogon log; `verify leaf 25f614dc588affd765631afd8705f044c39678ec: green`. No merge_checks were run.

## Re-check after check.fix — 2026-10-23

Base: `2fea010578747fcdcb273524262d362b71e4e785` (unchanged).
Prior reviewed head: `9ff4d046fae9397e836e1a5bed489cd8d701c761`.
B repair handoff: `25f614dc588affd765631afd8705f044c39678ec`.
Reviewed head: `5b14c62dffaefbcfa532974cae9e33034c1a3093`.
Verdict: **ready**.

Reviewed A's repair diff from the B handoff. Independently computed `git range-diff <base>..<prior reviewed head> <base>..<reviewed head>`: the original ten commits are unchanged; only the seven recorded B/A repair commits were added. No rebase conflict resolution or main-branch changes require review. Evidence: `check recheck-b-context: 0 implementation/check-recheck-b-context-1792763629806-2557849.log` and `check recheck-b-final-evidence: 0 implementation/check-recheck-b-final-evidence-1792763669371-2560336.log`, both read back.

### Finding disposition

- **F1 closed:** `designFontStack` supplies the manifest family and fallback to both stylesheet emission and review expectations. The frozen bundle contains the same helper. The corrected serif expectation and real rendered-review gate fixtures cover matching and mismatching captures. `fix-f1-unit-red2` and `fix-f1-capture-red` establish the original rejection; their green counterparts establish the repair. The final unfiltered audit run includes both capture cases and all four profile unit cases.
- **F2 remains closed:** independently compared all earlier frozen folders against the base after A's proof runs. No differences. The final expectation sweep reproduces all 31 versions, current-source parity and both historical scenarios.
- **F3 closed:** the runner no longer calls the resolver before taking its snapshot. The broken-binding case requires the repair request to begin absent, appear during the production invocation and be the only tree change. The deliberate premature-token-write experiment makes this assertion fail.
- **F4 closed:** four added production-runner cases cover script, handler, javascript URL and unreadable manifest version. Each asserts its halt code and identical before/after trees. The premature-token-write experiment turns all four red; the final e2e run passes all eight cases.

Review-A F1's request cleanup remains covered by the final nine-case resolver suite. No new defect, unresolved Nit or operator action was found in the repair.

### Verification read back

All following kept logs were read through `akrogon log`. No code changed during this review, so the current green proofs were reused rather than rerun.

- `check fix-f1-unit-red2: 1 implementation/check-fix-f1-unit-red2-1792762822513-2423370.log`; `check fix-f1-unit-green: 0 implementation/check-fix-f1-unit-green-1792762860973-2425573.log` (4 pass).
- `check fix-f1-capture-red: 1 implementation/check-fix-f1-capture-red-1792762817726-2423041.log`; `check fix-f1-capture-green: 0 implementation/check-fix-f1-capture-green-1792762861262-2425576.log` (matching capture passes, planted mismatch rejected).
- `check fix-f34-break-red: 1 implementation/check-fix-f34-break-red-1792762846897-2424455.log` (all five output-preservation assertions detect the planted write).
- `check fix-e2e-143: 0 implementation/check-fix-e2e-143-1792763305658-2469264.log` (8 pass); `check fix-render-suite: 0 implementation/check-fix-render-suite-1792763374055-2470864.log` (1120 pass).
- `check fix-expect: 0 implementation/check-fix-expect-1792763392020-2525203.log`; `check fix-hash: 0 implementation/check-fix-hash-1792763117055-2451368.log` (7 pass); `check fix-unit: 0 implementation/check-fix-unit-1792763117175-2451370.log` (9 pass).
- `check fix-audit-suite: 0 implementation/check-fix-audit-suite-1792763462890-2528963.log` (full fixture runner plus 57 unit tests).
- Required committed-head receipt: `verify cheap: 0 implementation/check-cheap-1792763570858-2548354.log`, matching the report's `verify leaf 5b14c62dffaefbcfa532974cae9e33034c1a3093: green`.

These runs follow the latest relevant test/helper/product changes. No planned tests or runner configuration were disabled or filtered in the final suites. The earlier host-Bun runtime refusal is superseded by the unfiltered production-path and historical proofs under the registered 1.4.3 runtime, not counted as a passing or known-red check. No merge_checks were run.

### Test-Change trailers and documentation

The base..HEAD trailers listed above remain applicable, except the rejected pre-pass is now removed. B's `be95600df` reproduction is a new test; `a1dd41044` cites its existing design-render.test.ts change against review-A F1's repaired-input lifecycle. A's `a55e9e51f` carries four trailers: render-fixture-run.ts removes the contaminated setup (F3); design-render-e2e.test.ts corrects the snapshot contract and adds the required halt cases (F3/F4); design-review-profile.test.ts corrects the fallback expectation against emitted CSS (F1); run-fixtures.ts adds gate cases (F1). Each source justifies the change under akrogon's `src/test-files.ts` rule. No other repair commit changes an existing matched test file.

Opened the existing renderer and rendered-review behavior docs. Their saved-design contracts agree with this repair. No AREA.md changes or lesson removals occur in the repair. The added runtime lesson records the observed environment diagnosis. `recheck-b-scope` used an incorrect documentation lookup path; this was a read/search error, resolved by opening the actual `subroutines/phases/rendered-review-verify.md` in `check recheck-b-doc-contract: 0 implementation/check-recheck-b-doc-contract-1792763676822-2560782.log`. No product check failed during this re-check.

Code worktree is clean, whitespace checks pass, and earlier frozen folders match the base. No code was edited or committed. Requested next phase: merge.
