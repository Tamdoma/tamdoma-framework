# Review B: verify-scoped-collapse

Date: 2026-12-07
Phase: check.review
Verdict: fix
Base: f23a137e5e092bbda666810212edde51f8cd90a0
Reviewed head: 7c8b782faffda11714a527cec7b36b2e794290ca
Worktree: /home/ivan/.akrogon/worktrees/framework/verify-scoped-collapse

Read brief.md, design.md, implementation/report.md and implementation/notes.md. There is no plan.md. The dated correction in issues/chart/lean-tests/forks/cut-order.md explicitly skips planning for this leaf, so its absence is accepted. This explicit review prompt supplies the review pass. Reviewed the whole fixed diff without reading another seat's review or changing branch files.

## Fixes

### F1: K2 accepts ordinary multiline timeouts and leaves effective 120–150 second overrides wired

Source: the tracked test files run by hooks:selftest, test:lane-satellite-content and test:lane-design-impeccable. check-test-timeouts.ts:61-78 only examines a test opener and a short continuation, and checks a numeric trailing argument only on the opener line. It misses the ordinary closing-line `}, 60000)` form required by criterion 11. It also misses existing options after long callbacks and named options objects.

Current examples include `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts:71,125,178` (`{ timeout: 150000 }`), `.claude/hooks/tests/deferred-gates-enable.test.ts:45` and its seven `SLOW` uses, and `.claude/skills/write-satellite-content/test/finding-records.test.ts:37,131,160` (`SLOW` is 120000). They remain executed by the new wiring while the tree's K2 check reports green. These are effective exceptions: Bun's explicit per-case timeout overrides `--timeout`, so the report's claim that runtime enforcement catches these is false. Criterion 11 and the design's no-exception K2 lock are unmet.

Evidence, read back with akrogon log:

- `check review-b-k2-multiline-proof: 1 implementation/check-review-b-k2-multiline-proof-1796644851189-3994322.log`. A tracked scratch test ending on a separate line with `}, 60000);` makes the checker print `test-timeouts: ok`; the proof fails because exit 1 was required.
- `check review-b-k2-runtime-override: 0 implementation/check-review-b-k2-runtime-override-1796645073927-139845.log`. A 100 ms case passes under `--timeout=10` with an explicit 1000 ms option, proving that the lane default is not a ceiling.
- Existing `implementation/check-k2-green-tree-1796643786453-3831507.log` records green despite the live overrides above.

Repair the scanner's handling of the criterion's multiline form and remove or reduce the existing effective overrides under criterion 11, applying criterion 13 if a surviving case then fails. Correct the report's runtime-net claim. This needs code plus acceptance proof that the existing kept tests do not provide.

### F2: The criterion proof record claims results its kept evidence does not show

Source: implementation/report.md's C10, C4 and C12 proof claims. These are required outcomes, so missing proof blocks under those criteria rather than an invented production scenario.

For C10, the only kept `check-k1-criterion10` log is `implementation/check-k1-criterion10-1796643921688-3843735.log`. Read in full with akrogon log, it reports **12 pass, 6 fail**, including four bad import paths, the build-entry module-not-found failure, and a full-path Astro invocation unexpectedly exiting 0. The report instead claims 18/18 after path fixes. No later green launcher-refusal capture is present. The separate green custom-runner3 log proves that runner's flag and PATH only. It cannot prove the five launcher refusal paths or their absence of side effects.

For C4, `check-rerun-lanes-green` exercises a generic setup fixture and the real emdash lane body. It does not show one named failure resolving through each of two real area lanes as required. Its new emdash case checks printed routing but does not assert that the named case executes successfully.

For C12, `implementation/check-release-build-cheap-proof-1796644058452-3854905.log` only prints that the release manifest omits the stop-census token/key. `.claude/scoreboard/release-drop.test.ts` checks dropped tree entries, not execution of consumer cheap. Neither proves that the stripped release's consumer cheap passes with the new checks.

Keep current successful evidence for these missing outcomes through the existing runner and correct the report. Record intentional uncovered K1 spellings as the brief allows. These are recording/case corrections using existing machinery, with no product change required by this finding. The initial `review-b-k2-multiline` command consumed no Python stdin and its empty exit-0 log proves nothing; the later `review-b-k2-multiline-proof` supersedes it.

### F3: An unnamed setup failure reruns its entire area rather than its file

Source: Bun's real `suite > (unnamed)` beforeAll failure, the same source shape as #1015 and the changed rerun test. rerun-named-failures.ts:109-115 adds the owning script to `whole`; lines 123-125 run that script without file selection. With flat folder lanes this executes every test file in the area. Criterion 4 requires rerunning the failing suite's file. The result adds unrelated work to every setup retry, and unrelated failures can determine that retry's result.

Evidence: `check review-b-unnamed-file-scope: 1 implementation/check-review-b-unnamed-file-scope-1796644959002-3999161.log`, read back with akrogon log. A tiny scratch repo uses the real test:lane-emdash body, a failing beforeAll in target.test.ts, and an unrelated.test.ts marker. The retry prints `rerun: bun run test:lane-emdash`, executes both files and writes the unrelated marker. The proof fails on that extra execution. The existing rerun test currently expects the whole-lane command, so it does not accept a file-scoped repair.

Retain the owning lane's execution options while selecting the matching file for an unnamed setup failure. Keep the existing behavior for explicitly named whole-script failures. Code and its acceptance proof must change together.

## Verification and criterion coverage

Accepted the current-head configured cheap run in `implementation/check-cheap-1796644699526-3981551.log`; the implementation phase ran it through akrogon verify after commit. No product files changed during review, so no duplicate cheap run was needed. Review ran only the targeted scratch proofs above and the AREA path listing. It launched no paid sessions or external live operations and ran no full verify, core, real area lane, build or browser. Temporary proof repositories were removed by TemporaryDirectory on both success and assertion failure.

C1: read the three wiring violation logs and green-tree log. They show unwired, double-owned and unresolved-spine failures and a green tree with 755 tracked test files and 36 lanes. C2: the kept empty-root record shows Bun exit 1; current verify roots and spec ignores meet the static shape. Per-root non-skipped execution remains the expressly deferred land-log step. C3 and C9: the required entry points survive and core is flat, with direct lanes/custom runners and no sequential member. Release token removal is recorded, distinct from F2's missing consumer execution.

C5 and C6: read the planted-size/proof-runner red logs and their green records; accepted those recorded outcomes. C7: checked the removed lesson's history against its original setup-failure evidence, the Applied append and the changed lookup. The suffix is now recognized; F3 concerns the broadened retry, not a remaining `(unnamed)` literal lookup. C8: reviewed all surviving changed package-script readers and their trailers. C10 and C11: blocked by F1/F2. C12: the rise, prior-reason, reasoned-rise, fall and unset-base records show their named outcomes; consumer cheap execution remains F2. C13: the end-offer browser-case deletion cites the missed cut and remaining comparison coverage; the fake-tool local-dev case and timeout reductions have cited sources. F1 identifies additional surviving overrides requiring correction.

Docs: read docs/reference-index.md, .claude/hooks/AREA.md, .claude/hooks/README.md, .claude/guides/testing.md and dev-build-astro/libraries/emdash-runtime-guide.md. The changed command descriptions match the new wiring. `check review-b-area-paths: 0 implementation/check-review-b-area-paths-1796644941887-3997567.log` lists AREA path existence from the repo root. Repository-qualified source pointers exist. Bare basenames have contextual subdirectory locations; runtime `.spec/` names, `<module>.test.ts` and consumer `src/data/` are not new dead source pointers. No documentation Fix.

## Test-Change trailers

Target range: f23a137e5e092bbda666810212edde51f8cd90a0..7c8b782faffda11714a527cec7b36b2e794290ca. The one commit carries these trailers, judged using the installed src/test-files.ts path rules. No new test source file was added.

| Path | Cited source and judgment |
| --- | --- |
| .claude/skills/dev-build-emdash/test/end-offer.test.ts | Criterion 13, missed real browser calls, remaining unchanged-output coverage. Accepted deletion source. |
| .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts | Criterion 13, fake bunx/readiness socket. Accepted scoped fake-tool case source. |
| .claude/hooks/tests/scratch-root-inventory.test.ts | Bun directory discovery over the new lane roots. Accepted correction from product-script files to test files. |
| .claude/hooks/tests/rerun-named-failures.test.ts | Lane shape and #1015. Valid change source; inadequate file-scope expectation is F3, missing two-lane proof is F2. |
| .claude/hooks/tests/verify-aliases.test.ts | Explicit design replacement of wiring cases with the static check. Accepted; staged-runner cases survive. |
| .claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts | New area ownership replaces the deleted script-name assertion. Accepted. |
| .claude/hooks/tests/prereq-fails.test.ts | K2 timeout ceiling. Accepted reduction source. |
| .claude/skills/write-satellite-content/test/chrome-gate.test.ts | K2 ceiling and measured padding. Accepted timeout-removal source. |
| .claude/hooks/tests/harness/spec-sandbox-preload.ts | Brief K1 preload boundary. Accepted change source. |
| .claude/hooks/tests/kept-spines.txt | Design's required spine list. Accepted new support-file reason. |
| .claude/hooks/tests/test-data-size-exceptions.txt | Criterion 5's named exceptions and readers. Accepted new support-file reason. |
| .claude/hooks/tests/verify-on-demand.txt | Criterion 13 and returned reduced spines. Accepted list changes. |
| .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts | K1 and the kit's copy contract. Accepted; matches the kit-source refusal additions. |

