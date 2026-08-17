# Seeded Issue

## User Intent Snapshot

An operator ran the composed framework-update command to pull upstream changes as one gated operation, expecting it to carry the whole update through on its own — including the fetch-and-merge step it composes. Instead the automated run stalled at the merge step: the composing command's mandated way of reaching the merge unit could not be satisfied, and the only way to make forward progress was for the operator to invoke the merge command directly by hand. The operator asked whether this was their own mistake or a defect in the framework. Investigation confirmed the latter: no operator action could have satisfied the mandated path, because the composing command orders a dispatch lane the target unit's registration makes structurally impossible.

## Observed Symptom

The composed update command's merge step documents exactly one way to reach the merge unit: draft a handoff and spawn the unit through the agent lane, with native inline invocation "rejected by design." When that lane is exercised, the handoff never validates. The deterministic handoff validator rejects it with a missing-deliverable error, because the merge unit declares no file or directory deliverable and is not registered with the one frontmatter posture that would exempt it from the deliverable requirement.

The merge unit is also flagged so the model may not invoke it inline as a fallback. With the mandated agent lane failing validation and the inline lane forbidden, the composition names no reachable automated path. The step can only be completed by the operator invoking the merge command directly — the one lane the composing command's own text disclaims. Nothing in the composing command acknowledges that the operator has silently become a required actor.

## Expected Behavior

A composing command that mandates a specific dispatch lane for a unit it composes must mandate a lane that unit's registration can actually satisfy. Either:

- the target unit is registered so the mandated lane validates and is permitted, and the composition truly runs on its own; or
- the composition acknowledges that the target is operator-invoked, pauses with an explicit instruction to run it, and resumes afterward.

What must never happen is a composition that mandates a lane its target cannot honor, forbids the only fallback, and leaves the operator to discover by failure that manual invocation is the sole path forward.

## Violated Intent

The composed-update command exists precisely to make a multi-unit update *one gated operation* rather than a sequence of hand-run commands. Its whole value proposition is that the operator runs one thing and the machinery composes the rest through a canonical dispatch lane. This defect voids that promise at the very first composed unit: the operator must still hand-run the merge, exactly the manual step the composition was meant to absorb, and must first hit a validation failure to learn that.

There is a second, sharper irony. The composed-update machinery's stated job includes reconciling *framework registration drift* — units whose frontmatter has fallen out of alignment with the current contract. Here the update machinery is itself blocked by registration drift on the unit it composes: the merge unit is missing the frontmatter posture its sibling reconciliation unit carries. The tool that repairs drift is stopped by drift of the same class.

## Why This Is Systemic

The root cause is a contract mismatch between a composing unit and a composed unit, encoded in their registrations rather than in any one run:

- The composing command hard-mandates the agent-plus-handoff lane and explicitly disclaims inline invocation. That mandate is fixed text, independent of any operator input.
- The handoff validator requires every deterministic handoff to declare a file or directory deliverable, and grants exactly one exemption: a target registered with a log-output posture and no canonical subroutine files. This is a general rule applied to every handoff, not a one-off.
- The merge unit produces a *transaction* — a merge commit — not a file or directory. It has no deliverable to declare. It is also not registered with the log-output posture, so the sole exemption cannot fire. By construction its handoff can never validate.
- The merge unit is additionally registered non-inline-invocable, so the model cannot route around the failed handoff.
- The net of these fixed registrations is that the only reachable execution path is direct operator invocation — a lane the composing command's text rejects. No run, no argument, no configuration changes this outcome.

This generalizes beyond the one command pair. Any orchestration unit that composes a transaction-producing or otherwise deliverable-free unit through the mandated handoff lane will inherit the same wall, unless the target is registered for the deliverable exemption or the composition is rewritten to hand that step to the operator. The framework has a whole class of admin units that produce commits, merges, or side effects rather than files; each is a candidate for this failure the moment something composes it.

The contrast with the sibling reconciliation unit is the decisive evidence. The composed-update command spawns that reconciliation unit through the *same* log-only handoff shape, and it works — because that unit is registered with the log-output posture and is not flagged non-inline. The merge unit is registered with neither the exemption posture nor an inline-permitted flag. Whichever way the framework intends the merge unit to be reached, its registration is inconsistent with the lane the composition mandates, while the sibling's registration is consistent. That is a registration-level defect, not a runtime accident.

## Broken Systemic Contract

The contract as documented: "the composed-update command pulls upstream changes as one gated operation; it reaches its composed merge unit through the canonical agent-plus-handoff lane; native inline invocation is rejected by design."

The contract as implemented: the merge unit's registration makes the canonical agent-plus-handoff lane un-validatable and the inline lane forbidden, so the composed operation cannot complete automatically and silently depends on the operator hand-running the merge command.

Beneath that sits the deeper broken invariant: **a composing unit's mandated dispatch lane for a target must be consistent with that target's invocation registration.** The handoff validator's deliverable requirement models only file- and directory-producing work plus a single log exemption; it has no category for transaction-producing units. A composition built on top of that gap mandates a lane the transaction unit can never satisfy, and the two contracts silently contradict.

## Scope Of The Problem

- The composed-update command's merge step, which mandates a dispatch lane its target cannot satisfy and forbids the only fallback.
- The merge unit's registration, which declares no deliverable, carries no deliverable-exemption posture, and is flagged non-inline — the three facts that jointly make it unreachable by the mandated lane.
- The handoff validator's deliverable requirement, whose sole exemption covers a log-output posture and has no category for transaction- or side-effect-producing units.
- Every present or future orchestration unit that composes a deliverable-free unit through the mandated handoff lane, which will hit the same wall.
- The operator experience: manual invocation is the actual required path, discovered only through a validation failure, acknowledged nowhere in the composition's text.

