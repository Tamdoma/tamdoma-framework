# Planning Brief

Issue: `issues/open/shared-ahrefs-capability/`
Seed: `issues/open/shared-ahrefs-capability.md`

## User Intent Snapshot

- **Requested change:** Promote the Ahrefs data capability to a general, shared framework primitive so any skill whose methodology names Ahrefs signals can execute real pulls through a skill-owned subroutine, instead of the only client being trapped inside `test-audit-backlink-portfolio`.
- **Outcome sought:** When `AHREFS_API_KEY` resolves and the operator selects the Ahrefs source, R0 intelligence phases (and any future consumer) pull real authority and keyword data; labeled estimates remain strictly the documented, deliberately chosen absent-source mode.
- **Why this matters now:** A live Journey Strategy audit run (`r0-keywords` for the tamdoma self-audit) was about to ship analyst estimates while a valid Ahrefs credential sat in the operator's `.env`, because no executable path existed for the consuming skill.
- **Constraints and exclusions:** The one-off consumer-repo unblock (local `_shared` copy + manual pull) is out of scope; this issue covers only the framework contract. No framework-owned secret store; no `test-verify` gate changes; no blueprint phase-list changes; GSC integration excluded.
- **Decision trigger:** Operator confirmed direction during the seed grill pass on 2026-07-07, with two refinements: the shared `.ts` must be a *general* Ahrefs script consumed by skills through their own subroutines, and access must be gated by an operator source question (Ahrefs preferred, LLM web search as the keyless mode) rather than a hard credential mandate.

## Observed Symptom

The `journey-strategy-audit` blueprint's R0 producer phases run in permanent "Ahrefs absent" degraded mode — every authority and demand figure is emitted as a labeled estimate — even when the operator has a working `AHREFS_API_KEY` in the process environment. The orchestrator driving the phase correctly told the executing agent it had "no keyword-volume tooling," because the skill exposes none: `r0/extract-keywords` is prose-only (method steps, no script, no credential boundary, no data-pull leaf).

## Expected Behavior

Per the framework's intel-sources doctrine, when the Ahrefs source exists the R0 producers use direct signal (organic keywords, referring domains, Domain Rating, traffic value; keyword volume/KD for the opportunity map) and reserve labeled estimates for genuine source absence or deliberate operator choice. A phase whose methodology names Ahrefs commands can execute them through a skill-owned subroutine with the standard secret-env credential boundary. The run's chosen source stamps every downstream provenance label, so both doctrine branches become deliberate, operator-selected modes instead of a silent default.

## Violated Intent And Broken Contract

- `r0-intel-method/keyword-opportunity.md` is written around real demand data: it names the four keyword surfaces (organic-competitors, keyword-gap, keyword-ideas/matching-terms, keyword-overview), the KD field-name asymmetry (`keyword_difficulty` in site-explorer vs `difficulty` in keywords-explorer), and per-call cost discipline — with no executable counterpart anywhere in the framework.
- `r0-intel-method/intel-sources.md` codifies the Ahrefs non-substitution doctrine: degradation to estimates is allowed only on source absence and must be labeled. For `test-audit-journey-strategy` the estimate branch is structurally the only reachable branch, credential or not.
- **Systemic contract:** a shared methodology library may only name data operations that its consuming skills can execute through a declared subroutine; and a credentialed external-API client consumed (or required) by more than one skill belongs in `_shared/libraries/`, not inside a single skill's `scripts/`. The framework already demonstrates the correct pattern with `_shared/libraries/secret-env/` consumed by multiple credentialed skills.

## Scope

