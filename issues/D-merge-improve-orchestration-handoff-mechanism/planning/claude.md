# Claude — Planning Consultant File

# Position

The seeded brief is correct on the big call: frame this as a **resolver, not a compiler**, and make the resolver strictly contract-backed. A deterministic "compiler" that tries to answer every handoff key would smuggle heuristics into places the framework has deliberately left sparse (notably `/.spec/shared/business/*`). A purely prose "orchestrator rule" would not move the needle, because the current orchestrator already tries to be that — and the failure mode the user is describing is exactly "human-context-reassembly drift."

My independent position is that the resolver must be implemented as a **deterministic, side-effect-free drafting tool that the orchestrator calls at invoke-contract Step 2, not as a new enforcement layer and not as more runbook prose**. In shape, it is the spiritual analog of `skill-registry.ts manifest`: small, callable (`bun ... handoff-resolver.ts draft <skill> ...`), JSON-in / JSON-out, and reusable across orchestrator prompts, subagents, and test fixtures.

Three non-negotiables that the brief already implies but I want to harden explicitly:

1. **RESOLVED is a draft-time classification, never a verification substitute.** The resolver may mark a path field `RESOLVED` with source `canonical_path` or `prior_log`, but `verified_inputs` is still populated *only* after the orchestrator performs Step 3 Glob verification against the live filesystem. `validate-handoff-schema.ts` already blocks spawns that omit `verified_inputs` for manifest-declared path/deliverable inputs, and that behavior must stay unchanged. RESOLVED accelerates drafting; it does not retire Step 3.
2. **Direct-mode user input must enter the resolver as a structured overlay, not as free-form prompt context.** The current overwrite bug exists because custom paths and custom objectives survive only as natural-language remarks in the orchestrator's scratch state. The resolver must accept an explicit `user_overlay` object (keys: `inputs.*`, `objective`, `outputs.deliverable_path`, `outputs.deliverable_dir`, `outputs.log_path`, `constraints.*`, `libraries.force_load`) and must refuse to resolve those keys from any other source. Anything in the overlay is RESOLVED with source `user_overlay` and is frozen.
3. **Shared-business resolution is *two* contracts, not one.** An exact-named input like `business_info_path` may resolve *only* to the exact canonical path the framework documents (`/.spec/shared/business/business/info.md`) after Glob confirmation. A broad discovery input like the receiving side of a category-aware skill may take the shared-business root whole. No other shared-business subfolder may ever become a RESOLVED value: multiple candidates → AMBIGUOUS; no candidates → MISSING. This is the "do not guess project shape" rule made mechanical.

Everything else flows from those three.

# Recommended Direction

## Where the resolver lives

`.claude/hooks/infrastructure/handoff-resolver.ts`, alongside `skill-registry.ts` and the other infrastructure loaders. Expose a CLI:

```bash
bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill-name> \
  --mode <blueprint|direct> \
  [--blueprint <name>] [--phase <name>] \
  [--workspace <name>] \
  [--overlay <json-file-or-inline>] \
  [--prior-log <path>]... \
  [--state <path>]
```

The CLI emits a single JSON document:

```jsonc
{
  "resolver_version": "1",
  "draft_handoff": { /* handoff-v1 shape with only RESOLVED keys filled */ },
  "resolved_fields": [
    {
      "key": "business_info_path",
      "status": "RESOLVED",
      "value": "/.spec/shared/business/business/info.md",
      "source": "canonical_path",
      "evidence_paths": ["/.spec/shared/business/business/info.md"],
      "verification_required": true
    }
  ],
  "ambiguous_fields": [
    {
      "key": "services_source_path",
      "status": "AMBIGUOUS",
      "candidates": [
        "/.spec/shared/business/services/categories.md",
        "/.spec/shared/business/services/plumbing.md"
      ],
      "source_reason": "multiple_shared_business_candidates",
      "disambiguator_required": "user_choice_or_skill_contract"
    }
  ],
  "missing_fields": [
    {
      "key": "design_system_path",
      "status": "MISSING",
      "required": true,
      "producer_skill": "design-create-design-system",
      "fallback_option": "use_smart_defaults",
      "fallback_scope": "task_only"
    }
  ],
  "verification_actions": [
    { "key": "business_info_path", "action": "glob", "target": "/.spec/shared/business/business/info.md" }
  ],
  "orchestrator_next_steps": [
    { "type": "ask_user",   "reason": "choose_services_source", "fields": ["services_source_path"] },
    { "type": "run_producer", "producer_skill": "design-create-design-system", "for_field": "design_system_path" }
  ]
}
```

