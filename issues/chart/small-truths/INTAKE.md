# Intake: small-truths

## Scope

Each named file states or does what the live path does: #960, #968, #971, #976, #979, #980, #985, #993, and #966/#991 by fork.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#960
- GitHub: Tamdoma/tamdoma-framework#968
- GitHub: Tamdoma/tamdoma-framework#971
- GitHub: Tamdoma/tamdoma-framework#976
- GitHub: Tamdoma/tamdoma-framework#979
- GitHub: Tamdoma/tamdoma-framework#980
- GitHub: Tamdoma/tamdoma-framework#985
- GitHub: Tamdoma/tamdoma-framework#993
- GitHub: Tamdoma/tamdoma-framework#966
- GitHub: Tamdoma/tamdoma-framework#991
- Operator: 2026-12-02 door session message 2 (verbatim in issue-loops/INTAKE.md and below)

## Source: operator 2026-12-02 message 2

Okay, I need you to consolidate all the issues into categories and chart them out properly. Use slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort. Full autopilot mode. Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework).

## Source: Tamdoma/tamdoma-framework#960

# verify-fixtures.ts exits 0 with zero cases run when --fixtures-root names a leaf fixture directory

Source: Tamdoma/tamdoma-framework#960
URL: https://github.com/Tamdoma/tamdoma-framework/issues/960

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-20-fixtures-root-leaf-dir-vacuous.md

Unverified intake.

## Observation

In render-coverage-shapes (2026-11-20), worker sub-briefs named per-fixture commands of the form `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/<name>`. Pointed at a single leaf fixture directory, the runner collected zero cases, printed no case lines and exited 0. Two workers noticed and re-verified through parent-dir copies. The whole-root criterion run (28/28 fixtures) was unaffected.

The same collection behavior is still present in the current source.

## Location

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts:38-45` (`fixtureDirectories`) and `:170-173` (result collection and exit)
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts:53-58` (`fixtureDirectories`) and `:352-355`

## Reproduction

Run either runner with `--fixtures-root` set to one fixture's own directory instead of its parent. Not run in this filing. The lesson reports it happened on every per-fixture command in that leaf.

## Expected behavior

Not provided.

## Urgency

A per-fixture proof command reports success while running no case, so it gives no evidence. Workaround from the lesson: point `--fixtures-root` at the fixture's parent directory, or read the runner's collection rule before writing the command.

## Suspected cause

Supported hypothesis (agent, from the source and the lesson). `fixtureDirectories(root)` calls `readdirSync(root)` and keeps only child directories that hold `expected.json` (render-paragraph-coverage) or `fixture.json` (image-slot-coverage), recursing into the rest. It never checks whether `root` itself is a fixture, so a leaf fixture directory yields an empty list. The render-paragraph-coverage runner then throws only when `failed.length > 0` (`:173`), so an empty result list prints nothing and exits 0. The image-slot-coverage runner always appends `runCanonicalHandoffFixture()` (`:352`), so a leaf directory runs zero fixture cases but still prints one PASS line for the canonical handoff fixture.

Whose view: reporter (lesson) and agent.

Files read: both `verify-fixtures.ts` files above, `learnings/history/2026-11-20-fixtures-root-leaf-dir-vacuous.md`.

Not inspected: the worker returns `worker-2.md` / `worker-3.md` the history cites, and any skill file that names per-fixture commands for these runners (a grep of `.claude/skills` `*.md` found none). Not run, so actual exit codes are from source reading only.

