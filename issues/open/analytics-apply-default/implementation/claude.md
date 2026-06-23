# Position

The planning brief is settled: all four planning forks resolved on evidence, no open user choice (`planning/plan.md` `## Decision`). So this is **not** a place to re-open *what* to build. The implementation question is *order, placement, and the artifact contracts the planning decision named but did not pin down* — and doing it at the lowest net complexity the host surfaces already allow.

The whole fix lands on six concrete surfaces, and the live code makes the execution seam unusually clean:

- **Apply-mode wiring** is a four-line YAML edit per blueprint. The apply phases today carry only a decorative `scope:` and declare no `inputs:` (`local-business-website.md:163-170`); `loadBlueprintPhaseInputs` reads only `phase?.inputs` (`handoff-resolver.ts:529`); `load-handoff.md:118` defaults `mode` to `plan`. Adding `inputs: { mode: apply }` is the entire wiring fix. The preflight also needs a bounded `subroutines:` list — and `invoke-contract.md:93` confirms a non-empty ordered `subroutines` array is *mandatory exact execution*, so the list mechanically guarantees preflight never reaches `apply/execute-api-sequence`.
- **The contract test** has the machinery already: `test-analytics-config-contracts.ts` imports `js-yaml` (line 14) and is a pure `assert()`-driven `run()` (lines 20-144). A new assertion family that parses the four blueprints' phase YAML is an extension, not a new file or new pattern.
- **Configure-existing** has a single insertion seam. `SKILL.md:241-253` Phase 5 calls `create container` / `create property` unconditionally, *then* `workspace-resolver`, *then* `execute-api-sequence`. `workspace-resolver` is already documented as running "after container is created **or identified**" (`SKILL.md:109`). So configure-existing is a branch *in front of* the two create calls that yields a `container_path` / `property_name`; everything downstream stays shared and untouched. This is exactly the convergence the planning Fork C asserted.
- **The gate** reuses the `verify-analytics-id.js` shape wholesale (arg parse, fixture corpus, `--self-test`, `runFixture`, exit codes; lines 12-201). The only new judgment is *where the file lives* and *what artifact it reads*.

Two facts shift real work into the implementation phase and deserve naming up front:

1. **The analytics skill has no `scripts/` directory and no executable gate today** — every gate script in the repo lives under `.claude/skills/dev-build-astro/scripts/`. "Analytics-owned gate" (planning Fork D) therefore has no physical precedent; placement is a genuine implementation decision, not a copy.
2. **Configure-existing turns re-runs into a realistic path, and `execute-api-sequence` is not idempotent** — it `POST`s new variables/triggers/tags and HALTs mid-sequence on any failure, "partial state unsafe" (`execute-api-sequence.md:185,377-387`). Against a *fresh* container that is fine; against an *existing, already-configured* container a second run duplicates entities or HALTs. The planning brief flagged this as a residual risk; implementation has to take a deliberate posture, not inherit silence.

# Recommended Direction

Land the change as **one coherent set of edits across the six surfaces, sequenced so the guard test and the wiring arrive together**, with configure-existing and the gate built on the shared seam rather than beside it.

Ordered execution structure:

**Stage 0 — Lock the contract test against current (red) state first.**
Add the blueprint-parsing assertion family to `test-analytics-config-contracts.ts` *before* touching blueprints, so it fails on today's unwired phases. This makes the wiring edit verifiable (red→green) and the omission permanently unshippable. The assertions: for each of the four analytics-bearing blueprints, parse the phase list (reuse the already-imported `js-yaml`), find `analytics-apply-execute` and assert `inputs.mode === 'apply'`; find `analytics-apply-preflight` and assert `inputs.mode === 'apply'` **and** a `subroutines:` list that contains only startup/load-handoff/credential steps and excludes `apply/execute-api-sequence`.

