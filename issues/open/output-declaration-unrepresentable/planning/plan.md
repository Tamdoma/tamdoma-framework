# Planning Brief

Seed: `issues/open/output-declaration-unrepresentable.md`

## User Intent Snapshot

**Requested change** — Let a handoff declare the outputs a phase actually produces, at the locations the framework itself declares for them: make a blueprint's declared `artifact_root` a legal output location, and make the deliverable requirement track what the resolved target really produces.

**Outcome sought** — `technical-seo-audit` phase `seo-spider-crawl` dispatches declaring an output under `seo/`, the root the blueprint declares and the integration actually writes to; and phase `seo-spider-preflight`, whose real target subroutine declares only `log_path`, dispatches without a fabricated deliverable. Arbitrary repo paths stay refused.

**Why this matters now** — Both refusals land after the phase is correctly chosen and the work correctly scoped, so the orchestrator's only remaining moves are to name a path nothing writes, omit a field the validator requires, or stop. The first is fabrication, and it is the dangerous one: the post-run verification step then checks a path chosen to satisfy a validator rather than to describe the work, and reports success. A verification pointed at a fabricated target is worse than no verification, because it produces false assurance.

**Constraints and exclusions** — Do not weaken containment generally; the artifact-root distinction must be enforced from the framework's own declaration, not from a caller-supplied value. Do not relocate artifact roots under `.spec/`. Do not make the deliverable field unconditionally optional. Two sibling issues (`unit-execution-mandate-overreach`, `intra-phase-dependency-undispatchable`) block other phases of this same blueprint through different contracts — plan them together, do not merge them.

**Decision trigger** — Planning is complete when both consultants agree on: (a) where the legal artifact-root prefix is derived from and which blueprint scopes it covers, (b) which `outputs` keys may name it, (c) whether the deliverable facet is adoption of the existing `handoff_output_mode: log-only` primitive or a new mechanism, and (d) what the two acceptance-criteria tests actually assert. All four are settled below.

## Scope

Named live surfaces this issue touches or reads.

Output-policy core:

- `.claude/hooks/infrastructure/path-security.ts`
  - `validateOutputPathPolicy` (L63-76) — the prefix allowlist. `['/.spec/', '.spec/', '/.temp/', '.temp/', ...getWorkspaceSpecPrefixes()]`. Signature is `(outputPath: string, key: string)`; it takes no handoff, blueprint, or workspace argument.
  - `getWorkspaceSpecPrefixes` (L3-6) — the existing precedent for a context-aware prefix, derived from `workspaceSpecRelative()`, i.e. from ambient runtime state rather than a caller-supplied value. It emits both the leading-slash and bare forms.
  - `normalizeRepoRelativePath` (L8-10) — already exported from this module and already consumed by the schema validator's artifact-root predicate; the dependency edge required by the chosen fix exists today.
  - `validatePathSecurity` (L12-20) — the broader input-path check. Not the refusing rule here; it must continue to run ahead of output-policy evaluation.
- `.claude/hooks/infrastructure/paths.ts`
  - `activeWorkspace` — reads the root sentinel `.spec/orchestrator/state.md` frontmatter `workspace`, module-cached.
  - `workspaceSpecRelative` — the ambient resolver `getWorkspaceSpecPrefixes` consumes.
- Call sites (both pass only the path and the key; neither currently has blueprint context threaded in):
  - `.claude/hooks/validation/validate-handoff-schema.ts` `validateOutputPaths` (L1357-1382) — checks `log_path`, `deliverable_path`, `deliverable_dir`.
  - `.claude/hooks/infrastructure/handoff-resolver.ts` `outputOverlayError` (called at L193) — the same three keys, on the delta/overlay path.

Artifact-root predicate (the primitive being reused):

- `.claude/hooks/validation/validate-handoff-schema.ts` `validateWorkspaceArtifactRoot` (L713-728) — the enforcement half of `path_class: workspace-artifact-root`. Derives the workspace from the sentinel via `activeWorkspace()`, refuses when no workspace is active, refuses `global` by name, and tests exact-equality-or-descent against `<workspace>/` using `normalizeRepoRelativePath`.
- `.claude/hooks/types/contracts.ts` — the closed `path_class` constant.
- `.claude/workflow/orchestrator/input-manifest.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/docs/input-manifests.md` — the three contract surfaces documenting the class as input-side.

Deliverable-requirement core:

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - `validateHandoffOutputs` (L1205-1222) — requires `log_path` always, then requires `deliverable_path` or `deliverable_dir` unless `hasLogOnlySelection`.
  - `validateSubroutineOutputModes` (L1186-1203) — the existing exemption. Returns `false` immediately when the canonical selection is empty (L1189); otherwise exempts only when every selected subroutine declares `handoff_output_mode: log-only` and the selection parsed cleanly.
  - `validateBatchOutputs` (L1174-1184) — runs unconditionally after the exemption; `work.items` always requires `deliverable_dir` and forbids `deliverable_path`.
  - `validateBlueprintContinuity` (L199+) — the phase/handoff subroutine join. `phase-subroutines-not-carried` (L230), `handoff-subroutines-without-phase-controller` (L234), length mismatch (L238), per-index mismatch (L244).
- `.claude/hooks/infrastructure/subroutine-registry.ts` `loadSubroutineHandoffOutputMode` (L109-136) — closed posture value `log-only`; anything else is `frontmatter-unparseable`.
- `.claude/hooks/infrastructure/skill-registry.ts` — `SkillInfo.outputType` (L20) parsed from `output-type` frontmatter (L173) into a closed union; `getSkillByName` (L269) is already imported by the schema validator (L15).
- `.claude/hooks/validation/validate-subroutine-output-posture.ts` `checkSubroutineOutputPosture` (L24-45) — checks the **subroutine's declared `outputs` list**, not the dispatching handoff; it rejects only frontmatter entries whose key is literally `deliverable_path` or `deliverable_dir`.

Blueprint / manifest declaration surfaces:

