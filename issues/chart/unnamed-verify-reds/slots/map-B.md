# Slot B territory map: unnamed verify reds

Independent position. No other slot's map or findings were read.
Read-only investigation, apart from this return file.
No agents, network, paid calls, verify lanes, or Git writes.
The checkout advanced during inspection. Final source checks were on
`5450d748cf`, rather than the brief's `df3d5a85a9`.
The intake cutoff remains 2026-11-11T14:57Z.

## Position

D1. Change the working statement before making leaves.
Aim for attributable failures and removal of demonstrated race mechanisms.
"Every red names a script and test" cannot hold literally for lint,
typecheck, guard violations, spawn errors, signals, or unavailable logs.
Those need a truthful script/operation diagnostic, not an invented test.
Evidence: `package.json` verify closure; `run-verify-stages.ts::runStages`;
`run-with-root-state-guard.ts` top-level violation handling.

D2. This repo cannot deliver the whole statement alone.
Akrogon owns the name parser and uses its results for merge admission.
Report that defect there. Do not build a second parser in this repo.
There is useful independent repo work: private browser ownership,
capture settlement, the remote-image false red, and fixture lifetime.
Evidence: akrogon `src/flaky.ts::failedTests`,
`src/verify.ts::knownRedReceipt`; findings below.

D3. The flaky list is a historical flip ledger, not an open-defect list.
A fixed test is never removed by the current implementation.
Do not use "flaky list empty" as acceptance.
Evidence: akrogon `src/flaky.ts::flips`, `flakyLines`.

## Failure identity from command to reader

F1. `issues/config.yaml` runs cheap for a leaf and full verify at merge.
`framework:verify` wraps the two-stage runner in the root-state guard.
Cheap fans out with Bun parallel/no-exit-on-error.
Core also fans out, including hooks:selftest and four sequential rest lanes.
Each rest lane continues after member failures.
The outer stage runner stops core after a red cheap, but lets all work
inside the failed stage finish. It prints wall time and status/signal,
and prints `not_run` for skipped stages.
Evidence: `package.json` framework:verify, :cheap, :core, :rest-a through :rest-d;
`run-verify-stages.ts::parseStages`, `stageResultToken`, `reportSkipped`, `runStages`.

F2. Bun's fan-out retains script prefixes, leaf exits and output.
There are several kinds of printers, not one missing-name runner bug:

- P1. Bun tests print `(fail) suite > test [time]` and assertion details.
  Hook timeouts can print the literal `(fail) (unnamed)`.
- P2. Node fixture runners print `[FAIL] assertion` and a nonzero exit.
  Remote-image and variant-parity already identify their failed assertion
  or fixture in their raw logs.
- P3. Playwright prints the project, file, line, test title and error,
  without Bun's `(fail)` syntax.
- P4. Lint/typecheck/scan programs print their own diagnostics.
  A nonzero exit here does not imply a test exists.
- P5. The root guard can make an otherwise successful run red and prints
  `[root-state-guard]` with the violated sentinel/scratch condition.
  A stage can also fail to spawn or die by signal.

Evidence: appendix logs; `remote-image/run.js::check`;
`verify-variant-parity.ts` self-test fixture verdicts;
`run-with-root-state-guard.ts` top-level;
`run-verify-stages.ts::runStages`. These scripts are under `.claude/`.

F3. Akrogon preserves stdout and stderr, but concatenates them, rather
than preserving their interleaving, in the published check log.
That explains stage status near the stdout tail followed by many stderr
test diagnostics. File order across the streams is not an event trace.
Its receipt keeps run/tree/SHA, setup, each command's name, command,
exit and log, and links base comparisons through `compares`.
Evidence: akrogon `src/run-check.ts::checkedRun`
(`writeFileSync(kept, result.stdout + result.stderr)`);
`src/verify.ts::runOnce`, `verifyRunSchema`;
`issues/verify-runs.jsonl` and appendix receipt references.

F4. `failedTests` accepts only lines matching
`(?:^|\| )\(fail\) (.+?)(?: \[[\d.]+m?s\])?$`.
It deduplicates names but drops script and file context.
`(no test name)` means the log resolved but contained no matching line.
It does not mean the command printed no useful diagnostic.
`(unnamed)` is captured verbatim from Bun. It is not a second fallback.
`(log gone)` means `readLog` raised `LogError('nomatch')`.
Archive corruption and absent members raise different errors and propagate.
Evidence: akrogon `src/flaky.ts::failedTests`;
`src/evidence.ts::locate`, `readLog`, `readMember`.

F5. There are two other semantic consumers of failure names.

- C1. `knownRedReceipt` allows a red head when every head name also fails
  the same named command on its linked merge-base run.
  Two unrelated non-Bun failures both become `(no test name)` and can
  cover one another. Two unrelated bare hook failures can match `(unnamed)`.
  `(log gone)` on head is explicitly refused.
  This is a correctness defect, not just poor display.
- C2. `newRedUnits` groups/deduplicates main-red incidents by command and
  parsed test name. Placeholder collisions can suppress a distinct notice.
  A later completed green command on landed descendant code resolves an
  incident. There is no per-test resolution proof in that step.

`requireGreenReceipt` feeds phase transitions into check.review,
check.repair-to-merge, merge stamping and direct guards.
Evidence: akrogon `src/verify.ts::knownRedReceipt`, `newRedUnits`,
`requireGreenReceipt`; `src/phase.ts` calls at 416, 419, 665 and 736.
Search of akrogon src found no other `failedTests` callers.
`akrogon log` reads bytes through evidence.ts, without interpreting tests.
The framework merge owner's manual reader is another consumer:
`.claude/guides/testing.md::Merge-cost duty` asks for new flips and their logs.
Search found no production framework parser of these failure names.

## What the unnamed intake entries actually are

F6. Re-derived the exact red-to-green pairings from the current ledger,
using `flips` semantics: completed/setup-green, same tree and exact command,
ignore reused/blocked entries, remember the latest red until a green.
This reproduces the intake's 12 no-name, 2 unnamed, 35 verify log-gone,
and the additional 1 cheap log-gone.
The displayed "last seen" is the GREEN run's end, not the red timestamp.
Every pairing, receipt line, recorded log and inspected diagnostic is in
the generated evidence appendix below.

F7. The 12 `(no test name)` verify flips are:

| Group | Red leaves | Actual failure |
|---|---|---|
| U1 | contact-form-fact, analytics-sink-skip, jsonld-slot-fill, recorded-fit-pages, ranking-label, about-identity-title, repair-brief-projection, providers-maps-read | `test:remote-image`: `[FAIL] no network attempts during build: GET /; GET /` |
| U2 | package-desktop-nav, swap-candidate-reshare | `test:variant-parity`: fail-fallback-never-runs expected only forced-fallback:scenario:tail/reveal, also got native:scenario:tail/reveal |
| U3 | copy-decision-replay | `test:variant-parity`: scroll-reveal expected pass, native:scenario:hero/bar-fill failed, opacity 1 expected, 0.312745 observed |
| U4 | emdash-test-contracts | `test:e2e:emdash-kit`: routing and SEO head, beforeAll startup, `pollUntil timeout ... last=connection refused` |

U1 is one repeating signature, U2/U3 share scenario-read timing.
U4 is a separate startup failure.
Important correction to older reports: `CONNECT cdn.shopify.com:443`
is deliberately produced by `remote-image/proxy-control.js`.
The harness expects that child to exit 1, then runs the real clean build.
It forwards the deliberate red's output. It is not proof that the clean
build leaked Shopify traffic.
Evidence: `proxy-control.js` injected fetch, child status assertion;
`package.json::test:remote-image`; U1 appendix excerpts.
I did not identify the sender of the unexpected origin-form GET requests.
The recorder keeps method and URL only, without sender/Host attribution.
Do not claim that this is an Astro remote-image download without a probe.
Evidence: `remote-image/run.js` recording HTTP server and `check` call.

F8. Both `(unnamed)` flips are `test:emdash-kit` hook timeouts:
`dilutor-rebalance` 7668.89 ms and `same-client-accounts` 6139.57 ms.
Both follow the last local-dev existing-server test.
Current `local-dev.test.ts` has an unbounded/default-timeout `afterAll`
that disposes every fixture root. `createFixtureRoot` installs dependencies
with copyfile and `dispose` synchronously removes the root.
The neighboring teardown guard checks only cache-response and
worker-response, so it misses local-dev.
Evidence: those two appendix logs, `.claude/skills/dev-build-astro/test/emdash-kit/`
`local-dev.test.ts::afterAll`, `teardown-timeout.test.ts::afterAllCalls`;
`.claude/skills/_shared/libraries/fixture-install/index.mjs::createFixtureRoot`.
Attribution to local-dev teardown is an inference from ordered suite output
plus current code. Bun's message says beforeEach/afterEach generically.

F9. All 35 verify `(log gone)` logs, plus the cheap log, were recovered
from `aac40283de^:issues/closed/<owner>/evidence.tar.zst`, in memory.
Commit `aac40283de` (2026-10-27) deleted the closed evidence packs.
No recovery file or archive was written into the checkout.
This is not an open-versus-closed path lookup bug in the current parser.
`locate` correctly treats the first component as owner and retains the
nested leaf path as member. `readLog` finds no current archive.
Evidence: Git tree before/after aac40283de;
akrogon `src/evidence.ts::locate`, `readLog`; every appendix recovery.

These 35 are not one missing-name cause and not 35 open bugs:

- H1. Repeated remote-image GET false reds: noindex-dist-root,
  inventory-projection, media-range, ranked-list-rule, phone-chrome-fit,
  update-cycle-seed. Expected Shopify control reds occur in many other logs.
- H2. Heavy fixture setup/teardown: emdash hooks, meta-content hooks,
  phase-capture, shallow replay, satellite-live-replay, effort driver,
  renderer setup/freeze, ingest, and stale-axis checks.
  Exact failed units and timeout/error text are in the appendix.
- H3. runParity shared-browser subprocess exited 11 with empty stderr,
  expected 0: site-client-target, repair-skill-admission, triage-rule-table,
  rework-entry-phases, audit-ledger-seed/e400cafd, lighthouse-proof-shrink.
  A green rerun does not establish why exit 11 happened.
- H4. Other distinct failures: ffmpeg install truncation/invalid gzip,
  handoff-schema fixture interference, join-prep load timeout,
  playback click that did not pause, hero first-paint missing finding,
  and Playwright unexpected end of JSON input. Do not fold them all
  into "wait longer".

The cheap log-gone is `disavow-evidence-scope`, browser-owner SIGTERM
cleanup case, `browser carries --user-data-dir`, received null.
Evidence: recovered log at appendix receipt c8d2f71b.

Ownership follows the actual boundary:

| Cause | Owner | Consequence for this chart |
|---|---|---|
| W1 narrow `(fail)` parser, placeholder equality, notice grouping | akrogon | Report only. No parser/merge-policy leaf here. |
| W2 current archives absent after aac40283de | framework deletion | Do not blame pack or invent a missing move. Retention/retrieval policy remains an explicit fork. |
| W3 raw fixture/Playwright output lacks Bun terminal identity | framework producers, akrogon interpretation | Human diagnostics can improve here. End-to-end naming requires the reader contract too. |
| W4 hook deadlines, private fixture setup, scratch pollution, browser ownership, capture readiness | framework | Remove or repair the proven mechanism here. A green rerun is not a repair. |
| W5 installed Bun/blepsis crash or transport internals | not established | Logs show symptoms. Do not design an upstream fix without proving that boundary. Prefer removing global lifecycle dependence where the repo demonstrably creates it. |

## Named intake entries and present disposition

The following covers every named intake row. "Open" here means the
mechanism remains or no correcting change was found locally.
It does not assert that a GitHub issue is currently open. No network read
was permitted. "No recurrence listed" is not proof of a fix.

F10. Capture/deploy family, all in
`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`:

- N1. `capture waits for the current document load ...` (9).
  Waits for load and tracked requests, twice on one page at two widths.
  Last red trace has load at +737 ms, close at +838 ms and no loaded.txt
  digest. Open. The Oct 30 trace leaf added diagnostics, not a fix.
- N2. `capture waits for a fetch chained ...` (2).
  Last red: first-width goto at +46, load +60, next goto +164,
  first-width /a request only delivered at +2099. First-width digest absent.
  The second width completes /a and /b. Open.
- N3. `capture fails its settle bound ... load-blocking request` (1).
  1000 ms settle test expects hang.img in the error. Actual unfinished list
  is empty. The fixture's request is not yet observed when the bound fires.
  Open, do not weaken the diagnostic assertion to accept an empty list.
- N4. `capture enforces its settle bound ... load handler` (1).
  Page busy-loops for 2500 ms, settle bound 500 ms, assertion <1800 ms.
  Actual 2404 ms. Open timing proof, not established as a product delay.
- N5. The two named join-prep tests (byte-identical config/candidate;
  unbuilt liveness route) failed in waitForLoadState, 30000 ms.
  They use live browser captures while testing join preparation.
  Later capture-settle-signal/load-state changes replaced that load wait.
  Treat the old timeout path as superseded, while N1-N4 remain open.

Evidence: appendix exact logs; `unchanged-output.ts::captureRoute`
(`onRequest`, `onFramenav`, `onLoad`, `settle`, width navigation loop);
current tests at 8047, 8103 and 10118-10340;
`issues/closed/capture-settle-order/capture-settle-trace/implementation/report.md`
What landed and Limitations; Git last product change `8f093c9246` Oct 29.
The quiet-window fix predates the newest reds and did not remove them.

Current `captureRoute` advances width after 100 ms of Node-observed quiet.
It prunes old pending requests on document commit and adds digests only
on requestfinished. The N2 trace disproves "100 ms quiet means all
first-width script requests have been observed".
A longer fixed sleep is the same failure mechanism with a larger number.
The exact replacement needs a deterministic delayed-event witness.
I did not prove which CDP emitter or browser scheduling step delayed /a.

F11. All five font-gate row names and recapture-refresh share browser
lifecycle, not a font wait deficiency.
Files: `.claude/workspaces/seo/satellite-network/test/`
`chain-capture-font-gate.test.ts` and `chain-capture-refresh.test.ts`.
The tests wait on `assertSiteFonts`, which waits for document.fonts.ready
and uses CDP platform-font evidence.
Errors include connection refused, missing CDP session,
browser_already_running, and page/context/browser closed.
Negative tests then fail because that error does not name the expected font.
All five font cases plus refresh are covered in the appendix.

`capture-chain-evidence.ts::assertSiteFonts` does unscoped blepsis quit,
launch, open_tab, connectOverCDP, browser.close and unscoped quit.
This can collide with parallel tests/capture calls using the same runtime.
Use the existing private browser/runtime ownership boundary, or one
explicitly owned Playwright browser with CDP, instead of adding retries.
The global lifecycle race is directly visible in code. Whether it caused
every historical transport failure is not proven.
The Nov 8 `b7a04d130d` update rebinds migrated font names, not lifecycle.
These rows remain open. The last two Roboto failures precede that rename
repair, but their transport errors are independent of the font name.
Evidence: `assertSiteFonts`, `renderedFontEvidence`;
`page-measure.mjs::launchIsolatedBrowser`, `closeBrowser`;
font/refresh appendix logs; Git history for the owning files.

