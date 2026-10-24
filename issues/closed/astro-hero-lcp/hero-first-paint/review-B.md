# Review B: hero-first-paint

Date: 2026-10-21
Phase: check.review (initial, blind)
Base: `042d4644d18e1485bea39b754d75b208285eb58c`
Reviewed head: `e19488d1c9e86136741e5b2ade7972d58581249c`
Verdict: **fix**

## Fixes

### F1: The homepage is replaced with a 404 and falsely passes

Location: `.claude/skills/dev-build-astro/scripts/verify-first-paint.js:231-234`, with unchecked navigation responses at lines 256 and 262.

Real source: Astro emits `dist/index.html` for the homepage, including the committed fixture site's `src/pages/index.astro`. `routeFor()` maps it to `/`, but `serveDist()` explicitly returns 404 for that path. Both passes inspect the server's `Not found` body instead of the homepage. The sentinel still exists and the route is counted as probed, so a homepage with a hidden hero reports success.

Live reproduction: use the existing `createFixtureRoot` helper on `test/hero-first-paint`, copy the existing `hidden-reveal.astro` unchanged over `src/pages/index.astro`, and run `bunx astro build`. Keep only `index.html` and `hidden-reveal.html` plus assets/build provenance. Invoke the production gate with the fixture project and `--dist-root`. It reports findings only for `/hidden-reveal` at both viewports. Remove `hidden-reveal.html` and invoke the same gate again. Actual output:

```text
Root + named route exit: 1
FIRST_PAINT_HIDDEN:/hidden-reveal:412x823:BODY > H1.reveal:opacity:0 rule on BODY > H1.reveal
FIRST_PAINT_HIDDEN:/hidden-reveal:1440x900:BODY > H1.reveal:opacity:0 rule on BODY > H1.reveal
Hidden homepage only exit: 0
first-paint: ok (1 routes x 2 viewports)
```

Hits: brief What/3 (every built HTML route), criterion 2's reveal case, and the gate's documented every-route contract in `subroutines/phases/post-build-gate.md`. Serve the actual root document and ensure a navigation failure cannot become a clean result. Add a homepage regression using the same hidden-content case.