- `.claude/hooks/infrastructure/blueprint-resolution.ts` `validatePlacement` (L146-195) — returns `null` unless `workspacePackage === manifest.name` (L171-173); for `workspace_scope: named` the artifact root is forced to `${manifest.name}/` (L175-179); for `global` it must be a non-empty, non-`./`, non-`global/` directory (L180-184).
- `.claude/workspaces/seo/manifest.yaml` (L1-3) — `name: seo`, `scope: named`, `default_artifact_root: seo/`.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `seo-spider-preflight` (L10-13) declares `skill`, `checkpoint`, `scope: setup` and **no** `subroutines`; `seo-analysis` (L18-24) does declare one. Contract row `technical-seo-audit-preflight-crawl-handoff` at L99.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` (L55-78) — materializes `default_artifact_root` at repo root for named-scope workspaces during activation.
- `integrations/seo-spider/shared.ts` (L360-376, L616-620) — resolves the manifest's `default_artifact_root`, joins it to `repoRoot()`, writes `latest.json` there.

Affected population (re-derived by both slots independently, agreeing):

- **13 blueprint files**, every one declaring an `artifact_root` outside `.spec/`. **11 are `workspace_scope: named`**: `landing-pages/` (1), `pitch/` (1), `seo/` (4), `strategy/` (1), `website/` (4). **2 are `global`**: `global/blueprints/_template.md` (`docs/`) and `global/blueprints/fixture-extension-proof.md` (`fixture-extension-proof/`).
- **4 subroutines** declare `log_path` as their only output: `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, `dev-build-astro/subroutines/batch/content-extraction-batch.md`, `.../batch/page-assembly-batch.md`, `.../finalize/content-extraction-finalize.md`.
- **Exactly 2 subroutines** already declare `handoff_output_mode: log-only`: both under `dev-lens-connector`.
- **14 of 69** top-level skills declare `output-type: log`; `test-audit-technical-seo` declares `artifact`; `dev-build-astro` and `admin-activate-workspace` declare `log`.

Contract and test surfaces:

- `.claude/workflow/orchestrator/handoff-schema.md` (L188, L220, L229) — the documented deliverable rule, the batch retention rule, and the log-only posture contract.
- `.claude/hooks/tests/test-path-security-golden.ts` (L71-78) — pins the exact `validateOutputPathPolicy` error string.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` (L569-592, L663-677) — existing log-only coverage.
- `.claude/hooks/tests/test-extension-verify-gates.ts` — exercises `fixture-extension-proof.md`, so the global-scope gap is not purely theoretical.
- `.claude/hooks/checksums.json` and `hooks:parity` — every edited hook file needs a checksum refresh.
- `.claude/docs/reference-index.md` — rows for every added or materially re-described file.

## Non-Goals

- Weakening containment generally, or admitting an artifact-root prefix supplied by the caller rather than derived from the framework's own declaration.
- Relocating any blueprint's artifact root under `.spec/`.
- Making `outputs.deliverable_path` / `deliverable_dir` unconditionally optional.
- Removing the always-required `outputs.log_path`, or moving it off the `.spec`/`.temp` allowlist.
- Relaxing the unconditional `work.items` → `deliverable_dir` batch requirement.
- Admitting global-scope blueprint artifact roots (`docs/`, `fixture-extension-proof/`). Refused by design under D2; logged as a named follow-up.
- Adding any new output-contract mechanism, `path_class` field on `outputs`, or machine-readable local-plan mechanism.
- Relaxing the orchestrator-write guard or the declared-output window; the seed records that the guard behaved correctly.
- Merging this issue with `unit-execution-mandate-overreach` or `intra-phase-dependency-undispatchable`.

## Deliverables

- A shared, message-free artifact-root predicate in `path-security.ts`, consumed by both the input-side `validateWorkspaceArtifactRoot` and the output-side `validateOutputPathPolicy`, so one definition of "legal artifact root" serves both halves of the envelope.
- A key-aware `validateOutputPathPolicy` that admits the active named workspace's artifact root for deliverable keys only, with the per-key decision inside the policy function so both call sites inherit it.
- A revised policy error message naming all three accepted classes and their derivation source, with the golden assertion updated in the same step.
- A target-posture decision in `validateHandoffOutputs` with explicit-selection precedence over skill posture, and unconditional batch enforcement below both.
- `handoff_output_mode: log-only` adopted on the four sole-log subroutines.
- `subroutines: [phases/whole-skill-setup]` declared on the `seo-spider-preflight` blueprint phase, with its handoff fixture updated to carry the same selection.
- Regression fixtures covering both facets, including the negative cases that prove containment did not weaken.
- A test asserting every named-scope blueprint's `artifact_root` is a legal output location, and that the sentinel-derived root equals the placement-forced root.
- A test asserting every dispatchable blueprint phase has at least one complete handoff encoding the canonical validator accepts.
- `handoff-schema.md`, `input-manifest.md`, and `input-manifests.md` updated so the documented output rules match validator behavior and `workspace-artifact-root` is no longer described as input-only.
- `.claude/hooks/checksums.json` refresh and `.claude/docs/reference-index.md` rows for every added or materially re-described file.

## Inputs Reviewed

- `issues/open/output-declaration-unrepresentable.md` (seed report).
- The live surfaces enumerated under `## Scope`, read during the import grounding pass and re-verified during both positions and both rebuttals.
- `planning/a.md` — slot A independent position and rebuttal round 1.
- `planning/b.md` — slot B independent position and rebuttal round 1.
- `.claude/docs/reference-index.md` (partial: targeted lookups for `path-security`, `validate-handoff-schema`, `handoff-schema.md`, blueprint and workspace rows; the full index was not read).

## Findings

Four findings survived both rebuttal rounds with agreement from both slots.

**F1 — The seed's central claim is false, and the real gap is narrower.** The seed states "there is no way for a contract to express 'log only'." `validateSubroutineOutputModes` plus `loadSubroutineHandoffOutputMode` implement exactly that, documented at `handoff-schema.md:220,229`. The genuine gap has three parts: the sole-log subroutines have not adopted the marker; the exemption requires a non-empty explicit selection so skill-level posture never reaches it; and the artifact-root class was never carried to the output envelope.

**F2 — The framework already decided how to derive a legal artifact root, on the input side only.** `path_class: workspace-artifact-root` is a closed shipped constant whose enforcement predicate `validateWorkspaceArtifactRoot` implements precisely the operator-locked rule: sentinel-derived, no-workspace refused, `global` refused by name, exact-or-descent tested. Slot A surfaced this; slot B did not have it in its independent position and adopted it in rebuttal, dropping its own proposed resolver. Both slots agree the fix is carrying an existing decision across the envelope, not authoring a second definition of the same concept.

