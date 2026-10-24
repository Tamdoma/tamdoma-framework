# Review B: cache-proof

Verdict: **fix**. Initial blind review, 2026-10-19.

Base: `78dfe8cc10d90ca0390e9c95b615b48724d798af`.
Reviewed head: `f1b7b7d541190144fd28b0f41d607fca058c004c`.

Read brief, design, plan, readiness grants, implementation report, raw and recomputed run artifacts, all five changed files, the reference index, skills AREA, dev-build-emdash SKILL, and the kit route patterns. Debate is off, so there are no B position/rebuttal inputs. No peer review was read. No product code or lifetime changed. No AREA.md is changed. The new live README describes this proof, but its promised measurements are incomplete as detailed below.

## Fixes

### F1: The unaffected check no longer proves HIT with rising age before expiry

Locations: `cache-proof-live.ts:705-714`, create/publish rows around 815-852, redirect rows around 1013-1080, `cache-proof-report.ts:161-164`.

Real source: the granted second deployed run, preserved in `implementation/report-run2-raw.json` and `implementation/cache-proof-report.json`. The scheduled row has `unaffected_age_rising: false`. Redirect change reads `/about` as UPDATING at age 313, and redirect delete reads it as UPDATING at age 308. Both are outside maxAge 300. The recomputation turns these into successful unaffected checks. Create and publish share a single post-write unaffected read, omit it from their recorded reads, and hardcode rising age true.

Consequence today: c1 passes without proving that an unrelated cached copy survived the write. Expiry/refill and age resets can conceal an overbroad purge. `checkUnaffected` accepts STALE/UPDATING/REVALIDATED/EXPIRED, while `proveCriteria` ignores age entirely. This changes the required observation rather than fixing its measurement.

Criterion: brief done-criterion 1 explicitly requires HIT with rising age within the lifetime. Restore that condition and record the before/after reads. Observe the unaffected route during long redirect/scheduled polls before its copy expires, rather than waiting until the affected-route polling finishes. Reprove the rows without hardcoded age evidence. Also choose checks from the actual dependency sets: `/about` reads the primary menu, so it is affected by the linked-location slug change, not independent of it.

Evidence: the kept summary and report-trace checks below reproduce these values from actual run artifacts. The current-logic replay still reports c1 pass.

### F2: P2 records revalidation without observing refill

Locations: `cache-proof-live.ts:769`, `1084-1104`; `cache-proof-report.ts:171-179`.

Real source: the same run's actual P2 rows are purge `[MISS]` and expiry `[UPDATING, UPDATING]`. The live code makes one immediate second read after expiry and no refill observation after the purge sequence. The criterion evaluator only checks that the two row objects exist.

Consequence today: c2 is pass and the report claims SWR revalidation, but neither row records the required completed refill. A cache that remains UPDATING is indistinguishable from one that finishes refreshing.

Criterion: brief done-criterion 2 requires recording STALE/UPDATING or its absence, then refill after both events. Add a bounded observation of refill with raw reads, report failure/absence honestly when it is not observed, and exercise that condition through the actual proof/report path. Existing tests supply successful refill data and do not catch the real recorded pair above.

### F3: P4 passes with fabricated phase presence and no expired status measurements

Locations: `cache-proof-live.ts:1084-1104`, final report assignment around 1520; `cache-proof-report.ts:182-191`; `implementation/cache-proof-report.json`.

Real source: the second run dropped its measurements before writing its report. The deliverable reconstructs expired rows with `status: null, reconstructed: true`, explicitly because the observed statuses were lost. This is missing evidence, not an observed absent header. The current evaluator considers only family/phase presence and returns c3 pass for that real deliverable. The final script now saves measurements, but that change was committed at 08:53Z after the live run ended at 08:50Z and has no current deployed proof.

Consequence today: there is no recorded cold/warm/expired cache-status mix per required route family. The reconstruction also omits control and blog families entirely, which the phase-only evaluator cannot notice because it derives its expected families from the supplied measurements. The unit test of `assembleReport` does not cover the live writer, which never calls that helper.

Criterion: brief done-criterion 3 and plan D7/D8. Capture real status observations for all required families through the live writer, retaining an actual absent header distinctly from lost data. Check the expected family set, not only the subset that happens to be present. Do not mark reconstructed unknown observations pass. Provide current run evidence after the measurement fix. No replay of saved data can recover headers that were never saved.

