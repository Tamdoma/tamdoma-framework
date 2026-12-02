### #1000 Satellite network-review-verify keeps routing new same_design pairs after every redesign round, so a 10-site network never reaches network-human-gate (4 rounds, 8 operator entries left)
On network maintenancebar-seattle-wa-2026-12 (satellite-network-v2, 10 sites, renderer 1.19.0), the walk ran four build plus rendered-review rounds and network-review-verify never let the network reach network-human-gate. Every round, the network-variety unit found new same_design pairs, and the repairs moved the look-alike pairs to other sites ins
- Round 1: design requests on sites 1, 3, 4, 5, 7, 8 (variety pairs plus two real layout findings), plus 8 photo repairs.
- Round 2: home-photo convergence halt (5 sites), and design-blocked rows for sites 1, 3, 7, 8 because each had spent its one repair. The operator named them in 00-network/homepage-design-request.json.
satellite-network-v2: network-review-verify (test-audit-satellite-network rendered-review-verify) and network-homepage-design (design-satellite-homepage).
- .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md, steps 5 Merge and 6 Gate hold

### #1001 fill-local dev boot can compile home/sitemap routes before src/emdash/entry-ids.json exists (theoretical; vite scan window unproven)
The emdash-directory-lane leaf (issues/open/emdash-suite-truth/emdash-directory-lane) considered and then reverted a product change to `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (an absence-only compile placeholder for `src/emdash/entry-ids.json` written before the dev-server boot). The motivating theory: generated home and sitemap rou
`.claude/skills/dev-build-emdash/scripts/fill-local.ts` (boot sequencing) and `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-home-route.astro` + the sitemap route (static entry-ids.json import). Surfaced inside `bun test ./.claude/skills/d

### #957 Accepted checker complaints go void for good after a legitimate manifest change, and block every skill dispatch
Phase `direct-mode` (no blueprint walk). Four checker complaints from a dev-build-astro gate run were answered "good enough" by the operator with `record-residue-acceptance.ts`:
- `14c79d207441fb29` = `checker:architecture-compliance:8a2770b1f4f88f55`
- `233106f4428cb3c1` = `checker:markdown-leak-dist:318ab235abab9eb4`
Skill admission (PreToolUse Skill) in direct mode: `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/hooks/infrastructure/residue-triage.ts` `residueDisposition()`, and `.claude/workflow/scripts/record-residue-ac

### #958 Builds spawned inside bun test inherit NODE_ENV=test and emit dev-shaped bytes
`bun test` exports `NODE_ENV=test` into the test process. A harness that spawns a production build (astro/vite-class toolchains) with `env: { ...process.env }` inherits it; vite reads it as development mode and svelte compiles a dev client graph, so the emitted chunks differ byte-wise from real production bytes. In the emdash-offer-production-hub l
Test harnesses under `.claude/skills/` that spawn `astro build` (or any vite-based build) from inside `bun test` and compare the output against production-built bytes. Concrete fixed instance: `.claude/skills/dev-build-emdash/test/helpers/offer-hub-p