**F3 — The two derivations provably coincide for named scope, and that coincidence must be asserted rather than assumed.** Slot B derived the root from `<manifest.name>/`; the shipped predicate derives `<workspace>/` from the sentinel. `validatePlacement` returns `null` unless `workspacePackage === manifest.name` and, for named scope, unless `artifactRoot === ${manifest.name}/`; `seo/manifest.yaml` confirms the concrete case. The equality is a consequence of placement validation, not an independent guarantee, so it becomes a test rather than an assumption.

**F4 — Neither the log-only marker nor a skill-posture bridge can unblock the seed's own preflight phase without a blueprint repair.** Slot B established this and slot A conceded it. `seo-spider-preflight` declares no `subroutines`; `validateBlueprintContinuity` refuses a handoff that supplies a selection the phase never declared (`handoff-subroutines-without-phase-controller`, L234); the empty selection short-circuits `validateSubroutineOutputModes` at L1189; and `test-audit-technical-seo` declares `output-type: artifact`, so no skill-posture bridge reaches it either. The setup wrapper is chosen only after dispatch, by prose local planning the validator cannot observe. Making the already-real target an authored blueprint declaration is the only route that adds no new mechanism.

## Judge Synthesis

Both slots ran the full round-1 exchange and converged. The exchange was unusually productive: each side conceded its opponent's strongest point on evidence, and the merged plan is neither position intact.

**Where slot A was right and slot B adopted it.** Slot A found `validateWorkspaceArtifactRoot` and argued for extraction over invention. Slot B's independent position had proposed a new resolver in `blueprint-resolution.ts`, with a private `path-security.ts` helper as a fallback — which would have created a second, and under the fallback a third, definition of "legal artifact root." Slot B's rebuttal adopts the extraction outright: "I adopt that correction over my initial helper-placement proposal." The extraction also pre-answers slot B's own risk 3 (accidentally admitting `global/`), because the shipped predicate refuses `global` by name with a documented rationale. Judged on host-codebase fit and DRY, reuse wins decisively; there is no countervailing evidence on the other side, and the peer no longer argues for it.

**Where slot B was right and slot A conceded it.** Slot B found that slot A's A4 and A5 together leave the seed's own reported preflight failure unfixed. Slot A verified the three joining facts independently and conceded without reservation. Slot B also showed that slot A's flat skill-posture disjunct is too wide — `dev-build-astro` declares `output-type: log` while its selected targets write project files — and proposed explicit-selection precedence instead. Slot A conceded this too, noting it is the correct answer to slot A's own R6 risk. Both concessions are load-bearing: without them the plan would ship a fix that does not fix the reported case, and an exemption that silently un-verifies real artifact-producing work.

**Where slot A corrected itself and slot B independently caught the same error.** Slot A's highest-severity risk claimed that marking a batch subroutine `log-only` could make it "unsatisfiable in both directions." Both slots then established the same refutation from the same two surfaces: `checkSubroutineOutputPosture` inspects the **subroutine's declared outputs**, while `validateBatchOutputs` inspects the **handoff envelope**. They are different layers. None of the four subroutines declares a deliverable key, so marking is statically legal; under `work.items` the batch rule simply still applies and the marker is inert. The claim is withdrawn, and all four subroutines are marked.

**The one place the two still differ, and why it is not a fork.** Slot A's R6 asks for an invariant test — that no `output-type: log` skill declares a `produces` deliverable — to back the no-selection branch of the bridge. Slot B rejects `produces` as an insufficient proxy, on the ground that selected subroutine output declarations are a separate live contract not exhaustively represented by the parent skill's list. Slot B is right that `produces` is the wrong instrument. But both positions land on the *same rule* for the no-selection case — skill posture alone — so this changes no observable behavior. It is a verification-coverage question, not a decision fork, and it is recorded as residual risk RR1 with a concrete obligation rather than escalated to the operator.

**Round-2 classification.** Under `orchestrator.rebuttal_rounds: auto`, the remaining disagreement was classified and found to contain no real fork: every difference is a conceded defect, an adopted correction, or a residual verification obligation. No frozen fork brief was written and no round-2 responses were required.

**The shape the merged plan takes.** One derivation source, extracted not invented, shared by both halves of the envelope (D1). Narrowed to named scope, deliverable keys only, with no caller-supplied authority (D2-D4). The per-key decision inside the policy function so the overlay path cannot drift from the full-envelope path (D6). Posture resolved by precedence, finest signal first (D8). The four markers adopted (D9), and the one blueprint declaration that makes the reported phase actually work (D10). Two narrowed acceptance tests that assert policy rather than counts (D11).

## Decision

**D1 — Extract the artifact-root predicate; do not author a second one.** Lift the workspace-derivation and exact-or-descent test out of `validateWorkspaceArtifactRoot` (`validate-handoff-schema.ts:713-728`) into a message-free exported predicate in `.claude/hooks/infrastructure/path-security.ts`, beside `getWorkspaceSpecPrefixes` and `normalizeRepoRelativePath`. `validateWorkspaceArtifactRoot` keeps its input-specific error messages and consumes the predicate; `validateOutputPathPolicy` consumes the same predicate. `path-security.ts` is the correct home because it already owns policy, already exports the normalizer the predicate uses, and the schema validator already imports from it. No resolver is added to `blueprint-resolution.ts`, and no private helper duplicates the rule.

**D2 — Coverage is `workspace_scope: named` only.** Eleven of the thirteen shipped blueprints. The two global-scope roots (`docs/`, `fixture-extension-proof/`) stay refused, consistent with the shipped predicate's documented refusal of `global`. The gap is recorded as a named follow-up, not an unmet criterion.

**D3 — The artifact-root class applies to `outputs.deliverable_path` and `outputs.deliverable_dir` only.** `outputs.log_path` keeps the `.spec`/`.temp` allowlist unchanged and remains always required.

**D4 — No caller-supplied authority.** No `path_class`, prefix, or root value is ever read from the handoff. `handoff.outputs` stays a flat object of path strings with no per-key metadata. Legality is derived ambiently from the root activation sentinel; the handoff gets no say.

