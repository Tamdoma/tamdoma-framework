# Implementation Brief: intra-phase-dependency

## Inherited Intent Snapshot

Requested change: Make a blueprint phase able to declare a producer subroutine and its consumer together and be dispatched without pre-creating the intermediate artifact.

Execution outcome sought: Handoff validation gains a notion of intra-phase provenance, inferred from data already on disk, so a required `type: path` input produced by a strictly earlier subroutine of the same phase is verified as a declared forward reference rather than as an already-existing file, with the cross-phase precondition guarantee left intact.

Why this implementation matters now: `technical-seo-audit` phase `seo-analysis` is undispatchable in blueprint mode by any encoding, and 39 multi-subroutine phases across 6 shipped blueprints sit on the same structural precondition. The only remaining move for a blocked orchestrator is to fabricate the artifact, which converts a loud failure into a silent one.

Constraints and exclusions: Do not make `verified_inputs` existence checks advisory. Do not pre-create placeholder artifacts in the framework or by convention. Do not relax the orchestrator-write guard. Do not rewrite affected blueprints to split producer and consumer into separate phases. Do not add a per-input provenance field to subroutine contracts. Do not change the blueprint-mode exact subroutine-count rule.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Decision trigger: A blueprint-mode handoff for `seo-analysis` carrying both declared subroutines validates clean with no `findings.json` on disk, and every other existence guarantee still fires.

Execution trigger: Combined synthesis complete; both slots converged on one architecture with no unresolved decision fork.

## Scope

One production file changes: `.claude/hooks/validation/validate-handoff-schema.ts`, which gains a pure provenance resolver and threads its result into the existence branch of manifest input validation. Two existing test files gain cases, and one of them loses a waiver. One orchestrator document's warning and error rows are corrected to match the shipped behavior.

## Non-Goals

Staged dispatch, a per-input provenance marker, any change to the exact subroutine-count rule, any change to orchestrator write authority, and any proactive sweep of the 39 at-risk phases beyond what the property suite proves broken.

## Inputs Reviewed

- `issues/open/intra-phase-dependency/planning/plan.md`
- `issues/open/intra-phase-dependency/planning/a.md` (position C1-C11, rebuttal round 1)
- `issues/open/intra-phase-dependency/planning/b.md` (position C1-C5, rebuttal round 1)

## Decisions

D1 — Add a pure provenance resolver in `validate-handoff-schema.ts`; do not change `resolveEffectiveInputManifest`'s return shape. Evidence: a-C1, b-C1. Consequence: `declared-output-window.ts` keeps consuming the flattened manifest unchanged, so orchestrator write authority is untouched by construction rather than by care.

D2 — The resolver walks the canonical subroutine entries by index. An input key is in-phase only when a strictly earlier entry declares a matching output, and the key is excluded outright when any entry at or before that producer also requires it. Evidence: a-C2, b-C1, b Risk 2, a rebuttal amendment to a-C1. Consequence: a consumer wired to a later producer still blocks, and a key that is a genuine precondition for an earlier subroutine is never excused by a later production of the same path.

D3 — Provenance is granted only by exact normalized equality against a **file-shaped** prior declaration. The directory branch of `outputPathSatisfiesDeclaredPath` never grants provenance. Evidence: a rebuttal disputing b Risk 1 and b-C3's "contains or equals"; `subroutine-registry.ts:outputPathSatisfiesDeclaredPath` treats a directory shape as prefix containment and `:declaredOutputShape` assigns that shape on a trailing slash alone. Consequence: a producer declaring a deliverable root cannot exempt every later required path beneath it. Containment answers "did the write land inside what was declared", which is the parity question; provenance asks "will this exact file be created", which containment does not answer.

D4 — Fail closed on every uncertainty. No skill-manifest fallback for provenance; `file-missing`, `absent`, and `frontmatter-unparseable` loader results contribute no candidate; an unresolved `[key]` after substitution contributes no candidate; a registry throw yields an empty set. Evidence: a-C7, b-C3 as strengthened in b's rebuttal, a Risk 3. Consequence: every failure mode of the resolver produces today's blocking behavior, never an exemption.

