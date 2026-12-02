# Plan: small-truth-fixes

Six disjoint truth fixes (#960, #968, #971, #976, #980, #985) plus three lesson retirements (done-criterion 7). Every owned path is disjoint except `learnings/LESSONS.md`, shared by three units; the run is therefore serial-solo: every wave holds exactly one unit, implement-issue's rule has A implement the plan itself with no workers. Unit order is criterion order, and within each unit the product edit lands in the same commit as its lesson retirement.

No `Open for the plan:` questions exist in the design; the binding decisions in `## Binding decisions, verbatim` are locked and are not reopened here. No grant entries, no paid runs, no credentials: `akrogon status small-truth-fixes` shows no `Missing:` lines, and no planned command consumes the declared env names. No probe or test opens a window (operator 2026-12-02).

## Locked decisions (from design, restated for execution)

- #960 (Q6 O2): `verify-fixtures.ts` `fixtureDirectories` returns `[root]` when `root` holds `expected.json`, and a run collecting zero fixtures fails naming the root. image-slot-coverage unchanged.
- #968 (Q7 a): `package.json` `lint` becomes `biome lint --diagnostic-level=error .claude integrations shared`.
- #971 (Q8 a): `publishRelease` passes `ref: "HEAD"`; the two `update-ref refs/heads/main` workaround lines and their comment in `wrangler-removed.fixtures.ts` are deleted. No `-f` on `git rm --cached` in `release-build.ts` (dissent B/C noted, not taken).
- #976 (Q9 b): `CONSUMER` = `path.join(ROOT, '.temp', 'capture-analysis-validation', 'consumer')`, `RUN_REL` = `path.join('.temp', 'capture-analysis-validation', 'run')`, the proof-34b comment reworded, `RECORDINGS` and header comments unchanged, no committed recording file edited, the script never launched; `check-context-acceptance.test.ts` loses `OLDEV` and the stale-evidence test with no replacement.
- #980 (Q5 a): the kit controller runs `offerManual` only when `err && err.name === 'NotAllowedError'`; the rule sentence says native controls appear when autoplay is denied. Fixture pages unchanged.
- #985 (Q4 d): no batch skill frontmatter changes. `_template/SKILL.md`'s batch allowed-tools rule and `parallel.md`'s allowed-tools clauses each say the `!` startup line runs under the `Bash(bun:*)` entry in `.claude/settings.json`, so a batch skill's `allowed-tools` lists only the tools its own steps use.
- Split/exclusions: `flatten-variant-optional` and `status-lead-seed` own their surfaces; this leaf does not touch `migrate-to-baseline.js`, batch dispatch paths, `kit/form-error.astro`, suite membership of `check-context-acceptance.test.ts`, or the absolute paths in `context-acceptance-consumer.ts`, `blueprint-run.ts`, `run-shape-inline-trace.ts`.

## Plan decisions

- D1 (#960 shape): `fixtureDirectories` gains one early line — `if (existsSync(join(root, 'expected.json'))) return [root];` before the `readdirSync` walk. The zero-case check sits at the collection callsite: when `fixtureDirectories(fixtureRoot)` returns an empty list the run throws `render coverage fixtures: zero fixtures collected under <fixtureRoot>` (same uncaught-throw surface as the existing final failure line), so the name always carries the root. Nothing else changes: `runFixture` already names results by `sourcePath`, so a root returned as its own fixture prints the root path itself (design C note).
- D2 (#968): the `lint` value becomes exactly `biome lint --diagnostic-level=error .claude integrations shared` — the byte content already locked by the design; nothing else in `package.json` moves.
- D3 (#971 test): the detached-checkout proof lands in `admin-factory-update/test/fixture-harness-proof.test.ts` (a `bun:test` file already run by `test:factory-update-proofs`). It clones the framework worktree `--shared`, checks out `--detach HEAD~5` (an ancestor of every leaf head, so rebase-stable in content though the sha moves), records the detached sha, calls `publishRelease(cloneDir)`, and asserts (a) `rev-list <release> --parents -1` carries the detached sha as a parent and (b) the release tree holds no `issues/` entry. On the base (`ref: "main"`) `publishRelease` throws the `git rm --cached` "staged content different" error before any assertion, matching charting proof `release-from-head`. `HEAD~5`'s full history exists because `cloneSharedFramework` clones the worktree, which is never shallow.
- D4 (#971 fixture): `wrangler-removed.fixtures.ts` keeps `git checkout -q --detach PIN_COMMIT` before the old-release publish and `git checkout -q main` before the incoming release; the two `git update-ref refs/heads/main …` lines and their two-line comment go. `publishFixtureRelease` needs no detach handling: the checkout is `main` again by then.
- D5 (#976 shape): `RUN_REL` becomes `path.join('.temp', 'capture-analysis-validation', 'run')` (two `path.join` args replaced in place); the run root inside the consumer stays `path.join(CONSUMER, RUN_REL)`. `acceptConsumerTrust(CONSUMER)` already runs before `createAcceptanceConsumer` on any fresh path (design), and `sweepAbandonedLanes` does not match `.temp/capture-analysis-validation/` receipt names (design C final check). The comment above `CONSUMER` becomes: "Lane-dedicated consumer under this checkout's own `.temp/capture-analysis-validation/` (the satellite pattern). Trust is pre-accepted via acceptConsumerTrust because the path is fresh; createAcceptanceConsumer then verifies it read-only." — dropping the proof-34b sentence, keeping the trust explanation. `OLDEV` and its gated test are deleted as one block, comment banner included; no replacement case (the deleted test's gate folder exists nowhere, so it never ran; nothing is lost, standing-design line).
- D6 (#980 shape): the controller line becomes exactly:
  `video.play().catch(function (err) { if (err && err.name === 'NotAllowedError') { offerManual(); } });`
  (the loose `err` guard matches the design's verbatim wording). The rule bullet becomes: "If autoplay is denied, the poster stays and the controller sets the `controls` attribute so native controls appear; the already-visible toggle remains a manual start." The residual sentence two bullets up already reads "(which appear only when autoplay is denied)" and stays. The gated line still carries `setAttribute('controls'` inside `offerManual`, so `record-mockup-video.ts` `assertVideoMarkup`'s `controls\s*=\s*true|setAttribute\(\s*['"]controls['"]` check (workflow script line ~835) matches unchanged.
- D7 (#985 shape): `_template/SKILL.md`'s comment block (lines ~134-137) is rewritten to: the `!` startup line runs under the `Bash(bun:*)` entry in `.claude/settings.json`, so a batch skill's `allowed-tools` lists only the tools its own steps use — extraction and assembly steps use Bash, documentation lookups use WebSearch/WebFetch. `parallel.md` line ~82 gains one clause "the `!` startup line runs under `Bash(bun:*)` in `.claude/settings.json`; `allowed-tools` lists only the tools the skill's own steps use", and the line-~340 bullet is reworded the same way, dropping "(Read, Write; extraction and assembly add Bash; …)" as a fixed frontmatter recipe. No batch skill frontmatter is edited.
- D8 (lesson retirements, criterion 7): three lines are removed from `learnings/LESSONS.md` — `2026-11-20` (fixtures-root leaf dir vacuous), `2026-11-18` (publishRelease reads main), `2026-09-18` (stale authoring guidance regenerates defect) — each in the same commit as its stopping fix, with `Applied 2026-12-02 by <file:line>: <what stops it>` appended to `learnings/history/2026-11-20-fixtures-root-leaf-dir-vacuous.md`, `learnings/history/2026-11-18-publish-release-reads-main-not-checkout.md`, `learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md`. Retire basis per the lesson rule: #960 removes the mechanism (a leaf root now collects itself, and zero collections refuse loudly); #971 removes the mechanism (`publishRelease` builds HEAD; no caller needs to move `main`); #985 is a running mechanical guard — `Bash(bun:*)` in `.claude/settings.json` stops the startup prompt on every path, pinned by `page-line-contract.test.ts` — plus the corrected guidance removes the stale teaching. Kept: `2026-09-23` leaf-path-hardcoded (three other scripts still hold absolute/leaf-named paths, per the exclusions) and `2026-10-11` `.catch(reveal)` (the bounded-wait half and the fixture pages stay). Citation `<file:line>` uses the post-commit line of the stopping edit; a commit citation replaces it at implement end when the line form cannot name the exact hunk.
- D9 (commit order, serial-solo): one test commit first — the two extended/added test files for criteria 1-3 (red evidence below) with a `Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts <added cases, no existing expectation changed>` trailer and a `Test-Change: .claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts <added case, no existing expectation changed>` trailer — then six product commits in wave order, each carrying its own `Test-Change:` trailer where a test-file path is touched (wrangler-removed.fixtures.ts is test-path-matched). No `issues/` path ever lands on the branch.

## Read-first paths

- `docs/reference-index.md` — grounding index; the leaf touches surfaces under Skills, Hooks, Workflow and Root artifacts entries.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`, `scripts/collect-all.test.ts`, `scripts/halt-log.test.ts`, `kit/fixtures/` (28 fixture dirs).
- `package.json` (`lint` line 18, `framework:verify:cheap` line 195), `biome.json`, `.claude/scripts/file-url-pathname.grit`.
- `.claude/skills/admin-factory-update/scripts/release-build.ts`, `test/release-publisher.ts`, `test/fixture-harness.ts`, `test/framework-history/wrangler-removed.fixtures.ts`, `test/fixture-harness-proof.test.ts`, `test/run-fixtures.ts`.
- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, `kit/fixtures/recordings/pass-two-review-notes/README.md` (records the old consumer path as history; not in criterion 4's grep scope, which names the script only).
- `.claude/workflow/scripts/check-context-acceptance.test.ts` and `.claude/workflow/scripts/check-context-acceptance.ts`.
- `.claude/skills/design-create-mockup/kit/video-playback.md`, `.claude/workflow/scripts/record-mockup-video.ts` (`assertVideoMarkup`, lines ~772-860), `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`.
- `.claude/skills/_template/SKILL.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/settings.json` (`Bash(bun:*)` line 13), `.claude/hooks/tests/page-line-contract.test.ts` (the pin).
- `learnings/LESSONS.md`, `learnings/history/2026-11-20-fixtures-root-leaf-dir-vacuous.md`, `learnings/history/2026-11-18-publish-release-reads-main-not-checkout.md`, `learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md`.
- `tsconfig.hooks.json`, `tsconfig.skills.json` (typecheck coverage of both edited script surfaces).
- `issues/chart/small-truths/forks/small-truths.md` — charting proofs `biome-error-level` and `release-from-head` (already in `readiness.yaml` `proofs:`).

## Needed interfaces (all existing at AKROGON_BASE `db45017f0a`)

- `verify-fixtures.ts`: `fixtureDirectories(root: string): string[]` (edited in place), `runFixture`, the final throw line; CLI `--fixtures-root <dir>`.
- `run-fixtures.ts` / `test:factory-update` and `test:factory-update-proofs` (bun:test glob over `admin-factory-update/test/`), `publishRelease(dir, opts?)`, `publishFixtureRelease(dir)`, `cloneSharedFramework(dir, rev)`, `git(cwd, args)`.
- biome 2.5.13 at `node_modules/.bin/biome`; `bun run lint` script resolution walks up for `node_modules` (probed 2026-12-02, see D-evidence below).
- `hooks:selftest` bun:test glob over `.claude/hooks/tests/` (picks up the new lint test file with no config edit).
- `bun test ./.claude/workflow/scripts/check-context-acceptance.test.ts` — direct single-file invocation; the file exists at base and passes (base evidence below).

## Units and waves

Every wave holds one unit; serial-solo, A implements all units in order W1→W6. No unit shares a test resource or depends on another unit's output. `learnings/LESSONS.md` is shared by W1, W3, W6 — the sole reason the run is serial — and serial order removes any collision.

### Wave 1 — U1: #960 verify-fixtures leaf-dir collection + zero-case refusal

Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`; `learnings/LESSONS.md` (line for 2026-11-20); `learnings/history/2026-11-20-fixtures-root-leaf-dir-vacuous.md`.
Shared test resource: none. Depends on: nothing. Lands first only because LESSONS.md serializes it before W3/W6.

- `fixtureDirectories` returns `[root]` when `root` holds `expected.json` (D1).
- Empty collection throws naming the root (D1).
- Lesson 2026-11-20 retired in the same commit (D8).
- Proof: criterion 1 commands below; `collect-all.test.ts` and `halt-log.test.ts` full files green (their parent-dir roots have no `expected.json` at the top level, so the new early return cannot collect the root itself — verified by reading: both tests pass fixture-root temp dirs holding only subdirectories).

### Wave 2 — U2: #968 lint error level

Owns: `package.json` (`lint` line only).
Shared test resource: none. Depends on: nothing.

- `lint` becomes `biome lint --diagnostic-level=error .claude integrations shared` (D2).
- Proof: criterion 2 commands below. `bun run lint` on the clean repo probed green in 1.8 s on 2026-12-02 during planning (exit 0, "Checked 2193 files"); the implement-end rerun is the recorded one.

### Wave 3 — U3: #971 publishRelease builds the checkout

Owns: `.claude/skills/admin-factory-update/test/release-publisher.ts`; `.claude/skills/admin-factory-update/test/framework-history/wrangler-removed.fixtures.ts`; `learnings/LESSONS.md` (line for 2026-11-18); `learnings/history/2026-11-18-publish-release-reads-main-not-checkout.md`.
Shared test resource: none (tmp-space clones only). Depends on: nothing.

- `publishRelease` passes `ref: "HEAD"` (the harness `publishFixtureRelease` inherits it, design).
- `wrangler-removed.fixtures.ts` drops the two `update-ref refs/heads/main` lines and their comment (D4); detach/reattach sequence otherwise unchanged.
- Lesson 2026-11-18 retired in the same commit (D8).
- Proof: criterion 3 commands below.

### Wave 4 — U4: #976 capture constants + OLDEV deletion

Owns: `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`; `.claude/workflow/scripts/check-context-acceptance.test.ts`.
Shared test resource: none. Depends on: nothing.

- `CONSUMER`, `RUN_REL`, comment reword per D5. `RECORDINGS` and header comments untouched; no file under `kit/fixtures/recordings/` touched; the script is never launched.
- `OLDEV` and its gated test deleted (D5). This commit touches a test-file path and carries the `Test-Change:` trailer citing the brief line for criterion 4.
- Proof: criterion 4 commands below. Typecheck coverage: `capture-analysis-validation.ts` is under `skills:typecheck`'s `.claude/skills/**/*.ts`; `check-context-acceptance.test.ts` under `hooks:typecheck`'s `.claude/workflow/**/*.ts` — both run inside `framework:verify:cheap` via `akrogon verify` at implement end.

### Wave 5 — U5: #980 gated offerManual

Owns: `.claude/skills/design-create-mockup/kit/video-playback.md`.
Shared test resource: none. Depends on: nothing.

- Controller line and rule sentence per D6. No other file: `media-asset-integration.md` holds only a one-line reference to `kit/video-playback.md` role rules (verified: grep for `controls|offerManual|.play()` in it hits only the reference sentence), and the only other `offerManual` copies in the tree are inside `hooks/tests/fixtures/mockup-video/recordings/` — recorded outputs of a paid capture, outside this leaf per standing-design's recorded-output rule and the design's "Fixture pages unchanged".
- Proof: criterion 5 greps below.

### Wave 6 — U6: #985 guidance correction + lesson retirement

Owns: `.claude/skills/_template/SKILL.md`; `.claude/workflow/orchestrator/parallel.md`; `learnings/LESSONS.md` (line for 2026-09-18); `learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md`.
Shared test resource: none. Depends on: nothing.

- Template comment block and both `parallel.md` clauses rewritten per D7. No batch skill frontmatter edited.
- Lesson 2026-09-18 retired in the same commit (D8).
- Proof: criterion 6 diff review plus the `Bash(bun:*)` pin check below.

Docs: no `AREA.md`, `README.md` or guide page states any of the six corrected claims (verified by grep over `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `docs/` for `publishRelease`, `fixtures-root`, `diagnostic-level`, `proof-34b`, `NotAllowedError`, `allowed-tools` — hits are only the surfaces already owned above). One line therefore: no agent or human doc beyond the owned files is affected.

## Done-criteria and proofs

Sizes: seconds (<10 s), minutes, or hours/unknown. Rerun trigger: any change to a file the proof reads or exercises; unknown dependency counts as changed.

### Criterion 1 (#960) — leaf-dir runs its fixture; empty root refuses; default unchanged

Test: extend `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts` (committed in the test commit, before product code) with three cases:

1. `--fixtures-root` pointed at a committed leaf fixture folder — copy `kit/fixtures/halt-missing-page-map` into temp (the halt fixture is cheap and deterministic: it exercises `runCoverage`'s halt path without any build) — assert exit 0 and a `PASS` line naming the leaf copy path. Fixture choice matters for the assertion shape: expected-halt fixtures' PASS lines name the input `sourcePath` (the copied leaf), while pass/fail fixtures' lines name the runner's scratch copy (observed in `check c1-default-run-base`) — `halt-missing-page-map` is the fixture whose PASS line can name the leaf, which is why it is the chosen copy.
2. `--fixtures-root` pointed at an empty temp folder — assert non-zero exit and output containing the folder path.
3. `--fixtures-root` pointed at a temp folder whose only children are subdirectories without `expected.json` — same assertion as 2 (the recursive-zero shape the throw must also catch).

Command: `akrogon run-check --name c1-collect-all -- bun test ./.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts`
Plus the default-run proof: `akrogon run-check --name c1-default-run -- bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` — green, with exactly 28 PASS lines and 0 FAIL lines (the "same cases as before" comparison; the base baseline `check c1-default-run-base: 0` recorded 28/28. Names are unobservable in the output: `runFixture` names results by the input fixture path, which for the default run is the committed subdirectory — implement counts PASS lines, since a dropped or duplicate fixture changes the count).
Existing proofs kept: `halt-log.test.ts` run `akrogon run-check --name c1-halt-log -- bun test ./.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/halt-log.test.ts` (green at base; the changed collection rule must not break it).
Size: minutes (each fixture case copies a small tree and runs one coverage pass; the default run is the 28-fixture sweep, minutes). Rerun trigger: any edit to `verify-fixtures.ts` or `kit/fixtures/`.

Red at planning (recorded below in `## Red evidence`): cases 1-3 fail on the unmodified base — leaf-dir collects zero cases and exits 0 with no PASS line; both zero-collect shapes exit 0 silently. This is the natural missing-behavior red; the deliberate violation (no zero-case check, no leaf-dir collection) is the base state itself, so no temporary edit is needed or made.

Condition trace (each done-criterion condition a decision can reachably break):
- "a run that collects zero fixtures fails naming the root" — reachable break: the throw placed after result printing would still exit non-zero but print nothing; the throw placed inside `fixtureDirectories` would fire before the sort. Case 2/3 catch both placements because they assert output content, not just exit code. The check sits at the one callsite; there is no other caller of `fixtureDirectories` (grep-verified), so no untraced path exists.
- "returns `[root]` when root holds `expected.json`" — reachable break: the early return inside the recursion would mis-collect nested leaves; case 1's assertion names the exact leaf path, and the default-run proof guards the recursion (28 names unchanged).
- No freshness, retry, or between-condition exists in this criterion.

### Criterion 2 (#968) — lint prints the error it fails on; clean tree exits 0

Test: new `.claude/hooks/tests/lint-error-level.test.ts` (bun:test; joins `hooks:selftest`'s glob with no config edit). It builds a scratch tree in tmp: copied `package.json` verbatim (the test fails if the `lint` script text drifts), copied `biome.json`, copied `.claude/scripts/file-url-pathname.grit` (referenced by biome.json's `plugins`), empty `.claude/skills`, `.claude/hooks`, `.claude/workspaces`, `.claude/workflow` and `shared` dirs, `integrations/zz-planted.ts` holding the probed error content (`declare const bag: { items: string[] } | undefined; export const v = [...bag?.items] /* padding */;` — biome 2.5.13 flags the spread of an optional chain as `lint/correctness/noUnsafeOptionalChaining`, an error), and a symlink `node_modules` → the repo's real `node_modules` (scratch-local, never written through). Two cases:

1. planted error present: `bun run lint` in the scratch exits non-zero and its combined output contains `integrations/zz-planted.ts` and `noUnsafeOptionalChaining` with a line:column position.
2. planted file absent: same command exits 0 — the flag-filtered warnings/infos of the minimal tree cannot fail the run, and the clean half of the criterion holds end-to-end.

Command: `akrogon run-check --name c2-lint-level -- bun test ./.claude/hooks/tests/lint-error-level.test.ts`
Plus the live-repo half: `akrogon run-check --name c2-repo-lint -- bun run lint` — exit 0 on the clean worktree.
Size: seconds-to-minutes (scratch cases ~2 s each; repo lint probed 1.8 s). Rerun trigger: `package.json` `lint` line, `biome.json`, or the biome version in `bun.lock`.

Red at planning: both cases red on base — the base `lint` script has no `--diagnostic-level=error`, so case 1 prints nothing about the planted file (charting proof `biome-error-level` already showed the default output hides it behind "Diagnostics not shown") and the copied-script verbatim copy itself still passes the file but fails the content assertion; recorded in `## Red evidence` from the actual base run.

Condition trace:
- "prints that error with its file and position and exits non-zero" — the only reachable break is a wrong flag spelling (`--diagnostic-level=error` vs `--diagnostic-level error`); biome's CLI rejects unknown forms loudly, failing case 1, so the criterion test is the condition case. No temporary edit: the base script already commits the violation, giving the natural red.
- "on the clean repo it exits 0" — reachable break: warnings or infos failing the run; case 2 and `c2-repo-lint` are exactly that assertion. Biome exits non-zero only on errors under the flag (verified by probe: minimal tree with only the `noExplicitAny` warning exits 0 — recorded in `## Red evidence`).
- Charting limit carried: the cheap suite's parallel-runner output printing is not proven by this leaf; `lint` runs inside `framework:verify:cheap` at implement end, and a red lint there is read from `akrogon verify`'s kept logs.

### Criterion 3 (#971) — publish builds the checkout; fixture passes without the workaround

Test: extend `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` with the detached-checkout publish case (D3), committed in the test commit.

Command: `akrogon run-check --name c3-publish-head -- bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` (the repo's own runner form, mirrored from `test:factory-update-proofs`: bare `bun test` defaults to a 5000 ms timeout that kills the release build's git operations mid-test — observed in `c3-publish-head-red` where two git-heavy tests timed out before their real result).
Fixture-run proof: `akrogon run-check --name c3-factory-update -- bun run test:factory-update` — full fixture suite green on the committed head, covering `wrangler-removed.fixtures.ts` with no `update-ref` of `main` (the edited fixture is exercised, not merely read: it publishes the old release from the detached pin and fails loudly if the builder reads `main`).
Size: minutes (`test:factory-update` is the long pole; history shows the suite is minutes-scale — implement records wall time). Rerun trigger: any edit under `admin-factory-update/`.

Red at planning: the new proof case is red on base — `publishRelease` on the detached clone throws the `git rm` error before the parent assertion (charting proof `release-from-head` on the same shape); recorded from the actual base run in `## Red evidence`.

Condition trace:
- "builds a release whose parent is the checkout's commit" — the criterion test is the condition case: any revert to `main` rethrows the git error (red), and a partial fix that builds HEAD but drops the parent edge fails assertion (a). No reachable intermediate state: `buildReleaseCommit` reads exactly one ref.
- "no `update-ref` of `main`" — proven by the edited fixture's green run: with `ref: "HEAD"` there is nothing for `update-ref` to compensate, and the fixture fails loudly (throwing `--check failed` or the publish error) if the built old release is wrong.
- CI path unaffected: `release-build.ts`'s `import.meta.main` passes `GITHUB_SHA` explicitly, never `HEAD` — verified by reading; no test needed, the line is outside the leaf's diff.

### Criterion 4 (#976) — constants corrected, OLDEV gone, recording untouched

No new test (the brief names typecheck + grep + the existing file run; the deleted case never ran and proves nothing). Commands:

- `akrogon run-check --name c4-grep -- sh -c '! grep -n "/home/ivan\|proof-34b\|consumer-pass-two-review" .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts && ! grep -n "pass-two-review-notes" <(grep -n "\.temp" .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts) && grep -q "kit.*fixtures.*recordings.*pass-two-review-notes" .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts && ! grep -n "OLDEV" .claude/workflow/scripts/check-context-acceptance.test.ts'` — the `RECORDINGS` line stays, the `.temp` paths carry no `pass-two-review-notes`, `OLDEV` is gone. (Final command shape may be simplified to sequential greps at implement; the locked observation is the six string states.)
- `akrogon run-check --name c4-acceptance-test -- bun test ./.claude/workflow/scripts/check-context-acceptance.test.ts` — green.
- `git diff` review: no file under `kit/fixtures/recordings/` in the leaf diff (mechanical: `git diff --name-only "$AKROGON_BASE"...HEAD` never lists that folder).
- Typecheck: inside `akrogon verify`'s `framework:verify:cheap` (`skills:typecheck` covers the capture script, `hooks:typecheck` the test file) — no separate proof command; the verify receipt is the observation.
Size: seconds (greps, single test file ~seconds). Rerun trigger: the two edited files.

Red at planning: none required — no new test is written for this criterion, and the base state passes the test-file run (base evidence recorded in `## Red evidence`: `bun test ./.claude/workflow/scripts/check-context-acceptance.test.ts` green at base with the OLDEV case skipped by its own gate). The criterion's red-on-base is the grep itself failing on the base content, observed by inspection, not a test.

Condition trace: the criterion is a set of static string states plus one deletion; a deletion cannot half-apply. The one behavioral risk — `RUN_REL`'s double use (consumer-side join vs prompt text) — is traced: `path.join(CONSUMER, RUN_REL)` yields `<consumer>/.temp/capture-analysis-validation/run`, and the prompt's `RUN_REL` text names the same infix relative to the consumer cwd; both consumers of the constant resolve to one folder, so the rename is coherent without running the script. `acceptConsumerTrust` before `createAcceptanceConsumer` is already ordered in `main` (line order verified), so a fresh path is trusted before verification — no condition the edit can break.

### Criterion 5 (#980) — gated reveal, regex still matches, no second copy

No new test (`assertVideoMarkup` is module-private behind an unguarded `await main()` and runs only inside a paid recording; the brief forbids importing it). Commands:

- `akrogon run-check --name c5-controls-regex -- sh -c 'grep -Pzo "(?s)<script>.*?</script>" .claude/skills/design-create-mockup/kit/video-playback.md | grep -Pq "controls\\\\s*=\\\\s*true|setAttribute\\\\(\\\\s*['\''\"]controls['\''\"]"'` — the emitted controller text still satisfies `assertVideoMarkup`'s controls check (exact regex `controls\s*=\s*true|setAttribute\(\s*['"]controls['"]` from `record-mockup-video.ts` line ~835). The implement command may use a small bun one-liner instead of nested grep escaping; the locked observation is "the regex matches inside the controller script block".
- `akrogon run-check --name c5-gating -- grep -n "err.name === 'NotAllowedError'" .claude/skills/design-create-mockup/kit/video-playback.md` plus `! grep -n "video.play().catch(offerManual)"` — the ungated form is gone, the gate is present.
- `akrogon run-check --name c5-no-second-copy -- sh -c '! grep -ln "offerManual" .claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md'` — no second controller copy (grep over the doc for `controls|offerManual|.play()` hits only the role-rules reference sentence).
Size: seconds. Rerun trigger: `video-playback.md` or `record-mockup-video.ts`'s regex.

Red at planning: none required — the criterion's failure mode exists in the base text (`video.play().catch(offerManual)` present, grep c5-gating red on base by inspection); no test file is added. Model-choice reading: none — the criterion locks a literal string state with a named source (the design's verbatim wording).

### Criterion 6 (#985) — guidance names the real permission source

No new test (brief: diff review). Commands:

- `akrogon run-check --name c6-template -- sh -c 'grep -q "Bash(bun:\*)" .claude/skills/_template/SKILL.md && grep -q "Bash(bun:\*)" .claude/workflow/orchestrator/parallel.md && ! grep -n "extraction and assembly batch skills:  allowed-tools" .claude/skills/_template/SKILL.md'` — both sites name `Bash(bun:*)`; the fixed-recipe lines are gone.
- Pin intact: `akrogon run-check --name c6-pin -- bun test ./.claude/hooks/tests/page-line-contract.test.ts` — green at base and must stay green (it pins `Bash(bun:*)` in `.claude/settings.json`, the running guard the retirement cites).
- Diff review: no `SKILL.md` of any `*-batch` skill in the leaf diff.
Size: seconds. Rerun trigger: the two docs or `.claude/settings.json`.

### Criterion 7 — lesson lines retired

Mechanical observation: `git diff` on `learnings/LESSONS.md` removes exactly the three lines (2026-11-20 fixtures-root, 2026-11-18 publishRelease, 2026-09-18 stale-authoring-guidance) and no other line; each history file gains its `Applied 2026-12-02 by …` line in the same commit as the stopping edit. The 2026-09-23 and 2026-10-11 lines are present and unmodified. Proven by diff review at implement end; no command beyond the diff.

## Red evidence (recorded at planning, commands run through `akrogon run-check`)

Base is `db45017f0a` (the worktree HEAD at planning, equal to `AKROGON_BASE`).

- `check c1-collect-all-red: 1` — criterion 1 red on base. The leaf-dir case exits 0 with empty output (zero cases collected, the vacuous pass of the lesson); the zero-fixtures case exits 0 silently for both the empty root and the nested non-fixture root. Red for the missing behavior; no temporary edit needed since the base commits the violation itself.
- `check c2-lint-level-red: 1` — criterion 2 red on base. With the unflagged base `lint` script, the planted error IS printed on the minimal tree (the 20-diagnostic cap only hides errors in a flooded tree), but the output also prints all six `noExplicitAny` warnings interleaved before the error — failing the flag assertion in both cases, and the warnings-only tree prints its warnings and still exits 0. The red pins the mechanism: the script carries no `--diagnostic-level=error`.
- `check c3-publish-head-red: 1` — superseded command form (no `--timeout`/`--isolate`): two git-heavy tests hit bun's 5000 ms default timeout. Recorded for the command correction; not evidence.
- `check c3-publish-head-red2: 1` — criterion 3 red on base, exact mechanism: `publishRelease` on the detached clone completes without error and the release's parent list is `["db45017f0ad43b9ee86a9cfb05b3b343b11d7f91"]` — the tip of `main` — instead of the detached checkout `650ef456267dd88c9f4ff160bf20ce7f11358bc0` (HEAD~5). The parent assertion catches the build reading `refs/heads/main`. All 10 pre-existing tests pass in the same run.
- `check c1-default-run-base: 0` — base green baseline: the default run passes all 28 fixture cases and fails none; the implement-end `c1-default-run` compares against this 28-case set.
- `check c4-acceptance-test-base: 0` — base green: 11 pass, 0 fail; the OLDEV-gated stale-evidence test is skipped silently because `.temp/context-acceptance/38af4c4` exists nowhere (the gate never fires — confirming the deletion loses no running case).
- `check c1-halt-log-base: 0` — base green for the sibling halt-log test.
- `check c6-pin-base: 0` — base green for the `Bash(bun:*)` pin (`page-line-contract.test.ts`).
- Probe evidence outside run-check (free, local, recorded here): `biome lint --diagnostic-level=error .claude integrations shared` on the clean worktree exits 0 in 1.8 s ("Checked 2193 files") — the shape of the implement-end `c2-repo-lint` proof; `bun run lint` inside the scratch-copy shape resolves biome through the symlinked `node_modules` and prints the planted error with file:line:column (mechanism probe for the c2 test).

## Implementation notes

- 2026-12-02: check.repair F1 replaces criterion 3's ambient `HEAD~5` target with the clone's initial `HEAD`, then creates one empty commit on `main` and detaches at the saved target. The old means fails in a supported depth-1 clone (`b-shallow-harness`, exit 1); the replacement passes the same 11 cases there (`b-f1-shallow-green`, exit 0) and still rejects a publisher changed to `ref: "main"` (`b-f1-broken-main`, exit 1 at the unchanged parent assertion). Commit `9bc07d9022`; no brief/design outcome or test assertion changed.
- 2026-12-02: criterion 3's proof command was corrected before the red run (recorded at planning): bare `bun test` on the proof file hits the 5000 ms default timeout inside the release build's git operations; the corrected command mirrors the repo's runner form `bun test --timeout=30000 --isolate` from `test:factory-update-proofs`. Same tests, same cases, a deliberate break (base `ref: "main"`) still fails — red evidence `c3-publish-head-red2`. Old command, new command, reason and guard evidence recorded in `implementation/report.md` beside criterion 3.
- 2026-12-02: implementation constraint — the leaf-dir case in `collect-all.test.ts` copies `halt-missing-page-map` rather than a pass fixture because only expected-halt fixtures' PASS lines name the input source path (the runner names pass/fail results by its scratch copy), so the leaf path is observable in output.
- 2026-12-02: implementation constraint — `lint-error-level.test.ts` copies the real `package.json`, `biome.json` and the grit plugin into scratch and symlinks `node_modules` so `bun run lint` resolves biome exactly as in the repo; the planted flood uses `noExplicitAny` warnings because the mechanism under test is severity filtering, and any error planted in the repo itself is forbidden by the brief.