**D5 — Both slash spellings are accepted, and both are pinned.** Every existing class in `validateOutputPathPolicy` carries both the leading-slash and bare forms, and `getWorkspaceSpecPrefixes` emits both; the extracted predicate normalizes leading slashes via `normalizeRepoRelativePath`. The artifact-root class therefore accepts `seo/...` and `/seo/...` alike, matching the module's established convention. Blueprints declare the bare repo-relative form, so fixtures assert the bare form as the primary case and pin the slash-prefixed form explicitly so the boundary is a decision on record rather than an inherited accident.

**D6 — The per-key decision lives inside `validateOutputPathPolicy`.** The policy function takes the key it already receives and decides the accepted class set from it. The branch is not duplicated at `validateOutputPaths` or `outputOverlayError`, so the delta/overlay path and the full-envelope path cannot diverge.

**D7 — The pinned error message moves with the rule.** The current string `outputs must target /.spec/ or /.temp/ directories` becomes false once a third class exists, and a stale message is itself a cause of the fabrication this issue exists to close. The new message names all three classes and says the artifact root is derived from the active workspace sentinel. `test-path-security-golden.ts:71-78` updates in the same step.

**D8 — Output posture resolves by precedence, finest signal first.** In `validateHandoffOutputs`:

1. A non-empty canonical `handoff.subroutines` selection is authoritative. Exempt the deliverable only when the selection parsed cleanly and **every** selected target is explicitly `log-only`. Mixed, default-posture, missing, or malformed targets retain the requirement.
2. With no explicit selection, exempt only when `getSkillByName(h.skill)?.outputType === 'log'`.
3. `validateBatchOutputs` runs unconditionally below both; `work.items` always requires `deliverable_dir` and always forbids `deliverable_path`.

This supersedes slot A's flat skill-posture disjunct. A coarse skill label may never override a fine-grained explicit target.

**D9 — Adopt `handoff_output_mode: log-only` on all four sole-log subroutines.** `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, `dev-build-astro/subroutines/batch/content-extraction-batch.md`, `.../batch/page-assembly-batch.md`, `.../finalize/content-extraction-finalize.md`. All four are statically valid under `checkSubroutineOutputPosture` because none declares an envelope deliverable key. Under a `work.items` dispatch the marker is inert, not contradictory; that inertness is pinned by fixture rather than assumed.

**D10 — Declare the real target on `seo-spider-preflight`.** Add `subroutines: [phases/whole-skill-setup]` to the phase in `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, and carry the same selection in its handoff. This adopts an existing runtime target rather than inventing a mechanism, and it is the only route to the seed's reported acceptance case. It is a scoped exception to the otherwise-preserved rule that blueprint declarations stay unmodified: exactly this one phase, exactly this one key. Because `validateBlueprintContinuity` is bidirectional, the declaration makes the selection **mandatory** on every subsequent handoff for that phase (`phase-subroutines-not-carried`, plus length and per-index equality), so the shipped `technical-seo-audit-preflight-crawl-handoff` fixture must be updated in the same step. `seo-spider-crawl` is not given a target for symmetry: it produces a real artifact and is unblocked by the artifact-root class alone.

**D11 — Both acceptance tests assert policy, at settled populations.**

- Artifact-root legality is asserted over **named-scope blueprints only** (11 files), and additionally asserts that the sentinel-derived root equals the placement-forced `${manifest.name}/` root, converting F3's coincidence into evidence. The global partition is asserted as *knowingly* excluded, referencing the D2 follow-up.
- Dispatchability is asserted **per dispatchable blueprint phase**: at least one complete handoff encoding the canonical validator accepts, using real authored phase targets and truthful output posture. Manual/user phases (`skill: manual`, `actor: user`) are excluded explicitly. It is not a per-subroutine standalone dispatch, which is not a real dispatch shape for multi-subroutine phases.

**D12 — Fixture cache discipline is an explicit implementation step.** `activeWorkspace()` is module-cached for the process lifetime. Making output legality depend on ambient workspace state introduces a cache-order dependency the output-path suite does not exercise today. Fixtures that swap sentinel state use the existing cache-reset seam or process isolation, and one case must fail if a prior workspace leaks into an output check.

**D13 — Shared-surface ordering with the two sibling issues is recorded, not resolved here.** `validate-handoff-schema.ts`, `handoff-resolver.ts`, `checksums.json`, and now `.claude/workspaces/seo/blueprints/technical-seo-audit.md` are touched by more than one open issue. `intra-phase-dependency-undispatchable` edits input validation in the same file this issue edits output validation in; `unit-execution-mandate-overreach` targets phases of the same blueprint. Slot B's read that the sibling's corrected mandate admits authored non-batch targets is plausible but concerns another issue's unsynthesized plan, so it is carried as a dependency with an ordering requirement, not as a settled compatibility finding.

## Dependencies

- **Shared hook file.** `intra-phase-dependency-undispatchable` edits `validate-handoff-schema.ts` input validation; this issue edits its output validation and extracts a predicate from its middle. Different functions, same file, same checksum entry. Implementation order must be fixed and the checksum refreshed against the final combined code.
- **Shared blueprint file.** `unit-execution-mandate-overreach` targets phases of `.claude/workspaces/seo/blueprints/technical-seo-audit.md`; D10 edits `seo-spider-preflight` in the same file. Neither issue may land a blueprint edit that invalidates the other's phase fixtures.
- **Shared policy function.** `validateOutputPathPolicy` is called by both `validate-handoff-schema.ts` and `handoff-resolver.ts`. D6 keeps them consistent by construction, but both call sites must be re-verified after the change.
- **Predicate extraction ordering.** D1 must land before D6, because the key-aware policy consumes the extracted predicate.
- **`activeWorkspace()` module cache** (D12) affects any fixture runner operating in a temporary project root.

## Detailed Checklist

### W1 — Extract and share the artifact-root predicate (D1, D5)

