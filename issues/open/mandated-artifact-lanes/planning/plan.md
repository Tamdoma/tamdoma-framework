# Planning Brief

Imported seed: `issues/open/mandated-artifact-lanes.md`

## User Intent Snapshot

- **Requested change:** Make framework-mandated artifacts writable through framework-permitted lanes: unblock the `resume-state.md` write (Defect C), give `output-type: log` direct-executed skills a reachable log lane (Defect D), and add a conformance check so no mandated output path can ever again lack a permitted write lane.
- **Outcome sought:** `admin-create-resume-state` completes a compact-boundary park end-to-end — artifact write, state park, and log emission — with no hook bypass and no operator confirmation the skill cannot obtain; `framework:verify` fails whenever any skill's mandated output path is unwritable under the live hook set.
- **Why this matters now:** The compact-boundary park is a data-loss-prevention mandate. With its lane blocked, operators either lose resume state across compaction or bypass guards — both decay the validation regime. A hook-resolution hardening in the last framework update activated previously dormant guards, so more latent contradictions like this may surface for consumers.
- **Constraints and exclusions:** Complete the allowlist, never weaken it; grant lanes, never evade them; `skill-registry.ts` path normalization is out of scope (reported separately); no consumer-app remediation.
- **Decision trigger:** Planning is decided when the conformance check's file home — the one fork deliberately left to the consultants — is settled at synthesis; every other fork was operator-locked in the grill.

## Observed Symptom

Two mandated writes are refused by the framework's own PreToolUse guards:

- **Defect C:** Every write to `/.spec/workspaces/<workspace>/orchestrator/resume-state.md` is blocked by `validate-spec-path.ts` — the runtime-prefix allowlist loop (lines 215–243) permits `orchestrator/(state|decisions).md`, `.hook-state.json`, and `handoffs/*.json` but has no `resume-state.md` pattern, while `admin-create-resume-state` Step 3 requires exactly that write.
- **Defect D:** The same skill declares `output-type: log` and Step 5 requires emitting a log to `handoff.outputs.log_path`, but `validate-orchestrator-work.ts` (lines 143–146) blocks direct `logs/` writes with "only Task subagents should write skill logs; use Task tool", and routing through the Task lane trips the `spawn-confirmation-required` gate in `infrastructure/enforcement/rules/spawn-gate.ts` — an operator-authority gate the skill cannot self-grant. No permitted lane exists.

Corroboration: the consumer workspace's `admin-create-resume-state` log directory contains no logs for the most recent several parks — Defect D is long-standing, not new.

## Expected Behavior

1. `admin-create-resume-state` writes `resume-state.md` through the canonical Write lane; the write passes both the `.spec/` path allowlist and the `resume-state.schema.yaml` frontmatter validator.
2. The same skill emits its mandated execution log through some permitted lane without a second operator confirmation.
3. `framework:verify` asserts write-lane reachability for every skill-mandated output path, so guard/contract contradictions are caught before any consumer sees them.

## Broken Systemic Contract

The framework validates artifact *shape* (schemas, frontmatter validators) and production *authority* (spawn gates) but never asserts that **a permitted write lane exists at all** for a mandated output. Evidence of the blind spot: `test-resume-state-contract.ts` covers schema mapping, freshness predicates, compact prompts, and dispatch blocking — and contains zero references to spec-path validation (verified: 0 matches live).

## Scope

- Add the `orchestrator/resume-state.md` pattern to the runtime-prefix allowlist in `validate-spec-path.ts` (Defect C).
- Give `output-type: log` skills a permitted log lane, or explicitly remove the mandate (Defect D — fork below).
- Add a conformance check binding mandated output paths to permitted write lanes under the live hook set, extending the `scanLiveProducerConsumerBindings` blocking-scan doctrine documented in `validation.md`.
- Audit the activation surface: sweep for other contract-mandated writes that now-live guards may block, and decide fail-open vs fail-closed for hooks that cannot resolve their own script.
- Document the decision on `.spec/` path validation coverage for the Bash lane (currently `Bash` routes only to `pretool-bash-astro-init.ts`; spec-path validation runs only on `Write`/`Edit` matchers).

## Non-Goals

- No weakening of `.spec/` path validation; unknown `orchestrator/` paths must still block.
- No skill-side workarounds, shell-outs, or hook bypasses to resolve Defect D.
- No fix for the `skill-registry.ts` Windows path-normalization defect (separate report).
- No consumer-app remediation.

## Deliverables