Related reports: none found (searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-11-29` limit 60, and `fixtures-root verify-fixtures` limit 10).

## Source: Tamdoma/tamdoma-framework#968

# Cheap suite lint printed "Found 1 error" with no location; a red-first test file lint error surfaced only at implement-end verify

Source: Tamdoma/tamdoma-framework#968
URL: https://github.com/Tamdoma/tamdoma-framework/issues/968

Origin repo: Tamdoma/tamdoma-framework
Lesson history: none found (lesson cites "pagespeed-cause implement 2026-11-28"; evidence at issues/closed/technical-seo-loop/pagespeed-cause/pagespeed-cause/implementation/report.md:40)

Unverified intake.

## Observation

In the pagespeed-cause leaf (2026-11-28), the red-first test commit held `audit?.['details'] as ...` in `integrations/tests/pagespeed.test.ts:1248`, which biome reports as `noUnsafeOptionalChaining` at error severity. The unit proof commands (`bun test ... pagespeed.test.ts`) passed 43/43. The first `akrogon verify` on the merged head `fbe1662d23` went red in cheap with exit 1. The lint output said "Found 1 error" without showing where it was. The location was found only by rerunning biome with a high `--max-diagnostics` (`issues/closed/technical-seo-loop/pagespeed-cause/pagespeed-cause/implementation/report.md:40-41`).

On 2026-12-01, a run of `bun run lint` printed 20 diagnostics, then "Diagnostics not shown: 29511", with 5208 warnings and 24323 infos.

## Location

- `package.json:18`: `"lint": "biome lint .claude integrations shared"`
- `package.json:197`: `framework:verify:cheap` runs `lint` among its parallel members
- `issues/config.yaml:11`: `checks.cheap: bun run framework:verify:cheap`
- `biome.json`: `files.includes` covers `integrations/**/*.ts` and `.claude/**/*.ts`, test files included

## Reproduction

1. Commit a test `.ts` file under a linted path with one biome error-severity rule hit (for example `noUnsafeOptionalChaining`).
2. Run the file's `bun test` proof command: it passes.
3. Run `bun run lint` or `bun run framework:verify:cheap`: the count shows one error, and its location can fall outside the 20 printed diagnostics.

Seen once in pagespeed-cause. The diagnostics count was confirmed on 2026-12-01.

## Expected behavior

Not provided.

## Urgency

The red shows up one pass late, at implement-end verify instead of at the red-first commit, and costs a diagnosis round to find the location. Workaround from the lesson: rerun biome with a high `--max-diagnostics` and capture stderr to see the location.

## Suspected cause

Supported hypothesis (agent and reporter). The main condition is that `lint` runs `biome lint` with its default diagnostics cap over a tree that currently holds about 29.5k warnings and infos. The printed diagnostics fill with lower-severity entries, so a single error can go unprinted while still counted. A contributing condition is that `bun test`, which unit proof commands use, does not lint. The first lint over a touched test file happens in the cheap suite at implement end. The base `3349fa3e73` had no `audit?.` line, so the error was new to the leaf (report.md:44).

Whose view: both.

Files read: `package.json` (lines 10-30, 197, 205), `biome.json`, `issues/config.yaml`, `issues/closed/technical-seo-loop/pagespeed-cause/pagespeed-cause/implementation/report.md:30-45`.

Not inspected: the kept log `implementation/check-cheap-1795885697156-1216356.log`, and biome's own ordering of printed diagnostics by severity. If biome prints errors before warnings and infos, the cap would not explain the missing location.

Related reports: none found (searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-11-29` limit 60, `biome max-diagnostics` limit 10, `biome lint diagnostics` limit 10).

## Source: Tamdoma/tamdoma-framework#971

# publishRelease builds from refs/heads/main regardless of the fixture checkout, so a checkout that differs from main fails one call later as an unrelated git rm error

Source: Tamdoma/tamdoma-framework#971
URL: https://github.com/Tamdoma/tamdoma-framework/issues/971

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-18-publish-release-reads-main-not-checkout.md

Unverified intake.

## Observation

`publishRelease` and `publishFixtureRelease` build the release from `refs/heads/main`, not from HEAD or the working tree. When a fixture checks out a different commit than `main` and then publishes, nothing fails at the publish call. The failure shows up one call later, inside the release builder, as a `git rm` error on `issues/` that does not name the cause.

The recorded case (leaf `pages-wrangler-home`, 2026-11-18) ran `cloneSharedFramework(frameworkDir, "HEAD")`, `git checkout PIN_COMMIT`, then `publishRelease(frameworkDir)`, and failed in `buildReleaseCommit`. A follow-up `git branch -f main PIN_COMMIT` was refused because `main` was checked out (`fatal: cannot force update the branch 'main' used by worktree at <frameworkDir>`).

The same code path is still in place.

## Location

