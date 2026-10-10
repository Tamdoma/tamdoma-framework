# Disk stock rebuttal, slot B, 2026-10-10

Disagreements only. Evidence checked 2026-10-10. T3 denotes inspected code or source notes. T4 denotes the consequence inferred from them. Only this return file was written.

## F1. The evidence for omitting closed history does not prove all issues files are unnecessary

**Target:** Where slots differ 1 and C P4.

The reported search covers `issues/open` and `issues/closed`, while the proposal omits the whole issues tree. Root lifecycle lookup and branches without issues commits do not establish every check's tracked input requirements, especially historical base commands. Constructed env and a leftover sensor also cannot prevent a direct file read or guarantee a useful missing-input error.

Keep the measured closed-history omission as the default, or prove the broader exclusion against actual consumers and leaf/base/stack operations. Preserve required inputs at the tested revision. A clean sparse rebase is evidence about Git behavior, not about check equivalence.

**Evidence:** T3, disk-C.md Q2 describes the narrower grep and one sparse/rebase probe; P4 claims env/sensor protection. T3, disk-B.md D2/E9 separates lifecycle access from revision-specific check inputs and records the incomplete consumer audit. T4: those observations do not establish the proposed whole-tree invariant.

## F2. Saved recordings need a consumer proof, not a pathname-count argument

**Target:** Where slots differ 2 and Q1's “every run already deletes and rebuilds” claim.

B demonstrated saved stage-input use for composition-spine, not every driver. The number of tracked recordings citing a path does not prove every later consumer's required files were saved. Finished-site-review also materialises committed inputs and verifies they exist, so its dependency is more than matching path text.

Keep the done-criterion that later stages/replays work after workspace removal. The universal rebuild claim is already contradicted by composition-spine's rsync path, which the merge separately proposes changing. Switching builders must preserve its actual stage inputs, trust and launch behavior.

**Evidence:** T3, composition-spine capture.ts:73-92 rsyncs and installs; :213-230 saves and later reads stage output. T3, finished-site-review.test.ts:282-300 restores committed inputs and checks structural paths. T3, disk-B.md D1/E3 limits its demonstrated saved-input route to that driver. T4: a citation or one successful route is not a complete export proof.

## F3. Script-produced outputs can still be useful logs or evidence

**Target:** Where slots differ 3, only two hand notes require a retention decision.

The operator permits logs and material needed later. A file's producer and absence of script read-back do not establish absence of human review/debugging use. B's inventory is an ownership decision, not a request for an operator question for every entry. The cleanup owner can classify known disposable outputs directly and resolve only material uncertainty.

Produce the explicit kept set before sweeping. `clean:scratch` deletes the entire root `.temp`, so invoking it without first saving that set cannot implement selective retention. A new-entry sensor cannot keep the root literally empty while named retained evidence remains there.

**Evidence:** T3, disk-C.md Q3/O3 equates no script read-back with no useful logs. T3, disk-B.md D3/Q3a requires a concrete future use for retained items. T3, package.json:169 implements whole-directory removal. T1, operator correction quoted in disk-B.md permits useful logs/material, regardless of producer.

## F4. Checking that a flock is free is not holding cleanup ownership

**Target:** Q1 crash backstop and Q3 held-flock/pgrep preflight, attributed to B R3/R8.

A proof can start between a free-lock observation and deletion. The reconciler must acquire and hold the same lane lock while deciding and removing that lane's abandoned workspace. Also establish that surviving capture children no longer use it. B proposed owned reconciliation, not deletion solely from a free-lock check or process-name search.

**Evidence:** T3, context-acceptance-consumer.ts:53-69 acquires the mutex and retains its descriptor for the run; :183-184 takes ownership before deletion. T3, disk-B.md R2/R3 requires lane ownership and child completion. T4: an observation before deletion does not exclude a new owner during deletion.

## F5. The merged root-stock figure omits measured stock and a measurement limit

**Target:** Measurement, root `.temp` besides proof-34b totals 32 MiB.

B measured proof-34b-a-consumer at **437.45 MiB exclusive**, outside proof-34b itself. Unless that sibling has since been removed or changed, the stated total omits it. The reported 29.80 MiB deploy-fixture measurement also encountered permission-denied descendants, so the residual total is not a complete measured upper bound.

Retain the sibling explicitly in the inventory and state measurement limits. No new measurement or deletion ran in this rebuttal.

**Evidence:** T3, disk-B.md E2/E11 records the sibling and inaccessible deploy descendants. T3, disk-C.md Q1 acknowledges the 437 MiB sibling while Q3 gives 32 MiB for the rest. T4: those figures do not support the merged total as written.
