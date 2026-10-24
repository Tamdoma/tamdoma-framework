# Review B: satellite-upgrade-recovery

Date: 2026-10-23. Phase: check.review. Verdict: **ready**.

Base: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`.
Reviewed head: `361100c5ccaa550e469ca065c44f92a7557edd89`.

## Scope and findings

Reviewed the complete six-file diff against brief criteria 1–3, locked design, plan D1–D7 and implementation report. Debate is off, so no positions/rebuttal artifacts are expected. No peer review was read. No Fixes, Nits or operator actions.

The built upgrade-listed branch now plans the upgrade version without consulting the build record. Parsing, module/profile checks, theme-mode checks and the plan-before-write structure remain intact. The non-target and built-unlisted branches are unchanged. Existing planned-version occupancy grouping remains intact.

Both pre-loop catch sites append through the existing ledger writer and rethrow the original error. The RVU deferral still reaches the per-site loop without an early receipt. The dev_source guards cover both new calls. Failure receipt fields match D3, including code/message, input hash and site_id. Ledger write failures propagate.

Opened the unchanged parent SKILL.md, phases/run subroutine and kit quickref, and traced planFavicons, appendPhaseLog and the status consumer. No documented behavior changed: the implementation fulfills the existing failed-ledger-entry contract. The status consumer filters by site_id, so null-site assignment failures remain network-level receipts rather than per-site halt reasons. Null site_id is explicitly required by locked design and D3 and is not an additional acceptance criterion. No AREA.md or lesson file changed.

## Verification evidence

Read these retained logs back with `akrogon log`:

| Proof | Retained result |
| --- | --- |
| Unit fail-before | `check va-unit-recovery: 1 implementation/check-va-unit-recovery-1792741535300-1795304.log` |
| E2E fail-before | `check e2e-upgrade-recovery: 1 implementation/check-e2e-upgrade-recovery-1792741542863-1804804.log` |
| Current unit proof | `check va-unit-recovery: 0 implementation/check-va-unit-recovery-1792741854772-2060141.log` — 3 pass, 0 fail |
| Current E2E proof | `check e2e-upgrade-recovery: 0 implementation/check-e2e-upgrade-recovery-1792741863103-2065448.log` — 2 pass, 0 fail |
| Full assignment suite | `check va-full: 0 implementation/check-va-full-1792741698718-1978201.log` — 36 pass, 0 fail |
| Full render suite | `check run-render-sites-full: 0 implementation/check-run-render-sites-full-1792741784576-2001292.log` — 18 pass, 0 fail |
| Full favicon suite | `check favicon-e2e-full: 0 implementation/check-favicon-e2e-full-1792741799442-2010728.log` — 14 pass, 0 fail |
| Required checks receipt | Report records `akrogon verify` on reviewed head: `verify cheap: 0 implementation/check-cheap-1792741905554-2076869.log`; read back the retained log |

Paths above are relative to this leaf. The red logs exercise the deleted matches-neither rejection and absent planFavicons receipt. The current proof commands combine the plan's test-name filters with alternation, preserving the planned files and cases. Both current proof runs postdate the final fixture correction and product commit. No planned test or runner configuration was skipped, disabled or changed. Full favicon suite includes all four modified tree comparisons and predates no change to that file.

Criterion 1 checks seed/review/fixture migration, preserved profile/slots/source, actual render/build version and repeat assignment identity. Criterion 2 checks target module/profile rejection and the unlisted mismatch, with assignment/build records unchanged. Criterion 3 checks exactly one failed network-build receipt, original raised code, zero site-render receipts, site_id handling, dev_source silence and RVU deferral. The tests invoke real functions and the existing fixture runner rather than mocking the unit under test.

No rerun was needed: current criterion proof and required-check evidence exist, and review changed no code. `git diff --check` passed and the code worktree was clean.

## Test-Change trailers

Checked the path rule in the installed akrogon repository's `src/test-files.ts`. All four changed existing test paths match its `test` segment rule. Trailers in base..HEAD:

- `b093a1cfc`: `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — added three prepass cases, no existing expectation changed. Accepted.
- `b093a1cfc`: `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — added two criterion tests, no existing expectation changed. Accepted.
- `b093a1cfc`: `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — added fixture lanes, no existing lane changed. Accepted.
- `b093a1cfc`: `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` — four plan-halt tree comparisons exclude the intentional ledger write, citing brief criterion 3. Accepted. Other artifacts remain compared and the new receipt test verifies the ledger change.
- `089592b52`: `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — changes site-3's planted pair to avoid two protected holders colliding before the deferred-RVU leg. The trailer cites actual duplicate-pair halt output. Accepted: it corrects fixture input without weakening the expected RVU outcome, and the current E2E proof runs afterward.

## Review traces

- `check review-context: 0 implementation/check-review-context-1792741957178-2202075.log`
- `check review-diff: 0 implementation/check-review-diff-1792741962461-2207604.log`
- `check review-contracts: 0 implementation/check-review-contracts-1792741972656-2216539.log`
- `check review-evidence-paths: 0 implementation/check-review-evidence-paths-1792741982482-2219926.log`
- `check review-proof-metadata: 0 implementation/check-review-proof-metadata-1792742002998-2234007.log`
- `check review-doc-surface: 0 implementation/check-review-doc-surface-1792742017821-2244841.log`

The first diff trace attempted `src/test-files.ts` in framework, where it does not exist. The contracts trace then read the rule from the installed akrogon checkout. The metadata trace attempted an incorrect phases/run path; the doc-surface trace read the actual subroutines/phases/run.md. Neither lookup was a product check or criterion proof.