### F4: Route passes omit shared dependencies and treat TTL expiry as successful purge

Locations: menu/settings/slug rows at `cache-proof-live.ts:889-998`; `cache-proof-report.ts:115-129`; `implementation/cache-proof-report.md` route verdict table.

Real source: the deployed fixture's home, entry and offer routes call `getMenuWithCacheHint("primary")`, footer menu, site entry and settings. The live menu row only marks `/` and `/locations/north-town` affected, settings only `/` and `/about`, and slug change only the old location route and `/`. The resulting report marks `/about`, south-town, offer and variant routes pass without checking their menu dependencies. The same report marks `/cp-redirect` pass even though its recorded delete keeps serving a stale 301 for 309.806 seconds, until approximately the existing TTL expires.

Consequence today: this report is the input to a follow-up lifetime decision, and its pass table incorrectly suggests eligibility despite G5 dependencies and a measured G1 invalidation failure. `computeVerdicts` only fails an infinite/unobserved bound, so waiting long enough for natural expiry converts the known purge failure into a pass. It also assigns every stale page in a row to every affected route rather than preserving route-specific outcomes.

Criterion: brief done-criterion 4, plan's whole-dependency verdict requirement, and design's Taken decision that no CMS route qualifies while G5 remains. Cover every warmed page that shares each edited dependency, and map per-route evidence to purge/lifetime eligibility. Name the observed redirect stale interval as a failure, retain maxAge 300, and state which lifetime each route may take. Eventual visibility after expiry is useful measurement but cannot establish safe invalidation for a longer lifetime.

## Verification

The following logs were read with `akrogon log`. Paths below are under this leaf's `implementation/`.

- Existing required check: implementation records `verify leaf 07fd2ab0f: green`, log `check-cheap-1792400015907-3691509.log`. The two later commits only add commit-message trailers. No required check was skipped or disabled in the package diff. No reason to rerun the full check set during this review.
- Existing planned typecheck passed, `check-migrate-typecheck-1792398226603-3584991.log`.
- Live proofs both exited 1: `check-cache-proof-live-1792397988211-3505029.log` and `check-cache-proof-live-1792399814310-3585664.log`. Their failures are caused by this leaf's proof logic, so the unrelated-red retry/known-red procedure does not apply. Offline recomputation does not replace the missing live outcomes.
- `check review-B-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-review-B-setup-1792400125992-3705573.log`.
- `check review-B-unit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-review-B-unit-1792400135409-3706634.log`. All 12 current tests pass, 34 assertions. This closes the report-helper test timing gap, but does not prove the live observations or catch F1-F4.
- `check review-B-summary: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-review-B-summary-1792400099095-3703916.log`. Extracts the actual recorded measurements and outcomes.
- `check review-B-report-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-review-B-report-trace-1792400119436-3705209.log`. Confirms raw c1 failure, row paths, ages and cleanup.
- `check review-B-real-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-review-B-real-criteria-1792400135406-3706635.log`. Runs the current `proveCriteria` and `computeVerdicts` against the real saved deliverable. All c1-c4 return pass despite F1-F4. Exit zero means the replay executed, not that those criteria are satisfied.

Cleanup evidence supports done-criterion 5 for both recorded runs: trigger list empty, builds terminal success before teardown, connection second DELETE 404/code 12022, Access absence checks, Worker 404/code 10007, D1 404/code 7404, KV/R2 absence checks and GitHub GET 404. No live resource was created or mutated by this review.

## Test-Change trailers