- [ ] Add an exported message-free predicate to `.claude/hooks/infrastructure/path-security.ts` that derives the active workspace from the root activation sentinel, returns false when no workspace is active, returns false when the workspace is `global`, and tests exact-equality-or-descent against `<workspace>/` using the existing `normalizeRepoRelativePath`. **Basis: D1, D4.** **Verify:** `bun run hooks:typecheck` passes and the new symbol is exported from `path-security.ts` with no import added from `validate-handoff-schema.ts` to `blueprint-resolution.ts`.
- [ ] Refactor `validateWorkspaceArtifactRoot` (`validate-handoff-schema.ts:713-728`) to consume the predicate while keeping its three input-specific error messages verbatim. **Basis: D1.** **Verify:** existing input-manifest artifact-root tests pass unchanged via `bun run hooks:verify`; the three message strings are byte-identical to their pre-change form.
- [ ] Confirm the extraction adds no new module-level import cycle between `path-security.ts`, `paths.ts`, and `validate-handoff-schema.ts`. **Basis: D1.** **Verify:** `bun run hooks:typecheck`.
- [ ] Decide and document the slash-form boundary in the predicate's contract comment: both `seo/...` and `/seo/...` normalize to the same accepted value. **Basis: D5.** **Verify:** inspect the predicate's normalization call; both spellings must route through `normalizeRepoRelativePath` before comparison.

### W2 — Make the output policy key-aware (D3, D6, D7)

- [ ] Change `validateOutputPathPolicy` (`path-security.ts:63-76`) to select its accepted class set from the `key` it already receives: `log_path` keeps `.spec`/`.temp`/workspace-spec prefixes; `deliverable_path` and `deliverable_dir` additionally accept a path satisfying the W1 predicate. **Basis: D3, D6.** **Verify:** a fixture runs one outputs object through the policy for each of the three keys and asserts the per-key verdicts differ as specified.
- [ ] Keep the per-key branch **inside** the policy function; make no branch changes at `validateOutputPaths` (`validate-handoff-schema.ts:1357-1382`) or `outputOverlayError` (`handoff-resolver.ts:193`). **Basis: D6.** **Verify:** a fixture runs the identical outputs object through both the full-envelope path and the delta/overlay path and asserts identical verdicts.
- [ ] Confirm `validatePathSecurity` still runs ahead of output-policy evaluation and traversal/sensitive-path checks are unchanged. **Basis: D3.** **Verify:** `bun run hooks:verify`; existing path-security negative cases pass unchanged.
- [ ] Replace the policy's error string with one naming all three accepted classes and stating that the artifact root is derived from the active workspace sentinel. **Basis: D7.** **Verify:** the message is read back from the live constant in the golden test rather than hand-copied.
- [ ] Update `test-path-security-golden.ts:71-78` to the new expected string in the same commit as the message change. **Basis: D7.** **Verify:** `bun run hooks:verify` — the golden suite fails if the message and the assertion diverge.

### W3 — Resolve output posture by precedence (D8)

- [ ] Refactor the `hasLogOnlySelection` boolean in `validateHandoffOutputs` (`validate-handoff-schema.ts:1205-1222`) into one target-posture decision implementing D8's three-step precedence. **Basis: D8.** **Verify:** `bun run hooks:typecheck` plus the W6 posture fixtures.
- [ ] Preserve `validateSubroutineOutputModes` semantics for step 1 exactly: empty selection returns non-exempt; malformed posture still pushes its `frontmatter-unparseable` error; mixed or default-posture selections retain the requirement. **Basis: D8.** **Verify:** existing coverage at `test-handoff-schema-subroutine-contracts.ts:569-592,663-677` passes unchanged.
- [ ] Add the step-2 fallback using the already-imported `getSkillByName` (`validate-handoff-schema.ts:15`) and `SkillInfo.outputType` (`skill-registry.ts:20`). Add no new loader and no new frontmatter field. **Basis: D8.** **Verify:** `admin-activate-workspace` (`output-type: log`) dispatches with `log_path` only and no deliverable.
- [ ] Leave `validateBatchOutputs` (L1174-1184) unmodified and confirm it still runs below both exemptions. **Basis: D8.** **Verify:** a `work.items` handoff without `deliverable_dir` still fails even when step 1 or step 2 would otherwise exempt it.

### W4 — Adopt the existing markers (D9)

- [ ] Add `handoff_output_mode: log-only` to `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`. **Basis: D9.** **Verify:** `bun run hooks:verify` — `validate-subroutine-output-posture` reports no finding.
- [ ] Add the same marker to `dev-build-astro/subroutines/batch/content-extraction-batch.md`, `.../batch/page-assembly-batch.md`, and `.../finalize/content-extraction-finalize.md`. **Basis: D9.** **Verify:** same command; each file's `outputs` list is confirmed to contain no `deliverable_path` or `deliverable_dir` key before marking.
- [ ] Do **not** mark any subroutine that declares an envelope deliverable key. **Basis: D9.** **Verify:** `checkSubroutineOutputPosture` emits zero `LOG_ONLY_ENVELOPE_DELIVERABLE_DECLARED` findings across the tree.

### W5 — Repair the preflight blueprint phase (D10)

