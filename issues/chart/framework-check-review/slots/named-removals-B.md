# Blind notes B: named-removals

2026-11-11. Sources inspected at HEAD f754f69c54 and the earlier map's
recorded revisions. No other slot's notes or maps for this chart were read.
No paid/outside call, test, probe, whole verify lane, Git write or scratch
project was used. Only this return file was written.

Abbreviations: H = .claude/hooks, S = .claude/skills,
W = .claude/workflow, B = .claude/workspaces.
Paths are relative to the repository root unless absolute.

Picks: Q1 1a after its reach is made explicit, Q2 2a after its extension
consumer is named, Q3 3a with a bounded contract and an unresolved mechanism,
Q4 4a, Q5 5a. Q6 6c and Q7 7b for now, neither put to the operator.
The important correction to my map is Q6: a copied-rule agreement check
cannot simply go while a required second copy stays. The standing design
explicitly gives that check a purpose. A single-source replacement could
remove that purpose, but it has not been established for the remaining rules.

## Q1: humanizer

### Pick, reason and cost

1a. Remove all nine changelog refusals. A token/substr count does not prove
bad prose. The cost accepted must include assistant/knowledge-cutoff phrases
no longer being caught automatically, not just the seven density counts.
The existing unpublished operator review is the one live place for advice.
No new review loop or machine warning collector.

As written, this is a changelog-only choice. It does not authorize changing
the backlink audit's separate agent-applied gate. My preferred whole-family
removal includes that gate too, but that reach must be named to the operator.
The parked humanizer fork already distinguishes script-only removal from
removal in both places. Do not resolve that distinction implicitly here.

Survivors for changelog correctness:
S/cast-draft-changelog/scripts/run-dry-run.ts runDryRun still calls
preflight, reconcileProof, assertClaimsSourced and applyAndCheckLinks.
S/cast-draft-changelog/scripts/atomic-write.ts atomicWrite still renders,
hashes and atomically writes the unpublished document.
No remaining function should reject prose merely for the nine style tells.
The operator may judge style while reading that draft. That loss of an
automatic style veto is intentional, not a claim that another script catches it.

### Rejected options

- 1b: keeps the harder-to-explain phrase veto. Whole-word matching repairs
  "where is a" but not the decision to veto a legitimate quotation or example.
  It also introduces new matching semantics without evidence they improve drafts.
- 1c: fixes machinery that has not earned its blocking role. It makes the
  seven density rules stricter. The saved 35 bold-label examples show a cost.
- 1d: postpones the family decision and risks two edits to the same holders.
  Use it only if the operator deliberately wants the narrower parked round.

### Evidence, tier, source and date

Operator, 2026-10-16/2026-11-11: check-retirement Taken and signposts Taken,
already read. Retired duty goes with mandatory wording and exclusive tests.

Better-than-training, code inspected 2026-11-11:
humanizer-validator/scripts/lib/rule-runner.ts matchesForParagraph and
runPatternRule use pattern presence and substring matches.
cast-draft-changelog/scripts/humanizer-wrapper.ts runHumanizer calls all nine
with --quiet. runDryRun is the one shared path reached directly and by
atomicWrite. Its independent sourcing/link checks are visible in that function.

Better-than-training, saved evidence read 2026-11-11:
humanizer-occurrence-count/forks/rule-fate.md Question and Findings, including
its attributed probes and seven saved sessions. No real changelog block is
recorded. I did not rerun the probes or infer all old captures are fresh proof.

### Pitfalls, holders and proof before deletion

R1. The refusal returns as an instruction. The changelog leaf must cover:

- scripts/humanizer-wrapper.ts, run-dry-run.ts and scripts/lib/halt-codes.ts.
  Remove both HUMANIZER_BLOCKED and HUMANIZER_CONFIG_HALT from that path.
  atomic-write.ts reaches it through runDryRun, not a second wrapper call.
- cast-draft-changelog/SKILL.md description, Subroutines, Process and checklist,
  subroutines/validation/post-render.md, and kit/quickref.md Proof Rules.
  Remove the required validator invocation and repair obligation.
