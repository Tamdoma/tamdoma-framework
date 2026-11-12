# Map B: framework-check-review

Independent opening map. Read-only investigation, 2026-11-11.
No other slot's map for this chart was read. No agents, network, paid calls,
verify lane, test run, Git write, or scratch project was used.
The only repository file I wrote is this map.

The checkout was moving during the investigation: the brief's a0348c225e
became 201fd809e4. Counts below are observations, not a frozen baseline.
The satellite-writer-contract and verify-flake-repairs leaves moved from
open to closed while I read. Do not create competing leaves for them.

Path abbreviations used below:
H = .claude/hooks
W = .claude/workflow
S = .claude/skills
B = .claude/workspaces
All paths are relative to the repository root unless absolute.
A path followed by a function identifies inspected code. A named Markdown
section identifies inspected process or evidence. Unchecked parts are explicit.

## Position

F1. Reduce named mechanisms, not checks by their number.
The record supports retiring a prose-table enforcement family, demoting
one style validator family, and cutting specific historical or copied-text
proofs. It does not establish that most runtime guards are unnecessary.
Five recorded blocks are plainly wrong: read-only commands containing the
text select-mockup.ts. Keep the selection protection and fix its classifier.
Sources: H/pretool/pretool-bash-lease.ts main; the common-dir block ledger;
W/scripts/contracts-verify.ts runBlueprintCoverageChecks;
S/cast-draft-changelog/scripts/humanizer-wrapper.ts runHumanizer.

F2. Keep the already decided boundaries.
Identity, target, approval, secrets, destructive and public effects stay.
Full verification at merge stays. No test selector, quarantine, automatic
check expiry, blanket timeout increase, or new mandatory paid review loop.
Sources: agent-latitude/forks/check-retirement.md Taken;
test-cost/forks/always-floor.md Taken;
verify-revisit/forks/cut-rules.md Taken, all under issues/chart/.

## Census, grouped by what can go wrong

F3. Counts that are established, with different units kept separate:

- 9 registered admission rules in H/infrastructure/enforcement/engine.ts
  RULE_PRIORITIES and loadRules. Every rule is a pre-Skill rule today.
  browser-path-policy also declares Agent. The settings have no general
  PreToolUse Agent adapter, so that declaration alone is not another live hook.
- 14 validator boundaries in H/index.ts preWriteValidation and its four
  pipeline helpers. One, state-transition, needs previousState. The hook
  adapter does not supply it, so I do not count that branch as a demonstrated
  live Write/Edit refusal. The other 13 have reachable dispatch paths.
- 27 files in H/validation, not 27 independent runtime blockers.
  They include fixture utilities, warnings and static scans.
- 7 verification-gates.json files, 48 entries, 46 distinct skill/id pairs,
  33 resolved script paths. The duplicate token-contrast id has three routes.
  Every entry has blocking: true. These counts exclude satellite ITEM_KINDs.
- 23 CoverageFindingKind values in H/infrastructure/phase-contracts-coverage.ts.
  20 concern the prose tables. Three check actual phase routes/publication.
- 7 other contracts finding families in W/scripts/contracts-verify.ts
  findingRefs, in addition to the 23 coverage kinds.
- 2 static scan entry points in package.json: skills:scan and sections:scan.
- 219 package scripts, 181 reachable by following named scripts from
  framework:verify. Cheap has 23 direct members, core 16. These are not
  independent guard counts: core includes four aggregate rest lanes.
- A filename inventory finds 96 check/verify/coverage-like production
  scripts in 23 skill directories, excluding fixture/self-test/test files.
  This is a navigation count, not proof that all 96 block a live phase.

Sources: the named files and keys, settings.json hooks, and local filename
and JSON inspection. I did not count every internal refusal branch as a rule.

G1. Wrong person, source, destination or authority. KEEP.

- H/index.ts preWriteValidation invokes validateForkScratch,
  validateSelectionFields, validateOrchestratorWork and validateProgressionTuple.
  They protect scratch ownership, selected-design authority, declared worker
  outputs/business writes, and the checked phase tuple writers.
- H/validation/validate-spec-path.ts validateSpecPath calls decideSpecPath.
  It rejects unsupported .spec destinations. Category knowledge comes from
  the registry. It is not simply a fixed list of spelling preferences.
- H/validation/validate-deploy-accounts.ts validateDeployAccounts refuses
  unresolved account fields and secret values where env variable names belong.
  validate-partner-identity.ts validatePartnerIdentity checks the partner key.
- H/validation/business-write-gate.ts decideBusinessWrite protects client
  records, from-client files, create-only additions and media optimizer scopes.
- H/pretool/pretool-read.ts main refuses an undeclared business source read
  when a live worker window declares its allowed source_paths.
- H/pretool/pretool-personal-browser.ts main denies a fork's personal-browser
  call. The engine's browser-path-policy.run rejects alternate browser skills.
- H/pretool/pretool-bash-lease.ts main blocks a fork when the Bash command
  contains /select-mockup\.ts/. This implementation is too broad, P3 below.

A valid accepted variation is a worker writing its declared output, the main
session reading business inputs, or a non-selection command. Protection
must remain even when a particular classifier is repaired.
The secret/destructive permission deny rules in .claude/settings.json are
another blocking surface. I inspected the settings, not the host's enforcement.
No claim that these hooks intercept every possible shell mutation.

G2. An invocation with unusable inputs or a wrong run identity. KEEP.

The nine registered rules are checkpoint-gate, user-phase-gate,
verification-gate-failure, browser-path-policy, handoff-schema,
phase-sequence, manifest-enforcement, context-embed and parallel-execution.
Their .run functions live at H/infrastructure/enforcement/rules/<id>.ts.

- handoff-schema.run calls validateHandoffSchema: envelope, skill identity,
  route, receiving input declarations, output paths, deltas, business bindings
  and declared operator invariants. Positional skills bypass handoff validation.
- phase-sequence.run calls validatePhaseSequence and checks the declared actor.
  It refuses skipping predecessors and contradictory revision scope, accepts
  direct mode and returning to an earlier phase under its contract.
- manifest-enforcement.run refuses a missing/outside-spec/unreadable manifest,
  an absent unit or a non-pending unit. Extra top-level keys are accepted.
- context-embed.run refuses a provided embed_as context missing from the unit
  spec. Context not supplied by the handoff needs no embedding.
- checkpoint-gate.run refuses later work while approval is pending or stopped.
  user-phase-gate.run preserves operator-owned input phases.
- verification-gate-failure.run refuses unrelated work on unresolved current
  findings or effort mismatches. It admits the failed skill's recovery path.
- parallel-execution.run delegates to validateParallelExecution. This includes
  real manifest/control-plane compatibility, not just an item threshold.
  The batched path also enforces the chosen parallel policy and override.

H/pretool/pretool-skill.ts runAdmission adds effort/model pins, host-version
floor, resume-state freshness, retired-design refusal, completed-log collision,
slot identity/capacity, lease ownership and declared-output authority.
Its main and runAdmission fail closed on enforcement errors.
Do not remove host or effort evidence because they look like process:
the worker cannot establish what context/effort the host actually delivered.
I read the callers and rule bodies, not every helper branch in the 1,500-line
handoff validator. I found no current evidence licensing deletion of these
families. The mandatory parallel count deserves a separate named keep test
if touched, not removal of the whole rule that also guards batch identity.

