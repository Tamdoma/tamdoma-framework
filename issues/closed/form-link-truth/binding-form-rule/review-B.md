# Slot B review · binding-form-rule

2026-11-21 · Initial check.review

- Base `45c0e04784eb0e6f1627c743f91f0a9be7fad71b`
- Reviewed head `fe1369b88fa866a7e104441668274d5677351a38`
- Verdict `fix`

## Fix

**F1 · Criterion 1 needs a committed extraction case for a shown blank submit label.** The brief names both CLI boundaries. The composition suite asserts `blank-shown submitLabel` in `marker-missing-submit`. In the extraction suite, `form-optional-unshown/fixture.json` exercises only the passing case, `pass-action-literal`, `pass-bracketed-cta` and `fail-action-link` all populate the submit label, and `fail-blank-shown` checks a different prop. An extracted entry that leaves a shown submit label empty is therefore unguarded at the extraction boundary. The suite would still pass if extraction dropped that specific finding while leaving composition checking intact. This matters at `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:1034`, where extraction applies its own filtering to `blank-shown` findings.

The current checker behaves as required. Using a temporary copy of `pass-action-literal` with `sections.form.submitLabel = ""`, the existing extraction fixture runner verified exit 1 and exactly one finding, `plumbing form blank-shown submitLabel dev-extract-batch`. Add this case to the existing runner's committed inputs and rerun `bun run test:check-extracted-entries` on the resulting head. The existing runner and fixtures can exercise the missing case.

## Verification

- `check impl-criteria: 0 implementation/check-impl-criteria-1795258732902-1043383.log`. Candidate CLI proof covers C1 and C2–C4, including the form branch selected through either shown or bound props.
- `check impl-extraction: 0 implementation/check-impl-extraction-1795258744272-1049089.log`. C1's passing side is verified at the extraction CLI boundary.
- `check impl-replays: 0 implementation/check-impl-replays-1795258772596-1064602.log`. The five C5 replay suites reported 330 pass, 0 fail.
- `check cheap: 0 implementation/check-cheap-1795258829590-1098484.log`. The configured check completed successfully as recorded in the implementation report and timings.
- Main-behavior failures are preserved in `implementation/check-plan-criteria-clean-1795258608420-988080.log` and `implementation/check-plan-extraction-case-1795258479516-957937.log`. The required sweep placement, shown arm, props arm and required filter proofs each failed with their deliberate break. The implementation ran the planned commands on the reviewed head with no runner changes or skipped cases.
- `check review-b-extracted-blank-submit: 0 implementation/check-review-b-extracted-blank-submit-1795259015842-1307620.log`. The first probe exited before invoking the checker because the temporary input edit addressed the wrong JSON level. The corrected probe used `sections.form`. Both runs completed with logs, and their temporary fixture directories were removed.
- Local fixture and replay runs only. No grants or paid or live launches.
- The product diff follows the locked rule. The required form-prop sweep remains independent of form classification and still honors `outside`. For a formless binding, the existing link branch enforces the label paired with a valid target. No documented behavior changed. Reviewed the candidate-binding contract, composition validator, extraction coverage and form provisioning docs from the repository index and skill entry points.

## Test-Change trailers

Both trailers are in `80f2245ce25ada9c221dbfa8e08dc63af15f3e60`. These are the only changes to pre-existing paths matched by Akrogon's test-file rule.

- `Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/form-unwired/composition.json binding shows action+submitLabel so shown-loop findings keep their source (criterion 4, contracts.md pick 4)`. Accepted. The brief explicitly calls for this change, and the input matches the Buffalo source byte for byte. The original two findings still hold.
- `Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/marker-missing-submit/composition.json binding shows submitLabel (criterion 4, contracts.md pick 4)`. Accepted. The brief explicitly calls for this change, and the input matches the Buffalo source byte for byte. The original blank-label finding and unverified delivery record still hold.

## 2026-11-21 · check.repair

Reviewed both initial passes against `fe1369b88fa866a7e104441668274d5677351a38`. Slot A reported ready. The temporary extraction run in F1 confirmed the product behavior on this head. The remaining work is a committed proof case for criterion 1.

### Handed to A

- F1 · Criterion 1 requires a shown, blank `submitLabel` to fail at the extraction boundary. Add a run to the existing `bun run test:check-extracted-entries` fixture runner using the `pass-action-literal` composition and an entry with `sections.form.submitLabel = ""`. Assert exit 1 and exactly one `plumbing form blank-shown submitLabel dev-extract-batch` finding, then run the suite on the committed head and record the result. The existing runner supports this case through its `runs[]` input.

## 2026-11-21 · check.review after check.fix

- Base `45c0e04784eb0e6f1627c743f91f0a9be7fad71b`
- Prior reviewed head `fe1369b88fa866a7e104441668274d5677351a38`
- Reviewed repair head `1a1df8eca3674224755db56ea844144cff82df89`
- Verdict `ready`

F1 is resolved. The committed `fail-blank-submit-label` fixture uses the real extraction CLI. It shows `submitLabel` in the composition, sets the extracted label to an empty string, and asserts exit 1 with exactly one `plumbing form blank-shown submitLabel dev-extract-batch` finding. The repair adds fixture inputs only. No documented behavior changed.

- `check fix-blank-submit-break: 1 implementation/check-fix-blank-submit-break-1795259231340-1379511.log`. With submit props skipped by the shown loop, the new case failed because the CLI exited 0.
- `check fix-extraction-green: 0 implementation/check-fix-extraction-green-1795259249445-1386700.log`. The case passed after the deliberate break was reverted.
- `check recheck-extraction: 0 implementation/check-recheck-extraction-1795259380459-1411640.log`. The full extraction suite passed on the committed repair head, including both criterion 1 cases.
- `check cheap: 0 implementation/check-cheap-1795259293004-1389337.log`. Green leaf verify run `f36894c3-3be5-428e-bc06-4d79c76c7d1c` checked `da1b95912f` before the message-only amend. Its tree `b60e10b1955cb773cbb5f2b3a5b04b3e749baf65` matches the reviewed head.
- Candidate CLI and replay proof inputs are identical to the prior reviewed head. The prior green runs stand. All verification used local checks with zero grant use.

The repair's ten `Test-Change:` trailers match the ten added fixture paths and cite F1, which traces to the brief's criterion 1. Existing test expectations are preserved.

```text
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/component-map.json new case for review-B F1 (brief criterion 1: shown blank submitLabel still fails); no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/components/comp-section-form.astro new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/composition.json new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/data/page.json new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/fixture.json new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/ia.md new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/log.md new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/manifest.yaml new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/writer-manifest.yaml new case for review-B F1; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-submit-label/writer/plumbing.md new case for review-B F1; no existing expectation changed
```
