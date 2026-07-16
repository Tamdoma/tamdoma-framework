# Planning Brief

Imported seed: `issues/open/mandated-artifact-lanes.md`

## User Intent Snapshot

- **Requested change:** Make framework-mandated artifacts writable through framework-permitted lanes: unblock the `resume-state.md` write (Defect C), give `output-type: log` direct-executed skills a reachable log lane (Defect D), and add a conformance check so no mandated output path can ever again lack a permitted write lane.
- **Outcome sought:** `admin-create-resume-state` completes a compact-boundary park end-to-end — artifact write, state park, and log emission — with no hook bypass and no operator confirmation the skill cannot obtain; `framework:verify` fails whenever any skill's mandated output path is unwritable under the live hook set.
- **Why this matters now:** The compact-boundary park is a data-loss-prevention mandate. With its lane blocked, operators either lose resume state across compaction or bypass guards — both decay the validation regime. A hook-resolution hardening in the last framework update activated previously dormant guards, so more latent contradictions like this may surface for consumers.
- **Constraints and exclusions:** Complete the allowlist, never weaken it; grant lanes, never evade them; `skill-registry.ts` path normalization is out of scope (reported separately); no consumer-app remediation.
- **Decision trigger:** Settled. The conformance check's home — the one fork left to the consultants — resolved at synthesis to a new sibling validator, `validate-write-lane-reachability.ts`. Planning awaits operator approval.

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
- Grant `output-type: log` skills a permitted, contract-bound direct log lane derived from skill frontmatter via the existing skill registry (Defect D).
- Add a conformance check — `validate-write-lane-reachability.ts`, a blocking live scan in `hooks:selftest` — binding mandated output paths to permitted write lanes under the live hook set, extending the `scanLiveProducerConsumerBindings` blocking-scan doctrine documented in `validation.md`.
- Promote the prose-only mandated writes of `admin-create-resume-state` into structured `produces[].output_path_pattern` declarations so the scan is declaration-driven with no hardcoded paths.
- Close the Bash lane: a `.spec/` mutation classifier inside the existing `pretool-bash-astro-init.ts` hook, sharing the same path decision core as Write/Edit, with fail-closed handling for unresolved forms.
- Audit the activation surface: sweep all contract-mandated writes against the now-live guard set; fix trivial allowlist/declaration gaps in-scope, seed non-trivial contradictions as follow-up issues; implement fail-closed behavior for enforcement-bearing PreToolUse hooks.
- Record the behavior changes in `validation.md` doctrine, `skill.schema.yaml` field descriptions, `reference-index.md` rows, and the consumer-facing update-notes surface.

## Non-Goals

- No weakening of `.spec/` path validation; unknown `orchestrator/` paths must still block.
- No skill-side workarounds, shell-outs, or hook bypasses to resolve Defect D.
- No caller-identity or authentication claim for the log lane — it is structural contract authorization only, matching the Lens Bash-lane precedent.
- No native PowerShell command grammar; nested interpreters are handled as opaque mutation forms.
- No global fail-closed conversion of observational PostToolUse hooks.
- No new schema primitives — the design reuses `output-type` and `produces[].output_path_pattern`, both already in `skill.schema.yaml`.
- No fix for the `skill-registry.ts` Windows path-normalization defect (separate report).
- No consumer-app remediation.

## Deliverables

- Patched `validate-spec-path.ts` with the resume-state allowlist pattern and a pure explicit-workspace decision core extracted for reuse by the Bash classifier and the conformance scan.
- Registry extension: strict `outputType: 'artifact' | 'log' | null` parsed into `SkillInfo` from existing frontmatter.
- Contract-bound direct log lane in `validate-orchestrator-work.ts` (canonical log-path parser + registry lookup + category equality + `outputType === 'log'`).
- `produces` declarations on `admin-create-resume-state` for `orchestrator/resume-state.md` and the workspace `orchestrator/state.md` update.
- New validator `.claude/hooks/validation/validate-write-lane-reachability.ts` with pure fixture-checkable core and `scanLiveWriteLaneReachability()`, wired into `hooks:selftest` (blocking; reaches `framework:verify` via the verified script chain).
- New test suite `.claude/hooks/tests/test-write-lane-reachability.ts` with red/green fixtures, a declaration-inventory assertion, and one live-repository assertion.
- Bash `.spec/` mutation classifier in `pretool-bash-astro-init.ts` reusing `splitShellSegments`, with the hook's fail-open paths converted to fail-closed for enforcement-bearing failures.
- Static settings-to-script resolution selftest covering every configured hook command path.
- Activation-audit findings recorded, with trivial gaps fixed in-scope and non-trivial contradictions seeded as follow-up issues.
- Rollout notes: `validation.md` doctrine, `skill.schema.yaml` description updates, `reference-index.md` row updates, consumer-facing update surface.