Inspected `<base>..HEAD` and the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` (all paths containing `test` match).

- `9a6fef09e`: `Test-Change: .claude/skills/dev-build-emdash/test/live/cache-proof-live.test.ts corrected the c4 case to match done-criterion 4 (report gives each route a lifetime verdict; redirect/menu gaps are named), plus a no-verdicts fail case`. The cited brief criterion supports allowing measured failing families while requiring a verdict report. The old expectation that any failing family fails completion contradicted that criterion. Accepted.
- `916253c6c`: `Test-Change: .claude/skills/dev-build-emdash/test/live/cache-proof-live.test.ts updated c1 expectations for the gap-vs-required split`. The brief explicitly permits named stale outcomes and design expects G1/G5 failures, so allowing a recorded menu gap is supported. This does not authorize relaxing the unaffected HIT/age requirement, addressed in F1.
- `76d55c8ab`: trailers for `cache-proof-live.ts` (new deployed proof) and `cache-proof-report.ts` (new pure report module). These are new files, with no old expectation removed. Accepted as declarations of scope, not live proof.
- `f1b7b7d54`: trailer for new `test/live/README.md`. No existing test or expectation changed. Accepted.

## Operator actions

OA1: Extend the readiness grant to authorize one additional throwaway live pass after the doable proof defects are repaired, with an unused recorded probe index, the same account/identities/inventory boundary, and the existing teardown and absence checks. Owner: operator. This gates the missing done-criteria evidence in F1-F4. The grant currently allows the initial pass and at most one rerun, and both were consumed by the two recorded runs. Review attempted offline artifact replay with no credentials, confirmed the missing data, and made no third live attempt. There is no API permission error because the authorization bound was checked before mutation. The eventual run command is `akrogon run-check --name cache-proof-live -- bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts` after assigning the unused index. Do not rerun outside the grant. Finish doable repairs before stopping for this operator action under the skill's repair rule.

No Nits. No reusable lesson or lesson retirement proposed.

## check.repair — 2026-10-19

Repair started at reviewed head `f1b7b7d541190144fd28b0f41d607fca058c004c` and ends at `5b393790db4b1c1903a0fe1da6c4edd732e0a22b`. Both initial reviews were read. No locked brief/design or existing test expectation was changed. Each regression test was committed while red before its separate fix commit. All 12 pre-existing planned unit cases still pass alongside the three regressions.

### Repairs made

- **F4 / A Fix 1:** reproduction `3894788fb`, behavior fix `f1b550611`, lifetime prose `f4b4fa6e7`. Shared menu/settings/linked-slug failures now block every CMS route's eligibility. A redirect that demonstrably serves an old cached response fails purge eligibility even when expiry eventually reveals the edit. Stale-page lists only contain directly observed reads for that route. The report explicitly retains maxAge 300 and swr 86400. The durable derived `cache-proof-report.{json,md}` was recomputed: all CMS routes fail on menu/slug dependencies and `/cp-redirect` fails on redirect delete. Original affected arrays and raw reads were retained, with inference distinguished from direct observations. This closes the incorrect verdict mapping, not the missing per-route capture scope handed to A below.
- **F1 acceptance logic, partial:** reproduction `65b81c768`, behavior fix `233a795a8`. Criterion 1 rejects false/null rising age. The live check requires before/after HIT observations below 300 seconds and strictly increasing age. The derived old create/publish rows now have null age evidence and no successful unaffected claim. Scheduled and redirect unaffected failures are reported honestly. Remaining captures are handed to A below.
- **F2 acceptance logic, partial:** reproduction `e89ee70c3`, behavior fix `def332979`. Both purge and expiry sequences must record a subsequent HIT, otherwise `missing_refills` fails c2. The actual run-2 sequences now fail instead of passing. Capturing a completed sequence remains with A.
- **F3 type error, partial:** `5b393790d`. The planned typecheck exposed the pre-review persistence change's missing `measurements` declaration. Added the field to the report type. The existing typecheck itself is the red/green proof for this compile-time defect. No deployed evidence was manufactured by this fix. Expected-family coverage and missing captures remain with A.

Before/after documentation evidence for `f4b4fa6e7`: previously the generated report only named `(maxAge 300, swr 86400)` in its heading. It now states: `Keep maxAge 300 and swr 86400 for every route. No lifetime increase is authorized by this proof; failing shared dependencies block eligibility.`

### Repair verification

All following cited logs were read with `akrogon log`.

- `check repair-B-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-setup-1792400294479-3715055.log`.
- `check repair-B-F4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-F4-red-1792400294614-3715119.log`.
- `check repair-B-F4-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-F4-green-1792400311962-3715918.log`.
- `check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-F1-red-1792400323572-3716425.log`.
- `check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-F1-green-1792400343475-3717288.log`.
- `check repair-B-F2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-F2-red-1792400368236-3718310.log`.
- `check repair-B-F2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-F2-green-1792400376168-3718713.log`. Final report logic: 15 pass, 0 fail, 45 assertions.
- `check repair-B-typecheck: 2 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-typecheck-1792400429065-3726571.log`. TS2339 for the saved measurements field is caused by this leaf, so no unrelated-red retry is applicable.
- `check repair-B-typecheck-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-typecheck-green-1792400455213-3732594.log`.
- `check repair-B-recompute: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-repair-B-recompute-1792400417619-3720781.log`. Derived artifact now records c1 fail (five unaffected checks), c2 fail (both refills absent), c3 fail (missing evidence explicitly recorded), and c4 pass (whole-dependency verdicts named). The c3 artifact failure is an honest evidence disposition, not a claim that its still-incomplete evaluator has been fixed.
- Final `akrogon verify`: `verify leaf 5b393790db4b1c1903a0fe1da6c4edd732e0a22b: green`; `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-cheap-1792400493330-3733542.log`. Read back with `akrogon log`. Worktree clean and `git diff --check` passed. This proves the configured checks on the committed repair head, not the still-missing live criteria.

The implementation report's earlier all-c1-c4-pass statement is superseded by this dated repair entry and the recomputed durable reports. Original raw reports were not edited. No merge checks or live mutation were run. The plan's live proof cannot be rerun inside the existing grant because its two passes are consumed. Accordingly no live acceptance is claimed for these partial repairs. Cleanup code and fixtures were not changed.

### Handed to A

- **F1 / A Fix 2:** criterion 1 needs before/after unaffected captures for create and publish, which still hardcode `unaffected_age_rising: true` in the live script. Use existing `warmPath`, `anon`, and `checkUnaffected` around each write, persist both reads, and schedule observations during long affected-route polls before natural expiry. Use an independent control for linked-menu slug edits. This is the skill's missing-case/capture exception, not absent machinery. The evaluator and existing helper have been tightened by B.
- **F2:** criterion 2 needs a bounded refill sequence after both purge and expiry. Existing `pollUntil` and `anon` can capture it. Replace the single purge MISS and immediate expiry pair with real event-to-refill reads. This is the missing-recording exception. B fixed rejection of incomplete sequences.
- **F3:** criterion 3 needs actual cold/warm/expired observations for the required home/page/collection/offer/variant/control/sitemap families, including a blog cycle before deleting its route. Existing `warmPath`, `runExpiryReads` and the persisted measurements field provide the runner and recording tools. Correct expected-family coverage and reject reconstructed unknown data. Existing tests currently accept a single arbitrary `about` family as complete P4 evidence, so correcting that expectation belongs to A under the explicit test-expectation exception. No runner, dispatcher, fixture factory or dependency leaf is missing.
- **F4 capture remainder:** criterion 4's per-route dependency evidence still needs menu/settings/slug affected-page captures across the warmed CMS set using existing `pollUntil`; lifetime eligibility is already conservatively blocked by the repaired shared-dependency mapping. This is the missing-capture exception. The old raw arrays are retained for audit rather than relabelled as measurements that did not happen.

### Operator actions still open

**OA1 / A op-expired-statuses remains open.** The readiness grant was reread and still allows at most one rerun after the initial failure. No grant extension is recorded. This pass did not use a Cloudflare/GitHub identity or create any resource. Exact action remains the additional throwaway-pass authorization described above, after A completes doable captures and expectation corrections. Since both A handoff items and an operator action remain, route to `check.fix`; A must finish those repairs and then make the operator-action stop if OA1 is still unresolved. Do not mark this leaf ready or run a third launch under the old bound.

## check.review re-check — 2026-10-19

Verdict: **ready under operator waiver W1**.

Original reviewed base/head: `78dfe8cc10d90ca0390e9c95b615b48724d798af` / `f1b7b7d541190144fd28b0f41d607fca058c004c`.
B repair handoff: `5b393790db4b1c1903a0fe1da6c4edd732e0a22b`.
Current reviewed head: `153a5267f8897e2565080ed0b88f58b8bc853e05`.

Re-read the current brief, design, plan with implementation notes, report, readiness grants and skill references. Reviewed the repair range `5b393790d..153a5267f`; the earlier B repairs are covered by the entry above. No branch refresh/rebase is recorded and the repair history is linear, so no range-diff is required. No merge-red handoff occurred. No AREA/index changes or product lifetime changes occur in this repair range. The live README's proof contract was checked against the repaired capture and durable artifacts.

### Earlier findings

- **F1 / A Fix 2:** resolved for this delivery by the repaired captures and W1. Create/publish now include recorded baseline and post-write observations instead of literal successful age claims. Shared-menu slug edits use the independent control. OA3's one remaining failed check is preserved: `redirect_change:/about`, HIT with non-rising age. The brief's W1 explicitly accepts criterion 1 on this artifact and accepts shipping `153a5267f` without further live proof. This review does not reinterpret that red check as a measured pass. The final helper's post-write pair and the limited live coverage are named in the durable report.
- **F2:** resolved. OA3 records purge `HIT, MISS, HIT` and expiry `UPDATING, UPDATING, HIT`. Both sequences show completed refill. The c2 evaluator and regression still reject the old incomplete sequences.
- **F3:** resolved. OA3 persists real status observations for the expected families, including home, control and a live scheduled blog route. The current evaluator receives `expected_families` and rejects missing/incomplete/reconstructed observations. The formerly lost expired measurements are no longer reconstructed in the accepted artifact. Earlier cold-labelled home reads can be HIT because launch liveness already warmed home; the raw status is retained, not changed to MISS.
- **F4 / A Fix 1:** resolved. Menu/settings/slug capture covers the warmed CMS set. All CMS verdicts fail the shared menu/slug dependencies, and the report retains maxAge 300 and swr 86400 with no lifetime increase authorized. The OA3 redirect result differs from earlier runs: it is pass for that run's observed prompt propagation, while G1 and earlier approximately 310-second delete staleness remain named. This per-run result does not authorize raising the lifetime or erase earlier failed runs.
- **Cleanup / criterion 5:** confirmed from OA1/OA2/OA3 kept logs and OA3 raw cleanup records. OA1's export failure cleaned the created inert Worker and GitHub repo with absence reads; other resource classes were uncreated. Measured runs delete the trigger, prove builds terminal, then delete the connection (second DELETE 404/12022), Access, Worker (404/10007), D1 (404/7404), KV, R2 and repo with absence checks.

The evidence check confirms the promoted durable report's P1 rows, P2 rows and measurements are equal to the raw OA3 report. Its c1 remains fail, with waiver/provenance added separately. Nothing was retroactively invented to turn the red observation green.

### Operator disposition

The earlier OA1 request was granted, followed by explicit OA2 and OA3 extensions recorded in readiness. Those bounded attempts are exhausted. W1 in the brief, dated 2026-10-19 and quoting `Waive the c1 and let's merge it`, now supplies the final acceptance decision instead of another pass. No operator action remains open for this review. No further live run was attempted or requested, and this review created no external resource.