- [ ] Add `subroutines:` with the single entry `phases/whole-skill-setup` to the `seo-spider-preflight` phase in `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (phase block at L10-13), matching the existing indentation and key order used by `seo-analysis` (L18-24). **Basis: D10.** **Verify:** `bun run contracts:verify`; the blueprint still resolves through `validatePlacement`.
- [ ] Update the `technical-seo-audit-preflight-crawl-handoff` fixture (contract row L99) to carry the identical selection, in the same order and length. **Basis: D10.** **Verify:** the fixture passes `validateBlueprintContinuity` with no `phase-subroutines-not-carried`, length-mismatch, or per-index-mismatch error.
- [ ] Do **not** add a subroutine declaration to `seo-spider-crawl`; confirm it dispatches on the W2 artifact-root class alone. **Basis: D10, D3.** **Verify:** a `seo-spider-crawl` handoff declaring `deliverable_dir` under `seo/` is accepted with the phase's `subroutines` key still absent.
- [ ] Re-check every other shipped handoff fixture for `technical-seo-audit` against the now-mandatory selection. **Basis: D10.** **Verify:** `bun run contracts:verify` passes with no continuity errors for that blueprint.

### W6 — Regression fixtures (D2, D3, D5, D8, D9, D12)

Output-path suite, extending `test-path-security-golden.ts`:

- [ ] Named artifact-root deliverable accepted while the matching workspace is active. **Basis: D1, D3.** **Verify:** `bun run hooks:verify`.
- [ ] The same path refused for `log_path`. **Basis: D3.** **Verify:** same command.
- [ ] A different named workspace's root refused while `seo` is active (no enumerated multi-workspace allowlist). **Basis: D1, D4.** **Verify:** same command.
- [ ] Global-scope root (`docs/`, `fixture-extension-proof/`) refused. **Basis: D2.** **Verify:** same command.
- [ ] No active workspace → artifact-root class refused; `.spec`/`.temp` still accepted. **Basis: D1.** **Verify:** same command.
- [ ] Arbitrary repo path (`src/`, repo root) refused for every key. **Basis: D4.** **Verify:** same command.
- [ ] Both `seo/...` and `/seo/...` pinned with their decided verdicts; exact prefix boundary asserted so `seonext/` does not pass as `seo/`. **Basis: D5.** **Verify:** same command.

Posture suite, extending `test-handoff-schema-subroutine-contracts.ts`:

- [ ] Explicit all-log-only selection exempts. **Basis: D8.** **Verify:** `bun run hooks:verify`.
- [ ] Explicit mixed selection (one log-only, one default) retains the requirement. **Basis: D8.** **Verify:** same command.
- [ ] Explicit selection under an `output-type: log` skill retains the requirement when any target is not log-only — the precedence case that makes `dev-build-astro` safe. **Basis: D8.** **Verify:** same command.
- [ ] No selection + `output-type: log` skill exempts. **Basis: D8.** **Verify:** same command.
- [ ] No selection + `output-type: artifact` skill still requires a deliverable. **Basis: D8.** **Verify:** same command.
- [ ] Malformed posture frontmatter still surfaces its error and does not exempt. **Basis: D8.** **Verify:** same command.
- [ ] `work.items` dispatch to a marked log-only subroutine still fails without `deliverable_dir` — pinning the marker's inertness under batch. **Basis: D8, D9.** **Verify:** same command.
- [ ] `work.items` handoff still rejects `deliverable_path`. **Basis: D8.** **Verify:** same command.

Cache discipline:

- [ ] Add a case that fails if a prior fixture's workspace leaks through the `activeWorkspace()` module cache into an output-path check. **Basis: D12.** **Verify:** `bun run test:lens-connector` and `bun run hooks:verify`.
- [ ] Confirm the cache-reset seam is invoked wherever a fixture changes the effective project root. **Basis: D12.** **Verify:** inspect each fixture that writes a sentinel; each must reset before asserting.

### W7 — Shipped-contract property tests (D11)

- [ ] Add a test enumerating blueprint files, partitioning by `workspace_scope`, asserting for the named partition that `artifact_root` is a legal output location for deliverable keys. **Basis: D11, D2.** **Verify:** the test enumerates 11 named-scope files and fails if that count changes without a corresponding decision.
- [ ] In the same test, assert the sentinel-derived root equals the placement-forced `${manifest.name}/` root for every named-scope blueprint. **Basis: D11, D1.** **Verify:** the assertion fails if `validatePlacement` and the extracted predicate ever disagree.
- [ ] Assert the global partition is knowingly excluded, referencing the D2 follow-up by name. **Basis: D2, D11.** **Verify:** the excluded set is exactly `_template.md` and `fixture-extension-proof.md`; a new global blueprint fails the test rather than silently joining the exclusion.
- [ ] Add a dispatchability property test: for every dispatchable blueprint phase, construct at least one complete handoff encoding the canonical validator accepts, with real authored phase targets and truthful output posture. **Basis: D11.** **Verify:** the test invokes the canonical handoff validator, not a reimplementation.
- [ ] Exclude manual/user phases explicitly and by declared attribute (`skill: manual`, `actor: user`), not by name list. **Basis: D11.** **Verify:** `seo-review` is excluded by attribute; adding a new manual phase requires no test edit.
- [ ] Record which phases remain undispatchable because of the two sibling issues, as documented prerequisites rather than silent skips. **Basis: D11, D13.** **Verify:** each skip carries a named issue slug; an unexplained skip fails the test.

### W8 — Documentation and index (D1, D2, D3, D7, D8)

- [ ] Update `.claude/workflow/orchestrator/handoff-schema.md` to document the named artifact-root deliverable class and its derivation, the explicit-selection precedence, the no-selection `output-type: log` bridge, and the unchanged `log_path` and batch rules. **Basis: D1, D3, D8.** **Verify:** the documented rule matches validator behavior key by key; every claim in the edited section has a corresponding W6 fixture.
- [ ] Update `.claude/workflow/orchestrator/input-manifest.md`, `.claude/workflow/orchestrator/invoke-contract.md`, and `.claude/docs/input-manifests.md` so `workspace-artifact-root` is no longer described as input-only. **Basis: D1.** **Verify:** no remaining sentence in those files states or implies the class applies only to inputs.
- [ ] Record the global-scope follow-up as a named, referenceable item. **Basis: D2.** **Verify:** the W7 exclusion assertion cites the same identifier.
- [ ] Add or update `.claude/docs/reference-index.md` rows for every added or materially re-described file. **Basis: D1.** **Verify:** `bun run hooks:verify` plus a targeted read of each edited row against the live file.

### W9 — Verification and integration (D13)

- [ ] Refresh `.claude/hooks/checksums.json` for every edited hook file, as the final step after all code edits. **Basis: D13.** **Verify:** `bun run hooks:verify` and `hooks:parity` both pass.
- [ ] Confirm the deployed-copy parity guard is satisfied for every edited hook. **Basis: D13.** **Verify:** `bun run hooks:verify`.
- [ ] Run the full gate set. **Basis: D13.** **Verify:** `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, `bun run test:lens-connector`.
- [ ] Re-read `unit-execution-mandate-overreach` and `intra-phase-dependency-undispatchable` before merge and confirm no blueprint or validator contradiction. **Basis: D13.** **Verify:** the shared-surface list in `## Dependencies` is checked file by file against both siblings' final plans.

### Preservation constraints

