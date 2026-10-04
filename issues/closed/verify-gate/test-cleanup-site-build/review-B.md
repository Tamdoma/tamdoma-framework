# Review B — 2026-10-03

Base: `23fe386316be7f45e4d79e3eb171c936653a109c`
Reviewed head: `b107a56ade314324485be0862c1d98e38ff234fa`
Verdict: **fix**

Initial blind review. Debate is off, so no positions/rebuttal artifacts are expected. No peer review read. No code edited or commits made.

## Verification

Read brief, plan, design, implementation report and U1/U2/U3 verdict evidence, standing design, ponytail guidance, reference index, skills AREA, changed-behavior docs and whole diff. No AREA.md is changed or deleted in this diff.

- Re-ran `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity`: exit 0, 17 pass / 0 fail.
- Re-ran `bun run contracts:verify`: exit 0, contracts ok. Warnings concern unchanged test-audit-backlink-portfolio output declarations.
- Re-ran `bun run test:sb-bootstrap-image-slots`: exit 0, 29 pass / 0 fail across 8 files.
- Re-ran `bun run test:sb-runner-reporting`: exit 0, 28 pass / 0 fail, 94 assertions, 20.03 seconds.
- Reused report evidence for the remaining owned commands and hooks:selftest. Read `/tmp/akrogon-1000/test-cleanup-site-bu-a1485cbf784c/final/summary.txt`: each of its 63 commands is PASS, followed by DONE. Report records hooks:selftest as 2059 pass / 0 fail. No reason to rerun the entire retained group or merge_checks.
- Swapped both pitch-motion-mount fixture directories in a temporary copy of the unchanged reviewed script. Exit 1, output only `positive pitch-motion-mount fixture should pass`; negative case not reported. Scratch removed by TemporaryDirectory cleanup.
- Listed all eight test paths named in bootstrap `kit/quickref.md` from repository root. Seven exist. `./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js` is MISSING. Its documented command exits 1: `Test filter "./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js" had no matches`.
- Working tree remains clean. No external services, credentials or mutations required. Status has no Missing lines.

## Fixes

### F1 — Deleted test remains a mandatory documented command

Location: `.claude/skills/design-bootstrap-image-slots/kit/quickref.md:50`.

Real source: bootstrap SKILL.md Step 6 directs the executing agent to the harness named in this quick reference and tells it to HALT on any check failure. The quick reference still invokes the deleted schema-and-data test. Live root-path listing and command result above establish the dead pointer.

Consequence today: an agent following the supported bootstrap verification procedure hits exit 1 and halts on a nonexistent test. The report's claim that no doc claims name deleted files is false.

Hits: plan Doc surface and brief requirement that replacement proofs remain usable after removal. Update the quick reference to a surviving verification command and correct the report's doc-surface evidence. Follow the existing SKILL → quickref pointer rather than treating SKILL grep alone as the doc audit.

### F2 — All-failure migration leaves owned runners fail-fast

Locations: `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js:116-132`, `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts:83-86`, and the same terminating assertion pattern in offer-privacy, offer-reservation and offer-scoping runners.

Source/criterion: brief explicitly requires runners in the group that stop at their first failure to report every failure. Criterion 3 requires a test proving each changed runner reports two failing cases and exits nonzero. The new pitch self-test is itself a changed multi-case runner. The four offer runners are newly retained and registered owned runners, not excluded files.

Consequence today: the pitch self-test returns after the positive failure, suppressing the negative failure. Swapping its real pass/fail projects produces two wrong outcomes but prints only the positive one (evidence above). Its reporting proof is absent from runner-reporting.test.js. Each offer runner's assert exits the process inside its case loop, suppressing later failing cases. Green clean-case runs do not demonstrate this outcome.

Repair the fail-fast runners and add the smallest two-failure proof for each changed runner. The registered suite and clean commands should still pass. No unrelated production checker changes are needed.

### F3 — Removed-check mappings lack the required seeded proof

Locations: implementation/report.md old-to-new table, primitives and scaffold rows; implementation/verdicts-u3.md mapping table and schema-and-data row.