**Stage 1 — Wire the four blueprints.**
Add `inputs: { mode: apply }` to each `analytics-apply-execute` phase; add `inputs: { mode: apply }` + the bounded `subroutines:` list to each `analytics-apply-preflight`. Leave `analytics-config` (`scope: plan`) untouched. Stage 0's test goes green. Confirm `load-handoff.md` mode resolution and that `check-credentials.md:147`'s `MISSING_CREDENTIALS` HALT is now reachable in preflight.

**Stage 2 — Credential provisioning + the decline branch artifact.**
Intake collects the apply/decline decision and the non-secret IDs (existing `GTM-XXXX` / GA4 property, or greenfield parent accounts) into `/.spec/shared/business/integrations/google-analytics.yaml`; OAuth values stay env-only and detection-only (`check-credentials.md:61-84` already detects, never solicits). Preflight runs the readiness check and **writes a branch artifact** into `deliverable_dir` recording `apply-elected | declined` plus the existing-vs-greenfield target shape. On decline: log the "ship un-configured" branch + later-apply path, keep the build green as plan-only. This converts the currently-unreachable `failure_action: block` (handoff row `PCC-LBW-027`) into a recorded, deliberate branch.

**Stage 3 — Configure-existing target resolution.**
Add `subroutines/api/resolve-target.md` (sibling to `workspace-resolver.md`) that runs at the head of `SKILL.md` Phase 5: if an existing target ID was supplied, resolve `container_path` via GTM `GET accounts/containers:lookup?tagId=GTM-XXXX` (fallback `containers.list` + `publicId` filter) and reuse a GA4 property's `measurementId` via `dataStreams.list/get`; else fall through to the existing create-container/create-property calls (which need parent accounts). Both branches hand a `container_path` to the unchanged `workspace-resolver` → `execute-api-sequence`. Add the lookup/list endpoints to `_shared/subroutines/connectors/gtm-api.md`.

**Stage 4 — The analytics-owned gate.**
Create `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` mirroring `verify-analytics-id.js` (arg parse, `runFixture`, `--self-test`, exit codes). It reads `outputs.json` + the Stage-2 branch artifact and keys pass/fail off the *recorded branch decision*: fail when apply was elected but `outputs.json` has no published version or empty variables/triggers/tags; pass plan-only and declined runs. Wire one new **blocking** Phase-Contract row per blueprint (`enforced_by: skill-gate-script`, `evidence:` → the new script), with a fixture corpus: configured-pass, empty-fail, plan-only-pass, declined-pass. `contracts-verify.ts` will check the `evidence` path exists, so the script must land before/with the row.

**Stage 5 — Propagate + docs.**
Apply Stages 1/4 to all four blueprints (3 website + 1 landing-page). Update `SKILL.md` (apply reachable + configure-existing branch), `check-credentials.md` (decline branch, existing-target credential relaxation), `execute-api-sequence.md` (idempotency posture), `kit/contracts.md`, and the `reference-index.md` analytics row.

On the two implementation-level decisions I called out — my recommendations, flagged as the real forks for the rebuttal round:

- **Gate placement → new `scripts/` dir under the analytics skill**, not `dev-build-astro/scripts`. The gate inspects `outputs.json` produced by `arch-create-analytics-config`; `dev-build-astro` is the Astro build skill and is the wrong owner. Placement is free (the Phase-Contract `evidence` column is the path that runs), so ownership should follow the artifact. Accepts the cost of being the first gate script outside `dev-build-astro/scripts`.
- **Idempotency posture → minimal, not full reconciliation.** For configure-existing, `resolve-target` should detect a container that already carries a Tamdoma-published version and **HALT with a clear "already configured; re-apply not supported in this pass" code** rather than silently duplicating. Full name-collision reconciliation / update-in-place is real scope and is *not* what this issue asked for (the issue is "make apply the default," not "make apply re-runnable"). Recommend documenting re-run-against-configured as a known boundary.

# Risks

Severity-ordered:

