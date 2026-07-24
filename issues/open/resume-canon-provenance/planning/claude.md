# Position

The five forks are operator-settled and I do not reopen them. Grounding against the live surfaces, however, turns up four places where the settled decisions are **underspecified against what the code actually does** — each one would be resolved wrong by a naive implementer, and two of them would silently weaken the resume gate. This position is about closing those four gaps, not relitigating the forks.

**1. Fork C's "teach the validator a version set" collides with a live test assertion and with an existing legacy short-circuit.**

The resume-state version check is a hard early return that fires *before* the generic legacy-compatibility branch (`validateFrontmatter`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`). That generic branch already exists for every other schema and it returns `{ errors: [] }` — meaning a legacy document is allowed through **with no field validation at all** (`validateFrontmatter`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`).

This matters because the resume gate's artifact predicate delegates its entire schema check to that validator (`predicateResumeStateArtifact`, `.claude/hooks/validation/freshness-predicates.ts`). So the tempting minimal implementation of Fork C — delete the resume-state early return and let `1.0.0` fall into the existing legacy lane — would make every parked `1.0.0` artifact skip digest-pattern, handoff-path-pattern, and nested-item validation entirely. The gate would still say `resume_state_artifact: ok` on an artifact it never checked. That is a strictly worse outcome than today and inverts the issue's own intent.

Fork C must therefore be implemented as an **accepted-version set that still runs the full field-validation body for every version in the set** — explicitly *not* by reusing the `isLegacy` short-circuit.

Separately, an existing regression test asserts the current error string verbatim: `_schema_version: must be "1.0.0"` (`blocks resume artifact with legacy schema version`, `.claude/hooks/tests/test-resume-state-contract.ts`). Fork C changes that message. The plan's verification workstream does not name this test as an update target; it must, or the implementation lands red.

**2. Fork B's "absent defaults to `true`" is not expressible as written, and the default has no runtime carrier.**