D5 — The exemption is existence-only. The `verified_inputs` listing requirement, the missing-value check, path security, and path-class validation all continue to apply to a matched key. Evidence: b-C2, a-C4 withdrawn in a's rebuttal; `validateVerifiedInputs.enforceEntry` and `validatePathInput` share no gate, so exempting existence alone clears the deadlock. Consequence: the handoff still records that the orchestrator checked the producer wiring.

D6 — No new blocking error. An unmatched absent required path keeps `Input path "<key>" references non-existent file`, extended with the earlier declared outputs that were considered. Evidence: a-C5 conceded to b-C3. Consequence: the guarantee is preserved by construction, and the diagnostic tells an operator why a match failed.

D7 — Untouched surfaces, stated as a fence rather than assumed: `validateDataLedPrResearchBuildHandoff`, `.claude/hooks/validation/validate-producer-consumer-bindings.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/pretool/declared-output-window.ts`, the exact subroutine-count rule, all subroutine contract frontmatter, and blueprint phase order. Evidence: a-C6, a-C8, b-C5.

D8 — The regression proof is the existing shipped-phase property suite with its waiver removed, not a new sweep. `SIBLING_BLOCKED_PHASES` maps `seo/technical-seo-audit:seo-analysis` to this issue and short-circuits before `dispatchHandoff`; the handoff builder must also stop falsifying the result, because `manifestValue` mints an independent `fixturePath` per input key and `fixturePath` calls `fs.mkdirSync` on it. Evidence: b-C4, adopted whole in a's rebuttal. Consequence: without the builder change the suite would pass whether or not the fix works.

D9 — Focused cases split by concern: ordered registry-backed provenance in `test-handoff-schema-subroutine-contracts.ts`, which already tests effective-manifest resolution; direct `verified_inputs` semantics in `test-handoff-schema-verified-inputs.ts`. Evidence: b's response to a-C10, a-C10. Consequence: no new test file and no `package.json` edit — both files are already in the `hooks:selftest` chain.

D10 — The last acceptance criterion is restated. Both slots agreed the shipped wording forbids the exact wiring this issue legalizes. Merged form: every required path input absent before dispatch is either matched to a strictly earlier selected subroutine's file-shaped resolved declared output or rejected, and every matched key remains listed in `verified_inputs`. Evidence: a-C9 diagnosis, b's counter-wording, D5. Consequence: one criterion carries both the provenance rule and the fabrication guard.

D11 — `.claude/workflow/orchestrator/handoff-schema.md` is corrected in this issue, over b's scope objection. Evidence: a-C11; the brief's `## Doc/Code Tensions` records the divergence as live, and the brief's "no contract file is edited" clause scopes subroutine contracts, which this document is not. Consequence: the shipped forward-reference row stops describing behavior the validator does not implement. Verification is artifact inspection, not `bun run docs:audit-drift` — that script is the reference-index drift self-test and does not read this table.

## Ground First