### Verification

All cited logs below were read back with `akrogon log`.

- Current planned unit command: `check recheck-B-unit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-recheck-B-unit-1792428871760-3139174.log` — 16 pass, 0 fail, 52 assertions, after the latest helper changes.
- Current planned typecheck: `check recheck-B-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-recheck-B-typecheck-1792428873175-3139175.log`.
- Setup: `check recheck-B-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-recheck-B-setup-1792428853207-3037088.log` — configured frozen install under the install lock.
- Artifact comparison and inspection: `check recheck-B-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-recheck-B-evidence-1792428871762-3139172.log`.
- Required configured check evidence retained from the committed repair: `check-cheap-1792427975372-2914195.log` is green. No planned runner, package entry, test or assertion was skipped/disabled by the repair. No full-suite rerun was needed after inspecting the retained check and running the affected planned commands above.
- C3 fail-before/pass-after: `check-fix-A-f3-red-1792400784654-4022170.log` fails the new missing-family assertion on the old evaluator; `check-fix-A-f3-green-1792400802112-4104545.log` passes it after the evaluator fix. The current 16-case run confirms it still passes.
- Live recorded commands: `check-cache-proof-live-oa1-1792423713964-706222.log`, `check-cache-proof-live-oa2-1792425936691-1253591.log`, `check-cache-proof-live-oa3-1792427831595-2716310.log`. OA3 exits 1 only for the c1 result now explicitly waived by W1. This is not a failing configured `checks` command or an unrelated-red exemption. No known-red claim is made.

