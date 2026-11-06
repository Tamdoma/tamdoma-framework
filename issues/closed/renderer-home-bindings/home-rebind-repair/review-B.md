# Review B: home-rebind-repair

Date: 2026-11-04. Phase: check.review, initial blind review.

Base: `4da0823d9c8c150724e719358398ae3cf1e88260`.
Reviewed head: `183c37ff9b5d27491597935857638ec1280dd096`.
Verdict: **fix**.

## Fix F1: ordinary repair routing now defeats an operator redesign

Location: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:638`.

The new `operatorRedesign && repair === 'not-repair'` condition prevents an operator redesign from overriding an ordinary review or binding repair. Only a rebind should defer the operator request. Previously the operator branch overrode the ordinary repair and started a new cycle with `repairs_used: 0`.

Realistic source: the real network save check writes `05-design-system/design-review-request.json` for repeated package sentences (`.claude/skills/_shared/scripts/check-site-design.ts:130-145`). An operator subsequently names that site in `00-network/homepage-design-request.json` to request a redesign. This is the existing operator-named redesign path, also exercised by the unchanged classification test. The runbook's Rework section specifically routes exhausted design repairs back through `network-homepage-design`.

Trace: review routing sets `repair` at lines 631-635, so the operator branch at line 638 no longer runs. The allowance block at line 647 then refuses a site whose repair was already spent. With allowance left, prep emits an ordinary repair instead of the requested redesign.

Observed before/after with the same CLI fixture and a compliant home template, cycle 2, revision 3, a pending review request and operator-named site:

- Base, `repairs_used` 0 or 1: emits cycle 3, revision 4, `repairs_used: 0`, without `repair`.
- Head, `repairs_used: 0`: emits cycle 2, revision 4, `repairs_used: 1`, with an ordinary `repair`.
- Head, `repairs_used: 1`: emits no design handoff and reports `blocked: ["site-1"]`.

Consequence today: an explicit redesign cannot clear the old review request or renew the design cycle. This also occurs after a successful rebind when both pending requests remain. It violates the locked design's unchanged ordinary-repair behavior and criterion 2's normal routing after the rebind.

Required repair: preserve operator precedence over ordinary repairs while letting a rebind keep all requests pending. Add the regression at the CLI boundary, including the spent-allowance case. Existing tests cover operator and review requests separately, so they miss this combination.

Evidence, read back with `akrogon log`:

`check review-b-operator-routing: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-review-b-operator-routing-1793810558299-3269733.log`

The command is a diagnostic comparison, so exit 0 means both CLI invocations completed. Its captured states above demonstrate the regression. Source and routing trace: `check-review-b-final-trace-1793810694368-3289438.log`, `check-review-b-routing-1793810437772-3264958.log`, and `check-review-b-production-scope-1793810588204-3270981.log` under `implementation/`.

## Fix F2: an update cycle suppresses rebinds for other qualifying network sites

Location: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:526-553`, with the production `loadNetwork()` selection at lines 122-127.

The rebind trigger runs only inside `for (const siteId of siteIds)`. Production obtains `siteIds` from `affectedSites(ledger, config)`, which returns only the newest update cycle's open sites when a cycle exists (`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:91-96`). The renderer-upgrade block, however, visits every configured site.

Realistic source: a normal partial network update opens one site's cycle while another built package still has literal home-display copy. The update replay uses the same affected-site contract and invokes the production design-prep CLI (`run-satellite-update-replay.ts`, `runZeroDesignPhase` and `affectedIds`). No malformed input is needed.

Reproduction used the checked-in fixture config, isolated control/artifact roots, the production CLI without `--root`, built package sites pinned at 1.15.0, routes-valid chrome, valid display sidecars, and a legacy home template only on site-2:

- Without an update cycle, prep emits `design_handoffs: ["site-2.json"]`.
- With only site-1 open in the newest cycle, the same site-2 package produces `design_handoffs: []`.
- Both runs list site-2 in the 1.16.0 renderer-upgrade file.

Consequence today: the promised network migration silently omits a qualifying built site, even while upgrading its renderer. Its literal hero stays in place. This violates brief criterion 2 and the locked 3b trigger, which apply to each built, non-pooled qualifying package site without an affected-cycle exemption.