## Repair routing

F2 is B's recording/case correction using existing proof tools. F1 and F3 require code-plus-proof pairs without an unchanged accepting proof, so their repair belongs to A under the check.repair routing rule. B must complete its doable correction before handing those pairs to A. This mix requests check.repair, not a direct check.fix move. No operator actions, absent proof machinery or unmerged dependency blockers were found. No Nits are held.

## check.repair — 2026-12-07

Starting head: 7c8b782faffda11714a527cec7b36b2e794290ca. Routing is recorded before edits. B owns F2's missing C10 launcher-refusal capture, C4 two-area named retry capture and C12 stripped-consumer cheap capture. These use the existing Bun runner, rerun CLI, release builder and akrogon verify. Product code stays unchanged by B. Scratch inputs and deliberate breaks will be removed after recording their output. Planning remains waived by the recorded chart correction.

### F2 repaired: current captures and deliberate breaks

The source for these corrections is brief criteria 4, 10 and 12. All proofs use the unchanged product at the starting head. Dependency setup ran first under the configured install lock: `check b-repair-setup: 0 implementation/check-b-repair-setup-1796645247129-174111.log`.

C10 old value: an unsupported 18/18 claim backed by a 12-pass/6-fail capture. New value: **19 pass, 0 fail**, including both local and production launchers in both kit copies and the actual build-entry CLI. The scratch test imports the real product files. Node spawn/spawnSync, Bun.spawn/write and filesystem mkdir/open spies reject any effect and require zero calls; a child preload observes the build-entry CLI's spawn count. The browser launch argument is also a zero-call spy. All seven PATH stubs, npm/bun build spellings and wrangler dev are exercised under the actual Bun test preload. The two uncovered spellings execute harmless fixture tools rather than a real Astro build. Their lack of K1 coverage is explicit, and their assigned K2 net remains dependent on F1.

- `check b-repair-k1-green: 0 implementation/check-b-repair-k1-green-1796645405055-185826.log`.
- `check b-repair-k1-deliberate-break: 1 implementation/check-b-repair-k1-deliberate-break-1796645409143-186192.log`.

The deliberate break replaces only each K1 flag condition with false in scratch copies of the four launcher files. The same 19 cases run: 13 pass and all six launcher cases fail as the spies intercept their first effects. No real build, boot, browser or watcher starts. This establishes that the new refusal recording detects removal of every launcher guard.

C4 old value: printed routing for a generic fixture and one actual lane, without asserting execution of two real lanes' selected cases. New value: the real emdash and satellite-network lane bodies each execute one selected target case, write their marker and leave the unrelated failing case filtered. Both run sequentially in a tiny scratch repository through the unchanged rerun CLI, with exit 0. No real area suite runs.

- `check b-repair-two-area-rerun-green: 0 implementation/check-b-repair-two-area-rerun-green-1796645428640-253659.log`.
- `check b-repair-two-area-rerun-break: 1 implementation/check-b-repair-two-area-rerun-break-1796645432890-261153.log`.

The deliberate break changes only the rerun CLI's emitted title filter to a nonmatching fixed name in a scratch source copy. Both lane attempts still execute against the same case files and names input. They fail on zero matching cases, and the proof is red. The missing named-retry evidence is repaired. F3's distinct unnamed-file behavior remains open.

C12 old value: inspection of the consumer manifest's missing stop-census token/key. New value: execution of the complete configured cheap command on the stripped release tree, including a green census check, plus a deliberate census failure making that same command red.

The actual release builder ran against a temporary nonsparse Git repository sharing the source objects, with ref 7c8b782faffda11714a527cec7b36b2e794290ca and no previous release. It produced release f0fe324f9b34639b84329781d93c8a483415be7d, tree 914ae201f07cb1afc9c32efce56927847e712b13. The record asserts that issues/, scoreboard and the stop-census script/token are absent: `check b-repair-release-scratch-trees: 0 implementation/check-b-repair-release-scratch-trees-1796645532391-542035.log`.

Proof-command correction: `akrogon verify --sha f0fe324f9b34639b84329781d93c8a483415be7d` was wrong for this runner context. Release history intentionally has no source parent, while the registered source runner injects source AKROGON_BASE f23a137e5e092bbda666810212edde51f8cd90a0. Its producer gate therefore rejects the unrelated histories. The completed red is `verify cheap: 1 implementation/check-cheap-1796645557006-543949.log`, pass 158a2ed3-4e4f-4ed6-8040-15d0ea87361d. It is not accepted as a consumer product failure or covered as known-red.

The corrected command is `akrogon verify --sha 0bcd424550474caba9d447fc413375e7ee9677cb`. This proof snapshot attaches the unchanged release tree to the reviewed source head solely to give the configured producer gate a valid ancestor. The equivalence guard is tree identity: both release and consumer snapshot have tree 914ae201f07cb1afc9c32efce56927847e712b13. No file, script, case, filter, helper or runner configuration changes. The common base is f23a137e5e092bbda666810212edde51f8cd90a0. These identities are recorded by `check b-repair-consumer-proof-context: 0 implementation/check-b-repair-consumer-proof-context-1796645593998-546651.log`.

- Green: pass 95a73b72-df9d-415e-b3da-d44e0ea1a754, `verify cheap: 0 implementation/check-cheap-1796645608623-547616.log`. All configured cheap members complete; census prints ok, with 753 tracked test files after the scoreboard drop.
- Deliberate break: snapshot 4b484e1dca1d4f02edf5b7db1acd37c27790c179 changes only the census's final success message/exit to a failure message/exit. `akrogon verify --sha 4b484e1dca1d4f02edf5b7db1acd37c27790c179` produces pass eed70bad-360b-413f-9feb-5928be1c3d7d, `verify cheap: 1 implementation/check-cheap-1796645680537-559266.log`. Only check:test-census fails; both typechecks and all other cheap members complete. The same runner, base, test files and inputs run apart from that deliberate product break.

Two preliminary release diagnostics are not proof: b-repair-release-trees asserted a complete strip while using the seat's sparse index, and b-repair-release-inspect then exceeded its diagnostic stdout buffer listing the remaining issues paths. The nonsparse scratch construction above corrects that setup. An initial deliberate break at the top of the census also made TypeScript report unreachable-code effects (`check-cheap-1796645629411-553150.log`); it was replaced with the final-exit break above to isolate the expected failure to census. No rejected or partial diagnostic is presented as green.

All cited accepted logs and deliberate-break logs were read back with akrogon log. implementation/report.md now replaces the unsupported C10 claim, adds the C4/C12 captures and states F1's actual K2 limitation. No branch file changed and no branch commit was made. Temporary proof repositories, source copies and index files were removed after success and failure. Proof commit SHAs are unreferenced Git objects, recorded here for review; no branch or remote ref was created or pushed. No paid sessions or external live operations ran. The only complete check sets were the explicitly required consumer-cheap proofs, all through akrogon verify; no merge check, real area lane, full verify or core ran.

F2 is closed. F1 and F3 remain with A. Branch head is still 7c8b782faffda11714a527cec7b36b2e794290ca and its worktree is clean. No additional branch-head verify is run for the check.fix handoff. There are no operator actions or outstanding proof processes.

Exit-command update: the installed command advanced to release 353acaae782d48e9a9f495b1084d179a3ea28603 during this pass. The first handoff command refused the newly required `--pairs` argument without moving state. Its updated skill explicitly preserves Handed to A lists written before that release, so the existing F1/F3 routing is finished unchanged. This visit repaired no product-code/proof pair, only F2's proof records, so the retry records `--pairs 0`.

## Handed to A

- F1: K2 scanner and surviving timeout overrides. Code-plus-proof pair, with no unchanged accepting proof for the multiline/indirect cases. Preserve the existing review reproductions as red-before evidence.
- F3: file-scoped unnamed setup retries. Code-plus-proof pair because the current kept test explicitly accepts a whole-lane retry. Preserve the existing unrelated-file reproduction as red-before evidence.

## check.review re-check — 2026-12-07

Verdict: fix.
Prior reviewed head: 7c8b782faffda11714a527cec7b36b2e794290ca.
Reviewed repair head: b172483182038422050a566ac222d6d820eb4725.
Base remains f23a137e5e092bbda666810212edde51f8cd90a0, confirmed with git merge-base. The report states no refresh/rebase, and the history agrees, so this review examines only 7c8b782faffda11714a527cec7b36b2e794290ca..b172483182038422050a566ac222d6d820eb4725. No branch file changed during review. The planning waiver remains applicable.

### F1 resolved

The repair scanner handles the multiline closing argument, late object and named-constant shapes missed by the first version. The five live over-ceiling bindings identified in F1 are removed without deleting cases or assertions. Accepted the recorded boundary proof and red/green tree observations, all read back with akrogon log:

- `implementation/check-a-fix-k2-shapes-1796646351375-610017.log`: six prohibited forms red, child-process guard and helper/timer counter-shapes green.
- `implementation/check-a-fix-k2-red-live-tree2-1796646248846-604541.log`: exit 1, naming the five actual pre-removal bindings.
- `implementation/check-a-fix-k2-green-tree-1796646355383-610392.log`: exit 0 on the repaired tree.

The committed-head configured checks are green in `implementation/check-cheap-1796646555410-617129.log`, including typechecks, the new scanner, wiring and census. No duplicate cheap run was needed for review. This receipt does not prove the F3 behavior below.

