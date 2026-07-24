# Position

The issue identifies the correct propagation failure: the parked artifact currently proves that a handoff is unchanged, but it does not prove that carried orchestrator judgments are still valid. The live schema has no first-class decision collection, while the two resume protocols only verify path, digest, freshness, and `user_confirmation.proceed: false`; therefore byte integrity can preserve a bad decision indefinitely. (`.claude/schemas/resume-state.schema.yaml`; `.claude/workflow/orchestrator/compact-boundary-resume.md`; `.claude/workflow/orchestrator/startup.md`)

The operator-settled shape is directionally sound: introduce `decisions_register`, classify authority at park time, and re-ground only boundary-touching `judgment` entries. This preserves operator authority and avoids turning startup into a complete reconstruction. The plan should proceed, but implementation planning must close three contract details that are still under-specified despite the five settled forks:

1. **Requiredness must be version-specific.** `decisions_register` cannot be globally added to `required_fields`, because a `1.0.0` artifact does not contain it. The validator currently rejects any resume-state version other than the schema's single current version before its general legacy compatibility branch; the implementation must explicitly admit `1.0.0`, treat it as legacy judgment-bearing content, and fully validate `1.1.0`. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter`; `.claude/schemas/resume-state.schema.yaml`)
2. **The conservative boundary default needs one canonical owner.** The schema validator currently skips absent nested item fields unless `required: true`; it does not apply defaults. `touches_boundary` should therefore remain optional in validation, and the park/resume prose must define absent or unclear as `true`. Making it schema-required would contradict the accepted conservative-default behavior. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, nested `item_fields` validation)
3. **“Recorded” needs an observable location.** Neither resume runbook currently writes a post-resume artifact; startup only requires a user-facing recovered-state summary. Under the settled prose-first constraint, the smallest coherent contract is to require that summary to list every re-grounded decision, the framework path consulted, and the resulting `confirmed` or `rejected` verdict before dispatch authorization is requested. That makes the check visible in the session record without introducing a new artifact or hook. (`.claude/workflow/orchestrator/startup.md`, Session Resume Protocol; `.claude/workflow/orchestrator/compact-boundary-resume.md`, Resume After Compact)

The planning brief should also distinguish executable validation from prose-contract verification. The existing resume-state test suite exercises schema mapping, write validation, freshness, prompt behavior, and dispatch blocking; it cannot execute an LLM runbook judgment as a deterministic runtime predicate. The failure fixture can validate the new data shape and assert the required runbook language, but “wrong placement is caught” remains a scenario-level acceptance check unless the issue expands into hook-backed enforcement, which the operator explicitly excluded. (`.claude/hooks/tests/test-resume-state-contract.ts`; `.claude/docs/reference-index.md`, resume-state contract test row)

# Recommended Direction

Keep the settled `1.1.0` design and implement it as a narrow, version-aware extension:

- Add optional `decisions_register` schema support whose `1.1.0` items require `decision`, `authority`, and `evidence`; keep `touches_boundary` optional so absence can mean conservative `true` at the prose/runtime interpretation layer.
- Special-case resume-state accepted versions as exactly `1.0.0` and `1.1.0`. Preserve fail-closed rejection for every other version. Let `1.0.0` bypass `1.1.0` field requirements as an explicitly supported legacy shape, not as generic open-ended compatibility.
- Require the parking skill to emit `1.1.0`, classify each explicit carried decision, provide authority-appropriate evidence, and state that decisions must not be hidden in `open_items_register` or body prose. The live parking skill currently writes only the `1.0.0` fields and is the correct authoring owner. (`.claude/skills/admin-create-resume-state/SKILL.md`, Step 3)
- Require both resume protocols to evaluate all legacy `1.0.0` carried decision content as boundary-touching judgment, and for `1.1.0` evaluate only entries whose authority is `judgment` and whose `touches_boundary` is true or absent.
- Record each required re-grounding in the recovered-state summary with decision, consulted framework path, and verdict. A rejected judgment must halt dependent dispatch until the recovered next action is repaired or the operator explicitly decides it.
- Sequence against `resume-dispatch-semantics` exactly as the brief says: the second issue rebases its schema version and tests rather than independently assuming `1.1.0` remains the next available version.

# Risks

- **False auditability:** saying “record the check” without naming the recovered-state summary would leave no testable prose contract and allow silent omission.
- **Accidental legacy rejection:** putting `decisions_register` in unconditional `required_fields` would invalidate `1.0.0`, defeating graceful degradation.
- **Accidental unsafe default:** marking `touches_boundary` optional without explicitly interpreting absence as true would let incomplete entries skip re-grounding.
- **Decision laundering remains possible:** if the parking contract permits decision-like content to remain in free prose or `open_items_register`, classification can be bypassed even though the new array exists.
- **Overclaimed automated coverage:** a static fixture cannot prove that an orchestrator semantically rejects a wrong judgment unless a runtime predicate is added; tests must state what is schema/static versus scenario/manual verification.
- **Sibling schema collision:** concurrent version edits can produce contradictory accepted-version sets and fixture assumptions.

# Simpler Alternative

