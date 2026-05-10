# Position

The implementation phase is not execution-ready. `implementation/plan.md` is still the original placeholder scaffold, and the sibling planning brief says the issue was reset to `P-draft` after a major user scope correction. That means implementation planning can receive an independent Codex position, but it should not advance to execution until planning is re-synthesized against the corrected scope and the implementation brief is rewritten into a real contract.

The corrected implementation target is clear enough to judge: build a generated `write-pbn-drip-cadence` skill as a per-site quarterly ideation engine, not the earlier deterministic cross-site calendar engine. It should emit five per-site suggestion classes, write per-site `09-maintenance/drip-suggestions.json`, append a per-network audit log, and leave ledger mutation to a thin wrapper.

The implementation plan needs to close these gaps before it is actionable:

- Replace the placeholder `implementation/plan.md` with the inherited intent, concrete deliverables, ordered execution steps, regression checks, and rollout notes from the scope-corrected planning brief.
- Finish the planning phase first. The planning brief currently requires both consultant files to be redrafted against the new scope before re-synthesis.
- Add the series-required handoff file step: compose the `meta-create-skill` handoff JSON and write it to `.spec/orchestrator/handoffs/<id>.json` before spawning `meta-create-skill`.
- Treat the current workspace schemas as evidence: `ledger.schema.json` does not yet contain `drip_state` or `drip_last_run_ts`, and `pbn-network-config.schema.json` does not yet contain `drip_cadence` or approved-authority-pool conventions. Implementation must file or verify the Leaf 1 coordination ask before assuming those fields exist.
- Keep read/write ownership crisp: the generated engine writes only its per-site artifacts and audit log; `scripts/run-drip-cadence.ts` is the only component allowed to apply the proposed ledger patch, and only under an explicit `--apply`.
- Make LLM ideation testable without byte-for-byte determinism by using fixture providers or prompt-manipulation hooks for validation cases, while accepting that production output is best-effort reproducible through audit fields.

# Recommended Direction

Rewrite `implementation/plan.md` after planning synthesis with this execution structure:

1. Compose and write the `meta-create-skill` handoff JSON under `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json`.
2. Invoke `meta-create-skill` once with that handoff, capture the log in the implementation Review Addendum, and verify the generated folder shape.
3. Verify generated `SKILL.md` frontmatter: `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, and `allowed-tools: Read, Write, Bash`.
4. Direct-author only the companion files allowed by the series standard:
   - `data/cadence-defaults.json`
   - `data/cadence-defaults.sources.md`
   - `data/drip-suggestions.schema.json`
   - `data/approved-dilutor-pool.schema.json`
   - `data/approved-authority-pool.schema.json`
   - `scripts/run-drip-cadence.ts`
   - refinements to `kit/quickref.md`
5. File the five coordination asks against Leaves 1, 5, 9, 13, and 16. For any peer leaf already at `C-ready` or `D-merge`, add the explicit pending coordination note under its Review Addendum.
6. Add skill-local fixture coverage for the schema, validation invariants, state classifier, dry-run behavior, wrapper `--apply`, and audit logging.
7. Run the verification stack required by the series: skill-local tests first, then `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

I would keep the implementation conservative. Do not add calendar scheduling, replay, canonical JSON, voice-drift rotation, cross-site interlinking, live web discovery, or direct ledger mutation. Those were explicitly removed by the corrected planning brief.

# Risks

1. **Premature implementation while planning is back in `P-draft`.** The issue root and planning brief say the corrected planning positions still need to be redrafted. Implementing now risks building from an unsynthesized scope. Smallest fix: use this implementation position as input only, then synthesize planning before writing the implementation plan.

2. **Placeholder implementation brief.** `implementation/plan.md` has no executable details. Any implementer running from it would have to infer too much from planning. Smallest fix: rewrite the implementation brief into a full execution contract before moving toward `I-synth` or `I-ready`.

3. **Schema coordination mismatch.** Current foundation schemas do not yet expose the new drip fields and config blocks. Smallest fix: make the Leaf 1 coordination ask an explicit implementation step and verification gate.

4. **Wrapper overreach.** The wrapper is allowed to touch the ledger, but the engine is not. If that boundary blurs, the read-only guarantee collapses. Smallest fix: separate engine output validation from wrapper ledger-patch tests, and assert the engine never writes the ledger path.

5. **LLM validation flakiness.** The corrected brief permits LLM ideation, so tests cannot require exact production text. Smallest fix: test schemas, provenance fields, caps, banned domains, no sibling domains, no self-targets, and no self-replacement with controlled fixtures or mock ideation output.