## Precedence rules (first match wins, per field)

1. `existing_handoff_value` — the orchestrator may seed an existing handoff for revision/retry.
2. `user_overlay` — Direct-mode overlay object; frozen after placement.
3. `prior_verified_output` — a prior log or state entry that records a verified output from an earlier skill run in this workspace/blueprint.
4. `blueprint_phase_contract` — a blueprint phase that declares an input-to-prior-phase mapping.
5. `skill_manifest` / `skill_dependencies_yaml` — the `output_path_pattern` from `skill-dependencies.yaml` plus any format hints in the manifest.
6. `canonical_path` — exact paths from the canonical list (derived from `kit/input-verification-prompts.md` and named inputs in `skill-dependencies.yaml`).
7. `ambiguous_candidates` — if two or more sources above produce conflicting values, the field is AMBIGUOUS; the resolver lists candidates and emits a disambiguator hint.
8. `missing_required` — no source produced a value; required-from-manifest means MISSING with actionable `orchestrator_next_steps`.

The resolver does *not* use semantic similarity, path frequency, or prior-session history to rank candidates. "Most recent" is not a tiebreaker.

## Integration at invoke-contract Step 2

Update `invoke-contract.md` Step 2 to say:

> Load the skill manifest, construct the resolver overlay from Direct-mode user input (if any), and call `handoff-resolver.ts draft`. Adopt `resolved_fields` into the draft handoff verbatim. Work through `ambiguous_fields` and `missing_fields` using `orchestrator_next_steps` — run a producer, ask the user, or Glob for the missing artifact. Repeat the resolver pass after each newly-learned fact is added to the overlay.

Step 3 stays unchanged: every path-backed input is Glob-verified against the filesystem before `verified_inputs` is populated. The resolver annotates each RESOLVED path-backed field with `verification_required: true` so the orchestrator cannot skip the Step 3 pass.

Step 4 (user authority) stays unchanged: the resolver never emits `user_confirmation.proceed: true`. Spawn authority is still a user-typed PROCEED.

Step 5 (write handoff) stays unchanged: the orchestrator owns writing the JSON. The resolver only ever emits the draft to stdout.

## Runbook updates

- `invoke-contract.md` — Step 2 reference to the resolver; no change to Step 3/4/5.
- `input-resolution.md` — add a section describing the overlay shape and how to pass it; keep the manifest-first protocol, shared deliverable fallback, and media auto-resolution intact (media auto-resolution is a clean first candidate for being reframed as a RESOLVED-with-source-filesystem case inside the resolver instead of prose in Step 2.6).
- `handoff-drafting.md` (new) — the resolver CLI reference, the `ResolverReport` shape, the eight-level precedence, the two-behavior shared-business contract, and anti-patterns.
- `halt.md` — add a one-paragraph note explaining that pre-spawn resolver use should reduce (but not remove) the need for post-hoc HALT "check existing resources" work. Do not change the HALT protocol itself.

## Shared-business two-behavior contract

Introduce a small declarative list in the resolver (or, better, as fields in `skill-dependencies.yaml` so regeneration stays under `generate-skill-deps.ts` governance):

- `shared_business_exact_canonical`: maps an input key to one exact path. Examples (pulling from the current registry and canonical kit): `business_info_path → /.spec/shared/business/business/info.md`, `media_manifest_path → /.spec/shared/business/media/media-manifest.json`, `team_data_path → /.spec/shared/business/team/team-data.json`, `source_photos_path → /.spec/shared/business/media/photos/`, `brand_assets_path → /.spec/shared/business/brand/`.
- `shared_business_root_discovery`: marks inputs that legitimately receive the shared-business root because the receiving skill performs category-aware discovery.

Any shared-business path not in either list is never RESOLVED automatically. The resolver lists candidates as AMBIGUOUS (or emits MISSING if none exist) and hands back to the orchestrator.

