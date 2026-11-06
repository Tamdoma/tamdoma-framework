# Review B: loop-extra-pages

Date: 2026-11-05
Phase: check.review
Base: `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7`
Reviewed head: `b496c7497217657d5f8bcd2fc82c98acbdaf3a61`
Verdict: **fix**

## Findings

### F1 — Canonical path collisions overwrite staged pages

Location: `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts:51`, `:174`.

The page parser preserves `./` segments and the served map compares unnormalized strings. The copy destination uses `join()`, which normalizes them. Consequently, different map keys can write the same file.

Criterion 4 explicitly requires a served-path collision with another entry to halt before copying. Reproduction through the real generator and stager uses two outside source roots, each containing different `product.html` bytes:

```json
[
  {"root":"<extra>","served_prefix":"pages","pages":["product.html"]},
  {"root":"<other>","served_prefix":"pages","pages":["./product.html"]}
]
```

Run the normal round-2 generator and stager with this record. Both exit 0. The stager reports both `pages/product.html` and `pages/./product.html`, but the single physical `pages/product.html` contains the second source's bytes. This violates criterion 4 before the evidence gate subsequently stops publication.

The same cause also breaks a valid noncolliding input: a single `pages: ["./product.html"]` stages successfully, then the evidence gate rejects the generated card because the filesystem records `pages/product.html`. Relative pages with a `.` segment are not excluded by the locked input contract. This hits criterion 1.

Use one canonical relative path representation in the shared resolver, gallery, and map before collision comparison or copying. Add a red-first reproduction covering the actual target collision. The existing two-entry collision test writes `copy.html` in the second root but requests missing `zeta.html`, so its nonzero assertion can also pass on a missing-file error if collision detection breaks.

Evidence: E1, cases `alias-collision` and `dot-relative-page`.

### F2 — Explicitly declared HTML dependencies are rejected

Location: `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts:202`.

The dependency loop rejects every HTML dependency other than its current entry without checking whether the dependency is itself a declared page.

Criterion 1 requires the declared extra pages and their dependencies to stage. Criterion 4 and design 3a limit the HTML rejection to files entering **only** through another page's dependency closure, rather than the recorded pages.

Reproduction through the real pipeline: an outside root contains `product.html` with `<iframe src="details.html"></iframe>`, plus `details.html`. The input explicitly declares `pages: ["product.html", "details.html"]` under `served_prefix: "pages"`. The generator succeeds and emits cards for both pages. The stager exits 1:

> details.html … enters the publish set only as a dependency of pages/product.html

That diagnosis is false because `details.html` is explicitly recorded. The valid publish cannot complete. Check dependency membership against the complete declared served/source page set, while retaining the existing undeclared-HTML refusal and collision checks.

Evidence: E1, case `declared-html-dependency`. The existing test covers only undeclared HTML, so it misses this failure.

## Verification

All cited logs were read back with `akrogon log`.

| ID | Kept evidence | Result |
|---|---|---|
| E1 | `check review-B-page-contracts-executed: 0 implementation/check-review-B-page-contracts-executed-1793880957068-2544958.log` | Observation harness completed all three local scenarios. It records each child exit separately: alias collision incorrectly stages with exit 0, declared dependency incorrectly exits 1, and dot-relative input incorrectly fails evidence. The harness exit is not a passing product assertion. Temporary roots were cleaned. |
| E2 | `check rerun-extra-pages: 0 implementation/check-rerun-extra-pages-1793880638986-2520963.log` | 18/18 existing new cases pass, but do not cover F1/F2. |
| E3 | `check rerun-connector-tests: 0 implementation/check-rerun-connector-tests-1793880643130-2521380.log`; `check rerun-connector-fixtures: 0 implementation/check-rerun-connector-fixtures-1793880643831-2521950.log` | 22/22 connector tests and 65/65 fixture cases pass. |
| E4 | `check rerun-font-selftest: 0 implementation/check-rerun-font-selftest-1793880645885-2522459.log`; `check rerun-skills-scan: 0 implementation/check-rerun-skills-scan-1793880646106-2522525.log` | Existing font cases plus all four recursive cases pass. Skill scan reports 94 compliant. |
| E5 | `check cheap: 0 implementation/check-cheap-1793880664144-2522691.log` | Implementation's configured `akrogon verify` run was green at `6e2528ebed`. No planned test or runner was skipped, filtered out, or disabled in this diff. |
| E6 | `check review-B-final-scope: 0 implementation/check-review-B-final-scope-1793881026259-2546210.log` | Reviewed head and `6e2528ebed` have identical tree `5b6c163b6c694a5b7daec4de8c1de908bc07a1d2`. The extra head commit is empty and adds trailer metadata. Recorded green proofs postdate the latest test/helper/fixture changes and remain applicable. Worktree clean. |

