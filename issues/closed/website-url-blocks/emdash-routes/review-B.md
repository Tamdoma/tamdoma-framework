# Review B: emdash-routes

Base: `c511720e62c873c68df02e115b58bdf96640d002`
Reviewed head: `f071ef6c12de1b88088dce3d37339276d476634d`
Phase: initial `check.review`, slot B. Peer review was not read or consulted. No code changes or commits.
Verdict: **fix**.

## Findings

### F1 — Fix: preserve dedicated custom page files (high)

Location: `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts:688` and `scripts/write-profile.ts:527`.

Realistic source: the planned rule-built conversion fixture's `.page-map.json` binds `/about/team` to `src/pages/about/team.astro` and its custom composition. This is the dedicated CUSTOM-file shape required by dev-build-astro `subroutines/phases/page-assembly.md:136-154,186-206`. The shipped source file contains `<h1>Team</h1>` and `<p>Dedicated deep custom page.</p>`.

Trace: `scanRuleBuilt` adds every bound custom file to `boundCustomFiles`, then to `converterWrites`, which excludes it from `readKeptRoutes`. The write-profile removal loop deletes that file. A conversion of the unchanged planned fixture exits 0 while the dedicated file disappears. Saved probe: `check review-b-custom-preservation: 0 implementation/check-review-b-custom-preservation-1794650585131-2678252.log` (read back with `akrogon log`), reporting `originalBodyMarker:true`, `markedForRemoval:true`, `markedForAdaptation:false`, `convertExit:0`, `existsAfter:false`.

Consequence today: the conversion drops the custom page's existing body and substitutes the seeded bucket rendering. The served test asserts only status 200 for `/about/team`, so it misses this loss. This contradicts plan D5, which explicitly keeps dedicated deep custom files and adapts them with `rewriteStaticRoute`, and criterion 7's requirement that static pages answer as before. The removal is broader than criterion 4's non-storefront root rest files.

Required repair: keep the dedicated custom page on the planned kept-route adaptation path while retaining its bucket/seed entry. Check that the unchanged fixture's dedicated page body survives conversion and is served. Correct the changed `convert.md` claim that all bound custom page files are removed alongside this repair.

### F2 — Fix: restore the guard against unexecuted new tests (medium)

Location: `.claude/hooks/tests/verify-aliases.test.ts:388-391`.

Realistic source: the repository's merge verification enters `framework:verify`. Its script closure never reaches `test:emdash-conversion`, and the new `route-buckets.test.ts` and `served-rest-routes.test.ts` have no other covering command. The product commit adds both exact paths to `allowedOrphans`, bypassing `unwiredNewTests` for them. That existing guard explicitly protects the never-wired regression from issue #447.

Saved trace: `check review-b-test-wiring: 0 implementation/check-review-b-test-wiring-1794650660386-2687680.log` (read back with `akrogon log`) uses the existing `reachableScriptNames` helper and current package manifest: `conversionReached:false`, both new test exemptions `true`. `package.json` is unchanged in this leaf. `unwiredNewTests` at lines 321-336 filters these entries solely because they are allowed.

Consequence today: merge verification can pass when these new conversion/served-route acceptance tests are broken. The cited plan D16 concerns kit docs/fixture placement and authorizes no verification exclusion. No brief outcome or real source contradicts the existing guard's expectation. This is an unsupported weakening of an existing regression assertion, under the check-issue test-change rule.

Required repair: remove the exemptions and include these new tests in the repository's existing verification command graph. A correction of this existing test expectation belongs to A under the repair split.

### F3 — Fix: record offers added after conversion (medium)