- **Shared client promotion:** move the Ahrefs v3 REST core (`ahrefs-rest.ts`: bearer auth via `resolveSecret("AHREFS_API_KEY", ".env")`, redaction, retry, quota-cost header capture, full-error-body surfacing) from `test-audit-backlink-portfolio/scripts/libraries/` to `_shared/libraries/`, endpoint-agnostic. Backlink-specific query profiles and cost projection (`ahrefs-cost.ts`) stay with the backlink skill, layered on top.
- **R0 endpoint extension:** add the surfaces the methodologies name — keywords-explorer overview + matching-terms, site-explorer organic-keywords + organic-competitors (keyword gap computed from these), and the authority snapshot fields (Domain Rating, referring domains, organic-keyword count, traffic value) — plus one-level flattening (or a dedicated parser) for `subscription-info/limits-and-usage` so a budget preflight can report `units_limit_*`/`units_usage_*`.
- **Consumer wiring:** `test-audit-journey-strategy` gains a data-pull subroutine (a real executable leaf with the standard credential boundary) invoked twice per run in Ahrefs mode — authority snapshot early (before sweep), keyword surfaces at the keywords phase seeded from harvest/VOC vocabulary. All R0 producers whose methods name Ahrefs figures consume the leaf's output files and stamp per-row provenance; the estimate branch is reachable only via `MISSING_ENV`, a HALT the operator resolves, or the recorded web-search selection. In web-search mode the leaf does not run at all.
- **Operator source gate:** the orchestrator asks the operator once at R0 entry, before spawning the first R0 producer — Ahrefs API (preferred, offered first when the credential resolves) versus LLM-native web-search estimation — and writes the choice into a run-level source-choice artifact under the run path that every R0 producer handoff reads.
- **Failure posture:** the data-pull leaf runs a limits-and-usage budget preflight; insufficient projected units, or an Ahrefs halt mid-pull, HALTs the phase with a structured code for operator decision. Nothing silently degrades to estimates in Ahrefs mode.
- **Method-doc parity edits:** `keyword-opportunity.md` cost guidance updated to "run keyword-overview only for fields matching-terms lacks"; `intel-sources.md` names the operator source gate as a deliberate third branch of the non-substitution doctrine, keeping the existing `kind`/`source`/`date` row vocabulary.
- **Migration consumer:** `test-audit-backlink-portfolio` imports the shared core; its skill-local cost/profile layer and offline test lane (fetch-swap seam) are preserved and must pass unchanged.
- **Credential index:** `.env.example` stays the credential-name index; `AHREFS_API_KEY` is already canonical.

## Non-Goals

- No framework-owned secret store; env-name-only transport per `secret-env-operator-setup.md`.
- No changes to `test-verify` gates or blueprint phase lists.
- No GSC integration (same doctrine, separate source, separate issue).
- No behavior change to `test-audit-backlink-portfolio` operations beyond the import path.
- The consumer-repo interim copy and manual pull are excluded.
- Cost discipline stays method-level guidance; the shared client stays mechanism, not policy.

## Deliverables

- A general shared Ahrefs client library under `_shared/libraries/` (final name settled in planning) with the existing core behaviors preserved and the R0 endpoint surfaces added.
- A budget-preflight-capable limits-and-usage parser (nested-object flattening).
- An executable data-pull leaf subroutine in `test-audit-journey-strategy` with credential boundary, budget preflight, projected-vs-actual unit logging, and an output contract that carries measured zeros as direct signal.
- The operator source gate mechanism and its recorded per-run source choice.
- R0 producer subroutine updates consuming the pull outputs with correct provenance labels.
- Migrated imports in `test-audit-backlink-portfolio` with its offline tests passing unchanged.
- Documentation/index updates: `reference-index.md` rows for moved/new surfaces; any intel-sources/keyword-opportunity vocabulary reconciliation settled in planning.

## Inputs Reviewed

- Seed report `issues/open/shared-ahrefs-capability.md` (imported; also recorded as `seed_path` in `state.yaml`).
- Grounding pass over the seed's anchors and configured docs (see `## Grounding Anchors`).
- Both consultant independent positions plus both rebuttal addendums (`planning/claude.md`, `planning/codex.md`) — synthesis inputs.
- `package.json` scripts block — confirms `skills:scan`, `docs:audit-drift`, `test:ahrefs-env-runner`, and `validators:verify-secret-env-index` all exist as named.

## Findings

