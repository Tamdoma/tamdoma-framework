# Review B: storefront-capture

Verdict: **fix**. Initial blind review, 2026-10-16.
Base: `723d146d8d84d96d76e7ffd3033e2d49cb023787`.
Reviewed head: `d82a328e3a5b8c9698e88061444efd546728a3c4`.

## Findings

### F1 — Fix: secondary-control evidence discards the actual hit

Location: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:514-518`.

Source: the leaf's required real-Chrome `/cards` fixture, sibling Add to basket on `/products/delta`. The photo and title use `pointOf`, but `other_controls` writes the queried control's tag and only the hit's owning anchor. It discards the point, actual topmost element, and obstruction. Consequently `tag: "button", owning_anchor: null` does not establish that the button was hit: an unrelated non-anchor covering it produces the same fields. The review consumer cannot verify that both actions stay independent.

Live 360x800 probe of the unchanged fixture returned `other_controls:[{tag:"button",label:"Add to basket",owning_anchor:null}]`. A separate direct hit returned `topmost:"BUTTON"`, information missing from the capture output.

Criterion 4 explicitly requires recording the button at its own point. Record the actual point/hit and obstruction for secondary controls, and assert that the fixture button receives its hit. The current test checks only that a labelled control exists, so its green result does not prove this outcome.

Evidence: `check b-card-boundary: 0 implementation/check-b-card-boundary-1792170730948-418149.log` (read back with `akrogon log`).

### F2 — Fix: bounded remote renditions are flagged as unbounded

Location: `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:348-361`.

Real source: the existing production template `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro:108-147` builds a Shopify `src` with `width=800`, width-described `srcset`, explicit width/height, and optional sizes. The performance-checklist remote example directs builds to that template. The scanner skips its width-described candidates but unconditionally flags its fallback `img.src`. No boundedness decision is made for that URL.

A real-Chrome probe using representative output traced directly from this template (lazy, temporarily attached far below the viewport, then removed) returned:
`{url:"https://cdn.shopify.com/shop/files/product.jpg?v=1&width=800",element:"img",attr:"src",reason:"no-size-bound"}`.

Today every such correctly bounded Shopify image sends false evidence to image review. This violates the brief's “requests no bounded size” flag contract and plan D6. Determine boundedness before emitting the flag, including the existing documented Shopify rendition request. Add a boundary regression for that real producer while retaining the unbounded fixture flag.

Evidence: `check b-bounded-image: 0 implementation/check-b-bounded-image-1792170784883-422499.log` (read back with `akrogon log`). No source or fixture files changed; temporary DOM and browser were disposed.

### F3 — Fix: criterion 8 has no measured capture baseline

Location: `.claude/skills/_shared/libraries/page-measure.mjs:703-743`; `implementation/report.md`, criterion 8 table.

Criterion 8 requires capture time per route with and without the new measurements on the same host. The report substitutes `core_ms` and `core_ms + evidence_ms` from a single enabled run. The timer starts after navigation/viewport setup and ends before the JS-disabled reload; it also excludes the second-tab extras and route output. Subtracting callback duration does not measure a capture with those callbacks absent, particularly when consent dismissal or card scrolling changes subsequent work.

Consequence: the reported per-route times and added percentages describe part of one run, not the required with/without capture comparison. Plan D8's interpretation does not satisfy the brief's outcome. Keep useful probe timings if desired, but record actual per-route capture durations for enabled and baseline runs on this host, with reproducible commands and kept evidence. No new public option is needed merely to record this proof.

The timing test checks only numeric nonnegative fields, so it cannot catch this missing outcome. This is a criterion-8 proof gap, not an imposed performance cap.

## Verification and scope

Read the brief, locked design, plan, implementation report, skill/ponytail guidance, reference index, affected capture documentation, consent contract, code diff, fixture pages, and criteria tests. Debate is off, so positions/rebuttal artifacts are absent as expected. No peer review was read.

The implementation's final suite log was read back: `check sc-evidence-final: 0 implementation/check-sc-evidence-final-1792170449692-274934.log`, 8 pass / 0 fail, 131 assertions. The required cheap-check log was read back: `check cheap: 0 implementation/check-cheap-1792170496439-386433.log`. No files changed between that tested implementation head `962f0c0e08e437cc1d6125deae2370d8c2d7e8e8` and the reviewed head, so those results remain current. No full-suite rerun was needed. The focused probes above address gaps those tests miss.

Scope and source inspection: `check b-review-diff: 0 implementation/check-b-review-diff-1792170677381-415488.log` and `check b-review-final-scope: 0 implementation/check-b-review-final-scope-1792170798487-423564.log`. Worktree clean. No AREA.md changes or lesson removals in the diff. The changed finished-site-review page documents the additional measured fields. No other documented behavior changes were found.

## Test-Change trailers

Inspected against the path rule in the installed akrogon repository's `src/test-files.ts`.

- `de1ef428c`: `.claude/skills/test-verify/test/storefront-evidence.test.ts` — lookup by unique link instead of semantic variant. Accepted: brief criterion 4 and design require structural card evidence, not semantic variant identifiers. Assertions still cover the named card cases.
- `14bca0d66`: same test path — request-host assertion accepts the listener port. Accepted against cited real `sc-evidence` output: host:port is the actual contract; requiring loopback still checks the fixture's no-outside-request outcome.
- `269818ea8` and `d82a328e3`: trailer-only fixture citations, all referring to additions in `d49773b37`. They cover these paths beneath `.claude/skills/test-verify/kit/fixtures/storefront-capture/`: `dist/.build-origin.json`, `dist/assets/card.png`, `dist/assets/gallery-320w.png`, `dist/assets/gallery-640w.png`, `dist/assets/gallery-960w.png`, `dist/assets/hero-1600.png`, `dist/assets/lazy-below.png`, `dist/cards.html`, `dist/product-consent.html`, `dist/product-low-buy.html`, `dist/product-overlay.html`, `dist/product-sticky.html`, `dist/product.html`, `dist/throwing.html`, and `project/.build-published.json`. Accepted as new criterion fixtures, not changes to prior expectations. Repeated citations do not change files or weaken tests.

## Operator actions

None.

## Nits

None retained.

## 2026-10-16 check.repair

Start head: `d82a328e3a5b8c9698e88061444efd546728a3c4`.
Repair head: `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`.
Both initial reviews were read. References below use A/Fn and B/Fn to distinguish the reviews' overlapping finding numbers.

### Repairs

| Finding | Test commit | Fix commit | Result |
|---|---|---|---|
| B/F1, secondary-control hit evidence | `21a97f4fd` | `707935e04` | Reuse the existing `pointOf` measurement for secondary controls, preserving point, topmost hit, owning anchor, obstruction and pointer. |
| A/F2 + B/F2, bounded image flags | `7d0b7f9c0` | `99b916824` | Do not flag a width-srcset fallback; recognize the existing OptimizedImage template's documented Shopify width requests. Unbounded source flags remain. |
| A/F3, stale visit comments | none, documentation correction | `252f868c5` | Module comments now distinguish screenshot-visit storefront evidence from the second-tab action inventory and section surfaces. |
| A/F4, multiple prices per text node | `5138a95cd` | `e5aa8622e` | Iterate all currency matches while retaining the existing deduplication and source tagging. |
| A/F1, consent click failure | `c3f947ea8` | `a121eee1d` | Catch only the consent click operation's failure, preserve its full error and attempted selector, keep dismissed measurement null, and continue the route with incomplete consent evidence. |

Each behavior fix has one real-CLI regression, committed red before its separate fix. No existing criterion expectation or fixture was changed. The fixture variants are created under the system temporary directory and removed in `finally`; the CLI closes each browser/server. No new live action or credential was required.

### Red/green evidence

All cited logs were read back with `akrogon log`. Commands below use `bun test` on `./.claude/skills/test-verify/test/storefront-capture-repairs.test.ts` through `akrogon run-check`.

- B/F1: `--timeout 60000 -t 'secondary card controls'`: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792170973297-435596.log`, then `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792170988763-438569.log`. Red: point absent. Green: actual button point/hit, null owning anchor and obstruction.
- A/F2 + B/F2: `--timeout 60000 -t 'bounded remote renditions'`: `check repair-f2-red: 1 implementation/check-repair-f2-red-1792171023975-442312.log`, then `check repair-f2-green: 0 implementation/check-repair-f2-green-1792171043945-445164.log`. Red: two bounded URLs falsely flagged. Green: only the existing unbounded fixture URL remains.
- A/F4: `--timeout 60000 -t 'single sale-price'`: `check repair-a-f4-red: 1 implementation/check-repair-a-f4-red-1792171069063-448590.log`, then `check repair-a-f4-green: 0 implementation/check-repair-a-f4-green-1792171089540-451938.log`. Red: current sale price missing. Green: old and current prices both recorded with their sources.
- A/F1: `--timeout 240000 -t 'consent control detached'`: `check repair-a-f1-red: 1 implementation/check-repair-a-f1-red-1792171099399-454448.log`, then `check repair-a-f1-green: 0 implementation/check-repair-a-f1-green-1792171134979-456571.log`. The fixture queues removal of the identified control between the in-page detection and the real browser click. Red: CLI exits 1 with action_failed. Green: CLI exits 0, error is recorded, first_visit remains complete, dismissed is null, images complete.
- A/F3 before/after comment diff: `check repair-a-f3-doc: 0 implementation/check-repair-a-f3-doc-1792171048731-447902.log`. Removed claim: “capturePage cannot take extra evals.” Replacement identifies which groups use the second tab.
- Setup: `check repair-setup: 0 implementation/check-repair-setup-1792170946934-434626.log`, configured frozen install under the shared install lock.
- Final repair diff/cleanliness: `check repair-diff: 0 implementation/check-repair-diff-1792171149170-462390.log`. Only capture implementation/comments and the new regression file changed. No design or planned-test edits.