1. **Partial-apply corruption on configure-existing re-run (high).** `execute-api-sequence` is create-only and HALTs mid-sequence leaving partial state (`execute-api-sequence.md:377-387`). Against an operator's existing live container, a re-run or mid-sequence HALT can leave duplicate or half-written tags in a *published-to* container. Mitigation: the Stage-3 "already-configured → HALT" guard; keep publish strictly last (it already is, Step 8). Do **not** attempt silent idempotency in this pass.
2. **Gate placement breaks `contracts-verify` if row and script desync (medium).** A new blocking row whose `evidence` path doesn't yet exist fails `contracts-verify.ts`. Mitigation: land the script before/with the rows; run `bun .claude/workflow/scripts/contracts-verify.ts` per blueprint.
3. **Contract-test YAML parsing brittleness (medium).** The new assertion family parses blueprint phase YAML; blueprints are large markdown files with a frontmatter+body split. Mitigation: parse the same way the blueprint loader does, assert on the phase objects, and add a negative fixture (an unwired phase must fail) so the test proves it can fail.
4. **Four-blueprint drift (medium).** The landing-page blueprint lives in a different workspace (`landing-pages/`) and may not have identical phase ids/failure-code prefixes. Mitigation: enumerate each blueprint's actual analytics phase block + Phase-Contracts prefix before editing; the Stage-0 test covers all four so drift is caught.
5. **Credential-relaxation regression (low-medium).** `check-credentials.md:131` requires both `oauth_present` AND `integrations_present` (parent accounts). Configure-existing must not hard-require parent accounts when an existing target is supplied, but must still require OAuth. Mitigation: relax `integrations_present` to "required only on the greenfield branch," keep OAuth mandatory; cover both branches in the gate fixtures.
6. **Secret leakage into artifacts (low, but non-negotiable).** The branch artifact and `outputs.json` must never carry OAuth values. Mitigation: the artifact records only the decision + non-secret IDs; reuse the existing `***`-masking convention (`check-credentials.md:169-171`).

# Simpler Alternative

**Phase the landing in two sequenced changes instead of one.** Change A = "apply is reachable": Stages 0/1/2/4 + the create-only path (no configure-existing) + the gate. That alone closes the original defect — a credentialled greenfield run ships a configured, published container, and the gate proves it. Change B = configure-existing (Stage 3) lands second, behind the same credential plumbing.

Why it's worth recording: Stage 3 carries the highest risk (mutating an operator's *existing live* container) and the only genuinely new API surface. Splitting it out lets the core fix ship and be verified against the failure that motivated the issue, while the riskier branch gets its own review. It is **sequencing, not a scope cut** — the planning decision keeps configure-existing in scope, and Change B is committed, not dropped.

Cheaper sub-option inside either path: make the **branch artifact a field on the existing `outputs.json`** rather than a separate file, if the gate can read one artifact instead of two. Reduces the new-artifact surface; the planning brief said "outputs.json + preflight branch artifact" but did not mandate two physical files. Flagged for the rebuttal round.

# Checklist

### Stage 0 — Contract test first (red)
- [ ] Add a blueprint-parsing assertion family to `.claude/hooks/tests/test-analytics-config-contracts.ts` using the already-imported `js-yaml` (line 14).
- [ ] For each of the four blueprints: assert `analytics-apply-execute` has `inputs.mode === 'apply'`.
- [ ] For each: assert `analytics-apply-preflight` has `inputs.mode === 'apply'` AND a `subroutines:` list excluding `apply/execute-api-sequence`.
- [ ] Add a negative fixture / inline case proving an unwired phase fails the assertion.
- [ ] Run `bun .claude/hooks/tests/test-analytics-config-contracts.ts` — expect FAIL on current state.

### Stage 1 — Apply-mode wiring (green)
- [ ] Add `inputs: { mode: apply }` to each `analytics-apply-execute` phase (4 blueprints).
- [ ] Add `inputs: { mode: apply }` + bounded `subroutines:` (startup/load-handoff/check-credentials only) to each `analytics-apply-preflight`.
- [ ] Confirm `analytics-config` (`scope: plan`) unchanged.
- [ ] Re-run the contract test — expect PASS.
- [ ] Spot-check `load-handoff.md:118` mode resolution and that `check-credentials.md:147` HALT is now reachable in preflight.

