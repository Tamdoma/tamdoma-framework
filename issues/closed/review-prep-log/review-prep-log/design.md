# Design: review-prep-log

## Binding decisions, verbatim

From `issues/chart/review-prep-contract/forks/inventory-source.md`, A's pick under autopilot, 2026-10-22: 1a. `prepare-rendered-review.ts` takes the review-prep handoff path, and after `batch-lane.ts create` succeeds it writes the handoff's `outputs.log_path` as a log-facts log (`skill`, `result: DONE`, `coverage: complete`, `inventory` listing each affected site's `08-review/capture/manifest.json`, `08-review/review-manifest.yaml`, `_batch-assignments.yaml` and each created handoff, all literal). The route doc says the worker writes no second log. The inventory contract states entries are literal repo paths, with no patterns.

- Rejected 1b, the script prints paths and the worker copies them: the worker copy is the step that failed twice.
- Rejected 1c, the hook expands globs: a glob proves nothing about which files exist.
- Rejected a hook message change: `obligationSatisfied` already refuses a pattern entry.

From `issues/chart/review-prep-contract/forks/parked-digest-recovery.md`, A's pick under autopilot, 2026-10-22: 1a, build no new recovery route. With the producer fixed, the same authorized handoff reruns and passes, which `verification-gate-failure.ts` already allows, and `freshness-predicates.ts` keeps refusing unauthorized parked-handoff changes. Rejected 1b, a scoped resume-state re-arm route.

From `issues/chart/review-prep-contract/forks/split.md`, A's pick under autopilot, 2026-10-22: two standalone issues, one leaf each. This leaf owns #359. `audit-route-steps` owns #363 and is excluded here.

From the leaf review (`issues/chart/review-prep-contract/slots/leaf-review-B.md`), A's pick under autopilot, 2026-10-22:

- B1: the handoff path is optional. `.claude/workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts` (two calls) and `run-satellite-cadence-capture.ts` run review-prep as a bare script phase with only the network ID and no dispatched handoff, so they have no log to write. They stay unchanged. Requiring the argument would make this leaf rewrite live-run harnesses it cannot prove without live runs. (A) Standing dissent (B): own those callers and migrate each to pass a review-prep handoff.
- B2: the log is written on every successful return, including the early return when every unit is already finished and no batch is created. (A,B)

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

- This is a bug fix. Criterion 1 is the red-first reproduction in the skill's own fixtures (`.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`), which already drive `prepareRenderedReview` through `withCaptureStub`. Criteria 2 and 3 are its consequential edge and negative cases.
- No machinery is built. The capture stub and temporary network fixtures already exist.
- No browser or live run is needed. Capture is stubbed in the existing fixtures, and this leaf changes what happens after capture.

## Leaf architecture

Owned surfaces:

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`: `main` argument parsing, and the log write on every successful return of `prepareRenderedReview`, including its early zero-work return. `prepareRenderedReview` returns or receives what the log needs. (A,B)
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`: command line and the no-second-log rule.
- `.claude/hooks/infrastructure/log-facts.ts`: the inventory sentence of the contract text.
- `.claude/skills/_shared/log-facts-contract.md` and `.claude/workflow/templates/skill-log-template.md`: the same sentence.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: criteria 1 to 3.

Exclusions:

- `.claude/hooks/infrastructure/deliverable-verification.ts`, `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` and `.claude/hooks/validation/freshness-predicates.ts` are unchanged.
- `SKILL.md` Process Steps 1 and 3, `preflight.ts`, `post-audit.ts` and `audit-core.ts` belong to `audit-route-steps`.
- `verify-rendered-review.ts` is unchanged.
- The satellite replay harnesses named under B1 are unchanged. Each keeps calling the script with only the network ID. (A)

States the change alters, with their consumers:

- The CLI shape. Consumers: the route doc, which passes the handoff path, and the four replay-harness calls named under B1, which pass only the network ID and keep today's behavior. (A,B)
- Who writes the review-prep log. Consumer: `obligationSatisfied` and the log-facts parse in `.claude/hooks/infrastructure/log-facts.ts`, which read `outputs.log_path` after the worker returns.
- Open for the plan: reuse the log-facts frontmatter shape `verify-rendered-review.ts` writes near its `gateLog` block, or a shared writer if one already exists. Do not add a second writer when one exists.
- Open for the plan: the exact handoff paths `batch-lane.ts create` prints are repo-rooted. Confirm `obligationSatisfied` resolves them as written.
- Open for the plan: on a halt, check what the route's halt rule expects the worker to write, and keep that behavior.
- Open for the plan: whether `log-facts-contract.md` is generated from `log-facts.ts` or hand-kept, and whether a test compares them.
- Open for the plan: `08-review/review-objective.md` and `08-review/request.json` are also written. List them in the inventory only if the run produces them every time.