Source/criterion: done-criterion 2 explicitly requires a surviving or added test to fail on a seeded break for every removed/replaced/advisory check. The report instead records `n/a` for primitives and scaffold. `golden bytes already asserted` and `no named consumer` are judgments, not fail-before/pass-after evidence. The schema-and-data file's four distinct outcomes are mapped to one missing-prompt taxonomy case, which does not establish replacement coverage for schema restrictions, library-version handling, axis data and background weights.

Consequence today: removal is declared proven without showing that the named survivors detect the removed behavior. The primitives catching command even targets the trimmed primitives file, while its claimed survivors are compositions and golden-fixtures.

Provide a behavior-specific seeded/clean result and runnable catching command for each removal batch. Where there truly is no guarantee to seed, resolve that conflict with the criterion through A's plan/design handling instead of declaring the criterion verified. Do not add meaningless tests merely to fill the table. Correct `Unverified criteria: None` until the proof exists.

### F4 — Verdict evidence does not complete the requested outcome audit

Locations: implementation/verdicts-u1.md (whole-runner keep rows), verdicts-u3.md (whole-suite keep rows and whole-file deletion), and verdicts-u2.md offer forms/privacy/scoping rows.

Source/criterion: the brief and D1 require judgment of the distinct assertions/scenarios by whether a real guarantee breaking would be caught. D2 applies that same question before registering orphans. Design Q1 specifically calls out test-local copies as replacement candidates and missing evidence as open, unchanged.

Concrete gap: U1 gives a single keep verdict to the canonical-data runner although it mixes real verifier subprocesses, shared navigation helpers, test-local `projectCountyGroupedCities` / `assertNoPropsMismatch` / `detectCanonicalEnumeration`, and prose regex assertions. U2 keeps the offer-forms wiring model as a money proof and now registers it as blocking, but `wireOfferForms` is defined only in the test runner and emits the pages/form merge that the runner then asserts. The runtime workflow is agent-executed page-assembly/forms-declaration docs. No surviving real-output proof or justified agreement proof is named for that local copy. U3 labels all four schema-and-data scenarios change detectors as one batch without showing which source makes their old expectations invalid or which surviving test covers each distinct guarantee.

Consequence today: this cleanup newly adds blocking checks of test-local behavior while claiming they prove real workflow outcomes, and removes other checks on an unsupported blanket judgment. Passing tests alone cannot settle that question. This is missing substantive judgment, not a request for exact prose or table formatting.

Complete the outcome-level judgments for these mixed checks and the remaining suite-level summaries. Name real consumers/contracts and actual surviving tests. Split mixed verdicts, replace local-copy checks where required, and leave genuinely unresolved rows open and unchanged under the locked design. Changes to old expectations need cited source evidence.

## Test-Change trailers in target..HEAD