- `.claude/skills/admin-factory-update/test/release-publisher.ts:14`: `publishRelease` calls `buildReleaseCommit` with `ref: "main"` hard-coded.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts:443-445`: `publishFixtureRelease` delegates to `publishRelease`.
- `.claude/skills/admin-factory-update/scripts/release-build.ts:52,63`: `buildReleaseCommit` resolves `opts.ref` and `read-tree`s `opts.ref^{tree}`, then runs `git rm -rq --cached` on the drop list (:65).
- Callers: framework-history fixtures under `.claude/skills/admin-factory-update/test/framework-history/` (for example `bun-pin-drop.fixtures.ts:70`, `transition-five.fixtures.ts:83`) and `fixture-harness-proof.test.ts:94`.

## Reproduction

From the lesson history: clone the shared framework with `cloneSharedFramework(frameworkDir, "HEAD")`, `git checkout <older commit>`, call `publishRelease(frameworkDir)`. Result: a `git rm` error inside `buildReleaseCommit`. Frequency: any fixture whose HEAD differs from `refs/heads/main` at publish time. Not reproduced in this pass. Evidence logs named in the history: `check wrangler-removed` and `check wrangler-removed2` under `issues/open/pages-wrangler-home/pages-wrangler-home/implementation/`.

## Expected behavior

A fixture author can tell from the publish call itself which commit the release is built from, and a mismatch between the checkout and `main` does not surface later as an unrelated `git rm` error. Exact behavior not provided.

## Urgency

Test-harness only. Cost is a misleading failure and a debug cycle for fixture authors who need a release of a non-HEAD commit. Known workaround (used by `framework-history/wrangler-removed.fixtures.ts`): `checkout --detach <commit>`, `git update-ref refs/heads/main <commit>`, publish, then restore `main` with `update-ref` and `checkout main`.

## Suspected cause

Supported hypothesis. Main condition: the builder input is the `main` ref passed by `release-publisher.ts:14`, while fixture authors move HEAD. Nothing compares HEAD with `refs/heads/main` before building, so a mismatch is not reported at the publish call. Contributing condition: `cloneSharedFramework` (`fixture-harness.ts:437-441`) runs `checkout -qB main <checkout>`, which makes HEAD and `main` agree by default and hides the dependency until a fixture checks out another commit.

The lesson attributes the `git rm` failure to the index and drop step running against `main`'s tree while the working tree is at an older commit. That exact step was not traced in this pass: `read-tree` uses a private `GIT_INDEX_FILE` (`release-build.ts:54-56,63`), so how the working-tree state reaches the `git rm` step is an evidence gap.

Whose view: reporter (lesson) and agent.

Files read: `.claude/skills/admin-factory-update/test/release-publisher.ts`, `.claude/skills/admin-factory-update/scripts/release-build.ts` (35-90), `.claude/skills/admin-factory-update/test/fixture-harness.ts` (435-460), the lesson history file. Callers located by grep for `publishFixtureRelease`.

Not inspected: the kept logs under `issues/open/pages-wrangler-home/`, and the full `git rm` error text. A rerun of the reproduction showing the publish succeeding with HEAD different from `main` would disprove current reachability.

Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "publishRelease main" and "release-build read-tree", limit 10, plus the filing account's reports since 2026-11-29, limit 60).

## Source: Tamdoma/tamdoma-framework#976

# Permanent scripts still hardcode .temp paths named after closed leaves (capture-analysis-validation.ts, check-context-acceptance.test.ts)

Source: Tamdoma/tamdoma-framework#976
URL: https://github.com/Tamdoma/tamdoma-framework/issues/976

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-23-leaf-path-hardcoded-in-script.md

Unverified intake.

## Observation

Two permanent files under `.claude/` hardcode `.temp/` paths named after the leaf or proof run that wrote them, so every later run reads or writes under the old leaf's name:

- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts:49` sets `CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-pass-two-review'` (an absolute path on one machine), and `:50` sets `RUN_REL = path.join('.temp', 'pass-two-review-notes', 'run')`. `pass-two-review-notes` is the leaf `issues/closed/backlink-audit-run/run-unblock/pass-two-review-notes`. The script uses both for the live capture run (`:138`, `:154-170`).
- `.claude/workflow/scripts/check-context-acceptance.test.ts:102` sets `OLDEV = path.resolve(import.meta.dir, '../../../.temp/context-acceptance/38af4c4')`, named after the leaf `issues/closed/fork-context-size/context-acceptance` and one commit. The test at `:181` runs its case only `if (fs.existsSync(OLDEV))`. That folder does not exist in the current checkout, so the case is skipped here.

The site the lesson first recorded, `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:309`, is fixed: `selfTest()` now uses `mkdtempSync` under `os.tmpdir()`.

## Location

- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts:49-50` (run per `kit/fixtures/recordings/pass-two-review-notes/README.md:41`)
- `.claude/workflow/scripts/check-context-acceptance.test.ts:102`, `:181-183`
- `.claude/hooks/scripts/run-with-checkout-guard.ts:99-101` (the only related guard found)

## Reproduction

Not run. Per source reading: running `bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` builds its consumer at the absolute `.temp/proof-34b/...` path and writes the run under `.temp/pass-two-review-notes/run`. Running `check-context-acceptance.test.ts` on a checkout without `.temp/context-acceptance/38af4c4` silently skips the stale-evidence case.

## Expected behavior

Not provided. The lesson states that a permanent script's output paths do not name the leaf that authored it.

## Urgency

Low. `.temp/` is gitignored, so nothing is committed. Impact: artifacts from later runs are labeled with a closed leaf's name, `capture-analysis-validation.ts` only works on a machine with the same absolute checkout path, and the `check-context-acceptance.test.ts` case at `:181` gives no signal when its folder is absent. No known workaround beyond running on the original machine.

## Suspected cause

Supported hypothesis (agent): paths chosen during a leaf's proof run were written into permanent files as literals, and nothing reviews script sources for leaf slugs. `run-with-checkout-guard.ts:99-101` reports only new ignored entries that appear during a guarded run (hooks:selftest), so a script that is not run under the guard, or a test that only reads an existing folder, is not seen. The fix for #668 (leaf `blind-capture-consumer`) moved one `issues/chart/` input path out of `capture-shared.ts`; its done-criterion 5 covers `issues/chart/` input paths only, not `.temp/<leaf>` paths.

Whose view: agent, from the lesson record, the /learn-issues sort evidence and current source.

Files read: `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` (lines 40-60, 138-170), `.claude/workflow/scripts/check-context-acceptance.test.ts` (lines 95-110, 181-183), `.claude/hooks/scripts/run-with-checkout-guard.ts` (lines 90-105), `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (lines 300-315), `learnings/history/2026-09-23-leaf-path-hardcoded-in-script.md`, `issues/closed/blind-capture-consumer/blind-capture-consumer/brief.md`.

