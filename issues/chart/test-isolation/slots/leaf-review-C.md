# test-isolation leaf review: slot C

Date: 2026-12-02. Read as implementer: ISSUE.md, brief.md, design.md, readiness.yaml, state.yaml, and the fork's `## Findings` and `## Taken`. One probe ran in the session scratch folder, with no window. No framework test was run.

Four disagreements. No pick is re-opened. Every binding decision has a home in the design.

## L1 · Proof tests have no legal home in the skills tree (criterion not meetable as owned)

Design `## Binding decisions`, "How it applies here": "Each done-criterion is proven by its cheapest real boundary, a `bun test` child process started by a test at the repo root". Owned surfaces say only "new or extended tests that prove the criteria".

Evidence: `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` fails when any test under `.claude/skills` or `.claude/workflow` passes `test` in a spawn call. It skips `.claude/hooks/` and three files by name (`playback-launch-failure.test.ts`, `fixture-dispose.test.ts`, `late-case.test.ts`). It is not an owned surface.

Effect: a proof test that starts a `bun test` child is legal only under `.claude/hooks/tests/` or inside `fixture-dispose.test.ts`. Criterion 4's per-site proofs sit naturally beside the skills-tree callers, where they would turn that scan red.

Fix: the design names `.claude/hooks/tests/` as the home for every child-runner proof, or adds `no-test-respawn.test.ts` to the owned surfaces.

## L2 · Missing consumer of the re-exec

Design `### Q1 re-exec`, "Nested callers" lists `rerun-named-failures.ts`, `parallel-selftest-exit.test.ts`, `fixture-dispose.test.ts` and `late-case.test.ts`.

Evidence: `.claude/hooks/tests/scratch-root-inventory.test.ts`, test "coverage fixture drivers leave no .tmp or generated files inside the committed fixture trees", runs `['bun', 'test', './.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts']` with `cwd: ROOT` and no `--isolate`. It will be re-run with `--isolate --no-orphans`. It asserts on the fixture tree while a concurrent copier runs, so it is timing-sensitive.

Fix: add it to the consumer list. It is the second single-file root caller beside `late-case.test.ts`.

The other nested callers I checked already pass `--isolate`: `context-acceptance-consumer-lock.test.ts` and `chain-timeout.test.ts`.

## L3 · Criterion 3 cannot be proven the way the design says

Criterion 3: "every test case in the design's cover list gives the same result as with the default `TMPDIR`."

Design: proofs run "over scratch test files written outside the checkout", and "No hand-copied list of the cover or site files goes into a test."

These conflict. A scratch-file test shows the ceiling works for a synthetic fixture. It cannot show the 7 named cases. Showing those needs the six real hook test files run with `TMPDIR` inside a worktree, which is a one-time observation, and the criterion then names test cases by reference.

Fix: word the criterion on the behaviour (a fixture or plain folder under the temp folder gets git's "not a git repository" error when `TMPDIR` is inside a git worktree), and move the 7-case run to the implementation report as an observation.

Feasibility note (probe): a root `bun test` accepts a test file by absolute path outside the root and still loads the root preload. The scratch-file form works.

## L4 · Three criteria name tests or need named suites green

- Criterion 1, last sentence: "The order recorded as failing on 538f99ce31 ... passes in both orders." That order is three named hook test files (fork `## Findings`: phase-advance-decisions, checkpoint-skip, declared-output-window, 189 pass). It holds only while those files keep their module-top leak, and it needs all 189 cases green.
- Criterion 4, second sentence: "A green run of the worker-response suite leaves no fixture root". It names a suite and needs it green. That suite does a full site install (`cache-response.test.ts`: "about 55,000 files").
- Criterion 2, last bullet: "Tests that start detached children pass the same under a plain multi-file run". The design's three sites include `browser-owner.test.ts` (script timeout 240000, launches chromium, `headless: true`) and the local-dev tests (full install each). The criterion needs those suites green on the host.

Fix: keep each as an observation in the implementation report. State the criteria on behaviour: files that leak env, a global or cwd do not affect later files in either order; a root created by a helper that boots a worker is gone after the file ends; a detached child started by a test is treated the same in both run forms, or is killed at run end by design.

## Checked, no disagreement

- Site list: all six entries match the code. `worker-response.test.ts` has `requireFromSite("miniflare")`, an `await import(...)` and `Bun.serve` between the create and its `try`. `upload-review-rejection.test.ts` has the sync `requireFromFixture("miniflare")` there. `cache-response.test.ts` and `cache-provider.test.ts` register `afterAll` directly after the create and are rightly absent.
- Cover list: 7 cases in 6 files, all through `node:child_process`.
- Plain `--preload` callers: the first non-flag argument is the preload path, so the block does not act.
- `teardown-timeout.test.ts` constraint on site 1 is stated.
- readiness.yaml and state.yaml: nothing to add.