### Final verification on the repair head

All logs below were read back with `akrogon log`.

| Command | Result | Kept evidence |
|---|---|---|
| `akrogon run-check --name repair-regressions -- bun test --timeout 240000 ./.claude/skills/test-verify/test/storefront-capture-repairs.test.ts` | 4 pass, 0 fail | `check repair-regressions: 0 implementation/check-repair-regressions-1792171177692-462391.log` |
| `akrogon run-check --name repair-criteria -- bun test --timeout 600000 ./.claude/skills/test-verify/test/storefront-evidence.test.ts` | 8 pass, 0 fail, 361.68s | `check repair-criteria: 0 implementation/check-repair-criteria-1792171501013-459188.log` |
| `akrogon run-check --name repair-stub-regression -- bun test ./.claude/skills/test-verify/test/site-capture.test.ts ./.claude/skills/test-verify/test/file-format-capture.test.ts` | 14 pass, 0 fail | `check repair-stub-regression: 0 implementation/check-repair-stub-regression-1792171231807-495898.log` |
| `akrogon run-check --name repair-replay -- bun test ./.claude/hooks/tests/finished-site-review.test.ts` | 22 pass, 0 fail | `check repair-replay: 0 implementation/check-repair-replay-1792171232251-495900.log` |
| `akrogon verify` | green on `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14` | `verify cheap: 0 implementation/check-cheap-1792171532164-580339.log` |
| `git status --short`, `git diff --check`, `git rev-parse HEAD` through run-check | clean, same committed head | `check repair-final-state: 0 implementation/check-repair-final-state-1792171538999-586322.log` |

