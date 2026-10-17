# Admission, blind notes slot C

Code at main 1f2201dea, read 2026-10-16.

# Q1 What is checked before a skill starts

## The walk: one network-plan dispatch today

Blueprint phase `network-plan` (`satellite-network-v2.md:21-24`, skill `arch-plan-satellite-network`, route `plan`, no checkpoint). The orchestrator writes a handoff JSON; a Skill call then passes, in order:

1. `pretool-skill.ts` main: stdin parse, skill must exist in the registry (`getSkillByName`, else the call is not framework-enforced at all), invocation normalization.
2. Lease admission if the skill is lease-scoped (`isLeaseScoped`, `runAdmission` wrapper) — session ownership of orchestration state.
3. Previous dispatch reconciliation: pending inline completions from earlier calls are completed first (`reconcilePendingInline`, `pretool-skill.ts:79-112,223`). Not a check on this handoff, but it can block time and record failures before this skill runs.
4. Effort guard: the skill's frontmatter pin exists (`arch-plan-satellite-network/SKILL.md:7-8`, model plus effort), env override and caps agree, model is in availableModels (`buildGuardContext` + `evaluateDispatch`, `pretool-skill.ts:170-262`). Skipped entirely when the call lacks session or tool-use id.
5. Host-version floor from the transcript stamp (`evaluateHostVersion`, `:266`).
6. Workspace resume freshness and retired-design dispatch checks (`validateResumeDispatch`, `validateRetiredDispatch`, `:284-295`).
7. DONE-log collision: the declared `outputs.log_path` must not already hold a done log (`:298-312`).
8. Declared output directories are created; slot claim for batch skills.
9. The enforcement engine's rules (`runEnforcement`, `:369`): browser-path policy, checkpoint gate, context-embed, handoff-schema, manifest enforcement, parallel execution, pending-halt, pending-log-read, phase sequence, user-phase gate, verification-gate-failure (`.claude/hooks/infrastructure/enforcement/rules/`, 11 rule files). Inside handoff-schema sits the big one: `validate-handoff-schema.ts` (~1,900 lines, 110 error sites) — envelope and identity, route resolution and unknown-route refusal (`:1546-1548`), the flattened route manifest (required/optional/variants merged at `:1319-1339`), per-input type, enum, path-existence and bounds validation, output parity, `verified_inputs` classification.
10. Declared-output window opens (write authorization scoped to declared outputs).
11. The fork starts, ten `inject-context` pages print handoff plus route docs — for arch-plan the routes are entry-less (`routes: init: [], plan: []`, `SKILL.md:31-33`), so the route contributes no documents and the skill body itself carries the procedure.
12. The skill then re-does admission in prose and code: its Step 0 re-reads the handoff, re-validates `$schema`, extracts three inputs and halts `MISSING_INPUT` itself (`arch-plan-satellite-network/SKILL.md` Dispatch/Step 0), and `network-plan.ts` re-validates the config it is handed against its own schema before any write (the allocation halts throughout).