## Regression coverage

- Three exemplar-skill fixtures (`arch-create-ia`, `dev-build-astro` page-assembly, `write-content`), each with a RESOLVED-only baseline, a Direct-mode overlay case, and a shared-business ambiguity case.
- A hook-parity test: take a `ResolverReport`-derived draft handoff, add synthetic `verified_inputs` as if Step 3 had run, feed it to `validate-handoff-schema.ts`, and assert `valid: true`. Repeat with `verified_inputs` omitted and assert the existing blocking error still fires.
- A Direct-mode overlay test: `user_overlay.objective = "..."` and `user_overlay.outputs.deliverable_path = "..."` must round-trip into `draft_handoff` unchanged even when a blueprint phase is active and would otherwise "help."
- A shared-business ambiguity test: place two plausible `services/*.md` files under `/.spec/shared/business/services/` and assert that a discovery input not in the exact-canonical list becomes AMBIGUOUS, never RESOLVED.

# Risks

1. **Resolver-as-shadow-verifier risk.** If the orchestrator treats `RESOLVED` as "Step 3 already happened," Step 3 becomes lip service and the `verified_inputs` contract weakens. Mitigation: the resolver annotates every path-backed RESOLVED field with `verification_required: true`; `input-verification-prompts.md` still lists per-input Glob/Read targets; a regression test asserts that Step 3 runs even on a RESOLVED-only draft. The runbook text explicitly says "RESOLVED does not retire Step 3."
2. **Canonical-path drift.** The canonical paths encoded in `kit/input-verification-prompts.md` are prose today. If the resolver derives them from a new machine-readable source, the two can diverge. Mitigation: extend `skill-dependencies.yaml` (the already-generated file) to own the canonical path contract; update `generate-skill-deps.ts` so the prose kit can be generated or validated from the YAML, not maintained twice.
3. **Overlay-shape drift.** If the overlay schema lives only in prose, orchestrator callers will pass ad-hoc keys that silently get dropped. Mitigation: encode the overlay shape as a TypeScript type in `.claude/hooks/types/contracts.ts` and validate it at the resolver CLI boundary; unknown keys produce a resolver error, not silent discard.
4. **Delta-handoff interaction.** `handoff-schema.md` already has a delta extension with its own `delta.base_handoff_id` and `items_in_scope` contract. The resolver should not silently re-resolve delta-excluded items. Mitigation: delta context enters the resolver as `--existing-handoff` + `--delta-scope`; the resolver keeps the excluded items in `draft_handoff.delta.items_excluded` verbatim and does not touch their keys.
5. **Subroutine input surfaces.** `validate-handoff-schema.ts` already loads per-subroutine input manifests from `subroutines/[partition]/[name].md`. The resolver must also consult these, or it will under-report MISSING fields on subroutine handoffs. Mitigation: mirror the subroutine manifest loader call in the resolver.
6. **Fidelity-sources and library-force-load surfaces.** These are prompt-facing and LLM-driven. The resolver should carry them through from `user_overlay` and from blueprint-phase contracts, but should not synthesize them. Mitigation: treat both as explicit overlay-only fields unless a blueprint phase contract says otherwise.
7. **Implementation-sprawl risk.** A resolver that tries to fill every advanced field (`work.items`, `options`, `fidelity_sources`, `libraries.force_load`) will reinvent half the blueprint system. Mitigation: keep the v1 resolver focused on `inputs`, `outputs.log_path`, `outputs.deliverable_path`/`deliverable_dir` (when the skill manifest declares them), and the core fields. Advanced fields are overlay-only in v1.
8. **Media auto-resolution overlap.** Step 2.6 of `input-resolution.md` currently describes `media_path` auto-resolution. If the resolver also does this but with slightly different rules, behavior drifts. Mitigation: reimplement `media_path` auto-resolution inside the resolver and delete it from Step 2.6, OR explicitly keep it in Step 2.6 and have the resolver skip `media_path`. Decide during synthesis.

# Simpler Alternative

Prose-only: codify the eight-level precedence, the overlay protection rule, and the shared-business two-behavior contract as a new section in `input-resolution.md`, and stop there. No new binary, no new CLI, no new JSON artifact.