Not inspected: a full scan of `.claude/**` for other leaf slugs in path literals. Neither script was run.

Related reports: Tamdoma/tamdoma-framework#668 (same lesson, closed completed by leaf `blind-capture-consumer`, which fixed a different instance in `capture-shared.ts`; the cases above remain). Searched Tamdoma/tamdoma-framework, queries "hardcoded .temp path" and "capture-analysis-validation", state all, limit 10 each, plus the filing account's reports since 2026-11-29, limit 50.

## Source: Tamdoma/tamdoma-framework#979

# dev-build-astro kit/thank-you.astro still picks the analytics transport by sniffing for a gtm.js script tag

Source: Tamdoma/tamdoma-framework#979
URL: https://github.com/Tamdoma/tamdoma-framework/issues/979

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md

Unverified intake.

## Observation

A lesson recorded on 2026-09-18: choosing the analytics transport by probing for an injected script tag depends on load order, not on configuration. If GTM injection is deferred (for example by a consent gate), the `gtm.js` tag is not yet in the DOM when the thank-you seed runs. The seed then takes the ga4-direct branch and pushes a gtag-style `arguments` entry that GTM `dlv` variables cannot read, and the lead is lost.

The live status-page path no longer does this. `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs:247` stamps `transport: resolveTransport(project)`, and `.claude/skills/dev-build-astro/kit/status-lead.js:1-8` takes the transport as an argument and says "never sniff the DOM for gtm.js".

The old pattern is still in the repo:

- `.claude/skills/dev-build-astro/kit/thank-you.astro:31` runs `if (document.querySelector('script[src*="googletagmanager.com/gtm.js"]'))`, pushing the GTM shape when found (line 32) and calling `gtag('event', 'generate_lead', lead)` otherwise (lines 34-35).
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md:247` says "`generate_lead` is emitted by the thank-you page seed".
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md:332` says page head scripts ("the thank-you lead seed") run after the snippet.
- `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts:163` reads `kit/thank-you.astro` as the seed code for its emission check.

## Location

Tamdoma framework, `dev-build-astro` kit (`kit/thank-you.astro`) and its analytics subroutine docs (`subroutines/analytics/ga4-direct.md`, `subroutines/analytics/gtm.md`).

## Reproduction

Not reproduced. From the lesson history: build a site whose GTM loader injects `gtm.js` after the thank-you seed runs (consent-gated or deferred), with the seed from `kit/thank-you.astro`. On a thank-you visit the seed takes the ga4-direct branch and GTM does not receive the lead in a shape its `dlv` variables read.

## Expected behavior

Not provided.

## Urgency

Low confidence that any build is affected today. Nothing found copies `kit/thank-you.astro` into a site: the generated thank-you page comes from `generate-status-pages.mjs`. The file is still named by the two analytics docs and read by a test, so it can be taken as the reference seed. If it is copied into a site with deferred GTM injection, leads are silently lost. Workaround: none needed for the generated status-page path.

## Suspected cause

Supported hypothesis: the stamped-transport fix landed in the new status-page path (`generate-status-pages.mjs`, `kit/status-lead.js`), but the older kit seed `kit/thank-you.astro` was left in place with the DOM sniff, and the docs and test still point at it. The review that found this rated it a Nit because consent was out of design scope and the standard snippet injects eagerly.

Whose view: agent, from the lesson record.

Files read: `learnings/history/2026-09-18-script-tag-mode-detection-delayed-injection.md`, `.claude/skills/dev-build-astro/kit/thank-you.astro` (15-45), `.claude/skills/dev-build-astro/kit/status-lead.js` (1-10), `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` (240-250), `ga4-direct.md` (243-250), `gtm.md` (328-335), `open-event-items.test.ts` (155-170). Grepped `.claude/skills/dev-build-astro`, `.claude/skills/dev-assemble-batch` and `.claude/workflow` for `kit/thank-you` and `thank-you.astro`: only generated-page targets in `generate-status-pages.mjs` and `page-assembly-finalize.md:212`, none copying the kit file.

Not inspected or would disprove: whether any assembly worker prompt or kit manifest outside those folders hands `kit/thank-you.astro` to workers. A copy path from the kit file into `src/pages/` would raise the impact.

Related reports: Tamdoma/tamdoma-framework#170 (closed) is related but different: the consent-lifecycle verifier matched the `gtm.js` selector string inside this same kit seed as analytics output. Searched Tamdoma/tamdoma-framework, all states, filing account's reports since 2026-11-29 (limit 60), and keywords "thank-you lead seed" (limit 10) and "gtm.js script sniff" (limit 10).

## Source: Tamdoma/tamdoma-framework#980

# Mockup background-video controller shows native controls on any play() rejection, including transient AbortError

Source: Tamdoma/tamdoma-framework#980
URL: https://github.com/Tamdoma/tamdoma-framework/issues/980

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-11-fixture-reveal-transient-aborterror.md