So the same facts are checked up to three times (validator manifest, skill Step 0, script's own parse), while the one thing that has actually bitten this segment historically — a wrong-shaped *file from a previous phase* — is checked nowhere in this list. That inversion is the fork in one dispatch.

## Pick: keep, move, delete

**Keep at admission** (cheap, literal, or protects state other runs depend on): skill and route exist; handoff JSON parses and names log path; lease, pending-halt, checkpoint and user-phase gates (approval and state, pilot-locked); phase-sequence and resume/retired state checks; effort pin and host-version floor (they select the execution itself, cannot be checked later); DONE-log collision; declared-output window (it is an authorization boundary, not a check on quality); browser-path policy. Defect prevented, jointly: work starting in the wrong workspace, phase, model or write scope — failures that are expensive or impossible to undo and invisible from inside the skill.

**Move to point of use** (the skill or its script already does this, better, with the real file in hand): input presence and type beyond identity fields (Step 0 plus the script's own config validation do it with the skill's own error names); path existence for file inputs (the script's open fails named and immediate — the one exception is an outside input whose *absence* would otherwise be discovered after a mutation: network-plan reads everything before its first write by construction, and that ordering belongs in the skill's contract, not in admission); variant-required inputs (the script knows its branch).

**Delete**: the manifest algebra as an admission mechanism — flattening route entries into an effective manifest, produced/outside classification, provenance and output-parity checks (`validate-handoff-schema.ts:408-440,1319-1339` families). Under step-checks 1a this layer was to grow (derived availability replacing the flatten); under thin admission both versions go, because the only consumer of the classification was admission itself. Manifest-enforcement of unit manifests stays where a manifest is a real artifact the batch lane executes from (it validates a work order, not a handoff). Context-embed and other content rules are untouched by this fork either way.

**Switching the pilot on**: no runtime flag and no pilot skill list in the validator. The pilot Taken already settled the method — paired runs on two isolated revisions through the same supported lane. The candidate rule set is a framework revision (the hooks code in a worktree); the baseline arm runs the old hooks, the candidate arm runs the thinned ones, switching is checking out the revision, and rollback is checking out the other. A skill-name allowlist inside the validator would be a second, deniable rule set that outlives the pilot (my map proposed one; B's revision pairing from the pilot exchange is strictly cleaner and I adopt it).

Valid variation this must accept: a handoff whose inputs are complete for the skill but spare by the old manifest's lights (optional inputs omitted, an input the skill reads from a default path) starts today-blocked, tomorrow runs and succeeds.

## Rejected

- Keep manifest validation but make it warnings: warnings nobody routes become noise the agent learns to ignore, and the manifest itself (the thing that drifts) stays.
- Move the manifest check into each skill's runner as a shared prelude: same duplicated declarations, now with 93 copies of the argument about what they mean. The receiver's own schema parse (per-skill `data/*handoff.schema.json` where it exists, the deploy pattern) is the one copy.
- Derive the manifest from frontmatter automatically so it cannot drift: generation keeps the paperwork synchronized and the concept intact — the system still spends its complexity describing dispatches instead of running them.

## Evidence

- practitioner (repo code) · `pretool-skill.ts:216-391` (runAdmission order above), `validate-handoff-schema.ts:1319-1339,1546-1548,1830` at 1f2201dea · the manifest layer is one of eleven rule files but the largest single validation surface in the lane.
- practitioner (repo code) · `arch-plan-satellite-network/SKILL.md:31-33,52-70` · both pilot routes are entry-less and the skill body performs its own Step 0 validation, then `network-plan.ts` validates config again — three layers, and the two outer ones caught none of this skill's recorded failures (its halts are domain codes: `PLAN_LEDGER_MISSING`, `CONFIG_HASH_MISMATCH`, mix placement).
- lock · pilot Taken 3a (identity, target, approval checks stay on in both rule sets) and systemic-structure 4a (outside inputs before a real change) — satisfied by point-of-use checks inside the skill before its first write, which network-plan already does by reading config, ledger and sitemap before any artifact write.

## Pitfalls and what removes each

A skill whose script writes before it reads a late input would regress when admission stops pre-checking existence. Removed by the admission fork stating the invariant each pilot skill already meets (read all inputs before first write; write-profile and network-plan both collect writes and flush late — verified in the fit round) and by the pilot's outcome set, which includes a missing-outside-input case that must fail named and write-free under the candidate rules.

## Question I would ask

Is there any skill whose first mutation precedes its last input read *by design* (streaming writers)? If yes, point-of-use checking needs that skill named as an exception before the pilot, not discovered by it.

# Q2 What the skill reports, and how results are accepted

## Pick

Keep the report shape that exists — a log at the declared `log_path`, the `DONE` + `Log:` return line — and change only what completion *does* with it:

- Completion already reads the log's outcome and coverage, runs the skill's verification gates, verifies declared deliverables, records effort evidence, and only then commits step outputs and progresses (`skill-completion.ts:158-337` `completeDispatch`, `:849-921` verified completion). That stays. What the end report must hold, stated once: outcome (done/failed with code), the files produced (paths as written, which the step-commit machinery already hashes, `:338-373`), the inputs actually consumed (the log's facts, not a new manifest), and for agent-written machine files, the writer check's result line.
- How completion invokes the agent writer's check: it doesn't invoke a process. The writer subroutine runs its shape module's CLI as its last write step (file-shapes 1.4), and completion *verifies the evidence and re-runs nothing*: for a produced file that has a shape module with a CLI entry (`import.meta.main` guard, the repo's standing pattern for shared scripts), completion checks the log carries that check's success line for that path — and, decisively, the next script reader still parses on load, which is the real gate minutes later in the same run. Making the hook spawn the writer's CLI itself would put a subprocess with the project's cwd and env inside posttool for every agent-written file, to learn what the very next phase's load will enforce anyway; where no script reader follows inside the run (terminal deliverable), the orchestrator's existing acceptance step (orchestrator.md step 8: read the log, verify deliverables on disk) is where the check command gets run by the accepting agent, recorded in its verification note. For `chrome.json` concretely: prep writes it, runs `bun <chrome-shape module> <file>` (the exported parser from file-shapes Q1), logs the exit line; completion sees the line or treats its absence as an incomplete report (a log-facts outcome, not a new gate); verify-network's import of the same parser is the load that cannot be skipped.
- Acceptance stays layered as today: deliverable verification (existence) plus the skill's own verification gates plus progression rules. What goes is any acceptance logic that re-derives whether declared outputs *should* exist from manifests — outputs are what the log and step-commit record say were produced, hashed at commit (`hashArtifacts`, `:440`).

Defect prevented: a completion that claims success on unvalidated agent-written data reaching a script reader phases later with no writer in the room. Valid variation: a writer whose check passes with warnings the log records — completion must not demand a spotless log, only a run check whose exit was success. Removal: if reader loads prove to catch everything the writer check catches in the pilot window (same failures, minutes apart), the writer-side invocation drops to a doc recommendation and completion stops looking for its line.

## Rejected

- Completion spawns each writer check itself: posttool becomes a second execution environment (cwd, env, timeouts per skill), failures there are hook failures not skill failures, and it duplicates the very next load. The hook's own header calls it observational infrastructure (`posttool-skill.ts:1-18`); keep it that way.
- A structured report schema (new JSON contract for used/produced): a second manifest growing beside the log, when step-commit already records artifact hashes and the log already carries outcome in a parsed form (`readLogFacts`). New fields belong in the log's existing facts, not a parallel file.
- Accept on `DONE` alone for pilot skills (skip deliverable verification): false completion claims are in the outcome set precisely because text returns lie cheaply.

## Evidence

- practitioner (repo code) · `posttool-skill.ts` (229 lines) routes to `completeDispatch` (`skill-completion.ts:158`), whose outcome classes already cover killed run (no log), residue/HALT/failed log facts, failed verification gate, and verified progression with step-output commit (`:256-337,849-921`). The end-report machinery needs no new parts; the fork is about one invocation question inside it.
- practitioner (repo code) · `write-research-voc/scripts/check-voc-research.ts` + `save-research.md:12-15` · the agent-writer check pattern already lives at write time in the subroutine, with the fix loop there; nothing at completion re-runs it today and downstream readers are agents.
- lock · file-shapes Taken 1.4 ("the admission fork owns how completion invokes it") and 1.1 (every writer parses before writing — for an agent writer, the CLI run *is* that parse, executed by the only runtime it has).

## Pitfalls and what removes each

The log can claim a check ran when it did not. Removed only partly, and honestly: the claim is cheap to spot-verify because the next reader parses for real, and a false claim discovered there is a false completion claim — already an outcome-set case with a named consequence. Making the hook re-run the check to eliminate trust would cost more than the lie risks inside one blueprint run.

## Question I would ask

Should the log's writer-check line be one fixed token (like the `DONE` line) so completion can find it mechanically, or is the accepting agent reading the log sufficient? A fixed token is a tiny format rule, but it is format in service of a function (finding the evidence), which the operator's principles allow; I'd take the token.

# Q3 Failed steps and the pending-halt gate

## Pick

What happens today on an ordinary step failure, from the code: `completeDispatch` records the failure, skips gates and progression, finalizes the dispatch `blocked` (`skill-completion.ts:256-337`); the orchestrator then judges from the log — fix and re-dispatch the phase, dispatch a repair where a `repairs_with` lane exists, or stop and report. There is no automatic retry anywhere. That stays exactly as the model; a loader stop needs no new machinery, only correct classification.

The changes:

1. **Signal form.** A loader stop must never reach the gate: the gate is set by text analysis of skill output for `HALT:` (`skill-completion.ts:271,937-951`), so the binding is on wording, per file-shapes 1.7 — skills report loader stops as failed outcomes with their named code in the log, never in `HALT: MISSING_INPUT` form. The one mechanical addition worth making: `analyzeToolOutput`'s halt detection already distinguishes the missing-input signal; a loader stop's code (e.g. the shape module's named code) in failure text must not be parsed as a missing-inputs list. Named codes that are not `MISSING_INPUT` should be explicitly excluded from gate-setting in that analyzer, one condition, so the guarantee does not rest on every skill author's phrasing forever.
2. **Clearing.** `clearPendingHalt` gains its caller: posttool's completion path clears the gate when the halted skill itself next completes with a non-failure outcome (the re-dispatch after inputs were gathered — the only legitimate way past a missing-input halt today is time, 30-minute TTL at `gates.ts:17`, or an accepted residue disposition). Concretely: in `completeDispatch`, on a completion whose outcome is not failure and whose skill matches `pending_halt.skill`, call the existing `clearPendingHalt()` (`hook-state-gates.ts:75-80`) before progression. No new state, no new UI; the TTL remains the backstop for abandoned halts.
3. **Orchestrator classification, not recovery.** On a loader stop the orchestrator does what it does for any failed step, in this order: read the code and file from the log; if the file is a frozen pilot input — stop the trial (pilot rule, already taken); if a repair owner exists for that phase, the failure is a finding *for that gate* and enters its existing repair round and budget untouched (content-verify's `repairs_with: write-satellite-batch`, blueprint `:48` and close mechanics at `:108`); otherwise it re-dispatches the writing step *as an ordinary failed-step retry decided by the orchestrator*, at most the run's normal retry practice, or stops and reports. What it never does is rerun a writer automatically as a recovery reflex (file-shapes 1.7 forecloses the replay rule for cause: the writer may be an agent, a modifier, or an earlier writer whose rerun loses state).

Defects prevented: a stale gate blocking unrelated work for 30 minutes after its cause was fixed (clear-on-success), and an invalid-file stop being routed into the ask-the-operator-for-inputs protocol (`halt.md` steps 2–5), which would present a shape defect as a shopping list. Valid variation: a genuine missing-input HALT still sets the gate and still clears by the same completion, since the clearing skill is the halted one. Removal: if the disposition system (residue-triage) grows a first-class "resolved" record for halts, clear-on-success folds into it and the hook-state flag can go.

## Rejected

- Clear the gate when the orchestrator next dispatches *anything* (implicit "inputs gathered"): that is today's de facto TTL behavior with extra steps, and it lets an unrelated dispatch launder an unresolved halt.
- Give loader stops their own gate/auto-repair lane: a second recovery machine beside `repairs_with`, with two budgets counting the same failure — the double handling the brief warns about, in concrete form. One failure, one owner: the phase's existing repair owner if it has one, else the orchestrator's judgment.
- Let the skill clear its own halt by succeeding partially (log written, outcome failed): completion already distinguishes outcome from log presence; clearing requires the non-failure branch only.

## Evidence

- practitioner (repo code) · `hook-state-gates.ts:25-80` (`setPendingHalt`, TTL via `gates.ts:31-33`, `clearPendingHalt` with no production caller — grep today shows definition and re-export only) and `enforcement/rules/pending-halt.ts:15-44` (blocks every Skill spawn while active, disposition-accepted bypass). The gate as built cannot distinguish "waiting for input" from "already fixed an hour ago"; clear-on-matching-success is the smallest change that makes its state mean what its name says.
- practitioner (repo code) · `orchestrator/halt.md` (whole file) · the runbook covers only `MISSING_INPUT`: gather, wait, re-dispatch. An invalid-file stop arriving in HALT form would be *handled by this protocol verbatim* — presented to the operator as a shopping list — which is the concrete harm file-shapes 1.7's wording rule exists to prevent, and why the analyzer condition in (1) should not rely on wording alone.
- practitioner (repo code) · `satellite-network-v2.md:48,108` · gate phases close through `advance-phase --gate-handoff` with repairs inside the phase; a loader stop in the worker being repaired is already inside that budget, and a loader stop in the gate's own script (verify) means the gate never ran — two different ledgers, which pilot Taken 1a/4a's cause words must not merge.

## Pitfalls and what removes each

Clear-on-success can be gamed by a trivial successful dispatch of the same skill on different work. Accepted and bounded: the gate's purpose is to force the input conversation, not to quarantine the skill; a same-skill success on other inputs demonstrates the lane is flowing, and the original phase still cannot advance without its own completion. If that ever bites, the tightening is to also match the halted phase — one field comparison, added when a real case names it, not before.

## Question I would ask

Should a *second* failure of the same step in one run (loader stop after a writer rerun the orchestrator chose) escalate to the operator by rule, or stay judgment? The pilot ledger will produce the first real counts of repeat stops; a rule written before those counts exist is a guess dressed as policy.