### Repair Test-Change trailers

All three repaired paths match the installed `src/test-files.ts` path rule. Inspected the complete commit messages and changed expectations:

- `a6152c4e5`: test-file trailer cites review-B F3 and done-criterion 3 for the new missing/incomplete/reconstructed-family case. It adds a case and changes no old expectation. Accepted, including the kept red/green proof.
- `416923fc8`: report-module trailer cites F3's run-2 reconstructed expired rows. The evaluator correction addresses that recorded source. Accepted.
- `e4d44685d`: live-script trailer cites the F1-F4 handoff and its capture corrections. Accepted against the brief's unchanged outcomes and appended plan notes.
- `6f9dcf37b` and `02003a038`: live-script trailers cite actual OA2 missing-home-family and UPDATING-baseline evidence. Accepted as capture repairs.
- `153a5267f`: live-script trailer cites the actual OA3 redirect-change age-granularity failure. Accepted with the explicit W1 limit that this last capture repair was not deployed again.
- `2894d2de5` and `993b3b4d3` only bump the granted probe indexes; they alter no existing test expectation. Their targets match the recorded OA1/OA2 bounds.

No new blocking defect introduced by the repair was found. No Nits are held by B, so no reusable-Nit lesson entry is required. No code was edited or committed during this re-check.