All trailers below occur on metadata commit `b107a56ade314324485be0862c1d98e38ff234fa`; the implementation commits contain none. Rule checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`, including paths below test/ and deleted helpers.

| Exact path | Trailer citation and judgment |
|---|---|
| `.claude/skills/design-bootstrap-image-slots/test/helpers/manifest-validator.mjs` | `verdicts-u3 merge→delete: replaced by Ajv manifest-validator.test.js`. A real schema validator replaces the test-local copy; schema path is a valid source. |
| `.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js` | `verdicts-u3 keep: rewritten to Ajv vs image-manifest.schema.json`. Grounded in the live manifest schema contract, with seeded missing drop_path evidence. |
| `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` | `verdicts-u3 keep: updated to schema 1.1.0 + --canonical-path contract`. Producer schema, token gate CLI, and current slot taxonomy are real sources for fixture updates. |
| `.claude/skills/design-bootstrap-image-slots/test/primitives.test.js` | `verdicts-u3 keep: trimmed pinned-output rows, coverage kept`. Insufficient deletion evidence: generic coverage claim and no seeded proof; F3/F4. |
| `.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js` | `verdicts-u3 keep: prose-grep rows removed, no consumer`. Prose grep removal is consistent with outcome judgment, but mandatory criterion-2 mapping is unresolved; F3. |
| `.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js` | `verdicts-u3 delete: all rows change detectors, proofs land in manifest-validator+pipeline-contract`. Blanket judgment does not establish source or equivalence for four outcomes; F3/F4. |
| `.claude/skills/design-bootstrap-image-slots/test/slot-plan-parity.test.js` | `verdicts-u3 keep: fixtures updated to schema 1.1.0`. Producer persona schema is the source; expectations remain parity-based. |
| `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` | `verdicts-u2 keep: per-run BROWSER_CORE_RUNTIME_DIR, criterion-3 runner stays aggregate`. Real shared-profile lock/pin failure is documented in report/commit; assertions retained. |
| `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/run-fixtures.ts` | `verdicts-u3 merge→delete: redundant with deploy-core.test.ts gate-wiring loop over same 31 cases`. Survivor named and fixture expectation flip recorded fail/clean. |
| `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` | `verdicts-u3 keep: fixture creates project_root so git remote exits 128 not ENOENT`. Existing git invocation contract is the source; assertion unchanged. |

## Nits and operator actions

None. All four Fixes concern this leaf's requested outcome or its deletion, not unrelated red-on-base behavior. No base rerun disposition is needed.

## check.repair — 2026-10-03

Repair start: `b107a56ade314324485be0862c1d98e38ff234fa`.
Code after repairs: `7044eeaf6`.

- F1 repaired in `a1618b8cd`. Before: quickref invoked deleted `schema-and-data.test.js`, exit 1/no matches. After: its harness block invokes `bun run test:sb-bootstrap-image-slots`, exit 0 (initially 29 tests, now 36 after F3). Report's doc claim corrected. The command replaces the per-file list with the existing registered whole suite, including slot-plan parity.
- F2 pitch runner repaired by regression commit `a2407a4bd` then fix commit `62437a135`. Command: `bun test ./.claude/skills/dev-build-astro/test/runner-reporting/pitch-motion-mount.test.js`. Before fix: 0 pass / 1 fail, expected stderr to contain `fail-no-mount`, received only `positive pitch-motion-mount fixture should pass`. After fix: 1 pass / 0 fail, four assertions. Test copies the actual script and fixture tree outside the repo, verifies clean exit 0, swaps both cases, and asserts exit 1 with both case names. Scratch removed on success/failure. Production checker unchanged. `bun run test:sb-pitch-motion-mount` also exits 0.
- F3 repaired in `7044eeaf6` by restoring primitives/scaffold/schema-and-data assertions exactly from the base, leaving unsupported deletions open and unchanged under brief/plan D1. No meaningless seeded proof or acceptance change added. Before: 29 bootstrap tests and three unsupported removal batches. After: 36 bootstrap tests across nine files, all pass, and only the Ajv validator replacement and duplicate workers runner removal remain in the mapping. Current report and U3 verdicts corrected. Original schema constants, vocabulary/weights, primitive expectations and targeted-subroutine checks now run unchanged pending A's substantive audit.
- Both remaining replacement batches re-proven with real fixture seeds. Removing `pages[0].slots[0].drop_path` from the golden manifest yields exit 1; restored bytes yield exit 0 using `bun test ./.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js`. Flipping `01-clean-added-offer/expect.json` pass yields exit 1; restored bytes yield exit 0 using `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: 01-clean-added-offer'`. Logs: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/implementation/check-repair-B-evidence/{manifest,workers}-{seeded,clean}.log`. Both fixture files restored byte-for-byte in finally blocks.

### Handed to A

- F2 (remaining): offer-forms, offer-privacy, offer-reservation and offer-scoping aggregation are missing planned units. They were retained and registered without the required fail-fast migration or reporting proofs. A must complete those units after settling their mixed outcome judgments.
- F4: the group-wide scenario audit, including test-local copies and exact/prose assertions, is too large for this repair pass and requires revisiting the implementation verdicts across the owned group. Restoring the unsupported deletions settles F3 but does not substitute for that audit.

No operator actions. No plan/design edits. The check-issue repair rule excludes “missing planned units” and “work B judges too large for its pass” from B's repairs, so these items route to A's check.fix.

### Repair Test-Change trailers

`7044eeaf6` has one final-block trailer for each restored test path: primitives.test.js, scaffold.test.js and schema-and-data.test.js under `.claude/skills/design-bootstrap-image-slots/test/`. Each cites the brief missing-evidence rule and plan D1 requiring unresolved checks to run unchanged. The new reporting test is a new file, so it requires no existing-test trailer. No other repair commit changes an existing test-path file.