## Inputs Reviewed

- Seed report `issues/open/mandated-artifact-lanes.md` (imported; recorded as `seed_path` in lifecycle state).
- Configured grounding: `reference-index.md` (relevant rows), `llm-context.md`, `validation.md` (blocking-scan doctrine).
- Live surfaces: `validate-spec-path.ts`, `validate-orchestrator-work.ts`, `validate-yaml-frontmatter.ts`, `admin-create-resume-state/SKILL.md`, `settings.json`, `spawn-gate.ts`, `test-resume-state-contract.ts`, `skill-registry.ts`, `pretool-bash-astro-init.ts`, `browser-policy.ts`, `skill.schema.yaml`, `validate-producer-consumer-bindings.ts`, `package.json` (script chain).
- Both planning consultant positions plus two rebuttal rounds each (`planning/claude.md`, `planning/codex.md`).

## Findings

- Defect C confirmed live: the runtime-prefix loop (`validate-spec-path.ts:215-243`) has no `resume-state.md` pattern; four other surfaces know the artifact by name (`SKILL.md` Step 3, `resume-state.schema.yaml`, `validate-yaml-frontmatter.ts:95,115-116`, `validate-orchestrator-work.ts:271`).
- Defect D confirmed live: the `logs/` guard (`validate-orchestrator-work.ts:143-146`) is a pure path guard with no skill-name awareness; the existing `admin-create-resume-state` exemption at line 271 sits on the *dispatch* validator (`validateResumeDispatch`), not the Write-path guard, so it cannot help.
- The spawn-confirmation gate the seed attributes to `pretool-task.ts` actually lives in `infrastructure/enforcement/rules/spawn-gate.ts` (`spawn-confirmation-required` at lines 83, 102); `pretool-task.ts` is the wired entrypoint. Vocabulary corrected below.
- `settings.json` *does* wire a `Bash` matcher — to `pretool-bash-astro-init.ts`, which runs the unified enforcement engine (`runEnforcement`) plus an Astro scaffolding regex gate, but no `.spec/` path validation; its stdin-parse and outer-catch paths currently fail open (`exitAllow()` with a `browser-pre-enforcement-error` warn). The seed's bypass claim holds as refined, and the fail-open paths are concrete targets for the locked fail-closed decision.
- The hooks layer already owns a frontmatter-parsing skill registry (`buildSkillRegistry()` → `SkillInfo` with `getSkillByName()` lookup) that retains `produces` but discards `output-type` — the locked frontmatter-derived log lane is a small extension of an existing primitive (`skill-registry.ts`).
- `skill.schema.yaml` already carries both structured primitives the conformance scan needs: `output-type` (enum `artifact`/`log`, nullable) and `produces[].output_path_pattern` with `[workspace]`/`[project]` placeholders.
- Consumer-less `produces` entries are inert in the existing binding scan: `producerBindingsFromRegistry()` filters to entries with at least one consumer (`validate-producer-consumer-bindings.ts:98`), so mandate declarations create no false binding violations. Schema descriptions must be updated so the vocabulary matches this second use of the field.
- A shared shell-segment splitter already exists: `splitShellSegments` in `infrastructure/browser-policy.ts` (line 131), already imported by the Lens Bash enforcement rule. It partitions literal command text only — it cannot see variable expansion, command substitution, or nested-interpreter behavior, which bounds what any PreToolUse Bash classifier can enforce.
- Precedent for the conformance check exists and the script chain is verified live: `hooks:selftest` runs inside `hooks:verify`, which runs inside `framework:verify` (`package.json:65,75`); `validation.md` documents `scanLiveProducerConsumerBindings` as the blocking live-scan doctrine.
- The framework has no session-scoped "which skill is currently executing" marker visible to the Write hook; the log lane must be stateless — derived from the path plus the registry. The repository already frames exactly this as structural connector authority, not caller identity, for the Lens Bash lane (`integration-write-non-canonical.ts`).
- The consumer-verified Defect C patch (allowlist entry beside the orchestrator-file pattern, `extractAgent: () => null`) passed typecheck, allowed resume-state, kept bogus paths blocked, and kept schema validation firing.