The original planned criteria suite was not written or changed by B and passes on the repaired head. Every criterion test was rerun because the shared capture implementation changed. Its criterion-8 numeric-shape assertion does not replace the missing baseline recording handed to A below. No merge_checks were run. No reusable new Nit is retained in this pass.

### Handed to A

- **B/F3, criterion 8:** missing with/without baseline capture record. This is the skill's “proof lacks only a case, capture or recording that the existing runner and helpers can run” exception. Existing tools: `captureFinishedSite`, `capturePage` with its optional evidence hooks, the CLI/static server, and the committed seven-route fixture. Record actual whole-capture durations per route on this host for enabled and no-new-measurement baseline runs, including the commands, head and kept logs in `implementation/report.md`. Keep the current probe timings labelled as partial measurements. No absent proof machinery or new public option is needed.

### Operator actions

None.

## 2026-10-16 re-check after check.fix

Verdict: **fix**. B/F3 remains unresolved.

Prior reviewed base: `723d146d8d84d96d76e7ffd3033e2d49cb023787`.
Prior reviewed head: `d82a328e3a5b8c9698e88061444efd546728a3c4`.
B repair / A handoff / current head: `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`.

Scope: reviewed the repair diff from the prior reviewed head and A's updated timing report and evidence. A made no code changes, refreshed no branch, and reported no rejected merge run, so no range-diff or rejected-merge rerun applies. Worktree clean. No AREA.md change or lesson removal. Reopened the finished-site-review capture contract; no additional documented behavior changed.

