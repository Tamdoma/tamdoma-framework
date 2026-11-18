# Review B: fidelity-state-specimens

Date: 2026-11-17. Phase: check.review. Verdict: **fix**.

Base: `7aa04d702ba1dedc95d59c649c7784e724982570`.
Reviewed head: `8b0cad0c8c4da4faa893caeaee0deaa3d3f599c8`.

## F1 — Fix: criterion 1 has no positive multi-specimen test

Locations: `fidelity-library-multi-specimen/fixture.json:3`, `fidelity-library-wrap-synth/fixture.json:3`, and `internal-gate-function.test.ts:218-228` under the existing dev-build-astro fixture/test paths.

Both fixtures containing a valid second-specimen match declare `expectStatus: "fail"`. The multi-specimen fixture also lacks a component for `absent`; wrap-synth retains the missing `mini` root and mockup tag mismatches. Neither fixture excludes a library tag/class mismatch for `comp-block-duo`. The added mutation test asserts rejection, not successful acceptance. Consequently a verifier that always compares against the first specimen passes every fidelity test while rejecting the valid second specimen.

This directly misses brief done-criterion 1's outcome: a wrapper with two specimens passes strict mode when the built component matches one. It also contradicts plan D4's promised passing wrap-synth fixture and the verification section's claim that a pick-first regression turns the tests red. The source of the requirement is the named criterion and #641's real multi-state component libraries. The current consequence is that the required acceptance outcome can regress undetected by its entire planned proof command. This is a missing criterion proof, not a request for broader edge coverage or a claim that the current selection code is defective.

Evidence: in a temporary copy of the verifier, replace only
`const authority = matched || roots.find((s) => s.tag === compStrippedTag) || roots[0];`
with `const authority = roots[0];`. Run the existing test file with `-t fidelity`, redirecting its verifier constant to that copy and preserving the original fixture/recording paths. Result: **13 pass, 0 fail, 7 filtered out**, including both multi-specimen fixtures. The reviewed worktree was unchanged and the temporary directory was removed automatically.

`check b-review-pick-first-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-fidelity/fidelity-state-specimens/implementation/check-b-review-pick-first-proof-1794936484327-1693043.log`

Required repair: use the existing fixture runner to add an isolated positive multi-specimen case that exits 0 when specimen two matches. Show that the same case fails when selection is deliberately reduced to specimen one, then rerun the planned fidelity suite on the repaired head. Correct the plan/report's proof claims. This requires the missing positive case with existing machinery; check.repair's handoff rule assigns that case to A. Any changed existing expectation also belongs to A under that rule.

## Other review results

The selection implementation preserves the zero-root error, matches tag plus the existing non-erroring class comparison, and uses the first tag-compatible specimen for a failure diagnostic. The per-file loop now checks every marker while retaining duplicate-key and dynamic-marker refusals. No additional concrete product defect found.

Criterion 2's recorded choice is supported: `implementation/report.md` explicitly removes the one-marker-per-file refusal for lack of a source. The component-spec format and wrapper rules in `design-create-components/kit/contracts.md`, `libraries/naming-convention.md`, and component-build's marker instructions require the name mapping, not a per-file count. The new multi-section-file fixture exercises the removed refusal and now passes. No contradictory fact or omitted binding source found in that choice.

Opened the unchanged `dev-build-astro/subroutines/phases/fidelity-gate.md` and its component-build/contract references. They do not require one specimen per wrapper or one marker per file, nor pin the removed ambiguous-root text. No documentation correction is needed. No `AREA.md` or index file changes occur in the reviewed diff. No lesson removal occurs.

## Verification evidence

Read the kept logs using `akrogon log`:

- Planning fail-first: `check-c1c2-red-fail-first-1794936112260-1534395.log`, exit 1, four failing cases on old behavior. The wrap-synth assertion was subsequently narrowed from excluding every `duo` mention to excluding its missing/ambiguous-root diagnostics. This red run does not establish the missing positive outcome in F1.
- Final pre-refresh proof: `check-c1-green2-1794936183998-1565982.log`, 13 fidelity tests pass; `check-full-file-fidelity-1794936205421-1578644.log`, 20 tests pass.
- Current-head proof: `check-post-rebase-fidelity-1794936303117-1644303.log`, all 20 tests pass after the clean refresh, including both recordings. This includes every case selected by the planned `-t fidelity` command. No planned test, runner configuration, or recording was skipped, filtered out of that full-file run, or disabled in the diff. No proof-command correction requiring an equivalence exception was recorded.
- Configured verification: `check-cheap-1794936335334-1647495.log`, exit 0 per the matching timing record and report's green verify receipt on the reviewed head. No code changed afterward, so the configured checks were not rerun during review.
- Review setup: `check b-review-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-fidelity/fidelity-state-specimens/implementation/check-b-review-setup-1794936437139-1683228.log`. The configured install ran under its install lock before the diagnostic test.
- Review diagnostic: `check b-review-pick-first-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-fidelity/fidelity-state-specimens/implementation/check-b-review-pick-first-proof-1794936484327-1693043.log`, read back in full. The intentionally broken verifier leaves all 13 fidelity tests green, establishing F1. An earlier `b-review-pick-first` run used stdin, which run-check did not forward; its empty completed log is not proof. The corrected invocation passed the diagnostic program with `python3 -c`.

No current changed test/helper/fixture postdates the post-refresh green proof. No unexplained red configured check requires retry or known-red disposition.

## Test-Change trailers

Commit `d80c876f8668b31a137361654ed7f4a89a902482` contains both trailers required for modified existing test paths by installed `src/test-files.ts`:

```text
Test-Change: .claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-wrap-synth/fixture.json comp-block-duo rework: the fixture still asserts the unchanged missing-root error on comp-block-mini while the duo case changes expectation from 'ambiguous root' error to silent pass (matches specimen two), pinning the post-K5 contract.
Test-Change: .claude/hooks/tests/internal-gate-function.test.ts adds one materialize-and-break test asserting a no-match specimen reports a Library authority tag mismatch without 'ambiguous'.
```

The first expectation change is authorized by brief criterion 1/design K5 and #641. The mini/nested/alias assertions remain. However, its claimed passing duo coverage is insufficient as F1 shows. The second adds the planned no-match test and changes no existing assertion. The two new fixture files need no old-file trailer. The product commit changes no test file.

## Grants and counts

`readiness.yaml` has `grants: []` and `retained: []`; status lists no environment requirement or `Missing:` value. The leaf's check files and timing entries account for local Bun/install runs, including the diagnosed first green attempt. There is no covered paid or live operation, unexplained paid activity, or count overrun. Review launched only local setup and a temporary-copy diagnostic. No grant count line or live cleanup proof applies.

## Operator actions and nits

None. No commits or product/test edits made during review. F1 is the sole blocking finding.

## 2026-11-17 — check.repair

Read both initial reviews against unchanged head `8b0cad0c8c4da4faa893caeaee0deaa3d3f599c8`. A records no Fixes; B's F1 is the only Fix. A's N1 is deferred and does not authorize a library-missing-component behavior change.

No Fix belongs to B's implementation scope: F1 lacks a positive case that the existing fixture runner can already execute. The check.repair rule explicitly assigns missing cases to A. No machinery, grant, or operator action is missing. No code, test, plan, or report edits and no commits were made. Existing verification and the pick-first diagnostic remain applicable to this unchanged head; no checks were rerun during this handoff.

### Handed to A

- **F1:** Brief criterion 1 needs an isolated two-specimen wrapper whose build matches specimen two and whose strict verifier invocation exits 0, using the existing `materializeFixture`/fixture-descriptor runner in `.claude/hooks/tests/internal-gate-function.test.ts`; add that missing case, show it turns red under first-specimen-only selection, rerun the planned fidelity suite, and correct the plan/report's coverage claims. Exception: a missing case supported by existing runner/helpers belongs to A; any correction of existing test expectations also belongs to A.

Next phase requested: `check.fix`, slot A. F1 remains open pending that repair.

## 2026-11-17 — check.review after check.fix

Verdict: **ready**. F1 is resolved. No new Fixes, Nits, or operator actions.

Prior reviewed head / repair base: `8b0cad0c8c4da4faa893caeaee0deaa3d3f599c8`.
Reviewed repair head: `d6f9c285a605b514384ada1b8d288d3b7a81cdd2`.
Target base remains `7aa04d702ba1dedc95d59c649c7784e724982570`.

Reviewed only the repair diff: commit `d6f9c285a` adds `fidelity-library-multi-specimen-pass/fixture.json`. No existing assertion, runner, product file, helper, recording, or configuration changed. The report records no rebase during check.fix, and the target merge-base is unchanged, so there is no refreshed range requiring range-diff.

The new fixture isolates one wrapper with two tag/class-distinct specimens, builds specimen two, and expects strict exit 0. Its mockup tag/classes match the build, so unrelated mockup failures cannot mask acceptance. The existing fixture runner materializes this descriptor and calls the real verifier. The plan's corrected discrimination paragraph and the report's check.fix section acknowledge why the previous fail-expecting fixtures were insufficient and identify the new proof.

Read both repair logs in full through `akrogon log`:

- `check fix-f1-red-pick-first: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-fidelity/fidelity-state-specimens/implementation/check-fix-f1-red-pick-first-1794936695856-1907734.log`: selecting `roots[0]` makes the new positive fixture fail at its exit-status assertion with library tag/class mismatches. The other 13 fidelity tests pass. This proves the new case catches the F1 regression.
- `check fix-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-fidelity/fidelity-state-specimens/implementation/check-fix-f1-green-1794936699321-1909358.log`: all 14 fidelity tests pass after restoring selection, including the new positive fixture, the no-match test, the missing-component case, the multi-marker removal case, and recorded fidelity replay. The command retains the planned `-t fidelity` scope. No later fixture/helper change appears in the repair.

Configured checks also passed on the repaired committed head, as recorded by the report's `verify leaf d6f9c285a605b514384ada1b8d288d3b7a81cdd2: green` result and the matching `cheap` timing entry (exit 0). Read the kept verification output at `implementation/check-cheap-1794936732735-1912432.log` through `akrogon log`. The deliberate-break red is explained by the intentional mutation and requires no known-red disposition. No missing or stale proof requires another test run during review.

The repair's trailer is:

```text
Test-Change: .claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-multi-specimen-pass/fixture.json new fixture, check.fix B F1: criterion 1 lacked a positive two-specimen case; red under pick-first selection, green on the specimen-matching head.
```

It accurately cites F1 and brief criterion 1. The fixture is new, so no modified-old-test expectation needs additional justification. Initial trailers retain the judgments above.

Reopened the unchanged fidelity-gate parity instructions. No documented behavior changed in the repair. No AREA.md, index, or lesson file changed. Criterion 2's accepted verdict is unchanged. B holds no reusable Nit to record. Repair check logs match their local-run timing entries, with no paid/live operation or unexplained count. Worktree is clean; no review commits or code edits were made.
