# Implementation report: small-truth-fixes

Serial-solo run (every wave one unit; `implement: subagents` + serial plan = A implements directly, no workers). Base `6c2384f51f` (rebased onto origin/main at pass start from `db45017f0a`; rebase moved only the one test commit, no conflicts). Head `6c1f22785d`.

## What changed

Six fixes plus three lesson retirements, one commit each wave, tests committed first:

1. `3f2de0b9f3` test commit — criterion tests for #960/#968/#971, committed red on base with `Test-Change:` trailers.
2. `0e95b0530d` #960: `verify-fixtures.ts` `fixtureDirectories` returns `[root]` when the root holds `expected.json`; a zero-fixture collection throws naming the root. Lesson 2026-11-20 retired.
3. `36f9717511` #968: `lint` is now `biome lint --diagnostic-level=error .claude integrations shared`.
4. `0329c06733` #971: `publishRelease` passes `ref: "HEAD"`; `wrangler-removed.fixtures.ts` drops both `update-ref refs/heads/main` lines and their comment. Lesson 2026-11-18 retired.
5. `ce44d69486` #976: `CONSUMER`/`RUN_REL` derive under `.temp/capture-analysis-validation/` from the script's `ROOT`; the proof-34b comment reworded; `OLDEV` and its never-running gated test deleted from `check-context-acceptance.test.ts` (`Test-Change:` trailer). `RECORDINGS` untouched; no recording file touched.
6. `93c3a5e914` #980: the reference controller calls `offerManual` only when `err && err.name === 'NotAllowedError'`; the rule sentence says native controls appear when autoplay is denied.
7. `face01d8bb` #985: `_template/SKILL.md` batch rule comment and both `parallel.md` `allowed-tools` clauses now say the `!` startup line runs under `Bash(bun:*)` in `.claude/settings.json` and the list holds only the tools the skill's own steps use. No batch frontmatter touched. Lesson 2026-09-18 retired.
8. `6c1f22785d` fix commit: type error in the new lint test (`Bun.spawnSync` stdout possibly undefined) caught by `hooks:typecheck` in the first `akrogon verify` run; fixed with piped streams and stringify (`Test-Change:` trailer).

## Done-criteria proofs

All commands run through `akrogon run-check` in the leaf worktree on the committed head `6c1f22785d` unless noted; logs under `implementation/`.

### Criterion 1 (#960) — green

- `check c1-collect-all: 0` — the three CLI cases pass: leaf-dir root runs `halt-missing-page-map` and prints `PASS <leaf>`; empty root and nested-non-fixture root both exit non-zero naming the root. Red on base recorded at planning (`check c1-collect-all-red: 1`, exit 0 vacuous pass).
- `check c1-default-run: 0` — default run over the parent folder: 28 PASS lines, 0 FAIL lines, matching the base baseline `check c1-default-run-base: 0` (28/28). Same cases as before.
- `check c1-halt-log: 0` — sibling halt-log test unaffected (base green `check c1-halt-log-base`).
- Wall time: seconds (test files <150 ms; default run ~35 s).

### Criterion 2 (#968) — green

- `check w2-lint-level-green: 0` — scratch copy of the real lint wiring with a planted `noUnsafeOptionalChaining` error: exits non-zero printing `integrations/zz-planted.ts:2:25` with the rule name; the six planted `noExplicitAny` warnings are filtered out entirely. Warnings-only scratch: exit 0, no warnings printed. Red on base recorded at planning (`check c2-lint-level-red: 1`, warnings printed interleaved before the error under the unflagged script).
- `check c2-repo-lint-final: 0` — `bun run lint` on the clean worktree: exit 0, "Checked 2194 files in 1171ms. No fixes applied."
- Wall time: seconds.

### Criterion 3 (#971) — green

- `check c3-publish-head: 0` — 11/11 in `fixture-harness-proof.test.ts`; the new case publishes from a clone detached at HEAD~5 and the release carries the detached sha as a parent, with no `issues/` top-level entry. Red on base recorded at planning (`check c3-publish-head-red2: 1` — parent list was `[db45017f0a…]` the tip of `main`, not the checkout).
- `check c3-factory-update: 0` — full fixture suite: 70 passed, 0 skipped, 0 failed, including `wrangler-removed-ok` with no `update-ref` of `main` (the fixture publishes the old release from the pin-detached checkout through the corrected `publishRelease`).
- Proof-command correction (per the plan.synthesis rule): old command `bun test ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts`; new command `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts`. Reason: bare bun test defaults to a 5000 ms timeout, and the release build's git operations (`read-tree`/`rm --cached` over the full tree, measured 3.7 s for the rm alone) exceed it inside a test — the uncorrected form timed out two git-heavy tests at planning (`check c3-publish-head-red: 1`) before their real result. The corrected form mirrors the repo's own runner `test:factory-update-proofs`. Equivalence guard: same file, same 11 tests, same cases; the deliberate break still fails — with the corrected command the base state is red (`check c3-publish-head-red2: 1`, parent assertion catches the main-vs-checkout mismatch). No widening: timeout and isolate only.
- Wall time: publish-head file 14 s; factory-update suite 15.7 minutes (sized minutes in plan; the `run-fixtures.ts` log timestamp span).