Location: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts:184` / `sitemap-builder.ts:145-157`; integration writer `dev-build-emdash/scripts/add-offer.ts:694-728`.

Realistic source: the existing documented `dev-build-emdash` add-offer routes/schema/publish flow adds a later offer to a launched hub. `applyOfferRoutes` writes the dedicated route, entry ID, block registry and cache rules and commits their exact file list, but never changes `route-collections.json`. The changed sitemap now resolves that new collection through `entryPattern`, which returns null for a collection absent from the initial conversion record. Previously it read the collection's database pattern, so this existing action supplied its sitemap path.

Observed through the existing real local hub helpers: `startPublishHub` → `runAddOfferSchema` → `runAddOfferRoutes` → wait for restart → `publishEntry` → anonymous GETs. `check review-b-joined-offer: 0 implementation/check-review-b-joined-offer-1794650892580-2704048.log` (read back with `akrogon log`) reports `offer:autumn-promo`, `offerStatus:200`, `sitemapStatus:200`, `listed:false`, `firstOfferListed:true`, with only `pages`, `spring_sale`, `locations` recorded. No published collection or path was hand-assembled. The helper stops the server and removes the scratch hub and approved build in `finally`; its fixture commits are outside the reviewed worktree.

Consequence today: adding and publishing an indexable offer successfully serves it but silently omits it from the sitemap. This breaks the existing add-offer integration and criterion 6's retained indexable entry-route behavior. The design excludes already-converted site migrations, not offers later added through the supported workflow to a site converted with this implementation.

Required repair: keep the served-route record current when the existing add-offer route writer publishes its files, including the record in its exact commit set. Keep the record-only sitemap rule. Add a regression at this existing local API/HTTP boundary proving the joined offer is listed.

### F4 — Fix: reconcile the offer-pattern assertion and obtain current green proofs (medium)

Location: `.claude/skills/dev-build-emdash/test/route-buckets.test.ts:146`, `scripts/build-seed.ts:347-352`, and `implementation/report.md` proof claims.

The exact planned regression command is red on the reviewed, clean head: `check review-b-conversion: 1 implementation/check-review-b-conversion-1794652364248-2675518.log`, 653 pass / 3 fail across 58 files. Failures are the new offer-pattern assertion, a write-profile beforeEach/afterEach timeout on `env names come from the registry, never the label`, and the new served-route test's 5000ms timeout on `every mapped route answers 200 with its own entry content`.

The offer assertion reproduces in the exact planned focused proof: `check review-b-route-buckets: 1 implementation/check-review-b-route-buckets-1794652363009-3623424.log`, 4 pass / 1 fail. Both logs were read back with `akrogon log`. It expects `spring_sale.urlPattern` to be `/{slug}` but receives `/spring-sale`. The unchanged existing `build-seed.test.ts:306` requires `/spring-sale`; the new `toBucketCollection` offer branch explicitly preserves that existing contract. Thus the leaf's own new acceptance test and its preserved offer contract disagree. This is directly in the leaf diff, not eligible for unrelated/base-red coverage.

Consequence today: the required planned proof and full regression net fail. The old saved 5/5 route-buckets log cannot establish correctness of the current committed result, and the implementation report's all-green/no-unverified-criteria claim is unsupported. The timeouts are also retained as red full-suite evidence, without a known-red or passing-full-suite claim; both execute files changed by this leaf, so no judgment excluding leaf causality has been made.

Required repair: A must reconcile the new offer expectation against the cited existing contract and binding design, since a test-expectation correction is excluded from B's repair authority. Then rerun the planned focused proofs and whole conversion suite on the actual final inputs and update the report. Record and resolve any remaining timeout failure rather than counting this full-suite run as passing. Separate reruns of the complete planned write-profile and served-route files are diagnostic only and do not clear this failed full-suite result. The served-route timeout also reproduces (F5).

### F5 — Fix: make the criterion-7 HTTP proof complete within its test budget (medium)

Location: `.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts:103-117`.

Source and criterion: the exact planned `served-rest` command runs the unchanged criterion-7 fixture through conversion and a real local server, then requests its five family routes. The new test retains Bun's default 5000ms budget for those sequential cold route requests, despite its setup having an explicit longer budget.

Both the complete conversion suite and a focused run fail this same case at 5000ms: `check review-b-served-rest: 1 implementation/check-review-b-served-rest-1794652450991-3644137.log` (7 pass / 1 fail, read back with `akrogon log`), plus F4's full-suite log. The earlier claimed pass took 4212ms for this case and therefore left less than a second of margin. The focused run reaches all other assertions successfully but does not complete this own-entry route proof within its budget.

Consequence today: the planned local HTTP proof cannot currently establish criterion 7, and the same failure makes the planned regression suite red. This is the leaf's new test against its own named acceptance scenario, not an unrelated/base-red failure.

Required repair: make the existing HTTP proof reliably finish on the normal local conversion fixture and rerun its exact planned command on final inputs. If the correction is the test's execution budget, put it on this test using the repository's existing timeout mechanism. No relaxed content/status assertions are justified. Record the current red and final green proof rather than relying on the old pass.

## Evidence and scope

Read the brief, design, complete plan and implementation report. Reviewed the whole base-to-head diff, including kit/runtime docs and `convert.md`, following `docs/reference-index.md`. No `AREA.md` or lesson retirement changed. No operator action, paid call or external mutation was needed. `readiness.yaml` has no grants or retained resources. The local fixture probe removes its scratch directory in `finally`.

The report's head `8d6bfcef87` differs from the reviewed head only by the trailer-only `f071ef6c12` commit. Its old green route-buckets claim conflicts with the current committed result and is not accepted as current proof (F4). The planned proof commands' `./` path spelling differences preserve the same test targets. No planned test or runner was filtered or disabled, except the merge coverage guard bypass in F2.

Read-back of existing saved evidence:

- `check route-buckets: 0 implementation/check-route-buckets-1794649250047-2203189.log`: 5 pass.
- `check route-findings: 0 implementation/check-route-findings-1794649318490-2203977.log`: 55 pass, including legacy regressions and new findings.
- `check served-rest: 0 implementation/check-served-rest-1794649350655-2208410.log`: 8 pass, including query gate, local HTTP conversion, kept storefront, sitemap record-drop and unknown 404.
- Existing configured cheap verification log: `implementation/check-cheap-1794650402415-2649652.log`, green in the implementation receipt/report. No configured check rerun was needed without a code change.

Missing saved proof was checked on the reviewed head after the configured frozen install:

- `check review-b-kit: 0 implementation/check-review-b-kit-1794650634244-2675522.log`: exact planned `bun run test:emdash-kit`, 141 pass, 0 fail. Read back with `akrogon log`.
- `check review-b-conversion: 1 implementation/check-review-b-conversion-1794652364248-2675518.log`: exact planned `bun run test:emdash-conversion`, 653 pass / 3 fail. See F4. No configured full check or merge-check command was run by B.

The passing evidence does not cover F1's preservation failure, F2's merge coverage defect or F3's newly joined offer sitemap omission, and does not override F4/F5's current red proofs. No additional Nits are held. The new tests' cited criterion intent is valid, but F4 and F5 show their proof/expectation defects on the current head.

## Test-Change trailers

Listed from `c511720e62c873c68df02e115b58bdf96640d002..f071ef6c12de1b88088dce3d37339276d476634d`:

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts gains four route-buckets refusal cases; .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts gains the sitemap record-resolution guard; test/emdash-kit/site gains src/emdash/route-collections.json (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts gains four route-buckets refusal cases covering root-rest findings (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts gains the sitemap record-resolution guard asserting route-collections.json and the deleted fallback (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-emdash/test/route-buckets.test.ts new file asserting scan buckets, seed patterns, record content and legacy parity (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-emdash/test/served-rest-routes.test.ts new file running the documented conversion and asserting served routes, sitemap and 404 (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/route-collections.json new fixture record file matching the fixture collections (emdash-routes D16, 2026-11-14)
Test-Change: .claude/hooks/tests/verify-aliases.test.ts allowedOrphans gains the two new conversion test files; test:emdash-conversion reaches no framework:verify step so the unwired-New guard names them without it (plan D16)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/sitemap-builder.ts fixture site re-synced byte-equal to the edited kit sitemap-builder.ts (entryPattern helper) per plan I5
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/pages/sitemap.xml.ts fixture site re-synced byte-equal to the edited kit sitemap pattern (record-based resolveEntryPath) per plan I5
```

