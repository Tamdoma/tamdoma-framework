# Planning Brief: intra-phase-dependency

## User Intent Snapshot

An orchestrator reached the analysis phase of a shipped audit blueprint. The phase declares two subroutines in order: one that reads crawl exports and writes a normalized findings file, and one that reads that findings file and produces a remediation plan. That is an ordinary producer-then-consumer pair, and it is the shape the framework's own prep-unit-finalize model is built on. Every legal way to encode it as a handoff was refused, including the mechanism the framework offers for creating the missing file.

## Observed Symptom

The consumer subroutine declares the producer's output as a required `type: path` input.

Three validator rules then interlock:

1. A required `type: path` input must appear in `verified_inputs`. Omitting it is a blocking error.
2. Anything in `verified_inputs` must already exist on disk. A missing file is a blocking error, not a forward-reference warning.
3. A blueprint-mode handoff must carry exactly as many subroutines as the phase declares. Dispatching the producer alone is refused with a length mismatch.

The file cannot exist before the phase runs, because the phase is what creates it. So rules 1 and 2 cannot both be satisfied, and rule 3 forecloses the obvious workaround of splitting the phase into two dispatches.

The escape hatch is also closed. Pre-creating the file as the orchestrator is refused by the orchestrator-write guard, which admits a write only inside a declared-output window. The only mechanism that opens such a window is an Agent dispatch carrying a valid handoff — which is precisely what these rules are refusing. To write the file you need a dispatch; to dispatch you need the file.

The phase is undispatchable in blueprint mode by any encoding.

## Expected Behavior

A phase should be able to declare a producer and its consumer together, because that is the normal shape of staged work and the model the framework documents.

An input that a phase produces during its own execution should be expressible as a forward reference — verified as a well-formed declared path, not as an already-existing file. Verification should confirm the path is the one the producer will write, then confirm it exists afterwards.

Where a phase genuinely must be executed in stages, the framework should offer a supported way to do so rather than requiring the handoff to mirror the blueprint's subroutine count exactly.

## Violated Intent

`verified_inputs` exists so an orchestrator cannot assert an input it never checked, and the existence check is what gives that assertion force. The intent is sound: inputs that must be present before work starts should be proven present.

The violation is that the rule cannot distinguish an input that must pre-exist from one the phase itself creates. Both are `type: path` and required, so both are held to a precondition only the first can meet. The check is correct for cross-phase inputs and incoherent for intra-phase ones, and nothing in the contract lets a subroutine say which kind it declares.

The deeper harm is that the only remaining move is to fabricate the artifact. An orchestrator under delivery pressure will pre-create an empty findings file to clear the gate. That file then sits at the exact path the consumer reads. If the producer fails, errors, or is skipped, the consumer silently ingests an empty artifact and reports success on nothing — and the emptiness looks like a clean result rather than a missing one. A rule written to prevent unverified inputs would have manufactured an unverified input, and made the resulting failure silent instead of loud.

That the guard also blocks the orchestrator from creating the file is, in isolation, correct behaviour. Combined with the other three rules it means the framework refuses the work and refuses the workaround, leaving deviation as the only path forward. Two workers in this same run independently declined to write hook state to grant themselves permissions, which was right — but the framework should not be arranging situations where self-granting is the obvious next step.

## Why This Is Systemic

The conflict is structural, not a quirk of one subroutine pair:

- The producer-consumer chain is the framework's own documented execution model. Prep writes specs and batch assignments; batch subroutines read them; finalize reads batch output. Any of those expressed as required path inputs within one phase hits this identically.
- Three independently authored rules interlock to produce it. Each is defensible alone; nothing tests them together, and no rule references the others.
- The structural precondition is widespread: 39 phases across 6 shipped blueprints declare two or more subroutines. Whether each chains a required path input was not exhaustively established, but every one of them is subject to the exact-count rule that forecloses staged dispatch, so none can be split if it needs to be.
- `verified_inputs` has no vocabulary for provenance. A subroutine cannot declare "this input is produced upstream within this phase", so the validator cannot treat it differently even in principle.
- The escape hatch is circular by construction, not merely absent. The write authority needed to satisfy the precondition is granted only by the dispatch the precondition blocks.
- Failure surfaces at dispatch, after the phase is correctly resolved and scoped, so the work is fully planned before it is discovered to be unencodable.

Any blueprint phase that stages a producer before its consumer inherits this. It is a property of how the three rules compose, not of any one skill, blueprint, or project.

## Broken Systemic Contract

The contract as relied upon: "a blueprint phase may declare an ordered sequence of subroutines, including ones that consume what earlier subroutines produce."

The contract as implemented: "a blueprint phase may declare such a sequence, but no handoff can express it — the consumer's input must exist before the producer runs, the phase cannot be split, and the orchestrator may not create the file."

