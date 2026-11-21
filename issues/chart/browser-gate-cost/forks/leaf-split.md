# Leaf split and completion owners

## Question

Q6 How is the chart's work split into leaves and completion owners?

### Carries

Signpost 5a (one leaf per independently checkable outcome, blocked-by only on consumed output); forks/first-paint-budget.md; forks/rerecord-cases.md.

## Findings

- One leaf for #776: D1 to D3 are not checkable without D4 (A,B, D X2).
- #793: helper with first-paint as its first consumer, then lighthouse, contrast and capture leaves consuming the helper (B L4 to L7); a helper-only leaf has no product result (B).
- Owners: one per seed lets #757, #759 and #776 close on delivery; the paid re-record as its own owner keeps #793's deterministic leaves from waiting on N1 (A, B rebuttal M7, D X12).
- File overlap only: `verify-first-paint.js` (#776, #757, #793 first-paint), `verify-lighthouse-floor.js` (#759, #793 lighthouse), `verification-gates.json` (#757, #759, #793) (A,B,D).
- `page-unit-from-page-map` is `merged`, `upstream-findings-to-operator` is `merge`; both folders are still under `issues/open/repair-loop-closure/` (D X10).

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 6a. Five standalone issues in framework:
- `motion-font-arming` (#776): leaf `motion-arms-after-fonts`.
- `first-paint-budget` (#757): leaf `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts`.
- `lighthouse-family-sample` (#759): leaf `lighthouse-family-sample`.
- `route-pass-reuse` (#793): leaves `first-paint-reuse` (helper plus first-paint), `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse`, the last three blocked by `first-paint-reuse`.
- `site-review-rerecord` (no source): leaf `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`; its handoff waits on N1.
Rejected 6b: every report would wait on the paid grant.

## Charting observations

All on framework main 011c893c24, local operator shell, no credential, bun 1.4.5, Playwright Chromium as installed, 2026-11-20, A. Cleanup: none needed (suites use temp dirs); checkout status unchanged apart from operator-owned `learnings/` edits present before the runs.

- O1 `bun run test:sb-hero-first-paint`: exit 0, 74 s. Limits: proves the existing first-paint cases and the registry-entry check run green; no font case exists.
- O2 `bun run test:mpa-navigation`: exit 1, `astro-architecture=FAIL` on `SITEMAP_FINALIZER_STALE` only. Cause: this checkout's working copy of `kit/pattern-sitemap-finalizer.cjs` has CRLF endings while git stores LF (`git ls-files --eol`: `i/lf w/crlf`, 1463 such files here, 8 in a leaf worktree); `git show HEAD:<kit file> | cmp - test/mpa-navigation/sitemap-finalizer.cjs` is identical. Limits: the suite was not run in a clean worktree; a leaf worktree checks out LF.
- O3 `bun run test:motion-coverage` exit 0; `bun run test:sb-motion-astro` exit 0 (init-failure, reduced-motion pass); `bun run validators:verify-motion-vocabulary-fixtures` exit 0, 76 corpus, 9 drift.
- O4 `bun run test:lighthouse-floor`: 10 pass, 0 fail, 42 s. Limits: committed LHR fixtures, no live Lighthouse run.
- O5 `bun run test:meta-content-coverage`: 73 pass across 10 files (includes `test-verify/test/site-capture.test.ts`, `file-format-capture.test.ts`), 51 s.
- O6 `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test`: exit 0.
- O7 `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`: 26 pass. Limits: replays the two recorded sessions; no model call.
- O8 one-off `spawnSync('sh', ['-c','echo partial; sleep 5'], {timeout: 500})` under bun 1.4.5: `status: null`, `signal: "SIGTERM"`, `error.code: "ETIMEDOUT"`, stdout `partial\n` (D saw the same). Limits: plain spawnSync, not `executeVerificationGates`.
- O9 font assets: `design-create-mockup/test/batch-fixtures/assets/fixture-serif.woff2` is an 18-byte stub, not a font; real OFL woff2 files exist on main, for example `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/07-build/dist/assets/fonts/merriweather-latin-400-normal.woff2` (49168 bytes).
- O10 `verification-gates.json` `render-coverage` entry lists `${project_path}/.render-coverage-report.json` under `artifacts`, so the field takes a project-path template; `executeVerificationGates` reads `gate.artifacts`.
- O11 `executeVerificationGates({skillName, handoff, phase, attempt, ...})` runs every gate of the skill; `run-verification-gates.ts` takes `--handoff`, `--step`, `--session` only.
- O12 Buffalo Exterminators commit f772a0b07 holds every ported hunk: `_shared/libraries/route-verdicts/{index.cjs,index.d.cts,route-verdicts.test.ts}`, `finished-site-review/site-capture.ts`, `kit/pattern-motion-observer.js`, `kit/fixtures/motion-runtime/init-failure.html`, `scripts/motion-runtime-fixtures.js`, `scripts/verify-first-paint.js`, `scripts/verify-lighthouse-floor.js`, `test/hero-first-paint/run.js`, `test/mpa-navigation/src/scripts/motion-observer.js`, `verification-gates.json`, `measure-text-contrast.ts`, `run-site-capture.ts`, `finished-site-review.md`, `text-contrast-measurement.md`, `file-format-capture.test.ts`, `site-capture.test.ts` (read only via `git show f772a0b07 -- <path>`).
- Correction 2026-11-20 (slots/leaf-review-D.md LS2, slots/leaf-review-B.md F3, F4): O10's entry is `architecture-compliance`, not `render-coverage`, and `gate-input-scope.test.ts` criterion 2 already proves an edited bound artifact blocks; O11's `parseArgs` also takes `--window` and `--opened_at`; O4's suite runs the real local Lighthouse CLI on two pages (`realLaunches` 2) beside committed LHRs.