Unverified intake.

## Observation

Lesson-triggered report. `video.play()` rejects with a transient `AbortError` when a `pause()` lands while a `play()` promise is pending (the IntersectionObserver pause/play cycle under scroll churn), not only with `NotAllowedError` on autoplay policy denial. A `.catch` that surfaces manual playback on any rejection therefore surfaces it on a video that still plays. In the lesson case the hidden-toggle fixture unhid its toggle under load and the probe read `paused_persists: true`.

Only the regression fixture (`.claude/hooks/tests/fixtures/mockup-video/regressions/variant-01-hidden-toggle.html:355`, now checks `e.name === 'NotAllowedError'`) and the probe (`.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs:99-103`, treats controls-set and toggle-reveal as signals, not early exits) changed. The same form is still present at:
- `.claude/skills/design-create-mockup/kit/video-playback.md:57` — the reference controller, which mockup builders are told to emit verbatim or equivalently: `video.play().catch(offerManual);`, where `offerManual` sets `controls` (`:44`). The rule at `:94` says "If `play()` rejects ... the controller sets the `controls` attribute", with no error name.
- `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/variant-01-dock-ledger.html:405`
- `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/variant-02-harbor-signal.html:427`
- `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/playback-background-reduced-motion/variant-01-bg.html:44`

## Location

- design-create-mockup background video role: `kit/video-playback.md` reference controller, used by the build and finalize subroutines (`page-builder.md`, `variant-builder.md`, `page-assembler.md`, `variant-assembler.md`) and `dev-build-astro/subroutines/phases/media-asset-integration.md`.
- mockup-video and test-audit-design-impeccable playback fixtures listed above.

## Reproduction

Not run in this pass. From the lesson: scroll a background video in and out of view under load so `pause()` overlaps a pending `play()`. The play promise rejects with `AbortError` and the catch handler runs. In the lesson case the flip happened "every time" under probe load.

## Expected behavior

Manual playback surfaces when autoplay is denied, as the kit rule intends, not when a play request is aborted by the controller's own pause.

## Urgency

Not provided. Impact: generated mockups (and sites built from them) can show native video controls on a background video that is playing. Fixtures built on the same form can give the probe signals unrelated to policy denial. The probe-side change reduces the test-side effect.

## Suspected cause

Supported hypothesis (agent view): the reference controller in `kit/video-playback.md` and its rule text treat every `play()` rejection as policy denial, and the repair after the lesson changed only the regression fixture and the probe, so the kit and the other fixtures copied from it keep the ungated form.

Files read: `.claude/skills/design-create-mockup/kit/video-playback.md:25-100`, the fixture lines listed above, `playback-probe.mjs:95-105`, `learnings/history/2026-10-11-fixture-reveal-transient-aborterror.md`, and a grep of `.claude/skills` for files that load `video-playback.md`.

Not inspected: generated mockups or built sites in client projects, and a live browser run of the kit controller. A run showing `controls` never set on a playing video under scroll churn would disprove the user-facing part.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60; "AbortError play" limit 10; "video-playback offerManual" limit 10; "background video controls" limit 10.

## Source: Tamdoma/tamdoma-framework#985

# Skill template and parallel.md still teach allowed-tools: [Read, Write] for batch skills; four live forked batch skills with bun startup lines still omit Bash

Source: Tamdoma/tamdoma-framework#985
URL: https://github.com/Tamdoma/tamdoma-framework/issues/985

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md

Unverified intake.

## Observation

A lesson recorded on 2026-09-18: leaf `batch-startup-permissions` fixed three batch worker skills whose `allowed-tools: [Read, Write]` blocked their `!` startup line (`bun … inject-context.ts`) with a permission prompt, so directly invoked forks never started. The authoring guidance that teaches that frontmatter was left unchanged.

That guidance still teaches it:

- `.claude/skills/_template/SKILL.md:134-135`: "Batch allowed-tools rule … writer and composition batch skills: allowed-tools: [Read, Write]". The same template ships a `!` inject-context startup line right after the frontmatter (line 138).
- `.claude/workflow/orchestrator/parallel.md:340`: batch skill frontmatter takes "minimal `allowed-tools` (Read, Write; extraction and assembly add Bash; …)", and line 341 says its `!` lines inject principles, libraries and subroutines.

Live `context: fork` batch skills whose SKILL.md has 10 `!` inject-context lines and whose `allowed-tools` omits Bash:

- `.claude/skills/test-check-batch/SKILL.md:9`: `allowed-tools: [Read, Write]`
- `.claude/skills/design-variant-batch/SKILL.md:9`: `allowed-tools: [Read, Write]`
- `.claude/skills/test-schema-batch/SKILL.md:9`: `allowed-tools: [Read, Write]`
- `.claude/skills/test-meta-tag-batch/SKILL.md:9`: `allowed-tools: [Read, Write, WebSearch, WebFetch]`

For comparison, the fixed `write-batch`, `design-compose-batch` and `dev-assemble-batch` list Bash.