F12. The two storefront rows are in
`.claude/skills/test-verify/test/storefront-evidence.test.ts`.
One lazy shared capture supplies most cases, a second disables card
measurement. Failures: gallery current_src missing, and image evidence
differs across the two captures. These are real state differences,
not test harness timeouts. Open.
Evidence: raster-image-gate log at 6498/6503 and 8288;
`sharedDefault`, `sharedNoCard`, image and scroll-0 tests;
`finished-site-review/site-capture.ts::routeScrollEvidence` reads EXPR_IMAGES
after consent, before cards. The image expression reads currentSrc and
load state, and marks incomplete evaluations separately.
I checked the expression/read ordering, but did not prove the missing
resource's timing. A readiness predicate must preserve lazy/unobserved
images, not force-load every image and change what is measured.
The Oct 19 shared-capture and Oct 20 transport changes predate the Nov 8
red. Nov 5 instant-scroll fixes do not establish this image-state fix.

F13. Remaining named rows:

- N6. Assemble parity, `body-binding.test.ts` criterion 4.
  Last failure 61291 ms, killed dangling process, test bound 60000 ms.
  It checks out the whole historical framework then spawns old/current
  assembly twice. No wait predicate is involved. Open expensive fixture.
  Current test still does this. Prefer deleting the historical checkout
  after proving the required assembly outcomes with focused fixtures.
- N7. F5 operator redesign, `repair-regressions.test.ts`.
  Subprocess status null versus expected 0, elapsed 5032 ms.
  Current `prep` synchronously spawns the full design-prep script inside
  a default-timeout test. No post-red fix found. Open.
- N8. Autoplay rejection, `playback-probe.test.ts`.
  Browser_already_running from bcOk/eval/waitForState.
  Existing Oct 14 browser sharing and Oct 25 click-deadline work predate
  Nov 3 red. Nov 5 anchor-scroll change does not fix runtime ownership.
  Open transport/lifecycle cause, not failure to wait for rejection.
- N9. `capture-verify.ts --case record keeps failure evidence ...`,
  `capture-failure-mode.test.ts`.
  Newer red says caller/default run gained `!! seo/` at expectNoNew.
  Older failures also include ffmpeg install truncation.
  The fixture-flakes leaf removed some setup paths before these Oct 29
  flips, but retained the main subprocess case. Do not call all fixed.
  Open until leaked root ownership is traced. Current test still runs
  the driver subprocess and checks scratch/evidence boundaries.
- N10. Root-state-guard process-group SIGTERM,
  `run-with-root-state-guard.test.ts::killStagedRun`.
  Expected SIGTERM, received null. It polls a ready-file at 25 ms,
  signals the process group, then expects re-raising.
  No later change in this test found. Open, root cause unproved.
  A free pending-await probe stayed alive for 2 s, so I rejected the
  tempting explanation that the fixture's unresolved promise exits early.
  Probe ran in a fresh /tmp/map-B-pending-await-* directory, was killed by
  subprocess.run's timeout, and the directory was deleted and checked absent.

Evidence for N6-N10: appendix exact logs and current named tests;
Git history for each owning file. No current reproducer was run.

## Existing fixes and binding decisions

F14. Earlier leaves removed some failure classes, not the ledger entries.

- E1. `flaky-tests/flaky-test-fixes` moved scratch roots outside the
  checkout, replaced a whole-.claude symlink race, isolated git fixtures,
  reworked playback polling/transport recovery. It did not resolve every
  later browser collision. Its report explicitly records a reverted
  schema timeout increase and limits of green repetitions.
- E2. `verify-revisit/fixture-flakes` replaced archive/install phase
  fixtures, 105 MiB copies, full-tree shallow clone, repeated stage calls,
  and two spawned cleanup witnesses. Its classification predates the
  archive deletion and does not describe today's `(log gone)` state.
- E3. `variant-parity-settle/scenario-settle-read` landed current commits
  c1fafe0978 and d40cd69cb6 on Nov 9, after all U2/U3 reds.
  It polls all start/end properties in one snapshot against one monotonic
  deadline. U2/U3 have a mechanism fix already on main.
- E4. `capture-settle-order/capture-settle-trace` is diagnostic only.
  The Nov 2/5 capture traces show the problem after it landed.
- E5. `anchor-scroll-settle/instant-capture-scroll` makes scrolling
  instantaneous, preserving state reads. It fixes smooth-scroll landing,
  not the image readiness, global browser lifecycle or response settle
  failures listed here.

Evidence: each named closed leaf's implementation/report.md sections
Changed files/What landed, proofs and limitations; current sources and
Git history checked for E3-E5. Those reports are secondary evidence for
their old proof runs. I did not re-run their proofs.

F15. Binding chart decisions, read in each CHART.md's Forks taken:

- B1. verify-gate, verify-speed, test-cost, merge-gate: full merge verify,
  no merge test selector, cheap baseline, preserve breadth, every failure
  within a stage shown, cheap-red stops later stage, stage times retained.
  A naming fix must preserve all these. No scheduling leaf is justified.
- B2. suite-reshape, merge-speed: shared storefront captures, both widths,
  hand-kept rest lanes, selftest in core, browser-owner in cheap,
  no sleeping mock retries. Do not re-expand captures per assertion.
- B3. verify-revisit: fix or fold flakes, never rerun/quarantine;
  replacement proven before deleting a check, once-assert and merge-owner
  reading duty. These bind evidence and retirement proposals here.
- B4. verify-core-waves: measured below its 80% bar. Not a fresh invitation
  to reshuffle core or lower concurrency without new evidence/decision.
- B5. merge-verify-time, verify-time-tradeoffs: recorded audit replay,
  fail closed, input/version binding, cheap staleness and pinned Chromium.
  Do not substitute stale recordings to hide a browser flake.
- B6. suite-test-isolation and bun-test-isolation: keep Bun isolation,
  private fixture cleanup, environment-aware root cache.
  Do not propose serializing all tests to cure module interference.
- B7. parity-settle-wait: scenario-only start/end polling, actions unchanged,
  one deadline and late-reveal proof. Changing eventual-match semantics
  would reopen its accepted transient-match risk, not just fix a flake.
- B8. local-verify-parsers: explicit schema-gate base precedence and real
  Markdown/YAML parsing. It did not settle akrogon's failed-test parser.
- B9. hooks-test-isolation: closed old issue at intake without a HEAD
  reproducer. Not evidence that today's races are fixed.
- B10. merge-green-rate has no Forks taken section. Its direct scope was
  deleting duplicated expected test lists while preserving outcomes.
  Do not add another brittle list of permitted test names.

This chart would need an operator change for deleting/folding blockers,
changing required outcomes, global scheduling, dropping a width, changing
parity semantics, adding retries/quarantine or a selector.
No change is needed to keep existing runner composition and add truthful
terminal diagnostics. A new blocking format guard also needs the
operator's outcome/accepted-variation decision under current signposts.

## Why the list refills and where to cut the loop

F16. Loop: every merge exercises live browser/process/fixture boundaries.
A same-tree red later followed by green adds a flip. A later red on that
tree can add another flip. Distinct failing tests on one red add one each.
`red.set` overwrites earlier consecutive reds, so the count is neither
all failed executions nor a failure probability.
Nothing removes a resolved test from flakyLines.
Deleting archives turns formerly named history into `(log gone)` without
adding a new execution. The list can change solely because evidence moved
or disappeared. `Merge-cost duty` asks people to notice new flips, but
contains no automatic repair or resolved-history mechanism.
Evidence: `flaky.ts::flips`, `flakyLines`; archive deletion;
`.claude/guides/testing.md::Merge-cost duty`.

D4. Best whole-class cut found: remove unscoped global browser lifetime
from the font boundary and use an existing privately owned browser.
Delete that path's quit/launch/open-by-global-state/connect/close/quit
sequence, rather than layering retries over it.
Keep font decode/use judgments, corrupt/unused/missing-glyph/fallback
negatives, real render/CDP evidence, and fresh-capture refusal.
Those outcomes still catch the failures the removed launch machinery
merely transported. Accept a valid used font with any private port/profile.
Evidence: F11 and existing `launchIsolatedBrowser` ownership helper.
Implementation must choose the existing helper compatible with the pinned
Chromium contract, not launch an arbitrary browser version.

D5. Another useful simplification is to retire historical full-repo
assembly comparison. First name the live invariants and deliberately
break them against surviving assembly/body-binding fixtures.
Then delete historical worktree setup, module link, duplicate old/current
CLI invocations and cleanup, plus instructions requiring that old proof.
Current adjacent assembly/hash tests exist, but I have not proved that
they cover every outcome the historical comparison guarded.
This is a proposed operator fork, not permission to delete now.
Evidence: F13 N6 and `body-binding.test.ts` adjacent acceptance/hash tests.

## Material forks

O1. Scope: recommend separate repo repairs plus an akrogon report.
Alternative, making framework output impersonate Bun failures everywhere,
couples all producers to the parser and may change merge admission.
Do not fabricate a test for a lint error or a stage signal.

O2. Identity: a script-qualified terminal failure is useful for this repo's
non-Bun harnesses. A fallback stage token alone can incorrectly cover an
unrelated red base. The report should require identities that distinguish
script, case/test and non-test operation, and refuse ambiguous comparison.
That merge-policy change belongs to akrogon and requires its owner.
Evidence: F4-F5.

O3. Negative controls: recommend summaries emitted only by the owning
harness after it judges the child result. Parsing every FAIL-looking
line would turn deliberate failing fixtures into false names.
Do not rename `[FAIL]` globally. `proxy-control.js` currently forwards
expected negative output, which is already sufficient evidence of this trap.

O4. Remote-image: identify the GET sender and remove the contaminating
path, or narrow the proof to the actual no-download outcome if the
operator accepts that change. Silently ignoring GET / or widening
NO_PROXY would make the test green without proving no build downloads.
The planted-fetch control must still fail on its real injected request.
Evidence: U1 and proxy-control.js.

O5. Settlement: preserve two-width/chained-request/load-bound outcomes,
replace the invalid readiness assumption with an event-order proof.
Increasing the quiet window or timeout masks the same race and adds cost.
Dropping intermediate-width resource completeness changes a merge blocker
and needs the operator, even if it makes the code smaller.
Evidence: N1-N4 and the delayed first-width request trace.

O6. Heavy proofs: simplify fixture closure or fold duplicate coverage.
Alternative is explicit measured deadlines, only for work that earns
its place. Extending the two-file teardown source-regex list would leave
the next unlisted hook outside it, as local-dev demonstrates.
Prefer behavioral lifetime proof over pinning source spelling.
Evidence: F8, F13 N6-N7, fixture-flakes report,
LESSONS.md source-regex hook-shape observation.

O7. Retention: framework deliberately deleted old evidence. Options are
preserve live-resolvable packs or keep immutable failure identity in the
receipt and retain a retrieval path. The latter requires akrogon.
Do not restore 35 archives just to make the current flake display smaller.
No active evidence-deletion automation was found or proven.
Evidence: F9, evidence.ts and current receipt schema.

## Practitioner questions

Q1. Does the intended outcome mean raw logs, flaky display, merge safety,
or all three? Only the first is fully owned by this repo.
Q2. Which current blocker outcomes are required after their test setup
is removed, and what valid alternate implementation must remain accepted?
Q3. Who sent the remote proxy's GET / requests, with what Host and parent?
Q4. Can a deterministic capture witness hold request delivery past the
quiet window and prove the first width cannot be abandoned?
Q5. Can two font/capture consumers overlap without one closing the other's
browser, with a fixed test barrier rather than hoping they collide?
Q6. Is assembler parity a migration proof that has finished its job,
or a permanent product outcome? The live blocker must justify the latter.
Q7. What evidence retirement did the October cleanup intend, and should
old receipts remain interpretable after that allowed retirement?
Q8. Which recent greens exercise the changed mechanism? Passing cheap
alone does not run these core browser/fixture tests.

These are proposed decision/proof questions, not requests to this slot's
operator. Missing mechanisms are explicitly unproved above.

## Lifetime pitfalls and proof standard

R1. Names are used as equality keys in a merge gate. Changing a printer
can change admission even if the exit code stays identical. Test two
different red causes on head/base, plus the same cause with different
timing or output formatting. This belongs in the akrogon report.
R2. A named test can fail before its target assertion. A transport error,
ffmpeg download, fixture copy or hook timeout is not a font/content bug.
Use the observed assertion/error, not the title, for grouping.
R3. Total host load and isolated green reruns do not establish causation.
Do not turn repetition counts into proof that a probabilistic race is gone.
Evidence: LESSONS.md entries for aggregate reruns and deliberate breaks;
earlier flaky-test-fixes report proof limitations.
R4. A blocking source-shape guard may prevent a valid restructure while
missing the real behavior. Every touched guard needs its prevented
outcome, accepted valid variation, and operator decision.
R5. A new predicate must preserve what the capture measures. For example,
force-loading lazy images or suppressing remote requests changes the
product observation rather than only stabilizing it.
R6. The ledger is mutable and main advances while a slot reads. Tie each
diagnosis to the recorded run/tree/log and each correction to its commit.
Do not claim the current list is a current defect inventory.

D6. When a flake will not reproduce on demand, prove a mechanism.
Use a deterministic local witness that controls the missing event order
or shared resource, red on the old mechanism and green on the replacement.
Examples: overlap two font lifetimes with barriers, deliver a first-width
request after the quiet threshold, hold teardown until real disposal ends.
Keep the existing product negatives and a positive valid variation.
Run the owning suite in its real isolated composition once after the
change. Full merge verify remains required, but is not the causal proof.
If retiring setup, prove the surviving tests catch planted product defects
and show the removed setup path no longer exists.
If neither a witness nor a removed faulty path can be shown, label the
cause unresolved. Do not close the leaf on several quiet-host greens.
Evidence: `.claude/guides/testing.md::Cheaper-proof rule`;
merge-gate Forks taken proof-by-reproduction-or-removed-path;
LESSONS.md aggregate reruns, deliberate-break masking and failure-only
expect-message observations.

## Proposed independently checkable outcomes

A1. Report akrogon's incomplete/ambiguous failure identities and their
merge/notice consequences. Include F4-F5 and the three output kinds from
U1-U4, plus literal unnamed hooks. Report the retention contract separately
within that report, identifying the framework's deliberate deletion.
No report was sent here because this slot is read-only/no-network.

A2. Remove global browser lifecycle from font capture, retaining all font
outcomes and pinned-browser provenance. Independent of A1 and runner work.
This is the clearest class-removing repo leaf found.

A3. Make capture settlement preserve first-width/chained responses and
truthful deadline diagnostics with deterministic delayed-event witnesses.
Independent of A1/A2. Own unchanged-output.ts and the four capture tests
together because they exercise one state machine.

A4. Resolve the remote-image unexpected GET attribution and its actual
no-download outcome. Independent of A1-A3. Source diagnostics first,
then minimal cause removal. Do not chart a specific fix before that fork
is settled. The expected CONNECT control must remain effective.

A5. Fix local-dev fixture disposal within its real lifetime, preferably
by reducing fixture work. Independently checkable from A2-A4.
Do not add a new default-timeout source convention without earning it.

A6. Review/fold historical assembler parity after the operator decides
its remaining outcomes. Independent implementation, but replacement
proof precedes deletion. No broad fixture cleanup in this leaf.

A7. Remaining named defects need bounded cause work: storefront image
readiness, homepage F5 child lifetime, capture failure `seo/` pollution,
and stage SIGTERM. Do not bundle unrelated roots into a generic "waits"
leaf. No claim of ready implementation contracts for those yet.

