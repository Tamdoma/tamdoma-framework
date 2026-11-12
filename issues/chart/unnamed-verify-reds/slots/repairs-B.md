# Slot B blind notes: repairs

2026-11-11. Picks: 1c, 2a, 3b with a feasibility condition,
and a new 4d. The offered Q4 options are not safe as written.
Read repairs Question/Carries and scope Taken only.
Did not read any other slot's work on this fork.
Only this return file was written in the repo. Local probes are recorded
below. All their temporary files and deliberately leaked roots were deleted.

## Q1. Remote-image

### Pick, reason and cost

D1. Pick 1c: attribute the sender and stop the unwanted request at source.
Keep the recorder's existing refusal intact.
This follows scope Taken Q2, which requires attribution before a fix
and prohibits ignoring GET / without it.

Cost: diagnosis may take longer than adding a recorder exception.
The existing record identifies the request, not its originating process.
Do not prescribe a sender fix until a bounded witness identifies it.

### Rejected options

O1. Reject 1a now. Origin-form plus the recorder's own Host identifies
the request target, not the sender or why it was sent.
A direct build-time request to that listener has the same target shape.
User-Agent and remote port are observations, not authenticated provenance.
The rule would change which requests make the existing proof red.
Neither sender attribution nor operator approval for that changed blocker
has been supplied by this fork.

O2. Reject 1b as the repair promise. More facts are useful during diagnosis,
but waiting for another naturally occurring red may never identify its PID
or parent. It leaves the repeat failure in place.
Use temporary instrumentation in a bounded witness for 1c. If that cannot
attribute the sender, record the leaf as unresolved rather than call
diagnostic logging the completed repair.

### Evidence: tier, source and date

E1. Operator: signposts Taken, Nov 10/11, repo-only scope and operator
ownership of every change to what blocks. Scope Taken Q2, Nov 11,
is A's recorded autopilot decision, not operator words. It binds this fork
to sender attribution and preservation of the planted control.

E2. Better-than-training: `remote-image/run.js` recorder and zero-request
assertion, and `proxy-control.js` injected-fetch child/status assertion,
inspected Nov 11. Map-B F7 and appendix V40/V44/V54/V61/V63/V67/V71/V75
contain the eight recent unexpected GET failures, Oct 28-Nov 9.
The Shopify CONNECT failure is an expected control, not the stray sender.

E3. Better-than-training: the previously supplied local Node-fetch P1,
Nov 11, showed absolute-form HTTP and CONNECT for its tested proxied
calls. Its Node-fetch-only limit does not identify the historical sender
or establish how every possible build subprocess sends HTTP.

### Pitfalls and what removes them

R1. Treating request shape as attribution creates a false pass.
Remove it by observing the originating process and reproducing the
actual request path, including its Host and invocation context.

R2. A sender patch accidentally disables the recorder or the control.
Remove it with an independently planted build fetch and unchanged
zero-request verdict, alongside the attributed sender witness.

### Witnesses and existing proof

Intact: reproduce the identified unwanted sender against a private
recorder, remove its erroneous send path, then the clean fixture build
records no request. The same sender still performs any legitimate
operation its caller requires.

Broken: restore the identified send in the witness and the recorder
goes red. Separately inject a real build-time fetch and retain the
control's nonzero verdict. Do not confuse the expected control child
failure with the owning harness's verdict.

Keep rejection of absolute-form requests, CONNECT, and origin-form
requests, including a direct request to the listener itself. 1a would
weaken that last existing zero-request proof. 1c need not weaken any.

### Missing question

Q1a. What independent observation will tie the socket to a process and
parent before it closes? Headers alone do not answer the settled question.
If attribution is unavailable, what bounded evidence marks the leaf
unready without inventing a request exception?

## Q2. Private font browser

### Pick, reason and cost

D2. Pick 2a: reuse launchIsolatedBrowser/closeBrowser and remove the
unscoped lifecycle from both font capture and version discovery.
One existing owner handles private profile, port, runtime and cleanup.
No parallel launch implementation is needed.

Cost: adapt the CDP connection/page creation to the returned private port
and preserve the binary/version provenance. This is bounded work in the
existing file and its font-boundary witnesses.
Version discovery must report the selected binary's version, not a
convenient unrelated installed browser.

### Rejected option

O3. Reject 2b. A private environment can scope blepsis, but duplicating
runtime allocation, launch discovery and teardown leaves two owners for
the same mechanism. The existing helper already provides these facts.
No missing helper capability has been demonstrated here.

### Evidence: tier, source and date

