# Intake: phase-completion

## Scope
Completion-to-phase correlation (#48) and invocation-private scratch (#51), framework-wide for every blueprint.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#48
- GitHub: Tamdoma/tamdoma-framework#51
- Operator 2026-09-23: "Look at all the issues that came in. Lets consolidate and chart them out. Use slot B, its in the next pane."
- Operator 2026-09-25: Q3 A (six-chart split). Q6 "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

## Source: Tamdoma/tamdoma-framework#48

# posttool-skill advances current_phase_index per skill completion, so per-site blueprint phases walk the counter into unrelated phases and arm the user gate

Source: Tamdoma/tamdoma-framework#48
URL: https://github.com/Tamdoma/tamdoma-framework/issues/48

Unverified intake.

## Observation

`current_phase_index` in a blueprint workspace's `orchestrator/state.md` frontmatter advances on **every skill completion**, not once per phase. A blueprint whose phases run once per work item (the `satellite-network` blueprint runs each phase once per site) therefore advances the counter once per dispatch, walking it through phases that were never executed.

Observed during a 10-site `satellite-network` run while phase 5 (`per-site-design-system-impeccable-audit`) was in progress:

- The orchestrator set `current_phase_index: 4` / `phase: per-site-design-system-impeccable-audit`.
- Three forks completed (site-1 audit, site-2 audit, and a site-2 design re-run).
- The frontmatter then read `phase: per-site-image-bootstrap` / `current_phase_index: 7` — exactly 4 + 3 — while phases 5, 6 and 7 were still `pending` in the progress table and phases 6 and 7 had never been dispatched.

The counter was corrected back to 4 and the run continued. After a further run of dispatches in the same phase it reached `current_phase_index: 14` / `phase: network-human-gate`, which armed the checkpoint hook. Every subsequent skill invocation was refused:

```
[tamdoma][BLOCK][user-phase-gate] Phase "network-human-gate" requires user action.
Present the requirements to the user and wait for them to confirm completion.
Do not spawn tasks or skills during this phase.
phase=network-human-gate phaseIndex=14 blueprint=satellite-network
```

At the moment the gate armed, the actual state of the run was: phase 5 incomplete (site-10 never audited, site-9 holding a `VALIDATION_FAIL` on `side-tab`), phases 6 through 14 never dispatched, no domain purchased and nothing deployed. `network-human-gate` is phase 15 of 18 and had not been legitimately reached.

## Location

- Consumer repo: a `satellite-network` blueprint run in workspace `seo`, network `my-aesthetic-doctor-2026-q3`, 10 sites.
- State file: `.spec/workspaces/seo/orchestrator/state.md` (frontmatter keys `phase`, `current_phase_index`).
- Advancing surface: `posttool-skill`, described in `.claude/workflow/orchestrator.md` as "records the log, runs verification gates, sets the checkpoint gate, and advances the phase" / "advances non-parallelizable phases".
- Blocking surface: the `user-phase-gate` PreToolUse check on `Skill`.
- Blueprint: `.claude/workspaces/seo/blueprints/satellite-network.md`, whose per-site phases are dispatched once per site through the canonical `Skill` lane.

## Reproduction

1. Run a blueprint whose phase is dispatched once per work item — e.g. `satellite-network` with 10 sites.
2. Dispatch the same phase repeatedly through the `Skill` lane, one invocation per site, letting each fork complete.
3. Read `phase` and `current_phase_index` in `.spec/workspaces/<workspace>/orchestrator/state.md` after each completion.

Observed every time: the index increments once per completed skill invocation rather than once per phase. Reproduced across two separate phases in the same run (phase 3 `per-site-ia` and phase 5 `per-site-design-system-impeccable-audit`), and the arithmetic matched exactly on each occasion (index set to 4, three completions, index reads 7).

Note that re-runs of a *prior* phase also increment the counter: the site-2 design re-run was a phase-4 dispatch issued while phase 5 was the active phase, and it advanced the phase-5 counter.

## Expected behavior

`current_phase_index` should track the blueprint phase, not the number of skill invocations. A phase dispatched once per site should advance the counter once, when the orchestrator closes the phase — not once per site. Phases that were never dispatched should not be marked current, and a checkpoint phase such as `network-human-gate` should arm only when the run actually reaches it.

## Urgency

High. Two distinct failure modes, one of them a correctness/safety problem rather than a display problem:

1. **False operator approval state.** The workspace can report `phase: network-human-gate` — the operator approve/reject checkpoint immediately before domain purchase and deploy — while most phases have never run. An operator reading state at that moment would be asked to approve a network that does not exist yet.
2. **Deadlock.** Once the drifted counter lands on the checkpoint phase, `user-phase-gate` refuses every `Skill` dispatch, so the run cannot proceed without editing state by hand.

Workaround in use: the orchestrator rewrites `phase` and `current_phase_index` in the state frontmatter back to the true phase whenever drift is detected, and treats the progress table and per-phase result sections in `state.md` as authoritative instead of the frontmatter counter. This is manual, has to be repeated roughly every ten dispatches on a 10-site run, and requires un-arming a gate whose message says user action is required — which is indistinguishable, from the hook's point of view, from circumventing a genuine operator checkpoint.

## Source: Tamdoma/tamdoma-framework#51

# Parallel forks of the same skill share one scratchpad directory and clobber each other's working files

Source: Tamdoma/tamdoma-framework#51
URL: https://github.com/Tamdoma/tamdoma-framework/issues/51

Unverified intake.

## Observation

Two concurrently running forks of the same skill share one session scratchpad directory. Both wrote a working file under the same name, and the second fork's write clobbered the first fork's file mid-run.

The affected fork reported: "the session scratchpad is shared with the concurrently running `arch-discover-page-schema-2` agent, which clobbered a same-named scratchpad file mid-run. I detected this, regenerated to a uniquely-named file, and confirmed the destination sha256 matches the verified content."

In this instance the fork noticed the collision and recovered, and the committed deliverable was verified correct. Nothing in the harness signalled the collision — detection was incidental. A fork that did not happen to re-verify could have written another fork's intermediate content to its own deliverable path.

## Location

Session scratchpad directory shared across forked skill executions. Observed with two parallel `Skill` dispatches of `arch-discover-page-schema` (auto-named `arch-discover-page-schema` and `arch-discover-page-schema-2`) in blueprint `satellite-network`, phase `per-site-schema-discovery`.

## Reproduction

Dispatch the same skill twice concurrently via the `Skill` tool on different handoffs, where the skill writes an intermediate file to the scratchpad under a name derived from the skill rather than from the handoff or site. Observed once during a ten-site phase run; the forks were dispatched close together and overlapped.

## Expected behavior

Concurrent forks should not be able to overwrite each other's working files — for example by giving each fork its own scratchpad subdirectory, or by namespacing scratchpad paths per invocation. Failing that, a collision should surface as an error rather than depending on the fork noticing.

## Urgency

Silent cross-contamination of deliverables is the worst case; here it did not occur, because the fork re-verified the destination hash against its intended content. Impact scales with how often a phase is dispatched in parallel — per-site blueprints dispatch the same skill many times. No workaround applied beyond the fork's own recovery; dispatching sequentially avoids it at the cost of wall-clock time.

## Agent findings
Territory map and peer exchange: issues/chart/satellite-network-simplify/slots/map-merged.md, map-rebuttal-B.md, lane-merged.md, lane-rebuttal-B.md.
- #48: posttool-core.ts:392 advances the current state snapshot on every non-parallel completion. Parallelizable phases leave advancement to the orchestrator (:369-377) (A, B).
- #48 persists without satellites: any non-parallel phase dispatched per item, stale completions and retries (B D2, lane-B.md F3).
- #51: inject-context.ts:213 provides no invocation-private scratch. Distinct slot names do not prove private scratch (hooks/tests/fixtures/window-caller-identity/main-interactive.json:5, worker-interactive.json:5) (B).
- Same-name Skill forks run in pairs and distinct names run five-wide (learnings/history/2026-09-18-fork-concurrency.md).
