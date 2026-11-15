# Design: test-path-fixes

## Binding decisions, verbatim

From issues/chart/mirrored-seeds-617-630/forks/test-portability.md, Taken (A's picks under full autopilot, 2026-11-13, not operator words):

- Q6 (a) `git grep -n --fixed-strings <needle> -- ':!issues'`. All slots agree after rebuttal.
- Q7 the test captures `lighthouse=` to end of line, trims CR, asserts the captured path exists. Gate output unchanged. All agree.
- Q8 (a). One exported builder in `dev-cf-pages-deploy/test/_helpers/site-fixture.ts` returns only the invocation tail (`"<process.execPath>" "<shim>" "$@"` and the cmd equivalent, both quoted); `createFixture`, `createShutdownFixture` and `deploy-core.test.ts` `writeWranglerWrapper` keep their own prefixes and use it (D's correction). `pathWithoutWrangler` loses its unused `dirs`; the decoy-not-called assertion stays; `project-wrangler.fixtures.ts` unchanged. All agree.

Rejected options, from the fork's merged notes (slots/test-portability-merged.md):

- Q6 (b), named live roots, misses `CLAUDE.md`, `docs/`, `shared/` and `integrations/`. Q6 (c), dropping the grep, loses the dangling-reference catch.
- Q7: changing the gate's output edits a shipped operator-facing line to suit one test.
- Q8 (b): adding bun's directory to PATH can bring a global wrangler that sits beside bun. Q8 (c): the filtered `dirs` lets the developer's PATH in and still drops bun when it shares a directory with wrangler.

Carried session signposts (issues/chart/form-delivery/forks/signposts.md): 1a remove the whole class; 3a a test that encodes the defect changes with the fix; 7a one named record.

Excluded here: other questions belong to update-fixture-portability, rubric-content-pin and print-plan-dirty-tree. `project-wrangler.fixtures.ts`'s PATH probe is unchanged: it probes a real installed binary under `env -i`.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. How it applies here: no model or outside stage, and each criterion is proven by the existing test at its real boundary.

- Criterion 1: the existing test in the main checkout, red today (P2 and the map). It must go green. A scratch plant in a `--shared` clone shows the live-file failure is kept.
- Criterion 2: the existing real-run test from a scratch copy at a spaced path, with dependencies installed in that tree and the printed path inspected to confirm it is inside the spaced tree (B). It needs Chromium and serves its own local fixture page. No public site is involved.
- Criteria 3 and 4: on this host bun is `/usr/bin/bun` and `pathWithoutWrangler` keeps `/usr/bin`, so removing bun from PATH is not reachable (B, C, D). The test "wrangler runs the project-local binary with a wrangler-free PATH" instead plants a decoy `bun` (writes a marker, exits non-zero) in a directory placed first on PATH, and asserts the marker is absent while the stub's calls run (C). Before the fix the wrapper's bare `bun` hits the decoy (red); after it the wrapper runs the quoted `process.execPath` (green). The Windows cmd form is changed for consistency, but no Windows runner is in this repo's checks, so its run is not claimed.

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts`, describe "one link-plan schema": the `git grep` argv gains `'--', ':!issues'`. The needle stays assembled by concatenation so the test does not match itself. The exit-code assertion stays.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`, the real-run test: the regex becomes a match to end of line, the capture is trimmed of a trailing `\r`, and a `fs.existsSync` assertion is added on the captured path. The existing `toContain("node_modules")` and the success, version, Chrome and throttling assertions stay. `verify-lighthouse-floor.js` is unchanged: it prints `lighthouse-floor: lighthouse=<path>` as the last token on its line, and this test is that line's only reader (C, D).
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`: one exported function returns the sh tail `"<process.execPath>" "<shimPath>" "$@"` and the cmd tail `"<process.execPath>" "<shimPath>" %*`. `createFixture` (sh with the `WRANGLER_REPLAY_CASE` default, and cmd) and `createShutdownFixture` (sh and cmd) use it in place of `bun "${shimPath}"`. Their prefixes stay: replay-case default, argv log line, config-capture block, env assignments.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`: `writeWranglerWrapper` uses the same builder. `pathWithoutWrangler` deletes its unused `dirs` computation and keeps `/usr/bin`, node's directory and `extraDirs`. The wrangler-free PATH test prepends the decoy-bun directory itself, ahead of `/usr/bin` (`extraDirs` are appended after `/usr/bin`, so they cannot shadow `/usr/bin/bun`), with the decoy-bun marker assertion beside the existing decoy-wrangler one.

States the change alters, and their consumers:

- The generated wrappers embed a host absolute path. They are written fresh into a temp fixture dir each run and never committed.
- The shebang `#!/usr/bin/env sh` still needs `/usr/bin` on PATH, and `pathWithoutWrangler` keeps it (D).
- `process.execPath` under `bun test` is the bun running the suite, which is the interpreter the `.mjs` shim expects (C).

Not changed: `verify-lighthouse-floor.js`, production deploy code, `project-wrangler.fixtures.ts`, the history records under `issues/`.
