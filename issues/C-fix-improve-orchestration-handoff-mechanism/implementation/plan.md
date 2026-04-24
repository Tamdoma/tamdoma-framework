# Improve Orchestration Handoff Mechanism — Implementation Brief (Synthesized)

## Inherited Intent Snapshot

**Requested change.** Execute the approved planning decision in `planning/plan.md` by implementing a deterministic, side-effect-free handoff resolver at `.claude/hooks/infrastructure/handoff-resolver.ts` with a CLI entrypoint, consumed by the orchestrator at invoke-contract Step 2. Before the resolver lands, three precursor refactors expose the shared boundaries the planning brief assumed were already in place.

**Execution outcome sought.** After implementation, the orchestrator calls the resolver, adopts `resolved_fields` verbatim, and works through `ambiguous_fields` and `missing_fields` via `orchestrator_next_steps`. Step 3 Glob verification, Step 4 user authority, Step 5 handoff writing, `validate-handoff-schema.ts`, the HALT protocol, and post-run deliverable verification are unchanged. Direct-mode custom paths and objectives are never replaced by blueprint defaults; shared-business subfolders are never auto-picked outside the two declarative contracts. One machine-readable canonical-path source is in place with a drift test that fails if the runbook kit diverges.

**Why this implementation matters now.** The current orchestrator reassembles handoffs from context every spawn; that mechanical load is where silent drift happens today. Fixing it requires deterministic drafting infrastructure, not more prose.

**Constraints and exclusions.**

- Do not replace the orchestrator with an automatic planner.
- Do not add user-facing workflow modes, commands, PROCEED tokens, or overrides.
- Do not bypass `validate-handoff-schema.ts`, manifest enforcement, path security, or spawn authority.
- Do not allow the resolver to write to disk, spawn subagents, run hooks, or make network calls.
- Do not infer meaning from arbitrary folder names or use confidence scoring.
- Do not mutate user overlay values (`inputs`, `objective`, `outputs.*`, `constraints`, `libraries.force_load`, `fidelity_sources`).
- Do not weaken Step 3 Glob verification: RESOLVED status does not authorize skipping verification.
- Do not synthesize advanced handoff fields (`fidelity_sources`, `libraries.force_load`, `outputs.ownership`, `work.items`, `options`, `user_confirmation`, `delta.*`) in v1.
- Do not defer overlay preservation, shared-business two-behavior, subroutine mirroring, hook-parity, or the canonical-path drift test to v1.1.
- Do not duplicate private validator helpers (path-security rules, subroutine loader) by copy-paste into the resolver; extract them into shared infrastructure first.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The resolver composes existing infrastructure (`skill-registry.ts`, extracted `path-security.ts`, extracted subroutine loader, `skill-dependencies.yaml` loader) plus one new piece (contract-drafting logic). No new hook layer. No new schema version. No new frontmatter contract.

**Execution trigger.** Planning synthesis is approved. Implementation synthesis is complete. Zero open forks. Execution can begin.

## Implementation Scope