### Stage 2 — Credential provisioning + decline branch
- [ ] Add the intake-collection step: apply/decline decision + non-secret IDs → `/.spec/shared/business/integrations/google-analytics.yaml`.
- [ ] Keep OAuth values env-only and detection-only; persist no secret values to any tracked artifact.
- [ ] Define preflight to write a branch artifact (`apply-elected | declined`, target shape) into `deliverable_dir`.
- [ ] On decline: log "ship un-configured" + later-apply path; keep build green as plan-only.
- [ ] Update the `analytics-apply-preflight → -execute` handoff semantics so "declined" is a recorded branch, not an unreachable block.

### Stage 3 — Configure-existing target resolution
- [ ] Add `subroutines/api/resolve-target.md` (sibling to `workspace-resolver.md`), invoked at the head of `SKILL.md` Phase 5.
- [ ] Existing target → `container_path` via GTM `containers:lookup?tagId=GTM-XXXX` (fallback `containers.list` + `publicId`); reuse GA4 `measurementId` via `dataStreams.list/get`.
- [ ] Greenfield → keep existing create-container/create-property calls (need parent accounts).
- [ ] Both branches converge on the unchanged `workspace-resolver` → `execute-api-sequence`.
- [ ] Add lookup/list endpoints to `_shared/subroutines/connectors/gtm-api.md`.
- [ ] Add the "already-configured container → HALT" idempotency guard; do not attempt silent reconciliation.
- [ ] Relax `check-credentials` so parent accounts are required only on the greenfield branch; keep OAuth mandatory.

### Stage 4 — Analytics-owned gate
- [ ] Create `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js` mirroring `verify-analytics-id.js` (arg parse, `runFixture`, `--self-test`, exit codes).
- [ ] Read `outputs.json` + the Stage-2 branch artifact; key pass/fail off the recorded decision.
- [ ] Fail apply-elected-but-empty; pass plan-only and declined.
- [ ] Add fixtures: configured-pass, empty-fail, plan-only-pass, declined-pass; wire `--self-test`.
- [ ] Add one blocking Phase-Contract row per blueprint (`enforced_by: skill-gate-script`, `evidence:` → new script, unique `failure_code`).
- [ ] Run `bun .claude/workflow/scripts/contracts-verify.ts` per blueprint — expect PASS (evidence path exists).

### Stage 5 — Propagation + docs
- [ ] Confirm all four analytics-bearing blueprints carry Stage 1 + Stage 4 edits (3 website + 1 landing-page; enumerate each blueprint's phase ids + failure-code prefix first).
- [ ] Update `SKILL.md` (apply reachable + configure-existing branch), `check-credentials.md`, `execute-api-sequence.md`, `kit/contracts.md`, `reference-index.md`.
- [ ] Confirm no per-blueprint logic duplication — behavior lives in shared subroutines + the gate.

### Verification & regression
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] `test-analytics-config-contracts.ts` existing assertions still pass (no drift).
- [ ] `contracts-verify.ts` passes for all four blueprints.
- [ ] `verify-analytics-id.js` and `verify-consent-lifecycle.js` unchanged and still pass `--self-test`.
- [ ] `validate-handoff-schema` accepts the new `inputs`/`subroutines` on the apply phases.

### Preservation constraints
- [ ] Do not change the desired-state generator's tag/trigger output.
- [ ] Do not alter `verify-analytics-id.js` / `verify-consent-lifecycle.js` behavior.
- [ ] Do not fold in analytics-ID provisioning or consent-policy work.
- [ ] Keep publish on the checkpoint-guarded execute path; never let plan/preflight publish.
- [ ] Never log/persist OAuth values; env-only and detection-only.

