# Slot B blind notes: scope

2026-11-11. Picks: 1a, 2a, 3a, 4a, 5a, with qualifications below.
Read scope Question/Carries and merged-map Open causes only.
Did not read map-A or Points where slots differ.
No network, agents, verify runs, Git writes or upstream report sent.

Evidence tiers below distinguish authority from factual evidence.
Operator decisions bind scope. Source and measurements establish causes.
No practitioner or model-knowledge claim is needed for these questions.

## Q1. Missing names

### Pick, reason and cost

D1. Pick 1a: report the reader defect to akrogon. No naming leaf here.
Raw remote-image and variant-parity logs already name their failed
assertion or fixture. Playwright already prints its file and test title.
Akrogon discards those identities because it accepts only `(fail)` lines.
Changing existing useful output is not the simplest fix to that boundary.

Cost: this chart cannot promise that akrogon displays every failure name.
That outcome depends on an upstream repair. The repo's cause fixes can
proceed independently. Explain this limit in the chart's working statement.

### Rejected options

O1. Reject 1b as currently framed. A second clearer line does not fix the
reader unless it impersonates the format that reader happens to accept.
That creates an output contract without first settling identity semantics.
If a cause leaf discovers genuinely missing diagnostics, improve those
within that cause. Do not add a general printer leaf without that evidence.

O2. Reject 1c. Rewriting working harnesses changes execution and cleanup
to satisfy a parser. It does not cover lint, guards, spawn failures or
signals, and Bun itself produces `(unnamed)` hook failures.
The parser's current limitation is not a test-framework requirement.

### Evidence: tier, source and date

E1. Operator: signposts Taken, 2026-11-10 scope correction.
Changes needed in akrogon are reported there, never charted here.

E2. Better-than-training: akrogon `src/flaky.ts::failedTests` and
`src/verify.ts::knownRedReceipt`, inspected 2026-11-11.
The parser reads `(fail)` only. Placeholder identities feed merge cover.
Own map F4-F5 records the source and consequence.

E3. Better-than-training: own map appendix V37, V40, V57, V66 and V72,
red logs dated 2026-10-27 through 2026-11-08.
They contain Playwright startup identity, remote GET assertion, and
variant-parity fixture failures despite `(no test name)` in the list.
`remote-image/proxy-control.js`, inspected 2026-11-11, deliberately
forwards an expected failing child's output.

### Pitfalls and what removes them

R1. A parser that accepts every FAIL-looking line collects expected
negative controls as failures. The report must include the control child
and the owning harness's final verdict, not just one sample red line.

R2. Two unrelated anonymous failures can cover each other at merge.
Include this consequence in the report, with distinct head/base failures
as the required counterexample. Do not file it as cosmetic reporting.
Do not change admission policy in this repo to compensate.

### Missing question

Q1a. Does "fixed names" mean raw diagnostics, flaky display, or safe
head/base comparison? Record each owner and avoid claiming all three
are delivered by this repo's repair leaves.

## Q2. Causes to chart now

### Pick, reason and cost

D2. Pick 2a: C1-C4. These give a bounded first set with repeated evidence.
C2 has the clearest class-removing change: private browser ownership
replaces an unscoped quit/launch lifecycle. C3 has a trace disproving the
current quiet-window assumption. C4 identifies a teardown lifetime that
the existing two-file guard misses.

C1 is selected for diagnosis priority, not because its root cause is
already proven. Fourteen recovered/recent instances share GET / on the
recorder. Its sender remains unknown. A leaf can own the no-build-request
outcome, but its plan must identify the sender before prescribing a fix.
The option's claim that every selected cause already has a shown mechanism
is too strong for C1.

Cost: C5 and C7 remain recorded, unresolved. State that openly.
Their exclusion is not evidence that C2 repairs them.
The door should reclassify their later merge evidence before claiming
the chart outcome, without adding repeated-green leaf criteria.

### Rejected options

O3. Reject 2b now. C5 still needs a causal witness and may share browser
interference with C2. C7 is four unrelated failures, not one cause suitable
for one implementation leaf. Adding that bucket produces vague contracts.
Keep the individual logs available for a later evidence-based decision.

O4. Reject 2c. C4 is a concrete, independent resource-lifetime problem.
Dropping it solely for having fewer flips leaves the recurring anonymous
hook class untouched. Counts prioritize investigation but do not establish
which change removes a failure mechanism.