Nested item fields are **required by default** — the validator errors on a missing item field unless the schema sets `required: false` (`validateFrontmatter`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`). So the plan's deliverable wording ("boolean; absent/unclear defaults to `true`") only works if `touches_boundary` carries an explicit `required: false`. Implemented naively — as a plain boolean item field alongside `decision` and `authority` — every park that omits the flag hard-fails at write time, which is a park-time regression, not a fail-safe default.

Worse, under Fork D's settled prose-first lane there is no code that reads `touches_boundary`. So "absent means `true`" would be a convention with nothing to apply it: the default exists only in a runbook sentence that a future predicate author has to remember to re-implement.

I recommend encoding Fork B's fail-safe semantics as a **required** field instead. The parking skill must state `true` or `false` on every entry; "unclear" still resolves to `true` exactly as settled; and "absent" becomes unrepresentable rather than defaulted. This preserves the settled fail-safe direction while removing a default that nothing currently applies — and the validator enforces it for free, since required is already the default behavior.

**3. The plan's own Finding that the resume path is prose-only is wrong, and Fork D's "recorded check" has no named home because of it.**

The plan's `## Findings` states that resume behavior is orchestrator-followed prose while only schema shape is hook-enforced. Live, the resume path is enforced by a composed predicate chain of six named checks that blocks the canonical Agent dispatch lane (`evaluateResumeReadiness`, `.claude/hooks/validation/freshness-predicates.ts`). The runbook prose mirrors that chain rather than substituting for it (`## Resume After Compact`, `.claude/workflow/orchestrator/compact-boundary-resume.md`).

Two consequences. First: this is a correction the synthesis must fold into `plan.md`'s `## Doc/Code Tensions` — I am not editing the shared brief mid-position, to keep Codex's input identical to mine. Second, and more useful: Fork D's follow-up is now a *shaped* one-line addition to that predicate array rather than a vague "hook backing" aspiration, which strengthens the case that prose-first was the right call.

But it also exposes the open item the checklist left unresolved — *where* the re-grounding check gets recorded. The parked artifact is the wrong place: it is authored at park time by the parking skill, and rewriting it during resume would fight the freshness comparison between `prepared_at` and workspace `last_updated` (`predicatePreparedAtFresh`, `.claude/hooks/validation/freshness-predicates.ts`) and trip the skill's own `STALE_PRIOR_ARTIFACT` reconciliation (`### Step 1: Resolve Workspace State`, `.claude/skills/admin-create-resume-state/SKILL.md`).

My recommendation: **fold the re-grounding report into the operator-authorization step that already exists** — the runbook already requires presenting the recorded dispatch cue and waiting for explicit authorization before dispatch (`## Resume After Compact`, `.claude/workflow/orchestrator/compact-boundary-resume.md`). The orchestrator reports the re-grounding outcome there, in the one place a human is already contractually required to look before anything moves. Skipping it is visible because the operator sees no report before being asked to authorize. This costs zero new fields, zero new artifacts, and no second schema — and if the follow-up predicate is ever built, it attaches to the same gate.

**4. `evidence` is unspecified for the `judgment` case — the only case that matters.**

The seed defines evidence for `operator` (quote) and `framework` (doc path). It says nothing about what a `judgment` entry carries. That is inverted: `judgment` entries are the only ones the re-grounding step ever examines, and re-grounding needs a starting point — what the orchestrator inferred the decision *from*. A `judgment` entry whose evidence is blank gives the resuming session nothing to check against, so the re-grounding step degenerates into re-deriving the decision from scratch, which the intent snapshot explicitly excludes.

`evidence` should be required for all three authority values; for `judgment` it records the inference basis.

# Recommended Direction

Implement the settled forks with these four encodings:

- **Schema.** Add `decisions_register` with item fields `decision` (string, required), `authority` (enum `operator`/`framework`/`judgment`, required), `evidence` (string, required — inference basis for `judgment`), `touches_boundary` (boolean, required). Bump `version:` to `1.1.0`. The array itself is a new required top-level field; an empty list is the valid "no carried decisions" park.
- **Validator.** Replace the single-version equality check with an accepted-version set `{1.0.0, 1.1.0}` that **falls through to the full field-validation body**, never to the `isLegacy` short-circuit. Versions outside the set keep today's hard fail. Because `decisions_register` is required in `1.1.0` but absent in `1.0.0`, required-field enforcement has to be version-aware for that one field — the narrowest way to do this is to gate the `decisions_register` requirement on the accepted version rather than adding a general per-field version mechanism.
- **Parking skill.** Extend Step 3's required-frontmatter list with `decisions_register` and the classification obligation; extend Step 5's `## Verification Notes` to record the classification counts so the park log shows it happened.
- **Resume gate.** Add the re-grounding step to the runbook between reading `resume-state.md` and presenting the dispatch cue, scoped to `judgment` + `touches_boundary: true` entries, with the outcome reported at the existing operator-authorization step. Mirror in the startup Session Resume Protocol.

Land this issue **before** `resume-dispatch-semantics`. Fork E settled that the two sequence and that the further-along issue goes first; both are live at `P-draft` (`bun issues/.scripts/lifecycle.ts phase issue resume-dispatch-semantics`), so that tiebreak does not resolve and an engineering tiebreak applies. This issue is the one that *changes the versioning mechanism*. Once the accepted set exists, the sibling's `parked_handoff_role` bump is a one-line set extension plus a schema field. Reversed, the sibling ships a second single-version bump, and this issue then has to rewrite the mechanism and the test assertion string a second time.

# Risks

- **Silent gate weakening (highest).** Any Fork C implementation that routes `1.0.0` through the existing legacy branch turns `resume_state_artifact` into a check that passes without validating. This is the failure mode most likely to be introduced by an implementer optimizing for a small diff, and it is invisible in tests unless a case asserts that a `1.0.0` artifact with a malformed `next_phase_handoff_digest` still blocks. That assertion is the single most important new test in this issue.
- **Version-aware required-fields is a new mechanism.** The validator's `required_fields` list is flat and version-blind. Making `decisions_register` required only at `1.1.0` is the first per-version requirement in the file and risks growing into a general framework if written loosely. Keep it a named special case, sized like the existing resume-state special case.
- **Classification quality is unenforceable.** Nothing can verify that the parking skill tagged a decision honestly. An orchestrator that labels its own judgment as `framework` with a plausible doc path defeats the entire mechanism, and no hook can catch it. The mitigation is that `framework` entries carry a doc path the re-grounding step could spot-check — worth stating in the runbook so the escape hatch is at least narrow.
- **Empty-register normalization.** If parks routinely emit `decisions_register: []` because classification is effortful, the issue ships as pure ceremony. The park log's classification counts are the only signal that would surface this.
- **Index drift.** The reference-index row for the validator reads "strict resume-state versioning" (`.claude/docs/reference-index.md`), which is accurate today and becomes wrong on landing. It needs updating in the same change.

# Simpler Alternative

If the encoding recommendations above are judged to exceed the settled forks' letter, the smaller version is: keep `touches_boundary` optional with `required: false` and the default applied in runbook prose, and keep `evidence` optional. The rest of the recommendation is unaffected.

I do not recommend this. It preserves the plan's exact wording at the cost of two fields whose stated semantics no code applies, and it leaves the re-grounding step reading entries that may carry neither a boundary flag nor an inference basis — which is the state the issue exists to fix.

There is a genuinely smaller alternative worth naming honestly: **do not bump the schema at all.** Add `decisions_register` as an optional field within `1.0.0`. Existing parks validate untouched, no validator change, no test-assertion churn, no sibling sequencing pressure. It fails only on the `admin-schema-sync` contract, which requires an aggregate operator confirmation for content edits without a version bump (`### 2. Gate unbumped content changes (BLOCKING)`, `.claude/skills/admin-schema-sync/SKILL.md`) — so it is not free, and it makes the schema version stop describing the schema. Fork C already weighed and rejected this. I record it only because it is the cheapest path and someone will propose it.

# Checklist

- [ ] Schema
  - [ ] Add `decisions_register` to `required_fields` and to `fields` in `.claude/schemas/resume-state.schema.yaml`.
  - [ ] Item fields: `decision` (string), `authority` (enum, three values), `evidence` (string), `touches_boundary` (boolean) — all required.
  - [ ] Bump `version:` to `1.1.0`; confirm the `_schema_version` enum `values:` list carries both accepted versions.
- [ ] Validator
  - [ ] Replace the resume-state equality check with an accepted-set membership test that falls through to full field validation.
  - [ ] Confirm the `isLegacy` short-circuit is not reachable for any accepted resume-state version.
  - [ ] Gate the `decisions_register` required-field check on `1.1.0` as a named special case.
  - [ ] Preserve hard-fail for versions outside the set and for malformed `decisions_register` items.
- [ ] Parking skill
  - [ ] Add `decisions_register` to Step 3's required frontmatter list with the classification obligation.
  - [ ] Add classification counts to Step 5's `## Verification Notes`.
  - [ ] Confirm no new halt code is needed; classification failure is not a halt condition.
- [ ] Resume gate
  - [ ] Insert the re-grounding step into `## Resume After Compact` between the artifact read and the dispatch-cue presentation.
  - [ ] State that the re-grounding outcome is reported at the existing operator-authorization step.
  - [ ] Mirror into the startup Session Resume Protocol.
  - [ ] Leave the six-predicate chain unchanged; name the seventh predicate as the follow-up shape only.
- [ ] Verification
  - [ ] Update the `blocks resume artifact with legacy schema version` assertion string in `.claude/hooks/tests/test-resume-state-contract.ts`.
  - [ ] New: a `1.0.0` artifact with a malformed `next_phase_handoff_digest` still blocks — proves the accepted set did not disable field validation.
  - [ ] New: a `1.0.0` artifact with no `decisions_register` validates and resumes.
  - [ ] New: a `1.1.0` artifact with a bad `authority` value blocks with a `decisions_register[0].authority` message.
  - [ ] New: a `1.1.0` artifact missing `touches_boundary` blocks.
  - [ ] Seed-failure fixture in `.claude/skills/admin-create-resume-state/kit/fixtures/` following the existing fixture naming pattern.
  - [ ] `bun run hooks:verify` green.
- [ ] Preservation
  - [ ] All six existing resume predicates unchanged in behavior and in failure-message predicate names.
  - [ ] Digest, path, timestamp, and `proceed` verification untouched.
  - [ ] Parking skill halt codes unchanged.
  - [ ] `selected_extension_ids` recovery rule untouched.
- [ ] Docs
  - [ ] Update the `.claude/hooks/validation/validate-yaml-frontmatter.ts` row in `.claude/docs/reference-index.md` — "strict resume-state versioning" becomes wrong on landing.

## Rebuttal Addendum

Answering Codex's independent planning position. Three of its contributions I adopt outright, one of its factual premises is inverted against live code, two of its recommendations would breach constraints the brief treats as hard, and on one fork I withdraw my own recommendation in its favor.

**Adopted — a rejected re-grounding needs a stated consequence.** My position specified where the re-grounding outcome is reported but never said what a `rejected` verdict *does*. Codex's rule — a rejected judgment halts dependent dispatch until the recovered next action is repaired or the operator explicitly decides it — closes a real hole in my own recommendation, and it composes with the existing shape rather than adding to it: the runbook already gates dispatch on explicit operator authorization (`## Resume After Compact`, `.claude/workflow/orchestrator/compact-boundary-resume.md`), so "halt pending repair" is a refusal to request that authorization, not a new gate.

**Adopted — separate deterministic validation from scenario-level acceptance.** My checklist listed a seed-failure fixture proving "wrong placement is caught at resume." Codex is right that no static fixture can prove an orchestrator *semantically* rejects a bad judgment; the suite covers schema mapping, write/log reachability, freshness predicates, compact prompts, and spawn-lane dispatch blocking (`.claude/hooks/tests/test-resume-state-contract.ts` row, `.claude/docs/reference-index.md`). The acceptance criterion must split: deterministic = the register shape validates and the runbook language is present; scenario-level = the judgment call itself. This also corrects a `plan.md` acceptance criterion that currently overclaims automated coverage.

**Adopted — the anti-laundering clause.** Codex requires newly authored `1.1.0` artifacts to state that carried decisions must not hide in `open_items_register` or body prose. The brief's non-goal only says *legacy* prose decisions degrade to `judgment`; nothing forbids authoring new ones there. Without this clause `decisions_register` is opt-in and the laundering channel the issue exists to close stays open. It belongs in the parking skill's Step 3 obligation (`.claude/skills/admin-create-resume-state/SKILL.md`).

**Correction — the nested-field requiredness premise is inverted.** Codex states that the validator "skips absent nested item fields unless `required: true`". Live, it is the opposite: an item field errors as missing unless the schema sets `required: false` (`validateFrontmatter`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`). The consequence matters more than the wording — Codex's direction says "keep `touches_boundary` optional" without naming the annotation that makes it optional. Implemented against its stated premise (a plain boolean item field, no annotation), every park omitting the flag hard-fails at write time, converting the settled conservative default into a park-time regression.

**Conceded — `touches_boundary` stays optional; I withdraw my "required" recommendation.** Codex's normative argument is correct and beats mine: Fork B settled the wording "absent or unclear = `true`", and making the field required deletes the absent case rather than encoding it. That is narrowing an operator-settled contract, which is exactly what a consultant position must not do. The faithful encoding is `touches_boundary` with an explicit `required: false` plus identical absence-means-`true` language in both resume protocols. My underlying concern — that under the prose-first lane nothing *applies* the default — survives as a test obligation rather than a schema change: assert that a `1.1.0` entry omitting the field validates, and that both protocols name that entry as re-grounding-required.

**Disputed — "treat `1.0.0` as legacy" is the precise phrasing that produces the failure I flagged.** Codex's point 1 asks the implementation to "admit `1.0.0`, treat it as legacy judgment-bearing content, and fully validate `1.1.0`", and its direction says to "let `1.0.0` bypass `1.1.0` field requirements as an explicitly supported legacy shape, not as generic open-ended compatibility." The trailing clause has the right intent, but the vocabulary maps onto live code: `isLegacy` is a real branch in that file which returns `{ errors: [] }` before any field validation runs, and "legacy"/"bypass" is its exact vocabulary (`validateFrontmatter`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`). The asymmetry — `1.0.0` "legacy", `1.1.0` "fully validate" — is what an implementer optimizing for a small diff will encode, and the resume gate delegates its whole schema check to this function (`predicateResumeStateArtifact`, `.claude/hooks/validation/freshness-predicates.ts`). The instruction has to be stated in code terms, not intent terms: both accepted versions run the full field-validation body; only the `decisions_register` required-field check is version-gated. Codex's risk list names accidental legacy *rejection* but not accidental legacy *acceptance*, and the latter is the more damaging of the two.

**Disputed — "evaluate all legacy `1.0.0` carried decision content as boundary-touching judgment" is unexecutable and breaches a hard constraint.** Two problems. It is unexecutable because a `1.0.0` artifact has no enumerable decision list — that absence is the finding this issue starts from. Decision content can ride in `open_items_register[].description`, in `next_phase_dispatch_cue`, or in untyped body prose (`required_fields`, `.claude/schemas/resume-state.schema.yaml`), so "all carried decision content" has no bounded input set and the instruction can neither be followed nor audited. It also breaches a constraint: `operator_authorizations_carried_forward` is a required top-level field (`required_fields`, `.claude/schemas/resume-state.schema.yaml`) that the brief's own Findings already treat as implicitly operator-provenance. Blanket-classifying every `1.0.0` carried decision as `judgment` sweeps that field into re-grounding, which contradicts the intent snapshot's hard constraint that operator authority is never re-validated. The bounded replacement: on a `1.0.0` artifact, re-ground only the `next_phase_dispatch_cue` and the `open_items_register` entries the resuming session is about to act on — scoped to the next action, not to the whole artifact — with `operator_authorizations_carried_forward` and `last_green_verdicts` explicitly excluded.

**Refined — right recording surface, wrong step.** We converge on reporting rather than a new artifact, and Codex's reason (no post-resume artifact exists; rewriting the parked one is wrong) matches mine. Its named anchor is real: `startup.md` step 9, "Summarize the recovered state to the user before continuing" (`## Session Resume Protocol`, `.claude/workflow/orchestrator/startup.md`). But step 9 is the last step, and step 8 already presents resume options to the operator. A verdict delivered at step 9 arrives *after* the operator has been asked to choose, which defeats the purpose of reporting it. The re-grounding report must precede the choice: place it after step 4 (parked-handoff verification) and before step 8. In `compact-boundary-resume.md` the equivalent anchor is the dispatch-cue presentation that precedes the authorization gate. Same surface class, one step earlier.

**Index spot-check.** The rows for both files this issue edits are accurate today (`.claude/docs/reference-index.md`), and the `freshness-predicates.ts` row already describes "canonical spawn-lane dispatch blocking" — so the index, unlike the brief's `## Findings`, never claimed the resume path was prose-only. The drift to repair on landing remains the validator row's "strict resume-state versioning".

**Where this leaves synthesis.** The two positions agree on the register shape, on evidence being required for all three authority values with `judgment` carrying an inference basis, on reporting rather than a new artifact, and on landing this issue before `resume-dispatch-semantics`. The live forks for synthesis are: `touches_boundary` encoding (I concede to Codex — optional with an explicit `required: false`), the wording of the validator instruction (code terms, not "legacy"), and the scope of legacy `1.0.0` re-grounding (bounded to the next action, not the whole artifact).

## Addendum Log

- Scaffold created at issue import; grill pass ran in place of the initial position.
- Independent Claude planning position written against the post-grill brief; all five forks treated as settled and not reopened.
- Recorded for synthesis: the brief's `## Findings` claim that resume behavior is prose-only diverges from `evaluateResumeReadiness` in `.claude/hooks/validation/freshness-predicates.ts`, which hook-enforces a six-predicate resume chain. Not written into `plan.md` during this pass to keep Codex's input identical; synthesis should fold it into `## Doc/Code Tensions`.
- Planning rebuttal round 1 answered Codex's independent position; adopted its dispatch-halt consequence, test-class split, and anti-laundering clause, conceded the `touches_boundary` optional encoding, and disputed its legacy-validation wording and its blanket `1.0.0` re-grounding scope.