### Criterion 4 (#976) — green

- `check c4-grep: 0` — capture script holds no `/home/ivan`, no `proof-34b`, no `consumer-pass-two-review`; no `.temp` line holds `pass-two-review-notes`; the `RECORDINGS` line still names `kit/fixtures/recordings/pass-two-review-notes`; `check-context-acceptance.test.ts` holds no `OLDEV`.
- `check c4-acceptance-test: 0` — 10 pass 0 fail (11 pre-deletion minus the never-running OLDEV case; base green `check c4-acceptance-test-base: 0` confirmed the gate never fired).
- Typecheck: `skills:typecheck` and `hooks:typecheck` both inside `verify cheap: 0` (green receipt below).
- Recording untouched: `git diff --name-only` over the leaf diff lists no path under `kit/fixtures/recordings/` (verified by grep, zero hits). The capture script was never launched.
- Wall time: seconds.

### Criterion 5 (#980) — green

- `check w5-controls-regex: 0` — the controller script block in `video-playback.md` still matches `assertVideoMarkup`'s exact regex `controls\s*=\s*true|setAttribute\(\s*['"]controls['"]` (via `offerManual`'s `setAttribute('controls', '')`), carries the `NotAllowedError` gate, and the ungated `video.play().catch(offerManual)` form is absent. `assertVideoMarkup` itself not imported or run (module-private, paid-recording-only, per brief).
- `check w5-no-second-copy: 0` — `media-asset-integration.md` holds no second controller copy (no `offerManual`).
- Wall time: seconds.

### Criterion 6 (#985) — green

- `check c6-final-check: 0` — `_template/SKILL.md` and `parallel.md` both name `Bash(bun:*)`; the fixed-recipe lines (`writer and composition batch skills: allowed-tools: [Read, Write]` etc.) are gone. Diff review: neither file tells batch skills to add tools for the `!` startup line anywhere else; no batch skill frontmatter in the leaf diff (grep of the diff file list: zero `batch/SKILL.md` hits).
- `check w6-pin-green: 0` — `page-line-contract.test.ts` green, the `Bash(bun:*)` pin intact.
- Wall time: seconds.

### Criterion 7 — green (diff review)

`git diff 6c2384f51f...HEAD -- learnings/LESSONS.md` removes exactly three lines — 2026-11-20 fixtures-root, 2026-11-18 publishRelease, 2026-09-18 stale-authoring-guidance — and adds none. Each history file carries its `Applied 2026-12-02 by …` line in the same commit as its stopping edit (verified in commits `0e95b0530d`, `0329c06733`, `face01d8bb`). The 2026-09-23 and 2026-10-11 lines are present and unmodified (lines 79 and 161).

## Verify

- `verify setup: 0`, `verify cheap: 0` — `verify leaf 6c1f22785d0ede7d9594d78521977a8007f607a9: green` (receipt under `implementation/`).
- First verify run was red on `hooks:typecheck` (exit 2): my new lint test read possibly-undefined spawn streams. Cause was in the leaf's diff (the new test file); fixed in `6c1f22785d` with a `Test-Change:` trailer; no known-red judgment needed.

## Refresh record

One refresh at pass start: prior base `db45017f0a`, new base `6c2384f51f` (origin/main, sibling leaf `status-lead-seed` landed); prior head `7fd2bba049`, rebased head `3f2de0b9f3` (same content, no conflicts). A second refresh at implement end was a no-op (already up to date).

## Docs

No `AREA.md`, guide, or README states any of the six corrected claims (grep-verified at planning); nothing beyond the owned files needed editing. The plan's one-line doc statement holds.

## Known limitations

- The capture script (#976) is proven by typecheck, grep and the acceptance test file only; its single real run is a paid capture launch, which the brief forbids here. Its constants are string states, and the double use of `RUN_REL` (consumer join + prompt text) resolves to one folder by construction.
- `assertVideoMarkup` is not executed (module-private behind `await main()`, runs only inside a paid recording); the regex match is proven by applying its exact regex to the controller text.
- Charting limit carried for #968: the cheap suite's parallel-runner interleaving is not separately proven; `lint` ran green inside `verify cheap` with full output in the kept log.
- No unverified done-criteria.