- [ ] `outputs.log_path` remains required on every handoff and remains restricted to `.spec`/`.temp` prefixes. **Basis: D3.** **Verify:** W6 second fixture.
- [ ] An artifact-root output is accepted only when the sentinel names a non-`global` workspace, and only for that workspace's own root. **Basis: D1, D2, D4.** **Verify:** W6 third, fourth, and fifth fixtures.
- [ ] No `path_class`, prefix, or root value is ever read from the handoff. **Basis: D4.** **Verify:** the policy signature gains no handoff, blueprint, or manifest parameter; inspect `validateOutputPathPolicy`'s final signature.
- [ ] A path with no basis in `.spec/`, `.temp/`, or the active workspace's declared root is still refused, with a message naming all three classes. **Basis: D4, D7.** **Verify:** W6 sixth fixture plus the golden message assertion.
- [ ] `work.items` batch handoffs keep the unconditional `deliverable_dir` requirement and the `deliverable_path` prohibition. **Basis: D8.** **Verify:** W6 batch fixtures.
- [ ] Workspace manifests, `ensure-spec-exists.ts`, the orchestrator-write guard, and the declared-output window are unmodified. **Basis: D4.** **Verify:** the diff touches none of these files.
- [ ] Blueprint `artifact_root` values are unmodified, and the only blueprint edit anywhere is the D10 `subroutines` key on `seo-spider-preflight`. **Basis: D10.** **Verify:** the diff shows exactly one changed line-block under `.claude/workspaces/`.

## Acceptance Criteria