Required repair: evaluate network-wide rebind eligibility while retaining the existing affected-site boundary for ordinary create, repair and redesign work. Add a production-path partial-update case. All current prep criterion tests use `--root`, whose contract makes every configured site affected, so they cannot catch this failure.

Evidence, read back with `akrogon log`:

`check review-b-update-cycle: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-review-b-update-cycle-1793810640266-3286608.log`

This diagnostic command exits 0 after printing both completed CLI outcomes. Selection and caller trace: `check-review-b-update-source-1793810566967-3270357.log`, `check-review-b-production-fixture-1793810595850-3274068.log`, and `check-review-b-final-trace-1793810694368-3289438.log` under `implementation/`.

## Verification audit

The report's planned commands were run without filtering:

- `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`: 47 pass, 0 fail. `check home-rebind-prep-head: 0 check-home-rebind-prep-head-1793810223583-3241625.log`.
- `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`: 19 pass, 0 fail. `check home-rebind-instructions-head: 0 check-home-rebind-instructions-head-1793810224752-3246062.log`.
- The configured check has a completed green `akrogon verify` receipt for the reviewed SHA: run `6cfd3ce7-4a8e-4b3c-9026-2ec38e9a2c08`, `cheap` exit 0, recorded in `issues/verify-runs.jsonl`. `check cheap: 0 check-cheap-1793810246098-3246774.log`.

All three kept logs were read through `akrogon log`. The receipt's actual command is `bun run framework:verify:cheap`. No runner, filter or planned check was changed. Both test files' latest leaf change is the planning commit `edc51b5bb2`, before the final proof runs. No proof-command correction was recorded or needed. The original planning reds were also read: prep 33 pass / 14 fail and instructions 13 pass / 2 fail on the absent feature, followed by the current-head greens. Existing green evidence was reused rather than rerunning the full checks without a code change.

The covered criterion cases correctly exercise admission, rebind counters, rerun identity, pending review handling in isolation, retriggering, sidecar halts and instruction/spec agreement. F1 and F2 identify the missing integration combinations. The repair instructions still invoke the ordinary save check, and the existing instruction suite executes that real boundary. No paid designer output is claimed.

Review-specific dependency setup completed under the configured install lock:

`check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-review-b-setup-1793810540379-3269264.log`

`git diff --check` passed and the code worktree remained clean at the reviewed head. Temporary diagnostic scripts and fixture roots were removed. The preliminary `review-b-reproduce` capture is empty because run-check did not forward heredoc stdin. It proves nothing and was replaced by the completed `review-b-operator-routing` comparison.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` matches both changed test files. The only test-changing leaf commit is `edc51b5bb2304e699fecff9c323a35c41ffa84b8`, with these trailers:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts plan D2-D6: fixture packages carry a compliant home template plus a valid sidecar so the new trigger's loose reads stay neutral; home rebind describe covers trigger arms, verbatim spec values, pending requests, re-dispatch and sidecar halts; upgrade-intent and rerun-sequence expectations updated for state admission
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts plan D1/D8: repair.kind spec-gate case plus hero-shape and rebind-scope instruction assertions
```

Accepted against their cited plan decisions and brief outcomes: fixture changes keep existing unrelated cases neutral, admission expectation changes implement criterion 1's explicit replacement of emitted-unit-only selection, and instruction/spec cases implement criterion 4 and the chosen repair-kind field. No unrelated existing assertion was removed. The replay sequence still guards the prior pending-member regression. Trailer/source evidence was read from `check-review-b-diff-1793810419905-3264225.log` using `akrogon log`.

## Documentation and scope

Opened `docs/reference-index.md`, the changed instruction pages, the unchanged `design-satellite-homepage/SKILL.md`, the network runbook and affected consumer contracts. The new hero/rebind prose satisfies criterion 4, and the existing fenced `SITE_PACKAGE_RULES` equality check passes. No `AREA.md`, index pointer, renderer source, frozen bundle, client network or lesson file changed in this diff.

The unchanged skill/runbook admission summaries still describe designed-site/floor admission. Their commands remain usable and the repair subroutine explicitly copies the spec's counters, so no additional blocking behavior was established from those summaries.

