# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `02-connector`
Issue root: `issues/open/wire-lens-review/02-connector/04s-lens-connector-skill/`

## User Intent Snapshot

Create the general dev-lens-connector skill that consumes the Lens integration through partitioned subroutines — doctor, provision, publish, pull, resolve — with the client-review flow as the first blueprint-consumed subroutine.

- Requested change: one general Lens skill ("a general skill for consuming the lens integration" — operator's words; `dev-lens-connector` name operator-picked for the framework's connector vocabulary) with different subroutines for different parts.
- Outcome sought: the orchestrator can route any Lens work to one skill; blueprints invoke its client-review subroutine; future Lens features add subroutines instead of skills.
- Why this matters now: leaves 01-03 create the primitives (partner identity, runner commands, refine mode); without this skill nothing composes them into a blueprint-consumable capability.
- Constraints and exclusions: no direct Lens API fetches bypassing the integration runner; no widget injection; no Workers deploy; consumes leaf 01 and leaf 02 outputs as-is.
- Decision trigger: operator-locked in the series grill (rounds 3-5); remaining forks below.

## Observed Symptom

No skill consumes integrations/lens, so the orchestrator cannot route Lens work and blueprints have nothing to invoke.

Concretely: the reference index lists no Lens-consuming skill; the orchestrator's domain routing has no Lens owner; the four buildout blueprints reference a client pick with no phase behind it. The integration commands exist but only an operator typing `bun run integration lens ...` by hand can exercise them.

## Expected Behavior

The skill HALTs without the partner YAML, probes Lens and mockup_host liveness (prompting the operator with exact DNS records when the host is not live), provisions project/domain/key, publishes variants plus gallery and review link, pulls annotations into workspace artifacts, and batch-resolves on operator approval.

Fully expanded by subroutine (final partitioning is a consult decision; this is the operator-locked capability set):

1. `doctor/connect`: read the global partner YAML (HALT naming `/admin-activate-partner` when absent); run the integration doctor; read the partner record; verify `mockup_host` is set and live (served by the Mockups Worker). When the host is not live, prompt the operator with the exact DNS records/custom-domain steps required and wait — never attempt DNS automation.
2. `provision`: ensure the Lens project (+`client_slug`), ensure the project domain, ensure the project key exists via the `lens-mint-key` command surface; idempotent across re-runs.
3. `publish`: generate the gallery index page linking all audited variants; upload gallery + variants (first round) or the refined canon (loop rounds) into `/<client_slug>/` via the leaf 06 upload command (`04-upload-integration/06s-lens-upload-command/` — blocked on the Lens-side route; publish's upload lane is planned against that command's declared interface and live-verified in leaf 06); ensure one review link starting at the gallery via the leaf 02 `ensure-review-link` command; report the shareable URL to the operator.
4. `pull`: run the integration pull; place/refresh the annotations snapshot where the workspace expects it (workspace artifact residence decided in planning) for the refine phase to consume.
5. `resolve`: given the applied-annotations manifest from the refine subroutine (leaf 03), batch-resolve the enumerated ids after one explicit operator confirmation covering the batch.

## Scope Of The Leaf

