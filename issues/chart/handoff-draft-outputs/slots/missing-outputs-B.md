# Missing outputs: independent operator round B

This round settles how #108 reports missing output destinations, who supplies them, and the smallest complete repair. The validator's output requirements stay. The resolver must stop reporting RESOLVED when those destinations are missing. Findings were checked on main 42b90cbc0 on 2026-09-30. No A Findings or other slot files were read.

### Q1 · Should the resolver report missing output keys using one rule shared with the validator?

Today the resolver preserves existing or overlay outputs but does not count absent outputs as missing (`.claude/hooks/infrastructure/handoff-resolver.ts:623`, `:411`, `:196`, `:861`). The validator requires log_path, requires deliverable_dir for every posture except log, and requires deliverable_dir even for log-only skills when work.items is a nonempty array (`.claude/hooks/validation/validate-handoff-schema.ts:1301`, `:1266`). A local in-memory probe reproduced RESOLVED with no missing_fields for an artifact skill without outputs and for a log-only batch carrying only log_path. Both drafts failed output validation.

Research: operator-provided output-field lock, `issues/closed/skill-lane-rebuild/chart/forks/handoff-outputs.md:15`, and inspected live validator/resolver code, 2026-09-30. The rule already exists. Share that rule instead of creating a second interpretation.

- **1a (recommended):** report missing keys using a small shared requirement function consumed by resolver and validator. Extract only output requirements. Keep validator acceptance, existing diagnostics, envelope validation, path checks and batch capacity checks unchanged.
- **1b:** implement the same missing-key rules separately in the resolver. This changes fewer validator lines now, but leaves two implementations that can drift on log-only or batch handoffs.

Under either choice, the required keys are:

| Skill output-type | work.items | Required output keys |
|---|---|---|
| log | absent or empty array | outputs.log_path |
| log | nonempty array | outputs.log_path, outputs.deliverable_dir |
| Any other posture, including absent metadata | Any | outputs.log_path, outputs.deliverable_dir |

Use the registry's skill output-type, including alias resolution, rather than the input manifest or selected subroutine (`.claude/hooks/infrastructure/skill-registry.ts:253`, `:360`; `.claude/hooks/validation/validate-handoff-schema.ts:1305`). Match the existing missing-value checks. Do not change whitespace/path validation as part of this extraction.

Emit one missing_fields entry per absent required key, using the dotted keys above. Do not also emit a redundant missing outputs object entry. An empty output value counts as missing under the current validator. Keep missing paths unset and supplied valid values unchanged. Mark these as envelope requirements, for example with a new ResolverSource literal handoff_contract, rather than pretending they are required input-manifest fields (`.claude/hooks/types/contracts.ts:155`). Set verification_required to false because these destinations need not exist yet.

Missing outputs alone produce MISSING. Preserve the existing AMBIGUOUS-over-MISSING precedence when another field is ambiguous, while listing the missing outputs too (`.claude/hooks/infrastructure/handoff-resolver.ts:862`). The scope requires that missing outputs never produce RESOLVED, not that ambiguity information be discarded.

Pitfalls: a log-only batch still needs deliverable_dir. Shared requirements must preserve the validator's distinct artifact and batch error reasons, while the resolver deduplicates missing keys. Calling the full validator on an unfinished draft would also import input verification and unrelated checks into drafting.

### Q2 · Should missing-output next steps direct the orchestrator to supply destinations before asking the user?

Invoke-contract Step 5 owns writing outputs (`.claude/workflow/orchestrator/invoke-contract.md:89`). The resolver can preserve outputs from an existing handoff or overlay. Blueprint phases do not currently expose an outputs field: ParsedPhase exposes inputs and route, and normalizePhase copies those fields but no outputs (`.claude/hooks/infrastructure/phase-actor.ts:47`, `:279`). The blueprint schema likewise defines phase inputs and route (`.claude/schemas/blueprint.schema.yaml:58`). The resolver only transfers phase inputs into handoff.inputs (`.claude/hooks/infrastructure/handoff-resolver.ts:583`, `:622`). An input named output_path is not automatically handoff.outputs.

Research: operator-provided `handoff-drafting.md:84` and `invoke-contract.md:91`, plus the inspected phase type/parser/schema, 2026-09-30. “Explicit phase contract” is a permitted authority described in prose, but there is no current parsed phase.outputs mechanism to use here. This leaf should not add one.

- **2a (recommended):** add a provide_output next step for each missing key. Tell the orchestrator to supply an explicit destination through existing handoff or overlay data, following Step 5, then rerun drafting. Ask the user only if the available task or contract supplies no authorized destination. The resolver creates no path itself.
- **2b:** use the existing ask_user next-step kind for every missing output. This is smaller, but requests user input even when the orchestrator already has an explicit destination it can supply.

For 2a, each next step carries type: provide_output and field: outputs.log_path or outputs.deliverable_dir. Its message explains that the caller must supply the destination, that the destination need not exist yet, and that unresolved intent needs user input. No producer skill or guessed candidate is supplied. OrchestratorNextStep.type is already a string, so this needs no new enum or report format (`.claude/hooks/types/contracts.ts:191`). Describe this action in the existing drafting contract so an agent knows what to do with it.

