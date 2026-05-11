# Position

The implementation should proceed, but the current `implementation/plan.md` is still a placeholder and should not be treated as the execution contract yet. My implementation position is therefore derived from the locked synthesized `planning/plan.md` plus a fresh host-codebase scan.

The right implementation shape is a thin integration layer over existing framework primitives:

- Generate `.claude/workspaces/seo/blueprints/satellite-network.md` through `meta-create-blueprint`; do not hand-author the manifest.
- Keep the manifest frontmatter schema-strict: `name`, `version`, `type`, workspace placement keys, and `phases` with only supported per-phase keys.
- Put rich orchestration semantics in manifest prose, runbook prose, handoff JSON, wrapper skill logic, ledger transitions, and tests.
- Expose operator commands as user-invocable skills under `.claude/skills/pbn-*/SKILL.md`, not as a new `.claude/commands/` tree.
- Keep `/admin-activate-workspace seo` plus `/admin-select-blueprint satellite-network` as the launcher path; do not add `/pbn-init`.
- Use the existing checkpoint-gate primitive for approval: checkpoint creation remains runtime-owned through `setCheckpointGate(...)`; `/pbn-approve` and `/pbn-reject` resolve the active gate through `resolveCheckpointGate({ action: "approve" })` and `resolveCheckpointGate({ action: "stop" })`.

Host-codebase fit checks support this direction:

- `.claude/skills/admin-select-blueprint/SKILL.md` already provides the framework-canonical blueprint launcher and records blueprint mode, selected manifest, first phase, and phase index.
- `.claude/skills/meta-create-blueprint/SKILL.md` explicitly owns blueprint generation and its pure-manifest convention.
- `.claude/schemas/blueprint.schema.yaml` does not support lifecycle, handoff, prerequisite, or command-table frontmatter fields.
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` already blocks later phase spawns until an existing checkpoint gate is resolved.
- `.claude/hooks/infrastructure/hook-state.ts` exposes `setCheckpointGate`, `getCheckpointGate`, and `resolveCheckpointGate`, with approval clearing the gate and advancing the phase.
- `.claude/hooks/userprompt/userprompt-controls.ts` is the trust boundary that maps user approval tokens to `resolveCheckpointGate`.
- Existing operator commands such as `admin-select-blueprint` and `admin-activate-workspace` are `user-invocable: true` skills with `disable-model-invocation: true`, which is the correct model for state-changing `/pbn-*` wrappers.

The implementation should not start by inventing a central "satellite orchestrator runtime." It should start by making the existing blueprint runtime, skill invocation contracts, ledger schema, and checkpoint gate carry the workflow. Any helper added for this leaf must be small, named after the specific missing primitive, and verified by tests.

# Recommended Direction

1. Rewrite `implementation/plan.md` during synthesis into a real execution contract before running `implement-issue`.

   The placeholder implementation brief is the only major process problem right now. It has no inherited intent, ordered steps, target surfaces, regression checklist, or verification commands. Codex and Claude can still write independent positions from the planning plan, but synthesis must promote the implementation brief into an execution-grade contract before anyone implements code.

2. Start with manifest generation, not wrapper code.

   Prepare the `meta-create-blueprint` handoff JSON first, with the 16-phase array, handoffs, checkpoint, prerequisites, and output path. Run the meta skill to create `.claude/workspaces/seo/blueprints/satellite-network.md`, then inspect and minimally patch only schema or prose drift that the generator cannot express correctly. This keeps the manifest aligned with the framework's own blueprint creation path.

3. Add the smallest framework helper only where the host lacks one: canonical hashing.

   `.claude/hooks/infrastructure/hash-canonical.ts` does not currently exist. Add it there because the plan needs one shared idempotency primitive and the infrastructure folder already hosts cross-cutting helpers such as phase actor and blueprint resolution. The helper should export a typed function usable by orchestrator-side tests and per-phase checks. It should normalize JSON by parse plus stable stringify, YAML by parse plus stable object ordering, Markdown/text by line-ending and trailing-whitespace normalization, and unknown binary or opaque files by byte hash.

4. Implement PBN operator commands as thin user-invocable wrapper skills.

   Create exactly these skill folders:

   - `.claude/skills/pbn-status/SKILL.md`
   - `.claude/skills/pbn-resume/SKILL.md`
   - `.claude/skills/pbn-approve/SKILL.md`
   - `.claude/skills/pbn-reject/SKILL.md`
   - `.claude/skills/pbn-drip/SKILL.md`
   - `.claude/skills/pbn-teardown/SKILL.md`
   - `.claude/skills/pbn-teardown-stage2/SKILL.md`
   - `.claude/skills/pbn-teardown-abort/SKILL.md`
   - `.claude/skills/pbn-mark-handoff/SKILL.md`
   - `.claude/skills/pbn-help/SKILL.md`

   State-changing wrappers should declare `user-invocable: true`, `disable-model-invocation: true`, `argument-hint`, and the bound `intent_id` in frontmatter or a stable header field. The wrappers should perform only precondition validation, call the owning skill or framework primitive, record the operator intent when appropriate, and trigger the status refresh path. They should not contain hidden orchestration DAGs.

5. Treat ledger and config schema updates as first-class coordination work.

   The live config schema currently lacks `strategy.audit_evidence_ttl_days` and `network_concurrency_cap`. The ledger schema already has many of the needed lifecycle states, but the implementation still needs to verify whether every planned field and transition is representable without `additionalProperties` failures. File or satisfy the Leaf 1 coordination asks before wrapper logic depends on new fields.

6. Keep status-report regeneration as orchestration glue, not manifest vocabulary.

   The stable-window debounce belongs in the wrapper/orchestrator layer that observes ledger transitions, not in the blueprint frontmatter. Implement it as a tested helper or command-side routine that invokes `cast-pbn-status-report` once after a quiet window and caps delay at 30 seconds. Tests should prove bursts coalesce and isolated transitions still render.

7. Build the integration fixture last, but design every earlier change to be fixture-testable.

   The fixture at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` should exercise the real blueprint and wrapper contract with fake deployer, fake domain purchaser, fixture clock, and fixture browser-core responses. It should not mock away the ledger, checkpoint gate, or manifest parsing, because those are the surfaces most likely to drift from the framework.