## Rebuttal Addendum

Measured against Codex's independent implementation position (`implementation/codex.md`) and re-grounded against the live gate-dispatch path this turn. We converge on the spine: treat the synthesized planning decision as the executable contract; no resolver-level `scope → mode` rule; blueprint wiring + contract-test extension as the first slice (extending `test-analytics-config-contracts.ts`, not a new harness); a bounded non-mutating preflight subroutine list; a branch artifact — not phase `scope` — as the gate's source of truth; one analytics-owned target-resolution step before `workspace-resolver`; and an analytics-owned gate explicitly not folded into `dev-build-astro`. Three points reshape the picture.

**1. Gate wiring — Codex named the right runtime surface; both positions underspecified it, and the live hook settles the placement fork. (Concede + correction.)** My independent Position wired the gate through the blueprint Phase-Contract `evidence` row and leaned on `contracts-verify.ts` for existence. That is only the *static* check. The *runtime* blocking dispatch is `posttool-skill.ts → runVerificationGates`, which reads `verification-gates.json` from the invoked skill's own directory (`.claude/hooks/posttool/posttool-skill.ts:84-87`), iterates blocking gates whose `phases` include the running `handoff.phase` (`posttool-skill.ts:108-116`), and resolves the gate script relative to that same skill dir (`posttool-skill.ts:258`). The analytics skill has **no** `verification-gates.json` today — a new one is required there, a step neither of us listed. Codex's reference to `verification-gates.json` was therefore closer to the enforcement reality than my Phase-Contract framing, and I adopt it. Two consequences: (a) the gate-placement fork I flagged resolves to *analytics-owned* mechanically, not by preference — `posttool-skill.ts:258` joins the script path to the owning skill's dir, so the script physically cannot live under `dev-build-astro/scripts` and still be dispatched by the analytics skill's registry; (b) because all four blueprints invoke `arch-create-analytics-config` under the same phase name, a single registry entry keyed on `phases: ["analytics-apply-execute"]` covers all four, so the blueprint Phase-Contract row stays as the complementary static/`contracts-verify` assertion, not the runtime trigger. (The hook also supports `type: "evidence"` token-matching — `posttool-skill.ts:134-256` — but the branch-conditional pass/fail logic, pass declined / fail apply-elected-but-empty, cannot be expressed as static token assertions, so the gate must be `type: "script"`, which both positions assumed.)

**2. Idempotency — Codex exposes a real hole my coarse guard misses, but the full reuse/update engine overshoots this issue. (Concede the gap; reject update-in-place.)** My Position placed a single "already-configured → HALT" guard in `resolve-target`. Codex is right that this misses the partial-state retry path: `execute-api-sequence` creates variables → triggers → tags → version → publish and HALTs mid-sequence on any create failure, "partial state unsafe" (`.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md:377-387`); on retry the container has no published version yet, so my resolve-target guard reads "not configured," proceeds, and re-creates the already-created variables → duplicates. So a guard at resolve-target alone is insufficient; idempotency has to live at the create step, and that much I adopt. But Codex's remedy — list existing resources, exact-name match, "reuse **or update** exactly one match," create when none, HALT on ambiguity — overshoots on its riskiest word: *update*. Editing an existing tag/trigger/variable on an operator's live, already-published container is an outward-facing mutation beyond this issue's surface ("make apply the default," not "make apply an in-place editor"), and the planning brief booked partial-apply idempotency as a *residual risk / implementation concern to take a posture on* (`planning/plan.md` `## Decision` residual risks; Workstream 3 "Flag partial-apply idempotency… as an explicit implementation concern"), not a locked update-in-place deliverable. The bounded posture that closes Codex's gap without the edit semantics: list-by-exact-name before each create and **skip on exact match** (idempotent create, retry-safe, zero duplicates), keep `resolve-target`'s already-fully-configured → HALT for the operator-already-complete case, and adopt Codex's HALT-on-ambiguity (cheap and correct). That is create-or-skip, not reconcile — it avoids the update/rollback machinery Codex also says it wants to avoid, on the one surface that touches a live published container.