- `ahrefs-rest.ts` already consumes the shared secret-env boundary (`resolveSecret("AHREFS_API_KEY", ".env")`), captures the `x-api-units-cost-total-actual` header, redacts bodies, retries 429/5xx, and surfaces full error bodies — the seed's "preserve these behaviors" list is confirmed against the live file.
- `toScalarRecord` in the live client filters to scalars only, which confirms the seed's claim that `limits-and-usage` (nested objects) silently yields near-empty rows today; flattening is a real gap, not speculation.
- `_shared/libraries/secret-env/` is the precedent for executable shared code under `_shared/libraries/` (an `index.ts` plus `scripts/` verifiers); the other `_shared/libraries/` entries are markdown method libraries. The shared Ahrefs client has an existing placement pattern to follow.
- `run-ahrefs.ts` (backlink runner) imports the client via a relative path; the secret-env import (`../../../_shared/libraries/secret-env`) shows cross-boundary relative imports into `_shared` are the established idiom.
- The `journey-strategy-audit` blueprint's R0 phases (`intake`→`substrate`) are all `checkpoint: false` and dispatch through `test-audit-journey-strategy` scope tokens to leaf subroutines; skills load a blocking handoff and "halt on missing inputs, never search or invent data." The operator source gate therefore needs a mechanism compatible with non-checkpoint spawned phases — this is the largest open design fork (see Decision Framing).
- `intel-sources.md` records a deliberate "breaker-vs-doctrine split" (hard-block runtime vs labeled-estimate portable method) and a snapshot provenance vocabulary (`kind` direct/indirect, `source` `ahrefs`/`web-estimate`, `date`). The seed's proposed labels (`measured (ahrefs)` / `estimate (web-search)`) diverge in wording from the doc's existing column vocabulary; planning must reconcile them.

## Recommended Direction

Promote the Ahrefs client core to a general shared library consumed through thin skill-owned executable leaves; extend it with the R0 keyword and authority surfaces; gate source selection behind one per-run operator question with recorded provenance; migrate the backlink skill onto the shared core without behavior change. Endpoint-shape lessons from the consumer-repo prototype are inherited as binding detail:

- Preserve full 400-error-body surfacing (the body enumerates valid columns, making select-list repair cheap).
- Flatten `limits-and-usage` one level so budget preflight can read `units_limit_*`/`units_usage_*`.
- `matching-terms` already returns `volume`, `difficulty`, `cpc`, `traffic_potential`, `parent_topic` per row; cost guidance says "overview only for fields matching-terms lacks."
- Observed live costs: ~33 units/row matching-terms; flat 50 units per site-explorer/domain-rating call; doctor call free. Budget preflight belongs in the data-pull leaf's procedure.
- Empty result sets for a pre-launch domain are **measured zeros**, not gaps; the leaf's output contract carries them as direct signal.

## Judge Synthesis

Both consultants endorse the brief's settled forks in full; the debate produced no operator-level disagreement, only consultant-level refinements. Codex contributed the three-layer decomposition (shared client / backlink migration / Journey Strategy capability), the concrete `source-choice.json` field contract, the structured HALT code taxonomy, and the explicit producer inventory — all adopted. Claude contributed the single-runner-with-named-operations leaf shape (which Codex's rebuttal endorsed as the host idiom mirrored from `run-ahrefs.ts`), and its rebuttal struck three soft spots in Codex's checklist: the compatibility-wrapper escape hatch (rejected — `ahrefs-rest.ts` is deleted outright), the option to relocate the backlink REST tests (rejected — the untouched offline lane is the migration's regression witness), and the conditional SKILL.md dispatch update (made unconditional). Codex's rebuttal won the two forks it contested: the gate-time credential probe is key-presence-only through the secret-env boundary (the existing doctor operation mixes in quota thresholds and belongs to the leaf preflight), and KD normalization lives in the Journey Strategy leaf's output contract rather than the shared client, keeping the client a reusable API surface instead of a methodology adapter. Claude's verify-then-adopt caution on Codex's verification rows is resolved: all four named scripts exist in `package.json`. No fork remains open.

## Decision