G3. Work never finished, evidence stale, or outputs missing. KEEP core guards.

H/posttool/skill-completion.ts completeDispatchResult evaluates context delivery,
missing logs, failed/residue/unresolved log facts, line-shaped HALT/status
signals, gate findings/unrun gates, effort eligibility and progression.
Its failure code union records distinct outcomes, not a generic success.
consumeVerificationGates consumes attempt-bound evidence. It does not execute
scripts. A failed completion updates state and blocks later work/phase close.
It does not undo the tool that already finished.

H/posttool/posttool-core.ts evaluateVerificationDisposition calls
H/infrastructure/deliverable-verification.ts runDeliverableVerification.
That checks six functional groups: nonempty log, legacy deliverable directory,
handoff outputs, route/unit/log inventory obligations, unresolved obligations,
and literal placeholder content in the first bounded part of obligation files.
The final predicate's quoted-example false positives remain possible, but I
found no current real block or fully traced surviving reviewer for retiring it.
Keep for now. It is not an agent judgment of finished content.
Shared promotion must succeed before progression.

W/scripts/advance-phase.ts decide, pendingRefusals, checkManifestRule,
checkGateRule and triageRefusals refuse a wrong phase tuple, checkpoint close
through the wrong path, unfinished or unsuperseded failed dispatches, uncovered
units, stale/unrun gate evidence and unresolved current problems.
They accept already-left immediate predecessors, covered repaired work and
current scoped operator acceptance where allowed.

H/userprompt/userprompt-controls.ts handleCheckpoint and
handleCheckpointOverride refuse approval/skip when an approval skill owns it,
deliverables fail, or checked resolution fails. deliverableRefusal re-runs
runDeliverableVerification on approval. Photo/video intake refusals also live
in validation/validate-photo-intake.ts evaluatePhotoIntakeGate and
validate-video-intake.ts evaluateVideoIntakeGate. I inspected their refusal
sites, not their full state machine.

H/posttool/subagentstop-skill.ts handleSubagentStop distinguishes handback,
suspension and terminal completion using host/transcript evidence. Its main
exits allow. A suspended run is not completed merely because an agent stopped.
The rest of the posttool adapters converge on these completion/state paths.
I did not trace every lifecycle adapter end to end.

H/infrastructure/verify-deliverables.ts verifyDeliverables is a separate legacy
existence/batch utility and manual CLI. Production-source search found its
export/re-export and own CLI, not a caller in current completion. Do not count
it as a second currently proved live completion gate or promise a win from
removing it. validateSkillDeps likewise had no production caller in the search.
The skills AREA claim that hooks enforce skill-dependencies.yaml is stale
against that search. contracts-verify still checks its generated bytes.

G4. Site runtime, published effects and machine consumers. KEEP by default.

Execution owner: H/infrastructure/verification-gates.ts
resolveGateApplicability, gateBindingMatches and executeVerificationGates.
The latter runs the script, records its result and refuses malformed bindings,
missing scripts, errors and timeouts through failed run evidence.
These are the complete manifest entries inspected:

- S/dev-build-astro/verification-gates.json: 18 entries on default,
  build-verify and page-assembly-finalize routes.
  default-404 -> verify-404.js;
  composition-coverage -> verify-composition-coverage.js;
  data-granularity -> verify-astro-data-granularity.js;
  architecture-compliance -> verify-astro-architecture.js;
  markdown-leak-dist -> verify-markdown-leak.js;
  h1-meta-content -> verify-h1-meta-content.js;
  motion-coverage -> verify-motion-coverage.js;
  sitemap-shape -> verify-sitemap.js;
  page-map -> verify-page-map.js;
  archetype-intent -> verify-archetype-intent.js;
  nav-closure -> verify-nav-closure.js;
  href-gate -> verify-href-gate.js;
  consent-lifecycle -> verify-consent-lifecycle.js;
  analytics-id-presence -> verify-analytics-id.js;
  schema-conformance -> verify-schema-conformance.js;
  script-execution -> verify-script-execution.js;
  first-paint -> verify-first-paint.js;
  lighthouse-floor -> verify-lighthouse-floor.js.
  Paths are under that skill's scripts/.
- S/dev-build-emdash/verification-gates.json: 17 entries on development.
  Reuses the Astro 404, markdown, H1, page-map, archetype, nav, href, schema,
  consent, analytics-id, data-granularity, sitemap and motion checks.
  Adds scripts/gate-script-execution.ts, scripts/verify-emdash-compare.ts,
  and Astro's verify-emdash-seed.ts and verify-emdash-queries.ts.
- S/dev-create-pitch/verification-gates.json: three assemble entries,
  scripts/verify-markdown-leak.js, verify-pitch-motion-mount.js and
  verify-pitch-motion-coverage.js.
- S/arch-create-analytics-config/verification-gates.json: two entries,
  scripts/verify-analytics-apply.js at analytics-apply-execute and
  scripts/verify-offer-import.js at analytics-apply-verify.
- S/design-create-design-system/verification-gates.json: four entries,
  scripts/verify-satellite-tokens.mjs on satellite and
  scripts/verify-token-contrast.ts on default, satellite and targeted.
- S/design-satellite-homepage/verification-gates.json: one entry,
  scripts/check-homepage-directions.ts on network-plan.
- S/write-satellite-content/verification-gates.json: three entries,
  scripts/check-chrome-set.ts and check-editorial-direction.ts on prep,
  scripts/check-home-display.ts on display-copy.
  These are boundary files, not this map's excluded ITEM_KIND census.

Manifest descriptions name the outcomes and valid variations. Among them:
missing/false 404s, broken hrefs, invisible motion, nonexecuting analytics,
consent granted too early, lost GTM resources, unrenderable seed blocks,
uncrawled routes, stale content and bad design/schema inputs.
Those are not interchangeable with a capable model's judgment of prose.
Count rules such as H1, Lighthouse 85 and JSON 200KB need their own keep test
when touched. I did not establish valid-work refusals for changing them here.
I read all seven manifests and the executor. I did not read all 33 script
predicate bodies. Keep here means no removal licensed by this investigation,
not renewed approval of every regex they contain.

G5. Per-lane checks outside the manifest mechanism. Mixed, trace before cutting.

The inspected Phase Contracts sections of the website, landing, pitch,
SEO/strategy, satellite and technical-fix blueprints identify actual owners.
The full function body of every cited script was not checked.

- Website and landing additionally use check-writing-pages.ts structureIssues,
  extraction/component/render/meta/image coverage and finished-site review
  through test-verify. Their contracts cite verify-composition-coverage.js,
  verify-local-business-coverage.ts and scan-section-shape-alignment.ts.
  These check machine-readable sections/fields and rendered omissions.
- Copy review has four lanes in S/write-review-copy/scripts/check-review-edit.ts
  recordLane, comparePage and compareLane. Website freezes raw frontmatter,
  marker order and approved spans, and requires one metadata delimiter.
  Landing freezes H2 lines and page title lines. Pitch freezes structural JSON
  and requires nonempty prose. Satellite freezes body link target sets,
  sentinel count and parsed title values. These are not all exact-byte checks.
- Design has S/design-satellite-homepage/scripts/check-design-instructions.ts
  checkSubroutines, and checkSpec; the former pins instruction text, the latter
  checks actual spec fields. S/_shared/scripts/check-site-design.ts also
  chooses version-specific package validation. P4 separates these jobs.