1. A handoff for a phase of a blueprint declaring `artifact_root: seo/` can declare `deliverable_path` or `deliverable_dir` under that root while the `seo` workspace is active.
2. `seo-spider-preflight` dispatches with `log_path` only and no fabricated deliverable, carrying its newly declared `phases/whole-skill-setup` selection.
3. `admin-activate-workspace` and other no-selection `output-type: log` skills dispatch without a fabricated deliverable.
4. An explicit selection containing any non-`log-only` target still requires a deliverable, even under an `output-type: log` skill.
5. Arbitrary repo paths, other workspaces' roots, global-scope roots, and artifact-root paths on `log_path` are all still refused; containment is not weakened.
6. A test asserts every **named-scope** blueprint's `artifact_root` is a legal output location, and that the sentinel-derived root equals the placement-forced root. The two global-scope blueprints are asserted as knowingly excluded against a named follow-up.
7. A test asserts every **dispatchable blueprint phase** has at least one complete handoff encoding the canonical validator accepts, with manual/user phases excluded by declared attribute and sibling-blocked phases skipped only with a named issue slug.
8. `handoff-schema.md` and the three `workspace-artifact-root` contract surfaces match validator behavior.
9. `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, and `bun run test:lens-connector` all pass.

## Residual Risks

**RR1 — The no-selection branch of the posture bridge is as wide as the exemption both slots rejected for the selection case.** Under D8 step 2, a handoff carrying no subroutine selection to `dev-build-astro` is exempt on skill posture alone, even though that skill's targets write project files. Slot A proposed asserting that no `output-type: log` skill declares a `produces` deliverable; slot B rejected `produces` as a non-exhaustive proxy for selected subroutine output declarations, and that objection is correct. Both positions nonetheless implement the same rule here, so this is a coverage gap rather than a decision fork. **Obligation carried into implementation:** enumerate the 14 `output-type: log` skills, and for each, determine whether any dispatchable blueprint phase targets it with no subroutine selection. If none does, the branch is unreachable for artifact-producing work and the risk closes by construction; if any does, narrow step 2 before shipping. This is a discovery step with a decision attached, not an open design question.

**RR2 — Ambient output legality is a new coupling.** Output-path validity now depends on process-lifetime workspace state that no output-path test exercised before. D12 addresses the fixture surface; the runtime surface (a long-lived process whose active workspace changes mid-run) is not exercised by this issue and is accepted as-is, matching the existing input-side exposure.

**RR3 — D10 tightens a shipped contract.** Declaring the preflight target makes that selection mandatory forever after. Any handoff producer for that phase not updated in the same change will begin failing. W5's fixture sweep is the mitigation; the residual risk is an unshipped or third-party producer outside the repo, which is accepted.

## Done Means

- The four decision-trigger questions are answered on record as D1-D5 (derivation and scope), D3 (keys), D8-D9 (posture mechanism), and D11 (test assertions).
- All nine acceptance criteria pass.
- The seed's two concrete failures — `seo-spider-crawl` declaring an output under `seo/`, and `seo-spider-preflight` dispatching without a fabricated deliverable — both dispatch through the canonical validator with truthful envelopes.
- Every negative containment case in W6 refuses, proving the fix narrowed rather than widened the accepted set for `log_path` and widened it only for the active workspace's own root on deliverable keys.
- One definition of "legal artifact root" exists in the codebase, in `path-security.ts`, consumed by both halves of the handoff envelope.
- RR1's enumeration is complete and its attached decision recorded.
- Documentation, reference-index rows, and hook checksums match the shipped behavior.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured `grounding.index`; first lookup surface for framework file purpose and related docs.
- `.claude/hooks/infrastructure/path-security.ts` — live contract for the output prefix allowlist, the ambient-prefix precedent, and the exported normalizer; chosen home for the extracted predicate.
- `.claude/hooks/infrastructure/paths.ts` — live contract for `activeWorkspace()` and `workspaceSpecRelative()`, and for the module-level workspace cache.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live contract for `validateWorkspaceArtifactRoot`, `validateHandoffOutputs`, `validateSubroutineOutputModes`, `validateBatchOutputs`, `validateBlueprintContinuity`, and the output-path call site.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — second live call site of the same policy.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — live contract for the closed `handoff_output_mode: log-only` posture value.
- `.claude/hooks/infrastructure/skill-registry.ts` — live contract for `SkillInfo.outputType` and `getSkillByName`, the primitives the no-selection bridge reuses.
- `.claude/hooks/validation/validate-subroutine-output-posture.ts` — live contract for what a log-only subroutine may declare; the layer distinction that refuted the batch-unsatisfiability claim.
- `.claude/hooks/infrastructure/blueprint-resolution.ts` — live contract for how `artifact_root` is resolved and constrained per workspace scope.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — live surface that materializes the artifact root at repo root during activation.
- `.claude/hooks/types/contracts.ts` — closed `path_class` constant carrying `workspace-artifact-root`.
- `.claude/workflow/orchestrator/handoff-schema.md` — vocabulary source for `outputs`, the deliverable rule, the batch retention rule, and the log-only posture.
- `.claude/workflow/orchestrator/input-manifest.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/docs/input-manifests.md` — the three surfaces documenting `workspace-artifact-root` as input-side.
- `.claude/workspaces/*/blueprints/*.md` — the 13 live blueprints; 11 named-scope, 2 global.
- `.claude/workspaces/seo/manifest.yaml` — live manifest confirming `name`, `scope`, and `default_artifact_root` coincide for the concrete case.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — live blueprint carrying both reported phases and the D10 edit target.
- `.claude/skills/test-audit-technical-seo/SKILL.md` and `subroutines/phases/whole-skill-setup.md` — live contracts behind the preflight failure.
- `.claude/skills/dev-build-astro/SKILL.md` and its three sole-log subroutines — live counterexample proving skill posture must not outrank explicit targets.
- `.claude/skills/admin-activate-workspace/SKILL.md` — live no-selection `output-type: log` skill the bridge unblocks.
- `integrations/seo-spider/shared.ts` — live runtime that resolves and writes the declared artifact root.
- `.claude/hooks/tests/test-path-security-golden.ts` — live test pinning the policy's exact error string.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — live log-only coverage the posture suite extends.

## Doc/Code Tensions

- The seed states "there is no way for a contract to express 'log only'". False. `validateSubroutineOutputModes` plus `loadSubroutineHandoffOutputMode` implement it and `handoff-schema.md` L220/L229 document it. The real gap is threefold: unadopted markers, an exemption gated on a non-empty explicit selection, and the missing output-side artifact-root class (diverged).
- Blueprint frontmatter declares `artifact_root`, `blueprint-resolution.ts` resolves it, `ensure-spec-exists.ts` materializes it at repo root, and `integrations/seo-spider/shared.ts` writes there — while `validateOutputPathPolicy` admits only `.spec`/`.temp` prefixes and has no knowledge of the field. All 13 shipped blueprints declare a root the policy refuses (diverged).
- `path_class: workspace-artifact-root` is documented as an **input** manifest concept across `input-manifest.md`, `invoke-contract.md`, and `input-manifests.md`, yet its enforcement predicate is exactly the rule the output side needs. The concept is under-scoped in the docs relative to its applicability; D1 and W8 close this (diverged).
- Named-scope and global-scope blueprints are not symmetric. `validatePlacement` forces a named blueprint's artifact root to `${manifest.name}/`; global roots are declared per blueprint and are not derivable from the active workspace. `validateWorkspaceArtifactRoot` independently refuses `global` by name. The asymmetry is a settled framework decision, not a defect; D2 conforms to it (confirmed).
- Runtime derives the artifact root from the workspace manifest's `default_artifact_root` while `blueprint-resolution.ts` lets blueprint frontmatter override it. For named scope `validatePlacement` constrains the override to the identical value, so the two agree today; W7 asserts that agreement rather than assuming it (confirmed).
- The seed treats both facets as one class of refusal. They are separate functions on separate call paths — `validateOutputPaths` (path legality) and `validateHandoffOutputs` (field presence) — and the second already has a working escape hatch (confirmed).
- `checkSubroutineOutputPosture` inspects the subroutine's declared `outputs` list; `validateBatchOutputs` inspects the handoff envelope. Slot A's initial reading conflated them into a claimed unsatisfiable state. Both slots independently established the layer distinction and the claim was withdrawn (diverged from slot A's initial position, confirmed against live code).
- `seo-spider-preflight` declares no `subroutines` while the skill body selects `phases/whole-skill-setup` through prose local planning. The validator cannot observe a prose-selected target, and `validateBlueprintContinuity` refuses a handoff that supplies one the phase did not declare. The runtime target and the declared contract disagree; D10 closes the gap by declaring what already happens (diverged).
- `test-path-security-golden.ts` pins the exact string `outputs must target /.spec/ or /.temp/ directories`. Once a third class is admitted that message is false, and a stale message is itself a cause of the fabrication this issue exists to close (confirmed).
- `activeWorkspace()` caches its result in module scope. Any ambient artifact-root derivation inherits that caching, which matters for fixture runners constructing a temporary project root; the seed does not mention it (confirmed).

## Addendum Log

- 2026-08-07 — Imported from `issues/open/output-declaration-unrepresentable.md` through `consult-issue`. Seed grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Blueprint population re-derived independently: 13 blueprint files, all declaring a non-`.spec` artifact root.
- 2026-08-07 — Scope lock (operator, position interview): the legal artifact root is **derived ambiently** from the active workspace named by the root activation sentinel, never from a caller-supplied value. Coverage is `workspace_scope: named` blueprints only (11 of 13); global-scope roots (`docs/`, `fixture-extension-proof/`) stay refused and their gap is logged as a follow-up, not fixed here.
- 2026-08-07 — Scope lock (operator, position interview): the artifact-root class applies to `outputs.deliverable_path` and `outputs.deliverable_dir` only. `outputs.log_path` keeps the `.spec`/`.temp` allowlist unchanged.
- 2026-08-07 — Scope lock (operator, position interview): the deliverable facet extends the existing `handoff_output_mode: log-only` primitive by adopting it on the log-producing subroutines, plus a skill-level bridge exempting handoffs whose resolved skill declares `output-type: log`. No new output-contract mechanism is designed.
- 2026-08-07 — Scope lock (operator, position interview): acceptance criterion 6 asserts per shipped **blueprint phase** that at least one handoff encoding the validator accepts exists. It does not assert a per-subroutine standalone dispatch, which is not a real dispatch shape for multi-subroutine phases.
- 2026-08-07 — Round-2 classification under `orchestrator.rebuttal_rounds: auto`: **not required**. No real fork remained after round 1. Slot B adopted slot A's shared-predicate extraction over its own proposed resolver; slot A conceded slot B's preflight blueprint repair and explicit-target precedence; both slots independently withdrew slot A's batch-unsatisfiability claim on the same evidence. The sole remaining difference — whether a `produces` invariant test backs the no-selection posture branch — changes no observable behavior, because both positions implement the same rule there. Recorded as residual risk RR1 with an implementation-phase obligation rather than escalated. No frozen fork brief written; no round-2 responses required.
- 2026-08-07 — Planning synthesis complete. Decisions D1-D13 assigned. Merged plan takes the shared `workspace-artifact-root` predicate extraction from slot A, and the explicit-target posture precedence plus the `seo-spider-preflight` blueprint target repair from slot B. Slot A's preservation constraint that all blueprint declarations remain unmodified is superseded for exactly one phase by D10.
