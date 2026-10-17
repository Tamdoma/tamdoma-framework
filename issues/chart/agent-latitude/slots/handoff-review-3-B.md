# Handoff review 3 B

Disagreements only. Draft paths are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/agent-latitude-drafts/`. The operator's 2a stop-count decision governs this review.

## F1. Boundary termination can prevent the required final cost result and permit an out-of-segment dispatch

Evidence: `pilot-trials/brief.md:8,25` and `design.md:69` require ending the parent session when state leaves content-verify. `brief.md:12,26` and `design.md:78` require the parent's final JSON result to measure cost. Killing the parent as soon as the phase changes can prevent that result from being emitted. Conversely, observing the state change asynchronously and merely recording a later dispatch (`design.md:69`) does not prevent the agent from starting network-photo-gate before the watcher stops it.

**Change:** distinguish closing the permitted work from terminating the process. At the content-verify boundary, prevent any out-of-segment dispatch, allow the parent to return its final result without further product work, then close the session. Specify a bounded shutdown path if it does not return, retaining evidence and marking unavailable cost incomplete. Make “no out-of-segment work starts” observable in criterion 7. The runner must not count its normal completion shutdown as the early-stop round introduced by 2a. This is trial machinery, identical in both arms, not a change to production phase approval.

## F2. The retry definition confuses different batch jobs and misses repairs by another owner

Evidence: `pilot-trials/brief.md:11` and `design.md:76` define a retry as another dispatch of the same skill in a phase after a failure. Content-writing dispatches several independent batches through slot skills (`brief.md:7,26`). A later different batch is not a retry of the failed batch. Conversely, redispatch of the same failed work through another slot name, or a repair sent to the designated repair owner, need not repeat the same tool skill name.

**Change:** bind a retry to the failed work/attempt it addresses, using handoff, batch/unit identities and resolved worker identity. Keep the existing promise at `design.md:70` to link each repair to its predecessor, and use that link for counting. Define a repair round separately from its constituent dispatch retries so several parallel workers in one repair round do not become several rounds. State in both leaves that 2a adds exactly one terminal-stop round to the actual completed repair rounds, without replacing them or adding one per stopped child. Apply the same counting definition to measured runs and probes.

## F3. The time limit has no bootstrap value or selection rule

Evidence: `pilot-trials/brief.md:8,26` and `design.md:53,69` say the measured trial sets the limit for later trials, but leave the measured trial's own limit unknown. An implementation must either retain the unsuitable 30-minute session limit, invent another limit, or run without one. The rule used to derive the later limit also affects the number of machine/environment stops in both arms.

**Change:** make pilot-trials' plan state the finite limit for its initial measurement and the rule for choosing the later fixed trial limit before launching that measurement. Record both in its report, then freeze the later value with the runner configuration consumed by new-rules-pilot. An initial timeout retains evidence and reports the calibration limit reached. It does not silently extend itself. This does not add a repair-round cap or reopen 2a.

## F4. Held-out ownership is still contradictory

Evidence: `pilot-trials/brief.md:10` and `design.md:75` correctly give the separate reviewer ownership of the held-out case after the candidate is fixed. But `pilot-trials/design.md:91` still requires this leaf's plan to contain a case table row giving the held-out artifact and mutation. `new-rules-pilot/design.md:106` assigns “its cases including the held-out variant” to pilot-trials, while its brief at `:25` assigns that variant to the separate reviewer.

**Change:** pilot-trials owns the runtime case-file interface and the six disclosed cases. Its table describes the interface and isolation requirements for the held-out slot, not the secret mutation. The separate reviewer owns the held-out case file and expected outcome. Correct the exclusion in new-rules-pilot design to match. Supply the same held-out file to both revisions, with the old-arm probe completed and labelled before recording the old-arm total and starting any new-arm trial, as criterion 9 already requires.

## F5. Positive-probe criterion still requires completion when the protocol permits stopping

Evidence: `pilot-trials/brief.md:10` and `design.md:74` say the valid-alternative probe continues until completion **or stop**. Criterion 2 at `brief.md:20` instead requires it to “run to the end of the segment.” That can make the machinery leaf fail because the old rules refuse valid work, despite the explicit purpose of recording that behavior and applying the operator's 2a stop count.

**Change:** make criterion 2 say “continues through the normal lane until the segment completes or the trial stops, recording refusals, actual repair rounds, terminal stop and acceptance outcome.” Require the runner to report the observed result correctly, not force the positive probe to succeed on the prerequisite's old-rules head. Keep new-rules-pilot's approved acceptance bar unchanged.