**Cost vs. benefit.** Costs: essentially zero in code; the implementation phase becomes documentation-only. Benefits: some behavioral tightening, because the rules are now written down where the orchestrator can re-read them.

**Why I do not recommend this as the default.** The seeded brief's own framing answers this: the current spawn flow is *already* a prose contract that the orchestrator reassembles every spawn, and the user is reporting that mechanical drift is the dominant failure mode. Adding more prose against a drift problem is the wrong shape of intervention. A deterministic tool that the orchestrator runs every spawn and that outputs a structured, machine-checkable draft is the right shape — and the framework's prior investments (`skill-registry.ts`, `skill-dependencies.yaml`, `validate-handoff-schema.ts`) already demonstrate that this kind of lightweight infrastructure fits the codebase.

However: if the implementation cost of the resolver turns out to be heavier than expected (for example, canonical-path extraction requires changes to `generate-skill-deps.ts` plus the prose kit plus tests), the prose-only variant is a legitimate phase-1 fallback that leaves the structured resolver for a later pass. The planning synthesis should pick one.

# Checklist

- [ ] Approve the resolver placement as `.claude/hooks/infrastructure/handoff-resolver.ts` with a JSON-in/JSON-out CLI, not as a new hook or as pure runbook prose.
- [ ] Approve the `ResolverReport` shape (`draft_handoff`, `resolved_fields[]`, `ambiguous_fields[]`, `missing_fields[]`, `verification_actions[]`, `orchestrator_next_steps[]`).
- [ ] Approve the eight-level precedence (existing handoff → user overlay → prior verified output → blueprint phase contract → skill manifest/registry → canonical path → ambiguous → missing), with no ranking, frequency, or semantic-similarity tiebreakers.
- [ ] Approve the Direct-mode `user_overlay` schema (`inputs.*`, `objective`, `outputs.deliverable_path`, `outputs.deliverable_dir`, `outputs.log_path`, `constraints.*`, `libraries.force_load`) and the "never mutate overlay keys" rule.
- [ ] Approve RESOLVED as draft-time-only: the orchestrator still runs Step 3 Glob verification before promoting keys into `verified_inputs`; `validate-handoff-schema.ts` stays authoritative for `verified_inputs` coverage.
- [ ] Approve the two-behavior shared-business contract with explicit declarative lists (`shared_business_exact_canonical` and `shared_business_root_discovery`) stored in `skill-dependencies.yaml` under `generate-skill-deps.ts` governance.
- [ ] Approve the runbook update plan: `invoke-contract.md` Step 2 tweak, `input-resolution.md` overlay section, new `handoff-drafting.md`, and a one-paragraph `halt.md` note.
- [ ] Decide whether `media_path` auto-resolution stays in `input-resolution.md` Step 2.6 or moves inside the resolver (and pick one path to avoid double-execution).
- [ ] Decide whether canonical paths are promoted into `skill-dependencies.yaml` (owned by `generate-skill-deps.ts`) or remain prose-only in `kit/input-verification-prompts.md` (and accept the drift risk).
- [ ] Approve regression coverage: three exemplar-skill fixtures, a Direct-mode overlay test, a shared-business ambiguity test, and a hook-parity test against `validate-handoff-schema.ts`.
- [ ] Confirm scope exclusions: no `user_confirmation` mutation, no spawn authority mutation, no `outputs.ownership` resolution (that stays with the pre-execution hook chain), no advanced-field synthesis beyond `inputs` and output paths in v1, no user-facing command surface.
- [ ] Confirm the resolver is side-effect-free: no disk writes, no Task spawns, no hook invocations, no network calls.

## Rebuttal Addendum

Codex's independent planning position converges with mine on almost every structural decision: the resolver lives at `.claude/hooks/infrastructure/handoff-resolver.ts`, shares types with `.claude/hooks/types/contracts.ts`, reuses `skill-registry.ts` and `skill-dependencies.yaml`, emits a JSON `ResolverReport` with the same six fields, uses the same eight-level precedence, freezes Direct-mode overlay keys, splits shared-business into exact-named vs broad-discovery behavior, treats `RESOLVED` as draft-time-only, leaves `validate-handoff-schema.ts` authoritative, and keeps HALT / spawn authority / post-run verification conceptually unchanged. The planning phase does not have a fundamental architectural fork.

