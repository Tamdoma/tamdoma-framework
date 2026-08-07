# Position

Slot A (strategist), initial independent planning position. Written from `planning/plan.md`, the seed, and the live surfaces named below. `planning/b.md` was not read.

Interview scan:

- Scope — `asked` (batch 1, questions 1 and 4). Two materially different fixes were open (declare provenance in subroutine frontmatter vs derive it in the validator), as was the blast radius across the at-risk phase population. Operator locked derive-in-validator and fix-contract-then-audit-then-repair-only-what-breaks.
- Decision triggers — `asked` (batch 1, question 2). Whether staged dispatch of a multi-subroutine phase stays forbidden was open and gates the shape of the fix. Operator locked: rule 3 unchanged, no partial-execution encoding.
- Acceptance criteria — `asked` (batch 1, question 3). The seed's sixth criterion, read literally, forbade the shape this issue legalizes. Operator locked the reading: every required path input must trace to a real producer somewhere (earlier subroutine in the same phase, or an earlier phase).
- Non-goals — `no material fuzz`. The seed's `## Constraints And Exclusions` names five prohibitions concretely and each maps to a live surface: no advisory existence checks, no placeholder artifacts, no relaxation of `validate-orchestrator-work.ts` / `declared-output-window.ts`, no blueprint splitting, no merging with the two sibling issues.
- Risk/rollout posture — `asked` (batch 1, question 4). The 35-phase figure was an unverified estimate carried from the seed and the repair reach was undefined. Operator locked: re-derive the real number, assert it, repair only what the audit proves broken.

## What is actually broken

Three rules interlock. All three confirmed against the live validator this pass:

1. `enforceEntry` (`.claude/hooks/validation/validate-handoff-schema.ts:940-943`) — every required `type: path` or `source: deliverable` manifest entry must appear in `verified_inputs`.
2. `validatePathInput` (`.claude/hooks/validation/validate-handoff-schema.ts:730-745`) — a `type: path` value that is not on disk returns `Input path "<key>" references non-existent file: <value>` as an **error**. There is no warning branch for this condition anywhere in the file; the only `warnings.push` calls are at lines 902, 1255, 1266, 1376, and 1431, none of them this one.
3. Blueprint subroutine-count check (`.claude/hooks/validation/validate-handoff-schema.ts:238-245`) — `subroutines length mismatch` plus per-index equality, so a declared phase cannot be dispatched in pieces.

The mechanical root cause is narrower than "three rules conflict," and the seed did not name it. `resolveEffectiveInputManifest` (`.claude/hooks/validation/validate-handoff-schema.ts:1106-1126`) flattens every selected subroutine's `required`, `optional`, `variants`, and `one_of` arrays into one merged manifest. The subroutine that declared each entry, and its position in the declared order, are discarded at that line. Downstream, `manifestInputsToValidate` (`.claude/hooks/validation/validate-handoff-schema.ts:695-709`) and `validateManifestInput` (`.claude/hooks/validation/validate-handoff-schema.ts:812-821`) see one undifferentiated list. The validator therefore *cannot* distinguish an intra-phase forward reference from a cross-phase precondition, because by the time it checks, it no longer knows which subroutine asked for what.

The information is not missing from the framework — it is discarded on one side only. `validateSubroutineOutputParity` (`.claude/hooks/validation/validate-handoff-schema.ts:261-342`) already walks the selected subroutines **in declared order**, loads each one's `outputs_written`, substitutes `[placeholder]` segments from `h.inputs` via `substituteTemplateSegments`, rejects unresolved placeholders, normalizes with `normalizeDeclaredOutputPath`, classifies file-vs-directory shape via `declaredOutputShape`, and matches with `outputPathSatisfiesDeclaredPath` — tagging every candidate with its owning `subroutine` (line 303). Every primitive a provenance check needs already exists there.