- [x] `.claude/hooks/validation/validate-handoff-schema.ts:validateSubroutineOutputParity` (snapshot lines 267-320) — the template to copy. It already loads each entry's `outputs_written`, substitutes templates, rejects unresolved `[key]`, and builds candidates carrying `subroutine`, `normalizedPath`, and `shape`. The resolver is this loop retaining the entry index and matched against input values instead of `h.outputs.deliverable_path`.
- [x] `.claude/hooks/validation/validate-handoff-schema.ts:validatePathInput` (snapshot line 735) — the sole existence call site; note that `validatePathSecurity` and the `workspace-artifact-root` branch run before it and must keep running.
- [x] `.claude/hooks/validation/validate-handoff-schema.ts:validateManifestInput`, `:validateInputsAgainstManifest`, `:manifestInputsToValidate`, `:activeVariantInputs` — the path the exemption threads through, and the definition of which entries are actually active for this handoff.
- [x] `.claude/hooks/validation/validate-handoff-schema.ts:validateVerifiedInputs` (snapshot line 882) — confirm the listing requirement is independent of existence, so D5 is grounded rather than assumed.
- [x] `.claude/hooks/validation/validate-handoff-schema.ts` main validator (snapshot lines 1490-1498) — `canonicalSubroutines` is already in scope where `loadEffectiveManifest`, `validateVerifiedInputs`, and `validateManifestInputs` are called; the resolver call belongs in that window.
- [x] `.claude/hooks/validation/validate-handoff-schema.ts:resolveEffectiveInputManifest` (snapshot line 1111) — the skill-manifest fallback on line 1121 that D4 forbids for provenance.
- [x] `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineOutputsWrittenResult`, `loadSubroutineInputs`, `substituteTemplateSegments`, `declaredOutputShape`, `normalizeDeclaredOutputPath`, `outputPathSatisfiesDeclaredPath`. Confirm the `SubroutineOutputsWrittenResult` status union and note that `outputPathSatisfiesDeclaredPath`'s directory branch is the one D3 excludes.
- [x] `.claude/hooks/pretool/declared-output-window.ts:openDeclaredOutputAuthority` — confirm what it takes from the effective manifest, so D1's no-change constraint is verified rather than believed.
- [x] `.claude/hooks/tests/test-blueprint-output-declarations.ts` — `SIBLING_BLOCKED_PHASES` (snapshot line 45), `fixturePath` (snapshot line 70), `manifestValue` (snapshot line 83), `populateInputs` (snapshot line 116), `dispatchHandoff` (snapshot line 177). The builder's shape decides how D8 lands.
- [x] `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` and `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` — match the existing fixture and harness conventions; do not invent a new test style.
- [x] `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` and `spider-findings-triage.md` — ingest declares `outputs_written: [deliverable_dir]/findings.json`; triage requires `findings_path` and also requires `deliverable_dir`, and declares `[deliverable_dir]` itself as an output. This pair is both the positive fixture and the D3 hazard.
- [x] `.claude/workflow/orchestrator/handoff-schema.md` (snapshot line 164) — the forward-reference warning row D11 corrects, plus the blocking-error table and the `verified_inputs` description.

Cited line numbers are snapshot-relative. Live reality wins; report any difference before editing.

## Execution Checklist

1. Provenance resolver.
   - [x] Add one function in `validate-handoff-schema.ts`, exported for test, taking the handoff plus the canonical subroutine entry list and returning `Set<string>` of in-phase input keys. Basis: D1. Verify: `bun run hooks:typecheck` exits zero.
   - [x] Walk entries by index. For entry *i*, take its own `loadSubroutineInputs` active required entries with `type: 'path'` and test each handoff value against candidates built from entries `0..i-1` only. Basis: D2. Verify: reversed-order fixture still blocks with the existence error.
   - [x] Build candidates with the `validateSubroutineOutputParity` sequence: `loadSubroutineOutputsWrittenResult` → `substituteTemplateSegments(declared.path, h.inputs)` → reject when `unresolvedTemplateKeys` is non-empty → `normalizeDeclaredOutputPath`. Write no new normalizer or comparator. Basis: D1, D4. Verify: unresolved-placeholder fixture grants no exemption.
   - [x] Grant a match only when `declaredOutputShape(declared.path)` is `'file'` and the normalized consumer value equals the normalized declared path. Never call the directory branch. Basis: D3. Verify: fixture whose earlier subroutine declares a trailing-slash directory containing the consumer value still blocks.
   - [x] Exclude a key entirely when any entry at index `<= producerIndex` also declares it as an active required path input. Basis: D2. Verify: fixture where both subroutines require the same key and the first declares it as output grants no exemption.
   - [x] Skip entries whose `loadSubroutineInputs` returns null; never substitute the skill manifest. Basis: D4. Verify: missing-subroutine-file fixture grants no exemption for skill-level path inputs.
   - [x] Return an empty set on any registry throw; do not catch or reinterpret loader diagnostics that `validateSubroutineOutputParity` already raises. Basis: D4. Verify: unparseable-frontmatter fixture blocks and still emits `subroutine-outputs-written-unparseable`.
   - [x] Evaluate provenance against the same active entries the validator validates, honoring `activeVariantInputs` activation. Basis: D2, D5. Verify: an inactive variant's path input receives no exemption.