**3. Branch-artifact shape — Codex is right; I withdraw my `outputs.json`-field sub-option. (Concede.)** My Simpler Alternative floated collapsing the branch artifact into a field on `outputs.json`. The live skip contract kills it: on a declined or plan-only run `execute-api-sequence` returns null (`execute-api-sequence.md:57-65`) and `outputs.json` need not exist at all. The gate must still read the branch decision in exactly that case to *pass* it; if the decision lived only on `outputs.json`, the gate could not distinguish "declined → pass" from "apply elected but the skill died before writing outputs → fail." A separate, always-written preflight branch artifact is therefore required — as Codex has it, with its richer diagnostic field set (decision, mode, api_mode, oauth-presence booleans, missing env-var names without values, existing-target IDs, plan-only-continue flag). I drop the single-file sub-option.

Net effect on the three forks I flagged: gate placement → resolved in agreement (analytics-owned, now mechanically grounded); branch-artifact shape → resolved in agreement (separate artifact); idempotency → narrowed to one real sub-fork for synthesis — create-or-skip + HALT (my line) vs. Codex's reuse-or-update engine, where I concede the retry gap Codex found and reject only the update-in-place half. One corroboration: Codex's `phase-actor.ts` anchor for `scope`/`inputs` being distinct parsed fields aligns with the `handoff-resolver.ts:529` `phase?.inputs`-only contract grounding the shared no-`scope→mode`-rule decision; I did not re-read `phase-actor.ts` this turn. State stays `I-draft` — Codex's implementation rebuttal addendum is still pending.

## Addendum Log

- 2026-06-22 — Scaffold created during seed import.
- 2026-06-22 — Initial independent implementation position written against the approved `planning/plan.md`. Re-grounded the execution seams this turn: `handoff-resolver.ts:529`, `load-handoff.md:118`, `check-credentials.md:131,147`, `execute-api-sequence.md:241-387`, `invoke-contract.md:93` (subroutines = mandatory exact execution), `SKILL.md:241-253` Phase 5 dispatch (configure-existing insertion seam), `verify-analytics-id.js` (gate template), `local-business-website.md:163-170` + Phase Contracts `1155-1186`, and confirmed the analytics skill has **no** `scripts/` dir (gate-placement fork). Recommended a Stage 0→5 ordering (test-first), and flagged three implementation forks for the rebuttal round: gate placement (new analytics `scripts/` dir vs. `dev-build-astro/scripts`), branch-artifact shape (separate file vs. field on `outputs.json`), and configure-existing idempotency posture (HALT-on-already-configured vs. reconcile). State stays `I-draft`.
- 2026-06-22 — Claude implementation rebuttal addendum written against Codex's independent position (did not read Codex's rebuttal, which is pending). New grounding this turn against the runtime gate-dispatch path: `posttool-skill.ts:84-87,108-116,258` (reads the invoked skill's own `verification-gates.json`, matches blocking gates by `handoff.phase`, resolves the gate script relative to the skill dir), `dev-build-astro/verification-gates.json` + `subroutines/phases/verification-gates.md` (the per-skill gate-registry model), and re-confirmed `execute-api-sequence.md:57-65` (null on plan/disabled) and `:377-387` (mid-sequence HALT, create-only, no skip logic). Conceded two of my three flagged forks to Codex (gate placement → analytics-owned, now mechanically forced by `posttool-skill.ts:258`, and requiring a new `verification-gates.json` in the analytics skill that neither position listed; branch-artifact shape → separate always-written artifact, since `outputs.json` may be absent on declined runs). Narrowed idempotency to one sub-fork for synthesis: I concede Codex's partial-state retry gap but reject the update-in-place half, recommending create-or-skip + HALT-on-ambiguity over a reuse-or-update engine. State stays `I-draft` (Codex's rebuttal addendum still pending).