What follows is three categories: refinements Codex made that I accept, positions of mine that Codex left unaddressed and that I want to hold, and the remaining real forks for synthesis.

### Refinements I accept from Codex

1. **Overlay-validation-without-replacement.** Codex's Risk #5 is a real nuance my position implied but never stated: a `user_overlay` key is *authoritative against replacement* but not *magically valid*. The resolver must still run path-security validation on overlay paths, still check that overlay file paths exist on disk when Step-3-equivalent verification is cheap and in scope, and still surface invalid or missing overlay values as `orchestrator_next_steps` items — but it must never substitute a blueprint default or a canonical path for a bad overlay value. Concretely: if `user_overlay.inputs.business_info_path` points at `/.spec/shared/business/business/info.md` that does not exist, the resolver produces a report entry with `status: AMBIGUOUS` or a dedicated invalid-overlay status (my preference: keep three statuses, carry the diagnostic in `orchestrator_next_steps` with `type: "fix_overlay"`), *not* a RESOLVED value pointing elsewhere. Accept and fold into the plan.

2. **Path-security at the resolver boundary.** Related: Codex's phrase "authoritative only after path-security validation" is correct. The resolver should reuse the same path-security rules `validate-handoff-schema.ts` applies (no `..`, no absolute Windows, no UNC, no sensitive paths, repo-relative only) rather than re-implement them. This wants a shared helper — `paths.ts` already exists in the hook infrastructure, and the relevant constants / functions can be factored there if they aren't already. I'll record this as an implementation-phase reuse requirement.

3. **"Reuse existing loaders" discipline.** Codex's checklist items "Reuse `getSkillByName`, `getSkillInputs`, and existing path helpers instead of rescanning skill files independently" and "Read `.claude/workflow/skill-dependencies.yaml` through one typed loader; do not duplicate producer-pattern data in code" are tighter than my version. Accept verbatim.

4. **Staged delivery order, with one reorder.** Codex's five-phase sequence (types + required-input resolution → overlay preservation → registry/canonical-path → shared-business ambiguity → fixtures/hook-parity) is a good implementation-phase ordering. I want to reorder: **overlay preservation must ship in phase 1, not phase 2**. If phase 1 resolves manifest-required inputs without honoring the overlay, the first published version of the resolver can still overwrite Direct-mode custom paths with blueprint defaults — which is exactly the bug this issue exists to fix. Accept Codex's phasing with phases 1 and 2 collapsed into a single phase-1 delivery.

5. **Framing tightening: "the resolver is not an alternate validator."** Codex's framing here is slightly cleaner than mine. I want the synthesized brief to adopt that phrasing explicitly, since it sets the right tone for implementation review.

### Positions of mine Codex did not address

These are gaps, not disagreements. I want them preserved in the synthesized brief.

1. **Delta-handoff interaction is real.** `handoff-schema.md` has a full delta extension (`delta.enabled`, `base_handoff_id`, `items_in_scope`, `items_excluded`, `apply_to`), and `validate-handoff-schema.ts` already validates delta-handoff schema. The resolver must *not* silently re-resolve delta-excluded items — that would reintroduce the overwrite bug for revision and retry handoffs. My Risk #4 mitigation (take `--existing-handoff` + `--delta-scope` flags; keep `delta.items_excluded` and the keys those items touch unmodified) should be carried into the plan.

2. **Subroutine manifest loader must be mirrored.** `validate-handoff-schema.ts` already loads per-subroutine input manifests from `subroutines/[partition]/[name].md`. If the resolver reads only the top-level skill manifest, it will under-report MISSING fields on every subroutine-bearing handoff — and that's most of `dev-build-astro`'s real use (`prep/*`, `phases/component-build`, `phases/page-assembly`). The resolver must mirror the subroutine manifest loader call or wrap the existing helper. This is an implementation-phase gotcha worth naming in the plan.

3. **Media auto-resolution overlap is an unresolved decision.** `input-resolution.md` Step 2.6 currently auto-resolves `media_path` by Globbing `/.spec/shared/business/media/photos/`. If the resolver also does this with slightly different rules, behavior drifts; if neither does it, the current auto-resolution disappears silently. I flagged this as a planning fork (resolver-owned vs prose-owned); Codex's position does not resolve it. Synthesis needs to pick one — my vote is resolver-owned and delete Step 2.6 prose, because that keeps auto-resolution in the same mechanical layer as everything else the resolver does.