- SEO technical audit names scripts/prepare-analysis-directory.ts in its
  blueprint. Backlink audit uses scripts/check-analysis-completion.ts and
  verify-analysis-completion.ts for saved results and hashes. Its humanizer
  contract is agent-read with a separate Python fixture counter. It does not
  call the shared humanizer executable.
- Deploy includes public-target/build-hash/approval gates outside the seven
  manifests. The satellite blueprint names deploy-current-dist-hash and
  website names review-deploy, review-off and Lens closure proofs at
  S/dev-cf-workers-deploy/scripts/deploy-core.ts and integrations/lens/closure-proof.ts.
  I inspected the blueprint declarations, not these deploy predicate bodies.
  Protection gates stay. No production deploy was inspected or attempted.

G6. Prose about enforcement rather than enforcement itself. PROPOSE P2.

W/scripts/contracts-verify.ts toExitCode blocks on generated dependencies,
generated log-facts prose, handoff input declarations, old singular dispatch
references, skill frontmatter/gate declarations/effort oracle, and coverage.
The seven noncoverage findingRefs kinds are skill-frontmatter,
verification-gate, effort-oracle, handoff-input-declaration,
singular-subroutine-reference, skill-dependencies-stale,
log-facts-contract-stale. Subroutine conformance warnings do not block there.

The 23 coverage kinds, exactly as declared in
H/infrastructure/phase-contracts-coverage.ts CoverageFindingKind:
missing-section, malformed-row, unknown-phase, unclassified-phase,
overclassified-phase, unknown-enforced-by, unknown-blocks-at-kind,
enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail,
non-canonical-canonical-evidence, duplicate-failure-code,
unresolved-source-artifact, unresolved-consumer-artifact,
paired-artifact-mismatch, empty-artifact-cell,
sibling-advisory-missing-issue-slug,
sibling-advisory-missing-promotion-criterion,
no-blocking-row-missing-reason, parallel-barrier-missing,
phase-route-missing, phase-route-unknown,
phase-mockup-route-missing-publish.

The first 20 inspect Phase Contracts prose tables. The final three inspect
frontmatter routes/publication via checkPhaseRoutes and
checkMockupPublicationRoute. Do not delete the final three with the tables.
checkParallelBarrierRows requires paired explanatory table rows. The runtime
barrier is implemented elsewhere, not by that table.
Production references to the Phase Contracts parser found contracts-verify
and the section scanner, not the phase execution engine.
No consumer of those tables that executes the workflow was found.

G7. Static scans. Keep real shape rules, propose P2/P5 for preference rules.

H/scripts/scan-skill-shape.ts scanRepo/toExitCode can block on size,
migrated shape regressions, tracker orphans and scanner errors.
checkSize requires <=500 lines without an allowlist, or no growth beyond a
tracker budget. Catalog/file surjection, routes, inputs and fork tools have
real consumers. Old singular/plural dispatch residue duplicates some
contracts-verify checks. This is a static merge lane, not a scan that I found
running before every Skill admission.

H/scripts/scan-section-shape-alignment.ts scanRepo/toExitCode guards shared
section roles, component consumes_shape and fixture consistency. Legacy flat
consumers are report-only. validateBlueprintRows separately requires literal
mentions of the scanner and the exact upkeep string
"meta-create-blueprint; meta-update-skill-subroutines" in each blueprint.
That last check guards the scanner's documentation, not rendered data.
Retiring that predicate does not retire section-role validation.

G8. Style preferences. PROPOSE P1.

S/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts
matchesForParagraph uses case-folded substring presence, once per pattern per
paragraph. runPatternRule applies density/per-paragraph limits to those hits.
S/cast-draft-changelog/scripts/humanizer-wrapper.ts runHumanizer invokes nine
rules with --quiet. Exit 1 becomes HUMANIZER_BLOCKED with usually empty detail.
Its dry-run path separately calls assertClaimsSourced before runHumanizer.
The skill writes unpublished material for operator review, not a public send.
Nine style ids: em-dash, banned-words, formulaic-sentences, promotional-tone,
vague-attribution, hedging, formatting-tells, chatbot-artifacts, knowledge-cutoff.
The last two hard-fail. The other seven use the faulty counting behavior.
The other-eight/whole-validator decision is parked in the humanizer chart,
not settled by its em-dash report.

G9. Tests, tooling and repository state. KEEP breadth, review individual proofs.

package.json and issues/config.yaml require cheap before leaf review and
full framework:verify at merge. The effective akrogon config wraps cheap in
its install/own-modules guard and full merge verification in akrogon verify.
merge_covers: [cheap] avoids another separate cheap command at the same merge,
but the full command itself contains cheap. The framework command runs
run-with-root-state-guard.ts -> run-verify-stages.ts runStages:
cheap first, core only after cheap succeeds. Core has parallel members and
four sequential rest lists. Hooks selftest additionally has a checkout guard.
These state guards prevent the test process itself changing the checkout.
Do not remove them because a test should have been hermetic.

## Record, including its limits

F4. Block ledger read in full at .git/tamdoma-blocks.jsonl.
H/infrastructure/block-ledger.ts resolveCommonDir/appendLedgerLine writes
there once per exitBlock, shared across worktrees. Filter: test_run is falsy.
5,052 total rows, 5,035 marked tests, 17 without a test marker.
Non-test-marker range: 2026-10-16T15:58:01Z to 2026-11-11T15:46:18Z.
Not having a marker is not proof of an ordinary production run: the first
row is inside the pilot consumer.

| Rule/source | Code/kind | Rows | What the record establishes |
| --- | --- | ---: | --- |
| bash-lease | selection-writer | 5 | grep/cat/sed-style reads refused because command text mentions the script |
| fail-closed | pretool-write-error | 1 | checkout identity mismatch in a pilot nested consumer, not a classified valid-work false block |
| write-validation | fork-scratch | 1 | write targeted scratchpad/el2 rather than caller agent directory, an ownership violation |
| contracts-verify | unclassified-phase | 1 | landing blueprint lacks classification, actual workflow defect not established |
| contracts-verify | log-facts-contract-stale | 3 | same SHA, three runs of generated-prose drift |
| contracts-verify | skill-dependencies-stale | 2 | generated contract drift, two SHAs, downstream break not classified |
| contracts-verify | skill-frontmatter | 4 | one live skill row and three rows on a frozen nested fixture at one SHA |

No other rule/code pair has an unmarked row in this ledger.
Do not turn that into "all other guards were never used".
H/infrastructure/hook-logger.ts exitBlock appends the row. The personal-browser
hook uses permissionDecision deny directly. Userprompt refusals use emit plus
additionalContext. Completion failures record state. Script refusals can throw.
Those paths are not all represented by exitBlock. Nor is this a fleet ledger
for separate consumer Git repositories. Quiet-check exposure is unmeasured.

F5. Verification and timing records were read locally, not rerun.
At the first count issues/verify-runs.jsonl had 2,157 rows.
A later count during activity had 2,158: 1,236 leaf and 922 merge.
It listed 2,146 command log paths, only 71 still at their recorded paths.
Some may have moved from open to closed, so 2,075 absent paths do not all mean
lost evidence. Ended runs grouped by exact tree plus scope had 186 repeated
groups and 252 runs beyond the first. This proves repeated inputs to the
repository checks, not that the same host state or external inputs persisted.
No proposal here reuses a green result solely because its Git tree matches.

