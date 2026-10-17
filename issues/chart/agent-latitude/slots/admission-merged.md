# Admission, merged notes, 2026-10-16

Sources: [admission-A](admission-A.md), [admission-B](admission-B.md), [admission-C](admission-C.md). Tags name the slots whose notes hold the line.

## Q1. What is checked before a skill starts

Today one dispatch passes the Skill pretool hook (`pretool-skill.ts:216-400`), 11 enforcement rules (`enforcement/rules/`), and the 1,923-line handoff validator (`validate-handoff-schema.ts:1830-1907`), then ten injected context pages (A,B,C). The skill then checks its handoff again: `arch-plan-satellite-network/SKILL.md:58-63` Step 0 re-reads it and halts `MISSING_INPUT` itself, and `network-plan.ts` validates its config before any write. The same inputs are checked up to three times, while a wrong-shaped file from an earlier phase is checked by none of them (C).

Options:
- Keep before work, in both pilot arms (A,B,C): lease, pending reconcile, effort pin, host-version floor, resume and retired dispatch, DONE-log collision, output paths and the declared-output window, slot claim, checkpoint and user-phase gates, phase sequence, browser-path policy, operator invariants, the `deploy_action` pin (enum check `validate-handoff-schema.ts:972-975`, per-route declarations in the phase subroutines, test `validate-handoff-schema.test.ts:4302-4320`; B rebuttal F5), and the skill-side identity checks (`deploy-core.ts:2155-2172`, `setup-core.ts:622-625`). They guard state, a real target, an approval or the run itself, and cannot be checked later.
- Keep "the handoff parses" (A,B,C): envelope, skill match, route exists, log path, goal present and not blank with no heading or template rule (A,B).
- Keep dispatch-time fit (A,B): context build and page budget, which otherwise surface as a `context-delivery` hard break at completion (`skill-completion.ts:187-205`). C leaves the pages untouched.
- Remove `verified_inputs` and its completeness rule (`:1046`, `:1088` onward) (A,B,C). It is the orchestrator's claim that it checked; the real check is the existence read (`:868`) or the reader's load.
- Remove the manifest flatten and path-value provenance (`:408-440`, `:1319-1339`), including the silent `catch {}` at `:421-423` (A,B,C).
- Input checks, where the slots split (see Differences 1):
  - A: admission checks the outside inputs the dispatched procedure declares: present, typed, and for paths existing. Cheap, and a missing outside input stops before any write in every skill without auditing each skill's write order.
  - B: admission checks the receiving procedure's own argument contract (types, enums, one-of, action selectors) with no runtime union of subroutine inputs; existence and content move to the reader before the first write; manifest-definition integrity moves to repository verification.
  - C: admission checks only identity and that the handoff parses; presence, type and existence move into the skill (Step 0 and the script), with the rule that each pilot skill reads all inputs before its first write.
- A,B: `validateManifestInputs` returns on a missing manifest (`:1752`) and warns and skips on a load error (`:1764-1765`, `loadEffectiveManifest` `:1721-1728`). A required receiving contract that cannot load or run is a named ordinary failure (file-shapes 1.6; B rebuttal F6).
- B: remove the `pending-log-read` call-count block in the pilot (`enforcement/rules/pending-log-read.ts:6,15`, warns at 3 tool calls and blocks at 5 without a log read); completion evidence reaches the orchestrator directly.
- B: create output directories only after admission passes (`pretool-skill.ts:315`), so a refused dispatch leaves no side effect.
- B: prep derives paths from `network_id`, so admission or the receiver checks that `network_id`, the network root and the declared outputs agree.
- Pilot switch (A,B,C): the rule set is the git revision. The old-rules arm runs the pilot leaf's base commit and the new-rules arm runs its candidate head, from separate worktrees through the same lane, with fresh state and artifact roots per trial (B). No flag, skill list or environment variable. A boundary whose outcome case escapes is reverted in the candidate. A: the candidate merges only after the new-rules arm meets the bar. C adopts this over its earlier skill-list proposal.