Judgment: the route tests and refusal cases cite D18 and criteria 1–7. The baseline addition cites criterion 6's removal of the fallback. The kit fixture sitemap/helper synchronizations implement D14/I5 and preserve the byte-equal fixture contract. New files need no old-expectation citation. The two trailer-only commits add per-path citations without changing any test or proof input. The allowedOrphans citation is insufficient for the reason in F2.

## Operator actions

None.

## Final verification disposition

- `check review-b-route-findings: 0 implementation/check-review-b-route-findings-1794652499005-3644133.log`: the complete exact planned write-profile suite passes 55/55. Read back with `akrogon log`, including the `env names come from the registry, never the label` case. This is narrower diagnostic evidence of timing sensitivity, not a green retry of the full-suite command and not a known-red disposition. The full suite remains red.
- `check review-b-route-buckets: 1 implementation/check-review-b-route-buckets-1794652363009-3623424.log`: the exact planned bucket proof still fails its offer-pattern assertion (F4).
- `check review-b-served-rest: 1 implementation/check-review-b-served-rest-1794652450991-3644137.log`: the exact planned criterion-7 proof still times out in its own-entry request case (F5).
- `check review-b-kit: 0 implementation/check-review-b-kit-1794650634244-2675522.log`: 141/141 pass.

All B runs ended with their own check line and completed exit status. No run was stopped or killed. Current worktree is clean at the reviewed head. The failed regression suite is not accepted through known-red coverage, and no base-red issue is filed. There is a direct leaf cause for the suite's offer assertion failure and repeated leaf-owned criterion-7 proof failure. No duplicate whole-suite run was used to disguise those failures. Five Fixes remain, with no operator action or additional Nit. Final verdict: **fix**; request `check.repair`.