### F3 remains open: the new file retry never executes its target

Source: a real Bun `suite > (unnamed)` setup failure in a tracked file under any hidden .claude area root. ownersForTitle returns git's repository-relative `.claude/...` file name. The new direct command at rerun-named-failures.ts:135 passes that name without `./`. Bun interprets it as a filter rather than an explicit file path, finds no test and exits 1. This is introduced by the repair: the former whole-lane command used the lane's `./` root and did execute the affected file. Criterion 4 still fails, and automatic setup retries now run no target tests.

`check b-recheck-setup-file-exec: 1 implementation/check-b-recheck-setup-file-exec-1796646635760-630689.log` reproduces this through the actual rerun CLI and real emdash lane body in a tiny scratch repository. The target's beforeAll writes a marker before throwing, and a separate unrelated file writes another marker. The retry prints a bare `.claude/.../target.test.ts` command. Bun explicitly says to use `./.claude/.../target.test.ts`. Neither marker exists. The proof fails because the target setup never ran. The log was read back with akrogon log, and the scratch repository was cleaned on failure.

The updated kept case at rerun-named-failures.test.ts:92-101 accepts this broken behavior: it requires the bare command, forbids a whole-lane command and only checks that the unrelated marker is absent. It never asserts target execution or observes the intended setup failure. Its recorded green (`implementation/check-a-fix-rerun-filescope-green-1796646471141-614423.log`, 2 pass / 0 fail) therefore is not acceptance proof for criterion 4.

Repair the emitted file argument and correct the existing case so it observes the target setup executing while the unrelated file stays unexecuted. Preserve the lane flags and explicitly named whole-script behavior. The repeated miss was an observation gap: the earlier repair treated the displayed command and absence of unrelated work as sufficient, allowing zero target execution to pass.

### F2 reopened only for proof affected by this repair

The earlier C10 launcher-refusal captures still apply: no launcher, preload, stub or staged-runner input changed in this repair. The earlier C4 two-area named retry capture runs the old rerun CLI, before ownersForTitle and scriptsForTitle changed. The earlier C12 stripped-consumer receipt executes a release built from 7c8b782faffda11714a527cec7b36b2e794290ca, before the timeout checker was rewritten. The report cites those old runs rather than current runs for those changed inputs.

After F3 is repaired, record the required two-area named retries and stripped-consumer cheap on the final inputs using the existing proof methods. Keep the prior consumer-history correction and identical-tree equivalence guard. The source-checkout cheap receipt cannot replace criterion 12's consumer result. No new proof machinery or new permanent test file is needed. This is a material current-proof gap introduced by the repair's changes to those proof inputs, not a request to repeat unchanged C10 evidence.

### Repair Test-Change audit and scope

The repair commit has four trailers. The deferred-gates-enable.test.ts and finding-records.test.ts SLOW removals, and playback-launch-failure.test.ts's three option removals, cite criterion 11 and F1, which directly require those reductions. Accepted their sources and unchanged cases. The rerun-named-failures.test.ts trailer cites F3 and criterion 4, a valid correction source, but its new expectation is wrong as reproduced above. No test source file, AREA.md, fixture, runner configuration or lesson was added or deleted in the repair. No documentation pointer changed; no separate documentation Fix is raised.

The new F3 repair and F2 proof correction are B-owned under the current skill. The prior Handed to A list above records the completed earlier handoff, not this re-check's routing. No locked decision, model choice, widened live action, operator action or missing machinery requires A. Request check.repair with verdict fix. No Nits are held, no paid or external live operation ran, and no full verify, core, real area lane, build or browser was launched by this review.

## check.repair pass 2 — 2026-12-07

Starting head: b172483182038422050a566ac222d6d820eb4725. B owns F3's code/proof pair and F2's current captures. Routing is recorded before edits. Pair count for this visit is 1. No item is handed to A. F1 remains resolved. The original observation gap is fixed in the existing rerun case: require the actual setup to execute, not merely a printed command and absence of unrelated work. Brief criterion 4 and the re-check's Bun diagnostic supply the correction source. The existing planning waiver remains in force.

### F3 repaired

The root defect was the missing explicit-path prefix at the boundary between Git's repository-relative file names and Bun's file/filter arguments. Audited every owner.file use and Bun dispatch in the rerun CLI. There is one direct file dispatch; the named-title and whole-script branches still run their existing package scripts. `check b-repair2-rerun-path-audit: 0 implementation/check-b-repair2-rerun-path-audit-1796646948726-650414.log` records that search.

The old case could pass with zero target execution. Its corrected fixture writes a setup marker immediately before the intended beforeAll failure. The marker is cleared after the separate named retry so that attempt cannot satisfy the setup observation. The case requires the actual marker, exit 1 from that failing setup, the correct explicit `./` file command, preserved flags and absence of the unrelated file's marker. No case or assertion was deleted, filtered out or weakened.

The corrected test was committed before the product change as 9b8a90cf7e76e9c5fd290515455c93dbf4209cdc, with its Test-Change trailer citing criterion 4, F3 and Bun's diagnostic. The one-line product fix is commit 3e1f9dcfb67afe611faac879a89c348526a7616c: prefix owner.file with `./` when building the direct Bun argv.

- `check b-repair2-rerun-red: 1 implementation/check-b-repair2-rerun-red-1796646931097-649548.log`: corrected existing case, original product behavior, missing target setup marker. One case passes and one fails.
- `check b-repair2-rerun-green: 0 implementation/check-b-repair2-rerun-green-1796646948970-650497.log`: same two cases and fixtures, corrected product, 2 pass / 0 fail and 13 assertions.
- `check b-repair2-rerun-deliberate-break: 1 implementation/check-b-repair2-rerun-deliberate-break-1796646994399-651995.log`: temporarily remove only the explicit prefix again. The same setup marker observation turns red. A finally block restores the exact source before the fix commit; the passing proof's product/test contents remain current.

The old-versus-new expected command differs only by `./`, as Bun's recorded diagnostic requires. The new execution assertion closes the earlier repair's observation gap. F3 is resolved. This is the one product-code/proof pair counted by `--pairs 1`.

### F2 current proofs repaired

Criterion 4's named retries were rerun with the final CLI and real emdash/satellite-network lane bodies in new tiny scratch repositories. Both selected target markers are observed; unrelated failing cases remain excluded by the unchanged title filter. The deliberate break substitutes a nonmatching fixed title filter in a scratch copy of the current CLI while keeping the same inputs and cases:

- `check b-repair2-two-area-green: 0 implementation/check-b-repair2-two-area-green-1796647021927-652897.log`.
- `check b-repair2-two-area-break: 1 implementation/check-b-repair2-two-area-break-1796647022138-652995.log`.

Criterion 12's consumer was rebuilt from final source 3e1f9dcfb67afe611faac879a89c348526a7616c in a new nonsparse temporary repository using the unchanged release builder. Actual release c4a86cebde637740190c25d93a66c7c457eb31fc and consumer snapshot 5a2b3595cda362c351f513a4ee27b9bd793e0a38 share tree 60db65c9ff698766f15f3c7d9663a670cb15a9b9. The snapshot retains the previously justified source ancestor for the configured producer gate. Tree equality is the equivalence guard: no script, case, helper, fixture or configuration differs between the actual release and the tested snapshot. issues/, scoreboard and the stop-census key/token are absent. `check b-repair2-consumer-context: 0 implementation/check-b-repair2-consumer-context-1796647057665-654308.log` records the construction and identities.

- `akrogon verify --sha 5a2b3595cda362c351f513a4ee27b9bd793e0a38`: green, pass 9ee57dc9-d515-4102-90ed-458de0401d77, `verify cheap: 0 implementation/check-cheap-1796647080676-655008.log`. All consumer cheap members complete; census and timeout checks are green on the current stripped inputs.
- `akrogon verify --sha 79c845fe99e7d54618471d88d1ce68dfb78d3d87`: intentional red, pass 65b19452-0da8-43de-96aa-1cf5e7ccfce8, `verify cheap: 1 implementation/check-cheap-1796647108594-660091.log`. This snapshot changes only the census's final success message/exit into a failure message/exit. Only census fails; typechecks and all other cheap members complete. The same runner, input files, cases and base remain in use.

These records supersede the corresponding pre-repair C4/C12 captures. C10's launcher/preload/stub/staged-runner inputs did not change, so its accepted refusal captures remain current without a replay. The remaining done-criterion inputs did not change in this repair. F1 remains resolved and F2 is resolved. No new proof machinery or test file was added.

### Final verification and exit

Dependency setup ran first under the configured install lock: `check b-repair2-setup: 0 implementation/check-b-repair2-setup-1796646899689-644405.log`. All cited proof logs were read back with akrogon log. All temporary source copies, repositories, fixture roots and index files were cleaned after successful and failing runs. Temporary proof commit objects have no branch/remote refs; their identities above preserve the record. No paid sessions or external live operations ran. The only complete check sets were the consumer proof and final leaf checks, all through akrogon verify; no merge check, real area suite, full verify, core, build or browser ran.

Final `akrogon verify` on committed head 3e1f9dcfb67afe611faac879a89c348526a7616c is green: pass dfb5c295-6e73-4c02-8994-45cccfbb9092, `verify cheap: 0 implementation/check-cheap-1796647141931-663081.log`. The worktree is clean. implementation/report.md now cites the current proofs and actual setup execution. No operator actions, handed items, outstanding proof processes or Nits remain. Ready for merge with `--pairs 1`.