The initial command outcomes were cheap 1,149 green / 79 nongreen, verify
460 green / 458 nongreen. These are command outcomes, not defect catches.
I did not label all red logs. A ~50% verify-red proportion cannot establish
that ~50% of rules are bad or that failed runs were valid code.

F6. issues/timings.jsonl had 71,613 rows at the first read.
For check_end, cheap: 1,413 records, median 25.603s, range .027-316.505s.
Its latest 20: median 19.242s, range 15.406-21.685s.
Verify: 1,065 records, median 309.792s, range 14.582-2306.777s.
Its latest 20: median 331.882s, range 302.586-391.671s.
These mix successes/failures and historical revisions. They are costs, not
before/after experiments. issues/merge-attempts.jsonl initially had 785 rows,
with holder/members/outcome/load evidence. I did not attribute queue wait to
any framework checker. Merge-turn scheduling belongs to akrogon.

F7. A specific recent green run is useful evidence, not a new baseline test:
run 5ffe22c5-4728-473b-877d-9b1de9c52883, font-check-private-browser,
issues/verify-runs.jsonl and its check-verify-1794421264685-2565241.log,
now under issues/closed/verify-flake-repairs/font-check-private-browser/implementation/.
It recorded 307.040s overall, cheap 15.4s and core 291.5s.
Its 56 Bun runner summaries report 9,600 test executions across 672 file
executions. This excludes custom assertion scripts and is not a unique-file
census. hooks:selftest alone reports 5,051 tests / 334 files / 122.72s.
Static current package-target expansion found 673 unique directly targeted
Bun test/spec files with 8,798 syntactic test/it declarations. Parameterized
cases and custom scripts make that an unsuitable exact runtime case count.
817 nonfixture test/spec files existed in the broader source inventory.

That run's large members: satellite-network 280.73s, cf-workers-deploy
153.06s, meta-content-coverage 68.15s, render-satellite 65.86s,
homepage-design 47.09s, live Lighthouse floor tests 41.93s.
Individual tests include two private-browser boundary cases at 60.67s and
54.70s, and an EmDash local-start case at 99.96s. They prove real boundaries.
I did not establish a safe cheaper substitute for those cases.

F8. H/selftest-timings.json has 303 file entries totaling 383,404ms serial
file time, median 202ms. It is scheduling data, not current suite wall time.
Top stored entries: driver-failure-mode 38,030ms, capture-failure-mode
30,598ms, fork-terminal-stop 22,118ms, subagent-stop-handler 17,355ms.
The 303 entries are fewer than the 334 files reported by the newer green run.
H/infrastructure/admission-timing.ts warnAdmissionTiming emits only above
6s of the 8s host limit. It does not persist an admission timing ledger.
I found no ordinary per-admission timing dataset to quantify further savings.
The hook-budget reports record the prior structural reductions, not a usable
per-rule production cost distribution. Other admission/scan/hash costs below
are unmeasured unless specifically stated.

F9. Red records and flakiness show test problems, not check truth.
issues/red-records.jsonl: 18 rows, nine opened and nine notices. They include
capture-failure-mode twice per name, old test-changed selection cases,
shared-browser launch-count cases and an EmDash cold-install case.
No resolved/cause record there proves broad check retirement.
akrogon flaky was read: 27 displayed aggregate entries, including 35 verify
"log gone", 12 "no test name", two "unnamed", font cases, capture ordering,
storefront evidence and the assembler parity case. Some are already repaired.
The log-gone group was deliberate deletion per unnamed-verify-reds Off route.
I did not recalculate all flips or change akrogon.

F10. Recorded examples by guard group:

- G1: the scratch ownership row caught an actual boundary violation.
  The selection-writer five are direct evidence of false refusals.
  No production catch/false rate for account, secret or public-effect guards.
- G2/G3: agent-latitude/new-rules-pilot implementation/report.md records
  old form-only rounds 6, initial new 11, eight new rounds caused by
  LOG_FACTS_UNRESOLVED on parent-subroutine references in batch logs.
  After the fix the recorded comparison was new 1 against old 5, with a
  fresh 2,799s / $13.51 run and no accepted defect. This is one segment,
  not a controlled proof about every lane. The log rule was wrong, not
  evidence that missing-output, effort or phase identity checks are pointless.
- G4/G5: closed checker-false-reports briefs show honest output refused by
  architecture markdown handling, colon prose misread as URLs, ref prop shape
  guesses, link-only paragraphs, and an analytics-ID JSON treated as page copy.
  Closed check-accuracy/font-variables accepts real CSS variable fallbacks.
  Those repairs moved checks toward their consumers rather than deleting them.
- G3/G5: closed review-halt-repairs/gate-repair-verdict preserves a failed
  review verdict/repairs while removing a false HALT for completed review.
  closed hidden-tab-probe/controlled-probe-visibility corrects hidden-tab
  observations instead of classifying them as invisible site content.
- G6: ledger proves stale prose/table blocks, no demonstrated site defect
  caught by those table-only rows. Generated log prose drift is likewise
  not proof of a runtime defect. The route checks have real consumers.
- G7: no ordinary scanner defect catch/valid-work block was found. Threshold
  counterexamples below come from code, not a claimed incident rate.
- G8: humanizer-occurrence-count Findings records free probes where "enhanced"
  trips "enhance", "where is a" trips "here is a", and a corrected count adds
  35 failures on valid bold labels among saved files. No real changelog block
  is recorded. I read the current substring/count functions, did not rerun
  those probes or pretend the saved Markdown files were production changelogs.
- G9: tests expose real bugs and harness faults. Recent flakes alone are not
  evidence for dropping their protected outcomes. See P6/P7 and the existing
  closed verify-flake-repairs leaves.

F11. Relevant lessons, read in learnings/LESSONS.md:
2026-09-12 pins obsolete instruction wording;
2026-10-01 exact discovery prose assertions and read sources mistaken for writes;
2026-09-19 a valid handoff log write denied for lacking a date prefix;
2026-09-27 approval-record producer/consumer conditions deadlocked adoption;
2026-10-29 a refusal whose own recovery is illegal after advancement;
2026-10-28 every merge paying a live-tool repair repeatedly;
2026-10-29 Lighthouse host signal missing load distortion.
These support failure classes and review questions. They are observations,
not renewed rules, and do not prove the present implementation still fails.
issues/log.jsonl had 6,244 transition rows at first read. It supplies outcomes
and repair counts, not a join assigning each transition to a checker cause.
I did not invent a per-rule catch rate from it.

## Named keep-test proposals

Each proposal below needs the operator where it changes a refusal or a
mandatory rule. No proposal is effective merely because this map recommends it.

P1. DEMOTE the whole humanizer executable family from changelog blocking to
one style note at its existing unpublished operator review.
Guarded outcome: formulaic/assistant-like changelog prose.
Valid refused work: an ordinary sentence with "enhanced" or "where is a".
Survivor: assertClaimsSourced, render/link/shape validation, and operator review.
Loss stated plainly: no automatic veto of the two hard-fail assistant phrases.
Remove thresholds, the wrapper call, exclusive executable fixtures and mandatory
style-repair instructions. Do not keep an agent-enforced ban with the same
numbers. Useful advice may remain advice. Coordinate once with the parked
humanizer-occurrence-count decision. Do not approve it there and here separately.
Sources: G8 code; that chart's rule-fate Findings and Off route.