### Final repair verification

At head `7044eeaf6`, all 63 owned scripts exit 0 alone. All five configured checks entries (parity, contracts, test, test_changed, selftest) exit 0. Summary and individual terminal logs: `implementation/check-repair-B-evidence/summary.txt` (68 completed command results). Hooks selftest: 2059 pass / 0 fail, 128.33 seconds. Bootstrap: 36 pass / 0 fail across nine files. Runner reporting: 29 pass / 0 fail, 98 assertions across two files. MPA reporting meta-test passes. Both replacement fixture seeds have exit 1, restored clean runs exit 0.

Criterion 1 and criterion 4 pass. Criterion 2 is proven for the two remaining replacement batches; unsupported removals were restored and remain open. The repaired pitch part of criterion 3 passes, along with existing reporting proofs. Full runner-migration outcome and outcome audit remain incomplete only in the F2/F4 handoff above. No merge_checks run. No unrelated red checks, so no detached-base comparison required. Working tree clean, restored fixture bytes verified by git status, and temporary reproduction trees removed.

## Re-check after check.fix — 2026-10-03

Repair base: `7044eeaf6760e2f2f678df638c8cf496fc72ca84`.
Reviewed head: `4e18bedc526305bfa14e057e8b589a41470f39de`.
Inspected only A's repair diff (15 files), new U5/U6/U7 audit evidence, affected docs and original outstanding findings. Verdict: **fix**.

### Verification

- `bun run test:sb-offer-reporting`: exit 0, 4 pass / 0 fail, 18 assertions. Each runs the actual runner clean then with two failing fixture cases and checks both names. Offer assertion failures now aggregate through specific CaseFailure and scratch cleanup runs in finally.
- `bun run test:sb-cf-domain-meta`: exit 0; two case failures reported.
- `bun run test:sb-lens-meta`: exit 0; two case failures reported. Its scratch omits integrations/lens/config.yaml, so the pre-repair runner aborts on that missing real dependency before reporting; the repaired runner records the group failure and continues. This is not evidence of a leaf check red on base, just a scratch comparison of the changed reporting path.
- `bun run test:cf-domain-purchase:fixtures`: exit 0, all 40 named cases PASS.
- `bun run test:lens-connector`: exit 0, 52/52 cases pass.
- `bun run test:sb-bootstrap-image-slots`: exit 0, 35 pass / 0 fail across nine files.
- `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity`: exit 0, 17 pass / 0 fail.
- `bun run contracts:verify`: exit 0, contracts ok, unchanged backlink-portfolio warnings.
- Reused A's affected-runner clean logs under `$TMPDIR/final/fix-*.log` and reported hooks:selftest 2059/0. No unrelated whole-group or merge-check rerun.
- Isolated schema proof: copied the actual bootstrap skill/tests into TMPDIR scratch, symlinked the other real repository dependencies, and ran the entire bootstrap test directory. Clean schema: exit 0, 35 pass. Remove only aspect_tolerance_pct.const: exit 0, 35 pass. Restore then remove only dimensions_tolerance_pct.const: exit 0, 35 pass. All scratch trees removed. Earlier incomplete diagnostic copies were missing workspaces dependency and are not used as evidence.
- No AREA.md changes in this repair. No documented runtime behavior changes. No worktree mutations or commits during re-check; git status remains clean.

### Earlier findings

F1 remains resolved: quickref names the existing registered bootstrap suite.
F2 is resolved: the four omitted offer runner units now aggregate assertion failures and have registered clean/two-failure proofs; B's pitch repair remains intact.
F3's unsupported deletions were restored by B. A has since reintroduced schema-row removals, introducing F5 below. Other retained replacement batches keep their prior proof.
F4 is partly improved by scenario-level descriptions, but remains unresolved as follows.

### F4 — Named local copies are still incorrectly judged as workflow proofs

Current evidence: verdicts-u5.md wireOfferForms / applyPrivacySplit / runChain keep rows, and verdicts-u6.md projectCountyGroupedCities / assertNoPropsMismatch / detectCanonicalEnumeration keep rows. U6 explicitly admits these test only their own heuristics, not the agent's adherence to the procedures. U5 labels copied page/form generation as a data/money proof of an agent-executed workflow.