### Evidence: tier, source and date

E4. Operator: signposts Taken, 2026-11-09/10, failure classes before time
and tokens. Scope Carries and verify-revisit cut-rules Taken Q5, standing
decision dated 2026-10-24: fix/fold, no quarantine, reruns or blanket raise.

E5. Better-than-training: own map F7-F8, F10-F12 and appendix V59/V64,
inspected 2026-11-11. C1 logs show the repeated GET signature, not sender.
`capture-chain-evidence.ts::assertSiteFonts` shows global browser lifetime.
`unchanged-output.ts::captureRoute` plus V70's Nov 5 trace shows first-width
requests arriving after the next navigation began.
`local-dev.test.ts::afterAll` disposes installed fixture roots without
an explicit hook budget. The teardown guard omits this file.

E6. Better-than-training: merged-map Open causes, supplied 2026-11-11,
used only for C1-C7 labels. Own map V73 supplies the Nov 8 C5 failures.
Temporal co-occurrence with a font transport failure is not causation.
The relevant repo files have no diff from the prior inspection's
`5450d748cf`, checked read-only during this turn.

### Pitfalls and what removes them

R3. C1 gets a guessed proxy exception instead of a repair.
Require sender/Host/parent attribution in a bounded local witness first.
Keep the injected-fetch negative control effective. Do not whitelist GET /.

R4. C3 gets a longer sleep, or C4 a larger default timeout.
Require an intact/broken behavioral witness and the faulty path removed.
If unavoidable fixture work needs an explicit measured budget, apply the
standing rule after shrinking the fixture. No unconditional timeout leaf.

R5. C5 disappears from attention because C2 might explain it.
Retain its two test names and red logs as unresolved chart observations.
After C2, fresh evidence may justify either a shared cause or a new leaf.

### Missing question

Q2a. Does "becomes a leaf now" mean a bounded outcome ready for planning,
or an implementation prescription? C1 qualifies for the first only.
Do not mark readiness complete before its cause and proof are settled.

## Q3. Assemble parity

### Pick, reason and cost

D3. Pick 3a: carry C6 to framework-check-review for the operator's decision.
Record the exact test, cost, remaining outcome and proposed survivor.
This chart can proceed with the other causes.

Cost: the whole-repo comparison and its possible timeout remain until
that decision and replacement proof. Do not imply that transfer fixes it.
Retirement is a candidate, not an established clean fix: the surviving
tests have not yet been shown to catch everything this comparison guarded.

### Rejected options

O5. Reject 3b for a retirement leaf now. The operator is away and retained
every decision changing what blocks. Charting a predetermined deletion
would decide that question indirectly. A demonstrated fixture reduction
that preserves the outcome would be a different proposal, not retirement.

O6. Reject 3c. No approval needed to continue independent C1-C4 work.
Holding the whole chart for one retirement decision adds a dependency
that the code and proof obligations do not require.

### Evidence: tier, source and date

E7. Operator: signposts Taken, 2026-11-11 check-retirement direction,
and this brief's handed chart list/mode. Framework-check-review owns the
broader blocker review. Approvals remain the operator's while away.

E8. Better-than-training: `body-binding.test.ts`, assemble parity criterion 4,
inspected 2026-11-11. It checks out the historical framework, links modules,
and invokes old/current assembly for two inputs. Own map V74's Nov 8 red
records 61291 ms against 60000 ms. Adjacent assembly/hash tests exist,
but no replacement-equivalence proof was completed in this investigation.

### Pitfalls and what removes them

R6. A vague transfer loses the work. Carry the log, test/function,
guarded outcome, valid variation, candidate survivor and unresolved proof.

R7. A timeout or test age becomes the reason to delete coverage.
Apply the existing cut license: duplication, removed guarded process,
or a named survivor made red by the planted defect. Let the operator
decide the remaining blocker outcome before the deletion leaf is ready.

### Missing question

Q3a. Must a permanent gate compare with the old implementation, or prove
the current assembly invariants? Also test whether a small historical
source closure can preserve the comparison without a whole checkout.
Neither alternative was proven here.

## Q4. Deleted evidence

### Pick, reason and cost

D4. Pick 4a. No restoration leaf here.
Report that deliberate evidence retirement makes old receipts lose names.
Include 35 verify entries and the additional cheap entry.

