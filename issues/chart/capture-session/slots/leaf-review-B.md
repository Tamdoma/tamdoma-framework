# Disagreements: capture-session leaf review, slot B

Reviewed the two draft leaves against framework `7aeed8d5496301af2a45ba3852f83a2f7366ca28`, blepsis `5126527f7f0f7008403ac4490ff46f4954ac3074`, the binding decisions and the named contract rules.

## F1: The session parity criterion requires impossible literal equality

`op-session/serve-session/brief.md`, criterion 1, requires the same `status`, `stdout` and `stderr` for every accepted operation with the same arguments against the same page. `open_tab` necessarily creates different targets: blepsis `scripts/cdp-core.mjs:2893` creates a target, and 2901 prints its generated ID. Default observability also includes a timestamp and PID (`logObservable`, 314), so separate invocations cannot return identical stderr. Mutating commands additionally require equivalent starting state rather than sequential execution against one changing page.

Define behavioral parity on equivalent isolated states, compare stable output exactly, and explicitly verify the relationships of generated target IDs and observational metadata. Keep the stricter PNG/measured-JSON equality contract for the framework leaf unchanged. Without this correction, an implementer must either fail criterion 1 or silently weaken it.

## F2: “No child process” conflates the removed CLI hops with existing tab daemons

`serve-session/brief.md`, criterion 2, prohibits every new process in the session's process tree during requests. The existing shared dispatch calls `getOrStartTabDaemon`, which starts a detached `_daemon` process on a tab's first operation (`scripts/cdp-core.mjs:2550`, 2572). `open_tab` itself only creates the page and updates the page cache (2890 onward), so the next `navigate` or `eval` can legitimately start its daemon. Removing that daemon architecture is not the taken session change.

Name the structural work removed: no wrapper/engine launch per request, with the existing per-tab daemon lifecycle preserved. If the process-count proof uses warmed daemons, state that precondition and also cover the cold-tab path. Otherwise fifty requests against a warmed tab can pass while the criterion says nothing about the first operations in a real capture, or a correct implementation can fail an overbroad process prohibition.

## F3: The session state starts in the wrong phase for its debate setting

`serve-session/state.yaml` has `debate: 'yes'` with `phase: plan.synthesis`. The shapes contract's `readiness.yaml` section explicitly assigns `plan.positions` to `debate: 'yes'` and `plan.synthesis` to `debate: 'no'`. Correct the phase or the debate election before handoff. This is a fixed workflow state, not a prose preference.

## F4: The real-build proof has an undeclared external input and an incorrect outside-service interpretation

`single-visit/brief.md`, criterion 3, requires `/home/ivan/Work/personal/Stopsol/website/dist`, but `readiness.yaml` declares `inputs: []`. The directory currently exists, but its availability is a real prerequisite outside the framework checkout. Declare it as a file/artifact input, including the observable presence/build-record check and how the same scratch snapshot supplies base and head. The shapes readiness contract provides file inputs, and its preflight review requires criteria to be fulfillable within ownership and dependencies.

The design also calls the proof “No machinery, no outside service,” while production-gain Taken 1a explicitly accepts remote fonts or scripts, and the recorded measurement confirms that remote assets were fetched. Preserve that accepted behavior and describe the proof honestly as a local capture that may read remote assets. Do not treat the local server as evidence of an offline proof or introduce an unapproved network restriction that changes the workload.

Only this return file was changed. No browser capture, timing probe or external request was run during review.