Source: the real page-assembly/forms-declaration/canonical-data procedures are executed from their docs. The functions whose output these checks assert live only in the test harness. DOC_CONTRACTS searches for selected literals and does not compare the test-local algorithm with the real execution or its output. Naming the mirrored document therefore supplies no agreement proof. The standing design requires a kept second rule copy to have an agreement test. Locked design Q1 says **merge or replace** when the proof is a test-local copy, rather than making a named copy an exception to the outcome question.

Consequence today: the audit still claims these checks catch real workflow errors, although the asserted writes and heuristic decisions are made by the test itself. The newly registered gates give a false proof of the named workflow guarantees. This is the original unresolved F4, not a new demand to build a runnable agent procedure or to use an exact table format.

Resolve those judgments under the locked rules. Where evidence is missing, use open and run unchanged, with the limitation accurately stated. A keep/replace judgment needs a real surviving proof or the required agreement evidence. Do not reinterpret Q1 as permitting a local-copy keep merely because its document is named. The retained variantRedirect echo is likewise still unresolved, as the report itself acknowledges.

### F5 — Repair deletes tolerance guards that no survivor catches

Introduced in `800c9dd1f`, `.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js`: the assertions requiring aspect_tolerance_pct.const=2 and dimensions_tolerance_pct.const=5 are deleted. U7 claims golden-manifest validation plus pipeline output replace them.

Source/criterion: the deleted assertions guard the live image-manifest.schema.json contract, and done-criterion 2 requires the surviving proof to fail on a seeded break of every removed/replaced check. A manifest containing the allowed value still validates after its const restriction is removed, so the positive golden test does not prove rejection of other values.

Consequence today: the complete surviving bootstrap suite stays green when either restriction is removed, as the isolated clean/one-seed-at-a-time runs above demonstrate. The old assertions would fail for either seed. A's combined schema-seeded.log reports only missing drop_path; combining that break with removal of a tolerance const did not prove the tolerance check was replaced.

Restore the unresolved guards, or add independent behavior tests rejecting out-of-contract tolerance values and show each individual const-removal seed turns them red. Update the mapping with each actual catching proof. This is a new defect introduced by the repair, and cannot be dismissed as a coverage-style preference because criterion 2 explicitly requires that result.

### Repair Test-Change trailer judgments

- `9f262106f`: four offer run-fixtures.ts trailers cite the original F2 fail-fast source and aggregation repair. Assertion expectations are retained. Their reference to criterion 2 instead of 3 is a harmless numbering error; the actual outcome and reporting proof are clear.
- `800c9dd1f`: manifest-validator.test.js extends the actual schema boundary tests and is grounded in the schema contract. schema-and-data.test.js cites proposed merges and seeds, but the tolerance part fails the cited proof (F5). dev-cf-domain-purchase/test/run-fixtures.ts cites the reporting criterion and actual fail-fast source. The lens script also has a reporting trailer, although src/test-files.ts does not classify that scripts/ path as an old test file.
- `4e18bedc5`: package wiring introduces three named registered meta commands and preserves contract traversal. No old test file change in this commit.

No operator actions. Re-check disposition: request check.repair for unresolved F4 and new F5. No new blockers outside the repair diff.

## check.repair round 2 — 2026-10-03

Repair start: `4e18bedc526305bfa14e057e8b589a41470f39de`.
Code after repair: `37134335d`.

F4 repaired in the authoritative review artifacts, with no code or plan/design change. Before: U5 said test-local models were kept as named copy proofs, and U6 said the local copies were kept under Q1 despite admitting they did not verify agent adherence. After: all identified copied workflow/model outputs, unsupported doc-literal workflow checks and variantRedirect echo are open and run unchanged. The real reserveOffer boundary and reporting tests remain kept. U6's three local heuristics are open with the missing agreement evidence stated. U1/U2 coarse summaries and report claims now agree with the final U5/U6 judgments. This applies D1's existing missing-evidence disposition and closes the false proof claim without inventing a runnable agent procedure or removing unsupported checks. No repository-source commit is needed for this pass-artifact correction.