## check.repair — 2026-11-14, slot B

Starting head: `f071ef6c12de1b88088dce3d37339276d476634d`. Read both initial reviews, the brief, design, plan, report and skill references again. A has no Fixes; its Nits remain deferred and are not repair scope. No grants or outside/paid operations are needed.

Repair split: B repairs F1's content preservation and F3's add-offer integration. Each gets one reproduction test committed red, then its own product fix. F2/F4/F5 and F1's document correction go to A as listed below. No design edit, new live authorization or new proof machinery is needed.

## Handed to A

- F2: remove the two unsupported `allowedOrphans` exemptions and wire the new route tests into the existing verification graph. This corrects an existing test expectation, excluded from B's repair authority.
- F4: reconcile the new offer-pattern assertion with the existing `/spring-sale` contract and update the implementation report with current proof results. This corrects a test expectation and material proof claims, excluded from B's repair authority.
- F5: correct the existing served-route proof's execution budget, using the existing Bun test timeout mechanism without relaxing its assertions, and obtain the planned criterion-7 run. This corrects the existing proof's time expectation. B writes only its reproduction tests in repair.
- F1 documentation: correct `subroutines/convert.md`'s bound-custom-file removal claim after B's product repair. Doc/index authorship stays with A under the shared review rule.

- F3 companion test expectation: update `add-offer-publish.test.ts`'s exact route-commit file list to include `src/emdash/route-collections.json`, citing F3's actual committed-record/sitemap defect. B repaired the writer but cannot correct that existing expectation.
- F2 wiring scope: the new F3 reproduction `test/add-offer-sitemap.test.ts` must also be reached by the existing verification graph, alongside the two initially unwired route tests.

### Repair evidence so far