Add only a blanket instruction to re-read framework docs on every resume. This avoids schema and validator changes, but it is inferior: it cannot distinguish operator authority from orchestrator judgment, adds friction to every resume, provides no structured evidence, and still gives tests no decision-level surface to inspect. The proposed register is the smallest design that addresses the provenance failure rather than merely reminding the orchestrator to be careful.

# Checklist

- [ ] Preserve the five operator-settled forks and the sibling sequencing rule.
- [ ] Define exact `1.0.0` versus `1.1.0` validation behavior before implementation.
- [ ] Keep `touches_boundary` optional in schema validation and define absent/unclear as true in both authoring and resume contracts.
- [ ] Require authority-appropriate evidence and prohibit hiding carried decisions outside `decisions_register` for newly authored `1.1.0` artifacts.
- [ ] Name the recovered-state summary as the recording surface, including decision, doc path, and verdict.
- [ ] Specify that rejected re-grounding blocks dependent dispatch pending repair or explicit operator resolution.
- [ ] Separate deterministic schema/static tests from scenario-level runbook acceptance.
- [ ] Verify `1.0.0` acceptance, `1.1.0` valid/invalid entries, unsupported-version rejection, and unchanged digest/freshness behavior.
- [ ] Re-check the reference-index rows for every edited indexed file after implementation.

## Rebuttal Addendum

Claude identifies two corrections that should be adopted outright.

First, accepted `1.0.0` resume artifacts must not enter the validator's generic legacy short-circuit. That branch returns success before required fields, patterns, and nested items are validated, while `predicateResumeStateArtifact` delegates schema validity to this validator. The accepted-version set must therefore keep both `1.0.0` and `1.1.0` in the full resume-state validation path, with only the `decisions_register` requirement gated by version. The additional regression proving that malformed `1.0.0` digest syntax still blocks is essential. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter`; `.claude/hooks/validation/freshness-predicates.ts`, `predicateResumeStateArtifact`)

Second, Claude is right that my independent position misread nested-field requiredness. In the live validator, nested item fields are required unless they explicitly set `required: false`; optional `touches_boundary` therefore needs that exact schema annotation. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, nested `item_fields` validation)

I do not adopt Claude's recommendation to make `touches_boundary` required, because that changes an operator-settled behavior rather than merely encoding it. The sharpened brief explicitly says “absent or unclear = `true`.” The faithful implementation is `required: false` plus identical runbook language that interprets absence as boundary-touching. Under the operator-selected prose-first lane, the orchestrator following that runbook is the intended semantic carrier; requiring the field would remove the accepted legacy/conservative case instead of implementing it. The synthesis should preserve optionality but add a targeted test that a `1.1.0` entry without the field validates and is described by both resume protocols as requiring re-grounding. (`.claude/workflow/orchestrator/compact-boundary-resume.md`, Resume After Compact; `.claude/workflow/orchestrator/startup.md`, Session Resume Protocol)

Claude's correction to the plan's enforcement description is also valid, with one qualification. The existing resume path is not wholly prose-only: `evaluateResumeReadiness` composes the artifact and parked-handoff predicates that block canonical dispatch. However, the new semantic act—reading framework evidence and judging whether a carried decision remains valid—will be prose-followed in this issue because hook enforcement was expressly excluded. The synthesized brief should replace the broad “resume behavior is prose” statement with that narrower split: integrity/readiness is predicate-enforced; provenance re-grounding is prose-enforced. (`.claude/hooks/validation/freshness-predicates.ts`, `evaluateResumeReadiness`; `.claude/workflow/orchestrator/compact-boundary-resume.md`, Refresh Stale Resume State)

We agree on the recording surface. Reporting each decision, consulted framework path, and verdict immediately before the existing operator-authorization request fits the current runbook and avoids rewriting the parked artifact. Claude's warning about mutating `resume-state.md` reinforces this choice. (`.claude/workflow/orchestrator/compact-boundary-resume.md`, Resume After Compact; `.claude/skills/admin-create-resume-state/SKILL.md`, Step 1)

We also agree that `evidence` must be required for every authority. For `judgment`, it should contain the inference basis—not necessarily the final canonical doc—so resume has a bounded starting point without pretending that prior reasoning is authority. Operator evidence remains a quote; framework evidence remains a doc path.

Finally, Claude's engineering tiebreak for sibling order is persuasive. Both issues are currently `P-draft`, so lifecycle phase does not choose a leader. Landing this issue first establishes the accepted-version mechanism that `resume-dispatch-semantics` can extend, avoiding two successive rewrites of strict single-version handling. This resolves sequencing operationally without merging issue scope. (`issues/.scripts/lifecycle.ts`, `phase` command results; `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter`)

The resulting merged direction should therefore adopt Claude's full-validation warning, predicate-enforcement correction, judgment-evidence rule, test additions, index update, and sibling tiebreak; retain Codex's optional `touches_boundary` encoding because it is the exact operator-settled contract; and use the pre-authorization recovered-state report as the audit surface.

## Addendum Log

- Scaffold created at issue import.
- Independent Codex planning position added from the sharpened planning brief and live resume-state surfaces.
- Planning rebuttal round 1 answered Claude's independent position; adopted the full-validation and enforcement corrections while preserving the settled absent-boundary default.