`.claude/hooks/scripts/scan-skill-shape.ts:490` inspects `tools`/`allowed-tools` only for `AskUserQuestion` on forked skills.

## Location

Tamdoma framework, skill authoring guidance (`.claude/skills/_template/SKILL.md`, `.claude/workflow/orchestrator/parallel.md`) and the four batch worker skills above.

## Reproduction

Not reproduced for the four skills. From the lesson history (pre-change probe under an isolated `CLAUDE_CONFIG_DIR`): directly invoking a forked batch skill with `allowed-tools: [Read, Write]` gave `Shell command permission check failed for pattern "!`bun … inject-context.ts" …": … requires approval` and no `task_started`.

## Expected behavior

Not provided.

## Urgency

The pooled path is not affected: `meta-batch-slot-*` skills declare `allowed-tools: [Read, Write, Bash, WebSearch, WebFetch]` and render the worker through `inject-context --render`. A direct Skill invocation of one of the four skills would hit the startup permission prompt and not start. Any new batch skill written from the template or `parallel.md` as a writer or composition skill gets the same frontmatter. Workaround: dispatch through a pooled batch slot.

## Suspected cause

Supported hypothesis: the earlier fix changed only the three instance frontmatter lines. The template rule and `parallel.md` were not changed, so the shape stays copyable, and no scan relates a forked skill's `!` shell startup line to Bash being in its `allowed-tools`. Whether the four current skills were authored from that guidance was not established.

Whose view: agent, from the lesson record.

Files read: `learnings/history/2026-09-18-stale-authoring-guidance-regenerates-defect.md`, `.claude/skills/_template/SKILL.md` (128-140), `.claude/workflow/orchestrator/parallel.md` (335-345), frontmatter and `!` line counts of the seven batch skills named above, `.claude/skills/meta-batch-slot-1/SKILL.md` (frontmatter), and grep of `allowed-tools` in `.claude/hooks/scripts/scan-skill-shape.ts`.

Not inspected or would disprove: whether any of the four skills is ever invoked directly rather than through a pooled slot. Whether current Claude Code still blocks a `!` line the skill's `allowed-tools` does not cover was not re-probed. A probe where a direct invocation of one of the four starts cleanly would disprove the impact.

Related reports: Tamdoma/tamdoma-framework#27 (closed) is the original report for `write-batch`, `arch-template-build-batch` and `design-compose-batch`. The present report covers the guidance and four other skills. Searched Tamdoma/tamdoma-framework, all states, filing account's reports since 2026-11-29 (limit 60), and keywords "batch allowed-tools Bash" (limit 10) and "batch startup permission" (limit 10).

## Source: Tamdoma/tamdoma-framework#993

# Manifest variants[].optional is live in SKILL.md frontmatter but absent from ManifestVariant, and handoff validation never reads it

Source: Tamdoma/tamdoma-framework#993
URL: https://github.com/Tamdoma/tamdoma-framework/issues/993

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-13-manifest-variant-optional-undermodelled.md

Unverified intake.

## Observation

Lesson case (2026-09-13, leaf manifest-lint): the first `collectInputEntries` walked the sections `ManifestVariant` declares, missed `variants[].optional`, and a live `type: object` input escaped the lint until review. That test helper was repaired (commit cec4d42cba).

The type gap and the validator gap are still present:

- `.claude/hooks/types/contracts.ts:25-28`: `ManifestVariant` declares only `when` and `required`.
- Live frontmatter carries `variants[].optional`, for example `.claude/skills/test-audit-technical-seo/SKILL.md:70` (`scope: setup` variant, `optional: target_url`) and `:92` (`scope: planning` variant, `optional: business_schema_type`).
- `.claude/hooks/validation/validate-handoff-schema.ts` reads only `variants[].required` in every place it walks variants:
  - `validateManifestStructure` (:507-527) checks entry shape for `variants[].required` only.
  - `buildInputTypeMap` (:452-478) adds `variants[].required` entries, not `variants[].optional`.
  - `activeManifestEntries` (:703-707), `activeVariantInputs` (:725-737) and `validateInputBounds` (:836-838) use `variant.required` only.
- The only reader of `variants[].optional` is the test helper `collectInputEntries` (`.claude/hooks/tests/validate-handoff-schema.test.ts:1675-1693`), which reaches it through a `JSON.parse(JSON.stringify(variant))` cast because the type has no such field.

So a malformed entry under `variants[].optional` gets no manifest shape check, and a handoff value for such a key gets no type or bound check from its declared entry.

## Location

Tamdoma framework, SKILL.md `inputs.variants[]` manifests, `.claude/hooks/types/contracts.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`.

## Reproduction

Not provided. From the code above: give a skill a `variants[].optional` entry with an invalid `type` or a bound, then validate a handoff that activates the variant. Neither the manifest check nor the input checks read that entry.

## Expected behavior

Not provided.

## Urgency

No observed bad handoff. Impact: inputs declared under `variants[].optional` are outside every manifest and input check in handoff validation, and new scans written against `ManifestVariant` miss them the same way the lesson case did. Known workaround: Not provided.

## Suspected cause

Supported hypothesis. Main condition: `ManifestVariant` under-models live frontmatter, and the validator code is written against that type, so every variant walk iterates `required` only. Contributing condition: test files are excluded from `tsconfig.hooks.json` (per the lesson history), so the test helper's access to the undeclared field produced no type error that would surface the gap.

Whose view: both (lesson record and sort evidence from the reporter; validator walk sites from agent inspection).

Files read: `learnings/history/2026-09-13-manifest-variant-optional-undermodelled.md`, `.claude/hooks/types/contracts.ts:15-45`, `.claude/hooks/validation/validate-handoff-schema.ts` (:435-530, :700-740, :830-845, grep of `variants`), `.claude/hooks/tests/validate-handoff-schema.test.ts:1670-1695`, `.claude/skills/test-audit-technical-seo/SKILL.md:60-95`.

Not inspected: whether another validator (for example `validate-producer-consumer-bindings.ts` or the handoff resolver) reads `variants[].optional`, and the full list of skills that carry it. The lesson's original example (`dev-lens-connector` `gallery_presentation`) no longer appears in that SKILL.md.

Related reports: Tamdoma/tamdoma-framework#973 (open, same manifest shape check at validate-handoff-schema.ts:505-527, different defect: `variants[].when` keys never tied to declared inputs). Searched Tamdoma/tamdoma-framework, states all: `ManifestVariant` (limit 10, none), `variants optional manifest` (limit 10, #187 unrelated), and the filing account's reports since 2026-11-29 (limit 50, #973 related, none covering).

## Source: Tamdoma/tamdoma-framework#966

# migrate-to-baseline preflight classifies shapes as legacy on marker absence, so shapes its transforms mangle halt late as MIGRATION_CANDIDATE_UNBUILDABLE

Source: Tamdoma/tamdoma-framework#966
URL: https://github.com/Tamdoma/tamdoma-framework/issues/966

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-18-preflight-classifier-transform-validity.md

Unverified intake.

## Observation

The preflight classifiers in `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` mark a project shape `legacy` (migratable) based on marker presence or marker absence after a transform, not on whether the transform produces valid output. In the 2026-09-18 case, three shapes (inline `astro:page-load` handlers, mid-line `experimental:` blocks, hooks-first `single-sitemap-output`) classified `legacy`, their transforms emitted unparseable output, and the run halted late with `MIGRATION_CANDIDATE_UNBUILDABLE` instead of `PREFLIGHT_UNRECOGNIZED_SHAPE` naming the file.

Those three shapes were patched one by one, but the mechanism is still reachable in the current file:

- `classifyLayoutShape` runs `transformLayout` and accepts when the router markers are gone from the output (migrate-to-baseline.js:332-340). It does not check that the output parses.
- No classifier parses transform output before the candidate build. The only catch for a mangled transform is `MIGRATION_CANDIDATE_UNBUILDABLE` after `installAndBuild` (migrate-to-baseline.js:1206-1213).
- The commented-config case from lesson L60 (`experimental:` inside a `//` comment) is a live shape that classifies `legacy` and is then mangled by `stepCsp`.