## Judge Synthesis

Both consultants, across two independent positions and two rebuttal rounds each, converged on every operator-locked surface and closed every fork between themselves. The synthesis adopts the merged design with no remaining operator decision:

1. **Conformance-check home (the fork the brief left open):** a new sibling validator, not an extension of `validate-producer-consumer-bindings.ts` and not a bare test file. Codex's argument governs: producer/consumer binding and write-lane reachability are different contracts, and the existing validator's types and violation codes are exclusively producer/consumer concepts. Claude's filename governs: `validate-write-lane-reachability.ts` names the actual predicate, and Codex accepted it in rebuttal. The test suite is named to match the validator (`test-write-lane-reachability.ts`) — a synthesis-level naming call consistent with the sibling `test-producer-consumer-bindings.ts` pattern.
2. **Declaration-driven scan (Codex over Claude's initial shape):** no hardcoded resume-state path. Mandates enter the scan through `output-type: log` (log class) and `produces[].output_path_pattern` (artifact paths); `admin-create-resume-state` gains the two missing `produces` entries during the bounded audit. A declaration-inventory fixture turns the suite red if either entry is deleted. Claude's verification that consumer-less `produces` entries are inert in the binding scan (confirmed by Codex) makes this safe; both sides require the schema-description and doctrine updates so the field's second meaning is documented.
3. **Log lane tightening (Codex over Claude's initial shape):** the lane requires an exact registry skill, registry-category equality with the path's category segment, and `outputType === 'log'` — not a name-only lookup. It is documented as structural contract authorization, never caller identity.
4. **Bash classifier boundary (merged):** Codex's blocking rule is the enforcement boundary — recognized `.spec/` mutations with unresolvable destination or content block with `spec-bash-write-unresolved`. Claude's residue precision is the doctrine — statically unrecognizable mutations (destinations assembled so `.spec/` never appears literally) cannot receive Write-equivalent enforcement by any PreToolUse classifier, and `validation.md` records that boundary honestly. Both carried; neither substitutes for the other.
5. **PowerShell (Claude, conceded by Codex):** no second command grammar. The supported mutation set is POSIX redirection/heredoc, `tee`, `cp`, `mv`. A nested `powershell`/`pwsh -Command` invocation whose argument text mentions `.spec/` is classified as an opaque `.spec/` mutation and blocked; nested interpreters with no `.spec/` reference remain unaffected.
6. **Copy/move TOCTOU (Claude, conceded by Codex):** PreToolUse source reads cannot bind validated bytes to the later shell copy. Schema-bound `.spec/` copy/move destinations block unconditionally and direct the caller to canonical Write/Edit; non-schema-bound destinations pass on the shared path decision; literal reconstructable content still runs the frontmatter validator before allowing.
7. **Fail-closed bounding (Codex, refined by Claude):** fail-closed applies to enforcement-bearing PreToolUse resolution/classification failures (Write/Edit hook, Bash classifier, Task gate, Skill gate); observational PostToolUse fail-open paths are preserved, and the audit enumerates each intentionally fail-open path as a recorded per-hook decision. The framework-owned guarantee is two-part: a static settings-to-script resolution selftest, plus structured BLOCK diagnostics once a hook command starts. Hook-spawn semantics the host never starts are outside framework control and are named as such in rollout notes.

## Decision

Implement Workstreams 1–6 below as one issue. All five decision framings are resolved: Defect D via the frontmatter-derived contract-bound log lane (operator-locked), the conformance check as the new blocking validator `validate-write-lane-reachability.ts` in `hooks:selftest` (synthesis-resolved), Bash-lane closure implemented in-scope (operator-locked), the activation audit bounded with fix-trivial/seed-nontrivial routing (operator-locked), and fail-closed enforcement-bearing PreToolUse with loud structured diagnostics (operator-locked, bounded at synthesis). No user choice remains; the phase awaits approval to begin implementation planning.

## Detailed Checklist

### Workstream 1 — Defect C (mechanical)

- [ ] Add `orchestrator/resume-state\.md` pattern to the runtime-prefix loop in `validate-spec-path.ts`, beside the existing orchestrator-file pattern, `extractAgent: () => null`, applying to both root and workspace prefixes.
- [ ] Extract a pure explicit-workspace path decision core from `validateSpecPath`; keep `validateSpecPath(filePath)` as the active-workspace runtime wrapper.
- [ ] Verify `bun run hooks:typecheck` passes.
- [ ] Fixtures: workspace and root resume-state paths ALLOW; `orchestrator/state.md` still ALLOWs; bogus `orchestrator/foo.md` still BLOCKs.
- [ ] Verify `validate-yaml-frontmatter` still schema-checks the permitted write (validation order preserved).

### Workstream 2 — Defect D (contract-bound log lane)

- [ ] Add `SkillOutputType = 'artifact' | 'log'` and `outputType: SkillOutputType | null` to the registry contract types; parse `output-type` once in the existing frontmatter scan (`skill-registry.ts`, `types/contracts.ts`).
- [ ] Add a canonical log-path parser to `validate-orchestrator-work.ts` resolving root and workspace log layouts to `{ category, skillName }`.
- [ ] Allow the write only when the registry entry exists, its category equals the path category, and `outputType === 'log'`; otherwise retain the current `orchestrator-write` block.
- [ ] Document the lane as structural contract authorization, not caller identity, mirroring the Lens Bash-lane wording (`integration-write-non-canonical.ts` precedent).
- [ ] Fixtures: valid log owner ALLOW; unknown skill BLOCK; category mismatch BLOCK; malformed path BLOCK; `output-type: artifact` skill's log path BLOCK; deliverable/QA/browser-automation paths unchanged.
- [ ] Confirm `admin-create-resume-state` Step 5 emits its log through the lane with no spawn-confirmation prompt.

### Workstream 3 — Write-lane reachability conformance check

- [ ] Add `produces` entries to `admin-create-resume-state` for `orchestrator/resume-state.md` and the workspace `orchestrator/state.md` update, using existing `output_path_pattern` placeholders.
- [ ] Create `.claude/hooks/validation/validate-write-lane-reachability.ts`: a pure `checkSkillWriteLanes(contracts, laneEvaluator)`-style core for fixtures; deterministic placeholder materialization; violation codes distinguishing unmaterializable declaration, path-allowlist rejection, missing direct-log contract, and authority-only dead end; a `scanLiveWriteLaneReachability()` over the live registry and configured hook topology.
- [ ] Inject the live guards' exported pure decision functions into the scanner — never re-encode regex policy (drift guard).
- [ ] Model authority reachability: a direct-executed skill whose only permitted lane is spawn-gated (`spawn-gate.ts` `spawn-confirmation-required`) counts as unreachable (Defect D shape).
- [ ] Create `.claude/hooks/tests/test-write-lane-reachability.ts`: pure red/green fixtures proving the scan fails on pre-W1 and pre-W2 lane logic and passes post-patch; a declaration-inventory assertion (deleting either resume/state `produces` entry turns the suite red); one live-repository assertion; a workspace-active fixture via the injected explicit-workspace core.
- [ ] Wire the suite into `hooks:selftest` (blocking; reaches `framework:verify` via `hooks:verify` — chain verified in `package.json`).
- [ ] Add resume-specific end-to-end Write/log regression cases to `test-resume-state-contract.ts` only if they materially share its fixture; the general scan lives in the new suite.

### Workstream 4 — Bash-lane closure

- [ ] Add a pure Bash `.spec/` mutation classifier used by `pretool-bash-astro-init.ts`, reusing `splitShellSegments` for compound commands.
- [ ] Supported deterministic mutation forms: redirection (`>`, `>>`), heredoc targets, `tee`, `cp`, `mv`. Route every resolved `.spec/` destination through the shared explicit-workspace path core (same verdicts as Write/Edit).
- [ ] Schema-bound destinations: validate reconstructable literal content with `validateYamlFrontmatter` before allowing; block copy/move onto schema-bound targets unconditionally (TOCTOU — direct callers to canonical Write/Edit); allow copy/move to non-schema-bound permitted destinations on path verdict.
- [ ] Block recognized `.spec/` mutations whose destination or required content cannot be proven, with a structured `spec-bash-write-unresolved` diagnostic; never guess a destination, never silently allow.
- [ ] Treat nested interpreters (`powershell`/`pwsh -Command`, and similar) as opaque: block when the argument text mentions `.spec/`; unaffected otherwise. No PowerShell grammar.
- [ ] Fixtures: valid resume-state/state/log Bash targets ALLOW-parity with Write; bogus orchestrator targets BLOCK; traversal and compound-command bypass attempts BLOCK; schema-invalid literal content BLOCK; schema-bound copy target BLOCK; opaque classified mutation BLOCK; nested interpreter without `.spec/` ALLOW; ordinary non-`.spec/` commands and non-mutating `.spec/` mentions ALLOW.
- [ ] Record in `validation.md` the honest classifier boundary: statically unrecognizable mutations (opaquely assembled destinations) cannot receive Write-equivalent PreToolUse enforcement; the reachability scan and this doctrine note keep that residue visible.

### Workstream 5 — Activation audit and fail-closed posture

- [ ] Sweep registered skills' `output-type`, `produces`, and literal mandatory write instructions against the configured Write/Edit/Bash/Task/Skill hook lanes; reconcile real prose-only mandates into `produces` declarations.
- [ ] Fix trivial allowlist/declaration gaps in-scope; seed non-trivial policy or ownership contradictions as follow-up issues.
- [ ] Convert enforcement-bearing PreToolUse parse/module/resolution/classification failures to structured BLOCKs naming the script, rule, and original error — including the fail-open stdin-parse and outer-catch paths in `pretool-bash-astro-init.ts`.
- [ ] Preserve observational PostToolUse fail-open behavior; enumerate each intentionally fail-open path left in place as a recorded per-hook decision.
- [ ] Add a static settings-to-script resolution selftest asserting every `settings.json` hook command path resolves on the live checkout.

### Workstream 6 — Rollout notes and documentation

- [ ] `validation.md`: the new blocking reachability gate, structural-log-lane semantics, Bash mutation coverage and its honest boundary, fail-closed PreToolUse posture, and the meaning of consumer-less `produces` entries (mandated write lane, not handoff binding).
- [ ] `skill.schema.yaml`: update `produces`/`key` descriptions to cover the consumer-less mandate use so machine contract and vocabulary agree.
- [ ] `reference-index.md`: add per-file rows for `validate-spec-path.ts`, `validate-orchestrator-work.ts`, `validate-yaml-frontmatter.ts`, and the new validator/test (index-drift repair).
- [ ] Surface the behavior changes (Bash guard, fail-closed posture, new log lane) where consumers read update notes during `admin-fetchmerge`/`admin-apply-framework-update`; name the harness-owned residue (hook spawn failure semantics) explicitly.

## Acceptance Criteria

- [ ] `admin-create-resume-state` writes `resume-state.md` through the canonical Write lane with no hook bypass; the write passes both the `.spec/` path allowlist and the `resume-state.schema.yaml` frontmatter validator.
- [ ] A bogus path under `orchestrator/` is still BLOCKED after the allowlist change.
- [ ] `admin-create-resume-state` emits its mandated execution log through the contract-bound lane derived from its `output-type: log` frontmatter, without operator confirmation; unknown, category-mismatched, malformed, and `output-type: artifact` log owners remain blocked.
- [ ] The conformance check fails `framework:verify` when any skill declares a mandated output path with no permitted write lane under the live hook set — covering both the allowlist-dead shape (Defect C) and the unobtainable-authority shape (Defect D).
- [ ] Deleting either resume/state `produces` declaration turns the reachability suite red (declaration-inventory assertion).
- [ ] `.spec/` path validation covers the Bash lane: a `.spec/`-writing Bash command in the supported mutation set receives the same allow/block verdict as the equivalent `Write`; recognized-but-unresolvable mutations block with `spec-bash-write-unresolved`; schema-bound copy/move targets block; the unrecognizable-mutation boundary is recorded in doctrine.
- [ ] Enforcement-bearing PreToolUse hooks fail closed with a loud structured diagnostic; every configured hook command path passes the static resolution selftest.
- [ ] All of the above proven at fixture level against the live validators; no live park rehearsal required.
- [ ] Behavior changes recorded in `validation.md`, `skill.schema.yaml` descriptions, `reference-index.md` rows, and the consumer-facing update-notes surface.
- [ ] `bun run hooks:typecheck`, the new suite directly, `bun run hooks:selftest`, `bun run hooks:verify`, and `bun run framework:verify` pass.

## Constraints And Locked Decisions

- Complete the allowlist; never weaken it. Unknown `orchestrator/` paths must still block, and schema validation must run on every permitted write.
- Grant lanes; never evade them. No skill bypasses, no shell-out workarounds.
- **Operator-locked (grill round 1):** Defect D resolves via direction (b) — a general permitted log lane for `output-type: log` skills derived from skill frontmatter, not a per-skill-name exemption and not dropping the mandate.
- **Operator-locked (grill round 1):** The Bash-lane closure is implemented in this issue, not merely documented.
- **Operator-locked (grill round 1):** The activation audit is in scope; trivial allowlist gaps found by it are fixed here, non-trivial contradictions are seeded as separate issues.
- **Operator-locked (grill round 1):** Unresolvable hooks fail closed with a loud diagnostic.
- **Operator-locked (grill round 2):** The conformance check covers both defect shapes — path-allowlist reachability and authority reachability (a lane gated on unobtainable operator confirmation counts as no permitted lane).
- **Operator-locked (grill round 2):** Acceptance is proven at fixture level — regression tests drive the live validators with a synthetic workspace fixture; no live park rehearsal is required in the framework repo.
- **Operator-locked (grill round 2):** Rollout posture is docs plus update notes; no warn-only staging mode.
- **Synthesis-resolved:** Conformance check home is the new sibling validator `validate-write-lane-reachability.ts` with suite `test-write-lane-reachability.ts` in `hooks:selftest`; scan is declaration-driven (`output-type` + `produces[].output_path_pattern`), no hardcoded paths; log lane requires category equality; fail-closed is bounded to enforcement-bearing PreToolUse; nested interpreters are opaque-blocked, schema-bound copy/move targets block.
- `skill-registry.ts` path normalization: out of scope.
- Consumer-app remediation: out of scope.

## Done Means

A compact-boundary park runs end-to-end through permitted lanes on a clean framework checkout, and `framework:verify` permanently guards against any skill mandate whose output path has no permitted write lane — including via Bash.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface (partial read: rows for resume-state, hooks, producer-consumer validator; hooks sections).
- `.claude/docs/llm-context.md` — vocabulary source for zones, execution hierarchy, skill scoping.
- `.claude/docs/validation.md` — `scanLiveProducerConsumerBindings` blocking live-scan doctrine (precedent for the conformance check).
- `.claude/hooks/validation/validate-spec-path.ts` — the current allowlist includes the root/workspace `orchestrator/resume-state.md` lane and exposes the explicit-workspace `decideSpecPath` core used by Write, Bash, and reachability verification; planning Defect C is closed.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the `logs/` path guard and the dispatch-side skill exemption (Defect D); home of the new log lane.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `RESUME_STATE_PATH_PATTERN` schema binding; content validator for the Bash lane.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` — consumer-filter proof that mandate declarations are inert in the binding scan; live-scan shape precedent.
- `.claude/hooks/infrastructure/skill-registry.ts` — the current frontmatter registry retains typed `outputType`, exposes exact-name lookup for structural log authorization, and supplies contracts to the live reachability scan; planning Defect D is closed.
- `.claude/hooks/infrastructure/browser-policy.ts` — `splitShellSegments`, the shared shell-segment splitter the Bash classifier reuses; literal-text limit grounds the classifier boundary.
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` — structural-authority-not-identity precedent (Lens Bash lane).
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — the wired Bash hook now invokes the shared `.spec` mutation classifier after enforcement and uses the required hook-protocol reader plus a blocking outer error path; the planned Bash and fail-closed seams are implemented.
- `.claude/schemas/skill.schema.yaml` — `output-type` enum and `produces[].output_path_pattern`, the two structured primitives the scan consumes.
- `.claude/skills/admin-create-resume-state/SKILL.md` — the mandating contract (Steps 3–5, `output-type: log`); target of the `produces` promotion.
- `.claude/settings.json` — hook wiring; `Write`/`Edit`-only spec-path matchers; `Bash` → `pretool-bash-astro-init.ts` only.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — the actual `spawn-confirmation-required` gate; authority-reachability model input.
- `.claude/hooks/tests/test-resume-state-contract.ts` — current end-to-end fixtures exercise canonical resume-state and execution-log paths through `preWriteValidation`, alongside park/resume contract behavior; the planning coverage gap is closed.
- `package.json` — verified script chain: `framework:verify` → `hooks:verify` → `hooks:selftest` (lines 65, 75).
- `issues/.scripts/lifecycle.ts` — lifecycle state authority for this issue.

## Doc/Code Tensions

1. **Seed vs live — spawn-confirmation attribution.** The seed cites `pretool-task.ts` as the spawn-confirmation gate; the live gate is `spawn-gate.ts` (`spawn-confirmation-required`, lines 83 and 102) with `pretool-task.ts` as the wired entrypoint. Resolved term: the **spawn gate** blocks the Task-lane log route.
2. **Seed vs live — Bash matcher existence.** The seed says spec-path validation is wired "only to Write and Edit, never to Bash", implying no Bash hook. Planning refined that claim to the existing `pretool-bash-astro-init.ts` adapter's missing `.spec` decision and fail-open seams. Resolved in implementation: the adapter now invokes the shared classifier and blocks malformed protocol input and internal errors.
3. **`framework-overview.md` casts hooks as guardrails enforcing quality; the live guard blocked a framework-mandated artifact.** Resolved framework term: this was a **validation-hook allowlist gap**, not a skill defect; the implemented resume-state pattern closes it.
4. **`reference-index.md` coverage drift.** Planning found missing per-file rows for the affected validators and adapters. Resolved in implementation: the index now carries current rows for the `.spec` classifier and write-lane validation surfaces added or materially changed by this issue.
5. **`validation.md` doctrine gap (contract never claimed).** Planning found no output-path write-lane live scan and no spec-path coverage in the resume-state contract suite. Resolved in implementation: `validate-write-lane-reachability.ts` supplies the blocking declaration-driven scan, and `test-resume-state-contract.ts` exercises canonical artifact and log paths through the full Write validator.
6. **`compact-boundary-resume.md` mandates a park whose only lane was blocked at PreToolUse** — a mandated safety mechanism that pushes operators toward guard bypass instead of degrading gracefully.
7. **`skill.schema.yaml` vs the mandate-declaration design.** The schema originally described `produces` only as downstream dependency metadata. Resolved in implementation: the existing field's descriptions and `validation.md` now define consumer-less entries as mandated self-write declarations without adding a new primitive.
8. **Admin log examples vs canonical category mapping.** The registry and orchestrator map the `admin` skill prefix to category `administration`, while stale examples used `logs/admin/...`. Resolved in implementation: exact registry-category authorization remains canonical, and the bounded activation audit normalized the inventoried examples to `administration` without adding an alias.

## Addendum Log

- 2026-07-15: Issue imported from portable seed `issues/open/mandated-artifact-lanes.md`; all seed-cited contracts re-verified against live surfaces; two seed refinements recorded (spawn-gate attribution, Bash matcher existence).
- 2026-07-15: Planning grill round 1 — operator locked Defect D direction (b), Bash-lane implementation in scope, audit-in-scope with fix-trivial/seed-nontrivial routing, and fail-closed hook resolution.
- 2026-07-15: Planning grill round 2 — operator locked conformance-check breadth (both defect shapes), fixture-level proof bar, docs-plus-update-notes rollout; conformance-check home left to consultants.
- 2026-07-15: Planning synthesis — merged both consultant positions plus two rebuttal rounds each; conformance-check home resolved to `validate-write-lane-reachability.ts`; all forks closed (declaration-driven scan, category-bound log lane, POSIX-only classifier with opaque nested-interpreter blocking, schema-bound copy/move blocking, bounded fail-closed); no operator decision remains; awaiting approval.
- 2026-07-15: Implementation-position grounding found and resolved the admin log-category vocabulary drift: contract-bound log authorization uses canonical `administration`, with stale `logs/admin/...` examples normalized during the activation audit.