- F1 red reproduction: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1794652725317-3678994.log`, existing fixture `/about/team` served the About entry and lost the dedicated body. Red test commit `f67e6dab6`.
- F1 green reproduction: `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1794652811160-3688942.log`, original body returned and source file retained, 1 pass. The repair keeps custom files out of `converterWrites`, leaves them in bucket membership, and reuses the legacy about-drop decision.
- F3 red reproduction: `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1794652760116-3684038.log`, real supported add-offer flow served the offer but omitted it from the sitemap. Red test commit `116385b71`.
- F3 green reproduction: `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1794652866412-3702293.log`, the new offer and original offer are both listed and the committed record includes both collections, 1 pass. The writer reads the existing generated record, adds/replaces the new root candidate in the existing order, writes atomically and includes the record in its exact commit set. No missing-record fallback or database-pattern read was added.

All four logs were read back with `akrogon log`. The reproduction runs use the existing real local fixtures and cleanup, not outside resources. Product-fix SHAs and planned-proof results follow after the current runs complete.

### Current-head planned proofs

- Product fixes: F1 `88483c462b`, F3 `a6c46ca45f` (current head). Each is separate from its red reproduction commit.
- `check repair-b-served-rest: 0 implementation/check-repair-b-served-rest-1794652941047-3707858.log`: exact planned served command on the repaired head, 9/9 pass. The original A-written query, mapping, own-entry, static, storefront, offer, sitemap and 404 cases all pass, alongside B's F1 reproduction. This supplies a planned proof B did not write for the repairs. F5's existing 5000ms budget is unchanged; this run took 4516ms for the previously timing-out case, so A still owns the timing correction/final regression proof.
- `check repair-b-route-buckets: 1 implementation/check-repair-b-route-buckets-1794653017504-3750323.log`: 4/5 pass; only the already handed-off F4 offer-pattern assertion fails.
- `check repair-b-route-findings: 1 implementation/check-repair-b-route-findings-1794653130138-3750327.log`: 54/55 pass; the security.headers case hits a beforeEach/afterEach timeout. Its legacy fixture path does not enter F1's changed rule-built branch, F3 is not called, and the fixture hooks/security header logic are unchanged. No leaf cause was found for that timeout. One retry of the identical complete planned command was launched alone on the same head under the shared retry rule; its result is recorded below.

The logs above were read back with `akrogon log`.

- `check repair-b-route-findings-retry: 0 implementation/check-repair-b-route-findings-retry-1794653256479-3914475.log`: identical full planned command, args, scope and head, 55/55 pass. Read back with `akrogon log`. Disposition: **inconsistent**, with both the first hook-timeout log and this green retry retained. No known-red cover or base-red filing is needed for a green retry.
- `check repair-b-diff-check: 0 implementation/check-repair-b-diff-check-1794653208892-3935453.log`: repair diff whitespace check passes; read back with `akrogon log`.

B keeps the earlier 141/141 kit proof because neither the sitemap/kit pattern nor its fixture inputs changed in this repair. The whole conversion net remains pending A's F2/F4/F5 and companion expectation corrections, so B does not repeat that already failing 30-minute net before those changes. No `akrogon verify` or `merge_checks` runs for this handoff to `check.fix`, per the skill.

### Final check.repair disposition

Head handed to A: `a6c46ca45fc18f39e4d44d4c93137f7b1cd21c6b`.

F1 product repaired in `88483c462b` after red reproduction commit `f67e6dab68`. F3 product repaired in `a6c46ca45f` after red reproduction commit `116385b71b`. The planned current-head served proof is green (9/9), both new behavioral reproductions are red-before/green-after, and the current-head complete write-profile proof passed 55/55 on its one unchanged-head retry (inconsistent first run retained).

`check repair-b-offer-route-contract: 1 implementation/check-repair-b-offer-route-contract-1794653311822-3963739.log` was read back with `akrogon log`: the existing exact-file-list assertion differs only by the intended `M src/emdash/route-collections.json`. This is the F3 companion expectation already handed to A, not a product defect to undo. It cites the actual supported add-offer source and successful sitemap/committed-record reproduction.

A's remaining work is F2 merge coverage (including the new reproduction file), F4 offer-pattern expectation/current full proof report, F5 the existing HTTP time-budget expectation, F1's convert.md correction, and F3's exact commit-file-list expectation. No other code is handed off. The whole conversion net must be rerun after those corrections. The earlier kit proof is retained, and no configured checks or merge checks were run for the handoff.

No new/widened outside operation, missing proof machinery, missing env value, operator action, temporary helper file, uncommitted worktree change or unfinished run remains. Local test helpers stopped their servers and removed scratch fixtures in their cleanup paths. All runs produced a final check line and ended normally by their own runner verdict. B's repair work is complete within its authority; request `check.fix` for A's exceptions.

## Re-check after check.fix — 2026-11-14, slot B

Prior reviewed base: `c511720e62c873c68df02e115b58bdf96640d002`.
Prior reviewed head: `f071ef6c12de1b88088dce3d37339276d476634d`.
B repair head handed to A: `a6c46ca45fc18f39e4d44d4c93137f7b1cd21c6b`.
Refreshed base: `5ea2048d4a2170ef7393c92f84f90259ecc8f613`.
Post-rebase B repair head: `05098e17022a501bcb12a2b3db5337905f4a1beb`.
Reviewed final head: `8a0ad0d5e8ee95938e18b5834297dd4b6f3dd46d`.
Verdict: **ready**.

### Scope and refresh audit

Re-read the skill and its references, brief, design, full plan including I9, implementation report and earlier review/repair record. Reviewed the repair commits and A's three corrections, not main's commits. No code was edited or committed in this re-check.

B computed the required range-diff itself:

- `check recheck-b-range-diff: 0 implementation/check-recheck-b-range-diff-1794655616675-630815.log`: `git range-diff c511720e62c873c68df02e115b58bdf96640d002..f071ef6c12de1b88088dce3d37339276d476634d 5ea2048d4a2170ef7393c92f84f90259ecc8f613..8a0ad0d5e8ee95938e18b5834297dd4b6f3dd46d`. All four original implementation commits are patch-identical after rebase. The additions are the four B repair commits and three A correction commits.
- `check recheck-b-repair-range: 0 implementation/check-recheck-b-repair-range-1794655654709-631488.log`: comparison of `f071ef6c12..a6c46ca45f` with `10c4f1b67b..05098e1702` confirms all four B repair patches are also identical after rebase. No changed conflict resolution needs additional review.

Both logs were read back with `akrogon log`. A's final repair diff from `05098e1702` is six files: the orphan exemptions, package script wiring, three existing test expectations/budgets and the convert.md claim. No AREA.md, lesson line or history retirement changed. No new operator action, grant, paid call, covered live operation or proof machinery was required.

### Earlier findings

- **F1 resolved:** the dedicated custom file stays on the existing adaptation path while its entry remains in the bucket plan. A corrected convert.md to describe that behavior. The original-body regression and the complete served proof pass on the final head.
- **F2 resolved:** A removed the two exemptions. `test:emdash-routes` reaches `route-buckets.test.ts`, `served-rest-routes.test.ts` and `add-offer-sitemap.test.ts` from `framework:verify:rest-a`, preserving the existing kit unit/E2E lane order and `--isolate`. The unchanged guard now passes without exemptions for these files.
- **F3 resolved:** the supported add-offer writer updates and commits the record. The real HTTP reproduction lists both old and new offers, and A updated the existing exact-file-list assertion solely for the intended metadata file. The full existing add-offer/publish suite passes.
- **F4 resolved:** the new offer seed assertion now matches the existing `/spring-sale` contract pinned by `build-seed.test.ts`. The record keeps its root candidate pattern. The unchanged legacy assertion was preserved. Current focused and whole-suite proofs replace the earlier contradicted green claim.
- **F5 resolved:** A set the existing five-route HTTP test's budget to 120000ms, consistent with the file's local-server test budgets and the observed cold-request timeout. Every content/status assertion remains intact. The exact planned command and full regression net pass.

No new defect introduced by the repair was found. No additional Nit is held, so no lesson/Nit record is required before this ready verdict.

### Final-head evidence

Read back with `akrogon log`:

- `check route-buckets: 0 implementation/check-route-buckets-1794653490556-4022697.log`: 5/5 pass.
- `check served-rest: 0 implementation/check-served-rest-1794653524974-4026800.log`: 9/9 pass, including the original query gate, route/entry mapping, dedicated page preservation, kept storefront, offer, sitemap record-drop and 404 outcomes.
- `check add-offer-suite: 0 implementation/check-add-offer-suite-1794653576892-4033963.log`: 23/23 pass, including the corrected exact commit set, resume, preview and publication checks.
- `check add-offer-sitemap: 0 implementation/check-add-offer-sitemap-1794653615470-4047820.log`: 1/1 pass through the real supported local add-offer flow.
- `check conversion-suite: 0 implementation/check-conversion-suite-1794655536611-4051719.log`: full planned `test:emdash-conversion` net, 658 pass, 0 fail across 59 files. The previously timing-out legacy hook cases and the own-entry route case all pass in this run. No skipped or filtered replacement was used for the full net.
- `check recheck-b-aliases: 0 implementation/check-recheck-b-aliases-1794655676995-632031.log`: B's current-head guard run, 30/30 pass, 220 assertions. The configured frozen install ran before this dependency-using proof.

The final correction commits precede these runs, and there is no later test/helper/fixture edit. The planned proof commands remain equivalent to the original targets. A changed the explicit test deadline, not the proof command or its coverage, so no proof-command substitution is claimed. Original F1/F3 red-before/green-after evidence remains valid because range-diff confirms those repair patches survived the refresh unchanged.

B invoked `akrogon verify` on this clean committed head. It exited 0 and reused receipt `e04a341a-a08a-4c04-b45e-3c69bb46cba2` for tree `4a644589e4f89335124dfee5d962aa8785995898`; B confirmed `git rev-parse HEAD^{tree}` is exactly that tree. This is accepted current configured-check evidence. No merge_checks or duplicate full conversion suite was launched by B in this re-check.

The earlier 141/141 kit evidence remains valid for unchanged kit-pattern/fixture inputs. Old implementation-report sections retain historical wording, but its leading check.fix section identifies the correct final head, corrections and current whole-suite evidence. No material verification claim depends on the superseded old guard decision.

### Current-range Test-Change trailers

Listed from `5ea2048d4a2170ef7393c92f84f90259ecc8f613..8a0ad0d5e8ee95938e18b5834297dd4b6f3dd46d`:

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts gains four route-buckets refusal cases; .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts gains the sitemap record-resolution guard; test/emdash-kit/site gains src/emdash/route-collections.json (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts gains four route-buckets refusal cases covering root-rest findings (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts gains the sitemap record-resolution guard asserting route-collections.json and the deleted fallback (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-emdash/test/route-buckets.test.ts new file asserting scan buckets, seed patterns, record content and legacy parity (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-emdash/test/served-rest-routes.test.ts new file running the documented conversion and asserting served routes, sitemap and 404 (emdash-routes D18, 2026-11-14)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/route-collections.json new fixture record file matching the fixture collections (emdash-routes D16, 2026-11-14)
Test-Change: .claude/hooks/tests/verify-aliases.test.ts allowedOrphans gains the two new conversion test files; test:emdash-conversion reaches no framework:verify step so the unwired-New guard names them without it (plan D16)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/sitemap-builder.ts fixture site re-synced byte-equal to the edited kit sitemap-builder.ts (entryPattern helper) per plan I5
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/pages/sitemap.xml.ts fixture site re-synced byte-equal to the edited kit sitemap pattern (record-based resolveEntryPath) per plan I5
Test-Change: .claude/skills/dev-build-emdash/test/served-rest-routes.test.ts review-B F1: the existing /about/team fixture loses its dedicated body during the documented conversion, contrary to plan D5 and criterion 7
Test-Change: .claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts review-B F3: the supported add-offer schema/routes/publish flow serves autumn-promo but omits it from the record-only sitemap
Test-Change: .claude/skills/dev-build-emdash/test/route-buckets.test.ts review-B F4: spring_sale keeps the existing literal /spring-sale seed urlPattern; the /{slug} row lives in the record, and build-seed.test.ts pins the old contract
Test-Change: .claude/skills/dev-build-emdash/test/served-rest-routes.test.ts review-B F5: the mapped-route HTTP proof gets the file's existing 120s test budget; five sequential cold requests exceeded Bun's 5s default
Test-Change: .claude/skills/dev-build-emdash/test/add-offer-publish.test.ts review-B F3: the route-commit file list gains src/emdash/route-collections.json, which applyOfferRoutes now commits with the offer routes
Test-Change: .claude/hooks/tests/verify-aliases.test.ts review-B F2: removes the two unsupported allowedOrphans exemptions so the new tests must be wired
```