## check.repair pass 3, red merge — 2026-12-07

Merge exit: red. Run 72081a0b-bb33-49ed-b207-bd0ce853b077. Top 3e1f9dcfb67afe611faac879a89c348526a7616c. State supplies no refusal, base or base_verdict fields. The kept merge-attempt/verify rows identify attempt 0ec54fd3-74c4-4e6f-b3ed-0e8cfbf16bb9, built_on/patch_base f23a137e5e092bbda666810212edde51f8cd90a0 and tree 75005e103d96d4482e5de6435350a31fc75623e5. No rebase or head change occurred. Rejected command: bun run framework:verify, exit 1, 2026-12-07T12:41:19.111Z–12:45:09.159Z. Kept output: implementation/check-verify-1796647509098-670797.log, read through akrogon log. It records 17 failing titles among 10987 tests. This is the first red merge at this head, with no supplied green base verdict.

Routing before edits: F1 is reopened for the numeric syntax missed by the previous K2 repair. B owns its scanner repair and recorded boundary proof. F4 is the staged-runner K1 PATH ordering defect/proof gap, also B-owned. F5 and F6 require A to redo recorded keep/cut choices using the actual browser/live evidence below. No main-caused failure is identified: the leaf adds the K1 refusals, restores the contrast files from on-demand, and expands the Workers lane to include the live proof. The narrow verify-aliases run is green (7 pass), so the land failure alone is not treated as proof of F4's particular cause. Its PATH ordering contract is traced and reproduced separately before any product change.

### F1 reopened: numeric separators and arithmetic evade K2

Actual source: link-style-findings.test.ts:99 and all five text-contrast-reuse cases still end in 300_000. media-range-live.test.ts:60 ends in 15 * 60 * 1000. The scanner accepts these because its regex recognizes only uninterrupted decimal digits. The live proof then blocks synchronously in spawnSync and runs 196100.99 ms in the land log, despite the lane default of 10000. Brief criterion 11 requires over-ceiling per-case numbers to fail cheap, with no exception list. Earlier F1 repair fixed multiline/constant-object placement but kept a text scanner whose numeric spelling assumptions miss actual inputs. B will repair the numeric scan at the syntax boundary and audit other numeric forms. Surviving heavy cases themselves are F5/F6, not an instruction to raise their timeouts.

### F4: staged-runner PATH can retain tools before an existing stub directory

run-verify-stages.ts:154 skips prepending whenever k1StubDir occurs anywhere in inherited PATH. Bun run prepends node_modules/.bin to inherited PATH, so a nested staged invocation can receive real tools before an already-present stub directory. Brief criterion 10 requires the runner to set the same stubs and flag for custom runners. The existing staged-runner case inherits a preload-cleaned PATH and does not exercise that real Bun ordering. Its original narrow run passes on the rejected head: implementation/check-b-repair3-k1-red-1796647781795-1208870.log (7 pass, exit 0). B will preserve the case and assertions, supply the real inherited-bin ordering, then require red-before, green-after and deliberate-break evidence. This is a separate traced defect, not an unsupported claim about which inherited PATH the unprinted land assertion saw.

### F5: recorded fast-survivor choices contradict the browser paths

The report/notes explicitly return link-style-findings and text-contrast-reuse from on-demand as fast survivors (355 ms/6.9 s). Their CLI calls measure-text-contrast.ts:529–531, which launches browser-owner, now refused by K1. The land's six failures read a missing .text-contrast-report.json after that child fails. deploy-core.test.ts has nine failing join-prep/form-delivery titles: prepareJoin calls launchTestBrowser at deploy-core.ts:2168 after creating build trees, so K1 throws before the expected gate outcomes. Its cut-heavy-astro-deploy report claims browser capture cases were removed and the remaining deploy-core cases are fast survivors. These real traces contradict the keep/reduce records, hit criterion 13 and scoped-verify Q1, and require the owning writer to reassess only-catchers and fast replacements. Do not disable K1, raise timeouts or filter cases to make them green.

### F6: the new Workers folder lane includes a live Cloudflare proof

Base package.json names six Workers test files explicitly and excludes test/live/media-range-live.test.ts. This leaf changes that to the whole test/ folder, so the land runs the live proof as a recurring test. The kept output shows five deployments to probe-20261207-mediarange-1, then failure of cold-cache criterion c4. It also shows delete exit 0 and authenticated absence status 404/code 10007, so that run has no recorded leftover. Its original grant G3b belongs to another leaf, and this leaf has no grants. No live retry, discovery or cleanup mutation is authorized or needed from B. The recorded area-lane choice must be reconciled with scoped-verify Q1/L1 and the no-recurring-build/boot rule, without hiding the file in another recurring suite. Keep the existing live report as evidence, not a reason to run it again. A must weigh the outside-service only-catcher duty before cutting/reducing it.

## Handed to A (pass 3)

- F5: redo the recorded fast-survivor keep/cut decisions for the six contrast and nine join-prep failures against the actual K1 browser traces, retaining required fast only-catchers under criterion 13. Exception: recorded model choice, inseparable from the case cut/reduction judgment. cut-heavy-hooks-shared and cut-heavy-astro-deploy missed these paths.
- F6: redo the Workers lane/live-proof keep/cut decision. Exception: recorded model choice and its live-action boundary. The leaf's whole-folder mapping introduced this live proof into merge; no fresh live action is granted. The kept run proves cleanup absence. cut-heavy-astro-deploy missed the live file.


### F4 repaired, with the original cases preserved

Corrected proof commit bb38a5afba6fb84ee0c3e23080401e1200a42fd5 adds the real Bun inherited node_modules/.bin ordering to the existing K1 fixture. Old fixture: preload-cleaned PATH only. New fixture: the installed source node_modules/.bin before inherited PATH, which already contains the stub directory. Brief criterion 10 supplies the correction source. All seven cases and 32 assertions remain. The changed fixture never executes real astro; it only resolves its path.

Product commit 8ecaab0c582641c275b7b924f144278a1a0b4b23 prepends the stub directory unconditionally, like the existing preload. Search found these two PATH-writing K1 sites only; the preload already prepends unconditionally and needs no change.

Exact test arguments for red, green and break: bun test --timeout=10000 --isolate ./.claude/hooks/tests/verify-aliases.test.ts, from the leaf worktree. Base is f23a137e5e092bbda666810212edde51f8cd90a0 throughout. The corrected test is red on the rejected product (3e1f9dcf plus only the test change, then committed as bb38a5afba), green on the repaired product, and red when only the old product conditional is restored temporarily. That mutation was restored in finally before committing.

- check b-repair3-k1-order-red: 1 implementation/check-b-repair3-k1-order-red-1796647878219-1213165.log — 6 pass, K1 case fails.
- check b-repair3-k1-order-green: 0 implementation/check-b-repair3-k1-order-green-1796647916511-1219346.log — 7 pass, 32 assertions.
- check b-repair3-k1-order-break: 1 implementation/check-b-repair3-k1-order-break-1796647967254-1222339.log — same K1 case fails, other six pass.

This also refreshes criterion 10's custom-runner observation on the changed staged runner. The earlier launcher refusal/zero-effect captures remain current because the launchers, preload and stubs did not change. The land's original PATH assertion passed a plain narrow retry, recorded above. The separate reachable ordering defect is reproduced and fixed rather than assigning an unobserved PATH to that original run. No main-caused trace or uncovered main red remains.

### F1 scanner and separable override reductions repaired

Product commit 9cf2b544b8586c79b362f18c8becd173c6992f89 replaces the text masker/paren/numeric regex scanner with the already-installed TypeScript parser. Numeric literals include separators, hex and exponents; literal arithmetic and local const initializers are evaluated without executing source. Const lookup respects enclosing blocks and parameter shadows. Test/it/describe modifiers and each calls remain recognized. Actual child-process option guards remain exempt. Strings, comments, helper numeric arguments and timers are not per-case limits. No dependency, helper file or permanent test file was added.

The repeated F1 miss came from recognizing spellings instead of syntax. The full source scan exposed 33 literal/expression overrides. A separate audit of every tracked test's named last argument found 16 uses: five INSTALL_TIMEOUT_MS uses at 120_000 in fixture-install.test.ts and eleven already-valid TIMEOUT uses at 10000 in consent-ad-signals.test.ts. This audit is check b-repair3-k2-named-arguments2: 0 implementation/check-b-repair3-k2-named-arguments2-1796648139901-1246833.log. Its first diagnostic hit execFileSync's stdout limit while listing the whole repository (check-b-repair3-k2-named-arguments-1796648088117-1243032.log, ENOBUFS). The corrected diagnostic asks git only for test paths and uses a 64 MiB capture. The failed diagnostic is not proof.

B reduced 26 literal overrides across ten fast files, plus the single fixture-install constant used by five cases, to 10000. Thus 31 case limits now comply. No case, assertion, fixture or filter changed. Every changed test path has its own Test-Change trailer citing criterion 11 and F1. The seven remaining browser/live overrides are inseparable from F5/F6's cut decisions and stay explicitly red, not exempted by the scanner.

The kept fixed-bug proof is a 20-shape scratch Git repository matrix, with one tracked probe.test.ts rewritten between shapes. It runs only the scanner, never the probe tests. Red uses the exact scanner from rejected head 3e1f9dcfb67afe611faac879a89c348526a7616c, green uses the final scanner. The same cases include the actual 300_000, arithmetic and const forms, multiline/trailing-comma/modifier/option forms and the valid child-process/helper/timer/shadow controls. A deliberate break changes only numeric literal evaluation to zero in a scratch scanner copy. No product file is mutated for that break.

