# Slot B: leaf contract disagreements

Binding decisions are accepted as recorded. These findings concern delivery of that contract.

## F1. Name the package owner and connect the new proof to existing verification

Evidence: draft `design.md`, “Leaf architecture / Owned surfaces,” assigns a test script to “its package.json,” but `.claude/skills/dev-build-astro/package.json` does not exist. The repository root `package.json` owns `test:sb-motion-astro`, `test:motion-coverage`, and the `framework:verify:*` suites. The draft never says which existing suite consumes the new proof. A standalone package script can therefore leave the new gate untested by normal verification.

Replace the owned-surfaces bullet beginning “New gate script” with:

> New gate script under `.claude/skills/dev-build-astro/scripts/` (name chosen by the plan, `verify-` prefix like its siblings), its fixtures and tests under the dev-build-astro test surface, and the repository root `package.json`. Add its focused test script and connect that script to an existing `framework:verify` suite without adding a new repo-wide invariant to lifecycle `checks`. Existing runtime fixture changes may touch `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` and `.claude/skills/dev-build-astro/kit/fixtures/motion-runtime/`.

## F2. Include the actual registry execution consumer

Evidence: draft `design.md`, “Changed state and its consumers,” says the new gate is read only by `subroutines/phases/post-build-gate.md`. That document instructs execution. `.claude/hooks/posttool/skill-completion.ts`, `runVerificationGates()`, actually reads the registry, resolves args through `resolveGateArg()`, executes the script, and applies `timeout_ms`. The changed registration also reaches that consumer.

Replace the bullet beginning “New gate state” with:

> New registration is consumed by the instructions in `subroutines/phases/post-build-gate.md`, Gate 3, and by `.claude/hooks/posttool/skill-completion.ts`, `runVerificationGates()`. The latter binds args through `resolveGateArg()` and applies `timeout_ms`. Open for the plan: confirm the new script's args, exit status, route selection and measured timeout are compatible with that existing consumer. No hook or process-text change is planned.

## F3. Specify the browser proof artifact required by standing design

Evidence: installed `standing-design.md`, “Standing design lines,” requires browser flows to use headless Chromium with trace on and no video, with an artifact path in the implementation report. Draft `design.md`, “Standing design,” explains why browser proof is necessary but omits tracing and artifact retention. A plain invocation of `launchTestBrowser()` does not enable tracing. The existing runtime fixture runner explicitly calls `context.tracing.start()` and `stop()`.

Append to the draft's “Standing design” interpretation:

> Browser acceptance proofs use headless Chromium with tracing enabled and video disabled. Keep the resulting trace artifacts at paths recorded in the implementation report so reviewers can inspect the evidence. Use existing fixture and cleanup helpers. The production gate's ordinary runs need not retain traces unless the plan chooses that behavior.

## F4. Account for the dist helper's build-record precondition in fixture setup

Evidence: draft `design.md`, “Literal interfaces,” names `assertDistRoot()` as reusable. The inspected `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`, `assertDistRoot()`, also requires matching `build_id` values in project `.build-published.json` and dist `.build-origin.json`. Serving a directory of static HTML alone cannot reach the candidate checks. The draft promises static HTML fixtures but does not state this prerequisite.

Append under “Changed state and its consumers”:

> `scripts/lib/dist-dir.js`, `assertDistRoot()`, requires a project `.build-published.json` and a dist `.build-origin.json` with matching `build_id` values. Fixture setup must supply valid matching records before invoking the gate, or use the existing build path that produces them. Keep the helper's validation unchanged. The fixture used to measure registry timeout must be an actual built multi-route site as criterion 6 requires.
