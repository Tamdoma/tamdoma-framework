# Leaf review D: browser-gate-cost

Slot D, 2026-11-20. Main read at 011c893c24, Buffalo commit f772a0b07 read only. Tier `inspected` means read or run today. Disagreements only. No paid call.

## motion-arms-after-fonts

- MA1. Criteria 1 and 2 name "main's current observer copy", which stops existing when this leaf lands.
  - Fact: the leaf rewrites `kit/pattern-motion-observer.js`, and `test/hero-first-paint/run.js` `copyKitMotion` copies the kit file at test time (inspected).
  - Consequence: after the leaf's own change there is no old copy to run, so the red half of the proof cannot be re-run.
  - Fix: the brief names the old observer as a committed fixture file under `test/hero-first-paint/`, frozen at main's pre-leaf bytes.
- MA2. The re-copy line reads a path the fixture site does not use.
  - Fact: `copyKitMotion` writes to `<site>/public/motion/pattern-motion-observer.js`. The line reads `<project>/src/scripts/motion-observer.js` (inspected).
  - Consequence: criterion 4 can pass with a file the page never loads.
  - Fix: the font cases write the same bytes to both paths. One sentence in the brief.

## first-paint-parallel-pairs

- PP1. Criterion 3's hook test has no owned surface.
  - Fact: Owned surfaces list the `executeVerificationGates` failure branch only. Tests at that boundary live in `.claude/hooks/tests/` (for example `gate-input-scope.test.ts`) and run under `hooks:selftest` (inspected).
  - Fix: add one test file under `.claude/hooks/tests/` to Owned surfaces.

## lighthouse-family-sample

- LS1. Criterion 4 cannot be met as written.
  - Fact: `gateInputs` in `.claude/hooks/infrastructure/verification-gates.ts` is not exported. The only boundary is `executeVerificationGates`, which runs every gate of `dev-build-astro`, real Lighthouse included. The hook test file is also outside Owned surfaces (inspected).
  - Consequence: "an existing lighthouse-floor gate receipt" needs a full project and a live Lighthouse run inside a hook test, which the Interpretation rules out.
  - Fix: prove it in two parts. A registry check that the shipped lighthouse-floor entry lists `${project_path}/.page-map.json`. A synthetic-skill gate with a declared artifact whose change voids the run, as `gate-input-scope.test.ts` builds. Add the hook test file to Owned surfaces.
- LS2. Readiness names the wrong entry. The entry that lists `${project_path}/.render-coverage-report.json` under `artifacts` is `architecture-compliance`, not `render-coverage` (`jq` over `verification-gates.json`, inspected). The mechanism claim holds: `gateInputs` appends `gate.artifacts` to the hashed inputs.
- LS3. Criterion 1 says a below-floor representative "fails the gate" with committed LHRs. `main()` is not exported and always spawns the real CLI, so committed LHRs reach only `selectPages` and `evaluatePage`. Fix: word it as the selected representative failing `evaluatePage`, or take the seam in LR1.

## first-paint-reuse

- FR1. A ported hunk has no home, and criterion 6 fails without it.
  - Fact: commit f772a0b07 adds one line to `test/hero-first-paint/run.js`, putting `_shared/libraries/route-verdicts/index.cjs` in the missing-Playwright mirror (`git show --stat`: 1 insertion, inspected). This leaf's Owned surfaces do not list that file. `motion-arms-after-fonts` owns the folder but excludes reuse hunks.
  - Consequence: the mirrored gate cannot load the helper, so the `FIRST_PAINT_PLAYWRIGHT_MISSING` case fails. The leaf's own tests also have nowhere to live.
  - Fix: add `test/hero-first-paint/run.js` to the brief and Owned surfaces.
- FR2. "Proof: helper tests" names no command, and no suite runs them.
  - Fact: no script in main's or Buffalo's `package.json` names `route-verdicts`. Shared-library tests are each wired by name (`test:browser-owner`, `test:wireframe-reader`). `hooks:selftest` covers `.claude/hooks/tests` only (inspected).
  - Fix: name `bun test --isolate ./.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts` as the proof. Add `package.json` to Owned surfaces only if the helper tests should run in `framework:verify`.
- FR3. Criterion 3's settings clause cannot be shown at the script boundary. Viewports and the Playwright version are constants in the checker, so changing them is a checker code change. Fix: the settings clause is proven by the helper test. The same applies to `lighthouse-reuse` and `contrast-reuse` criterion 3.

## lighthouse-reuse

- LR1. Criteria 1 to 4 cannot be met under "committed LHRs, no live run, no machinery".
  - Fact: the reuse hunk sits in `main()` of `verify-lighthouse-floor.js`. `main()` is not exported and every measured page goes through `runLighthouse`, a real CLI spawn. The exports are `selectPages`, `evaluatePage`, `decidePageRun`, `routeFor` and constants. Buffalo's `lighthouse-floor.test.ts` is byte-identical to main's, so there is no reuse test to port. The test asserts `realLaunches` equals 2 (inspected).
  - Consequence: a stored pass can only come from a live run, and criterion 4 needs a real below-floor page with up to three live runs.
  - Fix: the leaf moves the sampled-page loop into an exported function that takes the page runner, so committed LHRs drive all four criteria and the launch count stays 2. Add `test/lighthouse-floor.test.ts` to Owned surfaces.

## contrast-reuse

- CO1. The brief ports a hunk that is not a reuse hunk.
  - Fact: the commit's change to `text-contrast-measurement.md` is one line, "(slug from the finding's route)" to "(the finding's route)". It is page-unit wording from repair-loop-closure. The file has no `ran_routes` or `reused_routes` text. Main's line is already newer (inspected).
  - Consequence 1: porting it overwrites main's newer line with another chart's text.
  - Consequence 2: any new text in that file changes a doc the `render-minimal` route loads (`test-verify/SKILL.md` routes). That is a recorded input of the finished-site-review family, so `site-review-rerecord` would need `contrast-reuse` as a blocker.
  - Fix: drop the doc from the brief and Owned surfaces. Lock item 3 names the script only.
- CO2. The own tests have no home.
  - Fact: Owned surfaces list no test file. `test:meta-content-coverage` runs `bun test --isolate ./.claude/skills/test-verify/test/`, a folder glob that already launches Chrome (inspected).
  - Fix: add one test file under `test-verify/test/` to Owned surfaces. The Interpretation's "contrast has no package suite" then no longer limits the proof.

## capture-review-reuse

- CR1. C4's rule is applied to one missing import and not the other.
  - Fact: `page-measure.mjs` imports `./browser-owner/index.mjs`. Buffalo's capture `dependsOn` is `site-capture.ts`, `page-measure.mjs`, `static-http.mjs` and the design inputs. First-paint and contrast both list browser-owner (inspected).
  - Consequence: a change to the browser launch code keeps every stored capture, against criterion 3's "checker code".
  - Fix: capture's `dependsOn` also lists `_shared/libraries/browser-owner/index.mjs`.

## site-review-rerecord

No disagreement.
