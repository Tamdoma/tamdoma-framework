# Admission, slot A blind notes, 2026-10-16

Written before reading admission-B.md or admission-C.md. Code facts at main 9bc74b0bb, gathered by an Explore pass and spot-checked at the cited lines.

## Q1. What is checked before a skill starts

Today, one dispatch into `write-satellite-content` (route prep) passes, in order: the Skill pretool hook `.claude/hooks/infrastructure/enforcement/pretool-skill.ts` `runAdmission` (:216-400: pending reconcile :79-94, effort guard :230-256, host-version floor :262-282, resume and retired dispatch :284-294, DONE-log collision :297-313, output dir :316-339, slot claim :345-354, rule engine :369, declared-output window :380-389, fail closed :393-400). The engine runs `pending-halt` (priority 12, `engine.ts:28`), the checkpoint gate, then `handoff-schema` (priority 20) which calls the 1,923-line validator. Validator order (`validate-handoff-schema.ts:1830-1907`): envelope, phase context, skill match, outputs, blueprint mode, user confirmation, objective, route contracts, skipped phases, delta, output paths, manifest load, in-phase provenance, verified inputs, PR research, operator invariants, manifest inputs (path existence at :868), business data path, business bindings, dispatch-time fit (context build and page budget).

1. Pick. Keep a check when it guards state, a real target, an approval, or an outside input at its use. Remove the checks that only check the orchestrator's paperwork.
   - Keep, unchanged, in both pilot arms: slot claim, DONE-log collision, output dir and output paths (what gets overwritten), pending reconcile, effort guard, host-version floor, retired dispatch, checkpoint gate, user confirmation, skipped-phase decision, operator invariants, the `deploy_action` pin (manifest built from the subroutine inputs, `validate-handoff-schema.ts:1321-1336`, test `validate-handoff-schema.test.ts:4302-4320`), and the skill-side identity checks (`deploy-core.ts:2155-2172`, `setup-core.ts:622-625`, `confirm_cutover` in `deploy-handoff.schema.json:130`).
   - Keep as "the handoff parses": envelope, skill match, route exists, objective present and not blank, and required outside inputs present, typed and (for paths) existing, with produced keys excluded by step-checks Taken 1a.
   - Keep dispatch-time fit: it prevents a dispatch whose context cannot be delivered, which completion otherwise records as a `context-delivery` hard break (`skill-completion.ts:187-205`).
   - Goes: the `verified_inputs` list and its completeness rule (`:1088` onward, `requiresVerification` :1046). It is the orchestrator's own claim that it checked inputs; the real check is the existence read at :868. It prevents no defect the existence read misses, and it costs a refused dispatch when the list is incomplete.
   - Goes: the in-phase path-value provenance (`:408-439`) with its silent `catch {}` (:421-423), replaced by the step-checks 1a key derivation already decided.
   - Changes from silent to loud: `validateManifestInputs` warns and skips every manifest check when the manifest cannot load (`console.warn` near :1765, and `loadEffectiveManifest` :1721-1728). A load failure becomes a refusal naming the skill and the error, the same rule as file-shapes 1.6 (a missing file never becomes a no-op).
   - Outside the pilot segment and not judged here: PR research (`:1279`), business bindings (`:1789`, write-content only), delta. They are listed when a later workflow widens.
   - Cost: the orchestrator stops writing `verified_inputs`; one validator path changes; the silent skip may start refusing dispatches that passed only because the manifest never loaded, which the old-rules arm will show.
   - Pilot switch. The rule set is the git revision. The old-rules arm runs the pilot leaf's base commit and the new-rules arm runs its candidate head, from two worktrees through the same lane, on the same frozen inputs. No flag, no skill list, no environment variable. The candidate merges only after the new-rules arm meets the bar set after the old arm; a boundary whose outcome case escapes is reverted in the candidate before merge. This agrees with B's pilot rebuttal F4.
2. Rejected.
   - A named pilot skill set in the validator with a removal date (C, pilot exchange): a second mode inside the validator and a list that outlives the pilot unless someone removes it.
   - An environment flag: the same two modes plus state nobody sees in the run ledger.
   - Validating the handoff against a new per-skill JSON schema file for every skill: adds a file per skill. The route's declared inputs already exist and already build the manifest.
   - Removing the dispatch-time fit check: its failure is real and otherwise surfaces later as a hard break.