Judgment: the new reproduction trailers cite the concrete F1/F3 source and retained red/green evidence. A's F4 trailer cites the existing literal offer-pattern contract, F5 cites the observed 5000ms HTTP timeout, and the F3 companion cites the actual newly committed record. F2 removes the unsupported exemption and restores the existing guard contract. The original trailer-only citations and fixture syncs are unchanged by the refresh. The historical exemption trailer is superseded by the correction, not accepted as a reason to retain the bypass. No assertion or fixture was weakened without a cited source, and all original content/status checks remain.

### Re-check result

All five Fixes and both companion corrections are closed. No operator action, unresolved proof gap, new blocking finding, uncommitted worktree change or unfinished run remains. Request `merge` with verdict **ready**.

## Merge wake=red — 2026-11-14, slot B

Attempt: `4db533a3-d3c5-4ff2-b085-1476c6b411eb`.
Prior reviewed head: `8a0ad0d5e8ee95938e18b5834297dd4b6f3dd46d`.
Command-applied rebase target: `5fa2e7b3f02db40c71673904e3ac52d9bce1a25f`.
Rejected/tested top: `dc6605ece0702dbe8b87f5788218642a09b8d780`.
Land run: `434b41d2-3db9-4e60-8c9f-9e6a37a7539f`.