- Patched `validate-spec-path.ts` with the resume-state allowlist pattern.
- A resolved Defect D lane (guard change, granted lane, or contract change — per decision framing).
- A write-lane reachability conformance check wired into the blocking verification path (`hooks:selftest` / `framework:verify`).
- Test coverage: write-lane reachability assertions (in `test-resume-state-contract.ts` or the new check's own suite); regression test that bogus `orchestrator/` paths still block.
- Activation-audit findings recorded, with any newly found guard/contract contradictions either fixed in-scope (if trivial allowlist gaps) or seeded as follow-up issues.
- Implemented Bash-lane `.spec/` path validation (operator-locked: implement, not just document).
- Rollout notes: the behavior changes recorded in `validation.md` doctrine and the consumer-facing update surface.

## Inputs Reviewed

- Seed report `issues/open/mandated-artifact-lanes.md` (imported; recorded as `seed_path` in lifecycle state).
- Configured grounding: `reference-index.md` (relevant rows), `llm-context.md`, `validation.md` (blocking-scan doctrine).
- Live surfaces: `validate-spec-path.ts`, `validate-orchestrator-work.ts`, `validate-yaml-frontmatter.ts`, `admin-create-resume-state/SKILL.md`, `settings.json`, `spawn-gate.ts`, `test-resume-state-contract.ts`.

## Findings

- Defect C confirmed live: the runtime-prefix loop (`validate-spec-path.ts:215-243`) has no `resume-state.md` pattern; four other surfaces know the artifact by name (`SKILL.md` Step 3, `resume-state.schema.yaml`, `validate-yaml-frontmatter.ts:95,115-116`, `validate-orchestrator-work.ts:271`).
- Defect D confirmed live: the `logs/` guard (`validate-orchestrator-work.ts:143-146`) is a pure path guard with no skill-name awareness; the existing `admin-create-resume-state` exemption at line 271 sits on the *dispatch* validator (`validateResumeDispatch`), not the Write-path guard, so it cannot help.
- The spawn-confirmation gate the seed attributes to `pretool-task.ts` actually lives in `infrastructure/enforcement/rules/spawn-gate.ts` (`spawn-confirmation-required` at lines 83, 102); `pretool-task.ts` is the wired entrypoint. Vocabulary corrected below.
- `settings.json` *does* wire a `Bash` matcher — to `pretool-bash-astro-init.ts` only. The seed's bypass claim holds as refined: the Bash lane runs a hook, but no `.spec/` path validation.
- Precedent for the conformance check exists: `validation.md` documents `scanLiveProducerConsumerBindings` as a blocking live-repository scan inside `hooks:selftest` failing `framework:verify`.
- The consumer-verified Defect C patch (allowlist entry beside the orchestrator-file pattern, `extractAgent: () => null`) passed typecheck, allowed resume-state, kept bogus paths blocked, and kept schema validation firing.

## Decision Framing

1. **Defect D lane shape** — (a) make the `logs/` guard skill-aware (mirror the dispatch-side exemption pattern), (b) grant `output-type: log` skills a general log-write lane derived from skill frontmatter, or (c) drop the log mandate from direct-executed admin skills. *(Grill outcome: operator locked (b) — see Constraints And Locked Decisions.)*
2. **Conformance-check mechanism, breadth, and home** — mechanism class locked: a blocking live scan in `hooks:selftest` per the `scanLiveProducerConsumerBindings` doctrine. Breadth locked: "permitted lane exists" means reachable *without unobtainable authority*, so the check must catch both the Defect C shape (path not in any allowlist) and the Defect D shape (path writable only through a lane requiring operator confirmation). Home (new validator vs extending the producer-consumer validator vs extending `test-resume-state-contract.ts`) is the one fork left to the consultants.
3. **Bash-lane coverage** — whether `.spec/` path validation should also run on the `Bash` matcher, closing the shell-out bypass. *(Grill outcome: operator locked in-scope implementation, not just documentation — see Constraints And Locked Decisions.)*
4. **Activation-audit boundary** — how far the sweep goes and where its findings land. *(Grill outcome: operator locked audit-in-scope with fix-trivial/seed-nontrivial routing.)*
5. **Fail-open vs fail-closed for unresolvable hooks** — *(Grill outcome: operator locked fail-closed with a loud diagnostic.)*

## Detailed Checklist

### Workstream 1 — Defect C (mechanical)

- [ ] Add `orchestrator/resume-state\.md` pattern to the runtime-prefix loop in `validate-spec-path.ts`, beside the existing orchestrator-file pattern, `extractAgent: () => null`.
- [ ] Verify `bun run hooks:typecheck` passes.
- [ ] Verify the workspace resume-state path ALLOWs and root/workspace `orchestrator/state.md` still ALLOWs.
- [ ] Verify a bogus `orchestrator/` path still BLOCKs (allowlist completed, not loosened).
- [ ] Verify `validate-yaml-frontmatter` still schema-checks the permitted write.

### Workstream 2 — Defect D (granted log lane)

- [ ] Design the permitted log lane for `output-type: log` skills per locked decision (b): the lane is derived from skill frontmatter, not from a hardcoded skill-name list.
- [ ] Ensure the lane still blocks log writes from actors without an `output-type: log` contract (the guard's intent survives).
- [ ] Confirm `admin-create-resume-state` Step 5 emits its log through the new lane with no spawn-confirmation prompt.
- [ ] Regression: direct orchestrator writes to `logs/` without a sanctioning skill contract still block.

### Workstream 3 — Write-lane reachability conformance check

- [ ] Enumerate every skill declaring a mandated output path or `output-type` and derive its expected write path shapes.
- [ ] Assert, against the live hook set, that a permitted write lane exists for each; fail `framework:verify` on any gap (blocking, per the `scanLiveProducerConsumerBindings` doctrine).
- [ ] Prove the check catches both Defect C and Defect D shapes (fixture or live regression that fails pre-patch, passes post-patch).
- [ ] Add write-lane reachability coverage tied to the resume-state contract (in `test-resume-state-contract.ts` or the new check's suite).

### Workstream 4 — Bash-lane closure

- [ ] Wire `.spec/` path validation onto the `Bash` lane (implementation in scope per locked decision), covering shell writes into `.spec/` paths.
- [ ] Regression: legitimate non-`.spec/` Bash commands are unaffected; `.spec/`-writing heredocs/copies hit the same allowlist verdicts as `Write`.

### Workstream 5 — Activation audit

- [ ] Sweep all contract-mandated writes (skill `output-type`s and mandated artifact paths) against the now-live guard set for further contradictions.
- [ ] Fix trivial allowlist gaps in-scope; seed non-trivial contradictions as follow-up issues.
- [ ] Implement fail-closed behavior with a loud diagnostic for hooks that cannot resolve their own script (locked decision), and record the decision in `validation.md` doctrine.

### Workstream 6 — Rollout notes

- [ ] Record the Bash-lane guard, the fail-closed posture, and the new log lane in `validation.md` doctrine.
- [ ] Surface the behavior changes where consumers read update notes during `admin-fetchmerge`/`admin-apply-framework-update`.

## Acceptance Criteria

- [ ] `admin-create-resume-state` writes `resume-state.md` through the canonical Write lane with no hook bypass; the write passes both the `.spec/` path allowlist and the `resume-state.schema.yaml` frontmatter validator.
- [ ] A bogus path under `orchestrator/` is still BLOCKED after the allowlist change.
- [ ] `admin-create-resume-state` emits its mandated execution log through a permitted lane derived from its `output-type: log` contract, without operator confirmation.
- [ ] A conformance check fails `framework:verify` when any skill declares a mandated output path with no permitted write lane under the live hook set.
- [ ] Write-lane reachability is covered by regression tests, not only schema shape, freshness, and dispatch-blocking.
- [ ] `.spec/` path validation covers the Bash lane; a `.spec/`-writing Bash command receives the same allow/block verdict as the equivalent `Write`.
- [ ] Hooks that cannot resolve their own script fail closed with a loud diagnostic.
- [ ] The conformance check flags a mandated path whose only lane requires unobtainable authority (Defect D shape), not just unmatched allowlist paths (Defect C shape).
- [ ] All of the above proven at fixture level against the live validators; no live park rehearsal required.
- [ ] Behavior changes are recorded in `validation.md` and the consumer-facing update-notes surface.
- [ ] `bun run hooks:verify` and `bun run hooks:typecheck` pass.

## Constraints And Locked Decisions

- Complete the allowlist; never weaken it. Unknown `orchestrator/` paths must still block, and schema validation must run on every permitted write.
- Grant lanes; never evade them. No skill bypasses, no shell-out workarounds.
- **Operator-locked (grill round 1):** Defect D resolves via direction (b) — a general permitted log lane for `output-type: log` skills derived from skill frontmatter, not a per-skill-name exemption and not dropping the mandate.
- **Operator-locked (grill round 1):** The Bash-lane closure is implemented in this issue, not merely documented.
- **Operator-locked (grill round 1):** The activation audit is in scope; trivial allowlist gaps found by it are fixed here, non-trivial contradictions are seeded as separate issues.
- **Operator-locked (grill round 1):** Unresolvable hooks fail closed with a loud diagnostic.
- **Operator-locked (grill round 2):** The conformance check covers both defect shapes — path-allowlist reachability and authority reachability (a lane gated on unobtainable operator confirmation counts as no permitted lane).
- **Operator-locked (grill round 2):** Acceptance is proven at fixture level — regression tests drive the live validators with a synthetic workspace fixture (resume-state write ALLOWs, log write ALLOWs through the new lane, bogus paths BLOCK); no live park rehearsal is required in the framework repo.
- **Operator-locked (grill round 2):** Rollout posture is docs plus update notes — record the Bash-lane guard and fail-closed posture in `validation.md` doctrine and in the surface consumers read during `admin-fetchmerge`/`admin-apply-framework-update`; no warn-only staging mode.
- `skill-registry.ts` path normalization: out of scope.
- Consumer-app remediation: out of scope.

## Done Means

A compact-boundary park runs end-to-end through permitted lanes on a clean framework checkout, and `framework:verify` permanently guards against any skill mandate whose output path has no permitted write lane — including via Bash.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface (partial read: rows for resume-state, hooks, producer-consumer validator; hooks sections).
- `.claude/docs/llm-context.md` — vocabulary source for zones, execution hierarchy, skill scoping.
- `.claude/docs/validation.md` — `scanLiveProducerConsumerBindings` blocking live-scan doctrine (precedent for the conformance check).
- `.claude/hooks/validation/validate-spec-path.ts` — the allowlist with the missing pattern (Defect C).
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the `logs/` path guard and the dispatch-side skill exemption (Defect D).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `RESUME_STATE_PATH_PATTERN` schema binding.
- `.claude/skills/admin-create-resume-state/SKILL.md` — the mandating contract (Steps 3–5, `output-type: log`).
- `.claude/settings.json` — hook wiring; `Write`/`Edit`-only spec-path matchers; `Bash` → `pretool-bash-astro-init.ts` only.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — the actual `spawn-confirmation-required` gate.
- `.claude/hooks/tests/test-resume-state-contract.ts` — zero spec-path references (verified live).
- `issues/.scripts/lifecycle.ts` — lifecycle state authority for this issue.

## Doc/Code Tensions

1. **Seed vs live — spawn-confirmation attribution.** The seed cites `pretool-task.ts` as the spawn-confirmation gate; the live gate is `spawn-gate.ts` (`spawn-confirmation-required`, lines 83 and 102) with `pretool-task.ts` as the wired entrypoint. Resolved term: the **spawn gate** blocks the Task-lane log route.
2. **Seed vs live — Bash matcher existence.** The seed says spec-path validation is wired "only to Write and Edit, never to Bash", implying no Bash hook. Live `settings.json:125-132` wires `Bash` to `pretool-bash-astro-init.ts` — a hook exists, but performs no `.spec/` path validation. The bypass claim survives as refined.
3. **`framework-overview.md` casts hooks as guardrails enforcing quality; the live guard blocks a framework-mandated artifact.** Resolved framework term: this is a **validation-hook allowlist gap**, not a skill defect.
4. **`reference-index.md` coverage drift.** The index carries folder-level rows for `hooks/validation/` and `hooks/pretool/` and per-file rows for several siblings, but no per-file rows for `validate-spec-path.ts`, `validate-orchestrator-work.ts`, `validate-yaml-frontmatter.ts`, or `pretool-task.ts` — the three files at the center of this issue are invisible to the configured first-lookup surface.
5. **`validation.md` doctrine gap (contract never claimed).** The blocking live-scan doctrine exists for producer-consumer bindings but is not applied to output-path write lanes; `test-resume-state-contract.ts`'s documented scope is honored by the live suite — the coverage model, not the doc, is incomplete.
6. **`compact-boundary-resume.md` mandates a park whose only lane was blocked at PreToolUse** — a mandated safety mechanism that pushes operators toward guard bypass instead of degrading gracefully.

## Addendum Log

- 2026-07-15: Issue imported from portable seed `issues/open/mandated-artifact-lanes.md`; all seed-cited contracts re-verified against live surfaces; two seed refinements recorded (spawn-gate attribution, Bash matcher existence).
- 2026-07-15: Planning grill round 1 — operator locked Defect D direction (b), Bash-lane implementation in scope, audit-in-scope with fix-trivial/seed-nontrivial routing, and fail-closed hook resolution.
- 2026-07-15: Planning grill round 2 — operator locked conformance-check breadth (both defect shapes), fixture-level proof bar, docs-plus-update-notes rollout; conformance-check home left to consultants.