# Risks

1. High: The placeholder implementation plan can cause execution drift if implementation starts before synthesis rewrites it.

   Smallest safe fix: make implementation synthesis rewrite `implementation/plan.md` from this position, Claude's position, and rebuttals before `implement-issue` is run.

   Verification: `implementation/plan.md` has the inherited intent snapshot, concrete target files, ordered workstreams, regression checklist, verification commands, and rollout notes.

2. High: Approval wrappers can bypass the UserPromptSubmit trust boundary if they mutate checkpoint state directly or are model-invocable.

   Smallest safe fix: state-changing wrappers must be operator-only skills and call `resolveCheckpointGate` rather than inventing a ledger-only approval state.

   Verification: tests cover approve, reject/stop, stale audit refusal, and an attempted later-phase spawn while the gate is unresolved.

3. High: Schema drift can break the closed satellite-network contracts.

   Smallest safe fix: update or coordinate the closed JSON schemas before writing new fields such as audit TTL, gate timestamps, force-reset events, or new operator intent records.

   Verification: fixture ledgers and configs validate against `.claude/workspaces/seo/satellite-network/schemas/*.schema.json`.

4. Medium: `meta-create-blueprint` output may include unsupported or over-rich manifest prose/frontmatter.

   Smallest safe fix: validate generated frontmatter against `.claude/schemas/blueprint.schema.yaml` and keep all non-frontmatter orchestration details in prose/runbook/handoff JSON.

   Verification: `bun run skills:scan --json` and a targeted blueprint parse test both pass.

5. Medium: Hash canonicalization can accidentally treat meaningful edits as no-ops.

   Smallest safe fix: implement normalization per file type, not a universal string cleanup. Use parse-and-stable-reemit only for structured formats and preserve byte hashing for opaque files.

   Verification: unit tests cover byte-different semantically identical JSON/YAML, Markdown line-ending and trailing-whitespace normalization, meaningful content changes, and unknown-extension hashing.

6. Medium: The end-to-end fixture can become too synthetic to catch framework integration failures.

   Smallest safe fix: mock external services only. Keep real manifest parsing, real handoff shapes, real wrapper preconditions, real ledger writes, and real checkpoint-gate state.

   Verification: fixture failures name the phase, wrapper, ledger path, and expected state transition.

# Simpler Alternative

The simplest viable implementation is a "documented integration plus wrapper shell" pass:

- Generate the manifest through `meta-create-blueprint`.
- Add the runbook.
- Add the ten user-invocable wrapper skill files with strict preconditions and no internal runtime fork.
- Add `hash-canonical.ts` with unit tests.
- Add a narrow fixture covering launch, halt, approve, live no-op, and lifecycle isolation.

This would satisfy the core framework-alignment risks while deferring exhaustive partial-deploy and multi-site simultaneous-halt fixture cases to a follow-up. I do not recommend choosing this narrower path for the final leaf unless implementation time becomes the limiting factor, because Leaf 17 is the integration leaf and the planning acceptance criteria intentionally require broad end-to-end proof.

# Checklist

Implementation synthesis must preserve these items before execution:

- [ ] Replace the placeholder `implementation/plan.md` with an execution-grade plan derived from the synthesized planning brief.
- [ ] Confirm no `implementation/claude.md` content was used for this independent Codex position.
- [ ] Keep the issue root at `I-draft` until both implementation consultants have independent positions and rebuttal addendums.
- [ ] Generate `.claude/workspaces/seo/blueprints/satellite-network.md` through `meta-create-blueprint`.
- [ ] Record the meta-create-blueprint handoff JSON and run log in the implementation review addendum.
- [ ] Validate the generated manifest frontmatter against `.claude/schemas/blueprint.schema.yaml`.
- [ ] Ensure the manifest has exactly 16 build-sequence phases and no lifecycle rows.
- [ ] Ensure phase 1 is framework-canonical init inside the blueprint, not `/pbn-init`.
- [ ] Add no `.claude/commands/` tree.
- [ ] Add exactly ten `.claude/skills/pbn-*/SKILL.md` user-invocable command wrappers.
- [ ] Mark every state-changing wrapper `disable-model-invocation: true`.
- [ ] Bind every state-changing wrapper to the stable foundation `intent_id` vocabulary.
- [ ] Integrate `/pbn-approve` and `/pbn-reject` with `resolveCheckpointGate`.
- [ ] Refuse approval when `network_audit_completed_at` is stale against `strategy.audit_evidence_ttl_days`.
- [ ] Add or coordinate schema support for every new config and ledger field before use.
- [ ] Add `.claude/hooks/infrastructure/hash-canonical.ts`.
- [ ] Add tests for JSON, YAML, Markdown/text, meaningful content changes, and unknown-extension hashing.
- [ ] Implement halt-on-failure as ledger state plus preserved artifacts, not process-wide deletion or reset.
- [ ] Implement `/pbn-resume` default mode and force-reset mode with archive-not-delete behavior.
- [ ] Implement live and handed-off refusal for force-reset.
- [ ] Trigger status-report regeneration after ledger transitions with stable-window debounce.
- [ ] Keep drip and teardown as operator-triggered lifecycle wrappers, not manifest phases.
- [ ] Write `.claude/workspaces/seo/blueprints/satellite-network.runbook.md`.
- [ ] Create the 5-site integration fixture with fake external services and fixture clock.
- [ ] Verify happy path, halt/resume, approve/reject, stale gate refusal, live no-op, input-change idempotency, semantic reserialization no-op, lifecycle isolation, and coordination-ask audit.
- [ ] Run targeted tests for new helper/wrapper behavior.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run framework:verify` or record the specific blocker if the full suite is too expensive or currently failing for unrelated reasons.

## Rebuttal Addendum

Claude's independent implementation position is useful because it turns the placeholder `implementation/plan.md` into an executable order. I agree with three core moves: schema-affecting coordination must be early, `hash-canonical` needs a real caller instead of existing as a detached helper, and `/pbn-approve` needs a concrete checkpoint-gate integration test because the live precedent is `UserPromptSubmit` calling `resolveCheckpointGate`.

I would not adopt Claude's plan as written, though. It fixes several execution-order gaps while introducing new host-codebase drift.

1. High: literal `.claude/skills/pbn-*` folders do not fit the live skill registry.

Claude keeps the planning brief's `.claude/skills/pbn-*/SKILL.md` placement and lists skills such as `pbn-status`, `pbn-resume`, and `pbn-approve`. My independent position repeated that shape too, so this is not a Claude-only miss. The live registry says otherwise:

- `.claude/hooks/infrastructure/skill-registry.ts` accepts only skill names matching `^(admin|arch|cast|design|dev|improve|meta|test|write)-[a-z0-9-]+$`.
- `.claude/hooks/validation/skill-naming.ts` has the same controlled prefix list.
- `.claude/schemas/skill.schema.yaml` also does not include `pbn` as a valid prefix.
- `findSkillFiles` filters directories through `isValidSkillName`, so a literal `pbn-status` directory is not merely stylistically odd; it is not registered.

Smallest safe fix: implementation synthesis should change the operator wrapper placement to registry-valid skill names, probably `.claude/skills/admin-pbn-status`, `.claude/skills/admin-pbn-resume`, `.claude/skills/admin-pbn-approve`, etc., with `aliases:` such as `pbn-status` when slash-command aliasing is confirmed. `admin-activate-workspace` already uses `aliases`, and `skill-registry.ts` reads alias arrays into `aliasMap`, so this preserves the desired `/pbn-*` operator UX without inventing an invalid skill prefix. If aliases do not expose user slash commands in the target runtime, the plan must choose the valid `/admin-pbn-*` command names instead of shipping invisible `pbn-*` folders.

Verification: `bun run skills:scan --json` must include every wrapper, and `skill-registry.ts` alias resolution must resolve each desired operator command token to the canonical `admin-pbn-*` skill.

2. High: Claude's Step 0 over-serializes coordination asks against "upstream PRs" before manifest generation.

Claude is right that closed-schema changes must be handled before wrapper logic and the integration fixture depend on them. But requiring every upstream PR or branch to land before manifest generation creates a parallel workflow gate that the consult issue system has not established. The manifest handoff can be generated from the locked phase order and prose contracts before every schema-side ask is merged, because the manifest frontmatter must not contain those schema fields anyway.

Smallest safe fix: implementation synthesis should split "early coordination" into two gates:

- Before manifest generation: file the coordination asks and verify the manifest handoff does not require unsupported frontmatter.
- Before wrappers and fixture assertions: land or locally satisfy the schema changes that the runtime will read.

That keeps the dependency real without blocking the meta-create-blueprint route on unrelated branch mechanics.

3. Medium: the `resolveCheckpointGate` wrapper proposal is directionally right, but the shim boundary is too loose.

Claude's direct-call decision is reasonable if the wrapper is truly operator-only. The risk is in the proposed sketch: it imports ledger behavior from `hook-state` (`readLedger` is not exported there), mixes checkpoint state and PBN ledger mutation in one shim, and treats `disable-model-invocation` as the whole trust boundary.

Smallest safe fix: keep `hook-state.ts` usage to `getCheckpointGate` / `resolveCheckpointGate`; put PBN ledger reads/writes in a PBN-owned wrapper library or skill-local script. The approve wrapper should perform audit TTL and ledger preconditions first, then call `resolveCheckpointGate({ action: "approve" })`, then verify state advancement. The test Claude asks for is important and should stay.

4. Medium: stable-window debounce should not be moved into `cast-pbn-status-report` by default.

The planning brief explicitly placed debounce in the orchestrator wrapper, not the manifest. Claude narrows that to "inside the status-report skill body so any caller gets the same debounce semantics." That sounds DRY, but it changes Leaf 13's current contract: `cast-pbn-status-report` is a deterministic renderer with atomic write and content-hash no-op behavior. Debouncing is scheduling behavior over ledger transition bursts; putting timers inside the renderer makes direct `/pbn-status` refreshes and test invocations wait or coalesce when the caller may want immediate rendering.

Smallest safe fix: implement debounce in the satellite-network wrapper that observes ledger transitions and invokes `cast-pbn-status-report`. Keep `cast-pbn-status-report` deterministic and immediate when called directly. If Leaf 13 later wants a debounce mode, make it an explicit mode, not the default behavior.

5. Medium: `meta-create-blueprint` verification should allow bounded generated-output repair, not immediately escalate.

Claude correctly notes that `meta-create-blueprint`'s documented input vocabulary includes `output-type` and `deliverable-path`, while the live blueprint schema does not allow those as phase frontmatter. But the planning brief already says frontmatter must be schema-strict and rich fields belong in prose or handoff JSON. If the generated file contains unsupported keys, the implementation should first correct the handoff shape and rerun the meta skill. If the generator still emits schema-invalid frontmatter, file the coordination ask against `meta-create-blueprint`.

I would not require user escalation immediately for a hand-authored manifest unless repeated meta-skill runs cannot produce a valid manifest and the generator itself cannot be corrected within this issue. The standard is "generate through meta-create-blueprint"; it does not forbid a narrow post-generation validation patch when the generated artifact is still traceably produced by the meta-skill and the patch only removes schema drift.

6. Medium: adding a machine-readable coordination registry is attractive but out of scope unless synthesis blesses it.

Claude proposes `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` because Markdown table parsing is brittle. That may be a good v2 hardening move, but the planning brief explicitly locked the inline Coordination Ask Registry as source of truth. Adding a parallel JSON registry now risks exactly the "parallel primitive" problem this issue has already hit several times.

Smallest safe fix: keep the plan table as source of truth for v1 and make the parser fail closed when the table shape drifts. If the synthesis judge wants machine-readable registry data, it should update the plan deliberately and define which artifact is authoritative.

7. Medium: the new `.claude/workflow/scripts/satellite-network-phase-precondition.ts` deserves one more host-fit check.

Claude usefully names the missing caller for `hash-canonical`, but `.claude/workflow/scripts/` is not obviously the right runtime home for a blueprint-specific precondition evaluator. The existing reusable runtime primitives live mostly under `.claude/hooks/infrastructure/`, while domain skills keep their own scripts under `.claude/skills/<skill>/scripts/`. A satellite-network-specific phase-input map under workflow scripts may become a third placement lane.

Smallest safe fix: before synthesis locks this, compare two placements: a generic infrastructure helper for phase hashing if the blueprint runtime will call it, or skill-local wrapper scripts if only the satellite-network wrappers call it. Use `.claude/workflow/scripts/` only if an existing workflow runner already consumes that directory for runtime orchestration scripts.

The merged implementation plan should keep Claude's execution-grade sequencing, but with these corrections:

- replace invalid `pbn-*` skill folder names with registry-valid canonical skill names plus tested aliases if the `/pbn-*` UX is mandatory;
- file coordination asks early, but gate wrapper/fixture work on schema availability rather than blocking manifest generation on upstream PR mechanics;
- keep checkpoint-gate state access narrow and tested;
- keep status debounce outside the deterministic renderer unless an explicit mode is added;
- avoid adding a parallel JSON registry unless synthesis intentionally changes the source of truth.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal usefully concedes several quality gates: `implementation/plan.md` must be rewritten before execution, the checkpoint-gate regression test must include the pending-gate block path, `hash-canonical` tests must prove meaningful changes produce different hashes, and the fixture should mock only external services. Those concessions should be preserved.

The remaining disagreement is not about whether the plan needs a stronger execution checklist. It does. The remaining disagreement is whether that checklist can add or preserve primitives that the host framework does not actually register.

1. High: the `pbn-*` skill-name issue is still unresolved and must be a synthesis blocker.

Claude's rebuttal still talks about "ten user-invocable PBN skills" and preserves paths such as `.claude/skills/pbn-approve/scripts/resolve-gate.ts`. That cannot be synthesized as-is. The host registry filters skill directories through the controlled prefix regex in `skill-registry.ts`; `pbn-*` folders are not just non-standard, they are invisible to the registry. This is exactly the class of mistake the user caught earlier: a plan-level operator UX decision drifting into a parallel host primitive.

The synthesis should therefore use registry-valid canonical skill folders:

- `.claude/skills/admin-pbn-status/`
- `.claude/skills/admin-pbn-resume/`
- `.claude/skills/admin-pbn-approve/`
- `.claude/skills/admin-pbn-reject/`
- `.claude/skills/admin-pbn-drip/`
- `.claude/skills/admin-pbn-teardown/`
- `.claude/skills/admin-pbn-teardown-stage2/`
- `.claude/skills/admin-pbn-teardown-abort/`
- `.claude/skills/admin-pbn-mark-handoff/`
- `.claude/skills/admin-pbn-help/`

Then add aliases only after testing that aliases surface as the desired slash command tokens in the runtime. If alias-backed `/pbn-*` slash commands are not actually exposed, the honest v1 command surface is `/admin-pbn-*`. The plan should prefer a registered command name over a pretty command name that cannot be invoked.

2. Medium: a sibling coordination registry JSON is still a parallel source of truth unless the plan changes authority explicitly.

Claude argues that Markdown parsing is brittle and a `.json` registry would be more deterministic. I agree with the technical concern, but not with slipping in a second artifact while the planning brief says the inline Coordination Ask Registry is the source of truth. That creates a synchronization problem: either the Markdown table and JSON drift, or the JSON quietly becomes canonical while `plan.md` claims otherwise.

The lowest-complexity v1 answer is fail-closed parsing of the existing table. If synthesis wants JSON, it must rewrite the implementation plan to say the JSON file is canonical and the Markdown table is a generated/readable mirror. Without that explicit authority flip, do not add the JSON registry.

3. Medium: debounce should stay outside the deterministic renderer by default.

Claude's rebuttal doubles down on putting stable-window debounce inside `cast-pbn-status-report` so every caller gets the same semantics. That conflates rendering with scheduling. The live status-report skill is currently an immediate deterministic renderer with atomic write and content-hash no-op behavior. A direct operator `/pbn-status` command should be able to force a current render without waiting for a ledger-transition quiet window.

The synthesis should place debounce in the ledger-transition trigger path that calls the renderer after phase changes. If the implementation later needs debounced renderer behavior, add an explicit mode or wrapper entry point, not a default delay inside `run-per-network`.

4. Medium: the named hash caller is useful, but `.claude/workflow/scripts/` still needs host-fit proof.

Claude is right that `hash-canonical` needs a caller. A helper with no production consumer is just ceremony. But naming `.claude/workflow/scripts/satellite-network-phase-precondition.ts` does not by itself prove fit. This repo's runtime primitives live under `.claude/hooks/infrastructure/`, and domain-specific executable logic usually lives under `.claude/skills/<skill>/scripts/`. A blueprint-specific workflow script is a new placement lane unless an existing runner already consumes it.

Synthesis should express the requirement as: implement one concrete phase-precondition caller in the existing runtime lane that actually schedules or gates satellite-network phases. If that lane is `.claude/workflow/scripts/`, cite the existing runner pattern. If not, put it with the registry-valid `admin-pbn-*` wrapper scripts or a generic `.claude/hooks/infrastructure/` helper consumed by those wrappers.

5. Medium: direct `resolveCheckpointGate` remains acceptable only with a narrow wrapper boundary.

Claude's rebuttal keeps the direct shim path, and I agree it can work. But the synthesis must not copy the sketch that imports non-existent ledger helpers from `hook-state`. `hook-state.ts` should remain checkpoint-state infrastructure. PBN ledger reads/writes belong in PBN wrapper code or a PBN-owned library. The approve sequence should be:

1. parse and validate PBN ledger/config/audit artifacts;
2. refuse stale or failed audit evidence before any checkpoint mutation;
3. read `getCheckpointGate()` and verify the expected phase;
4. call `resolveCheckpointGate({ action: "approve" })`;
5. assert gate clearance and phase advancement in a regression test.

6. Medium: the meta-create-blueprint branch should prefer rerun/repair over a hand-authored escape hatch.

Claude's rebuttal still frames hand-authored manifest escalation as the fallback if the meta skill emits non-strict keys. That should be last resort. The plan's standard is meta-generated manifest. The implementation should first correct the handoff shape, rerun `meta-create-blueprint`, and if needed patch the meta skill's generation rule so the generator produces schema-strict output. A post-generation patch is acceptable only if it is narrow, recorded, and does not become the true creation path. A fully hand-authored manifest should require explicit user approval because it violates the planning constraint.

Net position for synthesis:

- Adopt Claude's execution ordering and test depth.
- Adopt Codex's registration correction: canonical `admin-pbn-*` skills, with `/pbn-*` aliases only if the runtime proves aliases are user-invocable slash tokens.
- Keep exactly one authoritative coordination registry unless the plan explicitly changes source-of-truth semantics.
- Keep debounce in the ledger-transition trigger path by default, not inside the renderer.
- Require one concrete `hash-canonical` caller, but place it in an existing runtime or skill-script lane with evidence.
- Keep checkpoint-gate mutation narrow: PBN artifacts first, `getCheckpointGate` / `resolveCheckpointGate` second, regression test last.

After this second round, I do not see a user-choice fork. These are synthesis decisions grounded in host-codebase fit.

## Addendum Log

- 2026-05-10: Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live host-codebase scan. Did not read `implementation/claude.md`.
- 2026-05-10: Implementation rebuttal addendum written after reading Claude's independent implementation position only. Did not read Claude's rebuttal addendum.
- 2026-05-10: Implementation rebuttal-of-rebuttal addendum written after the user explicitly authorized deeper debate. Read Claude's rebuttal addendum for this pass.