Read the merge skill, lifecycle rules, brief, design, plan, report and review records again. The worktree is the applied top and is clean. No fetch, rebase or direct push is performed by B.

The configured merge command was `bun run framework:verify` (expanded by its package alias to `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`). Its failing nested unit is `bun run skills:typecheck`, which invokes `tsc --noEmit -p tsconfig.skills.json`.

Initial kept log: `implementation/check-verify-1794655868536-638713.log`, exit 2, read back with `akrogon log`. Relevant output:

```text
skills:typecheck | .claude/skills/dev-build-emdash/scripts/lib/route-families.ts(833,92): error TS2345: Argument of type 'Set<string>' is not assignable to parameter of type 'readonly string[]'.
verify-stage framework:verify:cheap wall_time=19.9s exit_code=2
verify-stage framework:verify:core not_run
```

Cause: the leaf's new root-rest scan passes `boundStorefrontFiles: Set<string>` to `dataImportSkips`, whose parameter is declared `readonly string[]`. The other caller passes an empty array. The helper only iterates that parameter, so its actual contract is `Iterable<string>`. This is a deterministic leaf-owned type-check defect, not an unrelated/base-red and not a test expectation or proof-command correction. B will make the allowed mechanical type-only repair, with no runtime logic or test changes, and rerun merge verification under the same attempt. The existing compiler check catches the error; no new test or fallback is added.

