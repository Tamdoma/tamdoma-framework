# Design: drop-source-text-pins

## Binding decisions, verbatim

Copied from the chart `issues/chart/issue-loops/`. A's picks and corrections are A's under the operator's Full autopilot grant (2026-12-02), never operator words.

### Signposts (forks/signposts.md, Taken, excerpt)

2a: Delete checks that pin source form rather than runtime behavior, and duplicate vetoes.

### Hook gates, question 3 (forks/hook-gates.md, Taken with the 2026-12-02 correction)

Answer 3a: delete every source-text assertion, with no conversion. Runtime tests that execute the hook stay. Foreclosed: 3b (convert some into runtime tests: tests for properties no recorded regression shows).

Cases to delete, by title. `verification-gates.test.ts`: "skill-completion.ts does not contain skipVerificationGates", "skill-completion.ts does not contain execSync", "the gate executor uses spawnSync", "the gate executor uses process.execPath for bun binary", "skill-completion.ts consumes verification before core progression dispatch", "deliverable verification remains deferred until after verification gates in the extracted flow", "deliverable verification is guarded by !verificationGatesFailed", "shared-promotion failure blocks advancement in posttool-core.ts", "gate consume fails closed: applicability errors and unrun gates block", "the gate executor supports evidence gate type". `hook-runtime-overhead.test.ts`: "deliverable verification rename is wired through runtime", "skill-completion wraps commitStepOutputs in a fail-open boundary". Tests that run hook code or read settings.json stay.

Pitfall avoided: deleting a test that guards a real past regression. The leaf names, for each deleted case, the runtime test that still catches the same harm, or states that the case only pinned source text.

Standing design's line on false or outdated expectations covers these cases: a text match never ran the behavior it was added for, so each is deleted with its reason and none is converted (B,C, leaf review 2026-12-02).

Exclusions: no replacement shape check, lint rule or source scan is added. Acceptance currency and `log-collision` belong to the other two leaves.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md.

Interpretation: the deletions are judged as one batch. Each is a false expectation deleted with its reason, and the report names the runtime test that covers the same harm where one exists. No test is added.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/verification-gates.test.ts`, `.claude/hooks/tests/hook-runtime-overhead.test.ts`.

No product code changes. Open for the plan: for each case, its runtime coverage, recorded in the implementation report.