A8. Non-Bun terminal diagnostic changes can be one small repo leaf once
the output/consumer contract is settled. Its proof must distinguish an
unexpected failed fixture, expected negative child, startup failure,
lint failure and signal. Do not add another process layer or replace
Bun fan-out merely to change strings. End-to-end parser acceptance
depends on A1, while better human-readable output does not.

A9. Do not open another parity scenario fix for U2/U3 now. E3 already
removed the observed single-read mechanism after the last flip.
Carry that disposition, commit and existing late-reveal proof forward.

## Evidence appendix

The following is generated directly from the inspected receipt pairings
and log bytes. It includes all flips contributing to this intake, not
only examples. `L` is the ledger line at inspection. Red/green are run IDs.
Recovered bytes are read with Git show and Bun zstd/archive APIs, without
materializing an archive. A log citation's line is in that original log.
Snippets list observed failures, not inferred causes. Expected negative
controls are excluded unless the owning harness itself failed. URLs are
redacted and very long lines are shortened. The cited logs hold the full text.


### V01 disavow-evidence-scope

Receipt `issues/verify-runs.jsonl:L1`, red `c8d2f71b-79d4-4108-b8f3-dbd881154707`.
Tree `ddfc2b371326dc22bc545731c6221b58f493bb18`, SHA `8bde0cc2334960484b888a9fca3e817ec5d5d6dc`.
Green `38d576c5-07a8-4f21-9800-42d2f4f02960` at 2026-10-14T17:49:23.309Z (L2).
Check `cheap`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/backlink-audit-run/disavow/disavow-evidence-scope/implementation/check-cheap-1791999996068-3306778.log`.
Recovery: `aac40283de^:issues/closed/backlink-audit-run/evidence.tar.zst`, member `disavow/disavow-evidence-scope/implementation/check-cheap-1791999996068-3306778.log`.

```text
556:test:browser-owner                   | error: browser carries --user-data-dir
558:test:browser-owner                   | Received: null
561:test:browser-owner                   | (fail) SIGTERM and a normal exit that skipped closeBrowser leave no browser and no runtime dir [3562.25ms]
```

### V02 selftest-reruns

Receipt `issues/verify-runs.jsonl:L18`, red `16bc27c7-443f-465b-8866-2daf135c33fd`.
Tree `f9047e218bca9f1a0422643d99260ac3ab615ac8`, SHA `0823424ea96e6b55165a76c9be95a7f5020c87f8`.
Green `297e20e4-83f9-42a1-8f27-b3e76269a29c` at 2026-10-14T19:50:12.101Z (L21).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/test-cpu/hooks-selftest/selftest-reruns/implementation/check-verify-1792006985095-2430597.log`.
Recovery: `aac40283de^:issues/closed/test-cpu/evidence.tar.zst`, member `hooks-selftest/selftest-reruns/implementation/check-verify-1792006985095-2430597.log`.

```text
12424:framework:verify:rest-b      | test:emdash-kit                       | .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts:
12759:framework:verify:rest-b      | test:emdash-kit                       | (fail) (unnamed) [6160.20ms]
12760:framework:verify:rest-b      | test:emdash-kit                       |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V03 formspark-proof-upload-field

Receipt `issues/verify-runs.jsonl:L87`, red `2eecd70f-a87c-48e8-aa0e-dc9ecc49ea9c`.
Tree `54ef15a55c1dc2b09b3a8370554ef25db7d51d5c`, SHA `efb654cb7efd57fe2f6f46929003f6652df19ec3`.
Green `ea0eb943-f504-4939-ad52-ba5b9aacea19` at 2026-10-15T21:01:09.567Z (L90).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/form-uploads/drawing-uploads/formspark-proof-upload-field/implementation/check-verify-1792097642080-2666349.log`.
Recovery: `aac40283de^:issues/closed/form-uploads/evidence.tar.zst`, member `drawing-uploads/formspark-proof-upload-field/implementation/check-verify-1792097642080-2666349.log`.

```text
3202:hooks:selftest         | error: Cloning into '/var/tmp/akr-1000/6855/9b3801c0/run-7S0UXy/shape-inline-checkout-xePoK4/checkout'...
3205:hooks:selftest         | Expected: 0
3206:hooks:selftest         | Received: null
3209:hooks:selftest         | (fail) recorded skill source replays in a fresh shallow checkout without the source commit [30660.12ms]
3210:hooks:selftest         |   ^ this test timed out after 30000ms.
```

### V04 botpoison-csp-origins

Receipt `issues/verify-runs.jsonl:L97`, red `a14d2b7d-ed5c-4efd-ace1-845c9731582d`.
Tree `f79a8fe0c34a35bd52125f239ae8acf32d7248a1`, SHA `449ffcc4549d86b53816ba8b1ee803ff708130ea`.
Green `5abcd0f3-2033-4da8-bded-3911902a9548` at 2026-10-15T21:30:53.756Z (L98).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/form-uploads/botpoison-csp/botpoison-csp-origins/implementation/check-verify-1792099462475-1563731.log`.
Recovery: `aac40283de^:issues/closed/form-uploads/evidence.tar.zst`, member `botpoison-csp/botpoison-csp-origins/implementation/check-verify-1792099462475-1563731.log`.

```text
12558:framework:verify:rest-b      | test:emdash-kit                       | .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts:
12974:framework:verify:rest-b      | test:emdash-kit                       | (fail) (unnamed) [15973.51ms]
12975:framework:verify:rest-b      | test:emdash-kit                       |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V05 noindex-dist-root

Receipt `issues/verify-runs.jsonl:L398`, red `b7847b98-4af5-435e-801d-248e84977c55`.
Tree `15a11866696cb6e8776d500ad0c0c1c7cd321c5c`, SHA `991300d22343a1976025b23805a1f6cced7f7b86`.
Green `b69bec4c-5648-4efb-b2e0-66df436aa9fb` at 2026-10-18T02:34:51.520Z (L401).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/check-accuracy/noindex-dist-root/noindex-dist-root/implementation/check-verify-1792290109968-1761206.log`.
Recovery: `aac40283de^:issues/closed/check-accuracy/evidence.tar.zst`, member `noindex-dist-root/noindex-dist-root/implementation/check-verify-1792290109968-1761206.log`.

```text
15596:framework:verify:rest-b      | test:remote-image                     | [FAIL] no network attempts during build: GET /; GET /
```

### V06 inventory-projection

Receipt `issues/verify-runs.jsonl:L470`, red `6f83cdfd-80b9-4e5f-a4ea-8d6321b0ef10`.
Tree `3db6e5b8fa1de279b0fbe2cdc90af0c0182e7d0e`, SHA `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Green `f6ace406-9809-4810-a75f-426b57adaa1b` at 2026-10-18T07:38:42.132Z (L471).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/redirect-inventory/inventory-projection/inventory-projection/implementation/check-verify-1792308318037-3381412.log`.
Recovery: `aac40283de^:issues/closed/redirect-inventory/evidence.tar.zst`, member `inventory-projection/inventory-projection/implementation/check-verify-1792308318037-3381412.log`.

```text
15620:framework:verify:rest-b      | test:remote-image                     | [FAIL] no network attempts during build: GET /; GET /
```

### V07 media-range

Receipt `issues/verify-runs.jsonl:L531`, red `0a6ef791-f532-4323-978d-4ee8ac89d2ab`.
Tree `65320168ed8d066f711e340f1c410d96e38a046c`, SHA `d7fa9693a77811943ef7a0334de634071c85b3ae`.
Green `c49e0a55-9b97-477c-91bc-9bc494ac5578` at 2026-10-18T12:04:09.323Z (L536).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/video-range/media-range/media-range/implementation/check-verify-1792324271761-1686209.log`.
Recovery: `aac40283de^:issues/closed/video-range/evidence.tar.zst`, member `media-range/media-range/implementation/check-verify-1792324271761-1686209.log`.

```text
15700:framework:verify:rest-b      | test:remote-image                     | [FAIL] no network attempts during build: GET /; GET /
```

### V08 cache-proof

Receipt `issues/verify-runs.jsonl:L693`, red `63652da1-0940-4585-9032-b057ad85251b`.
Tree `d6240cb26f2ce2ef670b536b34c6d7108cde52e4`, SHA `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`.
Green `d2265d64-d483-4b16-8556-e42f15e40134` at 2026-10-19T17:50:16.005Z (L694).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/cache-proof/cache-proof/implementation/check-verify-1792431865444-2046516.log`.
Recovery: `aac40283de^:issues/closed/cache-proof/evidence.tar.zst`, member `cache-proof/implementation/check-verify-1792431865444-2046516.log`.

```text
13332:framework:verify:rest-c      | test:emdash-kit                       | .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts:
14269:framework:verify:rest-c      | test:emdash-kit                       | (fail) (unnamed) [13966.95ms]
14270:framework:verify:rest-c      | test:emdash-kit                       |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V09 site-client-target

Receipt `issues/verify-runs.jsonl:L727`, red `1129f3dc-6c1a-46bd-8582-5040e9b17829`.
Tree `4c83ae183a361e09533f617f63b3c045c7a4e923`, SHA `9c54e2d114cb9752d0cf1cb7156292cf9a418339`.
Green `b6751a0d-7f61-4a1d-8610-0b8cbf0b0c95` at 2026-10-19T22:43:01.512Z (L731).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-config-evolution/site-client-target/implementation/check-verify-1792449462037-2689511.log`.
Recovery: `aac40283de^:issues/closed/satellite-config-evolution/evidence.tar.zst`, member `site-client-target/implementation/check-verify-1792449462037-2689511.log`.

```text
15270:framework:verify:rest-a      | test:audit-design-impeccable                   | error: expect(received).toMatchObject(expected)
15282:framework:verify:rest-a      | test:audit-design-impeccable                   | (fail) runParity is importable, injects one browser, and never launches its own [6398.44ms]
```

### V10 repair-skill-admission

Receipt `issues/verify-runs.jsonl:L772`, red `8658e879-1a6e-4f0e-8322-9f367c9e1c11`.
Tree `37f0accdb88b1f06f7d551fca0ba809e4dd8c83f`, SHA `38d00fdb821e40f729ed80d3bca7f95a2c085cee`.
Green `4ffcc8a0-4550-43e1-954e-d4dd9a5a9550` at 2026-10-21T10:06:49.096Z (L773).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/repair-batch-phase/repair-skill-admission/implementation/check-verify-1792576964350-4177130.log`.
Recovery: `aac40283de^:issues/closed/repair-batch-phase/evidence.tar.zst`, member `repair-skill-admission/implementation/check-verify-1792576964350-4177130.log`.

```text
9336:framework:verify:rest-a      | test:audit-design-impeccable                   | error: expect(received).toMatchObject(expected)
9348:framework:verify:rest-a      | test:audit-design-impeccable                   | (fail) runParity is importable, injects one browser, and never launches its own [8347.93ms]
```

### V11 satellite-viewport-fit

Receipt `issues/verify-runs.jsonl:L788`, red `a4b4e3b3-829f-4de8-8237-5c00e0bb61ea`.
Tree `e26a5f6fae7db7e2cf4e745ca9bb65be76386bc0`, SHA `4be8cb1b60d7142bb02df31d3e5dce5cbef07f53`.
Green `485f1893-06f1-4378-942c-1d0dd6d3118a` at 2026-10-21T11:12:36.728Z (L790).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-page-fit/satellite-viewport-fit/implementation/check-verify-1792580919794-1409964.log`.
Recovery: `aac40283de^:issues/closed/satellite-page-fit/evidence.tar.zst`, member `satellite-viewport-fit/implementation/check-verify-1792580919794-1409964.log`.

```text
10821:hooks:selftest               | error: bun install in scratch consumer failed: Error: invalid distance code
```

### V12 hsts-baseline

Receipt `issues/verify-runs.jsonl:L825`, red `741bcf3d-82f0-42c9-9218-7d9fd99de5e2`.
Tree `733b5715785307f32a84a546a3604acf9fc47422`, SHA `fdd0a3b4abc9c076eee17048c704ea3d0fbfa2c2`.
Green `b0bc3c56-6c21-4fd2-af4b-5582eddd06b2` at 2026-10-21T13:03:58.025Z (L826).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/hsts-header/hsts-baseline/implementation/check-verify-1792587502698-652771.log`.
Recovery: `aac40283de^:issues/closed/hsts-header/evidence.tar.zst`, member `hsts-baseline/implementation/check-verify-1792587502698-652771.log`.

```text
4541:test:meta-content-coverage   | .claude/skills/test-verify/test/spaced-checkout.test.ts:
17499:test:meta-content-coverage   | (fail) (unnamed) [5380.01ms]
17500:test:meta-content-coverage   |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V13 identity-topic-rewrite

Receipt `issues/verify-runs.jsonl:L844`, red `b6013f03-3b12-4e98-8b76-c3433da2f797`.
Tree `22f9c65bdbda4eac491107afca7375f1a253fa1d`, SHA `ec0cf19b401ab99d7dfc0182c357dca435b5b71a`.
Green `e0dc3eef-bb89-42db-a1c1-3f08e9a75c21` at 2026-10-21T14:09:25.124Z (L845).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-identity-spread/identity-topic-rewrite/implementation/check-verify-1792591463432-653447.log`.
Recovery: `aac40283de^:issues/closed/satellite-identity-spread/evidence.tar.zst`, member `identity-topic-rewrite/implementation/check-verify-1792591463432-653447.log`.

```text
4633:test:meta-content-coverage   | .claude/skills/test-verify/test/spaced-checkout.test.ts:
17734:test:meta-content-coverage   | (fail) (unnamed) [5351.50ms]
17735:test:meta-content-coverage   |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V14 triage-rule-table

Receipt `issues/verify-runs.jsonl:L859`, red `d835e063-a996-4dd0-b4ac-324506eb8af4`.
Tree `1f5136a364dbcb01df9ce6a15eb080594f17e7c1`, SHA `bdf91be0b4c964dd0c7f4898ad64e9e122c4e5d3`.
Green `d0695599-b316-4b38-b45c-5e33c2864124` at 2026-10-21T15:15:53.871Z (L860).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/spider-triage-rows/triage-rule-table/implementation/check-verify-1792595498013-2696264.log`.
Recovery: `aac40283de^:issues/closed/spider-triage-rows/evidence.tar.zst`, member `triage-rule-table/implementation/check-verify-1792595498013-2696264.log`.

```text
11592:framework:verify:rest-a      | test:audit-design-impeccable                   | error: expect(received).toMatchObject(expected)
11604:framework:verify:rest-a      | test:audit-design-impeccable                   | (fail) runParity is importable, injects one browser, and never launches its own [6477.07ms]
```

### V15 rework-entry-phases

