# Design: font-check-private-browser

## Binding decisions, verbatim

Copied from chart `issues/chart/unnamed-verify-reds` and the two earlier records it carries. Each block is the fork's `## Taken` text as recorded.

### Signposts (forks/signposts.md), taken by the operator

Operator, 2026-11-09 (door pane t3k), verbatim: "1a | 2a | 3a | 4a | 5a - but you can spend money on tests if it's cheap | 7b | n1 what you recommend, I want to find those wins, do the tests | n2 yes, outside."

Operator, 2026-11-10 (door pane t3k), verbatim, answering the split round that asked question 6 and the reach conflict again: "1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed"

- 1: 1a. Remove a whole class of repeat failures first, then run time, then tokens.
- 2: 2a, confirmed 2026-11-10 as "this repo only". A finding that needs a change in akrogon is filed there as a seed (seed-issue) and is never charted in this session.
- 3: 3a. A fragile part may be replaced by a simpler one when its existing proofs still pass.
- 4: 4a. A guard goes with the part it guarded, and the leaf names what still catches the failure.
- 5: 5a with the operator's change: cheap paid tests are allowed, inside N1.
- 6: answered 2026-11-10 by split option 2b. A network still being built must be able to receive fixes. A live network stays as it is.
- 7: 7b. Every win found is charted.

Operator, 2026-11-11 (door pane t3k), verbatim, with the answer to round 2 of writer-checker-rule-source (its forks/transport.md): "Something to think about. Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?" Then, answering round 3 of that chart (its forks/check-reduction.md), question 1 option 1a: "1a | 2a | 3a | 4a | 5a"

- Direction for the rest of the session: a rule a chart touches must first earn its place under the operator's check-retirement decision of 2026-10-16 (issues/chart/agent-latitude/forks/check-retirement.md): a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.

How they bind this leaf: 1a ranks this repair (a repeat failure class). 3a allows replacing the fragile part when its existing proofs still pass. 4a lets a guard go only with the part it guarded. Every change to what a blocking check accepts is the operator's, so this leaf loosens no existing case. 2, 5, 6 and 7 do not apply: no akrogon change, no paid call and no network is touched.

### Flaky tests (issues/chart/verify-revisit/forks/cut-rules.md), A's picks under autopilot, 2026-10-24 (not operator words)

- Q5 5a: fix the cause or fold into a proven survivor; no quarantine, no reruns, no blanket timeout raise; explicit budgets allowed after the fixture shrinks (B3). Unnamed failures are classified per log in the flaky leaf. Leaf proof: mechanism removed, intact and broken cases give expected verdicts, aggregate verify green. The door reads the named tests across later merge runs as the chart outcome (C R4), not as a leaf criterion. Standing flaky reader moves to fork lanes-and-guard Q2 (C R5).

### Scope (forks/scope.md), A's pick under autopilot

A's pick under autopilot, 2026-11-11: `1a 2a 3a 4a 5a`. Not operator words.

Q2 — 2a. C1, C2, C3 and C4 become leaves.
- Reason: repeated evidence and a mechanism a log or the code shows. Signpost: class of repeat failures first.
- Rejected 2b: C5 and C7 have no proven cause, and C7 is four unrelated failures.
- Rejected 2c: C4 is a placed, independent teardown problem and the source of both `(unnamed)` entries on today's list.
- Binding: "leaf now" means a bounded outcome ready for planning, not a prescribed implementation. C1's leaf must attribute the `GET /` sender in a bounded local witness before a fix, keeps the planted-control proof effective, and does not ignore `GET /` without that attribution. No longer sleep for C3 and no larger default timeout for C4: each proves an intact and a broken witness with the faulty path gone. C5 and C7 stay recorded in Off route with test names and logs. The door reads them again in merge runs after C2 lands.

Correction by A under autopilot, 2026-11-11, to Q2. Not operator words. C1 is not a leaf of this chart. Reason: probe P3 (forks/repairs.md) attributed the `GET /` sender to `moshi-hook`, a user service outside this repo, and the only repo repair left changes what a blocking check accepts, which the operator decides. The proposal is carried to framework-check-review (forks/repairs.md Taken Q1). C2, C3 and C4 stay leaves. Q5's cut becomes one issue with three leaves.

