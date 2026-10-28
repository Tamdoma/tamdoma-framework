# Leaf review B

## F1. State the repaired behavior in the criteria

`brief.md`, “Done-criteria”, criterion 1 requires suites to finish without failing tests, and criterion 2 describes an assertion passing. The shapes require observable results within ownership, with test execution recorded as proof. The current wording also makes every hidden downstream failure part of criterion 1, although ownership names only specific setup calls.

Evidence: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, “Leaf files” and “Preflight and validation”; draft `design.md`, “Leaf architecture”; `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts`, `setupContentFixture`; `.claude/skills/dev-build-emdash/test/import.test.ts`, `beforeAll`.

Replace the complete “Done-criteria” section with:

> ## Done-criteria
>
> 1. Content and import fixture preparation supplies the existing `inputs/composition-maps` directory to write-profile, and profile generation succeeds with its required-argument and conversion-fit checks unchanged.
> 2. Seed-build verification accepts the shared fixture's two gallery images by source with their metadata, using expectations independent of the production media-plan helper.
> 3. CLI launch verification completes through gate closure after the real post-import liveness probe receives HTTP 200 and `text/html` from GET `/`. Unexpected stub paths continue to return 404.

Keep fail-before/pass-after and complete six-file execution in the design's proof instructions.

## F2. Correct the liveness implementation path

`design.md`, “Leaf architecture”, names `scripts/deploy-core.ts` as though it belonged to dev-build-emdash. The implementation belongs to the sibling dev-cf-workers-deploy skill.

Evidence: `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, import of `checkLiveness` from `../../dev-cf-workers-deploy/scripts/deploy-core`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `checkLiveness`.

Replace:

> `scripts/deploy-core.ts` `checkLiveness` needs status 200 and a `text/html` content type.

With:

> `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `checkLiveness` needs status 200 and a `text/html` content type.

## F3. Align proof and the issue index with bounded repair ownership

The design requires a full-directory run without naming a property the six-file proof cannot establish. Meanwhile, `ISSUE.md` promises the conversion suite passes, but the design explicitly leaves failures outside the six unrepaired. That promise exceeds the contract. A required full-directory proof would need a corresponding whole-run outcome and ownership decision.

Evidence: draft `design.md`, “Binding decisions, verbatim”, final proof bullet and “Leaf architecture”; draft `ISSUE.md`; binding `repair-scope.md`, “Taken”, decisions 1 and 2; `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, “Standing design lines”, cheapest-sufficient-proof and slow-run rules.

Replace the full-directory proof bullet with:

> - The final report records the complete six-file run on the committed leaf head, its exit status, artifact path, and green wall time. This leaf makes no claim that the entire conversion directory passes.

Replace the index entry with:

> - [emdash-test-contracts](emdash-test-contracts/brief.md): repair stale fixture setup, media-plan expectations, and launch liveness responses to match the current EmDash contracts.

## F4. Bound repairs discovered after setup succeeds

The design says any newly exposed stale expectation with a product commit is corrected in scope, but ownership lists only four files and specific changes within them. The hidden tests include content consumer files outside that list. An implementer must not infer permission to edit them.

Evidence: draft `design.md`, “Leaf architecture”, owned surfaces and second “Open for the plan” item; binding `repair-scope.md`, “Taken”, decision 2 requires classification and reporting, not unrestricted additional repair; `.claude/skills/dev-build-emdash/test/content-update.test.ts`, `beforeAll` and later tests consuming `setupContentFixture`.

Replace that open item with:

> - Whether the tests behind the four setup failures pass once setup works. Run all six files completely and classify every newly exposed failure by cause. Additional repairs are limited to stale contracts within the four owned files. Failures requiring edits elsewhere are reported and not suppressed or repaired here. If such a failure prevents proving a done-criterion, end the pass failed under implement-issue rules.