Rejected (A,B,C): a named pilot skill list or environment flag (a second rule set that outlives the pilot); removing the whole validator (it also owns target, route and state protections) (B); making manifest checks warnings (C); generating manifests from frontmatter (C); a handoff-controlled bypass (B).

Evidence:
- Code, inspected 2026-10-16 at 9bc74b0bb (A) and 1f2201dea (C): lines above.
- Alexis King, "Parse, don't validate" (2019-11-05): check data once where it enters (A).
- Anthropic, "Building effective agents" (2024-12-19, read 2026-10-16): simplest solution first, ground truth from the environment at each step (A,B).
- Anthropic, "Demystifying evals for AI agents" (2026-01-09): code graders are brittle to valid variations; grade outcomes (A,B).

Pitfalls and what removes each:
- A removed check was the only guard for a real case: each removed check names the check that still catches its defect, and the outcome set's missing-outside-input case must still block, named and before any write (A,B,C).
- A skill writes before it reads a late input, so a partial write happens: every option needs outside inputs parsed before the first real change, so the leaf lists each pilot skill's first mutating operation and the outside inputs read before it, and a boundary that cannot show that order keeps its old check until it can (B,C; B rebuttal F1).
- Two validator paths on main during the pilot: the candidate merges only after the bar is met (A).
- Valid variations that must pass: a handoff without `verified_inputs`; an optional input omitted under its branch; a file produced earlier inside the route that is absent at dispatch (A,B,C).

Open questions: is any skill's first write before its last input read by design (C); which reader is the first mutating operation in each pilot route (B); do the pilot skills need all ten context pages, which is fog X4 (A).

## Q2. What the skill reports at the end, and how results are accepted

Today the run log is the end report. Completion reads outcome DONE, PARTIAL or FAILED and coverage (`log-facts.ts:28,256-258`, `skill-completion.ts:253`), treats a FAILED log, residue, `HALT:` or `status: failed` text (`:271`) or a failed gate (`:278-293`) as failure, and commits outputs through verified progression only without failure (`:302-307`) (A,B,C). All terminal paths reach `completeDispatch` (B E2). Script gates are declared in `<skill>/verification-gates.json` and run with `spawnSync`, an argument array, a timeout and no shell (`skill-completion.ts:1140,1411`); 5 skills have one, `write-satellite-content` does not (A,B).

Options:
- End report (A,B,C): the existing run log, no new report file or schema. It holds the outcome, the produced outputs, and on failure the code, file and field.
- What the skill used: not listed, since no reader consumes it (A); a short prose note of material inputs (B); the log's existing facts (C).
- Acceptance (A,B,C): a DONE is a claim. Accept when expected outputs exist, machine files parse with their writer's loader, expected identities reconcile (file-shapes 1.6), and the skill's gates pass.
- Agent writer's check, where the slots split (see Differences 2):
  - A,B: the writing skill declares one script gate in its own `verification-gates.json`, bound to the writing route (`routes: [prep]`, `blocking: true`, `type: script`). The script derives the expected site IDs from the validated inputs, not a glob (B), and loads each `chrome.json` through `parseChromeJson` (`_shared/libraries/chrome-copy.ts:108`) with the real section roots. The subroutine runs the same command before finishing (file-shapes 1.4), which grants no extra repair allowance (B rebuttal F2); completion runs it again on the saved bytes, so acceptance never rests on the agent's word. Cost: one small repeat parse.
  - C: completion spawns nothing new. The subroutine runs the parser CLI and logs a fixed success line; completion treats a missing line as an incomplete report; the next script reader's load is the gate that cannot be skipped. A terminal deliverable is checked by the orchestrator's acceptance step.

Rejected (A,B,C): trusting DONE or a claimed check result; a structured used/produced report schema (C); running the whole network verifier after prep, since finalized pages do not exist yet (B); a separate completion hook only for chrome (B).