- check b-repair3-k2-complete-red: 1 implementation/check-b-repair3-k2-complete-red-1796648228160-1249857.log — the rejected scanner misses 13 prohibited shapes.
- check b-repair3-k2-complete-green: 0 implementation/check-b-repair3-k2-complete-green-1796648242573-1250585.log — all 20 shapes behave as required.
- check b-repair3-k2-complete-break: 1 implementation/check-b-repair3-k2-complete-break-1796648286056-1252395.log — all 14 prohibited shapes turn red in the accepting matrix; six controls still pass.

Exact reduced-file command: bun test --timeout=10000 --isolate --parallel=3 followed by these explicit paths: ./.claude/hooks/tests/capture-failure-mode.test.ts, satellite-live-replay-judged-gate.test.ts, satellite-replay-consumer.test.ts, satellite-trial.test.ts, scratch-root-inventory.test.ts, test-run-isolation-git-ceiling.test.ts, test-run-isolation.test.ts (each under the same ./.claude/hooks/tests/ prefix), ./.claude/skills/admin-satellite-discard/test/late-case.test.ts, restart.test.ts (same skill test prefix), and ./.claude/skills/arch-discover-providers/test/about-titles.test.ts. check b-repair3-k2-reduced-files: 0 implementation/check-b-repair3-k2-reduced-files-1796648058120-1236202.log — 69 pass, 737 assertions, 17.05 seconds wall, every case under 10 seconds. These are isolated/stubbed fixtures, including stub Claude sessions, not paid launches.

The later constant change is proven by bun test --timeout=10000 --isolate ./.claude/hooks/tests/fixture-install.test.ts. check b-repair3-fixture-install: 0 implementation/check-b-repair3-fixture-install-1796648235802-1250285.log — all five cases pass in 857 ms. Its existing temporary package projects own their dependency installs. No build, boot or browser runs.

check b-repair3-final-types: 0 implementation/check-b-repair3-final-types-1796648271538-1251717.log — hooks:typecheck passes on the final contents. check b-repair3-k2-final-tree: 1 implementation/check-b-repair3-k2-final-tree-1796648306932-1253693.log — final committed head 9cf2b544b8586c79b362f18c8becd173c6992f89 now rejects exactly the seven F5/F6 limits. This intentionally red audit is not a green receipt or a known-red cover.

### Remaining proof and exit

F3's file dispatch and named retry inputs did not change, so the accepted C4 proof remains current. Wiring/data-size/proof-runner/census mechanics and launcher guards did not change. The current K2 proofs above replace the earlier paren-scan captures. Criterion 12's stripped-consumer cheap input did change with the scanner and test limits: its old green source 3e1f9dcf receipt is historical, not current-head proof. Refresh it after F5/F6 settle using the already-recorded nonsparse release construction and identical-tree source-ancestor correction. It cannot be green while the seven explicitly reported overrides remain. This is dependent proof work after A's recorded choices, not absent machinery or an operator action.

Final head: 9cf2b544b8586c79b362f18c8becd173c6992f89. Base unchanged. Worktree clean. Each cited accepted/red proof log was read back with akrogon log. Configured frozen setup ran first under its install lock (check b-repair3-setup: 0 implementation/check-b-repair3-setup-1796647765790-1208126.log). Scratch scripts/repos and commit-message files were temporary and removed on success/failure. Every own hc proof terminal was removed. No paid launch or external mutation ran in this B visit. The land's prior Cloudflare resource has an authenticated absence read in its kept log. No Operator actions, Nits or missing proof machinery are open.

No new akrogon verify is run for a check.fix handoff. No merge command, full framework:verify or core suite was run in this visit. A must finish F5/F6, refresh affected consumer proof, run the leaf receipt, and leave the full suite to land. B repaired two product-code/proof pairs this visit: F4 and F1. Request check.fix with --pairs 2, retaining the pass-3 Handed to A list above.


## check.review re-check after pass 3 — 2026-12-07

Verdict: fix. Prior handed head 9cf2b544b8586c79b362f18c8becd173c6992f89. Reviewed repair head c9a327784f2351cad15f67ae4a732cadcfe22df3. Base remains f23a137e5e092bbda666810212edde51f8cd90a0, confirmed with git merge-base HEAD origin/main. The report states no refresh and the history shows one added repair commit, so this review examines only 9cf2b544b8586c79b362f18c8becd173c6992f89..c9a327784f2351cad15f67ae4a732cadcfe22df3. No range-diff is needed for an unchanged base. The planning waiver remains applicable, with implementation/notes.md carrying the open design decisions. No branch file changed or commit was made during review.

### Accepted repair portions

The new optional PrepDependencies.captureSite seam preserves the original production path when absent. When supplied, it captures live and candidate build trees through the injected browser-free reader, then retains the real compareSites, protected-route checks, form-delivery gate and cleanup. The six existing orchestration cases keep their assertions. This is a reduced orchestration proof, not a mock of runPrep/runJoinPrep themselves. No build/browser toolchain or default browser implementation changed, so the optional test seam does not require a fresh live/browser capability recording.

Read back implementation/check-a-fix3-joinprep-seam-green-1796649895351-1349892.log with akrogon log: 258 pass / 0 fail, 1726 assertions, all six named join-prep cases pass. The kept summary is 4.58 s, rather than the report's 7.05 s. That timing discrepancy does not change the result. The three removed form-delivery cases ran a browser CLI; the report records their integration loss and names the surviving halt/default-missing/dry-run coverage and classifier tests. The no-browser cut itself is supported by Q1/L1. No finding asks to restore their browser runs.

The seven over-ceiling arguments are removed. implementation/check-a-fix3-k2-final-green-1796650061322-1359169.log reports all 755 test files scanned and exit 0. F1's scanner repair and F4's unconditional K1 PATH prepend are unchanged and remain accepted. F3's direct file dispatch is unchanged.

The current consumer proof was refreshed. Actual release 11fc3acffbdf1e6b8993edc1ab949881554781ee and snapshot fbf8bc973d204679607c2a6c6c8ffb27dd5104aa share tree 655b280b57bb537d2066009a9e810a24836c4176; the snapshot's parent is the reviewed source c9a327784f2351cad15f67ae4a732cadcfe22df3. This preserves the previously approved identical-tree/source-ancestor proof-command correction. The mutant 73b26747b593ef1a8dd22004f897b25c16dade37 differs only in the census final message and success exit becoming failure. Read back through akrogon log:

- implementation/check-cheap-1796649990481-1355392.log: consumer cheap completes green, including wiring, timeout scan, census, typechecks and lint, with 753 stripped test files.
- implementation/check-cheap-1796650026500-1357188.log: intentional red only at check:test-census; every other cheap member completes. This is the deliberate census break, not a join-prep break.
- implementation/check-cheap-1796650071338-1359320.log: committed-head source cheap completes green, with 755 test files. Both hooks and skills types finish successfully. This receipt is current but does not establish criterion 13's case dispositions.

The report carries the rejected merge run, command, head/base and failing output from B's pass 3. No full merge suite needs repeating in review. The captured consumer result closes the prior current-consumer part of F2 on this head.

### F5 remains open: browser cases are parked on-demand rather than cut or reduced

The redone choice in implementation/report.md says the two contrast files are browser-inherent, cannot have a fast rendering replacement and therefore return to verify-on-demand.txt. That choice omits a binding input: design.md scoped-verify Taken Q1 explicitly covers “cheap, core or on-demand suites”, and L1 retains a run record rather than a recurring test file. Brief criterion 13 requires a failing K1 case to be cut or reduced under that rule. The repair adds the two files to the on-demand inventory and exact-path ignores while leaving all six executable browser cases intact. Removing their timeout overrides changes no browser behavior.

Actual source remains the contrast CLI calls in link-style-findings.test.ts and text-contrast-reuse.test.ts, reaching measure-text-contrast.ts's browser-owner launcher. The rejected land log already demonstrates that exact source and its K1 failures. Today's consequence is a permanent on-demand browser suite that still fails under K1, contrary to the locked cut outcome. This is not a request for a different stylistic reading of the recorded choice. The required on-demand restriction was not weighed. Reconcile the disposition with Q1/L1 and the only-catcher duty, keeping accepted historical records instead of retaining the browser cases as tests. No new browser run is requested.

### F6 remains open: the live test wrapper is still executable and inventoried as on-demand

The repair excludes media-range-live.test.ts only in package.json's Workers lane and adds it to verify-on-demand.txt. The new comment says it must never recur, but the file still declares a Bun test whose body directly spawns the full Cloudflare deployment chain. A folder test invocation without that exact package ignore still discovers it. The rejected land log shows this actual input produced five deployments and a 196-second run; it also proves cleanup by authenticated 404/code 10007. No additional live operation is necessary or authorized to show the problem.

This repeats the same named harm in F6: a recorded one-time capability proof remains a permanent live test wrapper. Scoped-verify Q1 includes on-demand suites and L1 preserves the proof as a record. Moving the wrapper to another suite plus a comment does not implement that disposition. A must redo the recorded choice against the complete restriction, retaining any separately required recording/capture source and the fast media checker, rather than leaving this live test invocable through test discovery. No rerun or new grant is requested.

### F2 reopened only for the new seam's missing kept red/plant capture