P2. RETIRE the Phase Contracts table enforcement mechanism, the first 20
CoverageFindingKinds in G6, and scan-section-shape-alignment.validateBlueprintRows.
Guarded outcome: incomplete or stale explanatory tables and upkeep mentions.
Valid refused work: a working phase with no prose classification row, an empty
"why no blocking" cell, a differently worded upkeep sentence, or two table
rows sharing a diagnostic name while the runtime gates still work.
Survivor: actual frontmatter route/publication checks, admission declarations,
phase-close evidence, runtime gates and their independent functional tests.
Nothing then guarantees every prose promise has a table row. Accept that loss
explicitly instead of adding a required model checklist for the same tables.
Keep checkPhaseRoutes/checkMockupPublicationRoute and the actual section-role
scanner. A leaf must separate them from runBlueprintCoverageChecks first.
Delete table-authoring mandates in meta-create-blueprint/SKILL.md,
its libraries/blueprint-quickref.md Phase Contracts, and affected
meta-update-skill-subroutines instructions. Those holders were located, not
fully read. Optional useful human documentation is not a new blocking duty.
This removes a whole class of documentation-only merge failures. Time unmeasured.

P3. REPAIR selection-writer classification, KEEP selection authority.
Guarded outcome: a fork selecting/retiring the operator's design.
Valid refused work: five ledger commands that only read select-mockup.ts.
The current substring test is the root fault.
Survivor must still refuse actual selection/import execution by a fork.
select-mockup.ts main/runSelect/admitSelected validates target/selection but
has no demonstrated caller-identity replacement for this hook.
Therefore deleting the regex alone is not acceptable. The leaf must prove
known-bad real invocation forms stay refused and mention-only reads pass,
using the existing execution/caller boundary if one is available. I did not
find or design a sufficient replacement command parser in this map.
This is a protection repair for operator review, not quiet retirement.

P4. RETIRE the copied-prose assertion family in
check-design-instructions.checkSubroutines and
S/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts
checkPhotoRuleSubroutines, with exclusive instruction-wording tests. Preserve
checkSpec, real save/package/direction gates and photo relevance evaluation.
Guarded outcome: writers/reviewers not seeing the intended design or photo rule.
The photo script also demands every semver in the rule paragraph equal the
current version. It runs in cheap as test:photo-relevance-rule. A separate
historical-version reference in that paragraph is refused even when the
current rule and version are present. Its exact text/version assertion does
not establish the model applied the rule. No real photo-rule false block was
found. The actual relevance verdict/evidence obligations are not retired.
Valid refused work: equivalent clearer instructions without the exact exported
sentence, or a harmless example mentioning a forbidden token.
Survivor: the actual spec/package predicates and context delivery. The part of
single-source context injection already delivered by display-design-rule-owner
must not be implemented again. Before deletion, trace each remaining copied
rule and its create/repair context, and retain meaningful behavior proofs.
No claim that a save gate can judge instruction clarity or replace a required
operator override. If a rule has no functional survivor, name that loss.
Sources: the two named functions. checkSubroutines includes exact RULE/OVERRIDE strings and forbidden
style_hints:, section_list:, layout_catalog:, layout: tokens. Its checkSpec is
a different job. Pure prose meaning belongs in the existing skill review.
This is a family reduction, not a request to regenerate every capture.

P5. RETIRE scan-skill-shape.checkSize's 500-line and tracker no-growth refusals.
Guarded outcome: large skill instructions using too much context.
Valid refused work: a 501-line coherent skill or an extra explanatory line
above a historical tracker budget, with identical live routes and outputs.
Survivor: host context-delivery verification, real route/file/input checks and
human skill review. No byte/token budget is guaranteed by a line count.
Loss: no hard static skill-size budget. Existing tests T03/T04 and size/tracker
cases go with this rule, not the catalog/schema/fork-tool checks.
No production incident or measured cost saving established. Lower priority
than P1/P2. Do not add another numeric budget under a different name.

P6. FOLD historical assemble parity into independent current behavior proofs,
then retire its whole old-checkout mechanism if the proofs earn it.
Exact test: B/seo/satellite-network/test/body-binding.test.ts,
"assembled pages and evidence drafts are byte-identical to the pre-extraction assembler".
Guarded outcome: assembly extraction changing page/evidence output.
Valid future refusal: an intentional compatible output/evidence change whose
old historical implementation is no longer the required output.
Known actual nuisance: one 61,291ms timeout versus 60,000ms on 2026-11-08.
Recent green cost: 13,033.24ms. Test creates a Git worktree at c13538d8c,
links modules, and invokes old/current assembly for sentinel and swap pages.
Survivors: adjacent real-assemble -> staleBodyBindings case, explicit body-hash
change/missing-body/swap cases, and assembly tests on current output.
They share finalBodyFor-style implementation, so agreement alone can be
self-consistency rather than an independent expected answer.
A planted assembly/link/hash defect must turn a kept independent case red.
No such plant was run here. No immediate deletion licensed by test age/flake.
This removes historical checkout/fixture drift as a failure class once earned.

P7. PROPOSE the remote-image recorder acceptance change already carried here.
Guarded outcome: build-time remote fetching.
Valid refused work: a build that fetches nothing while moshi-hook sends local
path-only GET / probes to the recorder's own listener.
S/dev-build-astro/test/remote-image/run.js http.createServer callback records
all senders; top-level check requires proxyLog.length === 0.
Adopt exactly unnamed-verify-reds/forks/repairs.md Taken Q1 if operator agrees:
exclude and print path-only requests whose Host is 127.0.0.1:<recorder port>
or localhost:<recorder port>; keep full URLs, CONNECT, other hosts/ports and
missing Host red. State the loss: a build deliberately sending that same
path-only request to the listener would no longer count.
Survivor: proxy-control.js planted real build fetch, plus exact negative cases.
Reported frequency about 1/40, not independently measured here.
This is a predicate/recorder-rule change, not a retry or timeout repair.

P8. PROPOSE small assurance-text corrections, not new refusal paths.
Source: review-metadata-suffix Off route, map-merged Siblings, and current
check-review-edit.ts recordLane/comparePage.

- Quickref: replace "check-review-edit.ts check proves it" with an honest
  instruction to run it, scoped to invariants actually recorded.
- Prior G5: meta-mapping titles are outside the checker target. Keep any
  required title behavior, stop claiming this script compares that file.
- Prior G7/G9: approved exact-wording lines in landing/pitch are not separately
  compared. Approval protection is not retired by deleting an assurance claim.
  No new script ban or new paid review loop follows automatically.
- Prior G10: satellite compares every body target, not only dilutors.
  Say that. Target protection stays.
- Prior G12: satellite title comparison is parsed-value equality, not bytes.
  Say that. Equivalent YAML spelling already passes.

The current delimiter count is KEEP, not a proven duplicate.
comparePage requires exactly one whole delimiter line. check-writing-pages.ts
structureIssues checks existence and position before the last section marker,
not exactly one delimiter. A missing delimiter is not valid work under the
current reader contract. No valid-work false refusal of the count was shown.
Do not remove it on the assertion that the later check is identical.
These corrections are too small for five leaves. One bounded assurances leaf,
separate from the already closed/ongoing suffix-specific promise correction.