Evidence: `check review-b-root-route: 0 implementation/check-review-b-root-route-1792613643641-1132793.log` (the diagnostic command completed successfully; the child gate's incorrect exit 0 is printed). Log read back with `akrogon log`. Fresh fixture and temporary diagnostic script were removed in finally blocks.

### F2: The masked headline example still teaches an invisible first viewport

Location: `.claude/skills/design-create-mockup/libraries/motion-reference.md:89-107`.

Real source: a mockup builder follows the owned "Masked line reveal" example, which renders a headline span with `transform: translateY(115%)` inside `overflow: hidden`. The full line starts outside its wrapper's clipping area. The new first-viewport note explicitly says "the mask hides the line" and never restricts this example to below-fold content. Opacity 1 does not make clipped text visible.

Consequence today: the guidance still directs a builder to hide a hero headline at first paint. Brief criterion 8 requires these sections to show no hidden-start example for first-viewport content. Plan D7 also requires hidden-start examples to be marked below-fold only. Restrict the masked hidden-start example to below-fold content and make its hero guidance preserve visible text from the start.

The new doc test only checks for absent `opacity: 0` and present phrases. Its green result does not establish this criterion. Assess the actual example's behavior rather than adding more exact prose assertions.

Evidence: `check review-b-proof-audit: 0 implementation/check-review-b-proof-audit-1792613647811-1134195.log`, read back with `akrogon log`, includes the numbered example and new note. The unchanged behavior owner `libraries/performance-checklist.md` Rules 2 and 5 was read alongside this guidance.

### F3: Required browser proof artifacts and deliberate-break evidence are missing

Location: `.claude/skills/dev-build-astro/test/hero-first-paint/run.js`, gate contexts in `scripts/verify-first-paint.js`, and `implementation/report.md` Commands and results.

Actual proof source: the recorded criteria 2–6 run (`check-sb-hero-first-paint-1792613478068-1091962.log`) prints 16 passing cases but no browser trace paths. The runner never starts tracing, and the production gate's contexts never start or save traces. The report names no traces for these acceptance proofs. This differs from the motion runtime proof, whose log does name a trace directory.

The report and kept proof logs also provide no deliberate-break run demonstrating that an implemented gate defect turns its test red. The planning run failed because the whole gate file was absent. That establishes missing behavior before implementation, but does not establish the required deliberate-break check of the new behavior.

Hits: design Standing design explicitly requires browser acceptance proofs with tracing enabled, video disabled, retained artifacts named in the report, and one deliberate break turning the new behavior's test red. These are missing verification evidence, not speculative extra test cases. Retain the required gate browser traces and record their paths, and supply the deliberate-break result followed by the restored green proof. Keep the ordinary production gate free of mandatory trace retention as the design permits.

Evidence: the gate suite log was read with `akrogon log`; `review-b-proof-audit` records the absence of trace/break evidence in the runner and report. No additional browser proof runner or external grant is needed to fix this evidence gap.

## Verification and scope

- Read brief, design, complete plan, implementation report, skill references, changed code/tests, affected browser policy docs, motion guidance and LCP contract. Debate is off, so no positions-B or rebuttal-B exists. No peer review was read or consulted.
- No `AREA.md` or lesson removal is in this diff. No new reusable Nit is held. No operator actions are required.
- Current head matches the implementation report. Worktree was clean before review. No product or test files were edited, and no commits were made.
- Existing planned proof logs were read back: `check sb-motion-astro: 0 implementation/check-sb-motion-astro-1792612473875-1052985.log`, `check sb-hero-first-paint: 0 implementation/check-sb-hero-first-paint-1792613478068-1091962.log`, `check browser-policy: 0 implementation/check-browser-policy-1792613491475-1102716.log`, and `check motion-reference: 0 implementation/check-motion-reference-1792613493403-1103958.log`.
- The motion proof runs after its last dependent edit at `821bcbe43`; the later `e19488d1c` only changes the gate fixture config and scroll-IO page. The gate proof runs after those edits. No planned runner was skipped, filtered or disabled. No proof-command correction was claimed. The separate doc proof is the owner the plan's planned-tests section names.
- Reused the same-head green `akrogon verify` receipt and read its kept `check cheap: 0 implementation/check-cheap-1792613529110-1104709.log`. No code change or missing required check result justified rerunning the full check set. `merge_checks` was not run.
- Before the additional dependency-using proof: `check review-b-setup: 0 implementation/check-review-b-setup-1792613611188-1132243.log` ran the configured setup under the install lock. The focused diagnostic used the real Astro build and the production gate. It did not rely on a standalone handcrafted HTML input.
- The policy exception contains surface, reason, return path and review date. Its live scanner output names the exception and its documentation. The gate registration and hook arguments/timeout wiring match the contract. Gate coverage exclusions from design Q2 were preserved rather than reopened.
- Ancillary evidence: `check review-b-inventory: 0 implementation/check-review-b-inventory-1792613589623-1131577.log` and `check review-b-diff: 0 implementation/check-review-b-diff-1792613598823-1131838.log`, both read back with `akrogon log`.

All log paths above are relative to this leaf's authoritative folder.

## Test-Change trailers

Reviewed trailers in base..HEAD against the brief and actual fixture inputs. Paths below are relative to `.claude/`.

| Commit | Trailer path | Source and judgment |
|---|---|---|
| `68f2db37c` | `hooks/tests/default-browser-policy.test.ts` | Criterion 7: additive exception and unapproved-code cases; existing assertions remain. Accepted. |
| `68f2db37c` | `skills/dev-build-astro/kit/fixtures/motion-runtime/init-failure.html` | Criterion 1 changes which elements reach `observe()`. Moving targets below the fold preserves the actual sabotage path. Accepted. |
| `68f2db37c` | `skills/dev-build-astro/kit/fixtures/motion-runtime/stagger.html` | Criterion 1 deliberately exempts on-screen content; below-fold targets preserve the existing armed-delay assertion. Accepted. |
| `68f2db37c` | `skills/dev-build-astro/scripts/motion-runtime-fixtures.js` | New skill-scoped criterion-1 proof and loud missing-fixture error. Accepted; this script is outside the segment-based test-file rule but was explicitly identified as test surface. |
| `821bcbe43` | `skills/dev-build-astro/kit/fixtures/motion-runtime/first-paint.html` | Criterion 1's required scroll needs document room to cross the existing observer root margin. Accepted. |
| `821bcbe43` | `skills/dev-build-astro/scripts/motion-runtime-fixtures.js` | Existing CSS opacity transition and observer root margin justify waiting for opacity 0 and centering the target. No expected result is weakened. Accepted. |
| `e19488d1c` | `skills/dev-build-astro/test/hero-first-paint/site/astro.config.mjs` | Emitted file routes agree with the runner's fixture subset representation. Accepted; F1 independently exposes its homepage blind spot. |
| `e19488d1c` | `skills/dev-build-astro/test/hero-first-paint/site/src/pages/hidden-scroll-io.astro` | Criterion 2 requires first-viewport content revealed only by a quarter scroll. Actual previous geometry could not supply that scenario; the new position/root margin/scroll room does. Accepted. |

The existing test-file path rule was read from akrogon's `src/test-files.ts`. New files need no trailer. No existing regression assertion was removed.


## check.repair — 2026-10-21

Start head: `e19488d1c9e86136741e5b2ade7972d58581249c`.
Repaired head: `42ced3328507dd462a6deaf47452560ef0a4529a`.
Both initial reviews were read. A F1 and B F1 describe the same homepage defect. No locked decision, test expectation, live action or proof command was changed.

### F1 repaired (both reviews)

- Reproduction commit: `035354c4e`. The only test B added uses the existing built hidden-reveal route as `index.html` in a fixture subset and requires findings for `/` at both viewports. The commit's `Test-Change` trailer cites both reviews and the actual Astro homepage source. This is the required regression for a proven product bug, rather than an independent missing-case handoff.
- Fix commit: `35d5eaabe`. Removed the root-path rejection so the existing resolver serves `dist/index.html`. Both browser passes now use `loadRoute`, which rejects an unsuccessful HTTP response with URL and status instead of reading its error document as site content.
- Before the fix, `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792613850685-1159838.log` showed only `gate case hidden-index` failing: child exit 0, `first-paint: ok (1 routes x 2 viewports)`. All original gate cases passed.
- After the fix, `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792613906106-1168414.log` passed the new homepage case and every original case. This is the exact planned `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` proof, including the pre-existing cases B did not write. The run used the final gate/test inputs; the later docs commit changed no gate input.
- Searched `serveDist`, `resolveFile` and both navigation paths. One shared server resolves every route, and both passes now share the HTTP-success requirement. Evidence: `check repair-b-f1-callers: 0 implementation/check-repair-b-f1-callers-1792613821664-1161874.log`.

### F2 repaired

- Docs commit: `42ced3328`. The masked-line example now starts with "For below-fold content only". Hero guidance now requires transform-only motion with opacity 1 outside clipping wrappers, keeping every line visible from the start.
- Before: the first-viewport note said "the mask hides the line, not a fade" and the example had no below-fold restriction. After: the hidden-start example is explicitly excluded from hero use. The CSS example remains available for below-fold content.
- Before/after evidence: `check repair-b-f2-diff: 0 implementation/check-repair-b-f2-diff-1792613872600-1169537.log`.
- Planned doc proof: `check repair-b-f2-proof: 0 implementation/check-repair-b-f2-proof-1792613833540-1165597.log` (2 passing tests). Manual inspection confirms the scope correction; no wording assertion or existing expectation was changed.

### Verification

- `check repair-b-setup: 0 implementation/check-repair-b-setup-1792613802538-1159057.log` ran configured setup under the install lock before dependency-using proofs.
- Criterion 7 rerun because the policy scan consumes the changed gate: `check repair-b-policy-proof: 0 implementation/check-repair-b-policy-proof-1792613879105-1170024.log` (14 passing tests, sanctioned exception still reported).
- Criterion 1's observer/styles/runtime fixtures and dependencies are unchanged. Its earlier green proof remains applicable. Criteria 2–6 and 8 were rerun as listed above.
- `akrogon verify` on committed head `42ced3328507dd462a6deaf47452560ef0a4529a`: green. Printed receipt: `verify cheap: 0 implementation/check-cheap-1792613912753-1170770.log`. No merge checks ran.
- `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792613902176-1174143.log`: clean worktree, three changed files, no whitespace errors. Every cited proof/diff log was read back with `akrogon log`. The only red run was the deliberate pre-fix product reproduction, so unrelated-failure retries do not apply.
- No operator actions, new grants, external fixtures or temporary helper scripts were needed. Existing fixture cleanup removes the test work roots. No reusable Nit is held by B. A's N3 is covered by the homepage regression; A's N1/N2 remain nonblocking observations.

### Handed to A

- B F3: criteria 2–6 browser acceptance proof via existing `test/hero-first-paint/run.js`, production gate contexts and Playwright `context.tracing` API lacks retained trace captures and a deliberate-break recording followed by a restored green run. The skill assigns missing cases/captures/recordings available through existing tools to A. Preserve trace artifacts and name their paths plus the break/restore command results in `implementation/report.md`. This is missing evidence, not missing proof machinery, a product defect or an operator action.

Next requested phase: `check.fix`, with F1/F2 repaired and F3 still open.


## check.review re-check — 2026-10-21

Verdict: **ready**.
Prior reviewed base: `042d4644d18e1485bea39b754d75b208285eb58c`.
Prior reviewed head: `e19488d1c9e86136741e5b2ade7972d58581249c`.
Handed-off base: `042d4644d18e1485bea39b754d75b208285eb58c`.
Reviewed head: `9c6f4c1663b3801d476ed5f067a2b74b42b5f291`.

Scope: only repair commits since the initial reviewed head. The report records a no-op refresh. B independently ran `git range-diff 042d4644d18e1485bea39b754d75b208285eb58c..e19488d1c 042d4644d18e1485bea39b754d75b208285eb58c..HEAD`: all six original commits are unchanged, followed by six repair commits. No main commits or conflict resolutions entered the repair. Evidence: `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792614205564-1221024.log`, read back with `akrogon log`.

### Findings resolved

- F1: confirmed the root-path rejection is gone and both passes use the HTTP-success boundary. The homepage regression and all pre-existing acceptance cases pass on the final head.
- F2: confirmed the masked hidden-start example explicitly applies only below the fold and the first-viewport guidance keeps text visible outside clipping wrappers. No subsequent repair changed this text.
- F3: confirmed optional trace capture in both gate contexts, the proof runner's retained-directory override, and the deliberate-break/restored-green evidence. Read `check repair-a-f3-break: 1 implementation/check-repair-a-f3-break-1792614041805-1187331.log`: removing the scroll read makes the required hidden-scroll-io case falsely pass and its test fail, while other cases stay green. Read `check repair-a-f3-green: 0 implementation/check-repair-a-f3-green-1792614086838-1192312.log` and `check repair-a-f3-traced: 0 implementation/check-repair-a-f3-traced-1792614147888-1205255.log`. These close the missing deliberate-break evidence.

The first retained trace set predates the final trace-name edit, as its leading-hyphen filenames and commit chronology show. B supplied the missing current-head proof rather than accepting that older run as proof of the edited input:

```text
akrogon run-check --name recheck-b-current-proof -- env FIRST_PAINT_TRACE_DIR=/home/ivan/Work/infra/tamdoma/framework/issues/open/astro-hero-lcp/hero-first-paint/implementation/first-paint-traces-recheck-b node .claude/skills/dev-build-astro/test/hero-first-paint/run.js
```

Result: `check recheck-b-current-proof: 0 implementation/check-recheck-b-current-proof-1792614290107-1223987.log`. Every case passes, including hidden-index, all five hidden-content cases, healthy content, external-request containment, sentinels, dependency/browser errors, dist errors and registration. No test, helper or fixture changed during or after this run. Setup ran first under the configured install lock: `check recheck-b-setup: 0 implementation/check-recheck-b-setup-1792614247459-1223925.log`.

Current retained artifacts: `implementation/first-paint-traces-recheck-b/`. `check recheck-b-current-artifacts: 0 implementation/check-recheck-b-current-artifacts-1792614311964-1236700.log` validates all 35 ZIP archives, Chromium identity, recorded frame snapshots, no video entries and corrected filenames. The sentinel cases intentionally stop before all four passes. These archives are retained evidence, not cleanup leftovers. The test's existing fixture helper disposed its build roots. No temporary diagnostic script was created.

### Repair trailers and verification

New `Test-Change` trailers all name `.claude/skills/dev-build-astro/test/hero-first-paint/run.js`:

| Commit | Cited source and judgment |
|---|---|
| `035354c4e` | Both reviews' proven F1 homepage failure. Additive regression with a recorded red result, accepted. |
| `abc831613` | B F3 and standing design's trace requirement. Adds capture without changing assertions or skipping cases, accepted. |
| `f46fc1f8e` | B F3 requires retained artifacts beyond the ephemeral run directory. Override preserves the same proof and assertions, accepted. |

The earlier trailer judgments remain unchanged. No expectation correction, proof-command correction or disabled runner was introduced. The trace-directory environment value changes artifact retention only; test invocation and coverage stay the planned proof. No documented product behavior changed beyond the already-reviewed F1/F2 corrections. No AREA.md, lesson removal, new live action or operator action is involved.

Read the final-head configured-check log: `verify cheap: 0 implementation/check-cheap-1792614184617-1214474.log`; A's `akrogon verify` receipt is green on `9c6f4c166`. B reused this same-head receipt instead of repeating the full check set. Criteria 1 and 8 retain their earlier valid proofs because their inputs were unchanged by A's trace repair. No merge checks ran.

Additional kept evidence: `check recheck-b-chronology: 0 implementation/check-recheck-b-chronology-1792614219495-1221573.log`. All cited proof/artifact/diff logs were read back with `akrogon log`. Worktree remains clean. No new Fix or reusable Nit is held, so no lesson write is required.

All F1–F3 findings are resolved. Requested destination: merge.


## Merge ending — 2026-10-21

Attempt: `c09a384f-a8be-4f3d-af17-f8745dee067b`.
Wake: `red`, rejected verify run `2d7d0955-a522-41da-b306-63887da9e248`.
Rebase target/base: `6189a4dfa484969ac95b6e3608d624d62b6970f8`.
Rejected/tested head: `eb232f26d4e3d18e9460499a2fda996708cc8d47`.
Prior reviewed base/head: `042d4644d18e1485bea39b754d75b208285eb58c` / `9c6f4c1663b3801d476ed5f067a2b74b42b5f291`.

The command applied the rebase. B confirmed the live head matches the recorded top and the worktree is clean. Independent range-diff shows all twelve leaf commits unchanged apart from their rebased identities. B neither fetched nor rebased nor committed.

The land command ran `akrogon verify --attempt c09a384f-a8be-4f3d-af17-f8745dee067b`. Its failing configured merge check, exactly as invoked, is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'
```

Kept red log: `implementation/check-verify-1792615074050-1582429.log`, read back with `akrogon log`, including the failing assertion, test summary and runner ending. It reports:

```text
(fail) gate-route-binding build-verify recording > enabled route-bound gates ran exactly once each, in list order
- Expected: scripts/verify-first-paint.js
+ Received: missing from recorded invocations
4511 pass, 1 fail
[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443
remote-image: 1 assertion(s) failed
error: script "framework:verify:core" exited with code 1
error: script "framework:verify" exited with code 1
```

### M1: historical gate-list expectation needs A's correction

Source: `.claude/hooks/tests/gate-route-binding-replay.test.ts:130-149` extracts invoked scripts from the committed historical build-verify transcript and compares them against today's enabled registry. This leaf adds `scripts/verify-first-paint.js` to that registry, so the replay necessarily lacks the new expected entry. The existing test already distinguishes five gates enabled after its recording, but this leaf's gate is absent from that historical treatment. The failure is caused by the leaf's real registration change, not a flaky test or an unconnected baseline failure.

The merge skill forbids B from correcting a test expectation. A must repair the historical-recording comparison or supply a valid refreshed recording while preserving proof of the current route-bound gate set. B did not weaken the assertion, alter the recording, or launch a paid model run. The merge command's red result is sufficient to route this deterministic, leaf-caused failure directly to check.fix; repeating the unchanged full run or using known-red would not clear it.

### M2: remote-image failure also remains open

In the same configured merge check, `test:remote-image` (`node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`) reports a build-time CONNECT to `cdn.shopify.com:443`. The relevant assertion is `.claude/skills/dev-build-astro/test/remote-image/run.js:92-96`; its real fixture uses that Shopify URL. None of this test, its fixture, or its OptimizedImage implementation is in the leaf diff. This appears unrelated to the leaf. It is recorded separately without changing it or declaring it known-red. Because the same full verify command also has the deterministic leaf-caused M1, its unchanged retry/known-red path cannot make this merge green now. After correcting M1, A must rerun the rejected command with its arguments and record the result, applying the unrelated-failure retry/base comparison rule if M2 persists.

Evidence for scope and ancestry: `check merge-b-cause: 0 implementation/check-merge-b-cause-1792615110993-1765523.log`. The initial `check merge-b-inspect: 2 implementation/check-merge-b-inspect-1792615099689-1764930.log` successfully printed clean status, head and range-diff, then its receipt-file search failed because no `implementation/*json` exists; this was a diagnostic search error, not another product/check failure. Both logs were read back with `akrogon log`.

The hero gate suite itself completed successfully in the rejected full run. No product repair, test correction, push or merged call was made. No operator-only action was identified. Requested phase: `check.fix`, using this same attempt ID. A's handoff must retain the rejected base/head, command and failure above and supply its corrected rerun evidence.


## check.review re-check #2 — 2026-10-21

Verdict: **ready**.
Prior reviewed/rejected merge head: `eb232f26d4e3d18e9460499a2fda996708cc8d47`.
Base for both rejected and repaired heads: `6189a4dfa484969ac95b6e3608d624d62b6970f8`.
Reviewed head: `c57a7135083336a0801c24c9d4784b8f566b16d9`.

Scope: one repair commit, `c57a71350`, changing only the historical gate-route-binding replay expectation and its explanation. Independent range-diff shows all twelve previously reviewed rebased commits unchanged, followed by this one addition. No refresh changed the base. Evidence: `check recheck-b-m1-diff: 0 implementation/check-recheck-b-m1-diff-1792615577405-2116081.log`, read back with `akrogon log`.

### M1 resolved

The committed recording predates the new first-paint registry entry. Adding that script to the existing post-recording exclusion set corrects the false historical expectation without editing the transcript or weakening the current registry's runtime coverage. The independent `gate-route-binding-live-list.test.ts` reads the actual registry and checks every enabled script runs once in order on default, build-verify and page-assembly-finalize. The current hero gate suite still exercises the real script.

The repair commit's `Test-Change: .claude/hooks/tests/gate-route-binding-replay.test.ts` trailer cites merge B M1 and the historical recording's real provenance. Accepted under the rule permitting correction of outdated expectations with a real source. This is a test-expectation repair, not a product repair or proof-command correction. No paid model recording was fabricated or refreshed.

Read `check repair-a-m1: 0 implementation/check-repair-a-m1-1792615199839-1781575.log`: all five replay tests pass. The rejected full check already supplies the fail-before evidence for this exact assertion.

### M2 correction: expected negative control, not a failing test

The earlier merge entry and B's initial commentary in this pass misclassified the remote-image `[FAIL]` output. Reading `test/remote-image/proxy-control.js` establishes its source: it injects a deliberate build-time fetch, runs the real proof, asserts that child exits 1, then reports `remote-image proxy control: attempted fetch rejected`. The test subsequently runs the unmodified fixture, whose no-network assertion passes. The outer check exits zero. Interleaved stdout/stderr placed the expected child failure far from its control marker in the full log.

B independently reran the unchanged package command `bun run test:remote-image` on the reviewed head. Result: `check recheck-b-m2-retry: 0 implementation/check-recheck-b-m2-retry-1792615624047-2117595.log`. Read-back confirms the control marker, `[PASS] no network attempts during build`, and `remote-image: all assertions passed`, alongside the intentionally rejected child fetch. This is a passing negative-control test, not an inconsistent test, known-red case, or unresolved product defect. The earlier M2 failure classification is withdrawn.

Setup preceded this dependency-using proof under the configured install lock: `check recheck-b-m2-setup: 0 implementation/check-recheck-b-m2-setup-1792615621840-2117506.log`. Existing fixture/helper cleanup removed its temporary roots. No outside live-image request or paid action was requested.

### Rejected-run recovery evidence

The implementation report identifies rejected verify run `2d7d0955-a522-41da-b306-63887da9e248`, its base/head, and its kept failing log `implementation/check-verify-1792615074050-1582429.log`, referencing the recorded merge command above. Its actual blocking failure is the M1 replay assertion. The earlier shell-quoting transcription in this review's merge-command block has been corrected without changing the invoked command.

The same configured merge-check command and arguments were rerun at base `6189a4dfa484969ac95b6e3608d624d62b6970f8`, repaired head `c57a7135083336a0801c24c9d4784b8f566b16d9`: `check verify: 0 implementation/check-verify-1792615519657-1789468.log`. B read that log through `akrogon log`: all five replay tests pass inside hooks:selftest (4512 tests, zero failing), the live-list tests execute, the healthy remote-image no-network proof passes, and all hero gate cases pass. The apparent remote-image failure is the expected control described above. The full runner completes successfully.

Configured check receipt: A's `akrogon verify` is green on `c57a71350`, `verify cheap: 0 implementation/check-cheap-1792615558710-2109578.log`; B read its retained log. No test/helper/fixture changed after these proofs. The repair changes no planned proof command, runner configuration, product file, documentation or AREA.md. No documented product behavior changed. F1–F3 remain resolved.

No new Fix or reusable Nit is held. No operator action is open. No code was changed or committed during this review. Requested destination: merge.