Receipt `issues/verify-runs.jsonl:L894`, red `adbf1db8-01dc-4374-ad4d-b67ccb56895c`.
Tree `d0a53fb481440474b1820a188ab538ef5ee58bc3`, SHA `6189a4dfa484969ac95b6e3608d624d62b6970f8`.
Green `7e006054-b9f1-4ed8-b6a0-62c75dad50d2` at 2026-10-21T20:32:33.463Z (L895).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-gate-rework/rework-entry-phases/implementation/check-verify-1792614488342-1227556.log`.
Recovery: `aac40283de^:issues/closed/satellite-gate-rework/evidence.tar.zst`, member `rework-entry-phases/implementation/check-verify-1792614488342-1227556.log`.

```text
12091:framework:verify:rest-a      | test:audit-design-impeccable                   | error: expect(received).toMatchObject(expected)
12103:framework:verify:rest-a      | test:audit-design-impeccable                   | (fail) runParity is importable, injects one browser, and never launches its own [6389.62ms]
```

### V16 body-h1-detector

Receipt `issues/verify-runs.jsonl:L911`, red `ec154b80-bfb7-4748-8b7c-a65159a2e034`.
Tree `42c41543c5d47b3d4e20d18464fa395678f1496f`, SHA `c9cca7442f625eedd8389541ee99ddbc44eb2198`.
Green `fd4d2e54-d358-4f27-b390-774a766627be` at 2026-10-21T21:39:39.531Z (L913).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-page-structure/body-h1-detector/implementation/check-verify-1792618476984-3124756.log`.
Recovery: `aac40283de^:issues/closed/satellite-page-structure/evidence.tar.zst`, member `body-h1-detector/implementation/check-verify-1792618476984-3124756.log`.

```text
12001:hooks:selftest               | error: [run-satellite-live-replay] FAILED: Error: satellite-replay-consumer: bun install --frozen-lockfile failed (exit 1): Error: invalid block type
12011:hooks:selftest               | error: install script from "ffmpeg-static" exited with 1
12018:hooks:selftest               | Expected: 0
12019:hooks:selftest               | Received: 1
12022:hooks:selftest               | (fail) print-plan builds the recorded research inputs before planning [42922.76ms]
```

### V17 ranked-list-rule

Receipt `issues/verify-runs.jsonl:L917`, red `0e1cfe06-e2e2-4d6f-9ebd-6fc7d7a4918e`.
Tree `5ccd9696076e6652520ed4d08dcb9c1efbd06bbd`, SHA `a1cad6b63d8b6250ecb6fb45f705f66f7aa5c77b`.
Green `e72f2fa8-8780-44ec-a86c-3b82762f2ef9` at 2026-10-21T21:58:37.416Z (L918).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-page-structure/ranked-list-rule/implementation/check-verify-1792619618029-3867698.log`.
Recovery: `aac40283de^:issues/closed/satellite-page-structure/evidence.tar.zst`, member `ranked-list-rule/implementation/check-verify-1792619618029-3867698.log`.

```text
18217:framework:verify:rest-b      | test:remote-image                     | [FAIL] no network attempts during build: GET /; GET /
```

### V18 phone-chrome-fit

Receipt `issues/verify-runs.jsonl:L929`, red `b485839d-2248-4b8b-ada4-0f786c6c9e70`.
Tree `17195fb684861257d23aa3b49d3bf0baae42cdea`, SHA `777f225521e46fbbfa8cc7a72bde416a68502beb`.
Green `d6e03134-582a-4d86-ab79-cf2e4e79c28d` at 2026-10-21T23:14:54.705Z (L930).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-visual-design/phone-chrome-fit/implementation/check-verify-1792624194221-1003883.log`.
Recovery: `aac40283de^:issues/closed/satellite-visual-design/evidence.tar.zst`, member `phone-chrome-fit/implementation/check-verify-1792624194221-1003883.log`.

```text
18358:framework:verify:rest-b      | test:remote-image                     | [FAIL] no network attempts during build: GET /; GET /
```

### V19 audit-route-steps

Receipt `issues/verify-runs.jsonl:L966`, red `d988cd6b-9218-4e15-afb4-59412efa9e9f`.
Tree `78de240e9b53d931e9a100aac717d74cade507e6`, SHA `f3beea6df57764467245b25459d6cfb049a746cb`.
Green `dc74f6ad-860f-4c1e-b046-7ae7b41c6121` at 2026-10-22T19:34:51.675Z (L971).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/audit-route-steps/audit-route-steps/implementation/check-verify-1792697314821-2661895.log`.
Recovery: `aac40283de^:issues/closed/audit-route-steps/evidence.tar.zst`, member `audit-route-steps/implementation/check-verify-1792697314821-2661895.log`.

```text
4531:test:meta-content-coverage   | .claude/skills/test-verify/test/spaced-checkout.test.ts:
18839:test:meta-content-coverage   | (fail) (unnamed) [5941.23ms]
18840:test:meta-content-coverage   |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V20 review-prep-log

Receipt `issues/verify-runs.jsonl:L978`, red `41861ef0-93f2-4a51-b689-62b7e0426b12`.
Tree `71aaa5f8d6dc095b14532850552a67ea159194b1`, SHA `634c1176e25c3ba7d5057f06a7de2ba677c32448`.
Green `d121b91c-8e37-4bde-a7b3-3a7ecf2c0ba5` at 2026-10-22T20:05:47.751Z (L979).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/review-prep-log/review-prep-log/implementation/check-verify-1792699199569-2399646.log`.
Recovery: `aac40283de^:issues/closed/review-prep-log/evidence.tar.zst`, member `review-prep-log/implementation/check-verify-1792699199569-2399646.log`.

```text
4289:test:meta-content-coverage   | .claude/skills/test-verify/test/spaced-checkout.test.ts:
19348:test:meta-content-coverage   | (fail) (unnamed) [7982.23ms]
19349:test:meta-content-coverage   |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V21 satellite-photo-keep-guard

Receipt `issues/verify-runs.jsonl:L1016`, red `f2c528eb-96e0-4fb1-8c51-1e9986201a21`.
Tree `934f4398f6098c509a1d1c8806e513e22af7e9a1`, SHA `200f6b96c631dfeabecf87a004775751d4a7f6b1`.
Green `87c882e4-e7c4-4953-adb3-da574f1f5247` at 2026-10-23T09:12:18.995Z (L1020).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-photo-keep-guard/satellite-photo-keep-guard/implementation/check-verify-1792746366848-861708.log`.
Recovery: `aac40283de^:issues/closed/satellite-photo-keep-guard/evidence.tar.zst`, member `satellite-photo-keep-guard/implementation/check-verify-1792746366848-861708.log`.

```text
13573:framework:verify:rest-d      | test:satellite-network-plan         | (fail) criterion 3: a missing artifact or a stale config, citations or pages hash fails naming the stale axis [5171.01ms]
13574:framework:verify:rest-d      | test:satellite-network-plan         |   ^ this test timed out after 5000ms.
14985:hooks:selftest               | error: expect(received).toThrow(expected)
14987:hooks:selftest               | Expected substring: "forced second-setup failure"
14988:hooks:selftest               | Received message: "Command failed: git status --porcelain --ignored"
14991:hooks:selftest               | (fail) a failing second prepareRun still removes the first scratch root [134184.35ms]
14992:hooks:selftest               |   ^ this test timed out after 120000ms.
15143:hooks:selftest               | .claude/hooks/tests/phase-capture.test.ts:
15144:hooks:selftest               | (fail) phase-capture captureStage > (unnamed) [60080.09ms]
15145:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
15354:hooks:selftest               | .claude/hooks/tests/satellite-live-replay-cases.test.ts:
15355:hooks:selftest               | (fail) (unnamed) [43131.68ms]
15356:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
16755:hooks:selftest               | error: Cloning into '/var/tmp/akr-1000/6855/64edb11a/run-5hxrzE/shape-inline-checkout-r8UtjE/checkout'...
16758:hooks:selftest               | Expected: 0
16759:hooks:selftest               | Received: null
16762:hooks:selftest               | (fail) recorded skill source replays in a fresh shallow checkout without the source commit [31159.66ms]
16763:hooks:selftest               |   ^ this test timed out after 30000ms.
19763:hooks:selftest               | error: capture-verify.ts --case record: the stub claude must be the failure point:
19775:hooks:selftest               | error: install script from "ffmpeg-static" exited with 1
19786:hooks:selftest               | Expected to contain: "claude exited 1"
19787:hooks:selftest               | Received: "[capture-verify] evidence root: /var/tmp/akr-1000/6855/64edb11a/run-5hxrzE/cfm-u7F7G0/holder\nError: satellite-replay-consumer: bun install --frozen-lockfile failed (exit 1): Error: unexpected end of file\n    at genericNodeError (node:internal/errors:999:15)\n    at wrappedFn (node:internal/errors:544:14)\n    at Zlib.zlibOnError [as onerror] (node:zlib:210:13) {\n  errno: -5,\n  code: 'Z_BUF_ERROR',\n  url: '[URL]  statusCode: 200\n}\n\nerror: install script from \"ffmpeg-static\" exited with 1\n\n    at createReplayConsumer (/home/ivan/.akrogon/worktrees/framework/verify-f2c528eb-96e0-4fb1-8c51-1e9
19792:hooks:selftest               | (fail) capture-verify.ts --case record keeps failure evidence at caller and default holders [34849.15ms]
```

### V22 home-display-copy

Receipt `issues/verify-runs.jsonl:L1044`, red `aafceaaa-5f4d-4784-903e-5bef43c6816f`.
Tree `61bc04e1c8f65e8b051055a1a399c403ace23e45`, SHA `dc0390e269b9532c739bbdb41f59808dab797e87`.
Green `5c82bb79-38e7-487c-9d1d-27c8c62fb728` at 2026-10-23T12:09:28.957Z (L1046).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-homepage-design/home-display-copy/implementation/check-verify-1792755301870-354422.log`.
Recovery: `aac40283de^:issues/closed/satellite-homepage-design/evidence.tar.zst`, member `home-display-copy/implementation/check-verify-1792755301870-354422.log`.

```text
12916:test:cf-workers-deploy       | TimeoutError: waitForLoadState: Timeout 30000ms exceeded.
12929:test:cf-workers-deploy       | (fail) join prep reads the branch head as live commit when none is recorded [33089.43ms]
```

### V23 content-length-caps

Receipt `issues/verify-runs.jsonl:L1077`, red `b27e4cb9-e825-4874-91d3-8298f17047a7`.
Tree `5eddce5830401c5474b70316ce35ceaf3cbf92df`, SHA `d57fabf6df4e4d0f392592176ac31e69b282e465`.
Green `7385253d-11c5-4126-ac6c-09518e1bfff6` at 2026-10-24T10:30:23.147Z (L1080).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-check-latitude/content-length-caps/implementation/check-verify-1792837371121-1804922.log`.
Recovery: `aac40283de^:issues/closed/satellite-check-latitude/evidence.tar.zst`, member `content-length-caps/implementation/check-verify-1792837371121-1804922.log`.

```text
13723:hooks:selftest               | .claude/hooks/tests/phase-capture.test.ts:
13724:hooks:selftest               | (fail) phase-capture captureStage > (unnamed) [30026.88ms]
13725:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V24 declared-pair-parse

Receipt `issues/verify-runs.jsonl:L1082`, red `d7c9d8ae-67b3-41c7-8b5b-e40104765d3c`.
Tree `150d10232fd42be8943ca8eb97da3bb617fac45b`, SHA `3eb24abf6be57abce434494d3394d8e3d02e0ece`.
Green `fa1391fe-a2ca-4e2f-90b0-9e283c85a8ea` at 2026-10-24T10:45:41.908Z (L1083).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-check-latitude/declared-pair-parse/implementation/check-verify-1792838291206-2453060.log`.
Recovery: `aac40283de^:issues/closed/satellite-check-latitude/evidence.tar.zst`, member `declared-pair-parse/implementation/check-verify-1792838291206-2453060.log`.

```text
14694:hooks:selftest               | error: expect(received).toThrow(expected)
14696:hooks:selftest               | Expected substring: "forced second-setup failure"
14697:hooks:selftest               | Received message: "Command failed: git status --porcelain --ignored"
14700:hooks:selftest               | (fail) a failing second prepareRun still removes the first scratch root [140196.80ms]
14701:hooks:selftest               |   ^ this test timed out after 120000ms.
```

### V25 update-cycle-seed

Receipt `issues/verify-runs.jsonl:L1104`, red `00c67b00-2399-4da2-b7cd-849bab7337c5`.
Tree `f40599b6264ca5fd626a617f8fe0d56e04f81198`, SHA `eabe84341cf2aaf9bd5b86a8fed17f689d793e80`.
Green `038d71d9-b562-4c01-8c2b-1a04e88c8e43` at 2026-10-24T13:53:01.282Z (L1107).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-binding-seed/update-cycle-seed/implementation/check-verify-1792849402849-3995405.log`.
Recovery: `aac40283de^:issues/closed/satellite-binding-seed/evidence.tar.zst`, member `update-cycle-seed/implementation/check-verify-1792849402849-3995405.log`.

```text
14556:framework:verify:rest-d      | test:satellite-update-discard       | (fail) body-binding gate refusal > unedited fixture: approve and reject proceed as before [5000.06ms]
14557:framework:verify:rest-d      | test:satellite-update-discard       |   ^ this test timed out after 5000ms.
14822:framework:verify:rest-b      | test:technical-page-inventory         | error: security_missing_xcontenttypeoptions_header.csv: missing Address
14824:framework:verify:rest-b      | test:technical-page-inventory         | Expected: 1
14825:framework:verify:rest-b      | test:technical-page-inventory         | Received: null
14828:framework:verify:rest-b      | test:technical-page-inventory         | (fail) check-ingest-input-completeness > each promised security filter needs its own file and Address column [5442.31ms]
14829:framework:verify:rest-b      | test:technical-page-inventory         |   ^ this test timed out after 5000ms.
14927:hooks:selftest               | .claude/hooks/tests/slot-render.test.ts:
14928:hooks:selftest               | (fail) (unnamed) [54827.92ms]
14929:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
14977:hooks:selftest               | error: scratch consumers under: /var/tmp/akr-1000/6855/1ea8d2f7/run-WFJB2C/effort-guard-export-cLgfMm/effort-guard-live-scratch-ktWY3z
14983:hooks:selftest               | Expected: 0
14984:hooks:selftest               | Received: null
14987:hooks:selftest               | (fail) effort runner receipts remain checkable after exporting state and removing scratch consumers [129947.73ms]
15169:hooks:selftest               | error: Cloning into '/var/tmp/akr-1000/6855/1ea8d2f7/run-WFJB2C/shape-inline-checkout-ISxxF1/checkout'...
15172:hooks:selftest               | Expected: 0
15173:hooks:selftest               | Received: null
15176:hooks:selftest               | (fail) recorded skill source replays in a fresh shallow checkout without the source commit [30010.34ms]
15177:hooks:selftest               |   ^ this test timed out after 30000ms.
15184:hooks:selftest               | .claude/hooks/tests/review-phase-placement.test.ts:
15185:hooks:selftest               | (fail) (unnamed) [54308.70ms]
15186:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
15267:test:render-satellite        | .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts:
15268:test:render-satellite        | (fail) (unnamed) [37493.86ms]
15269:test:render-satellite        |   ^ a beforeEach/afterEach hook timed out for this test.
15706:hooks:selftest               | error: expect(received).toThrow(expected)
15708:hooks:selftest               | Expected substring: "forced second-setup failure"
15709:hooks:selftest               | Received message: "Command failed: git status --porcelain --ignored"
15712:hooks:selftest               | (fail) a failing second prepareRun still removes the first scratch root [355418.35ms]
15713:hooks:selftest               |   ^ this test timed out after 120000ms.
15858:hooks:selftest               | error: scratch consumers under: /var/tmp/akr-1000/6855/1ea8d2f7/run-WFJB2C/driver-failure-xsed2q/effort-guard-live-scratch-pRVI4x
15870:hooks:selftest               | Expected: 0
15871:hooks:selftest               | Received: null
15874:hooks:selftest               | (fail) run-effort-guard-live: nonzero stub exits still record receipts, export .spec, and remove the owned root [309898.88ms]
15875:hooks:selftest               |   ^ this test timed out after 300000ms.
17115:framework:verify:rest-d      | test:satellite-network              | (fail) assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler [64671.63ms]
17116:framework:verify:rest-d      | test:satellite-network              |   ^ this test timed out after 60000ms.
18316:hooks:selftest               | .claude/hooks/tests/phase-capture.test.ts:
18317:hooks:selftest               | (fail) phase-capture captureStage > (unnamed) [278937.32ms]
18318:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
18484:hooks:selftest               | (fail) a failed new-entries check still removes prepared roots [120001.03ms]
18485:hooks:selftest               |   ^ this test timed out after 120000ms.
18488:framework:verify:rest-d      | test:satellite-network-plan         | (fail) criterion 3: a missing artifact or a stale config, citations or pages hash fails naming the stale axis [5580.02ms]
18489:framework:verify:rest-d      | test:satellite-network-plan         |   ^ this test timed out after 5000ms.
18513:framework:verify:rest-b      | test:remote-image                     | [FAIL] no network attempts during build: GET /; GET /
18674:hooks:selftest               | .claude/hooks/tests/satellite-live-replay-cases.test.ts:
18675:hooks:selftest               | (fail) (unnamed) [327750.19ms]
18676:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V26 audit-ledger-seed

Receipt `issues/verify-runs.jsonl:L1129`, red `e400cafd-045e-4395-9dcf-49be9b1d2bb2`.
Tree `cbdc22c0c85b1099aa0d4dd40b56ef91a8f47ab5`, SHA `19386059eb6c77d6a1aea2501cbaa6c5d4e0e5b2`.
Green `0c89655e-5891-49f2-aca5-b706cc2d83e2` at 2026-10-24T16:36:43.515Z (L1130).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/check-verify-1792858502513-2231533.log`.
Recovery: `aac40283de^:issues/closed/satellite-binding-seed/evidence.tar.zst`, member `audit-ledger-seed/implementation/check-verify-1792858502513-2231533.log`.