## Merge attempt c4d6be5a-e50f-44a0-86be-84e1100a96cc — 2026-10-19

Command-applied rebase target: `7aeed8d5496301af2a45ba3852f83a2f7366ca28`.
Prior reviewed head: `153a5267f8897e2565080ed0b88f58b8bc853e05`.
Applied/tested top: `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`.
Wake: red run `c50cf2ee-cfe1-419a-ba3c-cdc762585142`.

Read the current brief/design, plan, implementation report, both reviews, current config, batch state and merge skill. W1 remains in force for criterion 1, and no live cache proof was rerun. The worktree is clean and HEAD matches the supplied top. No fetch, rebase, code change, test expectation change or direct push was made by B.

Rebase audit: `check merge-B-rebase-map: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-merge-B-rebase-map-1792429408242-3908048.log`, read back with `akrogon log`. `git range-diff 78dfe8cc10d90ca0390e9c95b615b48724d798af..153a5267f8897e2565080ed0b88f58b8bc853e05 7aeed8d5496301af2a45ba3852f83a2f7366ca28..d73b7ba26c0288e1c79f7035f7e7ae7584728de1` maps all 23 commits with `=`. No patch changed during the automatic rebase.

### Initial red result

The command-run merge verification failed in the `verify` merge check. Exact configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `implementation/check-verify-1792429258483-3173035.log`, read with `akrogon log`. Failing nested command: `bun test ./.claude/skills/test-verify/test/` in `test:meta-content-coverage` (whose configured script is `bun test ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`). Output:

```text
test:meta-content-coverage | (fail) (unnamed) [10082.23ms]
test:meta-content-coverage | ^ a beforeEach/afterEach hook timed out for this test.
test:meta-content-coverage | 68 pass
test:meta-content-coverage | 1 fail
```

Judgment: unrelated to the leaf's diff. The failing content-coverage suite and its hooks are untouched. The five changed paths are the three cache-proof scripts/tests, their live README and package.json's addition of two typecheck input files; no content-coverage runner, dependency lockfile or shared fixture changed. The output is a hook timeout, not a failed cache-proof assertion. Under merge Shared endings, B started the one allowed unchanged-head retry with `akrogon verify --attempt c4d6be5a-e50f-44a0-86be-84e1100a96cc`.

### Unchanged-head retry

The retry also exited 1 on the same tested top. Kept log `implementation/check-verify-1792429708017-3902705.log`, read with `akrogon log`. The exact outer command is the `verify` merge-check command quoted above. This time the failed nested command is `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/` (`test:emdash-kit`):

```text
test:emdash-kit | (fail) (unnamed) [8390.49ms]
test:emdash-kit | ^ a beforeEach/afterEach hook timed out for this test.
test:emdash-kit | 128 pass
test:emdash-kit | 1 fail
```

The previously red `test:meta-content-coverage` completed with 0 failures on this retry. The EmDash kit suite, its hooks and fixture inputs are also unchanged by this leaf; the new live proof does not run as part of this suite. No code cause in the leaf diff was found for either timeout, and their unnamed hooks do not establish a named reproducible regression. B therefore started the required `akrogon verify --attempt c4d6be5a-e50f-44a0-86be-84e1100a96cc --known-red` comparison on the unchanged top before taking the final merge ending.

### Base comparison and merge ending

`akrogon verify --attempt c4d6be5a-e50f-44a0-86be-84e1100a96cc --known-red` exited 1: `verify known-red d73b7ba26c0288e1c79f7035f7e7ae7584728de1: fail`.