Evidence:
- Code: lines above; gate shape `arch-create-analytics-config/verification-gates.json`; `check-voc-research.ts` with `save-research.md:12-15` is the existing write-time agent-writer check (C).
- Anthropic, "Harness design for long-running application development" (2026-03-24): agents grade their own work too kindly (A).
- Claude Code hooks reference (docs.anthropic.com, read 2026-10-16): PostToolUse runs after the tool and cannot undo it, so completion records a failure and refuses progression (A).

Pitfalls and what removes each:
- Gate and loader drift: the gate imports the writer's loader, one parser (A,B).
- An empty set passes: expected IDs come from the validated plan, not from the files found (B; file-shapes 1.6).
- A failed gate leaves a pending verification state: it clears through the existing scoped recheck (`recheck-completion.ts:122`, `verification-gate-failure.ts:28`) after a deliberate repair, without rerunning the writer (B).
- Valid variations: optional strapline, different copy, different JSON key order (B); PARTIAL with explicit residue (B).

Open questions: does the expected chrome set include every configured site or only affected sites on an update (B). Resolved: PARTIAL with residue is failure evidence and never progresses (`skill-completion.ts:253-258,302`); it is a completed attempt with unresolved work (B rebuttal F5).

## Q3. When a step fails

Today a failed step gets failure evidence on its dispatch record (`skill-completion.ts:289-293`) and no progression, and advance refuses a phase with a failed record "neither superseded nor accepted" (`advance-phase.ts:758-761`) (A). Completion schedules no generic recovery (C); the existing continuation and findings-driven repair lanes do re-run work (`parallel.md:118-119`) (B rebuttal F4). Separately, the exact text `HALT: MISSING_INPUT: [...]` (`posttool-core.ts:277`) sets `pending_halt` (`skill-completion.ts:937-952`) (A,B,C). That gate:
- blocks every Skill call, for any skill, until a 30-minute TTL lapses (`gates.ts:17`, `hook-state-gates.ts:61-67`), including the re-dispatch that would gather or carry the missing input (A,B,C);
- blocks phase advance with no TTL (`advance-phase.ts:600`); acceptance is unreachable because `buildTriageProblems` never creates a `halt:<skill>` problem (`residue-triage.ts:145-169`) and a missing problem reads as open (`:433-437`) (A);
- has no production clear (`clearPendingHalt`, `hook-state-gates.ts:75`) (A,B,C); "PROCEED" exists only in the refusal text (`pending-halt.ts:37`) (A); `halt.md:164-180` documents a `halted_task` field no code reads (A,B).

Options:
- Ordinary failure (A,B,C): record FAILED with code, file and field; no phase advance; no automatic rerun, no producer rewind; never `HALT: MISSING_INPUT` wording. The orchestrator reads the code: a frozen pilot input stops the trial for setup repair, outside the round count (B,C); a phase with a repair owner (`repairs_with`) handles it inside its existing round and budget; otherwise the phase stops and the orchestrator reports skill, code, file, field and log path. C allowed the orchestrator to choose a re-dispatch as its ordinary judgment; B rejects that as automatic producer replay after a loader stop (B rebuttal F4).
- `pending-halt`, where the slots split (see Differences 3):
  - A: remove the gate (rule, state field, advance refusal at `:600`, TTL key, `halted_task` and "until it clears" text). The failed dispatch record already blocks advance and has a working clear (a later dispatch supersedes it, or the operator accepts it). A re-dispatch with the same gap halts again and is recorded, with no damage; admission already refuses a missing required input. Dispatching another skill to gather the input becomes possible.
  - B: keep it and add one explicit, scoped resolution command: it takes the halt's identity and the corrected handoff, validates the named inputs with the receiving contract, rechecks identity, target, approval and state, and clears only that still-matching halt. No PROCEED, TTL or plain new handoff clears it. B would delete gate and resolver together once checked step state proves it blocks unresolved input.
  - C: keep it; completion calls `clearPendingHalt` when the halted skill next completes with a non-failure outcome; the TTL stays as backstop; the analyzer explicitly excludes non-`MISSING_INPUT` codes from setting it.