## Grants and operator actions

`readiness.yaml` has empty grants and no retained fixtures. No paid model or live operation was launched during this review. Implementation artifacts contain local setup/test/verify captures and report no paid launch. Review proofs used isolated local fixtures only. No operator action or permission is required for either Fix.

No other blocking findings or reusable Nits retained. No code edits or commits were made in check.review.

## 2026-11-04 check.repair

Started from reviewed head `183c37ff9b5d27491597935857638ec1280dd096`. Read both initial reviews. A had no Fixes or operator actions. Repaired B F1 and F2 independently, each with one red-first reproduction-test commit followed by its own product-fix commit. Final repair head: `2433c50f12b2926259da18ec49966f947db1b788`.

### F1 repaired

- Reproduction test: `a2b2d278e9cc7275a1b347ebef86424cebf59b45`.
- Product fix: `4d5e843acdda1bda329e354775a4c41bb483dd66`.
- The operator branch now yields only to a rebind, retaining precedence over ordinary review and binding repairs. Its existing request-consumption branch remains limited to an actual redesign.
- The reproduction follows both kinds of pending request through rebind emission and save, with allowance available and spent. It checks the new cycle, reset allowance, unchanged requests during the rebind and consumption after redesign emission.

Fail-before/pass-after, both logs read back with `akrogon log`:

`check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-repair-b-f1-red-1793810869248-3297804.log`

`check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-repair-b-f1-green-1793810881147-3298480.log`

The red received cycle 2 / repairs_used 1 where cycle 3 / repairs_used 0 was required. The green passed all four request/allowance combinations. Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t 'an operator redesign overrides pending review or binding repairs after the rebind saves'`.

### F2 repaired

- Reproduction test: `7d8a0530a5ab94b9e01b91cf792a0f5b5057ae06`.
- Product fix: `2433c50f12b2926259da18ec49966f947db1b788`.
- Before implementing, appended one dated Implementation note to `plan.md`, naming the network-wide eligibility step required by brief criterion 2 and locked design 3b. No other plan text or locked decision changed.
- Prep evaluates rebind eligibility in config order across the network. A set of affected IDs preserves the existing boundary for ordinary routing: an unaffected site without a rebind skips that routing.
- The production-CLI reproduction uses the checked-in config and isolated artifact/control roots, opens only site-1's update cycle, and requires a rebind on site-2. Two runs also prove that unrelated review/operator requests remain pending and an unaffected unbuilt site does not enter display-copy/create work.

Fail-before/pass-after, both logs read back with `akrogon log`:

`check repair-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-repair-b-f2-red-1793810938310-3301267.log`

`check repair-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-repair-b-f2-green-1793810960979-3302690.log`

The red emitted no handoffs instead of site-2's rebind. The green passed both prep runs and the ordinary-routing exclusions. Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t 'a partial update rebinds qualifying sites outside the cycle without routing their ordinary requests'`.

### Current criterion evidence

Reran both exact planned proof commands on committed head `2433c50f12b2926259da18ec49966f947db1b788`, without filters. The existing planned tests, written before this repair, pass alongside the two new reproductions, satisfying the requirement for a planned proof B did not write.