## Recommended Direction

Resolve the contradiction at the registration/contract level, not by hand-editing a handoff to fake a deliverable. There are two coherent directions; the evidence leans toward the second, but the choice belongs to the maintainers:

- **Direction A — make the merge unit genuinely auto-spawnable.** Register it the way its sibling reconciliation unit is registered: give it the log-output posture so the deliverable exemption fires, and clear the non-inline flag if agent-lane spawning requires it. The composition then truly runs on its own. This is only correct if the framework *intends* the merge to run unattended inside the composition.

- **Direction B — make the composition honest about an operator-invoked step.** The merge unit's current registration — non-inline-invocable and user-invocable, with no deliverable — is internally consistent with "the operator runs this directly." If that posture is intentional (a merge is a consequential, abortable transaction a human may want to gate), then the defect is in the composing command's text: it should stop claiming an agent-lane crossing, and instead pause with an explicit instruction for the operator to run the merge command and then resume. The composition stays gated and honest; it simply names the operator as the actor for that one step.

Independently of A vs B, close the underlying modeling gap: the handoff validator's deliverable requirement should recognize transaction- or side-effect-producing units as a first-class output category, so a unit whose product is a commit is not forced to either fake a file deliverable or borrow the log-output exemption. And audit every orchestration unit that composes a deliverable-free unit for the same mandated-lane contradiction; fixing one composition leaves the same wall standing wherever else the pattern appears.

## Acceptance Criteria

- Running the composed-update command against real upstream changes either completes the merge step without any manual command, or pauses with an explicit, documented instruction to run the merge command and then resumes — never stalls on a validation failure with no stated path forward.
- The merge unit's registration and the composing command's mandated dispatch lane are mutually consistent: the lane the composition mandates is a lane the target can actually be reached through.
- If Direction A is chosen, the merge unit's handoff validates through the same mechanism its sibling reconciliation unit already uses, and the composition needs no operator hand-off for the merge.
- If Direction B is chosen, the composing command's text no longer claims an agent-lane crossing for the merge; it names the operator-invoked step explicitly and resumes cleanly afterward.
- The handoff validator recognizes a transaction / side-effect output category, so a commit-producing unit is neither forced to declare a phantom file deliverable nor to borrow the log-output exemption.
- Other orchestration units composing deliverable-free units have been audited for the same contradiction, and none silently depends on undocumented manual invocation.

## Constraints And Exclusions

- Do not resolve this by hand-authoring a handoff with a fabricated `deliverable_path`/`deliverable_dir` to slip past the validator; that hides the contract gap instead of closing it.
- Do not weaken the handoff validator's deliverable requirement for units that genuinely produce files; the goal is to add a category for transaction output, not to drop the guard.
- Do not clear the merge unit's non-inline flag as an incidental side effect if Direction B is chosen; under B that flag is correct and load-bearing.
- Any specific project's blocked update run, and any local state hand-fixed to get past this once, are local remediation and out of scope.
- The separate meta-package manifest drift observed in the same session is a distinct local reconciliation, not part of this systemic issue.

## Sanitized Evidence Summary

During a real composed-update run, the operation stalled at its composed merge step. The composing command documents a single dispatch lane for reaching the merge unit — draft a handoff and spawn through the agent lane, with native inline invocation rejected by design. Exercising that lane produced a handoff that the deterministic validator rejected with a missing-deliverable error: the handoff carried a log path but no file or directory deliverable, and the target was not registered for the one exemption that waives the deliverable requirement.

Inspection of the target confirmed the cause is registration, not the run. The merge unit produces a merge commit — a transaction — and declares no deliverable. Its frontmatter carries no output-type posture, so the deliverable exemption cannot fire, and it is flagged non-inline-invocable, so the model cannot route around the failed handoff. With the mandated lane un-validatable and the fallback forbidden, the only reachable path was the operator invoking the merge command directly, using its user-invocable flag — the exact lane the composition's text disclaims.

The decisive comparison was the composition's other composed unit: its reconciliation step is spawned through the identical log-only handoff shape and validates cleanly, because that unit is registered with the log-output posture and is not flagged non-inline. Two units, spawned by the same command through the same handoff shape; one is registered so the mandated lane works, the other is not. The merge unit's registration is inconsistent with the lane the composition mandates, and the update machinery — whose own remit includes reconciling registration drift — was stopped by registration drift of that same class.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/admin-factory-update/SKILL.md
- .claude/skills/admin-fetchmerge/SKILL.md
- .claude/skills/admin-apply-framework-update/SKILL.md
- .claude/hooks/validation/validate-handoff-schema.ts

## Doc/Code Tensions

- The composed-update command's merge step mandates reaching the merge unit through the agent-plus-handoff lane and declares native inline invocation "rejected by design," while the merge unit's registration (no deliverable, no log-output exemption posture, non-inline flag set) makes that mandated lane un-validatable and the inline lane forbidden; the documented dispatch contract and the target's registration contradict (diverged).
- The handoff validator requires a file or directory deliverable unless a log-output exemption fires, and has no output category for transaction- or side-effect-producing units; a unit whose product is a merge commit cannot satisfy the contract as written (diverged).
- The composed-update command spawns its reconciliation unit through the same log-only handoff shape, and that unit is registered with the log-output posture and no non-inline flag, so its handoff validates; the merge unit spawned by the same command through the same shape is registered with neither, so its handoff fails — the two composed units are registered inconsistently against one composing contract (diverged).
- The merge unit's non-inline-invocable plus user-invocable posture is internally consistent with an operator-invoked transaction, which the composing command's agent-lane mandate does not acknowledge; the target's own registration and the composition's stated lane disagree about who invokes it (diverged).