```text
11538:framework:verify:rest-a      | test:audit-design-impeccable                   | error: expect(received).toMatchObject(expected)
11550:framework:verify:rest-a      | test:audit-design-impeccable                   | (fail) runParity is importable, injects one browser, and never launches its own [8535.92ms]
14547:hooks:selftest               | error: expect(received).toThrow(expected)
14549:hooks:selftest               | Expected substring: "forced second-setup failure"
14550:hooks:selftest               | Received message: "Command failed: git status --porcelain --ignored"
14553:hooks:selftest               | (fail) a failing second prepareRun still removes the first scratch root [130605.79ms]
14554:hooks:selftest               |   ^ this test timed out after 120000ms.
```

### V27 audit-ledger-seed

Receipt `issues/verify-runs.jsonl:L1132`, red `c0ccde65-390c-410c-a9eb-7aaddbf78094`.
Tree `6d918aa0b4f9a2f8166e770436365ac7a1353764`, SHA `001d2a2cf79a5dbaf6574333396b5d48e8b93fe9`.
Green `fb57bc46-4890-4237-8701-1355371ee941` at 2026-10-24T17:10:04.062Z (L1136).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/check-verify-1792861308209-3923681.log`.
Recovery: `aac40283de^:issues/closed/satellite-binding-seed/evidence.tar.zst`, member `audit-ledger-seed/implementation/check-verify-1792861308209-3923681.log`.

```text
7151:hooks:selftest               | error: handoff.route must switch the receiving entry to the reversed route first entry: expected errors to contain "Missing required input: external_path", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7154:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > handoff.route overrides the phase route for entry resolution [18.93ms]
7162:hooks:selftest               | error: Unknown handoff.route must fail closed: expected errors to contain "phase-route-unknown", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7165:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > handoff.route naming an undeclared route is rejected [13.50ms]
7174:hooks:selftest               | error: Routeless phase must refuse dispatch: expected errors to contain "phase-route-required", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7177:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > blueprint phase without route is refused even when handoff.route is set [13.28ms]
7185:hooks:selftest               | error: Routeless direct handoff must be refused: expected errors to contain "direct-route-required", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7188:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > direct handoff without route is refused listing each route and its subroutines [12.08ms]
7201:hooks:selftest               | error: Explicit default route should validate: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7203:hooks:selftest               | Expected: true
7204:hooks:selftest               | Received: false
7207:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > explicit route: default is accepted when the skill declares it [11.06ms]
7215:hooks:selftest               | error: Unknown direct route must fail closed: expected errors to contain "phase-route-unknown", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7218:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > direct handoff naming an undeclared route is rejected [9.82ms]
7233:hooks:selftest               | error: Other skills keep their declared default route: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7235:hooks:selftest               | Expected: true
7236:hooks:selftest               | Received: false
7239:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > default route is refused for dev-cf-workers-deploy and kept elsewhere [10.91ms]
7254:hooks:selftest               | error: Existing parity diagnostic should remain: expected errors to contain "subroutine-output-placeholder-unresolved", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7257:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > unresolved earlier output placeholder retains its parity diagnostic [10.09ms]
7307:hooks:selftest               | error: Unparseable producer should retain the parity diagnostic: expected errors to contain "subroutine-outputs-written-unparseable", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7310:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > unparseable producer frontmatter retains its parity diagnostic [11.83ms]
7318:hooks:selftest               | error: Thin admission must retain path security: expected errors to contain "path traversal", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]
7321:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > path traversal remains blocked for a path input the receiving entry declares [11.39ms]
7331:hooks:selftest               | error: A deliverable_dir inside the declared directory should not cover it: expected errors to contain "output-parity-mismatch", got: []
7334:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > route output parity accepts containment for directory-shaped authority [6.09ms]
7342:hooks:selftest               | error: A repo-relative deliverable_dir not covering the declared outputs must still mismatch: expected errors to contain "output-parity-mismatch", got: []
7345:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > route output parity accepts a repo-relative deliverable_dir covering leading-slash outputs_written [5.95ms]
7353:hooks:selftest               | error: Unresolved placeholder should block dispatch: expected errors to contain "subroutine-output-placeholder-unresolved", got: []
7356:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > route output parity rejects unresolved outputs_written placeholders [5.56ms]
7370:hooks:selftest               | error: Unparseable outputs_written should block dispatch: expected errors to contain "subroutine-outputs-written-unparseable", got: []
7373:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > route output parity rejects unparseable outputs_written frontmatter [6.76ms]
7599:hooks:selftest               | error: Outside path must still mismatch: expected errors to contain "output-parity-mismatch", got: []
7602:hooks:selftest               | (fail) handoff-schema-subroutine-contracts > wireframe-default-route-parity > outputs_written outside deliverable_dir and context family still mismatches [6.57ms]
11973:test:render-satellite        | (fail) an ignored freeze output can be corrected and retried without a partial freeze [120206.18ms]
11974:test:render-satellite        |   ^ this test timed out after 120000ms.
14661:hooks:selftest               | .claude/hooks/tests/validate-phase-sequence.test.ts:
14663:hooks:selftest               | (fail) (unnamed) [37972.47ms]
14664:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
14749:hooks:selftest               | error: expect(received).toThrow(expected)
14751:hooks:selftest               | Expected substring: "forced second-setup failure"
14752:hooks:selftest               | Received message: "Command failed: git status --porcelain --ignored"
14755:hooks:selftest               | (fail) a failing second prepareRun still removes the first scratch root [244476.92ms]
14756:hooks:selftest               |   ^ this test timed out after 120000ms.
15278:hooks:selftest               | error: scratch consumers under: /var/tmp/akr-1000/6855/5189c516/run-cjUsnf/effort-guard-export-bLq0N1/effort-guard-live-scratch-9ttYRW
15284:hooks:selftest               | Expected: 0
15285:hooks:selftest               | Received: null
15288:hooks:selftest               | (fail) effort runner receipts remain checkable after exporting state and removing scratch consumers [135159.99ms]
15578:hooks:selftest               | .claude/hooks/tests/phase-capture.test.ts:
15579:hooks:selftest               | (fail) phase-capture captureStage > (unnamed) [111302.68ms]
15580:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
15821:hooks:selftest               | .claude/hooks/tests/satellite-live-replay-cases.test.ts:
15822:hooks:selftest               | (fail) (unnamed) [64597.54ms]
15823:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V28 audit-ledger-seed

Receipt `issues/verify-runs.jsonl:L1140`, red `e8694734-4a6b-4812-b2da-211af554bd8d`.
Tree `50b193426b56576054e135f94f71ce39e0a60aea`, SHA `22bd7438b278ce4b0fee4be295bf68995b9e7f57`.
Green `d178a953-f31f-45ea-9c5e-e7142012d8db` at 2026-10-24T18:02:25.141Z (L1145).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/check-verify-1792863342876-988627.log`.
Recovery: `aac40283de^:issues/closed/satellite-binding-seed/evidence.tar.zst`, member `audit-ledger-seed/implementation/check-verify-1792863342876-988627.log`.

```text
14452:hooks:selftest               | error: expect(received).toThrow(expected)
14454:hooks:selftest               | Expected substring: "forced second-setup failure"
14455:hooks:selftest               | Received message: "Command failed: git status --porcelain --ignored"
14458:hooks:selftest               | (fail) a failing second prepareRun still removes the first scratch root [141122.36ms]
14459:hooks:selftest               |   ^ this test timed out after 120000ms.
```

### V29 undersized-photo-hold

Receipt `issues/verify-runs.jsonl:L1156`, red `1c65074e-bdaa-4894-9e74-870b885e227c`.
Tree `68e99745671b3f886b787056311c63fd9ee51f17`, SHA `448d255fe1a0069d19fccc562582b290376f595e`.
Green `28381348-c07a-44fa-9bf0-5d0407703c18` at 2026-10-24T19:05:55.872Z (L1161).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-verify-1792867122218-2162656.log`.
Recovery: `aac40283de^:issues/closed/undersized-photo-hold/evidence.tar.zst`, member `undersized-photo-hold/implementation/check-verify-1792867122218-2162656.log`.

```text
14164:hooks:selftest               | error: expect(received).toThrow(expected)
14166:hooks:selftest               | Expected substring: "forced second-setup failure"
14167:hooks:selftest               | Received message: "Command failed: git status --porcelain --ignored"
14170:hooks:selftest               | (fail) a failing second prepareRun still removes the first scratch root [173940.40ms]
14171:hooks:selftest               |   ^ this test timed out after 120000ms.
14701:hooks:selftest               | .claude/hooks/tests/phase-capture.test.ts:
14702:hooks:selftest               | (fail) phase-capture captureStage > (unnamed) [32139.97ms]
14703:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V30 lighthouse-proof-shrink

Receipt `issues/verify-runs.jsonl:L1168`, red `bfc84459-b19b-43de-bd5c-30192d705b07`.
Tree `fd8dc191c40017d4158f5647f5802b7ae70ae1a1`, SHA `d4ed84c1c4b2b78847c96d12a2a328476e64654d`.
Green `39175351-3d3a-44a6-85b1-aed0fba1c2d5` at 2026-10-24T20:27:20.505Z (L1169).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-verify-1792873176374-2962319.log`.
Recovery: `aac40283de^:issues/closed/verify-revisit/evidence.tar.zst`, member `lighthouse-proof-shrink/implementation/check-verify-1792873176374-2962319.log`.

```text
11705:framework:verify:rest-a      | test:audit-design-impeccable                   | error: expect(received).toMatchObject(expected)
11717:framework:verify:rest-a      | test:audit-design-impeccable                   | (fail) runParity is importable, injects one browser, and never launches its own [8540.36ms]
13273:test:render-satellite        | (fail) an ignored freeze output can be corrected and retried without a partial freeze [146654.99ms]
13274:test:render-satellite        |   ^ this test timed out after 120000ms.
8034:framework:verify:rest-c      | test:emdash-kit                       | .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts:
13875:framework:verify:rest-c      | test:emdash-kit                       | (fail) (unnamed) [82809.19ms]
13876:framework:verify:rest-c      | test:emdash-kit                       |   ^ a beforeEach/afterEach hook timed out for this test.
14173:framework:verify:rest-d      | test:satellite-network              | (fail) assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler [62565.67ms]
14174:framework:verify:rest-d      | test:satellite-network              |   ^ this test timed out after 60000ms.
18718:hooks:selftest               | error: scratch consumers under: /var/tmp/akr-1000/6855/ca5f60dd/run-KYOnJd/effort-guard-export-VzH3Ob/effort-guard-live-scratch-lwLGe8
18727:hooks:selftest               | Expected: 0
18728:hooks:selftest               | Received: null
18731:hooks:selftest               | (fail) effort runner receipts remain checkable after exporting state and removing scratch consumers [123497.50ms]
18880:hooks:selftest               | .claude/hooks/tests/satellite-live-replay-cases.test.ts:
18881:hooks:selftest               | (fail) (unnamed) [89878.39ms]
18882:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V31 satellite-renderer-1-11-2

Receipt `issues/verify-runs.jsonl:L1179`, red `425bf763-1ce6-49f4-8664-01a1e69f8b58`.
Tree `b1c66116c457f38d74f831e8b0b882a9fdbc38fa`, SHA `819b59d10a8deb82eb1d17b56091f1579a62e8f8`.
Green `7245f063-787a-43d2-8372-3a83b6d2c4dd` at 2026-10-24T21:37:54.417Z (L1180).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-render-defects/satellite-renderer-1-11-2/implementation/check-verify-1792877472935-1275694.log`.
Recovery: `aac40283de^:issues/closed/satellite-render-defects/evidence.tar.zst`, member `satellite-renderer-1-11-2/implementation/check-verify-1792877472935-1275694.log`.

```text
1813:framework:verify:rest-c      | test:e2e:emdash-kit                   |   1) [chromium] › .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts:260:9 › emdash-kit e2e › routing and SEO head 
1815:framework:verify:rest-c      | test:e2e:emdash-kit                   |     SyntaxError: Unexpected end of JSON input
18740:hooks:selftest               | .claude/hooks/tests/satellite-live-replay-cases.test.ts:
18741:hooks:selftest               | (fail) (unnamed) [51926.11ms]
18742:hooks:selftest               |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V32 gate-repair-verdict

Receipt `issues/verify-runs.jsonl:L1203`, red `e0919fd4-df7c-49dc-a352-f2888b42bbea`.
Tree `75e9408c4ad2466fe1a4cb69a007c4a955bd3dd9`, SHA `ee878f3e778ccd480d9e4d61e75450169d1fa3a7`.
Green `b98a851c-feaa-4169-adfe-3afc0266ec16` at 2026-10-25T09:12:51.960Z (L1205).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/review-halt-repairs/gate-repair-verdict/implementation/check-verify-1792919285586-313023.log`.
Recovery: `aac40283de^:issues/closed/review-halt-repairs/evidence.tar.zst`, member `gate-repair-verdict/implementation/check-verify-1792919285586-313023.log`.