## Scope Of The Problem

Confirmed undispatchable: `technical-seo-audit` phase `seo-analysis`, declaring `validation/spider-findings-ingest` then `validation/spider-findings-triage`, where triage requires `findings_path` that ingest produces.

Structural precondition present in 39 phases across 6 blueprints (`advertising-landing-page`, `technical-seo-audit`, `ecommerce-website`, `local-business-website`, `national-brand-website`, `fixture-extension-proof`), each declaring two or more subroutines and each subject to the exact-count rule. An exhaustive count of which of those chain a required path input was attempted and not cleanly established; treat 39 as the population at risk, not as the confirmed defect count.

Scope of repair is defined by evidence, not enumerated up front: land the validator fix and the new coverage test, then repair exactly those phases the test proves broken. No proactive audit-and-fix sweep over all 39 phases, and no shipping a known-red test with the failures deferred to follow-up issues.

This is the third phase of the same four-phase blueprint to be blocked by a different contract. Two sibling issues cover the other two.

## Recommended Direction

Give `verified_inputs` a notion of provenance, so an input produced within the phase is verified as a declared forward reference rather than as an existing file.

Provenance is inferred, not declared. The validator already loads every selected subroutine's `outputs_written`; it walks the declared sequence and, for each required path input, checks whether an earlier subroutine in that same sequence declares it as an output, skipping the existence check when one does. No subroutine contract gains a new field and no contract file is edited. This is chosen over an explicit per-input marker (`provenance: in-phase` or similar) because the wiring data is already on disk and already loaded, so the fix is subtraction rather than new vocabulary; because a marker can be forgotten on rename and reproduce this exact bug; and because inference covers every at-risk phase without per-file edits. No hybrid marker-overrides-inference path is added.

The check that replaces existence is stronger than what it removes: it validates that the consumer is wired to a path some earlier subroutine actually writes, rather than that a file happens to be present.

Staged dispatch is out of scope. The blueprint-mode exact subroutine-count rule stays exactly as it is. Once provenance inference lands, the single-dispatch path is always encodable, which is the stated test of a fix, and the count rule then guards partial execution at no cost. Defining a supported way to express partial execution of a declared phase is separate feature work with its own resume, idempotency, and state questions, and does not belong in this issue.

The test of a fix is that a phase can declare a producer and its consumer together and be dispatched without pre-creating anything.

## Acceptance Criteria

- `technical-seo-audit` phase `seo-analysis` dispatches in blueprint mode with both declared subroutines and no pre-created `findings.json`.
- A required path input produced by an earlier subroutine in the same phase satisfies verification without existing beforehand.
- Cross-phase inputs that genuinely must pre-exist are still refused when absent; the existing guarantee is not weakened.
- The orchestrator-write guard is unchanged — the fix must not work by letting orchestrators write skill outputs.
- A test asserts that every shipped blueprint phase declaring two or more subroutines has at least one legal handoff encoding.
- A test asserts that no shipped phase requires an artifact that only that phase produces.

## Constraints And Exclusions

- Do not fix this by making `verified_inputs` existence checks advisory. That removes the guarantee for cross-phase inputs, which is where the rule earns its value.
- Do not fix it by pre-creating placeholder artifacts, in the framework or by convention. A placeholder at the consumer's read path converts a loud failure into a silent one.
- Do not fix it by relaxing the orchestrator-write guard. That guard behaved correctly here; it is the precondition that is wrong.
- Do not fix it by rewriting affected blueprints to split producer and consumer into separate phases. That hides the defect behind blueprint churn and leaves the contract unable to express a normal shape.
- Do not add a per-input provenance field to subroutine contracts, and do not change the blueprint-mode exact subroutine-count rule. Both were considered and rejected above.
- Do not sweep the 39 at-risk phases proactively, and do not defer test failures to follow-up issues. Repair exactly what the new coverage test proves broken, in this issue.
- Two sibling issues, `unit-execution-mandate-overreach` and `output-declaration-unrepresentable`, block other phases of this same blueprint through different contracts. All three produce the same pressure toward fabrication; plan them together, do not merge them. This issue is nevertheless cleared to plan, implement, and merge independently: it has its own root cause, its own surface, and its own acceptance test, and neither sibling is imported into this repository. If implementation finds an actual conflicting edit in `validate-handoff-schema.ts`, raise it then rather than holding the fix now.

## Sanitized Evidence Summary

An orchestrator ran a four-phase first-party audit blueprint against a live client site. The first two phases completed and produced real, verified evidence.

The third phase declares two subroutines: a normalization step that writes a findings artifact, and a triage step that reads it. The triage step declares that artifact as a required path input.

