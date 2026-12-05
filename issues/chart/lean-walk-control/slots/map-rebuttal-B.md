# Map rebuttal B: lean-walk-control

Slot B, 2026-12-05, main at 49106eb475. Read: `map-merged.md` only. No other seat's map was read.

Method: two read agents pulled code facts. I checked the lines my points depend on myself (`phase-actor.ts` `ParsedPhase`, `normalizePhase`, a grep of the 14 blueprint files, `advance-phase.ts` header and `decide`, `pretool-bash-lease.ts` main, `hook-state-tracking.ts` `skillDispatchExpired`, `hook-state-core.ts` lock constants, `posttool-core.ts` `evaluateVerificationDisposition`, a count of skill frontmatter). The agents used Read only, so this round added no ledger rows.

Nine points. B1 and B2 change picks. B4 withdraws part of my own K14a.

## B1 · W13 and the "Blueprint flags" fact line: `parallel_with` is used, the count of 0 is wrong

- Wrong: "`parallel_with` 0" and "Delete `parallel_with`/`cohort_tracker`/`computePhaseSlots` (0 uses)".
- Evidence: the blueprint key is `parallel-with` with a hyphen. `phase-actor.ts` `normalizePhase` maps `phase['parallel-with']` to the `parallel_with` field. Four live blueprints use it, each joining `development-component-build` to `development-data-extraction`: `website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and `landing-pages/blueprints/advertising-landing-page.md`. The template shows it too. A search for the underscore form finds nothing, which is where the 0 came from.
- Consequence if built as written: deleting `computePhaseSlots` breaks the build and extraction pair in all three website blueprints and the landing page. The second member's dispatch is refused by phase order, or the two run one after the other.
- What it becomes: a real fork. O1 decide keeps slots (a slot closes when every member's facts hold, my K15) and only the cohort tracker goes. O2 lean-website-blueprint rewrites the four pairs first, then the slot code goes. Pick O1 for this chart, because O2 puts another chart's merge in front of the single-writer leaf.

## B2 · W2: "declared outputs" has no source on the phase definition

- Wrong: W2 lists "phase definition, declared outputs present" as saved facts decide can read, and its next line removes dispatch records as inputs. Both cannot hold today. This also corrects my own K2a wording.
- Evidence: `phase-actor.ts` `ParsedPhase` has no output field, and no phase in the 14 blueprints carries `outputs`, `produces`, `deliverables` or `artifacts`. Output lists exist only in the per-dispatch handoff (`hook-state-tracking.ts` `buildDeclaredOutputAuthority`, `step-baseline.ts` `resolveStepOutputs`). `advance-phase.ts` reaches the handoff through `skill_dispatches` records (`viewFor`, and the file header: "Evidence is hook state, each admitted record's stored work identity first and the handoff file it names second ... no directory scan"). Today's plain-phase rule is not an output check at all. It is "a completed record opened after entry", refused with "this phase advances from its completion" (`decide`).
- Consequence if built as written: a plain phase whose skill was never dispatched has no output list, so it closes on the tuple alone. That is the option all four seats rejected. The other way out is reading dispatch records again.
- Dropped fork, where decide gets the output list:
  - O1 The admission hook writes the W6 binding with the handoff path and the output list. `declared-output-window.ts` `workIdentityFor` already computes `step_outputs` at admission. The advance entry passes this visit's bindings to decide. Rule: at least one binding for the phase's skill in this visit, and every listed output present and newer than entry.
  - O2 Add an outputs field to blueprint phases. Paths depend on project bindings, and it edits 14 blueprints owned by other charts.
  - O3 Scan the handoff folder at the advance.
- Pick O1. The binding is then the one hook-written fact decide reads, and it comes from the Skill admission hook, which already fails closed (`settings.json`, `onFailure: block`). The rule "decide never reads the event file or the record" stays as written.

## B3 · W2: "no worker of the phase still running (A,B,C)" is not in my map, and I disagree with it

- Wrong: my K2a reads no dispatch state. The tag should not include B.
- Evidence: a running record of the current phase never expires (`hook-state-tracking.ts` `skillDispatchExpired` returns false for the current slot). Its close comes from the SubagentStop hook, which W11 makes fail open. Today's recoveries are `recheck-completion.ts` and `reconcile-transcript-positions.ts` (`advance-phase.ts` `recordReplayHint`, `recordPositionHint`), and W4 deletes both.
- Consequence if built as written: one missed stop event leaves the advance refused with no legal recovery. That is the LESSONS 2026-10-29 class, and it contradicts the pitfall line "decide cannot import the event reader".
- Instead: the advance closes this visit's bindings, so P3 refuses a late worker's writes. That also covers D R1. Whether to advance while a worker still runs is the model's decision.

## B4 · W10: a new fact moves my pick from K14a to C's ticket

- Evidence: the check is a substring match on the command text (`pretool-bash-lease.ts` main, `/(select-mockup|approve-checkpoint)\.ts/`). A fork whose wrapper does not name the script passes it. P8 does not cover the gap: the command allow-list applies only to workers whose skill declares `worker_contract` (`worker-scope.ts` `declaringWorkerCandidates`), and 1 of 91 `context: fork` skills declares one.
- Consequence of my K14a as written: the carried case "a fork with otherwise valid decision evidence is denied" fails for a wrapper.
- With the ticket, name matching only grants. A wrapper gets no ticket and the script refuses.
- Two conditions the merge should carry:
  - The Bash hook has no `onFailure` today. That is safe here, because a crashed hook mints nothing and the approve is refused.
  - The ticket is single use and short lived. Binding it to one tool call needs `updatedInput` (merged G11).

## B5 · W5: dropped fork, a caller with no Claude ancestor, and how the tests get a second identity

- Missing: the operator's own shell, CI and a test runner have no Claude ancestor. When an agent runs verify, the ancestor is that agent's session. The case "second live session refused" needs a second identity at the real entry.
- Options:
  - O1 A caller with no Claude ancestor is admitted as the operator and the record says so (`closed_by: operator-shell`). Tests start the command under a fake parent process named like the host, so identity comes from the real process tree with no override.
  - O2 A caller with no ancestor is refused. The operator cannot repair a walk by hand.
  - O3 An environment override. A model can set it in its own Bash command.
- Pick O1. A fake parent yields a different identity, which is refused while the real owner lives, so it cannot be used to pass as the owner.
- Probe to add to G1: whether the Claude ancestor is visible from a sandboxed Bash call. If it is hidden, a second session looks like an operator shell under O1. Fallback then: the B4 ticket carries the owner identity from the hook.

## B6 · W12: order and failure rule are missing for promotion at the advance

- Evidence: a failed shared promotion blocks progression today (`posttool-core.ts` `evaluateVerificationDisposition`, `shared-promotion-failed`). The `advance-phase.ts` header says a bare advance "runs no route-bound verification gates and no shared promotion".
- Consequence if built as written with W7's crash order (record, then tuple): a promotion that fails after the tuple write leaves the next phase reading a shared path that is not there, and the record's sha256 can name the path before the move.
- Needed: promotion runs before the record append and is safe to repeat (`shared-promotion.ts` `promoteSharedDeliverableForHandoff` already returns `alreadyPromoted`). Its result is passed to decide like a gate result, and a failure refuses the advance. This is one more decide input that W2 does not list. Commits stay after the tuple write and only warn, as `advance-phase.ts` main does today.

## B7 · W16, C's order: fail closed must come after the binding, not before

- Applies if C's leaf 3 "N3 hardening" sets `onFailure: block` on the Read hook before the hook engine is cut.
- Evidence: the Read entry has timeout 3 (`settings.json`). `pretool-read.ts` takes the hook-state lock on two paths: `shouldEmitNotice` for a deliverables read, and `businessReadDecision` when a window has expired. The lock waits 5,000 ms (`hook-state-core.ts` `acquireLock`, `LOCK_TIMEOUT`).
- Consequence: a held lock times the hook out and every worker Read is blocked. The write path already fails closed with walk state in it, and it produced 111 `pretool-write-error` stops.
- Order: worker binding (W6) first, so the Read path is one file read with no lock. Then fail closed. W11 says "once their path is small" but no leaf order in W16 states it.

## B8 · Agreed facts: "`state-machine.json` has no other reader" holds for code only

- Evidence: three texts tell the model the file is the valid transition map: `.claude/workflow/orchestrator.md` (reference list, read at session start), `.claude/workflow/AREA.md`, `.claude/docs/troubleshooting.md`.
- Consequence: deleting the file alone leaves the session-start text pointing at a missing file. The three lines go in the same leaf.

## B9 · W14 and W15: advance refusals have no code today

- Evidence: `advance-phase.ts` `decide` returns `{ status: 'refused', message }` and the command exits 1. No code exists.
- Consequence: "allow/deny with code" cannot be compared for the advance on old code. The acceptance walk asserts exit status there. The new decide must add codes in the single-writer leaf, because the pitfall remover "one passing recovery per refusal code" and the class-table check both need them.

## Checked, no disagreement

W1, W3, W4, W6, W7, W8, W9, W11, the other fact lines, evidence and fog. My arXiv line was checked again today: the page shows id 2609.00006 and "Submitted on 15 Jul 2026" together, one version.