F5 repaired in `967a10549`, restoring the original schema contract test from the leaf base rather than claiming an unproven replacement. Its Test-Change trailer cites F5, criterion 2 and D1. Before repair: full bootstrap suite exit 0 / 35 pass for clean schema and each independent tolerance-const removal (re-check evidence above). After repair: `bun test ./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js` exits 1 for aspect_tolerance_pct.const removal and separately exits 1 for dimensions_tolerance_pct.const removal; each restored clean schema exits 0 / 3 pass. Original schema checks remain open and unchanged until replacement evidence exists. The unproven schema-pin removal row is removed from the current old-to-new mapping. There is no schema behavior change, new API or adjacent refactor.

Remaining replacement proof reruns: manifest golden drop_path deletion → exit 1 / restored → exit 0; Workers fixture expected verdict flip → exit 1 / restored → exit 0; background weights unknown registry key → exit 1 / restored → exit 0. The kept pipeline library-version drift case also passes and confirms the real bootstrap rejects mismatched prior-manifest versions. All temporary edits are restored byte-for-byte in finally blocks, and git status is clean afterward. Logs are under `$TMPDIR/repair-B-round2-3s5o23vn` pending durable evidence copy.

No Handed to A items and no operator actions remain. Both Fixes from the latest re-check are repaired within B's scope. Full done-criterion and configured-check verification is running; merge_checks are left to merge.

F4 additional repair in `37134335d`: restore the original shared-library version-file assertions under D1. The runtime stale-manifest rejection test passes, but is not test-red equivalence evidence for the removed pins. U7 now marks that row open and unchanged and removes its unsupported replacement mapping. Clean schema-and-data now reports 4 pass / 0 fail. The final Test-Change trailer cites F4, D1 and the missing real surviving proof.

### Final round-2 verification

Final source head: `37134335dd418a931f5a315871bc7ee4bde8c01b`. All 66 owned commands and five configured checks exit 0, with 71 completed results in `implementation/check-repair-B-round2-evidence/summary.txt`. All terminal logs, independent tolerance seeds, three replacement seeds and restored clean runs are saved alongside it. Hooks selftest: 2059 pass / 0 fail. Bootstrap: 37 pass / 0 fail across nine files. Runner reporting: 29 pass / 0 fail. Offer reporting: 4 pass / 0 fail. Domain, lens and MPA reporting meta-tests pass.

Done-criterion 1: all owned commands pass alone. Criterion 2: each of the three remaining replacement rows has seeded exit 1 and restored exit 0; unsupported schema/version removals remain open and restored. Criterion 3: all changed runners have passing registered two-failure reporting proofs. Criterion 4: contracts and parity pass. Every configured checks entry passes. No merge_checks run and no unrelated red check requires a detached-base comparison. The last version-pin restoration occurred before the full bootstrap command ran; earlier shared checks do not consume that assertion and remain valid.

F1–F5 are resolved. No Handed to A items or operator actions remain. Working tree is clean, seeds were restored in finally blocks, and scratch copies were removed. Request merge as slot B.

Phase result: `akrogon phase test-cleanup-site-build merge --slot B` printed `moved merge`.

## Merge — 2026-10-03

Prior reviewed head: `37134335dd418a931f5a315871bc7ee4bde8c01b`. Old base: `23fe386316be7f45e4d79e3eb171c936653a109c`. Rebase target/refreshed AKROGON_BASE: `481402d9d8f78c77d4d9325d404949e2984e8290` (origin/main). Resolved head: `39c4e90e979461d9c11777283f7be7f2a11beb79`. Package conflicts retain main's fast/full sequential aliases and all current steps, adding this leaf's owned registrations and three reporting registrations. A second registration-block conflict was missed before continuation, then corrected in scoped commit `39c4e90e9` before any checks. Package JSON validates. Range-diff recorded at `/tmp/akrogon-1000/test-cleanup-site-bu-a1485cbf784c/merge-B-xudw626i/range-diff.txt`, to be saved with final evidence.