### Earlier findings

| Finding | Re-check disposition |
|---|---|
| A/F1 | Closed: a failed consent click records incomplete/error and preserves route output. |
| A/F2 + B/F2 | Closed: bounded Shopify renditions and width-srcset fallback URLs are excluded from unbounded flags. |
| A/F3 | Closed: comments describe the evidence visits accurately. |
| A/F4 | Closed: every currency match in the text run is enumerated. |
| B/F1 | Closed: secondary controls retain their actual point, hit and obstruction. |
| B/F3 | Open: the newly supplied enabled timing run executes a broken copy of the consent probe. |

### B/F3 — enabled timing proof does not run the real consent measurement

Actual source: the script used for A's `c8-on` run, recovered from the recorded `write` and `bash` tool calls of A's check.fix session. Its `grab("EXPR_CONSENT_STATE")` extracts and unescapes the template body but never substitutes `${JS_CONSENT_HELPERS}`. Defining a JavaScript variable named JS_CONSENT_HELPERS separately does not interpolate text that has already been read from a file.

Reproduction: execute that recorded script's extraction setup against the current site-capture source, then compile its resulting expression with `new Function("return " + EXPR_CONSENT_STATE)`. The expression begins:

```text
JSON.stringify((() => {
  try {
  ${JS_CONSENT_HELPERS}
```

It fails with `SyntaxError: Unexpected token '{'`. The enabled runner's `tryEval` catches that error and returns incomplete evidence, so every consent-state evaluation fails and the `/product-consent` accept click and dismissed-state evaluation are skipped. The runner checks no evidence statuses before publishing durations. Its exit 0 and plausible timings therefore do not establish a successful enabled capture.

Consequence today: the report claims a comparison “with the real probes” and attributes some cost to consent clicks, but its enabled side never runs the consent measurement successfully. Criterion 8 still lacks a valid with/without comparison for the delivered capture. This is a defect in the newly added repair proof, not an unrelated failing check or uncertainty about timing variance.

Repair needed: repeat the enabled measurement using the actual capture implementation/probes rather than an independently reconstructed probe, or correctly evaluate the original template including its interpolation. Before accepting its timing, verify complete first-screen/consent/cards evidence on the normal fixtures and the expected identified dismissal on /product-consent. Keep the intentional /throwing image result incomplete. Record the runnable command/source and corrected durations in the leaf. The existing browser/capture tools can do this; no new product option or proof machinery is required.