Cost: current CLI history keeps placeholders until the reader/receipt
contract changes. Own map's recovered paths and snippets preserve this
investigation's attribution without restoring every retired archive.

### Rejected options

O7. Reject 4b. Restoring packs reverses deliberate retention work and
does not stop the next allowed retirement from losing identity again.
It adds repository data without repairing a current test failure.
No scope authority here establishes a new evidence-retention policy.

### Evidence: tier, source and date

E9. Operator: scope Q4 explicitly identifies the Oct 27 deletion as
intentional. Signposts restrict akrogon work to reporting.

E10. Better-than-training: commit `aac40283de` dated 2026-10-27;
own map F9 and appendix V01-V36, recovered and verified 2026-11-11.
All 36 logs exist in their prior Git archives. Current akrogon
`evidence.ts::readLog` resolves current files/archives, not that historical
tree. Its failure here is not evidence of a broken close/pack move.

### Pitfalls and what removes them

R8. Report blames akrogon for deleting framework files.
Separate the intentional deletion from the consequence: historical
identities currently depend on retained log bytes. Report that contract
gap without prescribing an upstream storage design in this chart.

R9. The map's 36 recoveries become a promise of indefinite retrieval.
Cite their exact Git revision and archive member. The map records what
was available on Nov 11, not a retention guarantee for future clones.

### Missing question

Q4a. After allowed evidence retirement, which facts must a receipt still
prove? Failure identity and raw-output retention are separate requirements.
That answer belongs with the upstream report and its owner.

## Q5. Leaf cuts and dependencies

### Pick, reason and cost

D5. Pick 5a: one issue holding one leaf per actual cause, C1-C4.
Parallel implementation is appropriate where the settled plans retain
independent file ownership. No hard code dependency among these four
was demonstrated. C1's diagnosis must not hold C2-C4 back.

Do not turn "all parallel" into a mandatory schedule.
Use the plans' actual write surfaces and proof resources to decide waves.
For example, choosing an existing browser helper keeps C2 small. Changing
that shared helper could create a dependency requiring a new check.

Cost: separate plans, reviews and merge receipts. This buys attributable
proof and permits the known mechanisms to land without the slowest cause.
Existing full merge verification and ordered landing remain in force.

### Rejected options

O8. Reject 5b. Proxy attribution, browser ownership, capture event order
and fixture teardown have different intact/broken witnesses.
One large leaf makes regressions harder to assign and makes every cause
wait for the least understood one. Shared theme is not shared code.

O9. Reject unconditional parallel verification as an implication of 5a.
The existing bug includes shared browser lifecycle. Multiple uncontrolled
proof runs can interfere before C2 lands. Prove isolation deliberately,
and retain each leaf's owning-suite and merge evidence. This is not a
proposal to serialize the production verify suite.

### Evidence: tier, source and date

E11. Operator: scope Carries and verify-revisit cut-rules Taken Q5,
standing 2026-10-24, require mechanism removal, intact/broken verdicts
and aggregate green. The door observes later merge runs separately.
Signposts prioritize class removal and keep blocker changes with operator.

E12. Better-than-training: source ownership inspected 2026-11-11:
C1 `remote-image/run.js` and proxy-control;
C2 `capture-chain-evidence.ts` and font/refresh tests;
C3 `unchanged-output.ts` and capture cases in deploy-core.test.ts;
C4 emdash-kit local-dev fixture lifetime.
These differ today. The code does not prove that future plans must stay
independent if they alter shared helpers or package composition.

### Pitfalls and what removes them

R10. A generic naming wrapper or timeout helper becomes a prerequisite
for every cause. Keep Q1 upstream and implement each existing boundary
directly. Introduce no shared abstraction without demonstrated reuse.

R11. "One per cause" becomes one leaf for C7's unrelated failures.
Use actual mechanisms, not the merged map's catch-all row, as leaf units.

R12. Parallel plans overlap a shared helper or weaken an outcome.
Set ownership and survivor proof before dispatch. Sequence only the
actual dependency. Any change to what blocks waits for the operator.

### Missing question

Q5a. Can every leaf name its exact write surface, intact/broken witness
and external prerequisite before dispatch? If not, keep that leaf in
planning while independent ready leaves proceed.