`check home-rebind-rebind-prep: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-home-rebind-rebind-prep-1793810990414-3303482.log`

Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`. Result: 49 pass, 0 fail, including every original planned prep case for C1-C3.

`check home-rebind-instructions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-home-rebind-instructions-1793810974420-3303483.log`

Command: `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`. Result: 19 pass, 0 fail, covering C4 and the existing real save-check boundary. Both proof logs were read using `akrogon log`. No proof command, existing expectation or recording was corrected.

Each reproduction commit ends with a `Test-Change` trailer for the exact changed test path, citing its corresponding finding and realistic request/update source. No other tests were added. Product changes total one routing-condition correction and the network-loop/affected-set change. `git diff --check` passes and the code worktree is clean. New reproduction fixtures clean up in `finally` on success or failure.

All doable Fixes are repaired. Nothing is handed to A and no operator action remains. A's documentation-summary, accepted collision-window and cosmetic Nits do not establish another behavior repair. B retains no new reusable Nit. No live operation or paid model was launched, and grants remain unused.

Next operation: `akrogon phase home-rebind-repair merge --slot B`, which owns the configured verification and merge receipt.

The installed phase command refused that first move without running verification: `No green leaf verify receipt for 2433c50f12b2926259da18ec49966f947db1b788 under the current config; run akrogon verify on this commit`. The leaf did not move. Following the installed command's required receipt step, ran `akrogon verify` on the committed repair head before retrying the same merge move. This changes no planned proof command, scope or configured check.

Verification completed: `verify leaf 2433c50f12b2926259da18ec49966f947db1b788: green`. Receipt run `647bd373-9cfd-4a04-87b6-9c546749232f` records setup exit 0 and configured `bun run framework:verify:cheap` exit 0. Kept log, read back through `akrogon log`: `implementation/check-cheap-1793811078252-3310978.log`. The code head is unchanged and its worktree remains clean. Both Fixes are resolved with no handoff or operator action pending.

## 2026-11-04 merge: mechanical fixture refresh

Attempt: `bc82fa12-ba86-46b7-97d7-a4de3b21dcda`. Applied top / rejected head: `2433c50f12b2926259da18ec49966f947db1b788`. Rebase target: `4da0823d9c8c150724e719358398ae3cf1e88260`. The command applied the same reviewed top, and no fetch or rebase was performed by B.

Read red merge receipt `2ce670d5-8273-4281-a9d1-838ad4e513ae` and its log with `akrogon log`: `implementation/check-verify-1793811401225-3325011.log`. Exact configured command: `bun run framework:verify`, exit 1. Its `hooks:selftest` step logged two real failing tests:

- `design-prep + evaluator + advance-phase: manifest unit is the only identity` in `.claude/hooks/tests/unit-path-authority.test.ts`.
- `runDesignPhase writes design-step rows through its batch callback while the phase is still open` in `.claude/hooks/tests/record-design-step-timing.test.ts`.

Both stop at `HOME_DISPLAY_INVALID: site-1 schema_version: must be 1`, traced through `parseHomeDisplay` from `design-prep.ts:575`. The hook suite recorded 4954 pass / 2 fail. This has a direct cause in the leaf's new sidecar validation, so it is not an unrelated base red and gets no unchanged-head retry or known-red claim.

The two existing caller fixtures wrote `{}` as display copy and supplied a manifest without a home template. They model operator redesigns, rather than invalid-sidecar or rebind cases. Mechanical repair `5f400c0e5fd073fc3c6d6df19f184eb585939779` supplies schema-version-1 sidecars and compliant home templates so their original operator-redesign scenarios remain neutral under the locked home-display contract. No assertion, expected outcome, production code, proof command or recorded model output changed. Both modified test files have source-citing `Test-Change` trailers in that commit.

Narrowest reproduction command, identical before and after:

`bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/unit-path-authority.test.ts ./.claude/hooks/tests/record-design-step-timing.test.ts`

`check merge-b-fixtures-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-merge-b-fixtures-red-1793811484023-3572049.log`

`check merge-b-fixtures-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-merge-b-fixtures-green-1793811508527-3576602.log`

Read both logs with `akrogon log`: before 8 pass / 2 fail with the same sidecar errors; after 10 pass / 0 fail, preserving all path-authority, phase-close and design-step timing assertions. `git diff --check` passed. No model or outside-service proof was launched. The full merge rerun is `akrogon verify --attempt bc82fa12-ba86-46b7-97d7-a4de3b21dcda`, run `5010666b-eb24-4f97-aa34-09555b0a14a2`, on committed head `5f400c0e5fd073fc3c6d6df19f184eb585939779`.

Full rerun completed green: `verify merge 5f400c0e5fd073fc3c6d6df19f184eb585939779: green`. Configured `bun run framework:verify` exit 0; kept log `implementation/check-verify-1793811827345-3578439.log`, read through `akrogon log`. The full hook suite completed all 4956 tests without failures. This is a repaired green, not an inconsistent rerun. No known-red exemption or base-red filing was needed. Completion owner is epic `renderer-home-bindings`; both its `home-display-render` and `home-rebind-repair` briefs were gathered before landing.