### #959 Shared blepsis browser stays open after its sessions finish, and the browser_already_running refusal names no owner, so arch-discover-providers halts with no way to tell idle from busy
A satellite-network-v2 run (network `360wellness-houma-la-2026-12`, phase `network-research`, skill `arch-discover-providers`) halted three times on 2026-12-01 with the same error:
HALT: PROVIDER_MAPS_READ_FAILED: blepsis launch --headed refused browser_already_running (mode: headed, open pages: 5, port 38321). The dedicated blepsis profile is held by another session.
- The first halt happened while another agent session had the shared blepsis browser on a Google Maps tab for a Jacksonville, FL business (2 pages open).
- blepsis `launch` (`scripts/cdp-core.mjs` in Tamdoma/blepsis, around line 748-763).
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` step 5 (headed Maps read).

### #960 verify-fixtures.ts exits 0 with zero cases run when --fixtures-root names a leaf fixture directory
In render-coverage-shapes (2026-11-20), worker sub-briefs named per-fixture commands of the form `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/<name>`. Pointed at a single leaf fixture directory, the runner collected 
The same collection behavior is still present in the current source.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts:38-45` (`fixtureDirectories`) and `:170-173` (result collection and exit)
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts:53-58` (`fixtureDirectories`) and `:352-355`

### #961 Business write gate checks only symlinks and realpath, so a Bash hard-link alias of a from-client file can be written through Write/Edit
Lesson-triggered report. A hard link to a protected source file is a writable alias. Checks that only look for symlink components and resolve realpath do not see it, so a write through the alias changes the original.
The case still looks reachable:
- The Bash cp/ln mode classifier (`.claude/hooks/validation/classify-spec-bash-mutation.ts`) was deleted in commit 79465165dc ("Remove Bash PreToolUse enforcement surface, add lease-refresh observer"). Bash `cp -l` and `ln` are no longer gated.
- `.claude/hooks/validation/business-write-gate.ts` (Write/Edit business path classification)
- Bash surface after commit 79465165dc (no cp/ln mode classification)

### #962 check-font-delivery.ts --dir <file> passes the existsSync guard and crashes with uncaught ENOTDIR instead of a usage error
`check-font-delivery.ts --dir <path>` guards the directory argument with `existsSync(dir)` only. A path that exists but is a regular file passes that guard, then `checkDir` calls `readdirSync(dir, { withFileTypes: true })`, which throws an uncaught `ENOTDIR` stack instead of the script's usage error (exit 2). The case was first seen as client-font-
- `.claude/skills/_shared/scripts/check-font-delivery.ts:465` (`--dir` branch, `if (!existsSync(dir))`)
- `.claude/skills/_shared/scripts/check-font-delivery.ts:270` (`checkDir`, `readdirSync(dir, { withFileTypes: true })` with no further check)

### #963 SKILL.md bang-line test checks $ARGUMENTS form only on inject-context lines, so a new braced ${ARGUMENTS} bang line would pass unchecked
A lesson recorded on 2026-09-13: in SKILL.md `!` lines the CLI substitutes only bare `$ARGUMENTS`, never braced forms such as `${ARGUMENTS}` or `${ARGUMENTS#/}`. `ARGUMENTS` is also absent from the `!` shell env. Under claude 2.1.268, 80 framework `cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"` lines ran `cat <root>/` and failed `Is a direc
Today those braced `cat` lines are gone. No SKILL.md under `.claude/skills/` contains `${ARGUMENTS`, and every shipped `!` line is an inject-context line.
The only test that pins the `$ARGUMENTS` form is `.claude/hooks/tests/page-line-contract.test.ts`. It collects body lines with `INJECT_BANG = /^!`.*inject-context/` (line 20, used at line 34) and checks only those against `PAGE_LINE`, which requires `"$ARGUMENTS"` (line 13, checks at lines 40-67). A new `!` line that does not call inject-context an
Tamdoma framework, SKILL.md `!` (bang) startup lines under `.claude/skills/*/SKILL.md`, and the hooks self-test `.claude/hooks/tests/page-line-contract.test.ts`.

### #964 browser-owner.test.ts afterEach SIGKILLs every cleanup-list pid with no positive-pid guard; a pid 0 entry kills the test process group
`process.kill(0, sig)`, or a pid 0 entry in a cleanup list that `process.kill` consumes, signals the caller's whole process group. On 2026-10-15 this SIGKILLed `bun test` together with its `akrogon run-check`/`akrogon verify` wrappers under `systemd-run` (auditd caught `syscall=kill a0=0x0 a1=SIGKILL` from the test process itself). The leaf fixed t
The consumer that turned the placeholder into a group kill is unchanged. `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts:40-41`:
for (const { pid, dir } of cleanup.splice(0)) {
`.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` `afterEach` cleanup, run by `bun test`, `akrogon run-check` and `akrogon verify`.

### #965 Miniflare dispatchFetch under bun skips its origin rewrite, and bun tests still construct Miniflare instances that can call it
Miniflare `dispatchFetch` silently bypasses its origin rewrite when run under bun. It relies on undici honoring a custom `dispatcher`, and bun's undici ignores that dispatcher, so hostname-dependent requests go to the URL's real host and fail DNS (`TypeError: getaddrinfo ENOTFOUND fixture-static.test` in the recorded case, while the same setup unde
No `dispatchFetch` call remains under `.claude` today. The mechanism is still reachable: bun tests still construct Miniflare instances, so any new `.dispatchFetch(` call in bun test or harness code hits the same bypass.
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts:256-268`: the only hostname-dependent harness. It avoids `dispatchFetch` and fetches the server origin with an `MF-Original-URL` header. The reason lives only in a code comment
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:30,86` and `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts`: bun tests that load `miniflare` (`fixtures/upload-review-miniflare/package.json` pins `miniflare@

### #966 migrate-to-baseline preflight classifies shapes as legacy on marker absence, so shapes its transforms mangle halt late as MIGRATION_CANDIDATE_UNBUILDABLE
The preflight classifiers in `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` mark a project shape `legacy` (migratable) based on marker presence or marker absence after a transform, not on whether the transform produces valid output. In the 2026-09-18 case, three shapes (inline `astro:page-load` handlers, mid-line `experimental:` bl
Those three shapes were patched one by one, but the mechanism is still reachable in the current file:
- `classifyLayoutShape` runs `transformLayout` and accepts when the router markers are gone from the output (migrate-to-baseline.js:332-340). It does not check that the output parses.
`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js`: preflight classifiers (`classifyLayoutShape` :319-341, `classifyCspShape` :277-317, `classifySitemapShape` :199-224), migrate steps (`stepCsp` ~:620-645, `transformLayout` :659+), candi

### #967 Leaf report and plan proof commands quote grep without -E using an unescaped |, so they match only a literal pipe and read as no hits
Search commands quoted as proof in leaf `implementation/report.md` and `plan.md` files use `grep` without `-E`/`-P` while the quoted pattern holds an unescaped `|`. In basic regex `|` matches a literal pipe, so the command as written returns nothing, and an empty result reads the same as "no matches".
Original case: `remove-legacy-route` criterion 3 quoted `grep -rln "dev-anonymize-dom|blueprints/satellite-network.md|...|legacy-anonymizer" .claude package.json` (issues/closed/legacy-route-retirement/remove-legacy-route/implementation/report.md:116, also :117). A verbatim re-run gave zero hits. The report's hit list matched only the reviewer's `g
The same form still appears in reports and plans written after the lesson (2026-09-28), for example:
Leaf proof and evidence commands in `issues/**/plan.md` and `issues/**/implementation/report.md`, used by plan, implement, check and merge passes.

### #968 Cheap suite lint printed "Found 1 error" with no location; a red-first test file lint error surfaced only at implement-end verify
In the pagespeed-cause leaf (2026-11-28), the red-first test commit held `audit?.['details'] as ...` in `integrations/tests/pagespeed.test.ts:1248`, which biome reports as `noUnsafeOptionalChaining` at error severity. The unit proof commands (`bun test ... pagespeed.test.ts`) passed 43/43. The first `akrogon verify` on the merged head `fbe1662d23` 
On 2026-12-01, a run of `bun run lint` printed 20 diagnostics, then "Diagnostics not shown: 29511", with 5208 warnings and 24323 infos.
- `package.json:18`: `"lint": "biome lint .claude integrations shared"`
- `package.json:197`: `framework:verify:cheap` runs `lint` among its parallel members

### #969 emdash fleet backup manifest schema can gain a required key without a version change, and no gate covers skill data schemas
Lesson-triggered report. A new required manifest field added under the same schema version invalidates immutable retained backups, so the recovery reader fails on records already written. The lesson case (`deployed_commit_source` added as required with `_schema_version` still `1.0.0`) is fixed: the field is now optional (`.claude/skills/admin-emdas
The mechanism is still reachable:
- The manifest schema pins `_schema_version` to const `"1.0.0"` (`backup-manifest.schema.json:11`) and sets `additionalProperties: false`.
- `.claude/skills/admin-emdash-fleet/data/backup-manifest.schema.json`
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` (restore reader)

### #970 test-audit-design-impeccable run-fixtures exempts overused-font by substring, so a listed family like Aria suppresses an Arial finding
In the test-audit-design-impeccable fixture harness, `detect()` skips an `overused-font` finding when any family from the fixture's `client-fonts.json` is a substring of the lowercased `font-family` capture. A listed family that only contains part of an overused name, such as `Aria` against `Arial`, suppresses the finding even though `Aria` is not 
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts:143`: `if (exemptFonts.some((exempt) => family.includes(exempt))) continue;`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts:142` builds `family` from the whole `font-family:` value up to `;` or newline, lowercased.

### #971 publishRelease builds from refs/heads/main regardless of the fixture checkout, so a checkout that differs from main fails one call later as an unrelated git rm error
`publishRelease` and `publishFixtureRelease` build the release from `refs/heads/main`, not from HEAD or the working tree. When a fixture checks out a different commit than `main` and then publishes, nothing fails at the publish call. The failure shows up one call later, inside the release builder, as a `git rm` error on `issues/` that does not name
The recorded case (leaf `pages-wrangler-home`, 2026-11-18) ran `cloneSharedFramework(frameworkDir, "HEAD")`, `git checkout PIN_COMMIT`, then `publishRelease(frameworkDir)`, and failed in `buildReleaseCommit`. A follow-up `git branch -f main PIN_COMMIT` was refused because `main` was checked out (`fatal: cannot force update the branch 'main' used by
The same code path is still in place.
- `.claude/skills/admin-factory-update/test/release-publisher.ts:14`: `publishRelease` calls `buildReleaseCommit` with `ref: "main"` hard-coded.
- `.claude/skills/admin-factory-update/test/fixture-harness.ts:443-445`: `publishFixtureRelease` delegates to `publishRelease`.

### #972 Test fixtures cast to contract types with `as unknown as` (e.g. ParsedHandoff) keep typechecking when the contract changes
Test fixtures built as object literals are cast to contract types through `as unknown as <Type>`. That cast turns off excess-property and required-field checks, so a fixture keeps compiling after the contract gains or renames a required field. Schema validation is then the only net for fixture drift.
The original case (the `readinessDependencies` and `classifyReadiness` casts in `deploy-core.test.ts`) is gone. The same shape is still present in current tests, for example:
- `.claude/hooks/tests/deliverable-notice.test.ts:119-122` and `:228`: handoff literals `as unknown as ParsedHandoff`
Framework test suites under `.claude/hooks/tests/` and `.claude/skills/**/test*/`, typechecked by `bun run hooks:typecheck` and linted by `bun run lint`.

### #973 Variant when: keys are never checked against declared inputs or handoff fields, so removing a field leaves its when: conditions silently dead
A lesson recorded on 2026-09-14 (leaf `strip-removed-field`): removing the `inputs.subroutines` handoff field left `inputs.variants[].when: {subroutines: [...]}` conditions in `write-content/SKILL.md` and `dev-build-astro/SKILL.md` that could never match again, with no error.
That case is gone. The same path is still open for any other field:
- `.claude/hooks/validation/validate-handoff-schema.ts:695-700` (`isManifestVariantActive`) and `:718-723` (`variantConditionMatches`) resolve each `when` key as `inputs[key]`, then `handoff[key]`. A key that names neither resolves to `undefined` and the variant is inactive.
Tamdoma framework, SKILL.md input manifests (`inputs.variants[].when`), handoff validation (`.claude/hooks/validation/validate-handoff-schema.ts`), handoff resolution (`.claude/hooks/infrastructure/handoff-resolver.ts`) and the producer-consumer bind

### #974 Ad-hoc multi-file bun test runs over hook tests fail by file order: test files set CLAUDE_PROJECT_DIR at module top
An ad-hoc `bun test <file1> <file2> <file3>` over hook test files, run without `--isolate`, fails when a file whose tests override the repo root runs after a file that sets `process.env.CLAUDE_PROJECT_DIR` at module top. In the history case, `decide refuses a close when no current phase is recorded` failed with "no active blueprint phase sequence (
That setup is still in place:
- 35 files under `.claude/hooks/tests/` assign `process.env.CLAUDE_PROJECT_DIR` at column 0 (44 when indented assignments are counted, and the lesson sort counted 39). Examples: `.claude/hooks/tests/checkpoint-skip.test.ts:34` and `.claude/hooks/tests/declared-output-window.test.ts:15`.
Hook test suite `.claude/hooks/tests/*.test.ts`, run as ad-hoc multi-file `bun test` without `--isolate`. Seats hit this during leaf work and review.

### #975 network-photo-gate is checkpoint: false, so a dispatch ending at awaiting_reply auto-advances and network-build reads the missing photos.json as no photos
In satellite-network-v2, `network-photo-gate` is `checkpoint: false` (.claude/workspaces/seo/blueprints/satellite-network-v2.md:52-55). Its CLI ends a run without `--reply` as `awaiting_reply` (.claude/skills/dev-render-satellite/scripts/photo-gate.ts:584-585) and still exits 0 (photo-gate.ts:759-763). When a dispatch ends at that point, the hook a
The photo-gate doc was changed: .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md step 3 (line 41) now says to wait for the reply inside the same dispatch. The harm is still reachable when a dispatch ends at `awaiting_reply` anyway. Downstream, `loadPhotosFile` returns an empty entry set when `06-images/photos.json` is missing (.
Original case (lesson history): operator-photos documented a "later dispatch carries reply" step. The first `awaiting_reply` completion auto-advanced to `network-build`, which consumed the missing `photos.json`. The e2e called the gate function directly, so the suite did not see the wiring defect.
seo workspace, satellite-network-v2 blueprint, phases `network-photo-gate` → `network-homepage-design` → `network-build`. Files: .claude/workspaces/seo/blueprints/satellite-network-v2.md, .claude/skills/dev-render-satellite/scripts/photo-gate.ts, .cl

### #976 Permanent scripts still hardcode .temp paths named after closed leaves (capture-analysis-validation.ts, check-context-acceptance.test.ts)
Two permanent files under `.claude/` hardcode `.temp/` paths named after the leaf or proof run that wrote them, so every later run reads or writes under the old leaf's name:
- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts:49` sets `CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-pass-two-review'` (an absolute path on one machine), and `:50` sets `RUN_REL = path.join('.temp', 'pass-two-review-notes', 'run')`. `pass-two-review-notes` is the leaf `issues/
- `.claude/workflow/scripts/check-context-acceptance.test.ts:102` sets `OLDEV = path.resolve(import.meta.dir, '../../../.temp/context-acceptance/38af4c4')`, named after the leaf `issues/closed/fork-context-size/context-acceptance` and one commit. The test at `:181` runs its case only `if (fs.existsSync(OLDEV))`. That folder does not exist in the cu
- `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts:49-50` (run per `kit/fixtures/recordings/pass-two-review-notes/README.md:41`)
- `.claude/workflow/scripts/check-context-acceptance.test.ts:102`, `:181-183`

### #977 bun test skips an afterAll registered inside a beforeAll that throws, and no repo check refuses that shape in test files
Under `bun test` 1.4.4, an `afterAll` registered inside a `beforeAll` callback is skipped when that `beforeAll` throws. The cleanup it carries never runs on the setup-failure path. A probe in the bun-test-exit-cleanup leaf (2026-11-18) showed this:
- A file whose `beforeAll` registered `afterAll` and then threw produced no afterAll marker and left its fixture directory behind.
- The same registration fired when `beforeAll` succeeded.
Any bun test file under the biome-covered trees (`.claude/hooks`, `.claude/skills`, `.claude/workspaces`, `.claude/workflow`, `.claude/scripts`, `integrations`, `shared`) that registers cleanup hooks during setup.

### #978 On Bun 1.4.5, a default Bun.spawnSync child does not see process.env changes made after startup
In the copy-review-record canonical-path regression test, the fixture set `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` in the test process. The child seal started with a default `Bun.spawnSync` call (no `env` option) did not see those values and could not find the fixture. With `env: { ...process.env }` (commit `6c36f405d2`), the child found i
A probe on Bun 1.4.5 set one variable after startup. A default `Bun.spawnSync` child printed it as absent. A child given an explicit `env` printed the new value, and so did a default `node:child_process.spawnSync` child. All three exited 0 (leaf artifact `implementation/check-recheck-b-bun-spawn-env-1795568310405-3439024.log`). The lesson sort repe
Test files that assign `process.env` after startup and start Bun children with `Bun.spawnSync`. 39 `*.test.ts` files under `.claude`, `integrations` and `shared` both assign `process.env.X =` / `process.env[...] =` and call `Bun.spawnSync`. 29 `Bun.s
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts:362` (`bun run-unit-outcome-proof.ts` child, in a file that sets `CLAUDE_PROJECT_DIR` at `:254` and `:536`)

### #979 dev-build-astro kit/thank-you.astro still picks the analytics transport by sniffing for a gtm.js script tag
A lesson recorded on 2026-09-18: choosing the analytics transport by probing for an injected script tag depends on load order, not on configuration. If GTM injection is deferred (for example by a consent gate), the `gtm.js` tag is not yet in the DOM when the thank-you seed runs. The seed then takes the ga4-direct branch and pushes a gtag-style `arg
The live status-page path no longer does this. `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs:247` stamps `transport: resolveTransport(project)`, and `.claude/skills/dev-build-astro/kit/status-lead.js:1-8` takes the transport as an argument and says "never sniff the DOM for gtm.js".
The old pattern is still in the repo:
Tamdoma framework, `dev-build-astro` kit (`kit/thank-you.astro`) and its analytics subroutine docs (`subroutines/analytics/ga4-direct.md`, `subroutines/analytics/gtm.md`).

### #980 Mockup background-video controller shows native controls on any play() rejection, including transient AbortError
Lesson-triggered report. `video.play()` rejects with a transient `AbortError` when a `pause()` lands while a `play()` promise is pending (the IntersectionObserver pause/play cycle under scroll churn), not only with `NotAllowedError` on autoplay policy denial. A `.catch` that surfaces manual playback on any rejection therefore surfaces it on a video
Only the regression fixture (`.claude/hooks/tests/fixtures/mockup-video/regressions/variant-01-hidden-toggle.html:355`, now checks `e.name === 'NotAllowedError'`) and the probe (`.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs:99-103`, treats controls-set and toggle-reveal as signals, not early exits) changed. The sam
- `.claude/skills/design-create-mockup/kit/video-playback.md:57` — the reference controller, which mockup builders are told to emit verbatim or equivalently: `video.play().catch(offerManual);`, where `offerManual` sets `controls` (`:44`). The rule at `:94` says "If `play()` rejects ... the controller sets the `controls` attribute", with no error na
- design-create-mockup background video role: `kit/video-playback.md` reference controller, used by the build and finalize subroutines (`page-builder.md`, `variant-builder.md`, `page-assembler.md`, `variant-assembler.md`) and `dev-build-astro/subrout
- mockup-video and test-audit-design-impeccable playback fixtures listed above.

### #981 Lesson-triggered: committed generator outputs regenerated before a rebase can land stale; the two current generated files both have freshness checks
Lesson case (2026-09-12, leaf skill-frontmatter-sweep): `.claude/hooks/checksums.json` was regenerated before a rebase. The rebase changed `tests/test-input-manifest-vocabulary.ts`, so the committed file kept the pre-rebase hash (`510eb98d…` vs actual `b264641f…`). That file and its generator were removed in commit 70cb76dfcc.
The lesson sort named two committed generator outputs as still reachable:
- `.claude/workflow/skill-dependencies.yaml`, written by `.claude/workflow/scripts/generate-skill-deps.ts:16,155` (`bun run generate:deps`). The sort noted that `.claude/hooks/tests/receiving-contract-draft.test.ts:449-465` compares only the `input_producers` key set.
Committed generator outputs and the verify path: `contracts:verify`, `framework:verify:cheap`, `hooks:verify:core`, the dev-cf-pages-deploy and dev-cf-workers-deploy test suites.

### #982 Child bun test console output omits (pass) lines when CLAUDECODE is set, so console-line assertions over a child run depend on the host env
During planning for timed-out-case-keeps-its-root (#705), a scratch probe under bun 1.4.4 ran `bun test --timeout=300 ./late.fixture.ts` from a Claude Code session with `CLAUDECODE` set. The console printed `(fail) case 1` and `^ this test timed out`, but no `(pass)` line for the two passing cases. The same command under `env -u CLAUDECODE -u AGENT
Current state: no test or script in the repo matches `(pass)`/`(fail)` text in a child `bun test` run's output. A `git grep -F` for `(pass)` and `(fail)` in `*.ts`/`*.mjs` found only unrelated `pass` variables. The one test that reads per-case results from a child run, `.claude/skills/admin-satellite-discard/test/late-case.test.ts:29-37`, reads the
Any test or script that spawns `bun test` and reads per-case results from the child's stdout/stderr.

### #983 Model-written breakpoint CSS can pair max-width: X with min-width: X, which both match at X, and rendered captures sample only 360/390/1024/1440
Two media queries meant to split one range, `@media (max-width: X)` and `@media (min-width: X)`, both match at exactly X. In the original case, site-nav's styles.ts emitted a `max-width: 70rem` / `min-width: 70rem` pair. At 1120px every nav surface on pinned-bar pages was `display: none` at once. On pinned and static pages, the `position: fixed` me
That emitter is gone. The pooled path was retired in e3cef45a3f, and .claude/skills/dev-render-satellite/templates/styles.ts:98 now emits only a `prefers-color-scheme` query. A read-only scan of `.claude` (no node_modules) found the same-bound pair only in test fixture strings in .claude/skills/_shared/libraries/page-measure.test.ts (e.g. :135 and 
Model-written stylesheets: dev-build-astro builds, design-create-mockup variants and satellite site-design packages. Rendered review capture in .claude/skills/_shared/libraries/satellite-site-capture.ts.

### #984 step-commit "forced git failure (.git removed)" test reports a skip instead of the expected Git error when TMPDIR is inside a Git worktree
During `offer-join-deploy` review B at `741503e845db9e021e441994adf31cb0d5fb1f31` (2026-09-30), system `/tmp` had only 77 free inodes, so the review ran `hooks:selftest` with an owned `TMPDIR` inside the repo. The run returned 1,972 pass and two failures:
- `normal completion sets the pending entry and closes the window`
- `forced git failure (.git removed): prints command + exit code + stderr, work uncommitted`
- `.claude/hooks/tests/step-commit.test.ts:20`: fixture root `fs.mkdtempSync(path.join(os.tmpdir(), 'step-commit-test-'))`.
- `.claude/hooks/tests/step-commit.test.ts:344-365`: the forced-failure test renames `.git` to `.git.bak` and expects a `git status` failure line containing `not a git repository`.

### #985 Skill template and parallel.md still teach allowed-tools: [Read, Write] for batch skills; four live forked batch skills with bun startup lines still omit Bash
A lesson recorded on 2026-09-18: leaf `batch-startup-permissions` fixed three batch worker skills whose `allowed-tools: [Read, Write]` blocked their `!` startup line (`bun … inject-context.ts`) with a permission prompt, so directly invoked forks never started. The authoring guidance that teaches that frontmatter was left unchanged.
That guidance still teaches it:
- `.claude/skills/_template/SKILL.md:134-135`: "Batch allowed-tools rule … writer and composition batch skills: allowed-tools: [Read, Write]". The same template ships a `!` inject-context startup line right after the frontmatter (line 138).
Tamdoma framework, skill authoring guidance (`.claude/skills/_template/SKILL.md`, `.claude/workflow/orchestrator/parallel.md`) and the four batch worker skills above.

### #986 Portal and Formspark integrations interpolate ids into request paths unencoded, so an id with /, ? or # hits a different route
Request paths in the portal and Formspark integrations are built with raw `${...}` template interpolation of ids. An id containing `/`, `?` or `#` changes which route the request hits, so the failure surfaces as a remote 404 (`PortalApiError`, `FormsparkApiError`) rather than a client-side error naming the bad id.
Current sites:
- `integrations/portal/commands/pull-request-responses.ts:12`: `` `/info-requests/${requestId}` ``, where `requestId` is the caller's `--request-id` argument (:6).
`bun run integration portal pull-request-responses`, `bun run integration portal pull-client-credentials`, and the Formspark update and provision runs under `integrations/formspark/`.

### #987 createFixtureRoot relies on process.on(exit) as its only automatic cleanup, which bun test never runs
Lesson-triggered report. Under `bun test` no `process.on('exit')` or `beforeExit` handler runs, because the runner exits natively (lesson probe on Bun 1.4.3 across green, red, `--isolate` and multi-file runs). `afterAll` does run, including in preload files and on failing runs.
The spec preload was moved to `afterAll` (`.claude/hooks/tests/harness/spec-sandbox-preload.ts:21-33`). The shared fixture library was not:
- `createFixtureRoot` in `.claude/skills/_shared/libraries/fixture-install/index.mjs:57-66` registers `process.on('exit', dispose)` as its only automatic cleanup. Its comment says this covers "module-scope throws in callers [that] can exit before any afterAll hook is registered", which is the case bun test does not cover.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` (`createFixtureRoot`)
- bun test files that call it, listed above

### #988 Multi-file bun test runs without --isolate give order-dependent reds (hook batch-scripts/write-lane-reachability, dev-render-satellite uv_cwd); test:render-satellite runs this way
A `bun test` over more than one file without `--isolate` runs all selected files in one process in argument order, and results change with file order. Two recorded cases:
1. batch-lane-module check.review (2026-09-26): `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts` failed `malformed skill frontmatter cannot grant a log lane` (1 fail). The reverse order passed. The same pair failed the same way at base `e12399723`.
2. contact-forms-take-a-message plan.synthesis (2026-11-25): one `bun test` over `dev-render-satellite/test/`, `page-records-e2e.test.ts`, `appended-page-records-e2e.test.ts` and `site-design.test.ts` failed 14 tests in a few milliseconds each with `ENOENT: process.cwd failed ... uv_cwd`. The same file set under `bun test --isolate` passed 395 of 3
- `package.json:233` (`test:render-satellite`)
- `.claude/skills/dev-render-satellite/test/` (`fixture-ctx.ts:160-165`)

### #989 readUrlPolicy accepts any non-empty .build-origin.json base, so a malformed base surfaces as SITEMAP_DIRTY_LOC or HEAD_TAG_MISMATCH instead of SITEMAP_ORIGIN_MALFORMED
`readUrlPolicy` (.claude/skills/_shared/libraries/file-route/index.js:85-125) validates the `.build-origin.json` record. It rejects an empty `base` only (:103-104). `site` is URL-parsed and checked for an http(s) protocol (:101-102, :105-113), and `format` and `trailing_slash` are checked against fixed lists (:115-122). Any non-empty `base` string 
The original case was in `verify-sitemap.js` `readBuildOrigin`. The check has since moved to the shared file-route library, and the gap moved with it. The verify-sitemap fixture list (.claude/skills/dev-build-astro/scripts/verify-sitemap.js:406-408) covers a malformed record, a missing format and a bad site, but not a bad base.
.claude/skills/_shared/libraries/file-route/index.js `readUrlPolicy`, shared by dev-build-astro verifiers: verify-sitemap.js:7, verify-nav-closure.js:140, verify-href-gate.js:172, verify-schema-conformance.js:361.

### #990 admin-satellite-approve stale-audit refusal never fires on a valid config that omits strategy.audit_evidence_ttl_days (raw read gives NaN TTL)
`strategy.audit_evidence_ttl_days` is optional in `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:222-226`, with `"default": 30`. It is not in `strategy.required` (`network_theme`, `site_type_distribution`, `authority_linking`, `approval_mode`). Both shipped configs, `examples/satellite-network-config.example.
The config reader does not fill the default:
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:350` compiles the schema with `new Ajv2020({ strict: false, allErrors: true })`, without `useDefaults`.
`/admin-satellite-approve` gate approval: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate`, reading config through `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` `readSatelliteConfig`.

### #991 migrate-to-baseline reads a commented-out `// experimental: { csp: true }` line in astro.config as live legacy CSP config
`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` treats commented-out config in `astro.config` as live. Its scanner helpers skip text inside `'`, `"` and `` ` `` strings but not inside `//` or `/* */` comments.
Recorded case (astro-baseline-migration, 2026-09-18, review-A N3): a commented-out `// experimental: { csp: true }` line classified as a live `legacy` CSP shape. `stepCsp` then wrote a multi-line `security: {...}` block at the match position. Inside a line comment only the first line stays commented, so the following lines became live syntax, and t
The /learn-issues sort reports that this is still reachable: a probe of a config holding `// experimental: { csp: true },` returns `{"state":"legacy"}`. That probe was not re-run for this report. The code read below is consistent with it.
`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js`:
- `balancedEnd` (:154-174), `hasTopLevelComma` (:178-196), `enclosingBrace` (:528-546): track quote states only. `{`, `}`, `(`, `)` and `,` inside comments change depth or the brace stack.

### #992 Fixed and pid-named paths directly under os.tmpdir() are still written in verify-script-execution.js self-test and browser-owner dir registry
A lesson recorded on 2026-09-22: a file under `os.tmpdir()` named from a fixed string plus the pid is guessable, and `writeFileSync` follows a symlink pre-created at that name, so another process on the same host can redirect the write. The original site, the factory-update commit body, is fixed: `.claude/skills/admin-factory-update/scripts/run-fac
The same path shape is still written elsewhere:
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:874-875` (self-test) sets `SCRIPT_EXECUTION_STUB_STATE` to `os.tmpdir()/script-execution-stub-${process.pid}.json` and `SCRIPT_EXECUTION_STUB_OPS` to `os.tmpdir()/script-execution-ops-${process.pid}.txt`. The stub adapter `.claude/skills/dev-build-astro/scripts/fixtures/script-exe
Tamdoma framework: the `dev-build-astro` script-execution gate self-test (`verify-script-execution.js` and its stub `fixtures/script-execution-gate/bin/blepsis.mjs`), and the shared browser-owner library (`_shared/libraries/browser-owner/index.mjs`, 

### #993 Manifest variants[].optional is live in SKILL.md frontmatter but absent from ManifestVariant, and handoff validation never reads it
Lesson case (2026-09-13, leaf manifest-lint): the first `collectInputEntries` walked the sections `ManifestVariant` declares, missed `variants[].optional`, and a live `type: object` input escaped the lint until review. That test helper was repaired (commit cec4d42cba).
The type gap and the validator gap are still present:
- `.claude/hooks/types/contracts.ts:25-28`: `ManifestVariant` declares only `when` and `required`.
Tamdoma framework, SKILL.md `inputs.variants[]` manifests, `.claude/hooks/types/contracts.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`.

### #994 Satellite live-replay checkTrap passes when trap.log is missing, so a fetch trap that never armed scores the same as a clean run
The satellite live-replay checker proves that no paid Anthropic API call was made by scanning `<evidence>/trap.log`. `checkTrap` (.claude/workflow/scripts/check-satellite-live-replay.ts:443-451) still runs `if (!fs.existsSync(trapLog)) return null`, and `null` means pass. A missing trap.log therefore scores the same as a trap that ran and saw no hi
The history names states that leave no trap.log while the trap is not armed: preload flag dropped, log path unset, or consumer built without the copy step. Per the history, the separate `api-key-in-env` check (`checkApiKey`, :453-) only partly covers the gap.
.claude/workflow/scripts/check-satellite-live-replay.ts `checkTrap`. Trap preload: .claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts. Consumer setup that copies the preload and sets the log path: .claude/workflow/scripts/lib/satellite-repla

### #995 DONE-log collide guard in pretool-skill.ts refuses re-dispatching a batch handoff whose owned units drifted (complete but not revisions_current)
Operator-approved removal report: remove or narrow the DONE-log collide guard at `.claude/hooks/pretool/pretool-skill.ts:401-450`. The guard refuses re-dispatching a batch handoff whose DONE log survives while units it owns have drifted (complete but not `revisions_current`), so those units cannot be re-dispatched.
The lesson's second 2026-10-18 case: on a cadence-capture resume, the re-dispatched b9 batch worker rewrote site-4 `04-content/evidence` files. That drifted the recorded `artifact_revision` for 22 complete units owned by b11/b12/b13, which then failed coverage. Their DONE logs still sat at `log_path`, so the pending filter skipped their handoffs an
`.claude/hooks/pretool/pretool-skill.ts:401-450` (runAdmission, rule `log-collision`). Workflow: batch handoff re-dispatch, for example `run-satellite-cadence-capture.ts --from-stage` resume.

### #996 Source-regex hook-shape pins in hook-runtime-overhead.test.ts and verification-gates.test.ts refused the reviewed-pages-stay-complete F2 repair (755fca9c4) with runtime behavior unchanged
Operator-approved removal report: remove the source-regex hook-shape pins in `.claude/hooks/tests/hook-runtime-overhead.test.ts:78-95` and `.claude/hooks/tests/verification-gates.test.ts:583-763`. They refused commit 755fca9c4, the reviewed-pages-stay-complete F2 repair that moved step commits behind a shared completion path with runtime behavior u
From the lesson (2026-11-19 entry): `bun run framework:verify` failed on 755fca9c4. Four tests across the two files failed because they read the old wrapper count, function names and guard text. The same four failures reproduced in the two files alone and passed after commit 11b1175ac updated their source anchors. The runtime tests in `posttool-ski
- `.claude/hooks/tests/hook-runtime-overhead.test.ts:78-95` (test "skill-completion wraps commitStepOutputs in a fail-open boundary")
- `.claude/hooks/tests/verification-gates.test.ts:583-763` (bypass, shell-safety, ordering, guard-text and fail-closed source checks over `.claude/hooks/posttool/skill-completion.ts`, `posttool-core.ts` and `.claude/hooks/infrastructure/verification-

### #997 Multi-file bun test runs without --isolate share one process, so module state, env and cwd set by one test file reach later files (suspected root cause)
Two open reports describe order-dependent reds from `bun test` runs over more than one file without `--isolate`. Each file passes alone or under `--isolate`:
- Tamdoma/tamdoma-framework#974: hook test files assign `process.env.CLAUDE_PROJECT_DIR` at module top (for example `.claude/hooks/tests/checkpoint-skip.test.ts:34`). A root-overriding file that runs later fails with "no active blueprint phase sequence (unreadable-blueprint)". Swapping the file order flips the result. (env)
- Tamdoma/tamdoma-framework#988, case 1: `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts` fails `malformed skill frontmatter cannot grant a log lane`, and the reverse order passes. The report attributes this to a module-scope cache. (module state)
Ad-hoc multi-file `bun test` commands that seats run during plan, implement and review, plus `package.json:233` `test:render-satellite`, which runs `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` without `--isolate

### #998 Satellite dilutor-fit binds a ranked provider's own website as an eligible dilutor, so writers link competitor sites
In satellite network `nbco-academy-st-johns-fl-2026-12` (blueprint satellite-network-v2), `arch-discover-providers` `finalize/dilutor-fit` bound pages of ranked providers' own websites as eligible dilutors in `00-network/fit-judgments.json` / `dilutor-eligibility.json`. The ranked providers are 7 Jacksonville esthetics schools in `00-network/provid
`.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (`--preview` / `--freeze`, `--pages plan`), consumed by network-plan and the satellite content lane.

### #999 PROVIDER_WEBSITE_LINKED misses links to a provider's subdomain (catalog.fscj.edu vs fscj.edu)
In satellite network `nbco-academy-st-johns-fl-2026-12`, `providers.json` lists FSCJ's website as `https://www.fscj.edu`. Two site-2 pages (`skills-and-knowledge-estheticians-use`, `esthetician-career-paths-after-graduation`) linked `https://catalog.fscj.edu/programs/5101`, and assembly and verify passed them with no `PROVIDER_WEBSITE_LINKED` findi
`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `urlHost` (line 680) and the `providerByWebsiteHost` check in `assertPageLinks` (lines 909 and 1288), run by `assemble-page.ts` and verify.