Promote the Ahrefs transport core to `_shared/libraries/ahrefs-client/` and delete `ahrefs-rest.ts` after repointing (no compatibility wrapper); extend the client with the six R0 surfaces returning raw typed endpoint fields; give `test-audit-journey-strategy` one advertised Ahrefs-only leaf (`r0/pull-ahrefs-data`) backed by one skill-local runner exposing `authority-snapshot` and `keyword-surfaces` operations, whose output contract normalizes KD to a single `kd` field with the raw name preserved; gate the run at R0 entry via an orchestrator-written `source-choice.json` that producers read fail-closed; enforce the settled HALT posture through the structured code taxonomy; migrate the backlink skill with its offline test lane untouched as the regression witness; land both method-doc edits and all five verification gates. The phase awaits operator approval to advance to implementation planning.

## Decision Framing

Forks 1–10 were resolved with the operator during the 2026-07-07 grill pass; forks 11–16 were resolved at consultant synthesis. All are settled and are not re-opened:

1. **Source-gate mechanism (settled).** The orchestrator asks the operator once at R0 entry, before spawning the first R0 producer, and writes the choice into a run-level source-choice artifact under the run path; every R0 producer handoff reads it. No blueprint phase-list change, no mid-spawn interaction.
2. **Consumer wiring depth (settled).** All R0 authority-data touchpoints: R0 starts after client info exists (intake from the shared business folder), and every R0 producer whose method names Ahrefs figures consumes the pull outputs (or the recorded web-search choice) and stamps per-row provenance.
3. **Pull cardinality (settled).** Two pulls per run: the authority snapshot early (before sweep), and the keyword surfaces at the keywords phase so seeds can use the harvest/VOC vocabulary as `keyword-opportunity.md` prefers. Operator chose quality over the marginal cost delta (structurally ~0; better seed targeting avoids re-pull waste).
4. **Provenance vocabulary (settled).** Extend the existing `intel-sources.md` columns: per-row `kind` (direct/indirect) + `source` (`ahrefs` / `web-estimate`) + `date`, with the gate choice recorded in the snapshot's `## Capabilities` line. `intel-sources.md` is edited to name the operator-selected mode as a deliberate third branch. No parallel label syntax.
5. **Keyless mode shape (settled).** Web-search mode is pure methodology: the data-pull leaf is Ahrefs-only and does not run; producers do LLM-native search per the intel-sources doctrine and stamp estimate provenance themselves.
6. **Budget/API failure posture (settled).** Insufficient projected units at preflight, or an Ahrefs halt mid-pull in Ahrefs mode, HALTs the phase with a structured code for operator decision (top up, shrink the pull, or re-gate to web-search). Nothing silently degrades.
7. **Method-doc edits (settled).** Both in scope: `keyword-opportunity.md` cost guidance becomes "run keyword-overview only for fields matching-terms lacks"; `intel-sources.md` names the operator source gate as a deliberate doctrine branch.
8. **Test lane (settled).** Full offline lane: fetch-swap mock tests for every new client surface (matching-terms, overview, organic-keywords, organic-competitors, authority snapshot, limits-and-usage flattening) plus the leaf's output contract including measured zeros.
9. **Backlink migration timing (settled by seed acceptance).** Same issue — the backlink skill's operations and offline tests must pass unchanged against the shared core.
10. **Shared library shape (settled).** Follow the secret-env precedent: `_shared/libraries/ahrefs-client/` with an `index.ts` core and colocated offline tests. Both consultants converged on this name independently.
11. **Legacy client disposition (synthesis-settled).** After all backlink import sites (`run-ahrefs.ts`, `ahrefs-cost.ts`, test helpers) are repointed, `ahrefs-rest.ts` is deleted. No compatibility wrapper or re-export — a wrapper preserves exactly the stale skill-`scripts/` import surface the issue exists to remove. The skill-owned type coupling (`PullEndpoint`, `PullScope`, `QueryProfile`, `queryProfilesFor`) is removed from the shared core by replacing it with generic request helpers plus endpoint-specific methods; backlink policy types stay with `ahrefs-cost.ts`.
12. **KD normalization home (synthesis-settled).** The shared client returns raw typed endpoint fields (`keyword_difficulty` from site-explorer, `difficulty` from keywords-explorer), documented on the method contracts. The Journey Strategy leaf's output contract collapses both to one domain-level `kd` field with the raw field name preserved alongside. The client stays a reusable API surface; the drift risk is closed at the leaf boundary where the two names would otherwise meet.
13. **Gate-time credential probe (synthesis-settled).** The orchestrator's gate probes key presence only, through the secret-env resolution boundary — never the value, never quota. Budget adequacy belongs exclusively to the leaf's limits-and-usage preflight; the gate must not mix "key present" with "quota sufficient."
14. **Source-choice artifact contract (synthesis-settled).** `source-choice.json` under the run path with fields `selected_source`, `selected_at`, `ahrefs_key_status`, `reason`, and `capabilities_line` (the exact `## Capabilities` line producers mirror). Producers that need the gate fail closed with `SOURCE_CHOICE_MISSING` when the artifact is absent. Resumed runs reuse the existing artifact without re-asking unless the operator deliberately re-gates.
15. **Leaf shape (synthesis-settled).** One advertised subroutine `r0/pull-ahrefs-data` backed by one skill-local Bun runner exposing two named operations — `authority-snapshot` and `keyword-surfaces` — mirroring how `run-ahrefs.ts` fronts the client. The SKILL.md subroutine table and dispatch update is unconditional per the skill-shape contract.
16. **Test placement (synthesis-settled).** The backlink offline lane (`ahrefs-runner.test.ts`) stays in place untouched and must pass unchanged against the shared core — it is the migration's regression witness. New shared-client surfaces get new colocated tests under `_shared/libraries/ahrefs-client/` per the secret-env shape.

