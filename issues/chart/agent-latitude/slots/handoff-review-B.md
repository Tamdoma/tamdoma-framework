# Handoff review B

Disagreements only. Inspected framework HEAD is `4eb9edec683936980a17d0847b046959c891e41b`. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/agent-latitude-drafts/`.

## F1. The existing replay bypasses the admission and completion behavior being measured

Evidence: `pilot-trials/design.md:52,59` describes extending the existing script/session mix. In `.claude/workflow/scripts/run-satellite-live-replay.ts:1074-1082`, `scriptPhase` calls a script and then `advanceOrdinary`; network-plan uses it at `:1149`. `advanceOrdinary` at `:432-443` calls `advancePhase` directly. `runGatePhase` at `:840-882` runs the gate script and seeds a completed dispatch record. These are not real Skill admissions/completions for those steps.

Change `pilot-trials/brief.md` and `design.md` to require the trial segment to exercise the actual configured dispatch lane and its real completion/state transitions for every measured step. Name which steps need migration from the replay shortcuts. Artificial dispatch records and direct phase advancement must not count as proof of the new admission/failure path. `new-rules-pilot` must consume that capability explicitly. Both arms must use the same lane.

## F2. Loader stops are excluded from repair counts too broadly

Evidence: `pilot-trials/brief.md:19` says loader stops and trial-setup stops “are never counted as repair rounds.” File-shapes Taken 1.7, copied at `new-rules-pilot/design.md:45`, excludes a stop on a frozen pilot input as setup failure. It does not exempt repairs of generated artifacts merely because a loader detected them.

Change `pilot-trials/brief.md:19` and `design.md:63` to distinguish an event kind from a repair round. Only confirmed frozen-input setup defects are excluded. Any repair round following a generated-file loader stop stays in the denominator and receives the separate reviewer's cause judgment. A stop alone is not a repair round. Otherwise the new loaders can appear to reduce rounds by relabelling them.

## F3. The runner's passing criterion assumes the future safeguards already exist

Evidence: `pilot-trials/brief.md:16` requires its own head to catch every planted defect, while its only prerequisite is block-ledger (`state.yaml:6`). New loaders, expected-work checks, chrome completion validation and failure-path changes belong to new-rules-pilot (`new-rules-pilot/brief.md:7-10,20-24`). The concrete plants are still unspecified at `pilot-trials/design.md:75-76`.

Change pilot-trials criterion 1 to prove that the runner completes a known-good unplanted trial and accurately reports each planted case's observed outcome. Prove its escape detector with one known existing refusal and a deliberate disabling of that refusal. Do not require the prerequisite to fix or already prevent every defect assigned to the dependent. Keep catching the complete outcome set as new-rules-pilot's acceptance requirement. If the intended plants are all already caught on baseline, name those cases and their current catching boundaries before handoff rather than assuming it.

## F4. Planting, isolation and baseline arithmetic remain underspecified

Evidence: `pilot-trials/design.md:75-76` leaves both the frozen input set and all concrete planting steps open. `new-rules-pilot/brief.md:25` compares total form-only rounds and requires every case in every trial, but a first intentional refusal can stop a trial before later cases execute. `pilot-trials/brief.md:7` allows an old-arm valid plan to be refused, while `new-rules-pilot/brief.md:25` says every outcome case is “caught,” including that positive case.

Add a case table to pilot-trials design before handoff: fixture source/revision and required network-plan inputs, exact boundary/artifact modified, mutation, expected result, and how the next case gets a fresh state. Distinguish unplanted measured workflow runs from isolated planted probes, and state which repair rounds enter the comparison. Identify the held-out variant's separate custodian/selection point so implementation tuning does not consume it. In new-rules-pilot, state the arithmetic as equal approved sets of completed comparable trials, summing reviewer-labelled form-only repair rounds, excluding setup restarts. All defect probes must be refused/caught; the valid alternative must be accepted by the new arm. Zero old-arm form-only rounds means the strict-lower bar cannot pass, not permission to manufacture friction or change the denominator. Incomplete/stopped runs must not count as zero-round successes.

## F5. The consumer interfaces do not preserve all the evidence the pilot requires

Evidence: `block-ledger/design.md:29` allows a null diagnostic pointer. `pilot-trials/design.md:63` drops the affected file, diagnostic reference and session from its literal run-ledger record even though file-shapes Taken 2a requires the file behind each block (`new-rules-pilot/design.md:47`). `block-ledger/brief.md:8` preserves refusals on append failure, but neither pilot-trials criterion 4 nor its record defines how a missing block line makes evidence incomplete.

Change both designs to give every pilot event a durable link to the original diagnostic and affected file where one is named, retaining the session/attempt join. For refusals with no existing diagnostic artifact, block-ledger must preserve the full diagnostic in its evidence rather than promise a nonexistent pointer. Pilot-trials must detect missing/ambiguous joins and failed event capture, mark the trial evidence incomplete and exclude it from a passing comparison. That is evidence validation, not using the ledger to authorize product actions. Copy required consumer evidence out of a disposable consumer before its cleanup.

## F6. Two admission promises incorrectly override unrelated safeguards

Evidence: `outcome-delivery/brief.md:15` promises any later Skill call is neither warned nor blocked. Checkpoint, state, verification and other gates remain. `output-dirs-after-admission/brief.md:16` promises the next same-skill dispatch is admitted even if the filesystem error or another gate still applies.

Change outcome-delivery criterion 2 to “no warning or refusal caused by not reading the log; all unrelated gates retain their behavior.” Change output-dirs criterion 3 to “no claim or window from the failed attempt prevents a subsequent otherwise-valid dispatch, after the creation error is corrected.” These retain observable outcomes within each leaf's ownership.

## F7. The defect-statement criteria contradict the allowed exception

Evidence: `check-defect-statements/brief.md:16` requires every listed check to have a concrete outcome statement. Criterion 2 at `:17` and What at `:10` permit checks whose outcome cannot be named to remain unchanged and be listed for operator review.

Change criterion 1 to require each check to have either the reviewed substantive statement or the explicit unresolved entry required by criterion 2. Do not force the implementer to invent a defect to satisfy both criteria. Preserve the no-behavior-change constraint.

## F8. The output-directory design changes slot-claim ordering beyond its stated fix

Evidence: `output-dirs-after-admission/design.md:31` moves the slot claim after “every check.” Existing `pretool-skill.ts:345-369` claims before enforcement, and `:372-375` releases on refusal. Admission's carried lock keeps slot/lane checks unchanged in both arms. The required change is mkdir placement and cleanup, not moving slot arbitration.

Change the target order to preserve existing claim/enforcement ordering, then open output authority and prepare directories after admission succeeds. Keep cleanup on every post-claim failure. If moving claim order is necessary, name the affected consumer and prove equivalence explicitly rather than implying it follows from moving mkdir.

## F9. The final-proof invalidation rule misses several behavior changes

Evidence: `new-rules-pilot/brief.md:26` reruns the old arm only for a merge between arms changing skills/hooks/blueprint, explicitly excluding docs. This framework executes skill/subroutine instructions as Markdown. `pilot-trials/design.md:54-55` also relies on consumer setup and session-trace code outside those named surfaces. `new-rules-pilot/design.md:74` permits in-branch repairs during live runs.

Change criterion 10 to invalidate affected comparison evidence when either arm's executable behavior, prompts, runner, fixtures, model/effort/tool settings or relevant dependencies change, including after rebase and after the first new-arm run. Documentation that is injected as instructions is behavior. Unrelated main commits need no rerun when both measured revisions remain pinned and the final candidate is behaviorally unchanged. Name the old revision and frozen-input/settings identity in each receipt and require final proof to apply to the final candidate. This preserves the approved base-versus-head comparison without rerunning for irrelevant merges or accepting stale proof after relevant ones.

## F10. Several settled review duties have no named operational home

Evidence: check-retirement Taken 1.5 requires ledger sunset after two unread reviews and Taken 2.1 requires quarterly quiet listings plus event-triggered review. The six briefs deliver recording/statements but assign no owner or invocation for those review tasks. CHART Pending steps names only the lesson sweep. Pilot Taken 3a also retains the separate leaf-repair no-rise guard and later ordinary-use observation (`new-rules-pilot/design.md:56`), but the implementing criteria/report contract assigns neither an assessment nor a follow-up owner.

Add explicit operator/main-step homes in the handoff's exclusions and chart pending/maintenance record for the retirement review, listing and sunset decision. Do not silently turn them into another code leaf or automatic demotion. In new-rules-pilot, name the report section that evaluates the separate leaf-repair guard and the owner/trigger for observation after widening. State how that guard is assessed without confusing leaf fix_rounds with trial rounds. Copying Taken text alone does not assign these duties.

## F11. The live trial prerequisites and safety boundary need executable scope

Evidence: both trial readiness files depend on the operator's local Claude login only inside a proof record, and `new-rules-pilot/readiness.yaml:9` accepts any nonempty run-count file. `pilot-trials/design.md:54` says the consumer strips selected environment variables, while the brief promises no production credentials or live changes. The existing session launcher defaults to `--dangerously-skip-permissions` (`.claude/workflow/scripts/lib/session-trace.ts:160-173`). Removing one API-key variable does not establish that no production credentials or production effects are reachable.

Declare the available authenticated Claude CLI session as a required outside prerequisite with a non-secret readiness observation, and validate the run-count file's actual positive count and approval rather than only its byte length. Name in pilot-trials design how the trial consumer excludes production credentials and restricts external effects while allowing the authorized model sessions. Keep that policy identical in both arms and preserve the approved headless operation proof's stated limits. Frozen inputs are producer-owned machinery output, so pilot-trials must own capturing and identifying them; do not make the dependent guess or silently obtain live production inputs.
