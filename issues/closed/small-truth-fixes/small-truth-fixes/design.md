# Design: small-truth-fixes

## Binding decisions, verbatim

From issues/chart/small-truths/forks/small-truths.md `## Taken` (A's picks under Full autopilot, 2026-12-02, not operator words):

- Q4 d. No batch skill frontmatter changes. `_template/SKILL.md`'s batch allowed-tools rule and `workflow/orchestrator/parallel.md`'s allowed-tools clause each say: the `!` startup line runs under the `Bash(bun:*)` entry in `.claude/settings.json`, so a batch skill's `allowed-tools` lists only the tools its own steps use. Reason: the four skills start today (2026-10-09 recording under current settings); adding Bash contradicts `test-check-batch`'s "Never use Bash". Rejected: a (B withdrew it), b (the recording already is the launch), c (direct callers exist; the render needs the ten `!` lines). Dissent: none.
- Q5 a. The kit controller's `offerManual` runs only when `err && err.name === 'NotAllowedError'`; the rule sentence says native controls appear when autoplay is denied. Fixture pages unchanged. The leaf runs `assertVideoMarkup` on the gated form and confirms `media-asset-integration.md` holds no second controller copy. Rejected: b (pinned hash, recorded outputs), c (ships visible controls on playing videos). Dissent: none.
- Q6 O2. render-paragraph-coverage `verify-fixtures.ts` only: `fixtureDirectories` returns `[root]` when `root` holds `expected.json`, and a run collecting zero fixtures fails naming the root. image-slot-coverage unchanged (fails loudly already). Rejected: a on both (a second mode in the image runner for a command no code caller uses), b alone (C's first pick; one more line makes the brief-written command work). Dissent: B would also add the zero-case check to image-slot-coverage before the canonical case.
- Q7 a. `package.json` `lint` becomes `biome lint --diagnostic-level=error .claude integrations shared`. Rejected: b (cap goes stale, floods logs), c. Dissent: none.
- Q8 a. `admin-factory-update/test/release-publisher.ts` `publishRelease` passes `ref: "HEAD"`; the `update-ref refs/heads/main` workaround in `framework-history/wrangler-removed.fixtures.ts` is deleted. `-f` on `git rm --cached` in `release-build.ts` not taken: no caller builds a ref that differs from its checkout once the publisher uses HEAD, and CI checks out `GITHUB_SHA`. Rejected: b (a guard to keep an unwanted input), c. Dissent: B and C would add `-f`; C called it unneeded for #971.
- Q9 b with the recording untouched. `test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` `CONSUMER` becomes `path.join(ROOT, '.temp', 'capture-analysis-validation', 'consumer')` and `RUN_REL` `path.join('.temp', 'capture-analysis-validation', 'run')`; the committed recording files are not edited; the script is not launched (paid capture). `workflow/scripts/check-context-acceptance.test.ts` loses `OLDEV` and the stale-evidence test, with no replacement: the deleted case never ran and no suite runs the file. Rejected: a (keeps closed-leaf names for the same edit), c. Dissent: B and C want a missing-`late_token` stub.
- Split: three standalone issues in framework, parallel, no blocked-by: `flatten-variant-optional` (#993), `status-lead-seed` (#979), `small-truth-fixes` (#960, #968, #971, #976, #980, #985).

Signposts (A's under Full autopilot), issues/chart/issue-loops/forks/signposts.md `## Taken`: "1a 2a 3a 4a 5a 6a 7a." 1a: "Keep a report when current code on a live path still has the defect, and fix it by changing or deleting that code."

Operator 2026-12-02 door message 2, verbatim: "We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code."

Operator 2026-12-02, verbatim "test in the backgroun" and "this is annoying"; A's reading: no probe or test opens a visible window.

Exclusions: the siblings `flatten-variant-optional` and `status-lead-seed` own the manifest and thank-you seed changes. Not in this leaf (recorded for the operator): retiring `migrate-to-baseline.js`, one batch dispatch path, `kit/form-error.astro`, adding `check-context-acceptance.test.ts` to a suite, and the absolute paths in `context-acceptance-consumer.ts`, `blueprint-run.ts` and `run-shape-inline-trace.ts`.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here:

- Bug fixes show red on the base first: the zero-case run (#960), the detached-checkout publish (#971).
- The #968 proof plants its error in a scratch copy, never in the repo.
- No paid launch: the capture script (#976) is proven by typecheck and reading, and the video controller (#980) by `assertVideoMarkup`, with no browser window.
- Deleted test (#976): the stale-evidence case never ran (its folder exists nowhere), so no expectation is lost.

## Leaf architecture

Six changes, no shared code. Owned surfaces:

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (`fixtureDirectories` and the zero-case check before fixtures run). `runFixture` names each result by its source path, so a root returned as the one fixture prints as the root (C). `collect-all.test.ts` and `halt-log.test.ts` keep passing (B probe, final check).
- `package.json` `lint`. It runs inside `framework:verify:cheap`.
- `.claude/skills/admin-factory-update/test/release-publisher.ts` and `test/framework-history/wrangler-removed.fixtures.ts`. `fixture-harness.ts` `publishFixtureRelease` calls `publishRelease`, so it builds from HEAD too. The wrangler fixture keeps the detach to `PIN_COMMIT` for the old release and returns to `main` before the incoming release.
- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` (two constants and the proof-34b comment; `RECORDINGS` stays). `main` calls `acceptConsumerTrust(CONSUMER)` before creating the consumer, so a new path is trusted by the script itself, and `sweepAbandonedLanes` does not touch `.temp/capture-analysis-validation/` receipts (C, final check).
- `.claude/workflow/scripts/check-context-acceptance.test.ts` (`OLDEV` and the test gated on `fs.existsSync(OLDEV)`).
- `.claude/skills/design-create-mockup/kit/video-playback.md` (`offerManual` call site and the "If `play()` rejects" rule). `assertVideoMarkup` needs only `setAttribute('controls'` or `controls = true` present. It is module-private and the module ends in an unguarded `await main()`, so the leaf proves the match by grep and leaves `record-mockup-video.ts` untouched. (B,C)
- `.claude/skills/_template/SKILL.md` (the "Batch allowed-tools rule" comment block) and `.claude/workflow/orchestrator/parallel.md` (the batch skill frontmatter bullet naming "minimal `allowed-tools` (Read, Write; extraction and assembly add Bash; …)"). `Bash(bun:*)` is pinned by `.claude/hooks/tests/page-line-contract.test.ts`.
- `learnings/LESSONS.md` and the three history files: `2026-11-20-fixtures-root-leaf-dir-vacuous.md`, `2026-11-18-publish-release-reads-main-not-checkout.md`, `2026-09-18-stale-authoring-guidance-regenerates-defect.md`.

The 2026-09-18 stale-guidance retirement cites `Bash(bun:*)` in `.claude/settings.json`, pinned by `page-line-contract.test.ts`, as the running guard that stops the startup prompt on every path, plus the rewritten guidance. Dissent: B would keep the line, since no guard stops other copyable guidance going stale; B names no live stale site, and the line's mechanism is the batch startup prompt (A, C).

Lessons kept: 2026-09-23 (three other scripts still hold absolute or leaf-named paths) and 2026-10-11 (the bounded-wait half and the fixture pages stay as they are).