## Detailed Checklist

### Workstream A — Shared client promotion

- [ ] Create `_shared/libraries/ahrefs-client/` with `index.ts` hosting the endpoint-agnostic core: request machinery, bearer auth via secret-env, redaction, retry, quota-cost capture, full-error-body halts.
- [ ] Keep `AhrefsHalt` codes and result shape (`rows`, `costUnits`, `costWarning`, bound-hit reporting hooks) source-compatible for the backlink layer.
- [ ] Preserve the global-fetch testability seam (fetch-swap) in the shared core.
- [ ] Remove the skill-owned type coupling: replace `PullEndpoint`/`PullScope`/`QueryProfile`/`queryProfilesFor` imports with generic request helpers plus endpoint-specific methods; the shared core never imports from a skill's `scripts/`.
- [ ] Leave `ahrefs-cost.ts` (query profiles, cost projection, caps) in the backlink skill, importing shared types as needed.
- [ ] New colocated offline tests under `_shared/libraries/ahrefs-client/` (secret-env shape); the backlink test lane is not moved.

### Workstream B — R0 endpoint surfaces

- [ ] keywords-explorer: `matching-terms` (volume, difficulty, cpc, traffic_potential, parent_topic) and `overview` (shortlist-only fields).
- [ ] site-explorer: `organic-keywords`, `organic-competitors` (gap computed from these two, not a separate endpoint call), authority snapshot (Domain Rating, referring domains, organic-keyword count, traffic value).
- [ ] `subscription-info/limits-and-usage` with one-level flattening exposing `units_limit_*`/`units_usage_*` (dedicated parser for this endpoint only; other endpoints keep strict scalar parsing).
- [ ] Client methods return raw typed endpoint fields with the KD field-name asymmetry (`keyword_difficulty` vs `difficulty`) documented on the method contracts; normalization happens in the leaf output contract (Decision Framing 12).
- [ ] Offline tests for each new surface via the fetch-swap seam.

### Workstream C — Journey-strategy data-pull leaf

- [ ] New advertised leaf subroutine `r0/pull-ahrefs-data.md` backed by one skill-local Bun runner exposing `authority-snapshot` and `keyword-surfaces` operations, with credential boundary and declared outputs under the run path.
- [ ] Two-invocation contract: `authority-snapshot` pull early (before sweep); `keyword-surfaces` pull at the keywords phase, seeded from harvest/VOC vocabulary.
- [ ] Budget preflight via limits-and-usage before each pull; projected-vs-actual unit spend recorded in the leaf's log.
- [ ] Structured HALT codes: `MISSING_ENV` (key unresolvable in Ahrefs mode, from secret-env), `AHREFS_QUOTA_BELOW_PROJECTED_NEED` (preflight shortfall), existing `AhrefsHalt` codes (transport/API failures mid-pull) — each a HALT for operator decision; no silent degradation to estimates.
- [ ] Output contract carries measured zeros as direct signal with provenance rows, and normalizes KD to one `kd` field with the raw endpoint field name preserved.
- [ ] Leaf is Ahrefs-only: it does not run in web-search mode.
- [ ] SKILL.md subroutine table and dispatch updated per the skill-shape contract (unconditional).