Four encodings were attempted and all were refused. Declaring the input as verified failed because the file does not yet exist. Declaring it unverified failed because required path inputs must be verified. Splitting the phase into two dispatches failed on an exact subroutine-count match against the blueprint. Pre-creating the artifact as the orchestrator failed on the orchestrator-write guard, whose authority window is opened only by the dispatch being blocked.

The orchestrator declined to edit hook state to grant itself the write, on the grounds that doing so would disable an enforcement mechanism rather than satisfy it — the same judgement two workers had independently made earlier in the run when each was blocked writing a declared output. Work continued only by falling back to direct mode, which is not subject to the blueprint phase-count rule.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index for the framework surface map
- `.claude/hooks/validation/validate-handoff-schema.ts` - carries all three interlocking rules: `validatePathInput` existence check, `requiresVerification` / `verified_inputs` listing requirement, and the blueprint subroutine-count match
- `.claude/hooks/validation/validate-orchestrator-work.ts` - orchestrator-write guard named in the seed as the closed escape hatch
- `.claude/hooks/pretool/declared-output-window.ts` - the only surface that grants orchestrator write authority, keyed on the effective input manifest
- `.claude/hooks/pretool/pretool-agent.ts` - opens the declared-output window only after handoff enforcement allows the Agent dispatch
- `.claude/workflow/orchestrator/handoff-schema.md` - documented `verified_inputs` contract and the warning-vs-error tables
- `.claude/workflow/orchestrator/parallel.md` - documented prep-unit-finalize staging model
- `.claude/workflow/patterns.md` - documented producer-consumer execution model
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` - producer contract declaring `findings_path` in `outputs_written`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` - consumer contract declaring `findings_path` as a required `type: path` input
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` - blueprint phase `seo-analysis` declaring both subroutines in order

## Doc/Code Tensions

Re-resolved against live surfaces during the import grounding pass; these verdicts supersede the seed report's unverified copies.

- The handoff validator requires every required `type: path` input to be listed in `verified_inputs` and requires listed inputs to exist on disk, while subroutine contracts legitimately declare inputs produced by an earlier subroutine of the same phase (diverged). Confirmed live: `validate-handoff-schema.ts:validatePathInput` returns `Input path "<key>" references non-existent file` from `fs.existsSync`, and the required-path listing error is raised in `validateVerifiedInputs`; `spider-findings-ingest.md` declares `findings_path` under `outputs_written` while `spider-findings-triage.md` declares the same key under `inputs.required` with `type: path`.
- Root cause located more precisely than the seed states: `validate-handoff-schema.ts:resolveEffectiveInputManifest` flat-concatenates every selected subroutine's `required` entries with no subtraction of keys an earlier subroutine's `outputs_written` produces. The merged manifest is therefore indistinguishable from a manifest of pure preconditions, which is why no downstream rule can tell the two provenances apart (diverged).
- `handoff-schema.md` documents a non-existent input path as a non-blocking forward-reference warning, while a required path input in `verified_inputs` blocks outright when absent (diverged). Confirmed live: `handoff-schema.md` lists `Input path references non-existent file | File may not exist yet (forward-reference)` in its warnings table and `Required type: path input not listed in verified_inputs` in its blocking-errors table.
- The blueprint-mode exact subroutine-count rule forecloses staged dispatch, while `patterns.md` and `parallel.md` present prep-unit-finalize staging as the framework's standard model for exactly this kind of chained work (diverged). Confirmed live: `validate-handoff-schema.ts` raises `subroutines length mismatch: blueprint phase declares <n>, handoff carries <m>`.
- The orchestrator-write guard admits writes only inside a declared-output window opened by `pretool-agent` on Agent dispatch, so the remedy for a blocked precondition is gated behind the dispatch that precondition blocks (diverged, circular). Confirmed live: `pretool-agent.ts:enforceAgentInvocation` calls `openDeclaredOutputAuthority` only after `runEnforcement` returns `allowed`.
- The orchestrator-write guard and the declared-output-window mechanism are each internally consistent and behaved correctly; they close the last exit rather than causing the deadlock (confirmed).
- Scope count diverges from the seed. The seed reports 35 multi-subroutine phases across 5 blueprints. A live enumeration of every `.claude/workspaces/*/blueprints/*.md` frontmatter finds 39 such phases across 6 blueprints; the seed's list omits `global/fixture-extension-proof` (1 phase). Treat 39/6 as the at-risk population (diverged).

## Addendum Log

- 2026-08-11: Imported from portable seed report `issues/open/intra-phase-dependency-undispatchable.md`; slug shortened to `intra-phase-dependency`. Grounding anchors re-resolved live; results recorded under `## Doc/Code Tensions`.
- 2026-08-11: Brief grill round 1 — operator locked inferred (not declared) provenance, evidence-defined repair scope, exact-count rule out of scope, and independent landing from the two sibling issues.