2. Enforcement wiring.
   - [x] Call the resolver in the main validator where `canonicalSubroutines` is already in scope, between `loadEffectiveManifest` and `validateManifestInputs`. Basis: D1. Verify: `git --no-pager diff` shows no signature change to `resolveEffectiveInputManifest`.
   - [x] Thread the set into `validateManifestInputs` → `validateInputsAgainstManifest` → `validateManifestInput` so a matched key routes to a forward-path validation expression that runs `validatePathSecurity` and the `workspace-artifact-root` branch but not `fs.existsSync`. Basis: D5. Verify: a traversal value in an exempt input still blocks.
   - [x] Preserve the exported direct-call behavior of manifest validation for callers that pass only a manifest: absent provenance means an empty set, which is today's behavior exactly. Basis: D5. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-validate-handoff-schema-invariants.ts` passes unchanged.
   - [x] Leave `validateVerifiedInputs` untouched so a matched key must still be listed. Basis: D5. Verify: omitting `findings_path` from `verified_inputs` still raises `is not listed in verified_inputs`.
   - [x] Extend the unmatched-path message with the earlier declared outputs considered; add no new error branch. Basis: D6. Verify: unwired-consumer fixture blocks with the existing error text plus the candidate list.
   - [x] Touch none of the D7 surfaces. Basis: D7. Verify: `git --no-pager diff --stat` names none of them.

3. Focused validator tests.
   - [x] In `test-handoff-schema-subroutine-contracts.ts`, add: pass — `findings_path` equals ingest's resolved declared output, absent from disk, listed in `verified_inputs`; fail — producer and consumer order reversed; fail — consumer value differs from the resolved declaration; fail — earlier declaration is directory-shaped and merely contains the consumer value; fail — earlier declaration has an unresolved `[key]`; fail — subroutine manifest missing, so no skill-manifest fallback; fail — an unrelated external required path is absent. Basis: D2, D3, D4, D6. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
   - [x] Assert in the positive case that the forward target does not exist immediately before validation runs. Basis: D8. Verify: the assertion fails if a fixture materializes the path.
   - [x] In `test-handoff-schema-verified-inputs.ts`, add the D10 fabrication guard: a matched in-phase key omitted from `verified_inputs` is rejected. Basis: D5, D10. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`.
   - [x] Create no new test file and edit no `package.json` script. Basis: D9. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-verify-script-graph.ts` passes.

4. Remove the systemic waiver.
   - [x] Teach the handoff builder in `test-blueprint-output-declarations.ts` to wire a required path input from an earlier selected subroutine's resolved declared output when one matches, instead of minting an independent `fixturePath`, and to not create that target. Basis: D8. Verify: the SEO analysis handoff carries both subroutines and validates with `findings.json` absent.
   - [x] Delete the `seo/technical-seo-audit:seo-analysis` entry from `SIBLING_BLOCKED_PHASES`, and delete the map plus its short-circuit branch if no entries remain. Basis: D8. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts`.
   - [x] Keep the all-shipped-phase property assertion green. Repair exactly the phases it proves broken, enumerate them in the commit body, and repair no others. Basis: D8. Verify: the suite passes with the repair list stated.
   - [x] Do not defer any failure this suite reveals to a follow-up issue. Basis: operator scope lock. Verify: the suite is green at merge, not skipped.

5. Documentation.
   - [x] Correct the forward-reference warning row, the blocking-error table, and the `verified_inputs` description in `.claude/workflow/orchestrator/handoff-schema.md` to state the in-phase rule as shipped: an absent required path is a blocking error unless a strictly earlier selected subroutine declares that exact file-shaped output, and a matched key must still be listed in `verified_inputs`. Basis: D11. Verify: read the amended rows and confirm each matches the validator's behavior in the D3 fixture set; preserve every machine-parsed identifier, path, and error string byte-for-byte.
   - [x] Update the `## Doc/Code Tensions` rows in `issues/open/intra-phase-dependency/planning/plan.md` that this change resolves. Basis: D11. Verify: no tension row still describes a divergence the merged code has closed.