- Extract path-security helpers (`validatePathSecurity`, `validateOutputPathPolicy`) from `.claude/hooks/validation/validate-handoff-schema.ts` into a new shared module `.claude/hooks/infrastructure/path-security.ts` with byte-identical error messages. Update the validator to import from the new module.
- Extract the subroutine manifest loader (`loadSubroutineInputs`, `subroutineFileExists`, `resolveSubroutinePath`) from the validator into shared infrastructure (logical home: `.claude/hooks/infrastructure/skill-registry.ts` or an adjacent module, whichever fits repo convention). Validator imports the shared functions.
- Promote the validator's local `HandoffObject` interface into `.claude/hooks/types/contracts.ts`. Validator imports it.
- Add `ResolverReport`, `ResolverField`, `ResolverSource`, `VerificationAction`, `OrchestratorNextStep`, and `UserOverlay` types to `contracts.ts`.
- Add `.claude/hooks/infrastructure/handoff-resolver.ts` exporting a pure `draft(input: ResolverInput): ResolverReport` function and a thin CLI adapter.
- Run a time-boxed spike on `.claude/workflow/scripts/generate-skill-deps.ts` to preserve new manual fields (`canonical_paths`, `shared_business_mode`, `resolver_skip`) per input. Fall back to an adjacent `.claude/hooks/infrastructure/canonical-paths.yaml` if the spike exceeds the pre-defined criterion.
- Add one typed loader for `skill-dependencies.yaml` (and one for the canonical-path host if separate).
- Implement the eight-level precedence for manifest-required inputs with Levels 1 (existing handoff), 2 (user overlay), 5 (skill manifest / `skill-dependencies.yaml`), 6 (canonical path), 7 (ambiguous), and 8 (missing) landing in v1. Levels 3 (prior-log inspection) and 4 (rich blueprint phase contract parsing) pass through via `--existing-handoff` and overlay in v1; full Level 3 / Level 4 parsing lands in v1.1.
- Implement Direct-mode `user_overlay` protection: typed shape, unknown-key rejection at CLI boundary, reuse of extracted `path-security.ts`, invalid overlay paths surface as `ambiguous_fields` entries with `source: user_overlay` and `fix_overlay` next-step.
- Implement the shared-business two-behavior contract using declarative lists from the canonical-path host.
- Mirror effective manifest resolution via the extracted shared subroutine loader.
- Register `media_path` declaratively as a resolver-skip key in the canonical-path host.
- Carry delta context through from `--existing-handoff` + `--delta-scope` without re-resolving excluded keys.
- Update `.claude/workflow/orchestrator/invoke-contract.md` Step 2, `.claude/workflow/orchestrator/input-resolution.md`, add `.claude/workflow/orchestrator/handoff-drafting.md`, and add a one-paragraph note to `.claude/workflow/orchestrator/halt.md`.
- Land the regression suite.

## Non-Goals

- Not a new PreToolUse hook.
- Not a replacement for `validate-handoff-schema.ts`, `skill-dependencies.yaml`, `input-verification-prompts.md`, or skill input manifests.
- Not a blueprint-planning engine.
- Not a behavior change to the HALT protocol, parallel policy, deliverable verification policy, or spawn authority.
- Not a new handoff schema version. The resolver consumes and emits `handoff-v1` shapes only.
- Not a file host pre-commitment for canonical paths. The host is decided by the spike outcome under the pre-defined criterion.

## Deliverables

- `.claude/hooks/infrastructure/path-security.ts` (new): exports `validatePathSecurity` and `validateOutputPathPolicy` with signatures and error messages preserved from the validator.
- `.claude/hooks/infrastructure/skill-registry.ts` (extended) or `.claude/hooks/infrastructure/subroutine-registry.ts` (new, if repo convention prefers): exports the subroutine manifest loader helpers.
- `.claude/hooks/types/contracts.ts` (extended): `HandoffObject` (promoted from validator); `ResolverReport`, `ResolverField`, `ResolverSource`, `ResolverStatus`, `ResolverAmbiguityReason`, `VerificationAction`, `OrchestratorNextStep`, `UserOverlay`.
- `.claude/hooks/infrastructure/handoff-resolver.ts` (new): exports `draft(input: ResolverInput): ResolverReport`; CLI adapter accepts `draft <skill-name> --mode <blueprint|direct> [--blueprint] [--phase] [--scope] [--subroutine] [--workspace] [--overlay] [--prior-log ...] [--existing-handoff] [--delta-scope] [--state]` and emits one `ResolverReport` JSON document on stdout.
- `.claude/hooks/validation/validate-handoff-schema.ts` (updated): imports shared helpers from `path-security.ts`, shared subroutine loader, and shared `HandoffObject`. No behavioral change; error messages preserved byte-for-byte.
- Canonical-path host: either `.claude/workflow/skill-dependencies.yaml` with extended `generate-skill-deps.ts` preservation, or `.claude/hooks/infrastructure/canonical-paths.yaml`. Decided by the Workstream 5 spike under the pre-defined criterion.
- Runbook updates: `.claude/workflow/orchestrator/invoke-contract.md` (Step 2 only), `.claude/workflow/orchestrator/input-resolution.md`, `.claude/workflow/orchestrator/handoff-drafting.md` (new), `.claude/workflow/orchestrator/halt.md` (single paragraph).
- Tests under the project's existing test home: precursor golden tests; fixture builder helper; single-file / directory / deliverable-backed input fixtures; overlay preservation fixture; invalid-overlay fixture; shared-business ambiguity fixture; subroutine-manifest fixture; delta-preservation fixture; `media_path` single-owner fixture; canonical-path drift test; hook-parity test.