The head's completed red check is `implementation/check-verify-1792429708017-3902705.log` (the retry above). The fresh base comparison's corresponding configured `verify` command exited 0: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-verify-1792430047141-374592.log`, read with `akrogon log`. The base is `7aeed8d5496301af2a45ba3852f83a2f7366ca28`, the recorded rebase target and current HEAD/origin-main merge-base. Its EmDash kit suite completed with 0 failures and its meta-content-coverage suite completed with 0 failures.

Judgment: the base result does not establish a known-red exemption. Neither head failure names a real failing test; both are unnamed hook timeouts, and neither repeats on this fresh base run. This is insufficient evidence to bypass the required red merge check. It also does not establish a cache-proof product defect. No mechanical code repair or test-expectation correction was made at merge, and no successful merge receipt exists for the tested head.

Return to A via `check.fix` under the current attempt. Rejected rebase base/head: `7aeed8d5496301af2a45ba3852f83a2f7366ca28` / `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`. Reproducing command and exact arguments remain the configured `verify` command quoted above, invoked through `akrogon verify --attempt c4d6be5a-e50f-44a0-86be-84e1100a96cc`; the nested timed-out commands are separately named in the preceding entries. A's repair report must retain this rejected-run evidence and the final rerun base/head plus green result. W1 only accepts the live criterion-1 observation and does not waive these configured merge checks. No push or completion broadcast occurred.

## check.review after red merge — 2026-10-19

Verdict: **fix**. Re-check base `7aeed8d5496301af2a45ba3852f83a2f7366ca28`, prior rejected/reviewed head and current head both `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`. There is no code repair diff, no branch refresh, no new commit and no new Test-Change trailer to judge. The earlier range-diff already confirms that the command-applied rebase retained all leaf patches. Read the current brief/design, plan including notes, both skill references and the appended implementation report. W1 and the prior F1-F4 dispositions remain unchanged. No documented product behavior changed.

### F5: Claimed green rerun does not execute the rejected command or either failed suite

Location: `implementation/report.md`, `Merge-check rerun — 2026-10-19`.

Real source: A's recorded `akrogon verify` leaf run on the rejected head, cited as `implementation/check-cheap-1792430125325-1020666.log`. The report claims this run shows both previously red suites completing with zero failures. Readback shows it ran `framework:verify:cheap`, whose configured command includes neither `test:meta-content-coverage` nor `test:emdash-kit`. Neither suite appears anywhere in the cited log.

Consequence today: the handoff presents the red merge as re-proven without exercising the failures. There is still no green head run of the rejected full `verify` merge check. The earlier green full check `check-verify-1792430047141-374592.log` belongs to the base, not this head, and cannot supply the missing head evidence.

Blocking rule: check-issue's re-check-after-red-merge requirement explicitly requires the rerun command/arguments, base/head and green result. The appended report supplies base/head and a cheap green result, but not a green rerun of the reproducing command. The proof-command equivalence rule also cannot justify this substitution: the two failed suites and most other full-verify cases were dropped. There is no correction record or equivalence evidence, and the commands plainly do not run the same cases.

Required repair: A reruns the actual configured `verify` merge-check command quoted in the preceding merge entry (through `akrogon run-check`, using the printed setup/guard/full `bun run framework:verify` arguments), records its real exit/log plus base/head, and corrects the report's unsupported zero-failure claim. The old merge attempt is finished, so do not reuse its stale `--attempt` token. No product repair, assertion change or newly failing test is required merely to rerun an unchanged command. If the full command is corrected instead, the report must contain the old/new command, reason and evidence that the same cases still run and a deliberate break fails, as required by the current proof-command rule. A cheap-only run is not equivalent.

### Evidence

- Read the cited cheap log completely with `akrogon log`; its suite labels and package.json's `framework:verify:cheap` definition confirm the missing scope. The configured `framework:verify` still reaches `test:meta-content-coverage` through core and `test:emdash-kit` through rest-c. Neither the config nor these definitions changed in this pass.
- `check recheck-B-rerun-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-recheck-B-rerun-scope-1792430176493-1068814.log`, read back with `akrogon log`, prints both suite-presence checks as false and the actual runner definitions. Exit zero means the evidence inspection completed, not that the rejected merge check passed.
- Re-read the two rejected head logs and fresh base log with `akrogon log`: `check-verify-1792429258483-3173035.log` retains the unnamed content-coverage hook failure, `check-verify-1792429708017-3902705.log` retains the unnamed EmDash kit hook failure, and `check-verify-1792430047141-374592.log` has zero failures in both suites on the base.

No additional suite was run by B: there is no code change to test, and the needed reproducing full-merge-check rerun belongs to A's `check.fix` exception. No commit, live action or operator permission was requested. No new product defect or Nit is alleged. F5 is the material evidence gap newly introduced by this repair handoff.

## check.repair F5 — 2026-10-19

Read the latest F5 re-check, earlier finding dispositions, current brief/design, plan, implementation report, config and skill references. Head remains `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`, base `7aeed8d5496301af2a45ba3852f83a2f7366ca28`, worktree clean. There is no new product defect to repair or code/test change to commit. Re-read the kept `check-recheck-B-rerun-scope-1792430176493-1068814.log` with `akrogon log`; it still establishes that the claimed rerun omits both failed suites. No proof, configuration or source changed, so repeating the cheap checks cannot close F5 and adds no useful evidence.

### Handed to A

- **F5:** the missing evidence is a current green recording of the rejected full `verify` merge-check command, plus a corrected report. Existing `akrogon run-check` and the configured setup/guard/`bun run framework:verify` runner can produce it; no machinery is absent. This meets the missing-recording exception, and the skill explicitly reserves a `merge_checks` rerun outside merge to A's `check.fix` pass after a red merge ending. Run the full configured command reproduced in the merge entry above, without the ended attempt token. Preserve its exact command and arguments, actual exit and log, rejected base/head, and rerun base/head in `implementation/report.md`. Replace the unsupported claim that the cheap run executed the two timed-out suites. No code change, new failing test or test expectation correction is required just to record the unchanged full command. A runner correction instead requires the proof-command correction record and equivalence evidence; omitting suites is not equivalent.

No B repair was made, so there is no new repair verification or commit. F1-F4 remain accepted as recorded, W1 remains in force, and no live cache pass is authorized or needed for F5. No operator action is open. Route to `check.fix` for A's required full-command recording rather than mark the missing evidence green.

## Merge attempt c1fe6eb1-a93a-4143-98dd-833709bbe32d — 2026-10-19

Command-applied top and current tested head: `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`. Rebase target/base: `7aeed8d5496301af2a45ba3852f83a2f7366ca28`. The batch holder already had this same base/head, so this attempt introduces no new rebase patch or conflict. Worktree clean, supplied top confirmed, no B commit/fetch/rebase/push. Read the current skill, config, batch, brief/design (including W1), plan, implementation report and reviews.

The report now correctly records A's full-command attempts after F5: both full runs remained red on unnamed hooks, while the isolated EmDash suite passed. These are useful failure records, not a green merge result or an operator waiver of the configured check. W1 still covers only the live c1 result, and no new live proof was run.

### Command-run red result

Wake run `63652da1-0940-4585-9032-b057ad85251b`. Read `implementation/check-verify-1792431865444-2046516.log` using `akrogon log`. The failing configured command is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The nested `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/` run failed with:

```text
test:emdash-kit | (fail) (unnamed) [13966.95ms]
test:emdash-kit | ^ a beforeEach/afterEach hook timed out for this test.
test:emdash-kit | 128 pass
test:emdash-kit | 1 fail
```

Judgment: no cause found in this unchanged five-file leaf diff. The kit test file/hooks/fixtures, full runner and dependency lockfile are untouched; package.json only adds the live proof's two typecheck inputs. B is making the one allowed unchanged-head retry via `akrogon verify --attempt c1fe6eb1-a93a-4143-98dd-833709bbe32d`, not changing the runner, hook timeout or assertions at merge. A proof-command correction, if needed, remains A's responsibility under the skill.

### Green retry

The unchanged-head retry completed successfully: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cache-proof/cache-proof/implementation/check-verify-1792432215653-3261347.log`, then `verify merge d73b7ba26c0288e1c79f7035f7e7ae7584728de1: green`. Read the kept log with `akrogon log`; both EmDash kit and meta-content-coverage completed with 0 failures. This is the full configured merge check, not a cheap-only run or an isolated-suite substitute.

Disposition: initial result **inconsistent**, under the skill's one-retry rule. Initial red log `check-verify-1792431865444-2046516.log` and green retry log `check-verify-1792432215653-3261347.log` are kept on the same base/head. No known-red exemption, code change, runner change, skipped test or widened live grant was used. W1 remains the only live-proof waiver. Proceed to `merged --check` for this attempt. Completion owner is standalone issue cache-proof (#263), with its one leaf brief read before the merge call.