6. **Approved pool source ambiguity.** The plan says v1 uses operator-curated pools, but the physical location convention is still a coordination ask. Smallest fix: block implementation readiness until the synthesized implementation plan names the expected input path and the preflight behavior when the pool is missing.

# Simpler Alternative

The simpler implementation alternative is to ship only the generated skill skeleton, schemas, cadence defaults, and dry-run mode first, without the wrapper applying ledger patches. The engine would still emit `drip-suggestions.json` and `drip-cadence.log.jsonl`; the operator or orchestrator would apply ledger updates later.

I do not recommend that as the default because the planning brief explicitly wants quarterly wrapper behavior and `drip_last_run_ts` updates. It is a reasonable fallback if the Leaf 1 schema coordination is not ready when implementation starts.

# Checklist

- [ ] Do not execute implementation from the current placeholder `implementation/plan.md`.
- [ ] Finish corrected planning synthesis before implementation synthesis.
- [ ] Rewrite `implementation/plan.md` with the inherited intent snapshot from the corrected planning brief.
- [ ] Add the `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` handoff-write step.
- [ ] Verify the handoff description is 40-80 words after final edits.
- [ ] Verify all handoff subroutines use recognized partitions.
- [ ] Verify removed prior-scope subroutines are absent: `finalize/update-ledger`, `mapping/suggest-voice-drift`, cross-site `mapping/suggest-interlinking`, `prep/build-calendar-grid`, `prep/load-interlink-history`, and `phases/replay`.
- [ ] Generate the skill through `meta-create-skill`; do not hand-author `SKILL.md` or subroutine files.
- [ ] Capture the meta-create log in the implementation Review Addendum.
- [ ] Direct-author the five `data/` companion files and `scripts/run-drip-cadence.ts`.
- [ ] Ensure `scripts/run-drip-cadence.ts` requires `--apply` before mutating ledger fields.
- [ ] Add preflight validation for missing approved-authority pool, approved-dilutor pool, banned-domain list, page inventory, ledger, and persona.
- [ ] Add post-suggest validation for all seven planning invariants.
- [ ] Build fixture coverage for every `(current_state, drip_state)` classifier branch.
- [ ] Build fixture coverage for sibling-domain rejection in outbound-authority suggestions.
- [ ] Build fixture coverage for internal-link self-target rejection.
- [ ] Build fixture coverage for dilutor self-replacement rejection.
- [ ] Build dry-run coverage proving stdout output with no file writes.
- [ ] Build wrapper coverage proving ledger patch application happens only with `--apply`.
- [ ] File or verify coordination asks for Leaves 1, 5, 9, 13, and 16.
- [ ] Run skill-local tests, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent implementation position is useful and mostly additive. I agree with its main execution concern: the hardest implementation problem is not the skill name or the artifact path, but how to make LLM-permitted ideation testable without pretending production output is byte-for-byte deterministic.

Where I agree:

1. **Implementation must not proceed from the current placeholder brief.** Claude treats the planning brief as the real contract because `implementation/plan.md` is still empty. That is a reasonable temporary read, but the durable fix is the one both positions imply: rewrite `implementation/plan.md` before any execution.

2. **The work should be sliced.** Claude's five-slice structure is a better execution shape than one large implementation pass. It makes the meta-create output, data/schema contracts, subroutine implementation, wrapper, docs, and coordination asks reviewable in smaller units.

3. **The LLM test seam needs an explicit decision before fixture work.** Claude's Pattern C recommendation is the strongest option: deterministic fixture replay for default smoke tests plus an opt-in live-LLM suite. That respects the corrected planning brief's "best-effort reproducibility" posture without turning CI into a dice roll.

4. **Leaf 1 coordination is a real blocker.** The current local foundation schemas do not expose the drip fields, `drip_cadence`, `09-maintenance/`, or approved-authority pool convention. Claude is right that this should be front-loaded and verified before the generated skill starts relying on those contracts.

5. **Wrapper tests need to prove `--apply` is the only ledger mutation path.** Claude's wrapper smoke tests are exactly the right guardrail for the read-only engine boundary.

Where I would modify Claude's implementation stance:

1. **Do not file cross-leaf asks before planning is re-synthesized.** Claude's Slice 1 says to file Leaf 1 first, before any skill code. I agree Leaf 1 is the first implementation dependency, but because the issue is still `P-draft` after a scope correction, the canonical ask list should be locked by corrected planning synthesis first. Otherwise implementation risks filing asks from a still-unsynthesized planning brief.

2. **The handoff JSON write step must be explicit.** Claude mentions locking the handoff but does not foreground the series-required `.spec/orchestrator/handoffs/<id>.json` file. The implementation plan should include it as a concrete artifact before invoking `meta-create-skill`.