- `check merge-b-range-diff: 0 implementation/check-merge-b-range-diff-1794656041802-658370.log`: all 11 reviewed patches are identical after the command-applied rebase from `5ea2048d4a..8a0ad0d5e8` to `5fa2e7b3f0..dc6605ece0`. Read back with `akrogon log`.
- `check merge-b-type-red: 2 implementation/check-merge-b-type-red-1794656012831-657717.log`: `bun run skills:typecheck` on the rejected top reproduces the exact TS2345 error.
- `check merge-b-type-green: 0 implementation/check-merge-b-type-green-1794656055525-658685.log`: the identical command passes after the type-only signature correction. Both logs were read back with `akrogon log`.
- Mechanical repair commit: `2c02bf12b59521c2181ff37446ea483545cf535a`. Exactly one parameter type changed from `readonly string[]` to `Iterable<string>`. Both callers remain valid, and the emitted runtime behavior is unchanged. No test, fixture, expectation, config, version, schema, document or locked decision was altered.

Full merge verification is now running on that committed head via `akrogon verify --attempt 4db533a3-d3c5-4ff2-b085-1476c6b411eb`. The rejected cheap stage/core-not-run result is retained and is not counted as passing.

### Green merge verification after mechanical repair

`akrogon verify --attempt 4db533a3-d3c5-4ff2-b085-1476c6b411eb` completed with exit 0 on committed head `2c02bf12b59521c2181ff37446ea483545cf535a` (tree `f366d1620644238729144bad5eba537f66bbbb02`). Receipt/run: `20258208-fca1-40a3-99d4-0701a80c5bb6`.

Kept full configured command: `verify verify: 0 implementation/check-verify-1794656664592-659438.log`, read back with `akrogon log`. Both cheap and core stages completed green. The EmDash lane's 15 route tests across three files passed, including dedicated page preservation, storefront routing and the joined-offer sitemap regression. The kit unit/browser lane also completed before them. No remaining red or known-red coverage is claimed, and the rejected pre-repair core-not-run status is superseded only by this completed run.

Completion context gathered: `website-url-blocks/ISSUE.md` and both leaf briefs, `block-changes/brief.md` and `emdash-routes/brief.md`. The companion leaf is already merged. The completion notice will cover both the address collision/depth checks and the EmDash conversion/serving outcomes if the owner's completion line is printed.

Merge gate: `akrogon phase emdash-routes merged --slot B --check --attempt 4db533a3-d3c5-4ff2-b085-1476c6b411eb` returned `ok` on the green committed head. Proceeding to the command-owned fast-forward push and completion.
