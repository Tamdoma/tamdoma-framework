# Leaf draft review B

Draft paths below are relative to `/home/ivan/.claude/jobs/006b0531/tmp/drafts/merge-flow`. Source paths are relative to the framework checkout. Disagreements only.

## F1. spec-restore

`brief.md:10` demands no `resetTestSpecRoot` match anywhere in the repo. The chart itself necessarily retains that name (`issues/chart/merge-flow/forks/sandbox.md:22`), outside this leaf's ownership. Restrict removal to the exported destructive API and executable callers. Do not make completion require deleting historical decisions. `brief.md:12` also substitutes a named suite run for the behavior: state the fresh-checkout preservation requirement, and keep the hooks:selftest command as proof in design.

## F2. checkout-sensor

`design.md:17` cannot meet `brief.md:10`: a tracked file already reported as ` M` remains ` M` after another content edit. `--untracked-files=normal` also collapses an existing untracked directory, hiding a new child beneath it. Snapshot the tracked content/state and enumerate untracked paths individually. Preserve pre-existing dirt without treating its status string as proof of unchanged bytes.

`design.md:16–19` does not say how the same guard distinguishes selftest-only sensing from its existing framework-wide invocation (`package.json:167`). An unconditional sensor inside that script broadens the binding scope. Specify the selftest invocation boundary while retaining sentinel preservation for existing callers. `brief.md:14` is a suite-pass criterion rather than the sensor behavior and belongs in the proof instructions.

## F3. probe-waits

`brief.md:10` names fixtures, exact tri-state assertions and 20 executions of a named test. Keep those proof instructions in design, and express completion as the observed pause/playing behavior under load. More materially, the criteria never require motion readiness waits to change or real autoplay rejection to fail with its reason, although these are binding (`forks/flake.md:25–27`, `design.md:6–8`). Add those behaviors to completion so passing the playback examples cannot finish an incomplete leaf.

`design.md:18` limits playback-test ownership to the assertion message, while the binding planted missing-video case requires acceptance coverage (`forks/flake.md:27`). Identify where that case will be exercised and allow the necessary case setup, rather than leaving the implementer to invent an out-of-scope proof.

## F4. parallel-selftest

`brief.md:11` makes a shorter selftest sufficient for committing, but the binding decision requires shorter **full verification** with no shared-state failures (`forks/gate-speed.md:23`). `brief.md:4` and `design.md:11` mention that requirement, so the criteria currently disagree with their own contract. State aggregate improvement as the adoption condition, with the exact merge command only in measurement instructions. Three consecutive selftest passes (`brief.md:10`) are additional proof, not a substitute.

## F5. playback-to-core

`brief.md:11,13` cite core/cheap commands as completion proof and name the test file. Describe the behavior and typecheck coverage, leaving runner wiring and commands in design. `brief.md:12` requires other cases in the same file to report, but `.claude/hooks/tests/playback-probe.test.ts:10–36` contains one test whose hidden and visible fixture iterations occur after browser launch. A missing browser prevents both iterations. Define a separate subsequent case/process-continuation proof instead of requiring impossible later reports from this file as it stands.

`design.md:15` needs the full launcher path: `.claude/skills/_shared/libraries/page-measure.mjs`. Its proposed launch-stderr error cannot be obtained merely by replacing the exits: `page-measure.mjs:296` launches with ignored stdio. Include retaining the launch diagnostic in ownership. Also allow the playback consumer's cleanup change: it starts its server before launch, but enters cleanup only afterward (`playback-probe.test.ts:19–21,30–34`). Throwing instead of exiting leaves that server and scratch alive unless this ordering changes. Moving the test also requires fixing its relative imports and fixture path, not just its location.

## F6. prereq-fails

`readiness.yaml:1` has no inputs, contrary to the adopted split's explicit CHROME_PATH check-input requirement (`forks/split.md:18,25`). `brief.md:17` records browser locations but not the prepared recording roots or symlink capability required by the other proofs. Declare the prepared prerequisite inventory and its verification evidence before handoff, as required by `forks/silent-pass.md:23`, so a seat does not discover setup requirements itself.

The CSP ownership range in `brief.md:7` and `design.md:6` misses the actual skip selector at `.claude/hooks/tests/csp-spine.test.ts:358–359`; its placeholder is at :399–400. Include both. Changing only :383–427 leaves the real replay suite skipped when its recording is absent.

## F7. rejects-assert

`brief.md:10–12` are named-test, assertion and mutation instructions rather than functional completion criteria. Preserve the binding under-10-second budget, unchanged refusal checks and resolving-mutation proof (`forks/core-speed.md:21`), but express the criteria as the two refusal flows retaining their error/context behavior and speed. Keep exact matcher and test instructions in design. The cited :6368 and :6485 sites are correct.

## F8. motion-probe-lane

`brief.md:10–12` use a merge runner and a named test as proof. A cleaner form is: motion proof executes exactly once independently of the sequential remainder; aggregate core wall improves under otherwise identical conditions; outcomes stay unchanged. Put exact scripts and the mandated full-core timing procedure in design. This retains `forks/core-speed.md:22` without using “core passes” as functional proof.

The unconditional move criterion conflicts with keep-only-if-faster (`brief.md:4,10–11`). Define the no-improvement return as a recorded measurement with unchanged scheduling, as parallel-selftest already does at `brief.md:4`. Both comparisons must include the same other leaf changes, dependency state and release-history refs. The existing report documents fresh-clone history failure (`slots/core-speed-C.md`, “Pitfalls seen while measuring”), so a fresh scratch archive without those refs is not a valid aggregate baseline. No extra blocked-by is justified beyond the adopted `probe-waits` dependency.