```text
15187:hooks:selftest               | error: capture-verify.ts --case record: the stub claude must be the failure point:
15199:hooks:selftest               | error: install script from "ffmpeg-static" exited with 1
15210:hooks:selftest               | Expected to contain: "claude exited 1"
15211:hooks:selftest               | Received: "[capture-verify] evidence root: /var/tmp/akr-1000/6855/6ad75c0b/run-t9DdK0/cfm-Qb9AiQ/copy-gates-cleanup-taSqHW\nError: satellite-replay-consumer: bun install --frozen-lockfile failed (exit 1): Error: unexpected end of file\n    at genericNodeError (node:internal/errors:999:15)\n    at wrappedFn (node:internal/errors:544:14)\n    at Zlib.zlibOnError [as onerror] (node:zlib:210:13) {\n  errno: -5,\n  code: 'Z_BUF_ERROR',\n  url: '[URL]  statusCode: 200\n}\n\nerror: install script from \"ffmpeg-static\" exited with 1\n\n    at createReplayConsumer (/home/ivan/.akrogon/worktrees/framework/verify-e0919fd4
15216:hooks:selftest               | (fail) capture-verify.ts --case record keeps failure evidence at caller and default holders [84206.67ms]
```

### V33 cheap-parallel

Receipt `issues/verify-runs.jsonl:L1215`, red `f82e93ee-215c-4cc7-b253-1c1b4e0b10e4`.
Tree `e73a6c74f83695e1bfa8fa3afd7329a2eca9645a`, SHA `57478074cc8e1c3daae439600427d6ef27a5d613`.
Green `84606206-e8c4-4099-9c57-12bdf229efdf` at 2026-10-25T20:00:41.760Z (L1216).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/check-speedups/cheap-parallel/implementation/check-verify-1792958158294-1301419.log`.
Recovery: `aac40283de^:issues/closed/check-speedups/evidence.tar.zst`, member `cheap-parallel/implementation/check-verify-1792958158294-1301419.log`.

```text
18097:test:playback-probe          | error: click did not pause the video
18099:test:playback-probe          | Expected: true
18100:test:playback-probe          | Received: false
18104:test:playback-probe          | (fail) pause persistence observes the page re-entry callback inside the window [183385.53ms]
```

### V34 contact-form-copy

Receipt `issues/verify-runs.jsonl:L1222`, red `37a7531d-fe4d-4b43-96d5-e3cdd0be1914`.
Tree `17d1823b9ede97c8071f549cff328d1d956954ab`, SHA `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
Green `39866f09-8cd3-40ff-9043-f5bbb6dd08f5` at 2026-10-26T17:03:50.707Z (L1224).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-generated-design/contact-form-copy/implementation/check-verify-1793033492107-2616757.log`.
Recovery: `aac40283de^:issues/closed/satellite-generated-design/evidence.tar.zst`, member `contact-form-copy/implementation/check-verify-1793033492107-2616757.log`.

```text
17736:framework:verify:rest-b      | test:sb-hero-first-paint              | [FAIL] gate case hidden-scroll-io: missing finding /hidden-scroll-io 412x823 reveal :: FIRST_PAINT_HIDDEN:/hidden-scroll-io:1440x900:BODY > P.reveal:opacity:0 rule on BODY > P.reveal
```

### V35 site-design-contract

Receipt `issues/verify-runs.jsonl:L1241`, red `6c71fb95-f32b-4d51-9ad8-9ab80c2fdc56`.
Tree `e7b397f233181673da51d907f884698ec5cec039`, SHA `9a1a71726e53a89bb27b356143702338fcde0011`.
Green `2b2b26f7-fa92-4719-b7bb-7c36815457be` at 2026-10-26T18:47:07.755Z (L1245).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-generated-design/site-design-contract/implementation/check-verify-1793039228402-841396.log`.
Recovery: `aac40283de^:issues/closed/satellite-generated-design/evidence.tar.zst`, member `site-design-contract/implementation/check-verify-1793039228402-841396.log`.

```text
11511:test:cf-workers-deploy       | TimeoutError: waitForLoadState: Timeout 30000ms exceeded.
11526:test:cf-workers-deploy       | (fail) join prep reads the branch head as live commit when none is recorded [34682.06ms]
11939:test:cf-workers-deploy       | (fail) join prep records an unbuilt liveness route as notBuilt [8910.49ms]
```

### V36 editorial-direction

Receipt `issues/verify-runs.jsonl:L1262`, red `52769382-79e9-4ffe-969a-6e1e280c44f5`.
Tree `17697ca2dab2ccecb55c00ebe05d7cc46154186e`, SHA `92702840eeb64e09b7a9e495794c41f131d338ed`.
Green `b91a2c48-f885-432e-ad90-e6673ff2df60` at 2026-10-26T20:04:06.595Z (L1266).
Check `verify`, exit 1. Intake identity: `(log gone)`.
Recorded log: `issues/open/satellite-copy-variety/editorial-direction/implementation/check-verify-1793044551028-3291549.log`.
Recovery: `aac40283de^:issues/closed/satellite-copy-variety/evidence.tar.zst`, member `editorial-direction/implementation/check-verify-1793044551028-3291549.log`.

```text
9625:test:render-satellite        | (fail) an ignored freeze output can be corrected and retried without a partial freeze [138339.37ms]
9626:test:render-satellite        |   ^ this test timed out after 120000ms.
```

### V37 emdash-test-contracts

Receipt `issues/verify-runs.jsonl:L1330`, red `9c4cd020-6bd0-4dd9-83a2-381e46b83ec1`.
Tree `5f4d3bc6d24810bca61c4a6e9e9aa0f35ca588b9`, SHA `018c151e5fa28071377670665447ffee55ebfcec`.
Green `ddc2b20d-a77e-453f-9ed6-69ef8a3543d6` at 2026-10-27T17:37:44.182Z (L1333).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/emdash-base-red/emdash-test-contracts/implementation/check-verify-1793121334044-1526759.log`.

```text
1862:framework:verify:rest-a      | test:e2e:emdash-kit                   |   1) [chromium] › .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts:260:9 › emdash-kit e2e › routing and SEO head 
1864:framework:verify:rest-a      | test:e2e:emdash-kit                   |     Error: pollUntil timeout on [URL] last=connection refused
```

### V38 unrun-checkpoint-skip

Receipt `issues/verify-runs.jsonl:L1384`, red `a2c16133-c55b-4df5-bbcc-a459b0c5a509`.
Tree `c6033ab3ac62fc702d96ead4bcdc187384ce5c16`, SHA `3dacef9c6a68cc8f328958cf665dfd3fa90596f2`.
Green `8875875a-4d5a-4ba4-ae49-a4dce3a705c2` at 2026-10-28T01:13:49.179Z (L1386).
Check `verify`, exit 1. Intake identity: `root-state-guard > process-group SIGTERM prints the stage line and re-raises the signal`.
Recorded log: `issues/open/progression-evidence/unrun-checkpoint-skip/implementation/check-verify-1793148752803-401709.log`.

```text
12413:hooks:selftest               | error: wrapper should terminate by SIGTERM
12415:hooks:selftest               | Expected: "SIGTERM"
12416:hooks:selftest               | Received: null
12419:hooks:selftest               | (fail) root-state-guard > process-group SIGTERM prints the stage line and re-raises the signal [29.49ms]
```

### V39 analytics-record-update

Receipt `issues/verify-runs.jsonl:L1388`, red `936030e3-c4ae-4c6e-b7dc-eaa68708cdd2`.
Tree `c3636b455cb60810dbd431f1f1edd8a834d5ea9d`, SHA `30aa3d723b4927520cc7442c9df2d4d1320efe0a`.
Green `0f8684b3-eaff-402d-8242-dc42d3c7e087` at 2026-10-28T02:18:37.014Z (L1391).
Check `verify`, exit 1. Intake identity: `image evidence records size, srcset choice, lazy state, bytes and remote flags`, `scroll-0 evidence is identical with and without card measurement`.
Recorded log: `issues/open/progression-evidence/analytics-record-update/implementation/check-verify-1793152632031-1224787.log`.

```text
7303:test:meta-content-coverage   | error: expect(received).toBe(expected)
7305:test:meta-content-coverage   | Expected: "unobserved"
7306:test:meta-content-coverage   | Received: "loaded"
7309:test:meta-content-coverage   | (fail) image evidence records size, srcset choice, lazy state, bytes and remote flags [0.40ms]
9184:test:meta-content-coverage   | error: expect(received).toEqual(expected)
9266:test:meta-content-coverage   | (fail) scroll-0 evidence is identical with and without card measurement [14301.75ms]
18445:framework:verify:rest-c      | test:remote-image                            | [FAIL] no network attempts during build: GET /; GET /; CONNECT cdn.shopify.com:443
```

### V40 contact-form-fact

Receipt `issues/verify-runs.jsonl:L1397`, red `34952a42-bd9b-459a-8391-ab94acfdd295`.
Tree `5f4d5c2f51dc2ae1015394f8d53df5475f5c01df`, SHA `5c4ada3af8f538dd839e7f4266c66f434b314539`.
Green `522784e3-101f-44aa-aa02-11d1c234143c` at 2026-10-28T03:42:44.525Z (L1399).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/satellite-design-lane/contact-form-fact/implementation/check-verify-1793157687530-2375126.log`.

```text
18321:framework:verify:rest-c      | test:remote-image                            | [FAIL] no network attempts during build: GET /; GET /
```

### V41 setup-doctor-truth

Receipt `issues/verify-runs.jsonl:L1418`, red `50329519-b272-44c9-800a-d5c614f04ced`.
Tree `11789f47c74636b553c73e5750d33e74e8663cd2`, SHA `54413cae88377a24a60daa71be2126b414144449`.
Green `d874d225-eedd-42c2-9e07-77c5d07c7c75` at 2026-10-28T08:38:32.469Z (L1419).
Check `verify`, exit 1. Intake identity: `join prep records an unbuilt liveness route as notBuilt`.
Recorded log: `issues/open/emdash-convert-parity/setup-doctor-truth/implementation/check-verify-1793175416894-2245875.log`.

```text
16695:test:cf-workers-deploy       | TimeoutError: waitForLoadState: Timeout 30000ms exceeded.
16708:test:cf-workers-deploy       | (fail) join prep records an unbuilt liveness route as notBuilt [30699.70ms]
```

### V42 chain-evidence-capture

Receipt `issues/verify-runs.jsonl:L1428`, red `b401a7e8-6247-465d-ba84-89ef05728543`.
Tree `66b39da9d8000f0915c7096efa96b7f621aece88`, SHA `6309e7cf71a5628aa96c0dad591e93eb8d117911`.
Green `f0c24d45-9851-4700-a205-bdb4bf236ad1` at 2026-10-28T11:16:17.052Z (L1429).
Check `verify`, exit 1. Intake identity: `join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate`.
Recorded log: `issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793184788378-3867299.log`.

```text
12155:test:cf-workers-deploy       | TimeoutError: waitForLoadState: Timeout 30000ms exceeded.
12176:test:cf-workers-deploy       | (fail) join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate [34766.38ms]
```

### V43 site-design-suite

Receipt `issues/verify-runs.jsonl:L1452`, red `2be623f4-a107-457e-8cc8-538ea85f65b0`.
Tree `75e73292dd3036cdc9aa733c7ec445548f7a19a4`, SHA `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`.
Green `6cf42ac4-3f1d-4305-9040-144d9d271854` at 2026-10-28T21:32:45.553Z (L1453).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/release-hygiene/site-design-suite/implementation/check-verify-1793222871775-2411290.log`.

```text
9713:test:cf-workers-deploy       | error: expect(received).toBe(expected)
9715:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
9716:test:cf-workers-deploy       | Received: undefined
9719:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [652.00ms]
```

### V44 analytics-sink-skip

Receipt `issues/verify-runs.jsonl:L1455`, red `d9509ddd-ce4e-42ce-8004-e000ddea5be2`.
Tree `4e44b69b5e9a149d439dd770189e2f2fe61bffda`, SHA `7ed70ac92334aa2478378b756869d587391290cf`.
Green `3902d51b-e82b-40d1-bff0-9a10683af000` at 2026-10-28T21:52:43.207Z (L1458).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/checker-false-reports/analytics-sink-skip/implementation/check-verify-1793224069248-2846509.log`.

```text
10911:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /
```

### V45 link-paragraph-coverage