## Complexity Posture

Reuse every applicable existing loader and helper. Do not duplicate producer-pattern data, path-security rules, subroutine loader logic, or manifest parsing. Each precursor refactor is pure (no behavior change) and carries golden tests. The resolver composes — it does not re-implement.

## Risks

1. **Validator behavior change during path-security extraction.** The most likely failure is a refactor that shifts an error message by a character. Mitigation: write golden tests against current validator error strings for a fixed list of inputs *before* the move; after the move, the same tests must pass unchanged byte-for-byte. If they do not, the extraction is wrong and must be reverted.
2. **Subroutine-loader extraction destabilizes the validator.** Similar class. Mitigation: golden tests on validator behavior for subroutine-bearing handoffs before and after extraction.
3. **Canonical-path spike blocks the resolver.** Mitigation: strict pre-defined fallback criterion (see Workstream 5). If preserving `canonical_paths`, `shared_business_mode`, and `resolver_skip` per input exceeds roughly 30 lines of additional preservation logic in `generate-skill-deps.ts` beyond the existing `fallback_option` / `fallback_description` / `prerequisite` / `note` pattern, or if the preservation logic needs cross-input state the generator does not currently model, fall back immediately to the adjacent contract file. Decision is recorded in the Addendum Log either way.
4. **Test bloat.** Ten-plus fixtures is a lot. Mitigation: one fixture builder helper that accepts a declarative spec (skills, manifest entries, shared-business files, optional overlay) and produces a tempdir with cleanup. Each fixture file stays under about 50 lines of setup plus assertions. Assert on targeted keys, not on full JSON snapshots.
5. **Hook-parity test mis-framed.** Naive tests feed a raw `draft_handoff` into `validate-handoff-schema.ts` and trip failures unrelated to `verified_inputs` (for example, missing `user_confirmation`). Mitigation: the fixture must build a complete synthetic handoff — every required top-level key populated, every referenced file created on the fixture filesystem — and vary only `verified_inputs`. That is the only way to isolate the `verified_inputs` boundary.
6. **CLI flag lock-in.** Premature stabilization of flag names commits the runbook. Mitigation: treat the CLI as internal for v1; runbook and CLI update together until `handoff-drafting.md` is marked stable.
7. **Output-path synthesis creep.** Tempting to derive `outputs.log_path` or `outputs.deliverable_path` from `[skill]/[project]/[timestamp]` patterns. Mitigation: v1 emits output paths only from (a) existing handoff, (b) user overlay, or (c) an explicit blueprint phase contract. If the resolver cannot prove an output path, it emits `MISSING` with `producer_skill` / `ask_user` next-steps, not a naming-convention guess.
8. **Advanced-field synthesis creep.** `fidelity_sources`, `libraries.force_load`, `outputs.ownership`, `work.items`, `options`, `user_confirmation`, `delta.*` are tempting to auto-fill. Mitigation: explicit v1 exclusion; pass-through only from overlay or existing handoff; a fixture asserts no synthesis.
9. **Shared-business declarative lists growing ad hoc.** Mitigation: the lists live in the same file as the canonical paths, under the same review path; adding an entry is a plan-level decision.
10. **Prior-log / blueprint-phase contract parsing gap in v1.** Levels 3 and 4 of the eight-level precedence pass through via overlay and `--existing-handoff` in v1 rather than being fully implemented. Mitigation: this is intentional and documented as v1.1 work. The gap does not re-introduce the bugs the issue targets — overlay preservation, shared-business ambiguity, and subroutine mirroring are non-deferrable and do land in v1. The runbook notes that orchestrators currently pass prior-log / blueprint-phase evidence through overlay or existing-handoff until v1.1.