Planning's fail-before evidence was read from `implementation/check-extra-pages-tests-1793877174001-1391445.log`: original final-only behavior fails the added gallery/staging/evidence cases. The implementation's fixture corrections preserve the intended outcomes. No proof-command correction or new external operation was needed.

The initial `review-B-page-contracts` invocation supplied Python through stdin, which the capture runner did not forward. It produced no observations and supplies no proof. E1 is the completed execution. The initial scope search's exit 1 came from no matching reference-file paths through symlinked skill directories, not a test failure. References were subsequently read at their resolved installed paths.

## Criteria and documentation audit

C1/C4 are blocked by F1/F2. C2 is supported by the evidence-order and real restyle script cases. C3/C7 retain the existing final-only and active-set fixture coverage, and the duplicate gallery picker is removed. C5's two mismatch directions pass. C6's recursive font cases and unchanged mockups-dir self-tests pass.

Read the changed behavior's live documentation in `publish.md`, `restyle.md`, `SKILL.md`, and the upload prefix contract in `integrations/lens/README.md`, following `docs/reference-index.md` and `.claude/skills/AREA.md`. Publish input serialization, omission cleanup, both flags, evidence order, state ownership, and both staged font calls match the design. The stager's documented collision and closure-only rejection promises are broken by F1/F2. No `AREA.md` or lesson file is changed. No dead-pointer finding.

## Test-Change trailers

Audited `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7..HEAD` against `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

| ID | Commit and trailer | Judgment |
|---|---|---|
| T1 | `51897ba1f6`: `Test-Change: .claude/skills/dev-lens-connector/test/selection-publish.test.ts plan D1: the round-1 picker assertion pivots from the deleted galleryVariantFiles to the shared intendedHtmlFiles reader; other assertions unchanged` | Accepted. Locked D1 deletes the duplicate picker. The shared-reader assertion and real gallery CLI assertion still guard the selection outcome. |
| T2 | `b84bbbb27b`: `Test-Change: .claude/skills/dev-lens-connector/test/extra-pages.test.ts worker mismatch: zeta's stylesheet ref lived outside pages-src (the stager correctly halted ESCAPE), and _font-delivery.json must come from presentation font_delivery since the generator deletes a bare file; refine fixture repaints index for round 2 under the card-equality gate` | Accepted against criteria 1/4/5 and the actual generator lifecycle. Changes correct fixture inputs and add the real round-2 gallery step. Existing expected outcomes are retained. |
| T3 | `b496c74972`: `Test-Change: .claude/skills/_shared/scripts/check-font-delivery.ts plan decisions D5: publish-dir self-test cases and checkPublishDir wiring declared in the criterion-proof commit 51897ba1f6; production body added in 17a691e6d2 implementing the declared interface` | Consistent with D5. This production script does not match the path rule. Its self-test additions do not change existing expectations. |

There are no other Test-Change trailers. The changed `scripts/verify-connector-fixtures.ts` also does not match the path rule, but its fixture correction was reviewed above. New fixture files require no existing-test trailer.

## Operator actions

None. All proof activity was local. No paid or live operations, no grant usage, and no retained external fixtures.

## Disposition

Request `check.repair` with verdict `fix` for F1/F2. No code changes or commits made during review.

## 2026-11-05 check.repair B

Repair start: `b496c7497217657d5f8bcd2fc82c98acbdaf3a61`.
Repaired head: `d2939bbfed10e02bfc49179aa38859a37b5456b9`.
Read both reviews: A has no Fixes or operator actions. B's F1/F2 are repaired below. These are the first repairs of these findings.

### Repairs and commits