P9. RECORD the shared-script/config repeat gaps for production reach, then
chart each real identity loss under the keep test before adding a refusal.
The config schema repeat and runInit's missing promised sequence check are
recorded by directions-duplicate-site Off route. I inspected runInit's sites
iteration/Maps, not the config schema's complete consumer chain.
Directly inspected functions:
family-membership.ts resolveFamilies deduplicates custom slugs with Set;
batch-lane.ts validatePartition overwrites duplicate unit_id in a Map but
checks repeated assignments, batch ids and path collisions;
image-slot-assignment.ts loadManifest/checkComposition lets the last repeated
page/section/slot assignment win.
These can be real machine-identity ambiguity, not arbitrary count rules.
Do not call them proven production defects without tracing the producer and
consumer. They were already Off route as reach-untraced; that is still true.
Disposition: propose bounded reach/proof work as a fork, no immediate new guard.
An object keyed by site_id does not solve duplicate JSON keys.

P10. RECORD, low priority: per-code content findings in the existing verify log.
writer-checker-rule-source/check-reduction Taken expressly left it undecided.
Use the existing retirement review, not a dashboard or a new blocking registry.
This review used the ledger, so its two-unused-reviews sunset has not fired.
I did not inspect the current verify log writer enough to propose its exact
field. Content ITEM_KIND predicates are excluded from this census.
Do not build telemetry merely because future reviews might use it.

F25. Concrete test-shape examples beyond the aggregate counts:
checkPhotoRuleSubroutines pins a copied sentence and version placement.
check-design-instructions.test cases in the green log include "the three
subroutines carry the exported constraint rule and override text verbatim"
and instruction wording for the hero, own-block and form-silence rules.
The inspected test source is S/design-satellite-homepage/test/design-instructions.test.ts.
P4 licenses reviewing those exact assertions, not deleting the package
binding/save-check behavior cases beside them.
S/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts afterAllCalls and
its parameterized test read two test files and require an explicit afterAll
timeout argument. That pins one cleanup implementation rather than proving
cleanup. Its guarded outcome is not preference: orphan fixture roots and
hook timeouts. Fold it only with a real lifetime/leak witness for both
cache-response and worker-response, as F16 states. No proof was run here.
The old shared-browser count cases in red-records have a recorded cost
criterion, so their numeric form alone does not make them useless.
Fixed wire ids, schema enums and parsed order that downstream code actually
uses remain functional checks. I did not exhaustively classify all 9,600 cases.

## Work repeated over unchanged bytes

F12. Established repeats and already removed repeats:

- Full verify contains cheap even after leaf cheap passed, because the merge
  tree may include other changes. The 186 exact-tree/scope repeat groups are
  separately measurable evidence of reruns on unchanged repository inputs.
  Reusing these results globally would change earlier merge decisions and
  akrogon, so it is recorded here, not charted as a cache/selector leaf.
- H/infrastructure/verification-gates.ts executeVerificationGates already skips a current
  attempt-bound gate run. Dist-tree resolution/hash is cached once per
  execution for gates that need it. Removing that existing reuse is not a win.
- Same inputs in a NEW attempt can execute gates again. Binding a result to
  session/window/opened_at prevents stale evidence reuse. Cross-attempt reuse
  needs checker version, complete inputs, build and environment identity.
  No measurement here proves its benefit or a complete key. Unmeasured.
- Completion parses log facts after validateLogRoute already parsed a write.
  It then checks obligations, and userprompt deliverableRefusal checks them
  again on approval. Bytes can change between these moments. The second check
  is not proved redundant merely because both use the same helper.
  No immutable-output receipt was established for eliminating it. Unmeasured.
- The 18 Astro entries run for the three listed routes. That does NOT mean a
  normal dispatch runs all three sets. gateBindingMatches selects the current
  route. I did not demonstrate a full suite run on identical dist in all
  three phases of an ordinary project. Do not count 54 gate executions.
- Contracts regenerate dependencies/log-facts prose and check tables on each
  cheap run. The ledger has the same log-facts SHA blocked three times in
  under a minute. P2 removes the table maintenance class. Other generation
  scan costs are unmeasured here.
- skills:scan and contracts-verify both inspect obsolete singular dispatch
  syntax and several declaration shapes. They inspect static source, not
  per-project outputs. No extra merge guard is needed to enforce the same
  syntax twice, but a complete overlap-by-predicate proof was not performed.
  Keep input schema consumers. Fold any demonstrated duplicate in its owner.
- The design prose checker repeats exported rules and a test repeats them
  again. P4 removes copied wording constraints; it does not replace them with
  two copies generated by a new verifier.
- The historical assembler worktree repeats unchanged old source every merge.
  P6 is measured at 13.03s in one green run, with one 61.29s timeout on record.
  It does not promise a 13s full-suite gain since lanes overlap.
- Hook-budget already removed the admission catalog walk and full transcript
  tail rescans, and moved gate execution out of hooks. H/pretool/pretool-skill.ts
  runAdmission and current engine support that result. No remaining runtime
  call to skills:scan/sections:scan was found before every phase start.
- Suite-reshape already shares default/no-card captures. Merge-verify-time
  already replays bound real chain evidence instead of repeated Lighthouse.
  Re-proposing either as a new reduction double counts delivered work.

## Earlier decisions and delivery status

F13. All requested CHART.md Forks taken sections were read.
The decisions bind until the operator changes the relevant named behavior.
Closed folders below show delivery recorded, not a new reproduction by me.