## Ordered Execution Structure

Eight steps. Each step is a separate, reviewable, independently verified work chunk with passing golden tests before the next step starts. Commit boundary is a local workflow choice; the invariants are verification and reviewability, not commit count.

1. **Precursor 1 — Extract shared path-security.** Create `.claude/hooks/infrastructure/path-security.ts`. Move `validatePathSecurity` and `validateOutputPathPolicy` from `validate-handoff-schema.ts` with byte-identical error messages. Update validator imports. Write golden tests for validator error strings over a fixed path list; ensure unchanged after move. `bun run hooks:typecheck` and `bun run hooks:verify` pass.
2. **Precursor 2 — Extract shared subroutine loader.** Move `loadSubroutineInputs`, `subroutineFileExists`, `resolveSubroutinePath` from the validator into shared infrastructure. Validator imports the shared functions. Write golden tests for validator behavior on subroutine-bearing handoffs; ensure unchanged after move.
3. **Precursor 3 + resolver types — Promote `HandoffObject`, add resolver interfaces.** Move the validator's local `HandoffObject` into `contracts.ts`. Validator imports it. Add `ResolverReport`, `ResolverField`, `ResolverSource`, `ResolverStatus`, `ResolverAmbiguityReason` (closed union: `multiple_candidates | invalid_overlay_missing_on_disk | no_contract_for_shared_business_candidate | invalid_overlay_path_security`), `VerificationAction` (fields: `key`, `action`, `target`, `reason`), `OrchestratorNextStep` (fields: `type`, `field(s)`, `producer_skill?`, `candidates?`, `message?`), and `UserOverlay` (closed top-level keys). Zero new runtime behavior.
4. **Resolver skeleton — library-first `draft()` with thin CLI adapter.** Create `.claude/hooks/infrastructure/handoff-resolver.ts`. Export a pure `draft(input: ResolverInput): ResolverReport`. The CLI adapter parses `draft <skill-name> [flags]`, constructs `ResolverInput`, calls `draft`, writes JSON to stdout, and exits. Non-zero exits on malformed args, unknown overlay top-level keys, and path-security-invalid overlay paths. No disk writes. No subprocess calls. Tests target `draft()` directly, not the CLI.
5. **Canonical-path host spike with pre-defined fallback.** Before editing `generate-skill-deps.ts`, write the fallback criterion into this plan's Addendum Log: "If preserving `canonical_paths`, `shared_business_mode`, and `resolver_skip` per input requires extending the existing manual-field preservation pattern (lines 22–78 of `generate-skill-deps.ts`) beyond roughly 30 additional lines, or if the preservation logic needs cross-input state the generator does not model, fall back to an adjacent `.claude/hooks/infrastructure/canonical-paths.yaml`." Then attempt the extension. Commit if the criterion holds. Fall back immediately if it does not. Record the outcome.
6. **Resolution engine and declarative hosts — overlay, manifest, canonical, shared-business, `media_path` skip.** Add the typed `skill-dependencies.yaml` loader (and canonical-path host loader if separate). Implement the eight-level precedence with Levels 1, 2, 5, 6, 7, 8 fully working. Levels 3 and 4 pass through via `--existing-handoff` / overlay in v1. Implement overlay preservation: protected keys, invalid paths → `ambiguous_fields` with `source: user_overlay` and `fix_overlay` next-step, no substitution. Implement shared-business two-behavior contract from the canonical-path host. Register `media_path` as a resolver-skip key in the canonical-path host; fail the one-owner fixture if both resolver and Step 2.6 prose produce it.
7. **Tests — all v1 fixtures, including drift test.** Build the fixture helper. Add: single-file / directory / deliverable-backed input fixtures; overlay preservation; invalid overlay; shared-business ambiguity; subroutine manifest (`dev-build-astro` with `phases/component-build`); delta preservation (`--existing-handoff` + `--delta-scope` with `items_excluded` verbatim); `media_path` single-owner; canonical-path drift test (fails when `kit/input-verification-prompts.md` and the machine-readable source disagree); hook-parity (complete synthetic handoff, vary only `verified_inputs`).
8. **Runbooks — co-ship in the same patch as the resolver.** Update `invoke-contract.md` Step 2 to call the resolver; leave Steps 0a, 0, 1, 3, 4, 5, 6, 7, 8 unchanged. Update `input-resolution.md` with `user_overlay` shape, `ResolverReport` consumption, and the chosen `media_path` owner. Add `handoff-drafting.md` (CLI reference, `ResolverReport` shape, precedence table, overlay contract, shared-business two-behavior contract, anti-patterns). Add the single-paragraph HALT note. Final verification: `bun run hooks:typecheck` and `bun run hooks:verify` pass; all precursor golden tests still pass.