- F1: `39caa185dd38726cdc5c13d275f483388404c100` commits one CLI reproduction test. `a6f835fa936c658dee4bc3489eab0c18c8e67792` normalizes extra-page paths and served prefixes in the shared parser using `node:path.normalize`. The gallery and stager now receive the same canonical paths. The test covers valid dot-relative publication, evidence agreement, a collision between two existing sources, and preservation of the prior staged bytes and sentinel when the collision is refused.
- F2: `4b77059257b3b00ced0cc48d5e8130b20673c319` commits one CLI reproduction test. `d2939bbfed10e02bfc49179aa38859a37b5456b9` checks HTML dependencies against the complete declared served-page set. Existing served-to-source registration still rejects different sources for one target. The test proves that an iframe's explicitly declared target stages and remains in gallery order.
- Before F2, added the required dated line under `plan.md`'s Implementation notes: design 3a explicitly requires declared-page membership, which D2's closure instruction omitted. No other plan text or design decision changed.

Both reproduction commits carry a `Test-Change` trailer for `.claude/skills/dev-lens-connector/test/extra-pages.test.ts`, citing the finding, operator input/content, and criteria 1/4. No existing assertion, expectation, or fixture was changed. No additional tests were written.

### Fail-before and pass-after evidence

| ID | Evidence | Result |
|---|---|---|
| P1 | `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1793881305533-2551082.log` | Before F1, collision test expects exit 1 but staging exits 0 and reports both aliased paths. |
| P2 | `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1793881316339-2551407.log` | After F1, the same test passes all eight assertions. |
| P3 | `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1793881351187-2552522.log` | Before F2, declared `alpha.html` is falsely rejected as closure-only and staging exits 1 instead of 0. |
| P4 | `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1793881365751-2553005.log` | After F2, the same test passes all five assertions. |

Commands for P1/P2: `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts -t 'canonical page paths'`. Commands for P3/P4: the same file with `-t 'declared HTML dependencies remain'`. Red runs were the reproduced leaf defects, not unrelated failures.

### Planned proof on the repaired committed head

| ID | Command and evidence | Result |
|---|---|---|
| P5 | `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts`; `check repair-B-extra-pages: 0 implementation/check-repair-B-extra-pages-1793881387382-2553507.log` | 20/20, including every original planned case and both new reproductions. This supplies planned proof authored before B's repair. The undeclared-HTML refusal remains green. |
| P6 | `bun test --isolate ./.claude/skills/dev-lens-connector/test/selection-publish.test.ts ./.claude/skills/dev-lens-connector/test/restyle.test.ts ./.claude/skills/dev-lens-connector/test/gallery-fonts.test.ts`; `check repair-B-connector-tests: 0 implementation/check-repair-B-connector-tests-1793881387587-2553509.log` | 22/22. Round-1 selection, final-only loops, dependency layouts, restyle, and gallery fonts remain green. |
| P7 | `bun ./.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`; `check repair-B-connector-fixtures: 0 implementation/check-repair-B-connector-fixtures-1793881387533-2553508.log` | 65/65. |
| P8 | `check repair-B-final-diff: 0 implementation/check-repair-B-final-diff-1793881412794-2556407.log` | Diff whitespace check passes, worktree clean, only the stager and two added reproduction tests changed. Commit sequence and trailers inspected. |

All P1–P8 logs were read back with `akrogon log`. Changed staging/parser inputs triggered reruns of criteria 1–5/7 and their gallery/restyle consumers. P5 also reran the criterion-6 font cases. The separate font self-test's source, helpers, fixtures and inputs did not change, so its earlier green proof remains valid. No proof-command correction, new machinery, live call or paid stage was required.

For the move to merge, `akrogon verify` completed successfully on the committed repaired head:

```text
verify leaf d2939bbfed10e02bfc49179aa38859a37b5456b9: green
```

Verify run: `4b5fb21b-8331-4c62-af54-2f1aaee9c26c`. Only configured leaf checks ran. No merge checks were run by this repair pass.

### Handed to A

None. No test-expectation correction, locked-decision change, missing proof case, or operator action remains among the Fixes.

### Remaining review notes

B retains no reusable Nit requiring a lesson write. A's N2 path-alias concern is covered by F1. A's duplicate-card and repeated-skipped-path observations remain nonblocking and require no repair for the stated criteria.

All temporary fixture roots were cleaned by the existing test helper. No external resources or grants were used. F1/F2 are closed, and the leaf is ready for the merge phase.