- cast-draft-changelog/test/run-fixtures.ts: HUMANIZER_FAIL,
  HUMANIZER_ENVELOPE_BODY_ONLY, HUMANIZER_TEMP_FILE_CLEANUP and wrapper import.
  Keep independent claim, link, path, no-op and write-failure cases.
- humanizer-validator/kit/rules/*.yaml for the nine named adapters,
  their known-pass/known-fail fixtures and drift fixtures, run-validator.ts,
  lib/validator-core.ts, lib/rule-runner.ts, lib/rule-loader.ts,
  lib/report-emitter.ts, lib/skip-marker.ts, collect-all.test.ts,
  verify-validator-fixtures.ts and verify-rule-consistency.ts.
  Remove code/tests only when the remaining import graph proves exclusive use.
- humanizer-validator/SKILL.md and INDEX.md, package.json
  validators:verify-fixtures and validators:rule-consistency and their lane refs.
  Do not leave a new script that checks whether retirement wording is present.

Do NOT delete the entire validator directory blindly.
S/test-verify/scripts/{proper-noun-core,render-ready-core,check-writing-pages}.ts
still import markdown-body.ts, paragraph-splitter.ts and/or types.ts.
Their parsing/types and the real proper-name/render checks survive.

R2. Shared advice stays a blocking contract elsewhere. If the operator chooses
whole-family reach, the SAME retirement must additionally cover:

- humanizer-contract/INDEX.md severity/pass metadata, its nine rules/*.md,
  two-pass-audit.md, caveat.md, exceptions.md and relevant SKILL.md directions.
  Retain useful optional advice, not caps, required pass-1 loading or rewrite
  imperatives presented as a gate. Preserve unrelated advice by substance.
- test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md Purpose,
  Pass 1 Contract, Reconciliation With Kit, Procedure, Implementation Notes,
  Verification and HALT obligations that exist only for these style rules.
- That audit's SKILL.md, subroutines/phases/whole-skill-analysis.md,
  kit/INDEX.md and validation fixture INDEX files where they still demand it.
- scripts/verify-validation-fixtures.py load_humanizer_rules and the anti-AI
  fixture checker, its required id list, independent counters and hard-fail
  phrase checks. Its source-citation checks are a different job and survive.
- Exclusive anti-ai-smell fail fixtures and obsolete pass-1 finding expectations.
  scripts/check-analysis-completion.ts / verify-analysis-completion.ts retain
  ordinary report completeness, hashes, source proof and advisory-note shape.

This is the reach decision missing from Q1. If changelog-only is chosen,
leave the audit intact and state plainly that the style rule survives there.
Do not advertise that result as the family gone everywhere.

Observable proofs before deleting the wrapper/fixtures:

- The real dry-run and atomic-write paths accept a correctly sourced narrative
  containing a formerly blocked style phrase, including a hard-fail phrase.
- An unsourced claim and a prohibited/bad link still fail through their real
  owners. A failed validation still leaves no written final artifact.
- Optional advice is present once at the existing review, with no automatic
  style failure code or required repair instruction left on the chosen paths.
- If audit reach is included, its real completion consumer accepts the reports
  without a pass-1 style veto, while an actual missing source/report/hash
  negative still fails. Do not turn an old failure recording into a pass by
  changing the saved verdict. Keep historical captures labelled as history.

R3. Green replay is mistaken for fresh model behavior.
Yes, changing the changelog skill text changes model-facing instructions.
Its current fixture runner is deterministic. I found no dedicated changelog
paid-capture command or saved changelog model recording that must be renewed.
Do not invent one solely to prove removing a synchronous function call.

If shared audit instructions change, the seven saved sessions identified in
the parked fork cease to prove behavior under the new instruction. The existing
bounded candidate is:

bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts

Its driver explicitly tells a Sonnet/medium session to read anti-ai-smell.md
and the humanizer index. It needs the changed completion/fixture contract,
a clean committed source and a covering per-call grant. No reliable dollar
figure is recorded for it. Ask paid-proof approval explicitly if this reach
is chosen. Declining spend is not permission for script-only scope or a silent
reuse claim. The parked fork's 3b is an explicit accepted proof gap, not my
preferred substitute under the current standing recorded-output rule.

### Question missing from the fork

M1. Does 1a remove only changelog enforcement or also the backlink audit's
pass-1 style veto, and, for the latter, is the named fresh capture approved?
Resolve the parked em-dash questions in that same answer. Do not get two
incompatible answers to the same retirement in two charts.

## Q2: Phase Contracts tables

### Pick, reason and cost

2a. Retire table enforcement and delete the tables and their authoring duty.
Unchecked copies under 2b still invite agents to maintain or enforce them.
Cost: no mechanical proof that every prose promise has a classification row,
unique diagnostic label or canonical evidence pointer. Accept that explicitly.
Actual runtime admission, gates, obligations and source contracts remain.

Survivors by owner:
W/scripts/contracts-verify.ts checkPhaseRoutes and checkMockupPublicationRoute
keep phase-route-missing, phase-route-unknown and
phase-mockup-route-missing-publish for blueprints AND extension manifests.
H/validation/validate-handoff-schema.ts validateHandoffSchema and
H/infrastructure/enforcement/rules/phase-sequence.ts run keep actual dispatch
route/input/phase contracts. W/scripts/advance-phase.ts decide and
H/posttool/skill-completion.ts completeDispatchResult keep real completion
and barrier evidence. H/infrastructure/deliverable-verification.ts
runDeliverableVerification keeps output obligations.
scan-section-shape-alignment.ts scanRepo keeps section/component roles.
Nothing replaces the prose-table coverage rule itself. That is the intended cut.

### Rejected options

- 2b: removes the refusal but leaves a duplicate description for future agents
  to treat as authority. More stale material with no demonstrated consumer.
- 2c: keeps merge failures for classification/wording that does not execute
  the phase. The ledger's unclassified row shows this maintenance cost exists.

### Evidence, tier, source and date

Better-than-training, code inspected 2026-11-11:
contracts-verify.ts runBlueprintCoverageChecks parses the tables separately
from routes. checkParallelBarrierRows requires explanatory table pairs, not
the runtime barrier. toExitCode turns their findings into merge failure.
H/infrastructure/phase-contracts-coverage.ts defines 23 kinds, 20 table kinds
and three runtime-route/publication kinds.
scan-section-shape-alignment.ts validateBlueprintRows requires literal scanner
and upkeep mentions. Its role checks are separate.

Better-than-training, NEW consumer found 2026-11-11:
H/tests/extension-verify-gates.test.ts phaseContractFindings calls
parseCoverageOnlyPhaseContracts and runPhaseContractsCoverageChecks.
collectExtensionVerifyFindings includes that result in the blocking live scan.
This is another active use of the purportedly retired kinds.
The 13-blueprint wording misses it.

Operator: the existing keep test and runtime protection decisions stand.
No outside source or paid proof was consulted.

### Pitfalls, holders and proof before deletion

R4. An incomplete retirement leaves extension checks or paid authoring repairs.
Name every holder in the contract:

- W/scripts/contracts-verify.ts table branch of runBlueprintCoverageChecks,
  checkBlockingRows, checkAdvisoryRows, checkNoBlockingRows,
  checkParallelBarrierRows and checkDuplicateFailureCodes.
  Separate and retain route discovery/checks before deleting their shared caller.
- H/infrastructure/phase-contracts-coverage.ts table parsers/checks and the
  20 exclusive finding kinds. Keep whatever the three real route kinds need.
- H/scripts/scan-section-shape-alignment.ts validateBlueprintRows and
  BLUEPRINT_ROW_MISSING, its report declarations and exclusive fixture expectations.
  Retain actual role/shape/fixture-consistency checks.
- H/tests/contracts-verify.test.ts and scan-section-shape-alignment.test.ts,
  their fixtures, synthetic blueprint builders and table-only assertions.
  Keep independently expected route, publication and section-shape negatives.
- All 13 discoverBlueprints outputs: global/_template.md,
  global/fixture-extension-proof.md, landing advertising-landing-page,
  pitch client-pitch-presentation, four SEO blueprints, strategy journey audit,
  and four website blueprints. Use discovery, not a new permanently copied list.
- meta-create-blueprint/SKILL.md Process 4.1, required-section list,
  Validation Checklist and Quality Criteria; libraries/blueprint-quickref.md
  structure example, Phase Contracts section and Common Pitfalls.
- meta-update-skill-subroutines/SKILL.md Purpose, Phase Contracts update step,
  validation checkbox and PHASE_CONTRACT_UPDATE_REQUIRED / table-only
  CONTRACTS_VERIFY_FAILED instructions. Keep contracts:verify for its real
  retained checks. Do not delete genuine route/input authoring requirements.
- W/orchestrator/compact-boundary-resume.md Phase Contracts Annotation.
  Actual resume-state freshness stays in its runtime owner.
- .claude/docs/concepts.md Phase-Boundary Contract Coverage,
  framework-overview.md Verification and llm-context.md affected summary,
  only where they prescribe or advertise the retired mechanism.
  Preserve real producer/consumer evidence principles expressed beside it.

For whole table-family removal, ALSO explicitly include:

- H/tests/extension-verify-gates.test.ts phaseContractFindings and its table
  tests/fixtures. Keep registry schema, attach point, phase-subroutine,
  contribution-target and merge-conflict checks.
- .claude/extensions/{emdash-add-offer,emdash-cms,journey-strategy-buildout,
  redirect-continuity,fixture-extension-proof}/extension.md Coverage tables.
- meta-create-extension/SKILL.md Extension Definition Contract, Inline
  Verification and Validation Checklist, and subroutines/finalize/write-definition.md
  Step 3 and Validation. Its current inline command must retain a real extension
  verifier, not a table verifier. Do not broaden into fixing unrelated old CLI names.
- .claude/extensions/README.md Contracts and .claude/docs/extensions.md
  Authoring Shape and Boundaries.

These extension holders need a named scope addition to 2a, not silent cleanup.
Otherwise the leaf cannot delete the shared table parser and honestly say the
20 table kinds and their duty are gone.

Observable proofs:

- A normal blueprint and the global template with Phase Contracts removed
  produce no table finding and pass the retained checks.
- If extension reach is approved, an extension definition without Coverage
  passes while valid schema, phases and contribution bindings remain.
- A missing/unknown phase route still refuses for a blueprint and an extension.
  A Lens review route missing connectors/publish still refuses.
- A real section/consumes_shape mismatch still refuses the section scan.
- A runtime close with missing completion/barrier/output evidence still refuses
  through the existing owner. Deleting explanatory rows must not skip those checks.
- Authoring receives no instruction to recreate/classify/repair these tables.
  No new mandatory review checklist replaces the same duty.

R5. Changed model-facing input.
Yes: blueprint and subroutine authoring instructions/templates change.
Including extensions also changes extension-authoring instructions.
That does not by itself change the site writer's output inputs or its frozen
renderer. Do not re-record every satellite/site recording.
A bounded search found no dedicated meta-create-blueprint,
meta-update-skill-subroutines or meta-create-extension capture command, and no
specific recording of those authoring procedures was established.
References to skill names inside other transcripts are not proof those
procedures executed. I do not claim an exhaustive absence of affected captures.
If a plan uses a model-stage recording, prove what it consumed before reusing
it. No affected recording identified means no established paid re-record yet.
Any fresh model authoring proof must first name a minimal invocation and grant.
The functional table/route scan proofs themselves are local and free.

### Question missing from the fork

M2. Does 2a include the extension Coverage tables and their authoring/test
consumer? I recommend yes, explicitly. If no, narrow the claim and retain
the shared parser/kinds needed by the extension owner. That is a different,
partial mechanism retirement.

## Q3: selection-writer

### Pick, reason and cost

3a, because the ledger contains five actual read-only false refusals.
Keep caller/selection protection. Do not give an implementation leaf an
unbounded promise that arbitrary shell code can be classified from a regex.
The printed option needs supported forms and a boundary proof before handoff.

Survivor must be the repaired PreToolUse check on the trusted host agent_id
and the actual command being executed. H/pretool/pretool-bash-lease.ts main
has that trusted caller field but currently sees only raw command text.
W/scripts/select-mockup.ts main/runSelect/runImport/admitSelected validates
selection and target data, but I found no independent caller-identity check.
validateSelectionFields protects direct Write/Edit, not execution of this writer.
Deleting the substring guard alone therefore loses protection.

### Rejected option

3b preserves a proven false-block class. It is the temporary state if no safe
replacement boundary is shown, not the desired outcome of an approved repair.
No new check is justified just to make command text look more structured.

### Evidence, tier, source and date

Better-than-training, 2026-11-11: common-dir ledger rows from 2026-10-17,
counted in map-B F4, and current pretool-bash-lease.ts main.
H/tests/selection-fields.test.ts already has a direct fork-refusal and
main-session-allow case. block-ledger.test.ts exercises the refusal record.
No production shell parser or authenticated selection-writer replacement was
found in the searched repository surfaces. No adversarial execution was run.

### Pitfalls and observable proof contract

R6. A read exception accidentally authorizes execution.
The minimum matrix must include:

PASS, with agent_id present:
- cat/Read-style viewing of the script.
- grep/rg/sed filtering of it, including the five recorded compound commands.
- A quoted path, a filename in a loop's read list, and a command that prints
  literal "select-mockup.ts" or literal "bun ...select-mockup.ts select ...".
- Ordinary unrelated Bash commands.
- Main-session selection/import commands without agent_id, under their existing
  target/approval validation.

STAY REFUSED, with agent_id present:
- Direct bun invocation of the real workflow script for select AND import.
- The same launch with an absolute, relative or quoted script path and arguments.
- A launch after cd or as a command in a list/pipeline.
- An env-prefixed launch and a literal bash/sh -c or eval launch.
- A launch inside command substitution/process substitution, even if its outer
  command is cat, echo, printf or a nominal reader.

The semantic boundary is command execution position versus inert argv/string
content, combined with the host's caller identity. Filename presence is not
that boundary. A shell syntax tree can distinguish static command structure,
but dynamic eval/import/variable-derived execution cannot be established from
an unparsed string. The existing script has no such parser or identity bridge.
I have NOT supplied a proven implementation boundary for all arbitrary Bash.
That uncertainty must be closed before a leaf is handed off, not discovered
by removing the guard and treating a green direct-call test as protection.

Unproven dynamic forms must not gain a new permission through the repair.
Nor should the leaf grow a general shell interpreter or a new host protocol.
If the available execution/caller boundary cannot support the matrix cheaply,
return with that concrete limitation and a narrower operator option. Do not
ship a few negative-lookahead regexes or a reader-name exception as full 3a.
No paid proof is needed for these command-classification/selection boundaries.

### Question missing from the fork

M3. Is 3a a bounded repair of known read/launch forms, or a promise covering all
shell programs? Which existing boundary can actually enforce the latter?
Resolve the mechanism before the work order. I recommend the bounded repair
with explicit retained refusals, not a new framework-wide command parser.

## Q4: historical assemble parity

### Pick, reason and cost

4a. Fold the old-checkout comparator into current independent behavior cases,
then delete its historical worktree mechanism. The guarded outcome is correct
assembly and binding, not eternal equality to c13538d8c.
Cost: the old program no longer acts as a broad output oracle for the two
fixture inputs. Do not describe that as no loss merely because current helpers agree.

Survivors, all in S/write-satellite-content/test/assemble-page.test.ts:
AC5.2 "exits 0, prints ASSEMBLY_OK, and writes page plus evidence";
"body-position client link replaces the sentinel and stays judged";
"a clean swap repair writes the retargeted body verbatim".
The swap case expects literal '\n' + REPAIRED_BODY and absence of OLD_URL.
The clean case checks metadata, evidence shape, body hash and retained ids.
B/seo/satellite-network/test/body-binding.test.ts keeps the real-assemble
acceptance, post-binding edit, missing body, evidence-only, manifest-only and
swap binding cases through staleBodyBindings.

### Rejected option

4b keeps repeated historical checkout/install-tree dependence and a stale
byte oracle after intentionally allowed schema/output changes. Keeping it is
right only if the named current survivors cannot catch its distinct defect.
Do not fix the timeout by raising a number.

### Evidence, tier, source and date

Better-than-training, code and saved records read 2026-11-11:
body-binding.test.ts "assemble parity (criterion 4)" creates a worktree at
c13538d8c and runs old/current assemblers for sentinel and swap pages.
One recorded 61,291ms run exceeded its 60,000ms bound. A recent green run
recorded 13,033.24ms. No guaranteed 13-second whole-suite saving follows.
assemble-page.test.ts expectedFinalBody calls production injectClientLink,
so its computed finalBody alone is not an independent oracle for that helper.
The explicit client target and literal swap assertions are important survivors.

### Pitfalls and observable proof before deletion

R7. Shared implementation lets both sides be wrong.
At least these consequential plants must turn the named survivors red before
the comparator goes, then restore the source and observe them green:

- Change what assembly actually writes after validation, such as dropping body
  text or emitting the wrong generation.body_sha256. AC5.2 must fail on the
  emitted page/hash/evidence, not merely an incidental thrown setup error.
- In the swap path, change the emitted retargeted bytes or reinsert OLD_URL.
  "a clean swap repair writes the retargeted body verbatim" must fail on its
  independently authored expected body/old-target assertion.
- A client-link placement/target defect must make the body-position case fail
  on the explicit expected CLIENT URL/anchor, even if expectedFinalBody shares
  the defective injection code. If a proposed plant only changes the helper
  and all computed expectations move with it, strengthen the current case's
  independent expected output in this same fold before deleting the oracle.

The retained body-binding case must still detect a post-review edit and accept
correct current assembly. Preserve both sentinel and swap branches.
No plant, test or temporary worktree was run in this exchange.
Do not delete the old comparator until the leaf records the red/green result.
This changes no model-facing instruction, so no paid re-record is licensed.

### Question missing from the fork

M4. Does 4a cover both historical inputs, sentinel and swap, with independent
expectations? The round should say yes. One unspecified plant and a shared
recomputation case are weaker than the behavior being removed.

## Q5: remote-image recorder

### Pick, reason and cost

5a, exactly with the port restrictions carried from repairs Taken Q1.
The false request is from a local probe, not the build under judgment.
Cost: a build deliberately sending a path-only request to that same recorder
address/port no longer contributes to the no-fetch proof. State that loss.

Survivors: dev-build-astro/test/remote-image/run.js retains its full-URL,
CONNECT, wrong-host/port and missing-Host recording/refusal, and
proxy-control.js retains the planted build-fetch negative.
No claim that the exception proves the sender is harmless by its User-Agent.

### Rejected option

5b leaves a known unrelated sender able to fail unchanged build code.
Stopping moshi-hook or increasing timeouts changes the wrong owner and fails
again with the next unrelated local listener probe.

### Evidence, tier, source and date

Better-than-training, 2026-11-11: unnamed-verify-reds/forks/repairs.md Taken Q1
and its saved attribution. The reported rate is about 1/40, not measured here.
Current run.js http.createServer callback logs every sender and later demands
proxyLog.length === 0. proxy-control.js plants a real build-time fetch.
No listener was opened or external call made for this exchange.

### Pitfalls and observable proof before deletion

R8. The exception grows beyond its evidence.
Both exact Host forms with the actual listener port must pass and be printed,
together in the same proof: 127.0.0.1:<port> and localhost:<port>.
Print method, URL, Host, User-Agent and remote port for each excluded request.
A path-only request with another host OR another port still fails, as does no
Host, an absolute/full URL with even the allowed Host, and CONNECT.
The planted build fetch still fails. No User-Agent exception, no retry.
The test must observe both the verdict and the printed exclusion, not just
unit-test a predicate while the actual recorder still counts every request.
This is entirely local; no model recording changes or paid call is needed.

### Question missing from the fork

M5. Q5 says "other hosts" but should explicitly say "other ports" too.
Carry the exact existing 5a scope and its cost into the operator sentence.

## Q6: copied-rule agreement checks

### Pick, reason and cost

6c for now, record Off route and do not ask the operator this question yet.
No confirmed valid-work block by either remaining check was established.
No replaced/removed boundary for these particular copies was established,
and the quarterly trigger has not occurred. A hypothetical clearer paraphrase
is not evidence of an ordinary valid-work block under the current copy contract.

The standing design requires a retained second copy to have an agreement test.
These checks implement that role. The recent display-design-rule-owner leaf
already removed SITE_PACKAGE_RULES prose copies by context injection. Current
checkSubroutines still checks OTHER rules: design constraint/override and
network directions/arrangement spread. Do not use that delivered replacement
as proof all remaining copies are already gone.

Survivors under 6c are the current agreement checks themselves, alongside
checkSpec, check-homepage-directions' real validation, check-site-design's
save/package validation and photo-verdict/evidence evaluation.
No duty disappears and no model input changes, so no capture is made stale
by this choice. Cost: the current maintenance checks continue to run.

### Rejected options

- 6a: leaves compulsory copies with no agreement proof, contrary to the named
  standing design. It also removes checkSubroutines predicates beyond exact
  copied sentences, such as vendored skill references and forbidden fields.
  That is wider than the question's description.
- 6b now: directionally simpler than 6a, but the round offers no complete
  producer/consumer trace or final-context proof for both families. Choosing
  it merely to manufacture a "replaced boundary" trigger is not evidence the
  current checks failed their keep test. Record the candidate first.

If a real touched-boundary change makes 6b eligible later, it is the preferred
shape over 6a: one rule source delivered to all actual create/repair/review
consumers, then obsolete copy checks removed with the copies.
The operator must see keep as a real option if Q6 is eventually presented.

### Evidence, tier, source and date

Operator/standing design, inspected 2026-11-11:
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Standing design lines: shared rule definition, retained-copy reason/agreement
proof, independent expected results, and fresh model-facing inputs.
agent-latitude check-retirement Taken supplies the review triggers.

Better-than-training, current source inspected 2026-11-11:
S/design-satellite-homepage/scripts/check-design-instructions.ts
checkSubroutines includes multiple rule and non-rule predicates; checkSpec is
separate. S/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts
checkPhotoRuleSubroutines checks exact rule text and paragraph-local version.
S/_shared/scripts/context-build.ts buildContext already injects SITE_PACKAGE_RULES
for the site-design/repair pair, but not all remaining constraint/photo copies.

### Pitfalls and proof if a later 6b leaf is proposed

R9. Deleting a copy test hides missing instructions.
Before any copy/check deletion, enumerate the actual consumers:
network-plan, site-design create and repair, photo placement and rendered
photo review. Show the existing real context builder delivers the unchanged
applicable rule exactly once on each path, and no irrelevant rule elsewhere.
A dropped rule in delivery must turn that retained delivery proof red.
Keep semantic verdict/override/version/spec negatives. Do not claim the
save check can prove the model saw a photo rule or the override clause.

R10. A deterministic refactor quietly changes model-facing input.
6a changes instruction content if copies are also removed. 6b changes the
source and normally the placement/order of text a model receives.
If actual expanded context is byte-identical for every affected path, a real
consumer comparison can establish no model-facing change. Source relocation
alone then does not require a paid re-record. Do not assume equality just
because the rule sentence itself is unchanged.
If expanded input changes or its effect is unknown, old model-stage recordings
cannot serve as fresh proof for that path. Trace their provenance first.
The known full-chain capture entry is:

bun .claude/workflow/scripts/record-homepage-chain.ts --grant <approved literal>

It launches multiple stages. It is not automatically the smallest or an
approved use of the remaining USD 15 cap. I did not establish a dedicated
minimal paid capture for this combined design/photo change.
S/design-satellite-homepage/scripts/record-design-step.ts is only a spend/time
logger over existing effort evidence, NOT a model-capture command.
No paid call is run or requested by a keep decision.

### Question missing from the fork

M6. What actual retirement trigger applies to these remaining copies today?
Without one, leave Q6 Off route. If later evidence creates the trigger,
which precise consumers and final model input does 6b replace, and what does
checkSubroutines additionally enforce that must remain or get its own decision?

## Q7: skill size

### Pick, reason and cost

7b, Off route. Do not ask this question now.
The map's 501-line example was a possible counterexample, not a confirmed
valid-work refusal. No replaced reader, removed guarded path or quarterly
quiet listing was demonstrated for this rule.
Keep-test review does not start merely because a number looks arbitrary.

Survivor is the existing H/scripts/scan-skill-shape.ts checkSize and tracker
handling. Nothing is deleted. Cost: budget/tracker maintenance remains.
If an actual valid 501-line skill is stopped, record that evidence and reopen
the named rule rather than assuming every large skill is harmless.

### Rejected option

7a now lacks the trigger and an established replacement for the outcome.
H/infrastructure/context-delivery.ts checks injected context pages; it does
not prove the host loaded every oversized raw SKILL.md without truncation.
I should not have treated it as a complete size-rule survivor in my map.
Human review can judge clarity, but is not a proved host-size boundary.

### Evidence, tier, source and date

Better-than-training, read 2026-11-11:
scan-skill-shape.ts checkSize refuses over 500 or tracker no-growth;
scan-skill-shape.test.ts T03/T04 exercises that contract.
The ledger has no unmarked scanner false-block incident identified here.
Exposure/cost is unmeasured. Fewer than three months have passed since the
October 16 retirement decision. Silence is not evidence of a completed quarter.
Operator tier: check-retirement Taken's trigger and keep rules.

### Pitfalls and proof for a future proposal

R11. A line budget is removed without knowing the host limit.
Before any later deletion, show the stopped real skill remains reachable,
receives all its actual instructions and behaves correctly at its supported
size through the existing consumer, with no substitute arbitrary budget.
Keep the scanner's real catalog/routes/input/fork-tool checks.
State explicitly if no hard size/host protection remains and seek the
operator's acceptance of that loss. Do not promise injected-page checks
protect raw skill text. No change/no capture in the present 7b choice.

### Question missing from the fork

M7. Which real incident or replaced boundary starts this review, and what
host behavior was the line cap meant to protect? Record it before a new round.
If Q7 is eventually asked, keep must be offered, not hidden outside the round.

## What belongs in this operator round

A1. Q1-Q5 can share one numbered round after M1-M5 are resolved in its wording.
They have a named policy choice, actual false block, or a replaceable proof
boundary. Keep their choices independent. No omnibus "remove checkers" yes.
Q1 must resolve the parked humanizer reach/paid-proof choices exactly once.
Q2 must name the extension consumer rather than strand a half-retired family.
Q3 can authorize repair intent but cannot be a ready leaf without its boundary.

A2. Do not present Q6/Q7 as forced positive choices. Record keep with the
missing triggers. I withdraw my map's immediate recommendation to retire those
checks. A future one-source context refactor needs its own concrete evidence
and authorization, not a claim that wording-only agreement tests are valueless.

A3. The fork still needs an implementation rule for already stopped projects:
a removed declaration must not leave its persisted finding blocking phase close
or rerun. H/infrastructure/enforcement/rules/verification-gate-failure.ts run
and W/scripts/advance-phase.ts pendingRefusals/decide read stored problems.
For any chosen retirement with live persisted state, prove continuation from
that old refusal while unrelated protections stay refused. Live plans and
renderers remain pinned. No blanket hook-state reset or fleet rerecord.

A4. No new mechanical census, keep-test registry, required comment grammar,
paid model repair loop or scope-cleanup leaf is part of these picks. Every
retired duty goes with its exclusive enforcement and mandatory instructions,
while each retained functional failure has its named owner and proof.