| Chart | Binding result | Recorded delivery |
| --- | --- | --- |
| agent-latitude | thin admission, reader-owned shapes, pilot before widening, no automatic retirement | closed/agent-latitude/{block-ledger,check-defect-statements,new-rules-pilot,outcome-delivery,output-dirs-after-admission,pilot-trials} |
| satellite-check-latitude | named ratio/pair/count changes only, closed schemas/other kept codes, own tests pinned to function | closed/satellite-check-latitude, not blanket latitude for every check |
| check-accuracy | one real producer projection/reader, no guessed field or CSS interpretations | 14 closed leaf folders under closed/check-accuracy, including coverage-roles,component-loader,font-variables,media-identity,gate-anchors-labels,body-links |
| checker-false-reports | fix wrong binding, architecture and coverage classifications | closed/checker-false-reports/{binding-checks,link-paragraph-coverage,architecture-gate,analytics-sink-skip} |
| check-speedups | whole-command measurement, cheap parallel, real playback fix | closed/check-speedups/{cheap-parallel,playback-pause-wait} |
| verifier-boundaries | machine schema plan, canonical built dist, plain repair/form judgments stop blocking | closed/verifier-boundaries/{schema-machine-plan,dist-root-binding,verifier-function-repairs} |
| website-checkers | declared facts replace guesses, unresolved measurements stay unresolved | closed/website-checkers/{composition-page-map,footer-action-entry,consent-script-execution,overlay-contrast,root-route-spelling} |
| hook-budget | append-only transcript reads, no catalog walk, no gate scripts in hooks | closed/hook-budget/{transcript-positions,admission-reads,gate-runs-outside-hooks} |
| hook-state-writes | agent ledger only moves out of shared lock, recovery rules stay | closed/hook-state-writes/agent-ledger-files |
| test-cost | breadth lock, full merge verify, cheap changed-work proof, real boundary cases | nine leaves under closed/test-cost/browser-cost and always-floor |
| suite-reshape | share captures, split measured lanes, helper transport elsewhere | closed/suite-reshape/{capture-share,core-lanes} |
| verify-speed | no selector, recorded time not guessed ceiling, batching and lane layout | closed/verify-speed/{hot-suite-concurrency,manifest-deterministic,verify-lanes,verify-pile-rules} |
| merge-verify-time | fail-closed bound recording replay, no build-count change, measured rebalance | closed/merge-verify-time/{chain-evidence-capture,chain-recorded-audit,verify-lane-balance} |
| verify-time-tradeoffs | per-state rerecord, cheap staleness, pinned Chromium | closed/verify-time-tradeoffs/chain-recording-upkeep |
| mockup-lane-false-stops | output path identity, visible measurement, completed failed review is not HALT | no same-name epic found; closed/trailing-slash-outdir/output-dir-identity, hidden-tab-probe/controlled-probe-visibility, review-halt-repairs/gate-repair-verdict, review-freshness/hash-only-freshness and review-gate-log/gate-log-facts are related delivered owners |
| completion-evidence-gate | host terminal notice and actual handback offer evidence | closed/completion-evidence-gate/{legacy-shell-notice,handback-offer-evidence} |
| split-phase-gates | route binding and actual gate function proof | closed/split-phase-gates/{gate-route-binding,deferred-gates-enable,internal-gate-function} |
| halt-prose-match | shared column-zero line matcher, no old stuck-record migration | closed/halt-prose-match/halt-line-signal |
| framework-systemic-wins | this repo only, class of repeated failures then time then tokens, chart every real win | its split supplied this session's charts, not one delivered catch-all leaf |

The full table's paths are under issues/ unless prefixed H/W/S/B.
I did not individually audit every closed leaf's proof report.
For mockup-lane-false-stops the final delivery linkage is incomplete; do not
infer an undelivered fix merely from absence of a same-name folder.

F14. The five specifically questioned follow-through items:

- Block ledger DID land: closed/agent-latitude/block-ledger and live writer.
- pending-log-read DID go: no rule file in the nine-rule registry, outcome
  delivery is live via formatCompletionNotice and notices. The closed owner
  is agent-latitude/outcome-delivery. No proposal to remove it again.
- Output directories DID move after admission/window authority:
  pretool-skill.ts runAdmission calls enforcement, openDeclaredOutputAuthority,
  then mkdir; failures release slot/window. Closed output-dirs-after-admission.
- Quarterly quiet listing is a standing OPERATOR duty, not an absent automated
  implementation. agent-latitude/CHART.md Pending steps says so. No completed
  quarterly review record was found. Less than a quarter has elapsed since
  the October 16 decision. Protection checks are excluded from quiet retirement.
- Lesson sweep is still recorded as operator-owned, waiting for akrogon#95
  and installed rule adoption, not an unimplemented framework leaf. I did not
  verify that external issue or claim the prerequisite remains open today.
  No sweep result was found in this review. Do not add a lesson scanner here.

The same Pending steps also requires before/after leaf repair counts and
ordinary observations before a second workflow adopts pilot rules. I did not
find/reconstruct that widening evidence. Keep it as an explicit missing proof.

## Incoming candidates, each disposed

F15. review-metadata-suffix Off route:
quickref assurance -> propose P8;
metadata_delimiter count -> keep, later structureIssues is weaker;
G5/G7/G9/G10/G12 -> one honest-assurance correction P8, not five new checkers.
Its own review-suffix-promise leaf owns the suffix sentence only.

F16. unnamed-verify-reds Off route and repairs Taken:
C6 historical assembler -> propose P6 with a surviving red plant;
C1 remote listener probes -> propose P7, operator decision;
fixture-install process-exit cleanup and the other afterAll hooks -> record a
separate lifetime question, no guard deletion. The helper's exit cleanup not
running under bun test is recorded evidence from that chart, not rerun here.
Per-case disposal in kit-fixture-dispose is now closed. cache-response.test.ts,
worker-response.test.ts and teardown-timeout.test.ts remain separate owners.
Removing the source-text hook guard alone would be deleting a check without
changing cleanup. A real leaked-root witness would be a better surviving
proof, but this map has not established one replacing those two hooks.
C2/C3 -> already closed font-check-private-browser/capture-observation-order.
C5 storefront/singles -> keep existing guards, causes unproved, reread after
those repairs rather than new retries. The unscoped formspark proof is outside
verify and only recorded. Merge-turn work is akrogon, out of chart scope.

F17. writer-checker-rule-source Off route and check-reduction Taken:
rest-of-framework -> this map;
per-code counts -> P10 record, no new monitoring mechanism;
#595 humanizer -> P1 coordinated with its parked operator decision;
#596 directions duplicates -> that parked chart owns the actual directions
refusal, P9 covers only the separately recorded config/shared helpers;
#597 suffix -> its own review-suffix-promise leaf;
unknown_proper_noun -> KEEP. The attempted move needs a permanent post-repair
truth review, explicitly rejected by the existing decision's cost condition.
Generated hub child coverage and dilutor_link_duplicate are also recorded in
that Off route. They overlap the excluded ITEM_KIND territory. I did not
inspect their current predicates and do not silently authorize deletion here.
Disposition: record back to the named content-rule owner for a separate named
operator keep test, not a generic framework cleanup leaf.

F18. humanizer-occurrence-count Off route / rule-fate Findings:
other eight rules and validator -> propose P1;
quiet diagnostics -> goes with retired blocking mechanism, no separate fix;
seven saved recordings -> keep as history, no retrospective rerecord;
CRLF fixture discrepancy -> record only, unrelated to rule retirement.
The em-dash-specific questions remain parked until the operator answers.

F19. directions-duplicate-site Off route:
config site_id repeats plus family-membership/custom slugs, batch manifest ids
and image-slot keys -> P9, production reach needed before a guard leaf.
Its two-directions-row acceptance decision is that chart's operator question.
Do not turn the four off-route observations into new refusals by autopilot.

F20. framework-systemic-wins/map-A Not yet wins:
large recorders, repository fixture weight and 235KB of runbooks are only
size observations. No delivered-context/runtime cost is established by those
numbers. No cleanup leaf. The closed-report/lifecycle problem belongs to
akrogon. This avoids creating code from a file-size impression.

## Existing owners, at the end of this read

F21. Six open readiness files were present at the last inventory:

- issues/open/review-metadata-suffix/review-suffix-promise
- issues/open/predeploy-replan/content-prep-forecast
- issues/open/predeploy-replan/predeploy-replan-route
- issues/open/predeploy-replan/replan-walk
- issues/open/network-distinct-values/network-text-inventory
- issues/open/network-distinct-values/network-text-gates

Their briefs were read. The first owns the suffix wording. The three replan
leaves own making an unbuilt network receive fresh planning/fixes and clearing
obsolete downstream authority. The two network-text leaves own shared repeat
inventory and its gates. None owns P1-P7 as proposed here.