Initial rebased hooks:selftest failed: 2051 pass / 1 fail, verify-aliases required historical wrapper names motion-coverage/redirect-continuity/sitemap-finalizer after they became composition aliases. This test also rejected all new registrations, contradicting site-build D2 and verify-aliases brief criterion 1 (no step lost, not no step added). Merge-skill wrong-test exception applies. Fixed in `1c0f8720e` with the cited-source Test-Change trailer. It now checks preserved required effective steps, expands current composition aliases and allows additions. Fail-before log: merge-B-xudw626i/selftest.log. Fixed test: 5 pass; removal of retained index-urls command produces exit 1, restored command exit 0. Seed logs saved with initial evidence. No runtime command lost or test made advisory.

Rerun final head: `1c0f8720ee460b45acedcede37cbef62fad5b62c`. Rebase target unchanged. All checks and merge_checks rerunning after this fix.

### Merge result: repair required

Rebased head: `1c0f8720ee460b45acedcede37cbef62fad5b62c`. Rebase target: `481402d9d8f78c77d4d9325d404949e2984e8290`. All five configured checks pass. `bun run framework:verify` completes with exit 1. Only failed child step: hooks:verify-mojibake. Terminal failure:

```text
framework:verify:core | hooks:verify-mojibake                          | FAIL .claude/skills/dev-build-astro/test/emdash-kit/site/node_modules/iconv-lite/README.md:112 -> Untranslatable characters are set to � or ?. No transliteration is currently supported.
framework:verify:core | hooks:verify-mojibake                          | Found 1 suspicious mojibake lines
framework:verify:core | hooks:verify-mojibake                          | Exited with code 1
framework:verify:core | Exited with code 1
error: script "framework:verify" exited with code 1
```

The scanner reaches installed dependency documentation under the real EmDash fixture dependency tree. iconv-lite README intentionally describes untranslatable characters using U+FFFD. This dependency tree is installed by the owned EmDash test commands, so removing it before verification would mask the repeatable integration problem. Repair the scan boundary to distinguish project content from installed dependency content without suppressing actual project mojibake. No merge push attempted.

Evidence: `implementation/merge-B-evidence/{initial,final}/` includes every check log, summary and range-diff. Final guarded run finished every step; renderer 128/0, owned bootstrap 37/0 and reporting tests pass. Lighthouse warnings did not fail their suite. The scan/context test also regenerated context-loading-coverage.md with dependency rows. Its generated bytes are saved at `implementation/merge-B-evidence/generated-context-loading-coverage.md`; only this run-generated tracked output was restored to HEAD before handoff. Working tree clean. No merge_checks rerun or detached-base claim is made.

Phase result: `akrogon phase test-cleanup-site-build check.fix --slot B` printed `moved check.fix`.

## Re-check after merge-requested repair — 2026-10-03

Repair base: `1c0f8720e`. Reviewed head: `5d3f0b5f3ef44b829c7997242e2f50ef5e0f2a60`. Only repair diff inspected: two scanner files, four inserted/changed lines. Verdict: **ready**.

The merge failure is resolved. scan-mojibake prunes node_modules directories before descending; the same boundary in scan-context-loading prevents installed dependency SKILL.md files from entering project coverage. Both retain project validation and preserve all existing assertions and patterns. The installed EmDash dependencies remain present while both real registered scanner commands exit 0. No AREA.md changes or documented runtime behavior changes.

Verification logs: `implementation/recheck-B-scan-evidence/`. Isolated scratch CLI probes run the actual scanner entry points with dependency content and project content. Dependency README containing U+FFFD is skipped, exit 0. Project README containing U+FFFD is detected, exit 1; restored clean project content exits 0. Invalid dependency SKILL.md is skipped, exit 0 and absent from coverage. The project skill remains present in coverage; adding a missing required project library yields exit 1, restored project skill exits 0. All scratch trees removed. No repository mutation or commits during re-check.

`bun run hooks:verify-mojibake`, `bun run hooks:verify-libraries`, `AKROGON_BASE=481402d9d8f78c77d4d9325d404949e2984e8290 bun run hooks:parity` and `bun run contracts:verify` each exit 0. Reused A's completed full guarded verification evidence, copied to `framework-verify-A.log`: terminal `framework:verify:core | Done in 1148.43s`, with report exit 0. No full merge-check rerun required for this re-check.