4. **Fidelity-sources and libraries.force_load.** Codex's checklist lists `libraries.force_load` as an overlay-protected key but does not mention `fidelity_sources`. The `handoff-schema.md` section on page-assembly authority (`canonical`/`intermediate`, structured entries) is prompt-facing LLM-driven context, and the resolver should carry these through from `user_overlay` and from blueprint-phase contracts without synthesizing them. I want `fidelity_sources` named alongside `libraries.force_load` as overlay-only in v1.

5. **Idempotent / re-callable resolver invocation.** The orchestrator will iterate: call resolver → surface AMBIGUOUS/MISSING to the user → gather answer → add to overlay → call resolver again → see what's still unresolved. That workflow only works if the resolver is purely a function of its inputs — no cached state, no hidden accumulation. I want the plan to record "resolver calls are pure and idempotent under the same input set."

6. **Canonical-path single-source-of-truth commitment.** My position says canonical paths should be promoted into `skill-dependencies.yaml` under `generate-skill-deps.ts` governance so the prose kit can be generated or validated from the YAML and drift becomes impossible. Codex warns about "duplicating contract sources" but does not commit to where the single source lives. This is a real fork — see below.

7. **Concrete CLI flag surface.** My position names the flags (`--mode`, `--blueprint`, `--phase`, `--workspace`, `--overlay`, `--prior-log`, `--state`). Codex describes inputs abstractly. Naming the surface helps testability and avoids ambiguous caller contracts. I want the synthesized brief to keep the concrete flag list so implementation-phase reviews can check for it.

### Real forks remaining for synthesis

These are the places where Codex's position and mine do not fully agree, or where a genuine decision is still pending. Synthesis should pick one per fork.

- **Fork A: canonical-path ownership.** Option 1 (my preference): promote canonical paths into `skill-dependencies.yaml` and extend `generate-skill-deps.ts` so the prose kit is validated or generated from the YAML. Single source of truth, zero drift. Higher v1 implementation cost. Option 2 (Codex's implied direction): resolver reads whichever existing surface currently holds each path (registry `output_path_pattern` for producer-backed keys; prose canonical kit for named static paths). Lower v1 cost; drift risk persists.

- **Fork B: `media_path` auto-resolution home.** Option 1 (my preference): move the Step 2.6 logic inside the resolver and delete the prose. Option 2: leave Step 2.6 as is, mark `media_path` as a resolver-skip key, document the split. Synthesis must pick one to avoid double-execution.

- **Fork C: phase 1 scope.** Option 1 (my preference): phase 1 ships types + required-input resolution + overlay preservation together. Option 2 (Codex's stated order): phase 1 ships only types + required-input resolution; overlay preservation is phase 2. Risk in option 2 is that phase 1 ships a resolver that can overwrite Direct-mode custom paths during its own brief lifetime.

- **Fork D: how the resolver reports invalid overlay.** Option 1: three statuses only (`RESOLVED` / `AMBIGUOUS` / `MISSING`); invalid overlay becomes `AMBIGUOUS` with a clear diagnostic in `orchestrator_next_steps`. Option 2: add a fourth status like `INVALID_OVERLAY`. I prefer option 1 — stick with three statuses, keep the diagnostic mechanism inside `orchestrator_next_steps` — to honor the seeded brief's explicit three-outcome contract.

Other than these four, Codex's position and mine agree, and the synthesized `plan.md` can adopt Codex's refinements wholesale while preserving the gaps I flagged above.

## Addendum Log

- Independent planning position written from the imported seed report plus live framework context: `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/input-resolution.md`, `.claude/workflow/orchestrator/input-manifest.md`, `.claude/workflow/orchestrator/kit/input-verification-prompts.md`, `.claude/workflow/orchestrator/kit/delta-handoff-checklist.md`, `.claude/workflow/orchestrator/halt.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/skill-dependencies.yaml`, and `.claude/hooks/validation/validate-handoff-schema.ts`. `planning/codex.md` was not read.