The report claims a deliberate seam break failed exactly six cases, but supplies no run-check label/path for it. The complete set of check logs from this A visit contains the seam green, the K2 green, three cheap logs and their setup logs. The seam green log contains 258 passes and no failed mutation. The census mutant log proves only census. An unkept in-seat observation cannot establish criterion 13's planted-defect proof for the new browser-free replacement.

Record the existing deploy-core.test.ts cases through akrogon run-check with the new seam deliberately disabled, preserving the same current 258 cases, assertions, helpers and runner arguments. Keep the red-before result on the rejected product using those current accepting cases too, or document a valid equivalent correction backed by the existing land record. Cite the kept red/green command, args, heads/base and output in the report. The accepted current green can be reused where inputs remain identical. No new permanent case or test file is needed. This is a material missing capture introduced by this repair, and the runner/helpers already exist, so it is B-owned capture work, not absent proof machinery or an operator blocker.

### Repair Test-Change audit

The four trailers in c9a327784f2351cad15f67ae4a732cadcfe22df3 are:

- Test-Change: .claude/skills/test-verify/test/link-style-findings.test.ts review F5 plus scoped-verify L1: the browser-bound end-to-end proof leaves merge verify for the on-demand list, its 300s padding stripped under K2; the contrast CLI's failure paths were never fast survivors, the recorded measurements were failure-fast times
- Test-Change: .claude/skills/test-verify/test/text-contrast-reuse.test.ts review F5 plus scoped-verify L1: same return to on-demand, five 300s overrides stripped under K2
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts review F5: the six join-prep cases inject the browser-free capture seam (their assertions unchanged); the three form-delivery real-check cases are cut under L1 as the suite's only positive-path browser proof, the negative wiring covered by the stubbed halt cases
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts review F6 plus criterion 11: the trailing arithmetic case timeout removed; the file leaves merge verify as a completed one-time live proof

Criterion 11 supports all timeout reductions. The seam reduction and removal of the three browser CLI cases cite actual K1 failures and Q1/L1, with the remaining proof gap above. The on-demand dispositions in the first two and last trailers do not satisfy their cited L1 source for the reasons in F5/F6. No test file, AREA.md, fixture, lesson or documentation file was added or deleted in this repair. Opened test-verify/SKILL.md's rendered contrast contract and dev-cf-workers-deploy/SKILL.md's deployment/form-delivery contract; production documented behavior is unchanged by the optional seam. No documentation/index Fix is raised.

### Repair classification and routing

F2 is B-owned: the current accepting file, runner and scratch mechanisms exist, and only kept red/plant evidence is missing. F5 and F6 remain exceptions requiring A to redo recorded keep/cut choices against omitted locked inputs. B cannot delete or filter those cases under the check.repair correction rule. Because B-owned F2 remains, route through check.repair rather than directly to check.fix.

No operator actions, Nits, missing machinery, paid launches, live operations, full verify or test executions occurred in this review. No fresh setup/proof execution was needed to identify these artifact/contract defects. The worktree remains clean at the reviewed head. Earlier Handed to A lists describe prior completed routes; the list below describes this re-check.

## Handed to A (pass-3 re-check)

- F5: redo the contrast-case disposition against the explicit on-demand prohibition in scoped-verify Q1/L1. Exception: recorded model choice, with the omitted binding input identified above.
- F6: redo the live-wrapper disposition against the same Q1/L1 restriction. Exception: recorded model choice/live-action boundary. The prior authenticated cleanup record stands, and no new live action is granted.


## check.repair pass 4 — 2026-12-07

Starting/current head c9a327784f2351cad15f67ae4a732cadcfe22df3, base f23a137e5e092bbda666810212edde51f8cd90a0. F2 alone is B-owned: criterion 13 needs kept red-before/deliberate-break proof for the six new browser-free capture-seam reductions. The existing deploy-core.test.ts, helpers and Bun runner already supply the accepting proof. No case, assertion, filter, helper or committed product file will change. F5/F6 remain the recorded-choice exceptions in the latest Handed to A list. This visit changes no product code, so its pair count is 0.