## Location

`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js`: preflight classifiers (`classifyLayoutShape` :319-341, `classifyCspShape` :277-317, `classifySitemapShape` :199-224), migrate steps (`stepCsp` ~:620-645, `transformLayout` :659+), candidate build halt (:1206-1213).

## Reproduction

Per the lesson history: direct probes of the exported classifier and transform functions with each of the three named shapes classified `legacy`, the transform emitted unparseable output, and the run halted `MIGRATION_CANDIDATE_UNBUILDABLE`. A current reproduction with the L60 commented-config shape: Not provided.

## Expected behavior

A shape the transform cannot handle halts in preflight with `PREFLIGHT_UNRECOGNIZED_SHAPE` naming the file, before any edit, as the preflight contract states.

## Urgency

Byte-safety holds because migration runs on a temp copy. Impact is a late halt with a misleading code and file, after a full install and candidate build, or silently wrong output when mangled text still parses. Known workaround: Not provided.

## Suspected cause

Supported hypothesis. Classifiers decide `legacy` from the transform's marker conditions (markers present, or markers gone after `transformLayout`), not from the transform's applicability to the shape. `classifyCspShape` keys on the first `experimental:` match, `classifySitemapShape` on substring presence (`single-sitemap-output`, `readdirSync`, `renameSync`, `rmSync`), and `classifyLayoutShape` on marker absence after the transform. Contributing condition: the patches at migrate-to-baseline.js:528 (`enclosingBrace`), :636-641 (`stepCsp` replaces only the experimental span) and :672-689 (balanced page-load scanning) each fixed one shape inside a transform, leaving the classification basis unchanged, so any further shape the transform mishandles still passes preflight.

Whose view: both (lesson record and agent inspection of the current file).