Ten initially open leaves were found closed at the end:
verify-flake-repairs/{font-check-private-browser,capture-observation-order,
kit-fixture-dispose}; writer-checker-rule-source/{satellite-writer-contract,
finding-remedy-records,display-design-rule-owner,provider-ranking-contract,
chrome-label-owner,weave-recorder-session-limit,page-brief-construction}.
Do not re-chart their code or their already authorized three content refusals.
Closed status here is filesystem observation plus the live advancing HEAD,
not an independent approval of each implementation.

## In-flight and live projects

F22. Removing a current source check does not remove its frozen counterpart.
S/dev-render-satellite/scripts/render-sites.ts resolveRendererVersion takes
an explicit listed upgrade first, otherwise the saved build record's
renderer_version, otherwise the current version. versionDirFor
checks the selected bundle/runtime. freeze-renderer.ts writes closure/runtime
records. check-site-design.ts reads the version/upgrade binding.
The existing homepage-design test explicitly distinguishes the frozen 1.12.0
contact rule from 1.15.0. Therefore editing only today's check can leave an
in-flight project blocked by yesterday's pinned predicate.

Prose gates/hook rules load current repository code, whereas persisted gate
findings and attempts live in hook state. Removing a gate declaration without
retiring its old pending finding can still leave verification-gate-failure.run
or advance-phase.pendingRefusals blocking unrelated recovery.
A removal leaf must exercise a run stopped at that exact old finding, resume
it, and prove that unrelated identity/target/approval failures still block.
No blanket deletion/reset of hook state or unit outcomes.
Sources: completeDispatchResult/consumeVerificationGates,
verification-gate-failure.run and advance-phase.decide.

For in-flight network fixes, use the already owned predeploy replan path where
needed, invalidate only affected artifacts/evidence, and prove the continuation.
For a live site, keep its pinned plan/renderer/build. No mass rebuild, migration
or renderer overwrite. A new renderer release alone is not a fix for an
in-flight network unless the supported upgrade route actually reaches it.
The brief's live/in-flight rule stands. I inspected code and fixture evidence,
not any real customer's current project directory or fleet inventory.

## Shapes, forks and proposed split

O1. One named check per leaf.
Easy to review and roll back, but leaves copied preferences and the machinery
that produces the next false block. Good for P3 and P7, weak as the whole plan.

O2. Remove a complete blocking mechanism.
P2 removes prose table bookkeeping as a class. P6, once earned, removes the
historical checkout comparison class. Risk: deleting functional route checks
or independent expected output along with irrelevant machinery. Keep those
owners explicitly. This is the preferred shape for supported family cuts.

O3. Move a family to one existing review note.
P1 fits because a changelog already goes to unpublished operator review.
Risk: the same style demand returns as mandatory model repairs, or the
proposed review does not run on repairs. Delete the obligation, not just exit 1.
The rejected proper-noun move demonstrates why reachability matters.

O4. Cut repeated work while preserving acceptance.
Useful for a proven duplicate run. Current-attempt gate reuse and prior
capture sharing already exist. Cross-attempt caching adds completeness and
invalidation problems. This map has no measured ready leaf for that mechanism.
P6 can save runtime without relaxing assembly outcomes if the survivor is proven.

O5. Record only.
Correct for untraced repeat gaps, size-only recorder/runbook observations,
akrogon-only changes and unknown red causes. It preserves current stops and
therefore does not solve their class. It is not my recommendation for P1/P2.

Q1. Does the operator retire the nine-rule humanizer blocking family, accepting
loss of automatic hard-fail phrase detection and keeping one review note?
Resolve the parked em-dash/whole-validator fork once. I recommend yes, P1.

Q2. Does the operator retire the first 20 table coverage kinds and the scanner's
BLUEPRINT_ROW_MISSING requirement, retaining actual phase-route/publication
and section-role validation? I recommend yes, P2.

Q3. Which existing boundary should enforce caller identity for selection while
read-only commands can mention the script? P3 needs a concrete real-negative
and real-read matrix. Keep protection while that is established.

Q4. Does the operator retire the remaining copied-prose checks in
checkSubroutines/checkPhotoRuleSubroutines and static line-budget stops,
keeping actual shape/context/photo verdict checks? Separate named choices P4/P5, not consent to all checker removals.

Q5. Which exact independent current assembly case proves a planted sentinel
or swap/hash defect once the historical comparator goes? P6 waits on proof,
not on a timeout increase. The operator approves folding the named test.

Q6. Does the operator accept the recorder's own-Host exclusion and stated loss
in P7? Earlier chart correctly left that acceptance decision here.

Q7. Are the config/shared repeat gaps reachable from honest current producers?
If yes, who owns the boundary and what valid variation must continue to pass?
P9 is not authority to add four new schema checks.

Q8. Which keep-test proposal actually eliminates the instruction obligation
and its old-state refusal, not just one script branch? This is required for
P1/P2/P4 and any frozen-renderer change. Paid proof, if it changes a recorded
model procedure and is needed, must be named and approved per call under N1.
No spend was made for this map.

A1. First ask the operator about whole families P1/P2, then P4/P5.
Destinations: a humanizer enforcement leaf coordinated with its existing
parked chart; a prose-table enforcement leaf; a remaining copied-prose-check
leaf (design and photo) only after subtracting display-design-rule-owner; a separate line-budget
leaf only if approved. No universal rule registry or keep-test validator.
These remove classes of preference/maintenance false stops before chasing time.

A2. In parallel only after authorization and contracts exist, one selection
classifier repair P3 and one remote recorder rule leaf P7. They have distinct
owners and proofs. One failed valid read is not permission to retire identity.

A3. Then a historical assembler proof-fold P6, measured before/after with the
same retained functional cases. Inspect next expensive repeated work using
kept run logs. Do not promise the lane's full 280s disappears with a 13s test.
Keep full merge verify and the already delivered browser/capture repairs.

A4. Last, one small assurance correction P8. Keep P9 as a reachability fork,
P10 as a record unless an actual review needs the count. No adjacent cleanup.
When each named family is authorized, remove its exclusive fixtures/tests and
mandatory text in the same leaf. Retained tests must prove a done criterion
or reproduce a proven bug, rather than enforce a copied sentence/list/count.
No blanket deletion based on a test name or source search.

A5. One chart is adequate as the decision container, with these bounded leaves.
A simpler executable plan than a universal checker rewrite is: two family
choices, two false-block repairs, one proof-fold, and one assurances correction.
P4/P5 can be declined without blocking that plan. Keep the two parked charts'
operator authority and the six existing open owners rather than merging all
session work into a new epic.

## Limits that matter to the decision

F23. This is an ingress/family census with deeper evidence on actual recorded
false blocks and expensive tests. It is not an exhaustive audit of every
predicate in 96 scripts, every test, every custom fixture case, every deploy
integration or every private consumer run. No ordinary-site end-to-end replay,
new defect plant, paid capture, outside research or new timing benchmark ran.
I did not verify akrogon#95 externally or investigate akrogon source changes.
No temporary project/helper files were created, so none required deletion.
The earlier free probes are attributed to their saved charts, not claimed as
my own execution. No test is declared safe to delete on this map alone.

F24. The supported reduction is specific: remove document/style preference
mechanisms and prove away old duplicated work. The record does not support
removing the runtime, source, identity, target, approval and public-effect
guards as a class. Every change to what blocks still needs its named operator
decision and a working continuation for a project already stopped there.