.claude/skills/dev-lens-connector/** conforming to the skill-shape contract, consuming the partner YAML and the leaf 02 runner commands.

Named surfaces:

- `.claude/skills/dev-lens-connector/SKILL.md` + partitioned subroutines per `.claude/workflow/skill-shape-contract.md`.
- Handoff contract (JSON schema per the framework's skill-local `data/*.schema.json` precedent, e.g. `dev-cf-workers-deploy/data/deploy-handoff.schema.json`).
- Workspace artifact residences for the review-link report and annotations snapshot.
- Docs registration: reference-index rows at merge time, domain-routing ownership entry if the routing table gains a Lens domain.

## Non-Goals

- No blueprint file edits (leaf 05).
- No new integration commands (leaf 02) and no partner YAML shape changes (leaf 01).
- No mockup editing (leaf 03 owns refine).
- No DNS automation of any kind, and no Cloudflare OAuth (series non-goal).
- No client-facing email/notification sending — the operator shares the review link.

## Deliverables

- `dev-lens-connector` skill folder: SKILL.md dispatch, partitioned subroutines for the five capabilities, halt-code inventory, handoff schema.
- Gallery index page generation contract (deterministic, links every variant, safe for serve-time widget injection).
- Operator DNS-prompt procedure with the exact record guidance format.
- Smoke fixtures for halt paths (missing partner YAML, dead mockup_host, unprovisioned project, missing manifest).
- Verification gates if the skill emits gate-checkable artifacts (per `verification-gates.json` precedents).

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- Sibling leaf briefs 01-03 (consumed contracts: partner YAML, runner commands, applied-annotations manifest).
- Grounded surfaces under `## Grounding Anchors`.

## Findings

- The framework's external-connector precedent is exactly this shape: `dev-cf-workers-setup`/`dev-cf-workers-deploy` pair partitioned subroutines with schema-validated handoffs and typed halt codes — the connector should mirror that discipline rather than invent lighter structure.
- The canonical spawn lane requires registered skills to be invoked with handoff JSON through `Agent`/`Task` with `context: fork` (`.claude/workflow/orchestrator.md`); the skill must therefore declare its handoff contract from day one to be blueprint-consumable in leaf 05.
- The Mockups Worker injects the widget at serve time (`tamdoma-lens/workers/mockups/src/index.ts` per the Lens reference index), so publish uploads raw HTML — any framework-side widget concern would be double injection.
- Review-link `start_url` must live inside `/<client_slug>/` for partner mockup hosts (`tamdoma-lens/docs/data-model.md`) — the gallery index residence satisfies it by construction.
- CSP: the Lens README's CSP requirements apply to consumer pages embedding review mode; mockup-host serving is the Lens origin's own concern — publish must not add CSP meta tags to variants.

## Recommended Direction

dev- prefix per the external-connector precedent, partitioned subroutines per the skill-shape contract, shelling to bun run integration lens commands rather than direct API calls.

Expanded: the skill is a composer, not a client — every Lens interaction goes through the integration runner (Bash shellout per the framework's cross-skill `scripts/run-*.ts` precedent where scripting is needed), every blueprint interaction goes through the handoff contract, and every failure is a typed HALT the orchestrator's halt runbook can act on. The client-review flow (doctor → provision → publish) is the composition the blueprints consume; pull and resolve stay independently invocable for Direct-mode use.

## Decision Framing

Inherited settled decisions: skill name `dev-lens-connector`; five-capability set; gallery + single review link; operator relays the choice; batch resolve with one confirmation; runner-only API access.

Open forks for the consults:

1. Subroutine partitioning: five flat subroutines vs phases/connectors/validation folders per the larger-skill convention — size the structure to the actual complexity.
2. Blueprint-facing composition: does leaf 05 invoke one `phases/client-review` orchestrating subroutine, or the doctor/provision/publish trio as separate blueprint sub-steps? (Affects leaf 05's Phase Contracts rows; decide here, consume there.)
3. Annotations snapshot workspace residence: copy `.temp` artifacts into the workspace deliverables tree (durable, checkpoint-visible) vs reference `.temp` in place (ephemeral) — durability across the operator-gated loop and compaction favors the deliverables tree.
4. Doctor depth: is mockup_host liveness a simple HTTP probe of a known path, or does it verify Mockups Worker identity (e.g. a served fixture file after first upload)? Define "live" precisely.
5. Loop bookkeeping: where does the skill record loop round state (published set, outstanding annotations, approval status) so a resumed session knows where the review stands?

## Detailed Checklist

- [ ] Skill scaffold and contracts
  - [ ] SKILL.md with dispatch table, `dev` prefix registration, handoff schema (`data/*.schema.json`), halt-code inventory.
  - [ ] Conformance with `.claude/workflow/skill-shape-contract.md` including subroutine partitioning rules.
- [ ] doctor/connect subroutine
  - [ ] Partner YAML read + HALT contract (cites leaf 01's documented convention).
  - [ ] Integration doctor invocation; partner record read; `mockup_host` presence + liveness per fork 4.
  - [ ] Operator DNS prompt with exact records; explicit wait state, no automation.
- [ ] provision subroutine
  - [ ] Project/domain/key ensure via leaf 02 commands; idempotency assertions; typed HALTs on unresolvable states.
- [ ] publish subroutine
  - [ ] Deterministic gallery index generation (all variants linked, no widget markup, no CSP additions).
  - [ ] First-round variant upload and loop-round canon upload lanes; review-link ensure; operator-facing URL report artifact.
- [ ] pull subroutine
  - [ ] Integration pull invocation; snapshot placement per fork 3; freshness reporting.
- [ ] resolve subroutine
  - [ ] Applied-annotations manifest consumption (leaf 03 contract); single-confirmation batch resolve; per-id result reporting; partial-failure handling defined.
- [ ] Verification and regression
  - [ ] Smoke fixtures for every HALT path.
  - [ ] Canonical spawn-lane invocation exercised with a fixture handoff.
  - [ ] No direct HTTP to the Lens API anywhere in the skill (grep-provable).
  - [ ] `bun run hooks:typecheck` / `bun run hooks:verify` pass; docs rows staged for merge-time index maintenance.

## Acceptance Criteria

Skill invocable through the canonical spawn lane with a handoff, every subroutine carries contracts and halt codes, and smoke fixtures cover the halt paths.

Individually checkable:

1. A fixture handoff through the canonical spawn lane reaches the skill and dispatches the requested subroutine.
2. Missing partner YAML produces the documented HALT naming `/admin-activate-partner`.
3. Dead `mockup_host` produces the operator DNS prompt with exact records and a wait state.
4. Provision + publish on fixtures yields the gallery/variants upload calls and a review-link report artifact.
5. Resolve consumes a fixture manifest and refuses without the single batch confirmation.
6. Halt-path smoke fixtures pass; hooks verification passes.

## Constraints And Exclusions

No direct Lens API fetches bypassing the integration runner; no widget injection; no Workers deploy; consumes leaf 01 and leaf 02 outputs as-is.

Inherited bindings: operator gates the loop; one review link per project (subject to fork on reuse decided in leaf 02); prod-only Lens.

## Done Means

The orchestrator can spawn one skill that takes a buildout from "audited variants on disk" to "client-ready review link," keeps the annotation loop moving, and closes it out with a confirmed batch resolve — with every Lens byte flowing through the integration runner.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/orchestrator.md`
- `integrations/lens/README.md`
- `issues/open/wire-lens-review.md` (parent seed)
- Sibling leaf briefs: `01p-partner-activation/planning/plan.md`, `02p-lens-runner-commands/planning/plan.md`, `03p-mockup-refine-mode/planning/plan.md`
- Sibling repo: `tamdoma-lens/docs/data-model.md`, `tamdoma-lens/docs/reference-index.md` (Mockups Worker rows)

## Doc/Code Tensions

- The operator's original brief assigned subdomain setup to "the Workers skills"; the grounded Lens architecture assigns it to the Lens-side Mockups Worker + DNS pointing, reducing this skill's infra role to probe-and-prompt. Recorded in the parent seed; this brief encodes the resolved shape.
- `.claude/workflow/orchestrator/domain-routing.md` currently lists no Lens owner — this leaf introduces the owner and must update routing without disturbing existing domain rows.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
- 2026-07-05: Operator-directed series restructure — the upload command moved from leaf 02 to new trailing leaf 06 (`04-upload-integration/06s-lens-upload-command/`). Publish's upload lane composes the leaf 06 command; its fixture-level acceptance here is unchanged, and its live end-to-end verification is owned by leaf 06.