Test-Change trailers in repair diff: `df490ef04` cites the real EmDash dependency README from the merge failure as the reason to exclude installed dependencies; `5d3f0b5f3` cites the same dependency scan boundary and generated dependency-only coverage rows. Both exact paths match the changed existing scanner files and both reasons agree with the observed source. They alter traversal boundaries, not expected project answers.

Earlier F1–F5 remain resolved. No new Fix, Nit, Handed to A item or operator action. Working tree clean. Request merge as slot B.

Phase result: `akrogon phase test-cleanup-site-build merge --slot B --verdict ready` printed `moved merge`.

## Resumed merge — 2026-10-03

Prior reviewed head: `5d3f0b5f3ef44b829c7997242e2f50ef5e0f2a60`. Old base: `481402d9d8f78c77d4d9325d404949e2984e8290`. Main advanced with satellite, EmDash and selector work. Rebased first to a591cccb6, then latest target/refreshed AKROGON_BASE `6984cc6a5b8fd4be3a8236be5cb7e732e094af1a`. Resolved head: `f98733d6d157b178ba2d9b24be64fbaf51f0ccbd`. Package chain conflicts retain all remote satellite registrations plus all site-build registrations. Reporting registrations kept together. The redundant conflict-cleanup commit drops because its final content was already retained. verify-aliases title conflict uses main's title, with both no-extra-restriction removal and current composition normalization retained. Range-diff saved with resumed merge logs. All checks and merge_checks must rerun because integration changed.

Final resumed merge verification at `f98733d6d157b178ba2d9b24be64fbaf51f0ccbd` on target `6984cc6a5b8fd4be3a8236be5cb7e732e094af1a`: all five configured checks and the full guarded merge check exit 0. Terminal full core result: Done in 1302.83s. Durable logs, summaries and conflict range-diff: `implementation/merge-B-resume-evidence/`. Scanner passes with installed dependencies; Workers integration includes main's new route-refusal cases; satellite renderer 130/0; new satellite registrations and all owned suites finish. Worktree clean and no fixture leftovers. Completion-owner briefs gathered before phase completion.

### Competing merge: fast-forward retry

Trailer preflight printed ok, then push of f98733d6d was rejected non-fast-forward. Fetched main at `ae2648643de46a2ccf2c9db287ee54469bb92b7d` (contact-pairs merged) and rebased without conflicts to `aa8e9aa370369160096df0208d16f9703486400b`. Refreshed AKROGON_BASE equals that target. Integration changed, so every checks/merge_checks command reruns; no force push.

Retry head `aa8e9aa370369160096df0208d16f9703486400b`: all configured checks and full guarded merge check exit 0. Evidence saved at `implementation/merge-B-retry-evidence/`. Completion-owner briefs gathered.

trailer-check exit 0:
```text
ok
```

push exit 1:
```text
To https://github.com/Tamdoma/tamdoma-framework.git
 ! [rejected]            HEAD -> main (non-fast-forward)
error: failed to push some refs to 'https://github.com/Tamdoma/tamdoma-framework.git'
hint: Updates were rejected because a pushed branch tip is behind its remote
hint: counterpart. If you want to integrate the remote changes, use 'git pull'
hint: before pushing again.
hint: See the 'Note about fast-forwards' in 'git push --help' for details.
```

### Second competing merge retry

Candidate aa8e9aa37 passed every configured check and full verify (core 1278.76s); trailer preflight ok, push rejected non-fast-forward. EmDash cleanup advanced main to `76f1d4cb31a187ccf5b63f38305f88771e9a142b`. Conflict-free rebase yields `2c12c25e2c4cd767a55db14b044d883727ce7c95`, refreshed AKROGON_BASE equals target. All checks and merge_checks rerun for changed integration.

Retry2 head `2c12c25e2c4cd767a55db14b044d883727ce7c95`: every configured check and full guarded merge check exit 0. Evidence: `implementation/merge-B-retry2-evidence/`. Completion-owner briefs gathered.

trailer-check exit 0:
```text
ok
```

push exit 0:
```text
To https://github.com/Tamdoma/tamdoma-framework.git
   76f1d4cb3..2c12c25e2  HEAD -> main
```