E4. Operator: signposts Taken, class removal first, simpler replacement
allowed while existing proofs hold. Scope Taken Q5 requires a controlled
overlap witness, owning-suite evidence and aggregate verify.

E5. Better-than-training: inspected Nov 11:
`capture-chain-evidence.ts::assertSiteFonts` and `chromeVersion` use
unscoped quit/launch/open operations. `page-measure.mjs::launchIsolatedBrowser`
returns runtimeDir, realDir, binaryPath, port and child. `closeBrowser`
closes the session and that runtime's browser, then removes its runtime.
`resolveBrowserBinary` prefers CDP_BROWSER_BINARY, then CHROME_PATH,
then the managed Chromium path. Recording setup sets CHROME_PATH to
Playwright's installed executable. Preserve the intended selection.

E6. Better-than-training: font/refresh logs in map-B V46/V49/V51/V53/V73,
Oct 28-Nov 8, show closed targets, refused connections, missing sessions
and browser_already_running. The code demonstrates shared lifecycle;
these logs do not prove every transport failure has only that cause.

### Pitfalls and what removes them

R3. Isolating only assertSiteFonts leaves chromeVersion able to quit a
sibling browser. Remove every unscoped lifecycle operation in the file,
including error/finally paths.

R4. New private launches change the recorded browser version or ignore
the pinned Chromium. Keep actual binary/version identity and the existing
lighthouse-major mismatch refusal. Do not re-record merely to accept drift.

R5. Cleanup of one private owner still affects another through an ambient
call. Use an overlap barrier and exercise both success and failure cleanup.

### Witnesses and existing proof

Intact: two private font checks overlap. Hold the second browser alive
while the first finishes, then repeat with the first refusing a font.
The held browser can still read its page and finish its own font check.
Private runtime directories are gone after their owners finish.
Version discovery, if it launches, must also leave an unrelated owner alive.

Broken: restore one unscoped quit on the first owner's exit path while
the witness holds the second alive. The second must lose its ability to
finish, making the witness red. The witness must prove actual overlap,
not rely on two invocations happening to race.

Retain valid-used-font acceptance and corrupt, unused, missing-glyph and
fallback-without-visible-use refusals. Retain refresh refusal even when
recordings exist, document.fonts.ready and platform-font evidence.
No existing font or provenance proof needs weakening under 2a.

### Missing question

Q2a. Does each entry point select the same intended binary when
CDP_BROWSER_BINARY and CHROME_PATH differ? Name the expected provenance
before accepting the helper migration, rather than trusting environment intent.

## Q3. Capture settlement

### Pick, reason and cost

D3. Pick 3b for the outcome: retain the two digest guarantees and both
bound guarantees in this one state-machine leaf.
Do not mark the proposed barrier mechanism ready until a local witness
shows that it orders the actual observed request stream.
"Same path" must be demonstrated, not inferred from another page evaluate.

Cost: a larger but coherent proof set, plus a feasibility step for the
barrier. It avoids shipping a new wait that still loses request names or
waits behind blocked page execution. No new quiet-window constant.

### Rejected option

O4. Reject 3a. The leaf changes the wait used by the bound tests too.
The empty unfinished-request list is another symptom of missing request
observation. Moving those tests Off route does not remove their required
blocker outcomes, but does let the leaf declare its repair complete
without establishing the affected failure and cancellation behavior.

### Evidence: tier, source and date

E7. Operator: scope Taken Q2, Nov 11 autopilot record, keeps C3 and
prohibits longer sleep. Standing verify-revisit Q5 requires intact/broken
verdicts with the faulty mechanism removed and aggregate green.

E8. Better-than-training: map-B V70, Nov 5 trace, shows width-390 goto
at +46 ms, load +60, next goto +164 and width-390 /a observed +2099.
V69 has the missing hung-URL diagnostic; V62 has elapsed 2404 versus
the existing 1800 assertion. These are evidence of failures, not proof
that one untested barrier will fix all of them.

E9. Better-than-training: `unchanged-output.ts::captureRoute`, inspected
Nov 11, uses pageTask plus Node-observed pending requests and 100 ms quiet,
then advances width. The same code races a Node settle timer against the
page work and derives the error's URLs from pending.
Existing deploy-core tests cover chained requests, prior-document load,
hung requests before/after load, blocked page tasks, continued pings,
navigation abandonment, interception errors and context disposal.

### Pitfalls and what removes them

R6. A fence proves ordering on Runtime but not Network/interception.
Delay delivery in the precise request-observation path used by pending.
The new witness must fail the old readiness rule and pass the replacement.
Do not simply rename a renderer round-trip a network barrier.