3. Evidence.
   - Code, inspected 2026-10-16: the lines above.
   - Practitioner: Alexis King, "Parse, don't validate" (2019-11-05): check data once at the boundary where it enters and pass the parsed value on, rather than re-checking scattered claims. The `verified_inputs` list is a scattered claim.
   - Primary doc: Anthropic, "Building effective agents" (2024-12-19, fetched 2026-10-16): "finding the simplest solution possible, and only increasing complexity when needed"; agents need "ground truth from the environment at each step", which is the existence read, not a list of keys.
   - Practitioner: Anthropic, "Demystifying evals for AI agents" (2026-01-09): code graders are "brittle to valid variations".
4. Pitfalls and what removes each.
   - A removed check was the only guard for a real case: every removed check names the check that still catches its defect (`verified_inputs` → existence read :868; provenance → step-checks 1a derivation), and the outcome set's missing-outside-input case must still block.
   - The silent-skip fix refuses many dispatches at once on the first run: the baseline run (pilot 2a) shows it first; a refusal that names the skill and load error is fixed in the manifest, never by restoring the skip.
   - Two validator paths live on main during the pilot: the candidate does not merge until the bar is met, so main keeps one path.
   - Valid variation that must pass: a handoff without `verified_inputs`, and an optional input absent.
   - Retirement: dispatch-time fit and the kept checks enter check retirement with the defect each prevents.
5. Question the fork does not ask. The ten injected context pages per skill (`invoke-contract.md:129`, 71 SKILL.md files) are delivery, not checks. Whether the pilot segment's skills need all ten is the "fewer boundaries" fog (X4), not this fork.

## Q2. What the skill reports at the end, and how results are accepted

Today the end report is the run log. `readLogFacts` (`skill-completion.ts:253`) reads outcome DONE, PARTIAL or FAILED and coverage complete or residue (`log-facts.ts:28,256-258`). Failure evidence is a FAILED outcome, residue coverage, a `HALT:` or `status: failed` match in the tool output (`:271`), or a failed verification gate (`:278-293`). With no failure evidence, verified progression commits the declared outputs (`:302-307`, `processVerifiedSkillCompletion` :879-919). Skill gates are declared in `<skill>/verification-gates.json` (5 skills have one; `write-satellite-content` and `arch-plan-satellite-network` do not) and run by `runVerificationGates`; a failed gate records a pending verification gate that advance refuses until fixed or accepted (`advance-phase.ts:605-610`).

1. Pick. Keep the run log as the one end report. It must hold the outcome, the produced outputs (already checked by verified progression), and on failure a code with the file and field. It does not list what the skill used: no reader consumes that list, and the pilot ledger gets the file behind each block from the failure itself (file-shapes 2a).
   - Acceptance is by results: each produced output exists, and each machine-read output parses with its writer's loader. Script writers already parse before writing (file-shapes 1.1).
   - Agent writer's check (file-shapes 1.4, `chrome.json`): the writing skill declares the check once, as a script gate in its own `verification-gates.json` for the phase that writes the file. The script loads the file through the reader's loader and exits non-zero with the loader's code, file and field. Completion runs it through `runVerificationGates`, so acceptance does not depend on the agent saying it ran. The subroutine also runs the same command before it finishes, so the agent can fix the file in its own session.
   - Cost: one new gate file for `write-satellite-content` and one small script per agent-written machine file; the parse runs twice when the agent ran it first.