Evidence (all read back with `akrogon log`):
- `check c8-off: 0 implementation/check-c8-off-1792171773900-618933.log` and `check c8-on: 0 implementation/check-c8-on-1792171836782-632045.log`: the report's numbers match their output.
- `check recheck-c8-source: 0 implementation/check-recheck-c8-source-1792172077464-663431.log`: preserved the exact recorded baseline/enabled scripts as evidence. A's source scripts and run-output directories had already been deleted; this kept trace makes the source inspectable.
- `check recheck-c8-consent-expr: 1 implementation/check-recheck-c8-consent-expr-1792172050491-661970.log`: deterministic parse failure using the actual enabled-run expression. No retry is appropriate for this diagnosed defect in the leaf's own proof.

### Verification retained

Read back `check repair-criteria: 0 implementation/check-repair-criteria-1792171501013-459188.log` (8 pass), `check repair-regressions: 0 implementation/check-repair-regressions-1792171177692-462391.log` (4 pass), and `verify cheap: 0 implementation/check-cheap-1792171532164-580339.log`. Code, tests, helpers, fixtures, configuration and lockfiles are unchanged since those runs, so their results remain current. They prove the repaired product behavior, but the numeric timing-shape test does not validate A's separate timing script. No full check rerun or new test was needed in this review.

Scope evidence: `check recheck-scope: 0 implementation/check-recheck-scope-1792171942083-656486.log`.

### Repair Test-Change trailers

The changed test path is `.claude/skills/test-verify/test/storefront-capture-repairs.test.ts`, matched by src/test-files.ts. Accepted all four trailers against their cited sources:
- `21a97f4fd`: B/F1 and criterion 4, missing button point/hit on the delta fixture.
- `7d0b7f9c0`: A/F2 + B/F2, actual OptimizedImage bounded rendition/fallback output.
- `5138a95cd`: A/F4 and criterion 1, both old/current sale-price candidates.
- `c3f947ea8`: A/F1, detach between detection and click must yield incomplete consent evidence.

These add regressions without changing an old expectation. Red/green evidence is retained in the check.repair entry above. A's check.fix added no commits or trailers. Trailer evidence: `check recheck-repair-trailers: 0 implementation/check-recheck-repair-trailers-1792172096974-664274.log`.

### Operator actions and nits

No operator action. No new Nit retained. No code edited or committed during this re-check.

## 2026-10-16 check.repair, second pass

Head remains `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`. Read the latest re-check, brief, design, plan and report. Only B/F3 remains open; all product fixes remain closed.

### Handed to A

- **B/F3, criterion 8:** repeat the missing valid enabled timing capture with the existing `captureFinishedSite`/`capturePage`, static server and seven-route fixture. This meets check-issue's explicit exception for a criterion whose proof lacks only a capture or recording that existing helpers can run. The prior enabled runner copied template text without substituting `${JS_CONSENT_HELPERS}`, then accepted incomplete consent evidence as timed success. Use the actual capture implementation or evaluate the template correctly, confirm complete evidence on normal fixtures and identified dismissal on /product-consent before accepting durations, preserve the intentional /throwing image failure, and update the report with valid per-route numbers plus runnable source/commands and kept logs. The previous comparison is invalid; do not carry its enabled numbers forward. This is a missing proof capture, not a missing runner or a product defect assigned to B.

No code, test, fixture, lockfile or configuration changed. No commit or new test was needed. The prior planned-test and verify results remain current; they were not repeated solely for this handoff. The deterministic failed proof reproduction and recorded source are retained in the preceding re-check.

Scope evidence, read back with `akrogon log`: `check repair2-scope: 0 implementation/check-repair2-scope-1792172158051-667756.log` confirms the same committed head, empty diff and clean worktree.

No operator action, new live action, or retained new Nit.