Files read: `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` (:199-232, :277-360, :515-535, :625-695, :1190-1220), `learnings/history/2026-09-18-preflight-classifier-transform-validity.md`, `learnings/LESSONS.md:60` (L60 commented-config lesson).

Not inspected: a live run against the L60 commented-config shape, and whether a different shape now reaches `stepSitemapFinalizer` or `transformLayout` with unparseable output. A probe showing every `legacy`-classified shape yields parseable transform output would disprove reachability.

Related reports: Tamdoma/tamdoma-framework#657 (closed, same script family, different defect: pageshow/pagehide binding), Tamdoma/tamdoma-framework#421 (closed, different defect: ESM import of CJS helpers). Searched Tamdoma/tamdoma-framework, states all: `migrate-to-baseline preflight` (limit 10, none), `PREFLIGHT_UNRECOGNIZED_SHAPE` (limit 10, none), `migrate-to-baseline` (limit 10, two above), `baseline migration classifier` (limit 10, none), and the filing account's reports since 2026-11-29 (limit 50, none covering).

## Source: Tamdoma/tamdoma-framework#991

# migrate-to-baseline reads a commented-out `// experimental: { csp: true }` line in astro.config as live legacy CSP config

Source: Tamdoma/tamdoma-framework#991
URL: https://github.com/Tamdoma/tamdoma-framework/issues/991

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-18-scanners-skip-strings-not-comments.md

Unverified intake.

## Observation

`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` treats commented-out config in `astro.config` as live. Its scanner helpers skip text inside `'`, `"` and `` ` `` strings but not inside `//` or `/* */` comments.

Recorded case (astro-baseline-migration, 2026-09-18, review-A N3): a commented-out `// experimental: { csp: true }` line classified as a live `legacy` CSP shape. `stepCsp` then wrote a multi-line `security: {...}` block at the match position. Inside a line comment only the first line stays commented, so the following lines became live syntax, and the candidate build halted `MIGRATION_CANDIDATE_UNBUILDABLE` instead of preflight naming the file.

The /learn-issues sort reports that this is still reachable: a probe of a config holding `// experimental: { csp: true },` returns `{"state":"legacy"}`. That probe was not re-run for this report. The code read below is consistent with it.

## Location

`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js`:

- `balancedEnd` (:154-174), `hasTopLevelComma` (:178-196), `enclosingBrace` (:528-546): track quote states only. `{`, `}`, `(`, `)` and `,` inside comments change depth or the brace stack.
- `classifyCspShape` (:277+): `configText.search(/\bexperimental\s*:/)` on raw text (:278), so a `// experimental:` comment matches.
- `stepCsp` (:618-643): re-finds the same raw match and replaces the span with `'security: {\n' + indent + '  csp: ' + value + ',\n' + indent + '},'`.

## Reproduction

1. A project whose `astro.config.mjs` contains a commented-out line `// experimental: { csp: true },` and no live `experimental` block.
2. Run the baseline migration (preflight then the CSP step).
3. Per the history: preflight classifies CSP as `legacy`, `stepCsp` splices the multi-line block into the comment, and the candidate build halts `MIGRATION_CANDIDATE_UNBUILDABLE`.

Frequency: every config with a commented-out `experimental:` line matched before any live one. Not reproduced end to end in this pass.

## Expected behavior

Commented-out config is not classified or edited as live config. Per the preflight contract, a shape the migration cannot handle halts in preflight naming the file, before any edit.

## Urgency

Medium for migrated client sites. Commented-out config is a normal authored shape. Impact is a late halt with a misleading code after a full install and candidate build, or silently wrong output when the escaped text still parses. Migration runs on a temp copy, so the source project is not corrupted. Known workaround: remove the commented-out `experimental:` line before migrating.

## Suspected cause

Supported hypothesis. Main condition: the scanner state machines in `balancedEnd`, `hasTopLevelComma` and `enclosingBrace` have string states and no comment states, and `classifyCspShape`/`stepCsp` match `experimental:` on raw text. Contributing condition: the same comment-blindness reaches `enclosingBrace` and `hasTopLevelComma`, so a brace or comma in a comment can shift other transforms' scans (named in the history, not probed here).

Whose view: reporter (lesson and sort) and agent.

Files read: `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` (150-198, 270-295, 525-548, 615-645), the lesson history file.

Not inspected: callers of `hasTopLevelComma` and `enclosingBrace` and whether a current fixture covers a commented shape. A run where the commented config classifies as anything other than `legacy` would disprove the CSP case.

Related reports: Tamdoma/tamdoma-framework#966 (open): same script, different mechanism. It reports that classifiers decide `legacy` from marker conditions rather than transform validity, and names this commented-config case as one instance. This report is about the scanners not skipping comments. Searched Tamdoma/tamdoma-framework, all states, "migrate-to-baseline comment" (limit 10), plus the filing account's reports since 2026-11-29 (limit 60).

## Agent findings

Shared opening map: issues/chart/issue-loops/slots/map-merged.md and the slot rebuttals beside it; dispositions in issues/chart/issue-loops/CHART.md `## Map`.