2. Rejected.
   - The agent reports that it ran the check, and completion trusts the log line: a false completion claim is one of the pilot's six outcome cases, and agents rate their own work too kindly.
   - Only the reader catches it later (content-verify's `chrome_copy_invalid`): the defect surfaces one phase late and costs a repair round with a different owner. That finding stays for content problems; the parse moves to the writer's phase.
   - A "used inputs" list in every end report: declaration stock with no reader.
3. Evidence.
   - Code: lines above; gate file shape `arch-create-analytics-config/verification-gates.json` (script, phases, blocking, args, timeout).
   - Primary doc: Anthropic, "Harness design for long-running application development" (2026-03-24): agents grade their own work too generously; a separate check helps.
   - Primary doc: Claude Code hooks reference (docs.anthropic.com, read 2026-10-16): a PostToolUse hook runs after the tool and cannot undo it, so completion can only record a failure and refuse progression, which is what the gate does.
4. Pitfalls and what removes each.
   - Gate and loader drift apart: the gate script imports the writer's loader, so there is one parser.
   - The gate passes an empty file when items were expected: the loader's typed value plus file-shapes 1.6 reconciliation at the reader that needs items.
   - A valid variation the gate must accept: a chrome file that differs in optional fields or wording but parses.
   - Retirement: the gate is removed if the file stops being script-read or its writer becomes a script that parses before writing.
5. Question the fork does not ask. Whether PARTIAL with residue coverage counts as accepted in the pilot ledger, or as a block with its own cause word.

## Q3. When a step fails

Today a failed step (FAILED log, residue, `HALT:` or `status: failed` text, failed gate) gets failure evidence on its dispatch record (`skill-completion.ts:289-293`) and no progression. Advance already refuses a phase with a failed record "neither superseded nor accepted" (`advance-phase.ts:758-761`). On top of that, `HALT: MISSING_INPUT: [...]` text (`posttool-core.ts:277`) sets `pending_halt` (`skill-completion.ts:937-952`). That gate:
   - blocks every Skill call, for any skill, until a 30-minute TTL lapses (`gates.ts:17`, `hook-state-gates.ts:61-67`), including the skill that would gather the missing input;
   - blocks phase advance with no TTL (`advance-phase.ts:600`) until the field is removed by hand, since acceptance is unreachable: `buildTriageProblems` never creates a `halt:<skill>` problem (`residue-triage.ts:145-169`) and `residueDisposition` returns open for a missing problem (`:433-437`);
   - is cleared by nothing in production (`clearPendingHalt`, `hook-state-gates.ts:75`, no caller); "PROCEED" exists only in the refusal text (`pending-halt.ts:37`); `halt.md:164-180` documents a `halted_task` field no code reads.

1. Pick. One failure path, the failed dispatch record, and remove the `pending-halt` gate.
   - A failed step keeps its failure evidence, gets no progression, and blocks advance until a later dispatch supersedes it or the operator accepts it. This exists and has a working clear path.
   - Remove the `pending-halt` rule, its state field, the advance refusal at :600, the TTL key, and the `halted_task` and "until it clears" text in `halt.md`. `HALT:` text stays failure evidence (`:271`).
   - The orchestrator's response is set by the phase, not by the wording: in a gate phase with `repairs_with`, the existing repair round handles gate findings and keeps its budget; any other failure stops that phase and is reported to the operator with skill, code, file, field and log path. No automatic re-dispatch (file-shapes 1.7). A MISSING_INPUT halt still means "ask the operator", per `halt.md` steps.
   - Defect the gate was meant to prevent: a re-dispatch without the missing input. Admission already refuses a missing required input, and a re-dispatch with the same gap halts again and is recorded, with no damage.
   - Valid variation it must allow: dispatching another skill to gather the missing input, which the gate blocks today.
   - Cost: a few hundred lines and one doc section removed; a repeated halt costs one more run instead of a 30-minute block.
2. Rejected.
   - Keep the gate and add a clear path (clear when a handoff for the halted skill passes admission carrying every named input, scoped to that skill): it repairs a second gate that duplicates the failed-record gate, and presence of a key does not prove the value was not invented.
   - Keep the TTL: after 30 minutes the Skill lane opens with nothing gathered while advance stays blocked, two answers to one state.
   - Map each failure code to a recovery step now: foreclosed by file-shapes 1.7.
3. Evidence.
   - Code: lines above; repair owner `satellite-network-v2.md:44-48,106-108`; repair round replay `check-satellite-live-replay.ts:223-249`.
   - Practitioner: Joe Armstrong, "Programming Erlang" 2nd ed. p. 201 and erlang-questions 2010-08: a failing process cannot fix itself; another process detects the failure and decides. Here the failed step stops and the orchestrator or operator decides.
   - Primary doc: Temporal, "Non-retryable errors" and retry policies (docs.temporal.io, read 2026-10-16): mark failures where a retry is certain to fail as non-retryable and fail at once; a loader stop on the same bytes is such a failure.
   - Primary doc: Anthropic, "Building effective agents": agents "pause for human feedback at checkpoints or when encountering blockers".
4. Pitfalls and what removes each.
   - Repair budget: no numeric cap exists today (`prepare-briefs.ts:791-936` `nextRound` has no limit; `batch-lane.ts:294,420`; only the 45-minute round deadline, `parallel.md:118`). File-shapes 1.7 says the owner keeps "its one retry budget", which the code does not have. The pilot needs a stated cap or the ledger records rounds without one; this needs a decision, not invention.
   - Removing the gate hides halts: the run ledger records each halt as a failed dispatch with its code.
   - A loader stop worded as `HALT: MISSING_INPUT` still sets nothing once the gate is gone; until then, the loader code must not use that wording.
   - Retirement: the failed-record refusal is the one gate; it enters check retirement with its defect (advance past unfinished work).
5. Questions the fork does not ask.
   - Repair budget value for content-verify (see pitfall 1).
   - `pending-halt.ts:3` says priority 13 while `engine.ts:28` sets 12. Removed with the rule.