### Workstream D — Operator source gate

- [ ] Orchestrator asks the source question once at R0 entry, before the first R0 producer spawn; Ahrefs offered first/preferred when the credential resolves via key-presence probe through the secret-env boundary (never the value, never quota — Decision Framing 13).
- [ ] The choice is written to `source-choice.json` under the run path (`selected_source`, `selected_at`, `ahrefs_key_status`, `reason`, `capabilities_line`); every R0 producer handoff reads it.
- [ ] Producers fail closed with `SOURCE_CHOICE_MISSING` when the artifact is absent; resumed runs reuse the existing artifact without re-asking unless the operator deliberately re-gates.
- [ ] Web-search mode fully functional without the key (pure methodology; leaf skipped).
- [ ] A resolvable key + operator web-search choice is valid; a missing key silently pretending to pull is impossible by construction.

### Workstream E — R0 producer provenance wiring

- [ ] Update every R0 producer subroutine whose method names Ahrefs authority/demand figures — at minimum `r0/sweep-signals.md`, `r0/extract-keywords.md`, and `r0/synthesize-substrate.md` — to read the pull outputs (or the recorded web-search choice) and stamp per-row provenance; producers never embed API calls themselves.
- [ ] Verify `keywords.md` and the marketing-health snapshot carry per-row `kind`/`source`/`date` and the `## Capabilities` gate record per intel-sources.md.

### Workstream F — Backlink skill migration

- [ ] Repoint `run-ahrefs.ts`, `ahrefs-cost.ts`, and test-helper imports at the shared core.
- [ ] Delete `ahrefs-rest.ts` after all import sites are repointed; no compatibility wrapper or re-export remains (Decision Framing 11).
- [ ] `ahrefs-runner.test.ts` offline lane passes unchanged in place (fetch-swap seam preserved) — the migration's regression witness.
- [ ] No operational behavior change to the backlink leaves: operation names, manifest shape, CSV headers, cost reconciliation, and competitor-discovery behavior preserved.

### Workstream G — Index, docs, verification

- [ ] `reference-index.md` rows updated for the moved client, the new shared library, and the new leaf.
- [ ] `intel-sources.md` edited to name the operator source gate as a deliberate third doctrine branch (existing `kind`/`source`/`date` vocabulary retained).
- [ ] `keyword-opportunity.md` cost guidance edited to "run keyword-overview only for fields matching-terms lacks".
- [ ] Full offline test lane: fetch-swap mocks for every new client surface plus the leaf's output contract (including measured zeros, `SOURCE_CHOICE_MISSING` fail-closed behavior, and HALT paths).
- [ ] Verification gates (all confirmed present in `package.json`): `bun run test:ahrefs-env-runner`, `bun run validators:verify-secret-env-index` (with `AHREFS_API_KEY` still indexed), `bun run hooks:typecheck`, `bun run skills:scan` (new advertised subroutine), and `bun run docs:audit-drift` after reference-index updates.
- [ ] No secret value in any log or artifact; logs carry env var names and redacted API bodies only.

## Acceptance Criteria

- A skill other than `test-audit-backlink-portfolio` executes an Ahrefs pull through a declared subroutine without importing from another skill's `scripts/`.
- `test-audit-journey-strategy` R0 producers emit direct Ahrefs signal when the credential resolves and the operator chooses Ahrefs; labeled estimates only on absent/halted source or web-search selection — observable in produced audit parts' provenance labels.
- The four keyword surfaces named in `keyword-opportunity.md` and the authority fields named in `intel-sources.md` each map to a callable client method.
- The backlink skill's existing operations and offline tests pass unchanged against the shared core.
- The secret-env index verifier passes; no secret value appears in any log or artifact.
- An operator without `AHREFS_API_KEY` runs the full blueprint end to end via the web-search mode with correct estimate provenance labels.
- An operator with the key sees Ahrefs offered as preferred at the gate; measured values (including measured zeros) are distinguishable from analyst inference.
- The data-pull leaf runs a limits-and-usage budget preflight before each of its two pulls and records projected versus actual unit spend in its log.
- Insufficient projected budget or a mid-pull Ahrefs halt produces a structured HALT for operator decision; no run silently continues in estimate mode after choosing Ahrefs.
- The new client surfaces and the leaf's output contract are covered by an offline fetch-swap test lane.
- Both r0-intel-method doc edits land, keeping methodology and executable capability in parity.