R7. The barrier itself waits behind page tasks and defeats the deadline.
Keep the Node-side deadline capable of rejecting and cancelling the
barrier, with all handlers settled and no unhandled rejection.

R8. "No earlier request unobserved" becomes "no future request can occur".
The latter is not promised by arbitrary script-driven pages.
Retain the continued-ping case, which requires completion without a
500 ms networkidle interval. No listener can prove absence of all future timers.

### Witnesses and existing proof

Intact: control delivery so an already-started first-width request stays
unobserved beyond the old quiet threshold. A second fetch starts from
the first response. The replacement cannot advance width or close the
context before the corresponding digests are recorded at both widths.
Also retain the previous-document-load case.

Intact bound witnesses: once the hung request is deliberately observed,
its route/width/URL are named at the caller's settle bound. Hold page work
blocked and show the Node deadline can reject without that page task
finishing. A request that never appears in observation must not be
invented in the diagnostic.

Broken: restore the quiet-window-only rule while holding delivery and
the first-width digest witness goes red. Separately make timeout depend
on the blocked page task and the deadline witness goes red. These are
two failures in the same affected wait, not one red masking the other.

Neither option authorizes weakening the existing bound tests.
Keep the <1800 live assertion unless its blocker outcome is explicitly
reconsidered. Prefer a controlled causal witness alongside it to distinguish
page-task dependence from unrelated host scheduling delay.
Preserve after-load hung-request naming, default 30 s bound, ping completion,
navigation abandonment, redirects, digest bytes and disposal behavior.

### Missing question

Q3a. Which request stream supplies the fence's ordering guarantee,
including intercepted requests and requests started by response callbacks?
What prevents timeout cancellation from leaving that fence alive?
The fork currently names the desired guarantee without establishing
that the available browser API can provide it.

## Q4. Kit fixture disposal

### Pick, reason and cost

D4. None of 4a-4c as written. Propose 4d:
remove local-dev's aggregate fixture-disposal hook, but call the existing
dispose in each allocating test's try/finally, within that test's existing
300000 ms lifetime. Wrap allocation-success paths before starting servers,
so startup failure still disposes its root. Keep the other two files and
their guard unchanged in this leaf.

This removes the separate short hook deadline without relying on an
exit event that did not run in the local Bun test probes.
Cost: small changes to local-dev test lifetimes and a cleanup witness.
No new timeout number, cleanup library, or global installer change.

### Rejected options

O5. Reject 4a. Existing registration is not evidence that bun test runs
the process-exit callback. With the repo's actual Bun, two passing
isolated files using the real library left both fixture roots behind.
The same library removed its root when run as a direct Bun script.
Moving disposal only to process exit would trade a red for leaked roots.

O6. Reject 4b. It has the same failed assumption and widens the change.
Worker-response's afterAll also awaits mf.dispose, which fixture-install's
root-removal callback does not replace. A blanket hook deletion can lose
that separate resource lifetime. Deleting the source-shape guard also
changes a blocker and remains the operator's decision.

O7. Reject 4c under the settled scope. It retains the expensive aggregate
cleanup path and increases its deadline. The other files' 60 s budget
does not establish a necessary budget for local-dev. It also grows a
hand-maintained guard list that already missed this caller.

### Evidence: tier, source and date

E10. Operator: scope Taken Q2, Nov 11 autopilot record, requires the
faulty C4 path gone and no larger default timeout. Signposts leave
blocker changes with the operator. No guard deletion is approved here.

E11. Better-than-training: inspected Nov 11:
`local-dev.test.ts::afterAll`, fixture and three allocating tests;
`fixture-install/index.mjs::createFixtureRoot` registers synchronous dispose
with process.on('exit'). Worker-response afterAll also awaits mf.dispose;
cache-response afterAll removes siteFx. Both have 60000 ms budgets.
The package's owning command is `bun test --isolate` for this directory.

E12. Better-than-training: free local probes P2/P3 below, Nov 11.
Repo Bun `1.4.3-canary.1+620b50f6a` left roots under plain, isolated and
parallel isolated bun test, including a module-scope error.
Per-case finally removed roots after a passing and deliberately failing
test. Removing that disposal left a root while the child tests were green.

### Pitfalls and what removes them

R9. A green test masks lost cleanup. Have the parent harness inspect
the child's recorded fixture paths after the isolated test process exits.
It must fail if any root remains, regardless of the child's green verdict.

R10. Only successful server startup gets cleanup. Place disposal outside
all startup and expectation paths, including a second start that rejects.
Keep real server.stop cleanup before removing its fixture root.

