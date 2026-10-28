# Leaf review C: launcher-ready

Five disagreements. Everything else in ISSUE.md, brief.md, design.md, readiness.yaml and state.yaml reads as buildable.

## 1. Missed consumer: the two Playwright specs run the launcher under a Node shim of `Bun`

`dev-build-astro/test/emdash-kit/e2e.spec.ts` and `dev-build-emdash/test/e2e.spec.ts` define `globalThis.Bun ??= { write, spawn, spawnSync }` where `spawn` maps to Node's `child_process.spawn` (practitioner, code read 2026-10-27, both files' shim block under the comment "Playwright runs specs under Node while local-dev.ts targets Bun globals"). Node's `ChildProcess` has no `exited` promise, so an awaited `proc.exited` is `await undefined` there: the launcher resolves at once, the deleted startup `pollUntil` is gone, and the first request fails with connection refused. Criterion 3 deletes those polls, so both specs go red under Playwright.

Fix: design item 1 or 3 names the shim as an owned surface. The shim's `spawn` returns an object carrying `exited` as a promise of the exit code built from the child's `exit` event (a few lines in each spec), or the launcher waits on something both runtimes have. Of the two, extending the shim keeps the launcher one line and is where the Bun-to-Node mapping already lives.

## 2. Criterion 2's example failure may land in the untested timeout path

Design item 1 declares Astro's 30 s timeout path "a stated limit, not a done-criterion", and standing design says criterion 2 uses "an Astro config that throws". Those two are consistent only if a throwing config kills the child before Astro's parent loop sees a lock. If `astro dev` instead reports the config error and keeps the process alive waiting for a fix, the parent exits 1 only after 30 s, which is the path the design excludes, and criterion 2's test takes 30 s per run. I did not verify which happens (`cli/dev/index.js` `dev` and the core dev server's error handling were not read for this case).

Fix: design item 1 states that criterion 2's fixture must take the child-death path (parent prints "process exited before becoming ready"), and the plan confirms it with one run before writing the test; if the config error keeps the child alive, pick a failure that cannot (for example a `main` worker entry that does not exist, or whatever the one-run probe shows exits), or drop the exclusion and accept the 30 s.

## 3. Criterion 2's scratch-root clause has no real seam to prove it

"the offer-hub and content-fixture owners leave no scratch root" needs the launcher to fail inside `helpers/offer-hub.ts` `launchHub` or `helpers/content-fixture.ts` `setupContentFixture`. Both copy a fixed fixture (`prepareHub` and `setupContentFixture` call `copyFixture("fixture", ...)`), and neither takes a project or launcher argument, so a proof needs a test-only seam, which contradicts the remove-over-add lock (operator, INTAKE 15:05Z).

Fix: move the clause from criterion 2 into design item 1 as the binding structural requirement it already is (the catch wraps the launch and removes the root), and let criterion 2 cover the launcher's own observable results: the rejection fields and the removed config file.

## 4. Criterion 7 is a proof statement and its cheap-check half proves little for the scripts

Shapes `## Leaf files` ("an observable result in this leaf's ownership, never a test file, assertion or test count") and `## Preflight and validation` (the audit refuses a criterion naming a test file or assertion). Criterion 7 names `bun test --isolate <file>` over changed test files, which is a test-run description, not a result. Its second half relies on "the repo's cheap check" for `scripts/gate-script-execution.ts`, the three `test/live/*.ts` scripts and `admin-emdash-fleet/test/live-probe.ts`. `framework:verify:cheap` typechecks only the explicit file list in `skills:typecheck` plus the hooks and fingerprint tsconfigs; none of those files is listed (practitioner, `package.json` scripts read 2026-10-27; `tsconfig.skills.json` includes `.claude/skills/**/*.ts` but no script runs it). `lint` is biome, not a type check. So the design's "their change is deletion, proven by typecheck" has no command behind it for those five files.

Fix: delete criterion 7; criteria 1, 2, 4, 5 already state the results the server tests prove, and the standing-design section already names the proof form. Add to the standing-design interpretation: changed files outside `skills:typecheck`'s list get one `tsc --noEmit` run with the same flags over those files, recorded in the report. `scripts/fill-local.ts`, `export.ts`, `crawl-compare.ts` and `spine.ts` are already exercised at runtime by their test files, so they need no extra line.

## 5. Wrong pin claim

Design `## Leaf architecture`, Dependencies: "Astro is pinned `^7.3.3` in the kit `package.json`". No kit `package.json` pins astro; the only pin found is `dev-build-astro/test/emdash-kit/site/package.json` with exact `"astro": "7.3.3"` and the emdash fixture's `package.json` with the same exact pin (practitioner, grep 2026-10-27). Consumer projects carry their own. Fix: cite the two exact pins and state that the `--background` ready contract was read in 7.3.3, so a consumer on another major is outside this proof.