Receipt `issues/verify-runs.jsonl:L1479`, red `21d80ffe-b37e-4d3a-a07f-61fd6687f82d`.
Tree `b06ab290f903c26966ba747f3f912d533877d75b`, SHA `4ebf0a257ffd656aa0ed68598a52868662755ce6`.
Green `7eaf8d08-7ed7-4da1-a39b-b239d62a3b32` at 2026-10-28T22:36:47.103Z (L1481).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-verify-1793226729162-645383.log`.

```text
9947:test:cf-workers-deploy       | error: expect(received).toBe(expected)
9949:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
9950:test:cf-workers-deploy       | Received: undefined
9953:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [649.68ms]
```

### V46 blueprint-identity-progression

Receipt `issues/verify-runs.jsonl:L1510`, red `0fd6f646-4451-4ce1-ac9d-a0eea9937247`.
Tree `5278a7e26880d5751a5e32f7667a17a38f6bc334`, SHA `a5a3065aec8f1b39d0a1aaec0598b93070d42158`.
Green `2daeb305-6f2a-4314-8ba1-a235f6e68a67` at 2026-10-28T23:31:47.962Z (L1512).
Check `verify`, exit 1. Intake identity: `font gate at the browser boundary > a loaded fallback font with no visible text use refuses`, `font gate at the browser boundary > a valid font the pages use passes the gate`, `font gate at the browser boundary > corrupt font bytes with a matching manifest sha refuse`, `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/pipeline-plumbing/blueprint-identity-progression/implementation/check-verify-1793230029364-3202343.log`.

```text
5517:test:satellite-network       | error: expect(received).toThrow(expected)
5519:test:satellite-network       | Expected substring: "Roboto"
5520:test:satellite-network       | Received message: "send: Target page, context or browser has been closed"
5524:test:satellite-network       | (fail) font gate at the browser boundary > a loaded fallback font with no visible text use refuses [5452.88ms]
5584:test:satellite-network       | error: CHAIN_FONT_REFUSED site-2 [URL] browser navigation failed:  Error: CDP connection refused: ws://127.0.0.1:34573/devtools/browser/06fe0257-da24-4986-aaae-9af54dcf32fb (error)
5588:test:satellite-network       | (fail) font gate at the browser boundary > a valid font the pages use passes the gate [1653.96ms]
5662:test:satellite-network       | error: expect(received).toThrow(expected)
5664:test:satellite-network       | Expected substring: "font"
5665:test:satellite-network       | Received message: "CHAIN_FONT_REFUSED site-2: browser launch failed:  Error: A blepsis browser is already running (mode: headless, open pages: 2). Run blepsis quit to close it first; quit closes those pages, logins are kept.\n{\"name\":\"BrowserCoreError\",\"code\":\"browser_already_running\",\"retryable\":false,\"message\":\"A blepsis browser is already running (mode: headless, open pages: 2). Run blepsis quit to close it first; quit closes those pages, logins are kept.\",\"context\":{\"mode\":\"headless\",\"pages\":2,\"port\":40819}}"
5669:test:satellite-network       | (fail) font gate at the browser boundary > corrupt font bytes with a matching manifest sha refuse [1300.03ms]
9856:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: CONNECT cdn.shopify.com:443; GET /; GET /
10027:test:cf-workers-deploy       | error: expect(received).toBe(expected)
10029:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
10030:test:cf-workers-deploy       | Received: undefined
10033:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [645.96ms]
18215:framework:verify:rest-c      | test:variant-parity                        | [FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
```

### V47 qa-disjoint-draws

Receipt `issues/verify-runs.jsonl:L1513`, red `1373a060-d2a0-43a6-b505-4b4d33a78ae1`.
Tree `1c330737fb09d8c51a6b1de5a4f63de8ca8a8724`, SHA `23b07e52c4b941c41d7d2b60daaef98ebdbf305d`.
Green `9da4d945-2029-4761-bf04-74b59c6c5051` at 2026-10-28T23:41:30.711Z (L1514).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/satellite-sameness/qa-disjoint-draws/implementation/check-verify-1793230608622-3670519.log`.

```text
9547:test:cf-workers-deploy       | error: expect(received).toBe(expected)
9549:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
9550:test:cf-workers-deploy       | Received: undefined
9553:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [645.46ms]
```

### V48 slot-claim-liveness

Receipt `issues/verify-runs.jsonl:L1522`, red `fc9c3358-6af6-4b19-9c7d-c4e5a593d291`.
Tree `56776cedfcd86b613a40008377184041e8c496c9`, SHA `e20032c89cd560fa385b9705522d9bb982375619`.
Green `5598bd68-2a67-45d6-9c48-a886dd4c303c` at 2026-10-29T00:06:02.086Z (L1524).
Check `verify`, exit 1. Intake identity: `capture waits for a fetch chained off a delayed response at both widths`.
Recorded log: `issues/open/pipeline-plumbing/slot-claim-liveness/implementation/check-verify-1793232089371-524823.log`.

```text
9036:test:cf-workers-deploy       | error: expect(received).toBe(expected)
9038:test:cf-workers-deploy       | Expected: "4b68bd3973d3501a666b0bec08a6e81ca1c409f4ea3d4cad1e148781a0ded45f"
9039:test:cf-workers-deploy       | Received: undefined
9042:test:cf-workers-deploy       | (fail) capture waits for a fetch chained off a delayed response at both widths [364.05ms]
```

### V49 forms-empty-map

Receipt `issues/verify-runs.jsonl:L1525`, red `f4f098e1-f398-4030-ad74-71c097efa653`.
Tree `11a35de00ac54149fe8513462c80fd7b021e3f33`, SHA `1b33953b6c43d71a01834760fe318a9506d3d5ff`.
Green `69cccd22-0e81-4c8f-bc43-5140984249f0` at 2026-10-29T00:20:28.694Z (L1528).
Check `verify`, exit 1. Intake identity: `font gate at the browser boundary > a loaded font missing every visible glyph assigned to it refuses`, `capture-verify.ts --case record keeps failure evidence at caller and default holders`, `font gate at the browser boundary > a loaded fallback font with no visible text use refuses`, `font gate at the browser boundary > a valid font the pages use passes the gate`.
Recorded log: `issues/open/pipeline-plumbing/forms-empty-map/implementation/check-verify-1793232652659-943369.log`.

```text
9362:test:satellite-network       | error: expect(received).toThrow(expected)
9364:test:satellite-network       | Expected substring: "Roboto"
9365:test:satellite-network       | Received message: "CHAIN_FONT_REFUSED site-2 [URL] browser navigation failed:  {\"ts\":\"2026-10-29T00:07:25.145Z\",\"skill\":\"blepsis\",\"event\":\"cdp.open\",\"url\":\"[URL] Timeout: Target.getTargets\n{\"name\":\"BrowserCoreError\",\"code\":\"cdp_timeout\",\"retryable\":true,\"message\":\"Timeout: Target.getTargets\",\"context\":{\"method\":\"Target.getTargets\",\"timeoutMs\":15000}}"
9369:test:satellite-network       | (fail) font gate at the browser boundary > a loaded font missing every visible glyph assigned to it refuses [34114.67ms]
12882:hooks:selftest               | error: capture-verify.ts --case record caller+default run gained entries: !! seo/
12895:hooks:selftest               | (fail) capture-verify.ts --case record keeps failure evidence at caller and default holders [69366.24ms]
16322:test:satellite-network       | error: expect(received).toThrow(expected)
16324:test:satellite-network       | Expected substring: "Roboto"
16325:test:satellite-network       | Received message: "send: Target page, context or browser has been closed"
16329:test:satellite-network       | (fail) font gate at the browser boundary > a loaded fallback font with no visible text use refuses [33260.52ms]
16554:test:satellite-network       | error: CHAIN_FONT_REFUSED site-2: browser launch failed:  Error: Browser launch failed: process exited before announcing DevTools (code=21, signal=null)
16558:test:satellite-network       | (fail) font gate at the browser boundary > a valid font the pages use passes the gate [750.20ms]
18517:framework:verify:rest-c      | test:variant-parity                        | [FAIL] fixture plain-css: expected pass, failures: forced-fallback:scenario:cards/card-reveal
```

### V50 contact-form-profiles

Receipt `issues/verify-runs.jsonl:L1538`, red `caf490a4-a410-4d49-ba55-1214a4f4c157`.
Tree `0d6a3db40dbff18e4b5aa26fc249026cff842994`, SHA `cd3650e53e57e7c3ee0d21eebdf205b593456f4e`.
Green `fe31db38-fcb7-411d-9b7e-99586e9e225c` at 2026-10-29T01:07:17.034Z (L1540).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/satellite-sameness/contact-form-profiles/implementation/check-verify-1793235749566-3094117.log`.

```text
9532:test:cf-workers-deploy       | error: expect(received).toBe(expected)
9534:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
9535:test:cf-workers-deploy       | Received: undefined
9538:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [665.68ms]
```

### V51 menu-photo-release

Receipt `issues/verify-runs.jsonl:L1573`, red `a0f81432-ab63-4ed0-9aaf-3f7b7ed93367`.
Tree `6b69f6cf027166e478452bfd5603ba948cf3b728`, SHA `fcea18c2521792f916fe9596ee98c6331b13d7a1`.
Green `bfa60412-6716-4c30-a1ba-1c2029d6e4fd` at 2026-10-29T10:26:02.531Z (L1575).
Check `verify`, exit 1. Intake identity: `font gate at the browser boundary > a loaded fallback font with no visible text use refuses`, `font gate at the browser boundary > a valid font the pages use passes the gate`, `font gate at the browser boundary > corrupt font bytes with a matching manifest sha refuse`, `font gate at the browser boundary > a valid font face the page text never uses refuses`.
Recorded log: `issues/open/satellite-package-seams/menu-photo-release/implementation/check-verify-1793269254941-574104.log`.

```text
5681:test:satellite-network       | error: expect(received).toThrow(expected)
5683:test:satellite-network       | Expected substring: "Roboto"
5684:test:satellite-network       | Received message: "connectOverCDP: connect ECONNREFUSED 127.0.0.1:36315\nCall log:\n  - <ws preparing> retrieving websocket url from [URL]
5688:test:satellite-network       | (fail) font gate at the browser boundary > a loaded fallback font with no visible text use refuses [2298.14ms]
5771:test:satellite-network       | error: CHAIN_FONT_REFUSED site-2 [URL] browser navigation failed:  {"ts":"2026-10-29T10:17:04.959Z","skill":"blepsis","event":"cdp.open","url":"[URL]
5776:test:satellite-network       | (fail) font gate at the browser boundary > a valid font the pages use passes the gate [1913.62ms]
5796:test:satellite-network       | error: expect(received).toThrow(expected)
5798:test:satellite-network       | Expected substring: "font"
5799:test:satellite-network       | Received message: "CHAIN_FONT_REFUSED site-2: browser launch failed:  Error: Browser launch failed: process exited before announcing DevTools (code=21, signal=null)\n{\"name\":\"BrowserCoreError\",\"code\":\"browser_launch_failed\",\"retryable\":true,\"message\":\"Browser launch failed: process exited before announcing DevTools (code=21, signal=null)\",\"context\":{\"binary\":\"/usr/bin/google-chrome-stable\",\"profile\":\"/home/ivan/.blepsis/runtime/browser-profile\",\"reason\":\"process exited before announcing DevTools (code=21, signal=null)\"}}"
5804:test:satellite-network       | (fail) font gate at the browser boundary > corrupt font bytes with a matching manifest sha refuse [1018.69ms]
5856:test:satellite-network       | error: expect(received).toThrow(expected)
5858:test:satellite-network       | Expected substring: "Unused Sans"
5859:test:satellite-network       | Received message: "CHAIN_FONT_REFUSED site-2: browser launch failed:  Error: A blepsis browser is already running (mode: headless, open pages: 2). Run blepsis quit to close it first; quit closes those pages, logins are kept.\n{\"name\":\"BrowserCoreError\",\"code\":\"browser_already_running\",\"retryable\":false,\"message\":\"A blepsis browser is already running (mode: headless, open pages: 2). Run blepsis quit to close it first; quit closes those pages, logins are kept.\",\"context\":{\"mode\":\"headless\",\"pages\":2,\"port\":42585}}"
5863:test:satellite-network       | (fail) font gate at the browser boundary > a valid font face the page text never uses refuses [2361.86ms]
9716:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /; CONNECT cdn.shopify.com:443
```

### V52 root-route-spelling

Receipt `issues/verify-runs.jsonl:L1581`, red `35769d81-672c-43ea-9340-3d0f506a0a62`.
Tree `9de37ff50fc662ba190003ac850b8e1657ada31c`, SHA `0d3236aebd5dafbff4207fab69ed8dc8fc863b91`.
Green `210b8c9e-fbfd-4beb-bcc6-68291f679eef` at 2026-10-29T10:54:04.721Z (L1585).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/website-checkers/root-route-spelling/implementation/check-verify-1793270938202-1699692.log`.

```text
9900:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: CONNECT cdn.shopify.com:443; GET /; GET /
11948:test:cf-workers-deploy       | error: expect(received).toBe(expected)
11950:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
11951:test:cf-workers-deploy       | Received: undefined
11954:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [2759.69ms]
```

### V53 consent-script-execution

Receipt `issues/verify-runs.jsonl:L1594`, red `e398faa5-14be-4565-b862-7a966a0a0b54`.
Tree `4038a991ec7f50cb0f907383e0da9007fcd818d9`, SHA `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`.
Green `d67f2763-7995-45b9-8ef4-9fce2903c5b4` at 2026-10-29T11:15:17.305Z (L1597).
Check `verify`, exit 1. Intake identity: `recapture checks changed package fonts even when a recording trio exists`.
Recorded log: `issues/open/website-checkers/consent-script-execution/implementation/check-verify-1793272222974-2694561.log`.

```text
10194:test:satellite-network       | error: expect(received).toThrow(expected)
10196:test:satellite-network       | Expected substring: "CHAIN_FONT_REFUSED"
10197:test:satellite-network       | Received message: "send: Target page, context or browser has been closed"
10200:test:satellite-network       | (fail) recapture checks changed package fonts even when a recording trio exists [5349.47ms]
```

### V54 jsonld-slot-fill

Receipt `issues/verify-runs.jsonl:L1640`, red `56be73df-695c-4d71-8949-da96a3a7ef75`.
Tree `847007189d04d1e9ad8cb2d424d1d1b5a4bd9844`, SHA `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`.
Green `52286b25-f919-4263-bd09-8af62d07c3e4` at 2026-10-29T13:15:04.764Z (L1642).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/satellite-content-output/jsonld-slot-fill/implementation/check-verify-1793279436082-2957030.log`.

```text
11136:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /
```

### V55 design-prep-rerun-state

Receipt `issues/verify-runs.jsonl:L1653`, red `74191bf1-a5b7-4b8d-9754-2b10d061124a`.
Tree `7a996b5223027ecbc05ea47571f8c7df23a2b9ba`, SHA `bdea35f0c69d44a120d3f9b98019ae055b9a6261`.
Green `766ef010-a9ce-4caa-b636-7ae156ef29a8` at 2026-10-29T16:35:55.135Z (L1654).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/design-prep-reruns/design-prep-rerun-state/implementation/check-verify-1793291429310-994507.log`.

```text
12696:test:cf-workers-deploy       | error: expect(received).toBe(expected)
12698:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
12699:test:cf-workers-deploy       | Received: undefined
12702:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [2637.70ms]
```

### V56 package-chrome-freshness

Receipt `issues/verify-runs.jsonl:L1663`, red `87dc193c-1ffd-43a6-a69e-20f8bd9a685d`.
Tree `6f87e18852dff10dc290a87a47fde56611d671a2`, SHA `2d6e813f3d00880c9bec5e9754b76ab1a2388fa3`.
Green `48dead8f-9abe-42e4-8697-700f5e2f5a9b` at 2026-10-29T18:37:34.620Z (L1667).
Check `verify`, exit 1. Intake identity: `capture-verify.ts --case record keeps failure evidence at caller and default holders`.
Recorded log: `issues/open/renderer-output-signatures/package-chrome-freshness/implementation/check-verify-1793298730792-2584523.log`.

```text
15314:hooks:selftest               | error: capture-verify.ts --case record caller+default run gained entries: !! seo/
15327:hooks:selftest               | (fail) capture-verify.ts --case record keeps failure evidence at caller and default holders [67512.40ms]
```

### V57 package-desktop-nav

Receipt `issues/verify-runs.jsonl:L1673`, red `e4969db1-89ef-44ec-962e-a6240ab674a2`.
Tree `808c10d688721a341cc07fe2908c3b3ebaaad836`, SHA `8c89b42d01df51938c496be6cd6f9f7867da6422`.
Green `1ce2f775-d989-46c4-9462-e2fe29ccef23` at 2026-10-29T19:13:55.959Z (L1674).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/satellite-nav-contract/package-desktop-nav/implementation/check-verify-1793300949782-3485827.log`.

```text
19024:framework:verify:rest-c      | test:variant-parity                        | [FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
```

### V58 dilutor-site-cap

Receipt `issues/verify-runs.jsonl:L1679`, red `07b2d190-2090-4ef1-b5ee-fea4ff6f89dd`.
Tree `83c868c9c276f37ce771dbbfecc162b8dba1b7c8`, SHA `bd4c9e2d40e2a664859441768a0c17a7918a23e4`.
Green `6d37b3fa-6d72-4803-bf6b-8e5120fdf291` at 2026-10-29T19:44:59.684Z (L1680).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/dilutor-overlap/dilutor-site-cap/implementation/check-verify-1793302773284-4042670.log`.

```text
12621:test:cf-workers-deploy       | error: expect(received).toBe(expected)
12623:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
12624:test:cf-workers-deploy       | Received: undefined
12627:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [836.15ms]
```

### V59 dilutor-rebalance

Receipt `issues/verify-runs.jsonl:L1693`, red `1704b5ef-ff4f-44e5-b4fd-5c4ab45ba6f6`.
Tree `fc5dea930b102475145df8132fae00de14c0197a`, SHA `be6bb957cf3881891699c27e267f612c89b69d20`.
Green `085dd483-fd48-4d42-b136-19238ae06bdf` at 2026-10-29T20:38:43.230Z (L1694).
Check `verify`, exit 1. Intake identity: `(unnamed)`.
Recorded log: `issues/open/dilutor-overlap/dilutor-rebalance/implementation/check-verify-1793306012300-1260164.log`.

```text
19290:framework:verify:rest-c      | test:variant-parity                        | [FAIL] fixture scroll-reveal: expected pass, failures: native:scenario:hero/bar-fill
6490:framework:verify:rest-a      | test:emdash-kit     | .claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts:
19972:framework:verify:rest-a      | test:emdash-kit     | (fail) (unnamed) [7668.89ms]
19973:framework:verify:rest-a      | test:emdash-kit     |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V60 discard-audit-stamp

Receipt `issues/verify-runs.jsonl:L1756`, red `5f80e02d-997b-4cea-9f68-69b890681e12`.
Tree `a016d9dcb743b45a4a6d6c0e47e1834fad11a4c3`, SHA `a151e5e005bb731ae7f14b6076ff0f65aa5c606e`.
Green `1e8b2d5c-1fd9-48e8-8efb-bea10b07ecea` at 2026-11-02T19:32:00.228Z (L1758).
Check `verify`, exit 1. Intake identity: `capture waits for the current document load after a previous document loads during goto`.
Recorded log: `issues/open/fixture-clock/discard-audit-stamp/implementation/check-verify-1793647212009-3498078.log`.

```text
12349:test:cf-workers-deploy       | error: capture trace (ms from listener attach):
12375:test:cf-workers-deploy       | Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
12376:test:cf-workers-deploy       | Received: undefined
12379:test:cf-workers-deploy       | (fail) capture waits for the current document load after a previous document loads during goto [840.77ms]
19221:framework:verify:rest-c      | test:variant-parity                        | [FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
```

### V61 recorded-fit-pages

Receipt `issues/verify-runs.jsonl:L1774`, red `a333e1b2-fe40-4a20-b37c-a45312128558`.
Tree `5803b0b29afafeca026b822dc6038ea0568a9982`, SHA `ce0774c7fc3f7e734f6db91de0899c80176faafa`.
Green `2639b07d-94e1-43f8-a6e3-105b474abba6` at 2026-11-02T22:12:29.122Z (L1775).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/recorded-plan-fit/recorded-fit-pages/implementation/check-verify-1793657109546-1248081.log`.

```text
11812:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /
```

### V62 recorded-citation-refresh

Receipt `issues/verify-runs.jsonl:L1778`, red `2aeaf3cd-383d-43b3-911f-1d36646d8558`.
Tree `d1c13f9afa5c7acdd5cedd08ba007749e14e8d39`, SHA `09e80803763418b4852c06ad7fbd353df3fb4a66`.
Green `542f3beb-6ce3-4216-be92-9ae1ab26cba8` at 2026-11-02T22:53:39.082Z (L1779).
Check `verify`, exit 1. Intake identity: `capture enforces its settle bound while a load handler blocks page tasks`.
Recorded log: `issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-verify-1793659709174-1705199.log`.

```text
12691:test:cf-workers-deploy       | error: expect(received).toBeLessThan(expected)
12693:test:cf-workers-deploy       | Expected: < 1800
12694:test:cf-workers-deploy       | Received: 2404
12697:test:cf-workers-deploy       | (fail) capture enforces its settle bound while a load handler blocks page tasks [2442.75ms]
```

### V63 ranking-label

Receipt `issues/verify-runs.jsonl:L1782`, red `3b77abda-61cb-4604-88ab-2321b45a1f86`.
Tree `15cd174f61078c01887fe181a90d6f149951a4c1`, SHA `f3ad7b6d3dcdba8684da10abab65c50688094f62`.
Green `a4f32ea6-1383-4deb-a201-c075973ebc17` at 2026-11-03T00:01:40.135Z (L1784).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/sameness-contracts/ranking-label/implementation/check-verify-1793663776589-101708.log`.

```text
11019:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /
```

### V64 same-client-accounts

Receipt `issues/verify-runs.jsonl:L1802`, red `f8a06e7d-d809-4ebe-9a29-460194c2677f`.
Tree `ef95252abc7e392092704a6a486db2dc134b8bb4`, SHA `683932ea82b52073d70b9615e53b470630203fa5`.
Green `c09e94b1-215f-4e9c-aa73-ede0a37e149b` at 2026-11-03T01:11:56.608Z (L1803).
Check `verify`, exit 1. Intake identity: `(unnamed)`.
Recorded log: `issues/open/same-client-hosting/same-client-accounts/implementation/check-verify-1793667998318-1924014.log`.

```text
6285:framework:verify:rest-a      | test:emdash-kit     | .claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts:
20443:framework:verify:rest-a      | test:emdash-kit     | (fail) (unnamed) [6139.57ms]
20444:framework:verify:rest-a      | test:emdash-kit     |   ^ a beforeEach/afterEach hook timed out for this test.
```

### V65 directions-variety-axes

Receipt `issues/verify-runs.jsonl:L1832`, red `27bccce0-415c-4aa1-99ef-a43961f8056c`.
Tree `64367da1facbcb881a812c66dc5278dc6811edc8`, SHA `f158fd0b07246220dc5e7780d2f3db83c7854e25`.
Green `9ed2c08f-0e62-4f7d-97fe-1244567a60dd` at 2026-11-03T14:43:22.953Z (L1833).
Check `verify`, exit 1. Intake identity: `autoplay rejection records the reason instead of passing the toggle proof`.
Recorded log: `issues/open/network-spread/directions-variety-axes/implementation/check-verify-1793716715786-946498.log`.

```text
7845:test:playback-probe          | error: blepsis eval failed: Error: A blepsis browser is already running (mode: unknown, open pages: 1). Run blepsis quit to close it first; quit closes those pages, logins are kept.
7853:test:playback-probe          | (fail) autoplay rejection records the reason instead of passing the toggle proof [13312.93ms]
```

### V66 copy-decision-replay

Receipt `issues/verify-runs.jsonl:L1835`, red `202b0e5d-72be-4420-9f99-54f520755e93`.
Tree `f260bbbe3e58f28b5805c2b8f5ae37b962abc89f`, SHA `95ebe7fd05ba3ca76f5fb6d8fd57ecb3c283e3cd`.
Green `f5834684-a601-43e8-aa4e-98c3303b3ee7` at 2026-11-03T14:54:40.147Z (L1836).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/copy-bound-accept/copy-decision-replay/implementation/check-verify-1793717320579-1350535.log`.

```text
19863:framework:verify:rest-c      | test:variant-parity                        | [FAIL] fixture scroll-reveal: expected pass, failures: native:scenario:hero/bar-fill
```

### V67 about-identity-title

Receipt `issues/verify-runs.jsonl:L1856`, red `cda641c6-0d56-4586-a5ed-c2ddde54e46d`.
Tree `ae2c36c367eafec6edd4dd4bfb67d35e894a540c`, SHA `3aded91bab8678ab618511e142d028b46f8ff806`.
Green `19099267-ad97-46f7-9def-c07e6aabcfa5` at 2026-11-04T10:38:21.851Z (L1857).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/about-titles/about-identity-title/implementation/check-verify-1793788348385-2466821.log`.

```text
10175:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /
```

### V68 dilutor-page-groups

Receipt `issues/verify-runs.jsonl:L1898`, red `c45d1119-f5a2-4bb6-b1f2-8a6e7fc584f4`.
Tree `f456978fd0253a0a4892519d989b65970eb16c24`, SHA `24a756182902c24a23159dfe202886e1d996dd6f`.
Green `7764e155-cce6-43af-9277-4e0f97713b6d` at 2026-11-04T15:50:25.923Z (L1899).
Check `verify`, exit 1. Intake identity: `F5: operator redesign supersedes the exhausted review request in a new cycle`.
Recorded log: `issues/open/dilutor-rebalance-fit/dilutor-page-groups/implementation/check-verify-1793807045817-1652741.log`.

```text
21256:framework:verify:rest-c      | test:homepage-design                       | error: expect(received).toBe(expected)
21258:framework:verify:rest-c      | test:homepage-design                       | Expected: 0
21259:framework:verify:rest-c      | test:homepage-design                       | Received: null
21265:framework:verify:rest-c      | test:homepage-design                       | (fail) F5: operator redesign supersedes the exhausted review request in a new cycle [5032.02ms]
21266:framework:verify:rest-c      | test:homepage-design                       |   ^ this test timed out after 5000ms.
```

### V69 purchase-account-deploy

Receipt `issues/verify-runs.jsonl:L1915`, red `c85420c1-d61b-4021-932e-24a0d0478de5`.
Tree `e6e31d68a01367ec8b8c13d941f5f9f4eda6c166`, SHA `155e9a11379874e23fd349ef66f6aa9d77cb751b`.
Green `37b9cb18-0387-4fef-94ef-99bf51d6a2f6` at 2026-11-05T09:27:13.052Z (L1916).
Check `verify`, exit 1. Intake identity: `capture fails its settle bound naming route, width and a load-blocking request`.
Recorded log: `issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-verify-1793870450801-1714453.log`.

```text
11860:test:cf-workers-deploy       | error: expect(received).toContain(expected)
11862:test:cf-workers-deploy       | Expected to contain: "[URL]
11863:test:cf-workers-deploy       | Received: "capture did not settle for route \"/\" at 390px within 1000ms; unfinished requests: "
11866:test:cf-workers-deploy       | (fail) capture fails its settle bound naming route, width and a load-blocking request [2100.47ms]
```

### V70 ranked-window-assignment

Receipt `issues/verify-runs.jsonl:L1954`, red `a875e164-3528-4149-9e33-fd278957bb14`.
Tree `ff78ec357652f2502d55445b53ad5710ceddcb85`, SHA `6f4a47a21529d2b88e61ad4d6814aa7b615d95c7`.
Green `97a825a3-1fac-411f-997a-1b2ed919f367` at 2026-11-05T11:56:40.547Z (L1955).
Check `verify`, exit 1. Intake identity: `capture waits for a fetch chained off a delayed response at both widths`.
Recorded log: `issues/open/ranked-opening-run/ranked-window-assignment/implementation/check-verify-1793879204655-2075413.log`.

```text
10635:test:cf-workers-deploy       | error: capture trace (ms from listener attach):
10654:test:cf-workers-deploy       | Expected: "9983b8c1bfd96495f910a9a9308680e641e4db12f8bf812e6616cde0ed901d5e"
10655:test:cf-workers-deploy       | Received: undefined
10658:test:cf-workers-deploy       | (fail) capture waits for a fetch chained off a delayed response at both widths [2519.43ms]
```

### V71 repair-brief-projection

Receipt `issues/verify-runs.jsonl:L1983`, red `8e99a1d6-2c60-4426-aa3d-0cc3b0e1ad99`.
Tree `d2b175837f868f6c507d9fd6b9409d56aa810b6b`, SHA `da9092d74c68b304232f199ec2a0f317a70ab1f8`.
Green `779fa209-d582-42fc-9fa1-94d00925e089` at 2026-11-08T15:17:28.057Z (L1985).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/repair-client-link/repair-brief-projection/implementation/check-verify-1794150349120-3359012.log`.

```text
10430:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /
```

### V72 swap-candidate-reshare

Receipt `issues/verify-runs.jsonl:L2000`, red `6b55114c-93dd-4bde-8fbf-8da938acf8fe`.
Tree `4f0d81ac7675f625f195da31d2bdf6433768a7c4`, SHA `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`.
Green `534aeecd-1bcd-4c9c-a92d-12018e9f2dc2` at 2026-11-08T16:54:04.788Z (L2002).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/withdrawn-dilutor-swaps/swap-candidate-reshare/implementation/check-verify-1794156039207-757318.log`.

```text
17093:framework:verify:rest-c      | test:variant-parity                        | [FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
```

### V73 raster-image-gate

Receipt `issues/verify-runs.jsonl:L2013`, red `92cde664-f5b8-4b86-a911-980467c547fd`.
Tree `fe1ddd1756fb5e4e70e2aaef12e4a8893915e6d8`, SHA `b3f6026bfe3f1df3eac42aa756045818f19cd359`.
Green `6d63d4a2-efd2-44c9-8c94-923db55f10fc` at 2026-11-08T18:16:28.408Z (L2015).
Check `verify`, exit 1. Intake identity: `font gate at the browser boundary > a loaded font missing every visible glyph assigned to it refuses`, `image evidence records size, srcset choice, lazy state, bytes and remote flags`, `scroll-0 evidence is identical with and without card measurement`, `font gate at the browser boundary > a loaded fallback font with no visible text use refuses`.
Recorded log: `issues/open/raster-image-gate/raster-image-gate/implementation/check-verify-1794160967838-778339.log`.

```text
5991:test:satellite-network       | error: expect(received).toThrow(expected)
5993:test:satellite-network       | Expected substring: "Roboto"
5994:test:satellite-network       | Received message: "CHAIN_FONT_REFUSED site-2 [URL] browser navigation failed:  Error: CDP connection refused: ws://127.0.0.1:33409/devtools/browser/9594ec95-3040-448c-81ce-4f8e6fe147fc (error)\n{\"name\":\"ConnectionRefusedError\",\"code\":\"connection_refused\",\"retryable\":true,\"message\":\"CDP connection refused: ws://127.0.0.1:33409/devtools/browser/9594ec95-3040-448c-81ce-4f8e6fe147fc (error)\",\"context\":{\"endpoint\":\"ws://127.0.0.1:33409/devtools/browser/9594ec95-3040-448c-81ce-4f8e6fe147fc\",\"reason\":\"error\"}}"
5998:test:satellite-network       | (fail) font gate at the browser boundary > a loaded font missing every visible glyph assigned to it refuses [1958.45ms]
6498:test:meta-content-coverage   | error: srcset image not recorded
6500:test:meta-content-coverage   | Received: undefined
6503:test:meta-content-coverage   | (fail) image evidence records size, srcset choice, lazy state, bytes and remote flags [1.87ms]
8206:test:meta-content-coverage   | error: expect(received).toEqual(expected)
8288:test:meta-content-coverage   | (fail) scroll-0 evidence is identical with and without card measurement [18908.28ms]
9287:test:satellite-network       | error: expect(received).toThrow(expected)
9289:test:satellite-network       | Expected substring: "Roboto"
9290:test:satellite-network       | Received message: "send: Target page, context or browser has been closed"
9294:test:satellite-network       | (fail) font gate at the browser boundary > a loaded fallback font with no visible text use refuses [34123.69ms]
```

### V74 ended-child-shell-evidence

Receipt `issues/verify-runs.jsonl:L2030`, red `a29bb5b3-f5c5-4282-8f4e-06421b783cf5`.
Tree `4e872c813277dd0c1924e6a626a0c535a13f0744`, SHA `be531ddadaee73a850122ef4c96bfd4447ad3ea1`.
Green `916afcaa-d565-4eb6-bf25-6ece19584078` at 2026-11-08T19:21:05.223Z (L2031).
Check `verify`, exit 1. Intake identity: `assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler`.
Recorded log: `issues/open/ended-child-launches/ended-child-shell-evidence/implementation/check-verify-1794165188577-1197820.log`.

```text
7083:test:satellite-network       | (fail) assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler [61291.12ms]
7084:test:satellite-network       |   ^ this test timed out after 60000ms.
```

### V75 providers-maps-read

Receipt `issues/verify-runs.jsonl:L2045`, red `55bd4843-1dcd-43ec-a89f-b945f86b165f`.
Tree `5c6d477ef5dd4aa235facacb8e988199653ef63c`, SHA `82e4340bfb51ab1bc2cf63337d02cdfae7613d09`.
Green `e077cb7d-4eb2-4c98-b8b6-36ebca479e78` at 2026-11-09T00:24:21.359Z (L2046).
Check `verify`, exit 1. Intake identity: `(no test name)`.
Recorded log: `issues/open/fork-tool-boundary/providers-maps-read/implementation/check-verify-1794183522175-626700.log`.

```text
10435:framework:verify:rest-d      | test:remote-image                              | [FAIL] no network attempts during build: GET /; GET /
```