## Grounded confirmation of the failing pair

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — required inputs `manifest_path`, `site_slug`, `deliverable_dir`; `outputs_written: [deliverable_dir]/findings.json` (`ownership: shared`); `outputs: findings_path`.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — required inputs `findings_path` (`type: path`, described as "Path to findings.json produced by spider-findings-ingest"), `site_slug`, `deliverable_dir`; `outputs_written: [deliverable_dir]` (directory, `ownership: shared`) and `[deliverable_dir]/remediation-plan.md`.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md:18-24` — phase `seo-analysis` declares exactly `validation/spider-findings-ingest` then `validation/spider-findings-triage`.

## Re-derived population

The seed's "35 phases across 5 blueprints" was an unverified estimate. I re-derived it this pass by parsing blueprint frontmatter across `.claude/workspaces/**/blueprints/*.md`: **13 blueprint files, 216 phases, 35 with two or more declared subroutines**, in exactly the five blueprints the seed named — `advertising-landing-page` (9), `technical-seo-audit` (1), `ecommerce-website` (8), `local-business-website` (9), `national-brand-website` (8). The figure reproduces. It is a population-at-risk count, not a defect count; which of the 35 chain a required path input is still unestablished and is what the audit deliverable must settle.

# Recommended Direction

Derive intra-phase provenance inside `validate-handoff-schema.ts` by reusing the declared-output machinery that already exists, and change nothing else. Concretely, four moves.

**A1 — Extract the declared-output collection loop into a shared helper.** Lift lines 266-310 of `validateSubroutineOutputParity` into `collectDeclaredSubroutineOutputs(h, entries): SubroutineOutputCandidate[]`, preserving each candidate's owning subroutine *and* its index in the declared order. Have both the existing parity check and the new provenance check consume it. This is a DRY extraction of a working primitive, not a parallel path, and it keeps placeholder-resolution and normalization semantics byte-identical between the two consumers.

**A2 — Preserve declaring-subroutine attribution through manifest resolution.** Give `resolveEffectiveInputManifest` an attributed form that tags each flattened entry with the index of the subroutine that declared it. `ManifestEntry` already flows intact from `manifestInputsToValidate` through `validateManifestInput` into `MANIFEST_VALUE_VALIDATORS.path`, so an added field rides that path with no signature churn and no second parallel structure to keep in sync.

**A3 — Make the existence check provenance-aware, and only that check.** In `validatePathInput`, when `fs.existsSync` is false, before returning the error, ask whether any declared-output candidate from a **strictly earlier** subroutine satisfies this exact path. If yes, the input is a verified forward reference and passes. If no, return today's error unchanged, byte for byte. Path security (`validatePathSecurity`) and the `workspace-artifact-root` branch run first and are untouched.

**A4 — Leave rules 1 and 3 alone.** `requiresVerification`, `enforceEntry`, and `verified_inputs` semantics do not change: the consumer still lists `findings_path`. What changes is what "verified" is allowed to mean for that key — verified-as-wired instead of verified-as-present. The blueprint subroutine-count check is untouched per the operator's answer to question 2.

**Why derived beats declared.** A frontmatter marker (`produced_upstream_in_phase: true`) would trust the author's assertion; the derived check *proves* the wiring by matching against what an earlier subroutine actually declares it writes. It catches a typo'd or drifted path that a declared flag would wave straight through — which matters because the failure mode the constraints care most about is a consumer reading an artifact nobody wrote. It also needs no frontmatter migration across the 35 at-risk phases, no change to `skill-shape-contract.md`, and no change to `subroutine-registry.ts`.

**Documentation repair.** `.claude/workflow/orchestrator/handoff-schema.md:164` lists "Input path references non-existent file" under `## Warnings` as a non-blocking forward-reference diagnostic. That is false today and will still be false after this fix — the condition remains an error for cross-phase inputs. Rewrite the row to state the real severity and the real exemption: blocking, except where an earlier subroutine of the same handoff declares it writes that exact path.

# Risks

Severity-ordered. The first two are concrete traps present in the confirmed failing case itself, not hypotheticals.

**R1 (highest) — Directory-shaped declared outputs will silently swallow the whole check if shape is not constrained.** `spider-findings-triage.md` declares `outputs_written: "[deliverable_dir]"` — a *directory* covering the exact directory `findings.json` lives in. If the provenance match allows a directory-shaped candidate to satisfy any descendant path, then every input under `deliverable_dir` is waved through, and the existence guarantee evaporates for a large surface. Worse, triage's own directory output would "produce" triage's own input, which is a self-satisfying loop in the very pair this issue exists to fix. *Smallest safe fix:* restrict intra-phase satisfaction to **exact normalized path equality against a file-shaped candidate** (`declaredOutputShape === 'file'`), and require the candidate's subroutine index to be **strictly less** than the consuming entry's. Both conditions, not either. *Verification:* a fixture where a directory-shaped `outputs_written` is the only candidate for a descendant input must still fail; a fixture where the consumer's own subroutine declares the output must still fail.

**R2 — `deliverable_dir` is itself a required `type: path` input with no intra-phase producer, so the fix alone may not make `seo-analysis` dispatchable.** Both subroutines require `deliverable_dir`. The earlier phases `seo-spider-preflight` and `seo-spider-crawl` declare no subroutines at all (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:9-17`), so whether that directory exists on disk at dispatch time is unestablished. If it does not, acceptance criterion 1 still fails after a correct fix, for a *different* reason. *Smallest safe fix:* establish `deliverable_dir` provenance before implementation planning closes — either it is created by an earlier phase, or it needs `path_class: workspace-artifact-root` treatment (which `validatePathInput:734-736` already exempts from the existence check), or it is a second defect that must be scoped in. *Verification:* dispatch `seo-analysis` against a clean tree with no `findings.json` and no pre-created deliverable directory, and read the actual validator output.

**R3 — The audit could quietly become the blueprint churn the constraints forbid.** Question 4's answer authorizes re-deriving the count and repairing what the audit proves broken. The line between "this subroutine's declared output path is wrong and I fixed it" and "I restructured the blueprint" is easy to cross under delivery pressure. *Smallest safe fix:* bound repair in the plan to subroutine `outputs_written` / input-key corrections that make an existing declared wiring truthful; any phase needing a structural change gets logged as a follow-up issue, not fixed here. *Verification:* the audit deliverable lists every phase it touched with the one-line reason, and no `phases:` block in any blueprint frontmatter is modified.

**R4 — Hook checksums and deployed-copy parity.** `.claude/hooks/checksums.json:212` pins `validation/validate-handoff-schema.ts`, and `hooks:parity` (`test-enforcement-parity.ts`) guards deployed copies. A change here that skips the checksum update fails verification late and confusingly. *Smallest safe fix:* make the checksum refresh an explicit ordered step in the implementation plan, not an afterthought. *Verification:* `bun run hooks:verify`.

**R5 — Widening the exemption past required inputs.** `requiresVerification` also covers `source: deliverable` entries and optional/variant path entries. Applying provenance to all of them at once broadens the change beyond the demonstrated need. *Smallest safe fix:* apply the provenance exemption at the `validatePathInput` layer, which is reached by whatever `manifestInputsToValidate` selects — and add a fixture asserting an *optional* path input with no producer still fails when supplied. *Verification:* targeted cases in `test-handoff-schema-verified-inputs.ts`.

**R6 — Contradicting the two sibling issues.** `unit-execution-mandate-overreach` and `output-declaration-unrepresentable` touch the same dispatch path and the same `outputs_written` vocabulary. *Smallest safe fix:* before implementation synthesis, read both sibling briefs and record any shared surface in `## Dependencies`. *Verification:* the implementation plan names each shared file and states the non-conflict.

# Simpler Alternative

Match on **output key identity** instead of path.

`spider-findings-ingest.md` declares `outputs: - key: findings_path`. `spider-findings-triage.md` declares required input `key: findings_path`. The names are already identical, and the framework's producer/consumer vocabulary already treats output keys as the binding surface (`.claude/hooks/validation/validate-producer-consumer-bindings.ts`, `ConsumerRoutingInputs`, `ProducerDeliverableBinding`). So the rule becomes: if an earlier subroutine in this handoff declares an `outputs` entry whose `key` equals this required input's `key`, skip the existence check.

This is materially simpler than the recommended direction: no placeholder substitution, no path normalization, no file-vs-directory shape question, and R1 disappears entirely because paths are never compared.

I do not recommend it as the primary path, for one reason: it proves the *name* matches, not that the producer writes the path the consumer will read. A subroutine whose `outputs.findings_path` points somewhere other than where the consumer's `findings_path` value points would pass. That is precisely the silent-empty-artifact failure mode the seed's `## Violated Intent` section is written about. It is, however, a legitimate fallback if the shape semantics in R1 prove harder to pin down than expected, and it is worth keeping on the table for slot B to weigh.

# Checklist

Planning-phase checklist. The execution-grade checklist belongs to `implementation/plan.md` after planning synthesis.

Settle before planning synthesis closes:

- [ ] Confirm the provenance match predicate: strictly-earlier subroutine index **and** exact normalized equality against a file-shaped declared output. Resolve whether any legitimate case needs directory-shaped satisfaction; if none is found, forbid it explicitly rather than leaving it undefined. (R1)
- [ ] Establish `deliverable_dir` provenance for `seo-analysis` by reading the earlier phases' actual behavior, and decide whether it is in scope for this issue or a separate defect. (R2)
- [ ] Record the re-derived population figure (13 blueprint files, 216 phases, 35 multi-subroutine) in `plan.md` as established fact, replacing the seed's unverified estimate.
- [ ] Decide the audit's output shape: a standing test, a one-time report, or both. Question 3's answer implies a standing test asserting every required path input traces to a real producer.
- [ ] Bound audit-driven repair to declaration corrections; state explicitly that blueprint `phases:` blocks are not edited. (R3)
- [ ] Read `unit-execution-mandate-overreach` and `output-declaration-unrepresentable` and record shared surfaces under `## Dependencies`. (R6)

Named surfaces the implementation phase will have to plan against:

- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` — `collectDeclaredSubroutineOutputs` extraction (from L266-310), attributed `resolveEffectiveInputManifest` (L1106-1126), provenance branch in `validatePathInput` (L730-745).
- [ ] `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` — intra-phase pass, cross-phase fail, directory-shaped candidate fail, self-producing fail, wrong-path fail, optional-input fail.
- [ ] `.claude/hooks/tests/test-producer-consumer-bindings.ts` and `.claude/hooks/validation/validate-producer-consumer-bindings.ts` — likely home for the blueprint-wide "every required path input traces to a producer" assertion; `scanLiveProducerConsumerBindings` and `parseBlueprintPhases` are the reuse candidates.
- [ ] `.claude/workflow/orchestrator/handoff-schema.md` — L164 warning row correction, `**Blocking errors:**` table, `### Input Verification (MANDATORY)`.
- [ ] `.claude/hooks/checksums.json` — refresh for every edited hook file. (R4)
- [ ] `.claude/docs/reference-index.md` — rows for every added or materially re-described file.

Preservation constraints that must survive into the implementation contract:

- [ ] `validate-orchestrator-work.ts` and `declared-output-window.ts` unmodified.
- [ ] `verified_inputs` remains mandatory for every entry `requiresVerification` selects; no key becomes optional.
- [ ] The blueprint subroutine-count check keeps exact-length and per-index equality.
- [ ] The existing `Input path "<key>" references non-existent file: <value>` error text and severity are unchanged for every input with no earlier intra-phase producer.
- [ ] No placeholder artifact is created by framework code, fixture setup, or documented convention.

## Rebuttal Addendum

Pending rebuttal round 1 from slot A.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07 — Initial independent planning position written after the position interview. Operator locked 1-A (derive provenance in the validator), 2-A (rule 3 unchanged, no partial-execution encoding), 3-A (criterion 6 means every required path input traces to a real producer), 4-A (re-derive the count, assert it, repair only what the audit proves broken). Population figure re-derived independently: 35 multi-subroutine phases across the 5 named blueprints, out of 216 phases in 13 blueprint files.