## 2026-10-16 final re-check after check.fix

Verdict: **ready**. B/F3 is closed. No open Fix or operator action remains.

Reviewed base: `723d146d8d84d96d76e7ffd3033e2d49cb023787`.
Prior reviewed and current head: `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`.

A changed only the leaf's timing evidence/report and retained its runnable source at `implementation/sc-c8-compare.mjs`. No code commits, branch refresh, conflict resolution or rejected merge run occurred. The code diff since the prior reviewed head is empty; no range-diff applies.

### B/F3 closure

Read the retained source and both final logs. The enabled path now calls the real `captureFinishedSite` with a single-route fixture copy, rather than rebuilding the storefront probes. The baseline calls `capturePage` without evidence plus the same second-tab extras and output work. The script's status gate checks actual measured output and exits nonzero for unexpected evidence states.

The enabled log confirms complete first-screen/consent/cards evidence on every route, identified accept-click and complete dismissed measurement on /product-consent, the unmarked /product-overlay recorded without a click, and intentionally incomplete image evidence on /throwing. Thus the prior template-interpolation failure is absent from the accepted run.

The report's per-route numbers match the logs: enabled minus baseline is 605–1065 ms on this host. The enabled timer includes per-route browser startup while the baseline reuses a browser; the report explicitly describes this as an upper bound on the probe-only delta. Criterion 8 asks for a capture-time record, not an isolated performance estimate or cap, so this disclosed difference does not block closure. The discarded broken enabled run is identified as discarded.

Evidence, read back with `akrogon log`:
- `check c8-off2: 0 implementation/check-c8-off2-1792172357242-675965.log`.
- `check c8-on5: 0 implementation/check-c8-on5-1792172613431-730109.log`.
- `check recheck2-scope: 0 implementation/check-recheck2-scope-1792172658839-747796.log`: clean worktree, unchanged head, no new commits.

### Retained verification and earlier findings

All previous product findings remain closed as recorded in the preceding re-check. Re-read the unchanged-head evidence: `check repair-criteria: 0 implementation/check-repair-criteria-1792171501013-459188.log` (8 pass), `check repair-regressions: 0 implementation/check-repair-regressions-1792171177692-462391.log` (4 pass), and `verify cheap: 0 implementation/check-cheap-1792171532164-580339.log`. No test, fixture, helper, configuration or lockfile changed after those runs. No redundant full-suite rerun was needed.

Reopened the finished-site-review capture contract. No further documented behavior changed, no AREA.md or lesson changes occurred, and no new Test-Change trailers were added. Prior trailer judgments remain recorded above. No reusable Nit is retained. No code edits or commits were made by this review.

## 2026-10-16 merge verification

Attempt: `67a0282a-f778-4b21-9899-0bf51f1194da`.
Built on: `723d146d8d84d96d76e7ffd3033e2d49cb023787`.
Tested top: `a121eee1dc4556a8a18cc779a2aa0561a6fb6f14`.
Members: none. Worktree clean; no manual fetch, rebase, code change or commit.

`akrogon verify --attempt 67a0282a-f778-4b21-9899-0bf51f1194da` passed on the supplied top. It ran the configured full integration check; `cheap` is covered by that check. Evidence: `verify verify: 0 implementation/check-verify-1792173407479-757874.log`, read back with `akrogon log`. No advisory failures or new Nits.

`akrogon phase storefront-capture merged --slot B --check --attempt 67a0282a-f778-4b21-9899-0bf51f1194da` returned `ok`, accepting the receipt, top and test-change trailers.

Gathered the storefront-review owner description and all three leaf briefs before completion handling. The storefront-judgments leaf remains pending, so this leaf alone does not complete that parent issue.

The command-managed push completed: `moved merged`, `deployed 723d146d8d84..a121eee1dc45`. No issue-complete or epic-complete line was emitted, so no completion broadcast was triggered.






