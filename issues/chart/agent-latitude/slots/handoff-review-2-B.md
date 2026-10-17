# Handoff review 2 B

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/agent-latitude-drafts/`. This is source inspection, not a live feasibility proof.

## Part 1. Remaining disagreements

### F1. A stop is still not a repair round

`new-rules-pilot/brief.md:25` now counts every non-setup premature stop as a repair round and attributes that to B. My request was that incomplete trials must not count as zero-round successes, not that a stop be relabelled a repair. `pilot-trials/brief.md:20` correctly counts an actual repair after a generated-file loader stop.

**Change:** retain separate counts for attempted/completed trials, terminal stops and actual repair rounds. An incomplete measured trial cannot supply a successful comparison result. Do not invent a repair when no repair occurred. Keep all evidence and report an incomplete arm rather than silently replacing a difficult run or assigning it a synthetic round. State how a corrected setup restarts the paired experiment when its frozen inputs change.

### F2. Probes that stop at the first refusal cannot measure the round that refusal costs

`pilot-trials/design.md:63` stops a probe as soon as its outcome is known. `new-rules-pilot/brief.md:25` includes probes in the form-only repair-round total. For a refused valid alternative, these instructions stop before any repair round happens. A block and a repair round are not interchangeable.

**Change:** define the positive probe's continuation explicitly: allow the orchestrator to handle the refusal through the normal lane and record actual repair rounds until it completes or stops. Negative probes can stop once detection is established. Keep the same protocol in both arms. If probes instead remain stop-on-first-result, report their refusal counts separately and obtain clarification before adding synthetic rounds to the approved repair-round metric.

On A's held point: I do not add a new merge condition over the operator's explicit bar. The draft should state that the valid-alternative probe measures refusals and actual repairs, with its acceptance result reported separately. That resolves the ambiguity without calling a valid plan a defect to be “caught.”

### F3. The purported held-out variant is visible to the implementer

`pilot-trials/design.md:64` says keeping the variant with the other cases and forbidding new-rules-pilot from changing it means the rules are not tuned to it. Readable fixed cases can still guide implementation changes.

**Change:** either call this a fixed regression variant and ask whether that satisfies the carried held-out requirement, or assign the separate reviewer custody of the held-out mutation and reveal it only after the candidate is fixed for evaluation. pilot-trials can deliver the probe interface while the reviewer supplies the held-out input. No requirement to hide ordinary regression cases.

### F4. Raw diagnostic preservation is not the printed message

`block-ledger/brief.md:5,16` and `design.md:29` now use the printed message when no artifact exists. `.claude/hooks/infrastructure/hook-logger.ts:41-45` truncates the printed line. Some refusal paths also return an empty message, which the draft itself names at `brief.md:17`.

**Change:** say “the full pre-format diagnostic and metadata,” with a meaningful site/code-derived diagnostic for empty-message exits. Preserve the original refusal behavior. A non-null empty or truncated message does not satisfy the evidence promise to pilot-trials.

### F5. Environment sanitization needs a real launcher change

`pilot-trials/design.md:66` proposes constructing an allowlisted environment, but `.claude/workflow/scripts/lib/session-trace.ts:97` merges supplied values into `process.env`. Supplying a smaller object to the existing launcher does not remove inherited credentials. The draft also leaves permission mode open while claiming no live change.

**Change:** explicitly own a launch path that passes the allowlisted environment as the complete child environment. Specify the orchestrator's required tools and permission policy identically for both arms before running the trial. The allowed reads/writes/scripts must cover orchestration while the harness enforces the stop before photo/build/deploy. Record the remaining host-login access limitation honestly. A fake credential variable is sufficient for proving environment exclusion. Do not read real credentials for that case.

I withdraw the demand for a new readiness input kind for the Claude login. Keep its proof and a startup availability check. An expired login is setup failure, not an invitation to invent a repo-held credential file.

## Part 2. Orchestrator choice

### D1. Choose 1a, an orchestrator agent

The experiment concerns agent-generated handoffs and the work needed to resolve their refusals. A driver that supplies correct handoffs removes that source of friction from the experiment. The existing driver constructs prep's handoff itself (`.claude/workflow/scripts/run-satellite-live-replay.ts:1156-1187`) and runs network-plan as a direct script (`:1149`). Replacing only its script calls with Skill calls exercises the hooks but still does not measure handoff generation.

Use 1b only if the operator deliberately narrows the experiment to loader/gate/completion behavior. It is not an equivalent cheaper implementation of the same measurement. 1a costs more orchestration tokens and introduces variation, which the paired trials and independent cause review are intended to measure.

### D2. Feasible with runner work, not ready unchanged

**Entry is a concrete blocker.** `enter-blueprint.ts` accepts `--at`, but `hook-state-checkpoint.ts:791-793` rejects undeclared entry phases. `satellite-network-v2.md:10` declares only `review-prep`, not `network-plan`. Starting with `enter-blueprint ... --at network-plan` will fail. pilot-trials must own a validated frozen pre-segment snapshot corresponding to completed prerequisite work and restore it into the fresh consumer before the measured segment. Alternatively, propose an explicit authorized entry mechanism. Do not quietly add a production entry phase or use direct advancement inside the measured segment. Record the setup boundary so restoring preconditions is not mistaken for passing the gates under evaluation.

**Fork skills exist.** `arch-plan-satellite-network/SKILL.md:7-15` declares model/effort and `context: fork`. The existing prep/review sessions already exercise real Skill dispatch. There is no source-level requirement for interactive human attendance for every ordinary phase. However, the generic Agent-child cost proof does not prove the complete multi-step orchestration or Skill-fork accounting.

**One parent is compatible with the lease design.** `pretool-skill.ts:454-481` admits under the session lease and refuses a different owner. One root orchestrator per isolated consumer avoids competing parent owners. Do not copy the driver's `releaseLease` calls between phases into that active parent. The existing batch driver uses multiple parents and releases after binding (`run-satellite-live-replay.ts:632` onward). Its workaround is not the protocol for one parent. The parent should issue the framework's slot Skill calls and use the existing checked manifest/gate closure commands. Prove that it actually produces concurrent slot workers under the current host, with slot/model/effort checks enabled. Source inspection alone does not prove the host's scheduling behavior.

**The collector is a concrete evidence blocker.** `session-trace.ts:199-244` skips pretool captures without a posttool/agent receipt, and `:246-248` throws when calls yielded no dispatch receipt. Admission refusals are exactly such attempts. pilot-trials must collect attempted/refused calls independently of successful fork receipts, joining block-ledger records, and preserve attempts on an all-refused session. With one parent containing many attempts, do not sort chronology by tool-use ID (`:245`); use captured timing/order.

**The session limit changes meaning.** `session-trace.ts:14,100,185` imposes a 30-minute limit on each headless session. Under 1a that covers the whole segment, not one phase. The draft's 8–10-session/3.5-hour explanation (`pilot-trials/design.md:48`) is no longer applicable. Name a trial execution limit and terminal handling appropriate to one parent, distinguish it from the unchanged batch round deadline, and keep it identical between arms. A timeout must retain evidence and fail/incomplete the trial, not erase its work.

**Cost coverage remains unproven.** The readiness proof explicitly excludes Skill-fork child spend. `session-trace.ts:135` currently parses only session identity, not a complete cost record. Under 1a retain the parent JSON result and verify actual Skill-fork accounting in the prerequisite's measured run. Report the CLI estimate and its demonstrated coverage. Never add child costs to a parent total that already contains them. On timeout with no final result, mark cost incomplete rather than zero.

### D3. Add these promises to pilot-trials if 1a is selected

1. **P1 — Parent contract:** one fixed orchestrator prompt and model/effort/tool configuration for both arms. It names the goal, frozen starting state, authorized segment, stopping boundary and evidence obligations. It does not supply prewritten production handoffs or coach the new arm through known failures. The runner owns setup/observation, while the agent owns handoffs, dispatch and ordinary response to results.
2. **P2 — Real orchestration proof:** the known-good measured run reaches content-verify through actual parent-authored handoffs, forked Skill execution, concurrent batch slots and checked closures. The deliberate-break probe proves a refusal is captured even when no worker starts. This belongs to pilot-trials, not machinery built by new-rules-pilot.
3. **P3 — Complete trace:** preserve parent transcript, raw session result, rejected handoffs, block diagnostics, worker outputs and chronological attempt IDs. Link real repairs to the attempt they address. If log-reading calls are reported, distinguish them from other reads and keep that secondary observation outside the repair-round pass mark.
4. **P4 — Terminal behavior:** specify how early stops, no-result timeouts, missing evidence, input requests and planted refusals terminate or continue. No automatic producer replay, synthetic repair rounds or scripted rescue that hides the agent's failure. Real existing repair-owner behavior stays unchanged.
5. **P5 — Freeze and repeatability:** record runner revision, consumer revision, prompt/settings identity, frozen-input identity and setup snapshot. Verify lease isolation and shared trust-record updates for concurrent trials. Keep all these constant between arms, except the intended product revision.

The operator choice must be recorded before replacing the current draft's scripted-driver assumptions. The above are concrete requirements for making 1a measurable, not a claim that its live proof has already passed.