3. **Do not hand-author or structurally rewrite subroutines after meta-create without routing through the standard.** Claude's Slice 4 says "Subroutines fill in the meta-skill scaffolding." That is directionally right, but the series standard says structural subroutine edits go through `meta-update-skill-subroutines`. The implementation brief should distinguish permitted post-generation enrichment from structural changes that require the meta-update channel.

4. **`scripts/verify-skill-shape.ts` should be optional unless it is scoped tightly.** Claude proposes authoring a verification script in Slice 2. I like the intent, but adding a new script is extra surface area. The smallest safe version is a skill-local or issue-local verification helper that only checks this handoff's invariants and does not become a new framework-wide contract unless the implementation synthesis explicitly wants that.

5. **"Leaf 1 lands before Slice 2" may be too rigid for consult workflow reality.** If Leaf 1 is not ready, the implementation plan should record `Status: Blocked` as Claude says. But if the generated skill can be scaffolded without executing schema-dependent tests, synthesis may allow meta-create to run while schema integration remains blocked. The hard blocker should be validation/test readiness, not necessarily folder scaffolding.

Net: merge Claude's five-slice execution plan into implementation synthesis, but place it after corrected planning synthesis, add the explicit handoff JSON artifact, keep post-generation edits within the meta-skill rules, and make Pattern C the preferred LLM test seam unless the peer consultant gives a stronger reason not to.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal is mostly convergence. I agree that synthesis should adopt several of Claude's additions outright: the explicit `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` handoff file, full `bun run framework:verify` as the slice exit gate, the expanded preflight input enumeration, Pattern C for LLM testability, the `09-` folder availability check, and the Windows/POSIX atomic-write stress test.

The remaining tightening points for synthesis are:

1. **Planning synthesis still has to come first.** Claude argues my "do not execute from the placeholder plan" framing is overcautious. I agree the implementation position is useful now, and that is why we wrote it. I do not agree that any implementation-side filing or execution should begin before the corrected planning phase is synthesized. The current planning brief explicitly says both consultant files must be redrafted against the scope-corrected brief before re-synthesis. The implementation plan should use Claude's slices, but only after that planning gate is satisfied.

2. **Leaf 1 should gate validation readiness, not necessarily scaffolding.** Claude defends blocking Slice 2 on Leaf 1 schema readiness. I would phrase the gate more precisely: Leaf 1 readiness blocks schema-dependent tests, wrapper ledger mutation, and implementation completion. It does not necessarily have to block writing the handoff JSON or running `meta-create-skill` if the generated scaffold can be verified without pretending the new foundation fields already exist. If synthesis wants a stricter block, record it explicitly as `Status: Blocked`; otherwise allow scaffold generation and mark validation/integration as blocked.

3. **Post-generation subroutine work must stay within the series standard.** Claude says subroutines "fill in the meta-skill scaffolding." That is fine for content enrichment that the series permits after meta-create, but structural changes still go through `meta-update-skill-subroutines`. Synthesis should state this boundary plainly so Slice 4 does not become a silent hand-authoring pass over generated subroutine structure.

4. **Helper scripts should be tightly scoped.** I accept `scripts/verify-skill-shape.ts` and `scripts/regenerate-fixture.ts` if they are scoped as implementation helpers for this skill/fixture. They should not become new framework-wide conventions, and they should not duplicate checks already covered by `skills:scan` or `framework:verify` except where this issue has leaf-specific invariants.

5. **The five-slice plan is the right execution shape after workflow gates clear.** Claude is right that my checklist mixed workflow gates with execution items. Synthesis should keep the gates in a Pre-Slice section, then adopt Claude's five slices as the execution contract.

Net after this extra round: no user decision is needed. The merged implementation plan should say: corrected planning synthesis first; then Pre-Slice gating; then Claude's five-slice sequence with the handoff file, Pattern C test seam, full verification stack, scoped helper scripts, Leaf 1 readiness handling, and strict meta-skill edit boundaries.

## Addendum Log

- 2026-05-09: Initial independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, local series skill-creation standard, current satellite-network schemas, and existing `write-pbn-content` patterns. Peer implementation file intentionally not read.
- 2026-05-09: Implementation rebuttal addendum written against Claude's independent implementation position only. Codex did not read or answer Claude's rebuttal addendum.
- 2026-05-09: Extra implementation rebuttal-of-rebuttal addendum written at explicit user request. It responds to Claude's rebuttal addendum and narrows the remaining synthesis wording around planning-first gating, Leaf 1 readiness, meta-skill edit boundaries, scoped helper scripts, and adopting the five-slice plan after workflow gates clear.