Pitfalls: do not run another skill to produce the destination before dispatch, glob for an output that has not been written, infer a directory from the skill-name prefix, or create directories in the resolver. Supplied invalid paths must retain the existing nonzero CLI error behavior (`.claude/hooks/infrastructure/handoff-resolver.ts:924`, `:1014`). RESOLVED still does not certify inputs on disk or author verified_inputs (`.claude/workflow/orchestrator/handoff-drafting.md:34`, `:85`).

### Q3 · Should this leaf also fix the stale deliverable_path example?

The drafting guide tells callers to use the resolver report before writing the handoff (`.claude/workflow/orchestrator/input-resolution.md:57`). Its example then supplies outputs.deliverable_path (`:204`), which envelope validation explicitly rejects (`.claude/hooks/validation/validate-handoff-schema.ts:1251`). Leaving that example would send a caller into another output failure immediately after this fix.

Research: operator-provided #108 intake scope and inspected example/envelope validator, 2026-09-30. This is the same output contract and directly affects the documented caller path.

- **3a (recommended):** replace that example property with outputs.deliverable_dir and give it a directory value. Include only the necessary missing-output and next-step clarification in the existing drafting guide. Do not clean up unrelated documentation.
- **3b:** leave the example for a separate intake. This keeps the code repair narrower but preserves a known invalid output example beside the repaired flow.

Pitfalls: changing only the property name while retaining a file destination teaches the wrong contract. Do not restore deliverable_path support or expand this leaf into fixing other handoff example fields.

## Callers and compatibility

**F1:** Searching repository TS/JS/shell/Python code for handoff-resolver, ResolverReport and draft_handoff found no production report consumer outside the resolver itself. The scan scripts contain the canonical lane sentence, not a branch on ResolverReport.status. Agent-facing instructions are consumers: they already tell the orchestrator to resolve missing_fields before proceeding (`.claude/workflow/orchestrator/invoke-contract.md:46`; `.claude/workflow/orchestrator/input-resolution.md:63`). They need the new output next step explained, not a compatibility flag.

**F2:** Existing RESOLVED assertions will fail where fixture inputs resolve but outputs are absent. Examples are `.claude/hooks/tests/handoff-resolver.test.ts:204`, `:224`, `:240`, `:984` and `:1441`. Supply explicit valid fixture outputs where the intended behavior is a complete RESOLVED report. Preserve the input-resolution, fidelity and project-binding assertions. Do not weaken them to accept any status or make every test implicitly receive outputs, which would hide the defect.

**F3:** The caller audit also found the binding replay at `.claude/hooks/tests/phase-advance-replays.test.ts:1711`, which omits outputs and asserts RESOLVED at `:1716`. Repair that fixture in this leaf. The resolver call in validate-phase-sequence.test.ts tests an earlier invalid-selection exception (`:99`), so this output change does not require changing its expectation. Existing path-policy fixtures already supply both keys (`handoff-resolver.test.ts:80`). Mixed missing-input/output cases must continue to identify each field without depending on array order.

## Required done-criteria and cheapest proof

| Criterion | Cheapest meaningful proof |
|---|---|
| **T1:** Resolver and validator agree on required output keys, including the log-only batch exception. | Table-driven in-memory draft/validator cases for artifact and log posture, no outputs, empty outputs, each missing key separately, nonempty batch and empty work.items. Compare missing-key sets and output-validation failures. Reuse existing validator posture and batch fixtures at validate-handoff-schema.test.ts:3749 and :3777. |
| **T2:** Valid supplied outputs survive and only missing keys are reported. | Existing handoff plus partial overlay cases. Verify overlay precedence, unchanged supplied values, one missing entry/next step per key, no synthesized output values and no filesystem verification action for destinations. Include a destination that does not exist. |
| **T3:** Missing outputs cannot yield RESOLVED, while other drafting behavior stays. | Output-only case yields MISSING. Mixed ambiguous input/output case stays AMBIGUOUS with both arrays populated. Complete-output cases retain their existing input status. Existing invalid output-path tests retain their errors. |
| **T4:** The CLI exposes the fix through the real entry point. | One subprocess draft for a current registered artifact skill without outputs returns exit 0 and JSON with MISSING and both keys. Supplying explicit valid outputs removes those omissions. Existing malformed/path-invalid CLI cases remain nonzero with no report JSON. |
| **T5:** Existing callers and validator behavior remain valid. | Run the resolver, validator and phase-advance replay owner tests after repairing their explicit-output fixtures. Run required hooks typecheck, selftest/parity and contracts checks. Do not change validator acceptance or unrelated test assertions. |
| **T6:** The documented caller path uses the surviving output contract. | Inspect the targeted example after replacing deliverable_path with a directory-valued deliverable_dir. Read the next-step guidance for consistency with Step 5. No new documentation test framework is needed. |

The scope stays #108: missing-output requirements, the small shared rule if chosen, resolver report metadata/next steps, directly affected tests and the targeted drafting/example corrections. No blueprint outputs feature, retired fetchmerge restoration, updater admission change or provenance work belongs here. The read-only probes above establish today's mismatch, not completion of a fix.

Reply `1a 2a 3a`, or answer each question in plain text.

## Challenge check

A practitioner could reasonably choose 1b to minimize the initial diff or 2b to reuse an existing action kind. B recommends 1a because one requirement source removes future resolver/validator disagreement, and 2a because a missing output destination is a handoff-writing task before it is necessarily a user question. The important limitation is that this fix reports missing output authority. It does not guarantee the whole draft is dispatch-ready, and it does not invent a Blueprint phase output contract. No peer conclusions were consulted.