- Repair budget (A; B accepts the sources show no cap, rebuttal F4): no numeric cap exists. `prepare-briefs.ts:791-936` `nextRound` has no limit, `batch-lane.ts:294,420` takes the round as free text, and the only bound is the 45-minute round deadline (`parallel.md:118`). File-shapes 1.7's "one retry budget" is not enforced. B: the leaf finds the owner or adds the smallest gate-scoped counter. C assumed the budget exists.

Rejected (A,B,C): replaying the writer on a loader stop (file-shapes 1.7); treating a parser failure as MISSING_INPUT; a separate retry allowance for loader stops beside `repairs_with`. A and B also reject TTL as a clear (time is not evidence the input appeared); B rejects PROCEED or any new handoff as a clear.

Evidence:
- Code: lines above; `satellite-network-v2.md:44-48,106-108`; `check-satellite-live-replay.ts:223-249` (A,B,C).
- Joe Armstrong, "Programming Erlang" 2nd ed. p. 201 and erlang-questions 2010-08: a failing process cannot fix itself; another process decides (A).
- Temporal, non-retryable errors and retry policies (docs.temporal.io, read 2026-10-16): a failure a retry cannot fix fails at once (A).
- Anthropic, "Building effective agents": pause for human feedback at blockers; bounded stopping conditions (A,B).

Pitfalls and what removes each:
- Loader stop routed into the ask-the-operator protocol (`halt.md` steps 2-5): the wording rule, plus either the gate's removal (A) or an analyzer exclusion (C).
- Retries compound across completion, loader and repair: one owner, one budget (A,B,C).
- A stale halt blocks unrelated work: removal (A), scoped resolution (B), clear on same-skill success (C).
- Removing the gate hides halts: the ledger records each halt as a failed dispatch with its code (A).

Open questions: the repair budget value for content-verify (A,B); should a second failure of the same step in one run escalate to the operator by rule (C, after pilot counts exist).

## Differences (after rebuttals)

1. Input checks at admission: settled on B's option (A,B,C). C moves to B: a fork start costs ten pages and an agent, so a 50 ms check of the receiving procedure's own declared inputs (presence, types, enums, action selectors) is worth keeping; it is one declaration per procedure, not a union across a route (C rebuttal). A drops path existence at admission: telling an outside input from one produced earlier in the route needs the step-checks 1a derivation, and existence does not prove content (C rebuttal, B rebuttal F1). Step-checks 1a (derived availability) and 3a (phase `dispatches:` list) are dropped: each extra dispatch is its own Skill call and passes the same admission (B notes Q1).
2. Agent writer's check: settled on the completion-run gate (A,B,C). C withdraws the log-line option: completion already spawns gate scripts (`skill-completion.ts:1451`) and re-running on saved bytes removes the claim instead of policing it.
3. `pending-halt`: settled on removal (A,B,C). B joins with required execution cases before deletion: a missing-input failure blocks completion and advance on every closing path, including gate and manifest phases, since the refusal at `advance-phase.ts:758-761` sits inside `if (!needsGate && !needsManifest)` (`:749`); a different skill's success cannot supersede the failed attempt; an input-gathering dispatch runs without erasing it. C: the gate's only working exit is the 30-minute TTL.
4. Repair budget: file-shapes 1.7 says "one retry budget", but no cap exists. B: the carried decision already says one retry, so the open part is where it is enforced. A: the operator accepted "keeps its budget" as a description of what exists; a cap added only in the new-rules revision would make repair rounds fall for the wrong reason.
5. What the end report says about inputs used: nothing (A), short prose (B), existing log facts (C). Minor; no reader needs a list.
6. B only: remove the `pending-log-read` call-count block in the pilot; create output directories after admission.
7. C's rebuttal "Missing questions" paragraph addresses the pilot round (labeling owner, baseline window, smallest gain), not this fork; recorded, not used here.