## Constraints

- No new field in the handoff schema and none in subroutine contract frontmatter.
- No change to the blueprint-mode exact subroutine-count rule; staged dispatch is separate feature work with its own resume, idempotency, and state questions.
- No change to `validate-orchestrator-work.ts`, `declared-output-window.ts`, or `pretool-agent.ts`.
- No change to `validate-producer-consumer-bindings.ts`: it models skill-level `produces[].consumers[]` deliverable bindings across skills, a different granularity from subroutine `outputs_written` inside one dispatch.
- No change to `validateDataLedPrResearchBuildHandoff`: its four checkpoint artifacts are produced by earlier phases, not in-phase.
- No new path-normalization or path-matching helper; reuse the `subroutine-registry` exports.
- No placeholder artifacts, no waiver list, no advisory downgrade of existence checks.
- No proactive edits to the 39 at-risk phases beyond what the property suite proves broken.
- Advisory quality standards for this change, as named execution constraints: keep the resolver's cyclomatic complexity at or under 10 and its body under 50 physical lines, splitting candidate-building from matching if either band is crossed; add zero unused exports, so the exported-for-test symbol must have a test consumer in the same commit; keep duplicate-line density on changed lines under 3% by reusing the `validateSubroutineOutputParity` primitives rather than copying its loop; and for `handoff-schema.md` preserve machine-parsed text, table shape, and error strings byte-for-byte except where D11 changes the stated contract.

## Verification