R11. A test timeout/forced kill bypasses finally too.
Do not claim arbitrary signal cleanup from this change. Keep the current
suite deadlines and root ownership. The proof targets normal success,
ordinary thrown failure and the observed aggregate hook mechanism.
Do not broaden this leaf into repairing Bun's exit-event behavior.

### Witnesses and existing proof

Intact: a parent runs an isolated child test using the real fixture helper
and explicit per-case disposal. It confirms roots absent after success,
ordinary failure and startup rejection. The owning local-dev server and
origin assertions remain unchanged. No aggregate hook disposal remains.

Broken: omit per-case dispose in a temporary mutant child. That child
can pass its functional assertion, but the parent's leftover-root check
must go red. Restore disposal and both functional and lifetime checks pass.
Use no dependency installs in this small lifetime witness.

4a weakens actual root disposal under the measured test runner.
4b additionally risks Miniflare disposal and deletes an existing guard.
4c weakens the hook time bound. 4d preserves explicit root/server cleanup
and existing functional verdicts, using the allocating tests' present bounds.
It does not remove the other files' cleanup or guard.

### Missing question

Q4a. Does the proposed successor cleanup actually execute under the owning
runner, and who verifies absence of the roots after that runner exits?
Source registration alone is not sufficient evidence.

## Local probe record

P2. Exit-cleanup behavior, 2026-11-11. Free, local, no dependency installs,
no browser and no network. A Python stdin driver created fresh temporary
directories, a tiny seed file and generated child scripts. Each child
imported the real repo fixture-install helper, called
`createFixtureRoot(seed, { installs: [] })` and recorded fx.root externally.
Test children asserted the fixture existed, with no explicit disposal.
The parent checked the recorded paths after child exit.

Initial driver command: `python -` with a temporary-directory context.
Scratch `/tmp/repairs-B-exit-t6exoosu`, system Bun 1.4.4, Node v26.13.0.
Child command `bun test --isolate --parallel=2 <scenario-directory>`.
Normal: exit 0, two roots, two left.
Module throw: exit 1, two roots, two left.
A temporary helper copy with its exit registration removed also left
two roots after exit 0. That mutant changed no repo file.
This first result was followed by the exact owning-binary check below.

Pinned repeat driver: `python -` with the same minimal helper usage.
Scratch `/tmp/repairs-B-pinned-exit-z4hh40r2`.
Executable `/home/ivan/Work/infra/tamdoma/framework/node_modules/bun/bin/bun.exe`.
Version command: that executable with `--revision`.
Result: `1.4.3-canary.1+620b50f6a`.
The following are its exact argument forms and observed outcomes:

| Mode | Arguments after executable | Exit | Created | Remaining |
|---|---|---:|---:|---:|
| Direct script | `/tmp/repairs-B-pinned-exit-z4hh40r2/direct/case.ts` | 0 | 1 | 0 |
| Plain tests | `test /tmp/repairs-B-pinned-exit-z4hh40r2/plain-test` | 0 | 2 | 2 |
| Owning isolation mode | `test --isolate /tmp/repairs-B-pinned-exit-z4hh40r2/isolated-test` | 0 | 2 | 2 |
| Module throw | `test --isolate /tmp/repairs-B-pinned-exit-z4hh40r2/isolated-module-throw` | 1 | 2 | 2 |
| Parallel isolation | `test --isolate --parallel=2 /tmp/repairs-B-pinned-exit-z4hh40r2/parallel-isolated` | 0 | 2 | 2 |

Each child had TMPDIR set to its scenario's fresh scratch directory.
Thus fixture roots, records and temporary mutants stayed under the outer
probe directory. The parent deleted all of them and checked it absent.

P3. Per-case-finally witness, 2026-11-11, same pinned executable/revision.
Driver `python -`, scratch `/tmp/repairs-B-finally-rcfzy00v`.
Each child ran with `test --isolate <scenario-directory>` and TMPDIR set
inside that directory. A single test used the real helper with installs:[],
asserted the fixture existed and disposed it in finally.

| Scenario directory under that scratch | Exit | Created | Remaining |
|---|---:|---:|---:|
| passing-case | 0 | 1 | 0 |
| failing-case, deliberate throw inside try | 1 | 1 | 0 |
| cleanup-removed, temporary empty finally | 0 | 1 | 1 |

Parent cleanup removed the entire scratch and all roots, including the
deliberate mutant leak, and checked the scratch absent.

Limits: these measured the actual helper's exit/finally lifetime using tiny
fixtures without installs. They do not measure installed-folder deletion
time, validate the full kit suite, or prove cleanup after forced kill.
No verify lane or existing owning suite was run in this slot.