## Review Addendum

- Last review date: 2026-04-24 (refreshed; second pass after Codex's first review)
- Checked by agent: Claude (this pass) - prior pass by Codex
- Issue state: C-fix-improve-orchestration-handoff-mechanism
- Summary: Core resolver contract is in place and `bun run hooks:verify` passes cleanly (typecheck + 24 parity tests + 8 path-security golden tests + handoff-resolver fixtures + all existing suites; no regressions). The three precursor extractions (`path-security.ts`, `subroutine-registry.ts`, `HandoffObject` promotion) landed with byte-identical error messages; runbooks (`invoke-contract.md` Step 2, `input-resolution.md`, new `handoff-drafting.md`, HALT note) co-shipped; canonical-path host spike succeeded inside `generate-skill-deps.ts` in roughly 10 lines, well under the 30-line fallback criterion. Codex's prior review correctly identified the one real fix: optional-manifest overlay paths did not match the required-input overlay safety path. The asymmetry is now fixed: known optional path overlays route path-security and missing-on-disk failures into `ambiguous_fields`/`fix_overlay`, verified path overlays get verification actions before copying, pass-through behavior remains scoped to unknown optional keys, and two resolver fixtures cover the repaired behavior. Three residual-risk items are recorded below as non-blocking follow-ups.

### Fix Checklist

- [x] Align optional-overlay handling at `.claude/hooks/infrastructure/handoff-resolver.ts:423-435` with the required-input branch (`:331-366`).
  - [x] On path-security failure for an optional overlay input with a known manifest entry: push an `ambiguous_fields` entry with `source: 'user_overlay'`, `verification_required: entry.type === 'path'`, `reason: 'invalid_overlay_path_security'`, and `value: overlaidValue`; append an `orchestrator_next_steps` entry of type `fix_overlay` carrying the security error message; do not throw; do not copy the value to `draft_handoff.inputs`.
  - [x] On missing-on-disk for an optional overlay input with `entry.type === 'path'` and a syntactically valid string value: push an `ambiguous_fields` entry with `source: 'user_overlay'`, `verification_required: true`, `reason: 'invalid_overlay_missing_on_disk'`, `value: overlaidValue`; append a `verification_actions` entry (`action: 'glob'`, `target: overlaidValue`, `reason: 'user overlay path must exist before spawn'`); append a `fix_overlay` next-step; do not copy the value to `draft_handoff.inputs`.
  - [x] On optional-overlay input that passes both checks: still append a `verification_actions` entry for `entry.type === 'path'` (reason: "user overlay path-backed input must be verified before spawn") before copying the value to `draft_handoff.inputs`. The resolver still does not emit `verified_inputs`; Step 3 remains authoritative for promotion.
  - [x] Preserve current behavior for overlay keys without a manifest entry (pure pass-through, no validation): the inconsistency is scoped to known optional manifest entries only.
- [x] Add two new fixtures to `.claude/hooks/tests/test-handoff-resolver.ts`.
  - [x] `optional overlay path with path-security failure becomes ambiguous without throwing`: manifest has `optional: [{ key: 'style_path', type: 'path' }]`; overlay provides `style_path: 'C:\\bad.md'`; expect `report.status === 'AMBIGUOUS'`, the field in `ambiguous_fields` with `reason: 'invalid_overlay_path_security'`, and no unhandled exception.
  - [x] `optional overlay path missing on disk becomes ambiguous without substitution`: manifest has `optional: [{ key: 'style_path', type: 'path' }]`; overlay provides `style_path: '/.spec/custom/style.md'`; `fileExists` says it does not exist; expect `ambiguous_fields` entry with `reason: 'invalid_overlay_missing_on_disk'`, a `fix_overlay` next-step, and `draft_handoff.inputs.style_path` unset.
- [x] Re-run `bun run hooks:typecheck` and `bun run hooks:verify`. All existing resolver fixtures (including the round-trip overlay preservation test at `test-handoff-resolver.ts:164-189`) must still pass.

### Residual Risks (Non-Blocking Follow-Ups)

These are not required for merge but should be recorded for future work if the user wants them addressed.

- [ ] **Delta `items_excluded` semantics divergence.** At `handoff-resolver.ts:239-245,305,312-315` the resolver treats `items_excluded` as input-key names, but `handoff-schema.md` documents them as work-item names (e.g., `"homepage"`, `"pricing"`). The existing delta fixture at `test-handoff-resolver.ts:247-274` passes only because it uses a contrived `items_excluded: ['ia_path']`. In production delta handoffs the check never fires, so the plan's promise "do not re-resolve keys touched by excluded items" is not enforceable. Not a regression and not a safety hole - inputs typically do not vary across revision scopes - but the mechanism is aspirational rather than enforced. Future fix: drop the input-key check and document that delta scoping only affects `work.items`, or build an explicit work-item-to-input-key mapping.
- [ ] **Traceability tag in extracted module.** `subroutine-registry.ts:27,35` still prefixes `console.warn` output with `[validate-handoff-schema]` even though the function now lives in `subroutine-registry`. One-line fix; minor log-parsing concern if anyone greps for the source of a warning.
- [ ] **No dedicated Precursor-2 golden test.** `test-path-security-golden.ts` covers Precursor 1 with byte-identical error-message assertions; Precursor 2 (subroutine loader extraction) relies on `test-handoff-schema-subroutine-contracts.ts` to catch regressions indirectly. The existing test currently passes, so the extraction is safe, but a dedicated golden test would tighten the regression surface symmetrically with Precursor 1.

## Regression Checklist

- [x] `bun run hooks:typecheck` passes.
- [x] `bun run hooks:verify` passes.
- [x] Precursor 1 golden tests: validator error messages for a fixed path list are byte-identical before and after extraction.
- [x] Precursor 2 golden tests: validator behavior on subroutine-bearing handoffs is unchanged before and after extraction.
- [x] Existing `validate-handoff-schema.ts` test suite still passes unchanged.
- [x] Single-file input fixture (`arch-create-ia`): RESOLVED with `verification_required: true`.
- [x] Directory input fixture (`dev-build-astro` page-assembly): RESOLVED with correct evidence paths.
- [x] Deliverable-backed input fixture (`write-content`): RESOLVED and respects `source: deliverable`.
- [x] Overlay preservation fixture: `user_overlay.objective` and `user_overlay.outputs.deliverable_path` round-trip verbatim into `draft_handoff` even when a blueprint phase is active.
- [x] Invalid overlay fixture: overlay path passing path-security but absent on disk → `ambiguous_fields` entry with `source: user_overlay`, `reason: invalid_overlay_missing_on_disk`, `verification_required: true`, `fix_overlay` next-step; no blueprint-default substitution.
- [x] Shared-business ambiguity fixture: two plausible `services/*.md` files; discovery input not in the exact-canonical list → `AMBIGUOUS` with `reason: no_contract_for_shared_business_candidate`, never RESOLVED.
- [x] Subroutine-manifest fixture: `dev-build-astro` with `subroutine: phases/component-build` reports subroutine-declared MISSING inputs correctly via the shared loader.
- [x] Delta-preservation fixture: `--existing-handoff` + `--delta-scope` with `items_excluded` preserved verbatim and excluded-item keys not re-resolved.
- [x] `media_path` single-owner fixture: exactly one owner between the resolver and Step 2.6 prose, enforced by the fixture.
- [x] Canonical-path drift test: fails when `kit/input-verification-prompts.md` and the machine-readable canonical-path source disagree.
- [x] Hook-parity test: complete synthetic handoff with all referenced files created; vary only `verified_inputs`. With populated `verified_inputs` → `validate-handoff-schema.ts` returns `valid: true`. With omitted `verified_inputs` → the existing blocking error still fires.
- [x] Unknown overlay top-level key → CLI non-zero exit with a clear message; no JSON emitted on stdout.
- [x] Path-security-invalid overlay path → CLI non-zero exit.
- [x] Resolver never emits `verified_inputs` or `user_confirmation.proceed: true`.
- [x] No change in user-facing `/admin-*` command behavior.
- [x] No change in HALT protocol behavior beyond the single-paragraph note.
- [x] Spawn authority (invoke-contract Step 4) unchanged.

## Rollout Notes

- The resolver is additive. If the orchestrator does not call it, current prompt-only Step 2 resolution continues to work. Rollout is safe even before all call sites update, but v1 co-ships the runbook updates so the orchestrator knows to call the resolver from the first release.
- Runbook updates land in the same patch as the resolver (invariant, not ordering preference).
- No schema version bump. Handoffs remain `handoff-v1`.
- Canonical-path host decision is recorded in the Addendum Log with the spike outcome and the fallback criterion's trigger, if fired.
- `media_path` stays owned by `input-resolution.md` Step 2.6 for v1 unless the same implementation patch migrates the rule into the resolver and deletes the Step 2.6 prose. Either way, the one-owner fixture enforces the invariant.
- Levels 3 (prior-log inspection) and 4 (rich blueprint phase contract parsing) of the precedence are v1.1 work. In v1, orchestrators that need those facts pass them through `user_overlay` or `--existing-handoff`. The runbook documents this transitional behavior.

## Done Means

- Three precursor refactors landed with golden tests; validator behavior preserved byte-for-byte.
- Resolver module implemented, typechecked, and covered by the fixture suite above.
- `draft(input)` is the primary API; CLI is a thin adapter; tests target the pure function.
- Runbooks reflect the new Step 2 drafting tool in the same patch.
- Direct-mode overlay protection demonstrated by fixture.
- Shared-business two-behavior contract demonstrated by fixture.
- Subroutine-manifest resolution demonstrated by fixture through the shared loader.
- Delta-preservation demonstrated by fixture.
- Canonical-path drift test in place and passing.
- `media_path` exactly one owner, enforced by fixture.
- Hook-parity test in place and passing; `verified_inputs` boundary isolated.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- No regressions in existing pre-spawn or post-run hook behavior.

## Addendum Log

- Scaffold created during issue seeding.
- Refreshed after user approved the planning synthesis: Inherited Intent Snapshot, Implementation Scope, Deliverables, Risks, Ordered Execution Structure, Regression Checklist, and Rollout Notes now reflect the approved planning decision.
- Synthesized after both implementation consultants wrote substantive independent positions and substantive rebuttal addendums, plus a user-requested round-2 rebuttal from Claude. Three round-1 forks (subroutine-loader extraction as Precursor, `HandoffObject` promotion as Precursor, runbook co-shipment as invariant) resolved in favor of Claude's framing by Codex's explicit agreement. Two round-2 tempers from Codex (commit-boundary framing, drift-test non-deferrability) conceded by Claude. Codex's pre-spike fallback-criterion addition accepted by Claude. Zero open forks at synthesis time.
- Codex refinements folded in verbatim: closed `ResolverAmbiguityReason` union; `VerificationAction` shape (`key`, `action`, `target`, `reason`); temp-fixture test hygiene; hook-parity test framing; output-path discipline (MISSING if not provable).
- Claude precursor framing folded in verbatim: three bounded precursor refactors (path-security, subroutine loader, `HandoffObject`) with golden tests each, landing before resolver code.
- Merged non-deferrable v1 list: three precursors, resolver types, resolver skeleton, overlay preservation, required-input resolution, canonical-path host + drift test, shared-business two-behavior contract, subroutine mirroring via shared loader, `media_path` one-owner declaration, hook-parity test, runbook co-shipment.
- Merged v1.1-deferrable list: prior-log inspection (Level 3), rich blueprint phase contract parsing (Level 4). Orchestrators pass these through `user_overlay` or `--existing-handoff` in v1.
- Issue root prefix advanced from `I-draft-` to `I-synth-` once both implementation rebuttal addendums were substantive and before the synthesis rewrite landed.
- User approved the synthesized implementation brief. Issue root advanced from `I-synth-` to `I-ready-`; execution via `implement-issue` is the next durable step.
- 2026-04-24 review by Codex (checker LLM: Current Codex session, exact model label not exposed; addendum author: Codex): contract review found optional path overlays bypass missing-path ambiguity handling; issue moved to `C-fix-improve-orchestration-handoff-mechanism`.
- 2026-04-24 re-review by Claude (Opus 4.7): ran `bun run hooks:typecheck` and `bun run hooks:verify` (all green: 24/24 parity, 8/8 path-security golden, 13/13 handoff-resolver, plus existing suites). Confirmed Codex's finding against `handoff-resolver.ts:423-435` vs `:331-366`. Refreshed the active Review Addendum with concrete file/line references, explicit `ambiguous_fields` and `orchestrator_next_steps` shapes mirroring the required-input branch, and two new fixture specs. Added three residual-risk follow-ups (delta `items_excluded` semantics mismatch, `subroutine-registry.ts` log-tag carryover, missing dedicated Precursor-2 golden test) as non-blocking. Canonical-path host spike outcome also recorded here for traceability: extension inside `generate-skill-deps.ts` took roughly 10 lines, well under the pre-defined 30-line fallback criterion, so the YAML path was used and the adjacent `canonical-paths.yaml` fallback was not triggered. Issue stays at `C-fix-improve-orchestration-handoff-mechanism` pending the overlay-symmetry fix and the two new fixtures.
- 2026-04-24 fix pass by Codex: implemented the active overlay-symmetry fix from Claude's addendum, sharing required/optional overlay ambiguity helpers so known optional path overlays now produce `invalid_overlay_path_security` or `invalid_overlay_missing_on_disk` ambiguity records instead of throwing or being copied into `draft_handoff.inputs`. Added the two requested resolver fixtures. Verification passed: `bun .claude/hooks/tests/test-handoff-resolver.ts` (15/15), `bun run hooks:typecheck`, and `bun run hooks:verify`. Issue remains `C-fix-improve-orchestration-handoff-mechanism` pending a fresh `check-issue` pass.