Q5 — 5a. One issue, one leaf per cause.
- Reason: four different intact and broken witnesses and four different owning files. One leaf would make every cause wait for the least understood one.
- Rejected 5b.
- Binding: parallel where the plans keep separate write surfaces, never a mandatory schedule. A plan that changes a shared helper creates a real dependency. No shared naming wrapper or timeout helper as a prerequisite. Each leaf names its write surface and its intact and broken witness. A witness uses private resources and exercises the concurrency its mechanism needs (C2: overlapping browser lifetimes). Owning-suite evidence and the aggregate verify stay required, a standalone green witness is not enough.

Excluded here: scope Q1 and Q4 (failure names and deleted logs, owner: the akrogon report Tamdoma/akrogon#134, filed), scope Q3 (assemble parity, owner: the framework-check-review chart).

### Repairs (forks/repairs.md), A's pick under autopilot

A's pick under autopilot, 2026-11-11: `1a 2a 3b 4d`, as printed in the round. Not operator words. The final shape was checked once by B (slots/repairs-final-check-B.md), and its one finding is adopted under Q2.

Q2 — 2a. The font check and the Chrome version read use the existing private-browser helper.
- Reason: it removes the shared part instead of guarding it. Signposts: class of repeat failures first, and a fragile part may be replaced by a simpler one when its existing proofs still pass.
- Rejected 2b: a second owner for the same job.
- Binding: `assertSiteFonts` and `chromeVersion` take their browser from `launchIsolatedBrowser` and release it with `closeBrowser`. No unscoped `blepsis quit`, `launch` or `open_tab` stays in `capture-chain-evidence.ts`, error and finally paths included. The recorded Chrome version is the version of the binary the private launch used. The lighthouse-major mismatch refusal stays. Every font negative, the refresh refusal, `document.fonts.ready` and the platform-font evidence stay.
- Binding, witness: two font checks held overlapping by a barrier, once with both passing and once with the first refusing a font. The held one finishes its own check. Private runtime folders are gone after their owners finish. Broken witness (B F1, adopted): the cross-owner failure itself must be observed, by restoring shared ownership or by pointing the first owner's cleanup at the held owner. A particular unscoped call spelling is not required.
- Open for the plan: the expected binary when `CDP_BROWSER_BINARY` and `CHROME_PATH` differ.

Correction by A under autopilot, 2026-11-11, to Q2, after B's leaf review (slots/leaves-B.md L2). Not operator words. The open question "the expected binary when `CDP_BROWSER_BINARY` and `CHROME_PATH` differ" is closed: the font check and the version read take the helper's existing order, `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then playwright-core's Chromium. Stated consequence: on a machine without `CDP_BROWSER_BINARY` the font check moves from the desktop Chrome found on PATH to the pinned Chromium, and a later capture records that Chromium's version as `versions.chrome`. The committed manifest keeps its recorded value and the leaf re-records nothing. Reason: the accept and refuse rule of the font check does not change, the browser stops depending on what the machine has on PATH, and the existing font cases must still pass (signpost 3a). No reader compares `versions.chrome`.

Cut: one issue, three leaves, C2, C3 and C4, no dependency between them.

Consultant dissent: none standing. B's RR1 (authority for 1a) and RR2 (both Host forms) are adopted in Q1. B's F1 is adopted in Q2.

Excluded here: repairs Q1 (remote-image recorder, carried to framework-check-review for the operator), Q3 (owner: leaf `capture-observation-order`), Q4 (owner: leaf `kit-fixture-dispose`).

### Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- No auth, secret, model stage or outside call is involved. Everything runs on the local machine.
- Each test is the proof of one done-criterion. Criteria 1 and 2 are bug-fix proofs: each has a case that is red against the code before the leaf and green after. Criterion 1's deliberate break is shared ownership, not a particular command spelling.
- The cheapest sufficient test needs a real browser, because the fault is one process ending another's browser. Nothing smaller shows that. The tests use the repo's existing test runner and the existing helper. No runner, pool or fixture factory is built.
- A witness uses only private resources: its own runtime folders and its own ports. It never starts or stops a browser in the machine's default blepsis runtime.
- The existing font cases guard real past regressions and stay. No case is deleted.
- Criterion 6 is a statement about the code's shape and is judged by reading, together with criterion 2's red-before case.

## Leaf architecture

Owned surfaces:

- `.claude/workflow/scripts/capture-chain-evidence.ts`: `assertSiteFonts`, `chromeVersion`, and the `blepsis` wrapper as far as lifecycle calls go.
- `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts` and `chain-capture-refresh.test.ts`, and a new test file beside them if the overlap witness needs one. They run in `test:satellite-network` (`bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`), a member of `framework:verify:core`.

Literal interfaces:

- `launchIsolatedBrowser()` in `.claude/skills/_shared/libraries/page-measure.mjs` returns `{ runtimeDir, realDir, binaryPath, port, child }`. `closeBrowser(browser)` stops that browser and removes its runtime folder. Binary order inside the helper: `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then playwright-core's Chromium.
- `assertSiteFonts(input: { siteId, packageDir, pageUrls })` keeps its signature. Both test files import it directly, and `collectSiteEvidence` calls it.
- `chromeVersion()` is not exported. Its only caller is `main`, which stores the result as `versions.chrome`.
- Halt codes stay: a launch or navigation failure of the font check refuses with `CHAIN_FONT_REFUSED`, a version discovery failure with `CHAIN_VERSION_DISCOVERY`.
- `blepsisVersion` (`blepsis --version`) starts no browser and stays.

Charting observations (forks/repairs.md):

- P4: two browsers from the helper in one `node` process had different runtime folders and ports. Closing the first left the second answering. Each runtime folder was gone after its own close. Limit: run under `node` with both binary variables unset, not under `bun test`, and not through the font check.
- P6: the two test files pass at the base, 10 cases, 74 s.

State this leaf changes, and who relies on it:

- The font check no longer quits the machine's shared blepsis browser before and after its work.
  - `collectSiteEvidence` runs the Lighthouse, contrast and exiftool collectors after the font check. Open for the plan: whether any later step in `collectSiteEvidence` or `main` relied on the font check having quit the shared browser. If one did, the leaf gives that step its own browser the same way or reports it. It restores no unscoped quit.
- The browser binary now comes from the helper's order instead of what `blepsis launch` resolves.
  - Today blepsis's own `launch` picks `CDP_BROWSER_BINARY`, else the first Chrome-family browser on PATH. It does not read `CHROME_PATH`. On the charting machine that is Google Chrome 156.0.8078.79, and the committed manifest `fixture-network/homepage-chain/audit-evidence/manifest.json` records `versions.chrome: 156.0.8078.79`. (A,B)
  - Decision (repairs Taken Q2, correction of 2026-11-11): the font check and the version read take the helper's order, `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then playwright-core's Chromium. `main` sets `process.env.CHROME_PATH` to playwright-core's Chromium before `chromeVersion` runs, so a capture without `CDP_BROWSER_BINARY` records that Chromium's version. The move away from the desktop Chrome is intended. (A,B)
  - Consumers of `versions.chrome`: none compares it. The recording is bound by `versions.renderer_version`, `versions.lighthouse_version` and `versions.chromium_revision` in `chain-evidence.ts`, and the tests read `renderer`, `lighthouse`, `blepsis` and `chromium`. The committed manifest keeps its recorded value. This leaf re-records nothing. (A,B)
  - The existing font cases must pass in the helper's browser with their expectations unchanged. If one does not, the leaf reports it and changes no expectation. (A,B)
  - `assertLighthouseChromium` compares the Lighthouse user agent with `installedChromium().browserVersion`. It does not read `chromeVersion`. Unchanged.
- The page is opened inside the private browser instead of through `blepsis open_tab` on the shared one. Open for the plan: how the page is opened there (the helper's exports or Playwright on the helper's port). The font evidence itself (`renderedFontEvidence`, `document.fonts.ready`, the CDP `DOM` and `CSS` domains, platform fonts) is unchanged.

Witness shape (decision, from the fork):

- Overlap: two font checks whose browser lifetimes are held overlapping by a barrier the test controls, once with both accepting and once with the first refusing a font. The held check finishes its own work after the first has ended.
- Deliberate break for the overlap: the cross-owner failure itself is observed, by restoring shared ownership or by pointing the first owner's cleanup at the held owner. A restored unscoped quit alone is not accepted as the break, because it need not reach a private runtime.
- Bystander (criterion 2): a browser launched outside the check in the runtime the check's process uses. The test gives its process a private blepsis runtime so that "the runtime the process uses" is never the machine's default. Open for the plan: the exact way to scope the test process (the helper passes the runtime through `BLEPSIS_RUNTIME_DIR`).

Exclusions and their owners:

- `run-formspark-build-wiring-proof.ts` (unscoped `blepsis launch`, outside the verify suite): recorded in the chart's Off route, no owner yet.
- The storefront evidence cases that flaked beside the font gate: recorded in the chart's Off route, read again by the chart door after this leaf lands.
- No shared naming or timeout helper is added.