## Constraints And Exclusions

- Env-name-only credential transport; `.env.example` stays the index; `AHREFS_API_KEY` canonical.
- Cost discipline (tight limits, dedupe before overview, bounded rival count, one pass per locale) stays method-level guidance.
- Excluded: consumer-repo interim copy, GSC, `test-verify` gate changes, blueprint phase-list changes.

## Done Means

Any credentialed skill can pull real Ahrefs data through its own subroutine via the shared client; the Journey Strategy audit's R0 phases produce operator-gated, correctly provenance-labeled authority and demand data end to end, with or without the key; and the backlink skill runs unchanged on the shared core.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/docs/llm-context.md
- .claude/skills/_shared/libraries/r0-intel-method/intel-sources.md
- .claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md
- .claude/skills/test-audit-journey-strategy/SKILL.md
- .claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts
- .claude/skills/_shared/libraries/secret-env/index.ts
- .claude/docs/secret-env-operator-setup.md
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md
- package.json (scripts block, verification-gate confirmation at synthesis)

## Doc/Code Tensions

- **Gate vs blueprint shape (confirmed tension):** the seed requires an operator source question "at the R0 entry (or first data-touchpoint)" while excluding blueprint phase-list changes; the live blueprint's R0 phases are all `checkpoint: false` and `test-audit-journey-strategy` runs as a spawned skill with a blocking handoff that must "never invent data." The gate mechanism must work inside this shape — resolved as Decision Framing 1.
- **Provenance vocabulary divergence:** seed labels `measured (ahrefs)` / `estimate (web-search)` vs `intel-sources.md`'s existing per-row `kind` (direct/indirect) + `source` (`ahrefs`/`web-estimate`) columns — resolved as Decision Framing 3.
- **Seed claim confirmed against live code:** `toScalarRecord` in `ahrefs-rest.ts` drops nested objects, so `limitsAndUsage()` yields near-empty rows for the nested `limits-and-usage` response — the seed's flattening requirement is confirmed, not speculative.
- **Breaker-vs-doctrine split:** `intel-sources.md` documents a hard-block source runtime that does not exist in this framework's skill set; the portable-method doctrine is the operative branch here. The operator gate adds a third deliberate mode (key present, web-search chosen) that the doc does not yet name — folded into Decision Framing 3.
- `.env.example` could not be read directly in this session (tool permission); the seed's claim that `AHREFS_API_KEY` is already indexed there is carried as seed-asserted, cross-supported by `ahrefs-rest.ts`'s live `resolveSecret("AHREFS_API_KEY", ".env")` call and the secret-env verifier's coverage contract.

## Addendum Log

- 2026-07-07: Issue imported from seed `issues/open/shared-ahrefs-capability.md`; planning brief seeded; grill pass requested by operator in the same invocation.
- 2026-07-07: Grill round 1 — operator settled gate mechanism (orchestrator at R0 entry), wiring depth (all R0 touchpoints), provenance vocabulary (extend existing columns), keyless mode (pure methodology).
- 2026-07-07: Grill round 2 — operator settled pull cardinality (two pulls, quality over marginal cost), budget/API failure posture (structured HALT), method-doc edits (both in scope), test lane (full offline).
- 2026-07-07: Planning synthesis — both positions and rebuttals merged; consultant forks 11–16 settled (delete legacy client, KD at leaf boundary, key-presence-only gate probe, source-choice.json contract, advertised leaf with two-operation runner, backlink tests stay put); verification scripts confirmed in package.json. Awaiting operator approval to advance.