Proof method fixed before execution: run the current whole deploy-core.test.ts (258 cases) with `bun test --timeout=10000 --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. First substitute only deploy-core.ts's exact rejected-head bytes, keeping the current accepting cases. Then restore the current source, deliberately disable only its optional capture branch, and rerun the same file. Finally restore the exact source and run green with identical arguments. Each temporary substitution uses finally to restore the original bytes. K1 stays active in every run: the rejected/broken branch attempts the guarded browser launcher, which refuses before launch. The other cases use existing Git/tiny emit fixtures and service doubles. No Cloudflare live wrapper or contrast browser test is selected, and no paid or live operation is authorized or invoked. The only extra work is kept capture/recording, not a proof-command correction or a new test.


### F2 capture repaired

All three runs used exactly `bun test --timeout=10000 --isolate ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` from the leaf worktree, through akrogon run-check. The accepting test file and every helper, assertion, fixture and runner flag stayed at c9a327784f2351cad15f67ae4a732cadcfe22df3 for all three runs. No cases were skipped, deleted or filtered: each completed Bun summary records 258 cases. The source base remains f23a137e5e092bbda666810212edde51f8cd90a0.

- check b-repair4-seam-red-before: 1 implementation/check-b-repair4-seam-red-before-1796650536553-1737136.log. Replaced only .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts with its exact bytes from rejected land head 3e1f9dcfb67afe611faac879a89c348526a7616c, then restored in finally. That rejected product blob is 4ac8ad84f87ed1bf19bd009c0b36e938a0055dbc, also the blob at pre-A head 9cf2b544b8586c79b362f18c8becd173c6992f89. The current accepting cases produce 252 pass / 6 fail in 4.82 s. Thus this is a red reproduction on the rejected product using the current proof, rather than a repeat of the old 261-case file or the whole merge suite.
- check b-repair4-seam-deliberate-break: 1 implementation/check-b-repair4-seam-deliberate-break-1796650567237-1740255.log. On current product c9a327784f2351cad15f67ae4a732cadcfe22df3, changed only `if (dependencies.captureSite !== undefined)` to `if (false)` temporarily, then restored in finally. The identical accepting file produces 252 pass / 6 fail in 4.89 s. This is the missing criterion-13 plant capture.
- check b-repair4-seam-green: 0 implementation/check-b-repair4-seam-green-1796650579415-1742859.log. Exact restored product and accepting file at c9a327784f2351cad15f67ae4a732cadcfe22df3 produce 258 pass / 0 fail, 1726 assertions in 4.55 s. This also verifies restoration after both temporary mutations.

Both red logs report `original product bytes restored: True`. Each logs the same six failures: dropped-live-route halt, uncompared emdash protected routes, fully compared emdash routes, FORM_DELIVERY_FAILED with owning offers, candidate-dist plumbing/cleanup, and dry-run form-delivery suppression. Their failure cause is the existing launchTestBrowser K1 refusal. All other 252 cases pass. K1 throws before ensureBrowserOwner/chromium.launch, so the planted and rejected paths do not launch a browser. The source defaults/guards and the test's service doubles remain unchanged. No live Cloudflare wrapper ran.

This completes F2 without correcting or adding a committed case, command, expectation or product behavior. Its correction source is brief criterion 13's planted-defect requirement and the re-check's missing-kept-output finding. Old evidence: an unkept in-seat claim. New evidence: the exact rejected-product reproduction, one isolated deliberate product break, and current green under the same accepting file. The report now cites these current captures instead of relying on that claim. The earlier capture omission was a recording failure, not another defect in the seam. This visit searches/repairs that one current unkept seam claim; the current consumer and census mutant captures are already kept and were accepted at re-check.

Configured dependency setup completed first under the install lock: check b-repair4-setup: 0 implementation/check-b-repair4-setup-1796650514133-1736548.log. Every cited log was read back with akrogon log. No proof command lacked its final check line. The Python mutation wrappers restored bytes before returning the actual test exit status. Test fixture cleanup completed through the existing hooks. No new scratch repo, permanent helper or test file was created, and every own hc proof terminal was removed.

### Exit after F2

Head remains c9a327784f2351cad15f67ae4a732cadcfe22df3, worktree clean. No branch commit was needed for a capture-only repair. This visit's product-code/proof pair count is 0. No permanent proof input changed, so the accepted C10 launcher/custom-runner proofs, C4 retries, K2 matrix and current C12 source-identical consumer proof remain current. The committed-head cheap receipt check-cheap-1796650071338-1359320.log remains historical proof of this same unchanged head. No leaf receipt is rerun for check.fix. No merge suite, full framework:verify or core ran.

F5/F6 remain unresolved for the precise reasons in the latest re-check. The check-issue skill's check.repair rule says “B repairs every Fix except a change to a locked brief or design decision, a new or widened live action, and a recorded model choice.” Those two dispositions require A to redo its recorded keep/cut choices against the omitted on-demand restriction, and B's correction rule does not permit deleting/filtering their cases. No operator action, missing machinery, reusable Nit, paid launch or external mutation is open. Route to check.fix with --pairs 0.

## Handed to A (pass 4)

- F5: redo the contrast-case disposition against scoped-verify Q1/L1, which explicitly includes on-demand suites. Recorded model-choice exception. The accepted six-case join-prep reduction and its now-kept red/plant/green proof are complete.
- F6: redo the live-wrapper disposition against the same Q1/L1 restriction. Recorded model-choice/live-action boundary exception. Preserve the prior authenticated cleanup evidence, and launch no new live operation.


## check.review re-check after pass 4 — 2026-12-07

Verdict: fix, solely for F2's current stripped-consumer proof. Prior reviewed/handed head c9a327784f2351cad15f67ae4a732cadcfe22df3. Current reviewed head 8412640b068d0a393ca4bc60beca6d9bc9a6a156. Base is still f23a137e5e092bbda666810212edde51f8cd90a0, confirmed with git merge-base HEAD origin/main. The repair adds one commit with the same parent c9a327784f2351cad15f67ae4a732cadcfe22df3. No branch refresh or rebase occurred, so the repair range is c9a327784f2351cad15f67ae4a732cadcfe22df3..8412640b068d0a393ca4bc60beca6d9bc9a6a156 and no range-diff is required. The report names pre-amend commit 17394e6df4d2d148a7efdea38979861c30beb6a4. Both that commit and HEAD have identical tree b338c6f79ed6c1298ddbbf3d80d2c1e84616b4d8 and parent, so the amendment does not invalidate its content proof. The planning waiver and implementation notes remain in force.

### F5 and F6 resolved

The repair deletes link-style-findings.test.ts, text-contrast-reuse.test.ts and media-range-live.test.ts, removes their exact-path lane ignores and removes all three from verify-on-demand.txt. There is no longer an executable test wrapper for those browser/live paths in either suite. This directly implements the previously omitted Q1/L1 restriction rather than changing the locked design.

Read the deletion diff against the prior reviewed files and the redone choices in implementation/report.md. For the contrast files, the writer records the loss of browser rendering/verdict-reuse coverage and explicitly assesses the P1-P11/four-risk-area only-catcher requirement. The local rendered-contrast audit does not exercise login/access, spend, data-loss or an outside-service contract. No contradictory fact or omitted binding input remains in that recorded choice. The files are cut under criterion 13 and Q1/L1, not described as redundant tests with an unproven replacement. No browser run is requested to justify their removal.

For the live wrapper, the direct media-range-live.ts capture instrument remains outside test discovery, while the named fast media-checker.test.ts remains in the Workers lane. Its existing cases exercise checkMediaRange over small local responses and serveMediaRange over range windows, statuses and bytes. The repair changes neither that file nor its production range-checking behavior. The prior authenticated cleanup evidence for probe-20261207-mediarange-1 still stands. No live retry, cleanup mutation or fresh grant is required.

The live README now names the surviving direct script in place of the deleted test wrapper. Opened the changed page and the current package/on-demand wiring. No AREA.md changed. Its old final paragraph still refers to the former test:cf-workers-deploy name, but that unchanged claim predates this repair and introduces no new repair finding. No documented production behavior changed, and no new dead file target was introduced: the new direct script target exists. No extra documentation work is requested.

### Accepted verification and unchanged proofs

Read implementation/check-cheap-1796650914142-1779754.log through akrogon log. It completes all configured cheap members on the repaired tree: wiring at 752 tracked test files/36 lanes, K2 at 752 files, census, size and proof-runner checks, contracts, lint, all typechecks, validators and 15 scoreboard cases. No member is blocked or recorded as red. The receipt is for 17394e6df4d2d148a7efdea38979861c30beb6a4, whose tree equals current HEAD as established above.

B's pass-4 rejected-product, deliberate seam-break and green captures remain current for the six join-prep reductions. The production seam, accepting deploy-core.test.ts, its helper/fixture closure and explicit-file command are unchanged in this repair. F1, F3 and F4 remain accepted. The initial done-criterion lock mutation captures retain their unchanged mechanical behavior inputs. The named retry proof's emdash/satellite-network lane bodies and fixture inputs are unchanged. The source cheap receipt proves current source wiring after the cuts.

The report's latest claims of direct survivor-file reruns have no new kept check logs in this A visit, so this review does not cite those unkept claims as additional proof. They do not create another finding: no surviving accepting case, helper or production behavior changed here, and current static ownership is shown by the kept cheap result. No new test run was needed in review.

### F2 reopened only for criterion 12's changed consumer inputs

The latest stripped-consumer green is still implementation/check-cheap-1796649990481-1355392.log, on snapshot fbf8bc973d204679607c2a6c6c8ffb27dd5104aa built from source c9a327784f2351cad15f67ae4a732cadcfe22df3. Read back its relevant result: 753 stripped test files, with the old on-demand entries and package lane ignores. The last deliberate census break, implementation/check-cheap-1796650026500-1357188.log, has those same prior consumer inputs. The latest pass adds only a source-cheap receipt, not a consumer refresh.

This repair deletes three files and changes package.json plus the on-demand inventory, all direct inputs to the stripped consumer's cheap wiring, timeout scan and census. Brief criterion 12 expressly requires consumer cheap, and the repair rule requires a current run when proof inputs change. The earlier c9a32778 snapshot is accepted historical evidence but does not execute this final consumer tree. Source cheap at 752 files does not establish the stripped release's current result.

B should use the existing nonsparse release construction and already-approved identical-tree/source-ancestor correction to record consumer cheap on the final source tree, with the established isolated census-break control. Keep exact release/snapshot/source identities and the tree-equality guard in review-B.md and implementation/report.md. No new permanent case, test file, product change, live action or machinery is needed. This is a material current-proof gap introduced by the repair's changed inputs, not a request to repeat the unchanged seam or launcher proofs. It is the only remaining Fix and is B-owned capture work.

### Repair Test-Change audit

The four trailers in 8412640b068d0a393ca4bc60beca6d9bc9a6a156 are:

- Test-Change: .claude/skills/test-verify/test/link-style-findings.test.ts review F5 pass-4 plus scoped-verify Q1/L1: deleted outright — browser-inherent, on-demand suites are covered by the same prohibition, the land log is the kept record; no fast replacement exists for rendered contrast measurement
- Test-Change: .claude/skills/test-verify/test/text-contrast-reuse.test.ts review F5 pass-4 plus scoped-verify Q1/L1: deleted outright — the verdict-reuse orchestration is CLI-internal behind the browser capture, no fast reduction; recorded loss named in the report
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts review F6 pass-4 plus scoped-verify Q1/L1: deleted — a completed one-time live proof under grant G3b with authenticated cleanup evidence; the replay instrument survives as a direct script invocation
- Test-Change: .claude/skills/dev-cf-workers-deploy/test/live/README.md review F6 pass-4: the run instructions now invoke the proof script directly since the test wrapper is deleted

Accepted the three deletion sources against criterion 13/Q1/L1 and the recorded only-catcher assessments, including the named fast media checker and prior cleanup record. The README trailer is harmless additional context for the direct invocation change. No test file was added, no surviving assertion was weakened and no lesson line changed. No added-file gap or frozen-citation change is present.

### Routing

F5/F6 are closed. The previous Handed to A lists are finished historical handoffs; no exception remains for A in this review. F2's final consumer capture uses existing tools and is B-owned, so request check.repair with verdict fix. No missing machinery, operator action, reusable Nit, paid/live operation, new branch edit or commit occurred in this review. The worktree remains clean at 8412640b068d0a393ca4bc60beca6d9bc9a6a156. No full framework:verify/core/merge check ran.


## check.repair pass 5 — 2026-12-07

Starting/current head 8412640b068d0a393ca4bc60beca6d9bc9a6a156, base f23a137e5e092bbda666810212edde51f8cd90a0. F2 alone remains: criterion 12's stripped-consumer cheap needs current source inputs after the three test deletions and lane/on-demand edits. F1/F3/F4/F5/F6 are resolved, no Handed to A or operator action remains, and this visit changes no branch code or accepting test. Pair count is 0.

Use the previously approved proof-command correction unchanged: build an actual release with the source buildReleaseCommit function in a fresh nonsparse temporary Git repository, then create a proof snapshot with that identical release tree and the final source head as parent solely for the configured producer gate's valid merge-base requirement. Assert tree equality, removal of issues/scoreboard and stop-census key/token, and removal of the three deleted test files. Create a second snapshot differing only in the census final success message/exit, as the deliberate-break control. Keep the snapshots as unreferenced Git objects, not branch or remote refs, and remove temporary repositories/indexes after success/failure. Run both complete configured cheap checks only through akrogon verify --sha, then run the source-head akrogon verify receipt before merge. No full framework:verify/core/merge check, browser, server, paid session or external mutation is part of this proof.


### F2 current consumer proof repaired

The existing source buildReleaseCommit function ran in a new nonsparse temporary Git repository, using source objects through alternates and ref 8412640b068d0a393ca4bc60beca6d9bc9a6a156. Only its exported Git-tree function was called; its publishing CLI did not run. It created actual release 774604202229a82f25384ce4e506a41fefacb66b, tree 01a01b825e756abb6f6b5599cd669f8f7643466e. It has no parent, as the real release builder specifies for a first release.

Consumer proof snapshot c0dd68d76c122be8269e3ef33bec21ee695132f8 has exactly that tree and parent 8412640b068d0a393ca4bc60beca6d9bc9a6a156. This repeats the approved source-ancestor correction solely for the configured producer gate's merge-base requirement. The equivalence guard is tree identity: every file, script, case, helper, fixture and runner configuration is identical to the actual stripped release. No test is skipped, filtered or changed between release and consumer snapshot. The scratch construction asserts that issues/, .claude/scoreboard, the test:stop-census key/token and all three deleted browser/live test files are absent. The resulting consumer has 750 tracked test files.

The deliberate-break snapshot is 8d65ae3c7328de7911f62868cac6ba407dfab805, parent the same final source head, tree f4c364768cf7cd8b4e8f2f9e33f355aea569b1c1. Its only file difference from the green snapshot is .claude/hooks/scripts/check-test-census.ts: the final success log/exit becomes an error log/exit 1. No type-unreachable top-level exit or other mutation was introduced.

Construction/identity proof: check b-repair5-consumer-context: 0 implementation/check-b-repair5-consumer-context-1796651307429-1800968.log. The temporary nonsparse repository and release-builder indexes were removed after construction. The new Git objects were fetched locally into the common object store without branch/remote refs or FETCH_HEAD writes; their identities above retain the evidence without retaining a scratch repository.

- Green command: `akrogon verify --sha c0dd68d76c122be8269e3ef33bec21ee695132f8`, exit 0. `verify cheap: 0 implementation/check-cheap-1796651333254-1801565.log`. All configured consumer cheap members complete: wiring and timeout scan at 750 files/36 lanes, census, size and proof-runner checks, contracts, lint, typechecks and validators. No blocked member or hidden red remains.
- Deliberate-break command: `akrogon verify --sha 8d65ae3c7328de7911f62868cac6ba407dfab805`, exit 1. `verify cheap: 1 implementation/check-cheap-1796651359546-1802897.log`. Only census fails with its deliberate-break message; every other cheap member completes. This is intentional negative proof, not a known-red cover.

The earlier consumer capture was valid on c9a327784f2351cad15f67ae4a732cadcfe22df3 but did not include the final deletions and lane/on-demand changes. These two captures replace that stale input proof for criterion 12. No proof machinery, branch file, accepting case or product code changed in this visit, so no branch commit or Test-Change trailer is required. This is a pure capture repair and its pair count is 0.

### Final verification and merge exit

Configured setup ran first under its install lock: check b-repair5-setup: 0 implementation/check-b-repair5-setup-1796651233842-1798733.log. All cited logs were read back with akrogon log. No run lacked its completed check line. Every own hc proof terminal was removed. No paid/live operation, browser, server or site build ran. The only complete check sets were the two consumer cheap proofs and the source leaf verification, all through akrogon verify. No full framework:verify/core/merge check ran.

Final `akrogon verify` ran on committed head 8412640b068d0a393ca4bc60beca6d9bc9a6a156 and exited 0, reporting `reuse receipt 9a6bdd07-1193-41de-8113-1641c0ee5b3c tree=b338c6f79ed6c1298ddbbf3d80d2c1e84616b4d8`. This is the current-head tree and the accepted pre-amend/source receipt; the command chose reuse rather than rerunning unchanged checks. Its kept output, implementation/check-cheap-1796650914142-1779754.log, was read back again: all source cheap members complete green, wiring/K2 at 752 files, both main typechecks green and 15 scoreboard cases pass.

All earlier behavior proofs stay accepted: the K1 launchers/preload/stubs and staged runner are unchanged, the K2 scanner and its 20-shape capture are unchanged, the direct-file retry and its two-area fixture lane bodies are unchanged, and the six reduced join-prep cases retain their current red-before/plant/green evidence. F5/F6's final cut decisions are accepted in the re-check above. F2 is now resolved on the final consumer inputs. No Fix, handed item, operator action or Nit remains. No reusable Nit needs a lesson record. Branch head is unchanged and the worktree is clean. Request merge with --pairs 0; the full merge run and its per-root execution read remain land/door work.

## check.repair pass 6 — 2026-12-07

### Red merge evidence and disposition

Incoming merge-exit=red, run=d1d1d580-a32a-4c8c-b06e-fe2e04c2e747, top=8412640b068d0a393ca4bc60beca6d9bc9a6a156. state.merge_exit contains no base, base_verdict or refusal. The merge-attempt row 7d7d25c1-d372-4699-8454-226429177139 records built_on=f23a137e5e092bbda666810212edde51f8cd90a0, matching the verify row's patch_base. No rebase or main change occurred.

Read both kept land logs through akrogon log:
- implementation/check-verify-1796651552656-1806835.log: initial full run, 10977 tests; three named failures.
- implementation/check-verify-1796651559954-1806835.log: land's narrow retry, 3 tests; editorial identity passes in 1733 ms, client-handover preview passes in 105 ms, staged K1 case still fails in 17 ms.

The two initial 10000 ms timeouts are inconsistent. Their test files have no leaf diff, the retry exercises the same named cases successfully, and no defect traced in the leaf or main explains them. No uncovered main red is established. They receive no branch change, handoff or new retry. K1's persistent assertion failure has a concrete leaf cause below, independently of any repeated-title/base-green presumption.

### F7 repaired: committed K1 stubs were not executable

Source: the real land's fresh checkout of this leaf's seven new .claude/hooks/k1-stubs files. git ls-files -s on the rejected head lists every stub as 100644, while this seat's filesystem has all seven at 0755. core.filemode=false hides that difference from ordinary git status. Consequently PATH lookup in the clean merge checkout skips the intended refusals, breaking criterion 10 and allowing inherited executable tools to win.

The earlier F4 repair correctly fixed inherited PATH ordering but tested existing local executable files. It did not validate the Git modes a new checkout receives. The same defect was checked across the complete K1 stub directory: all seven entries were affected, and all seven are repaired. No additional K1 stub exists.

Commit f0e4ef934eaa5d09425ffe565c98285b8d25973a changes only those seven Git modes from 100644 to 100755. Blob contents, tests, assertions, fixtures, package scripts and runner configuration are unchanged. No Test-Change trailer is required for these non-test command files.

- Before: check b-repair6-mode-red: 1 implementation/check-b-repair6-mode-red-1796651757319-1982703.log. On rejected HEAD, a Python wrapper applies the exact tracked Git modes locally, runs `bun test --timeout=10000 --isolate ./.claude/hooks/tests/verify-aliases.test.ts`, and restores the original filesystem modes in finally. All seven cases execute: six pass and the same staged K1 title fails. This reproduces a clean checkout's permissions without launching a real tool.
- After: check b-repair6-mode-green: 0 implementation/check-b-repair6-mode-green-1796651794775-1983939.log. The same seven unchanged cases pass with 32 assertions. An additional recorded check exports only the committed runner and stub directory with git archive into a fresh temporary directory. Every exported stub has 0755 and exits 1 with its refusal. A tiny package fixture invokes that exported staged runner with the source node_modules/.bin first in inherited PATH; its lane reports flag=1 and resolves astro to the exported stub. The archive and fixture are removed automatically.

This is B-owned mechanical repair. Pair count is 1 for F7: the executable command artifacts changed and B wrote the additional committed-tree acceptance recording. No test case was added, deleted, skipped, filtered or weakened.

### Current consumer and source verification

Setup completed under the configured install lock first: check b-repair6-setup: 0 implementation/check-b-repair6-setup-1796651726066-1981822.log.

Criterion 12 refreshed on final source f0e4ef934eaa5d09425ffe565c98285b8d25973a, tree 07db612d09ac1d7951350b42257494204ffd1698. The unchanged exported buildReleaseCommit function ran in a fresh nonsparse temporary repository and produced actual release 7d1f612a3ba7f37585293bae29bea88036c74566, tree 43432d42810fc4fc0b25de1c067f8d56a9fa870e. Consumer proof 881cfcec1e3e39176ecb540c0fcc93c7f699c78c has that exact tree and the final source head as parent. This repeats the approved proof-command correction solely to supply the producer gate's valid merge-base, preserving every file and runner input of the real release.

Construction verifies 750 consumer test files, all seven committed stub modes 100755, and no issues/, scoreboard or test:stop-census key/token. The deliberate-break snapshot 8733544bd18cb2248214f94069f92c40aef33fed changes only the census final success message/exit into DELIBERATE BREAK/exit 1, with the same parent and all other inputs. Construction: check b-repair6-consumer-context: 0 implementation/check-b-repair6-consumer-context-1796651830225-1985030.log. Temporary repositories/indexes are removed; the three proof objects were fetched locally without branch/remote refs or FETCH_HEAD writes.

- `akrogon verify --sha 881cfcec1e3e39176ecb540c0fcc93c7f699c78c`: exit 0, verify cheap: 0 implementation/check-cheap-1796651858389-1985955.log. Every consumer cheap member completes.
- `akrogon verify --sha 8733544bd18cb2248214f94069f92c40aef33fed`: intended exit 1, verify cheap: 1 implementation/check-cheap-1796651874080-1987046.log. Only census fails; every other cheap member completes.
- Final committed-head `akrogon verify`: exit 0, verify cheap: 0 implementation/check-cheap-1796651889061-1988143.log. Current source tree, 752 test files, all configured cheap members green, including 15 scoreboard cases. This executed fresh rather than reusing the prior receipt.

All cited logs were read back with akrogon log, including verify setup logs. C10's executable-stub/custom-runner part is refreshed by the committed-tree capture. Launcher guards and their existing side-effect-spy proofs have identical bytes and control flow, independent of file permission changes; those earlier records remain current. K2, wiring, size, proof-runner, rerun and cut inputs are unchanged, so their accepted behavior records remain current. C12 is refreshed above.

No paid or external action, site build, server, browser or full merge suite ran in-seat. All own proof terminals and temporary files were removed. F1–F7 are resolved, no Handed to A item, operator action or reusable Nit remains, and the worktree is clean. Request merge with --pairs 1. The command owns the full land run and the door's per-root read.