- `bun run hooks:typecheck`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-declared-output-window.ts`
- `bun run hooks:selftest`, then `bun run hooks:verify`
- `git --no-pager diff --stat` shows no D7 surface.
- Walk-through: build a blueprint-mode handoff for `technical-seo-audit` phase `seo-analysis` carrying `validation/spider-findings-ingest` then `validation/spider-findings-triage` in declared order, with `findings_path` set to the resolved value of ingest's `[deliverable_dir]/findings.json`, that key listed in `verified_inputs`, and no file at that path. Expected: valid, no errors. Then (a) remove `findings_path` from `verified_inputs` — expected: the unlisted-in-`verified_inputs` error; (b) restore it and change `findings_path` to a sibling filename — expected: the non-existent-file error naming the candidates considered; (c) restore it and delete `findings_path` from `inputs` entirely — expected: the ordinary missing-required-input error, unchanged.

## Acceptance Criteria

- `technical-seo-audit` phase `seo-analysis` dispatches in blueprint mode with both declared subroutines and no pre-created `findings.json`.
- A required path input produced by a strictly earlier subroutine in the same phase satisfies verification without existing beforehand.
- Cross-phase inputs that genuinely must pre-exist are still refused when absent; the existing guarantee is not weakened.
- The orchestrator-write guard is unchanged — the fix does not work by letting orchestrators write skill outputs.
- The shipped-blueprint property suite runs `seo/technical-seo-audit:seo-analysis` with no waiver, and its handoff builder does not materialize forward-produced targets.
- Every required path input absent before dispatch is either matched to a strictly earlier selected subroutine's file-shaped resolved declared output or rejected, and every matched key remains listed in `verified_inputs`.

## Done Means

All verification commands exit zero, the waiver is gone from `SIBLING_BLOCKED_PHASES`, the diff touches only `validate-handoff-schema.ts`, the three named test files, `handoff-schema.md`, and whatever phases the property suite proved broken, and the walk-through produces each stated expected result.

## Risks And Open Questions

- Ordering is inferred from the declared subroutine sequence, not from actual execution. If an executor ever runs a phase's subroutines out of declared order or conditionally skips one, the exemption is granted for a file that never gets written, and the consumer fails at read time rather than dispatch time — later and quieter than today. Confirm against the executor during implementation; if it can skip or reorder, record that as a follow-up issue rather than widening this fix.
- The property suite asserts over live shipped content, so it will red on any future blueprint that adds a bad chain. That is the point, but it makes the suite a gate on unrelated blueprint work.
- Over-exemption is the failure mode to fear, and D3 plus D4 are what bound it. Any implementation shortcut that reaches for `outputPathSatisfiesDeclaredPath`'s directory branch reopens it.
- The builder change in D8 is the only thing standing between a green suite and a false pass; review it as carefully as the validator change.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index for the framework surface map
- `.claude/hooks/validation/validate-handoff-schema.ts` - the whole production change: `validatePathInput` existence check, `validateVerifiedInputs` listing requirement, `validateSubroutineOutputParity` as the resolver template, `resolveEffectiveInputManifest`'s fallback, and the main validator's `canonicalSubroutines` scope
- `.claude/hooks/infrastructure/subroutine-registry.ts` - `loadSubroutineOutputsWrittenResult`, `loadSubroutineInputs`, `substituteTemplateSegments`, `declaredOutputShape`, `normalizeDeclaredOutputPath`, `outputPathSatisfiesDeclaredPath`
- `.claude/hooks/validation/validate-orchestrator-work.ts` - orchestrator-write guard, unchanged by this fix
- `.claude/hooks/pretool/declared-output-window.ts` - the only surface granting orchestrator write authority, keyed on the effective input manifest D1 leaves alone
- `.claude/hooks/pretool/pretool-agent.ts` - opens the declared-output window only after handoff enforcement allows the dispatch
- `.claude/hooks/tests/test-blueprint-output-declarations.ts` - `SIBLING_BLOCKED_PHASES` waiver, `fixturePath` target materialization, `manifestValue` and `populateInputs` builder shape
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` - existing effective-manifest resolution suite, home for the ordered provenance cases
- `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` - existing `verified_inputs` enforcement suite, home for the fabrication guard
- `package.json` - `hooks:selftest` chain already registering both test files
- `.claude/workflow/orchestrator/handoff-schema.md` - `verified_inputs` contract and the warning-vs-error tables D11 corrects
- `.claude/workflow/orchestrator/parallel.md` - documented prep-unit-finalize staging model
- `.claude/workflow/patterns.md` - documented producer-consumer execution model
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` - producer declaring `[deliverable_dir]/findings.json`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` - consumer requiring `findings_path`, and the D3 hazard: it declares `[deliverable_dir]` as an output while both subroutines require `deliverable_dir` as an input
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` - blueprint phase `seo-analysis` declaring both subroutines in order

## Doc/Code Tensions

Inherited from `planning/plan.md` and extended by the debate's live reads.

- `handoff-schema.md` documents a non-existent input path as a non-blocking forward-reference warning while a required path input blocks outright when absent (diverged). Confirmed live at `handoff-schema.md:164`. D11 closes it.
- The handoff validator holds intra-phase and cross-phase required path inputs to the same existence precondition, and `resolveEffectiveInputManifest` flat-concatenates every selected subroutine's `required` entries with no record of origin, so no downstream rule can tell the two apart (diverged). D1 and D2 close it without changing that function.
- `outputPathSatisfiesDeclaredPath`'s directory branch is prefix containment and `declaredOutputShape` assigns that shape on a trailing slash alone (confirmed). Correct for output parity, too loose for provenance; D3 excludes it. New in this phase.
- `spider-findings-triage.md` declares `[deliverable_dir]` in `outputs_written` while both subroutines take `deliverable_dir` as a required path input (confirmed). Harmless today only because triage is last in its phase; D2 and D3 are what keep it harmless in longer phases. New in this phase.
- The shipped property suite already carries the coverage the brief asked for, but waives this phase and materializes every path input via `fixturePath`'s `fs.mkdirSync` (diverged from the brief's assumption that the sweep was work to add). D8 closes it. New in this phase.
- `docs:audit-drift` is the reference-index drift self-test and does not read `handoff-schema.md`'s tables (confirmed), so D11's verification is artifact inspection. New in this phase; it corrects a-C11's proposed verify command.
- The blueprint-mode exact subroutine-count rule still forecloses staged dispatch while `patterns.md` and `parallel.md` present prep-unit-finalize staging as the standard model (diverged, accepted). Out of scope by operator lock; once provenance lands the single-dispatch path is always encodable.
- The orchestrator-write guard and the declared-output-window mechanism are each internally consistent and behaved correctly (confirmed). They close the last exit rather than causing the deadlock.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-11
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Delta-scoped recheck at `C-fix`; no broad-re-review trigger fired, and the repair touched only the control-root planning tensions and the verification ledger. Both prior required fixes verify: the three `planning/plan.md` tension rows now state the shipped behavior, and `mergeGate.kind: satisfied` on fresh V-17 against fingerprint `sha256:8e5de857…`. Reproduced V-01, V-02, V-03, V-05, V-06, V-17, V-20, V-21, V-22 (all pass) and V-14, V-15, V-16 (still fail: analyzer configs absent repo-wide).

#### Fix Checklist
- [x] Record a fresh full-tier verification entry against the current revision. `verification.mergeGate` is `blocked` with reason `stale-full-entry`, and `recordedFingerprint` `sha256:a3ab1d71…` predates diff fingerprint `sha256:8e5de857…`; ten entries including V-17 `bun run hooks:verify` are stale. Reproduction passes, but a reviewer's reproduction records nothing, so the gate stays blocked and `merge-issue` would re-derive the same block.
  - [x] Rerun and record `bun run hooks:typecheck`, `bun run hooks:selftest`, and `bun run hooks:verify` through `issues/.scripts/verification.ts` against this revision.
  - [x] Confirm `pass-context` then reports `mergeGate.kind: satisfied`.
- [x] Deliver Execution Checklist 5.2 to the authoritative artifact. The control-root `issues/open/intra-phase-dependency/planning/plan.md:129-131` still marks three tensions `(diverged)` that this change closed; the only edit exists uncommitted in the worktree issue-folder snapshot and revises line 131 alone. `issues/.scripts/auto-commit-if-dirty.ts:29,85` skips every `issues/open/**` path at finalize, so that worktree edit can never merge.
  - [x] Update the control-root `planning/plan.md` row 129 (validator holds intra-phase and cross-phase path inputs to one existence precondition — closed by D1/D2).
  - [x] Update row 130 (`resolveEffectiveInputManifest` flat-concatenation leaves no downstream rule able to tell provenance apart — closed by D2's separate resolver).
  - [x] Update row 131 (`handoff-schema.md` forward-reference warning — closed by D11), matching the wording already drafted in the worktree snapshot.
  - [x] Verify the checklist's own condition: no tension row in the control-root `planning/plan.md` still describes a divergence the merged code has closed.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-EVIDENCE-01 — medium — Measurement gap — `cd issues/.scripts && bun run duplication`, `architecture`, and `dead-code` (V-14, V-15, V-16) still exit non-zero because `jscpd.json`, `dependency-cruiser.config.cjs`, and `knip.json` are absent from both the control root and the worktree; reproduced during this review. Duplication density, architecture-boundary, and dead-export bands are therefore unmeasured for this diff and rest on the implementation pass's hand measurement, which I spot-checked and found consistent with the source. Repository-level fix, outside this issue's locked footprint.
- AQ-FIXTURE-01 — low — Verification fidelity — `test-blueprint-output-declarations.ts:81` associates a consumer input key to an earlier producer's declared output by the name heuristic `basename(output) + '_path'`, and falls back silently through `??` to `fixturePath`, which materializes a target. A naming mismatch would therefore restore the false pass the D8 waiver removal was meant to end, without any signal. Measured across all 12 shipped blueprints: 39 multi-subroutine phases, exactly 1 consumer/earlier-file-producer pair, heuristic hits it, 0 misses — so no live gap today. Making the fallback loud (enumerate unwired in-phase producer outputs) would keep it that way.

Assessed inventory: `.claude/hooks/validation/validate-handoff-schema.ts`, the three modified hook test files, `.claude/workflow/orchestrator/handoff-schema.md`, and the resolved tension row in `planning/plan.md`. Hand measurement covered every new or modified function because the repository analyzer commands `cd issues/.scripts && bun run duplication`, `architecture`, and `dead-code` could not analyze this worktree: its base lacks their referenced root configuration files.

No measured threshold was exceeded. `resolveInPhaseInputProvenance` is 29 physical lines with cyclomatic complexity 6 (one `if`, one `||`, two inner `if` branches, one `&&`, and one `catch`), maximum nesting 3, and two parameters; `resolvedFileOutputs` is 17 physical lines with cyclomatic complexity 7 (three `if` branches and two `||` operators), maximum nesting 2, and three parameters. The other changed production validators remain below the same complexity, 50-line, nesting, and three-parameter bands. The new `resolveInPhaseInputKeys` export has four direct test consumers in `test-handoff-schema-subroutine-contracts.ts`. The Agent Markdown edits preserve the existing table shapes, heading hierarchy, identifiers, paths, and unchanged error strings.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-11
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Broad full-contract review because slot B had no prior verdict for this cycle. No required fixes remain: D1-D11 and the regression checklist match the five-file implementation diff, and fresh full-tier V-17 satisfies the merge gate. Reproduced V-01, V-02, V-03, V-05, V-06, V-20, V-21, and V-22 successfully; V-14, V-15, and V-16 still fail because the repository-level analyzer configuration files are absent.

#### Fix Checklist

- None.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-EVIDENCE-01 — medium — Measurement gap — `cd issues/.scripts && bun run duplication`, `architecture`, and `dead-code` fail before analysis because the worktree lacks the referenced root `jscpd.json`, `dependency-cruiser.config.cjs`, and `knip.json`; duplication, dependency-shape, and dead-export measurements remain unavailable. Restore those repository-level analyzer configs outside this issue's locked footprint.
- AQ-FIXTURE-01 — low — Verification fidelity — `.claude/hooks/tests/test-blueprint-output-declarations.ts:81-94` maps an earlier output to an input through the `basename + _path` naming heuristic and silently falls back to materializing `fixturePath`; the current shipped `findings_path` case is correctly wired and absent on disk, but a future naming mismatch could recreate a false pass. Make an unwired earlier-producer candidate loud in a separately scoped change.

## Addendum Log

- 2026-08-11: Review - B, broad full-contract mode (no prior B verdict for this cycle); 0 required fixes, 2 advisory items (highest medium); measurement gaps: duplication, architecture, and dead-code analyzers unrunnable repo-wide.
- 2026-08-11: Review - A recheck, delta mode (no broad trigger); 0 new required fixes, both prior fixes verified, 2 advisory items carried (highest medium); measurement gaps: duplication, architecture, and dead-code analyzers still unrunnable repo-wide.
- 2026-08-11: Repair pass resolved both Review - A requirements: the authoritative planning tensions now describe the shipped state, and fresh V-04, V-10, and V-17 entries pass with `mergeGate.kind: satisfied`; delta verification remained parent-owned because no risk trigger fired.
- 2026-08-11: Review - A, delta mode not applicable (first review of this cycle, entered at `C-ready`); 2 required fixes, 2 advisory items (highest medium); measurement gaps: duplication, architecture, and dead-code analyzers unrunnable repo-wide.
- 2026-08-11: Status: Blocked. Blocked by: the synchronized baseline restored `hooks:typecheck`, `hooks:selftest`, and `hooks:verify`, but the required duplication, architecture, and dead-code analyzers still cannot load their referenced root configuration files. Unblocks when: the repository analyzer configuration is restored and all three analyzer commands pass against this worktree.
