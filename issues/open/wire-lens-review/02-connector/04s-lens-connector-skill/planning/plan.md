# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `02-connector`
Issue root: `issues/open/wire-lens-review/02-connector/04s-lens-connector-skill/`

## User Intent Snapshot

Create the general dev-lens-connector skill that consumes the Lens integration through partitioned subroutines — doctor, provision, publish, pull, resolve — with the client-review flow as the first blueprint-consumed composition.

- Requested change: one general Lens skill ("a general skill for consuming the lens integration" — operator's words; `dev-lens-connector` name operator-picked for the framework's connector vocabulary) with different subroutines for different parts.
- Outcome sought: the orchestrator can route any Lens work to one skill; blueprints invoke its client-review composition; future Lens features add subroutines instead of skills.
- Why this matters now: leaves 01-03 create the primitives (partner identity, runner commands, refine mode); without this skill nothing composes them into a blueprint-consumable capability.
- Constraints and exclusions: no direct Lens API fetches bypassing the integration runner; no widget injection; no Workers deploy; consumes leaf 01 outputs as-is; leaf 02's surface consumed as-is except the one boundary amendment decided below (`## Decision` §1).
- Decision trigger: operator-locked in the series grill (rounds 3-5); the five planning forks are resolved below.

## Observed Symptom

No skill consumes integrations/lens, so the orchestrator cannot route Lens work and blueprints have nothing to invoke.

Concretely: the reference index lists no Lens-consuming skill; the orchestrator's domain routing has no Lens owner; the four buildout blueprints reference a client pick with no phase behind it. The integration commands exist but only an operator typing `bun run integration lens ...` by hand can exercise them.

## Expected Behavior

The skill HALTs without the partner YAML, probes Lens and mockup_host liveness (prompting the operator with exact DNS records when the host is not live), provisions project/domain/key, publishes variants plus gallery and review link, pulls annotations into durable workspace artifacts, and resolves the confirmed batch as N single-id guarded dispatches.

Expanded by subroutine (partitioning settled in `## Decision` §2):

1. `connectors/doctor`: read the global partner YAML (HALT with `MISSING_PARTNER_IDENTITY` naming `/admin-activate-partner` when absent); run the integration doctor; read the Lens partner record via the read-only `partner` runner command (§1); verify `mockup_host` is set and reachable (HTTPS succeeds at the TLS/HTTP layer — any status, since the Mockups Worker legitimately 404s before first upload). When the host is not reachable, prompt the operator with the exact DNS records/custom-domain steps required and wait — never attempt DNS automation.
2. `connectors/provision`: ensure the Lens project (+`client_slug`) → operator id-paste pause (report the new project id, wait for `LENS_PROJECT_ID_PROD` — `ensure-project` runs before that env var exists) → ensure mockup host → ensure domain → mint/ensure the project key; idempotent across re-runs.
3. `connectors/publish`: generate the gallery index page via a fixture-tested script (links all audited variants, zero widget markup, zero CSP meta — the Mockups Worker injects at serve time); upload gallery + variants (first round) or the refined canon (loop rounds) into `/<client_slug>/` via the leaf 06 upload command (planned against its declared interface; live verification owned by leaf 06); ensure one review link starting at the gallery; verify identity by fetching one uploaded URL and confirming content round-trip; report the shareable URL and write review state.
4. `connectors/pull`: run the integration pull; copy the snapshot out of `.temp` into the round-stamped deliverable artifact (§4) and report that path for the refine handoff's `annotations_path`; record freshness in review state.
5. `connectors/resolve`: given leaf 03's `_applied-annotations.json` manifest, collect one explicit operator confirmation covering the enumerated id set, then dispatch N single-id `resolve --id <id> --confirmed-by-user true` commands; record per-id outcomes; continue through failures and HALT at the end naming the failed ids.

## Scope Of The Leaf

.claude/skills/dev-lens-connector/** conforming to the skill-shape contract, consuming the partner YAML and the leaf 02 runner commands, plus one boundary-amended addition to the integration surface.

Named surfaces:

- `.claude/skills/dev-lens-connector/SKILL.md` + `subroutines/connectors/{doctor,provision,publish,pull,resolve}.md` per `.claude/workflow/skill-shape-contract.md`.
- `data/lens-connector-handoff.schema.json` and `data/review-state.schema.json` (skill-local `data/*.schema.json` precedent, e.g. `dev-cf-workers-deploy/data/deploy-handoff.schema.json`).
- `scripts/` limited to deterministic, fixture-testable work: gallery-index generation, mockup-host reachability/served-path probe, typed review-state read/write helpers; no orchestration scripts.
- Boundary amendment (§1): `integrations/lens/commands/partner.ts` — minimal read-only partner-record command mirroring `project.ts`, scope `partner.read`, registered in `integrations/lens/index.ts` and the Lens README command list.
- Workspace artifact residence: `_lens-review/` in the mockup deliverable folder (session file + `round-NNN/` artifacts).
- Docs registration: reference-index rows at merge time; new Development-domains row in `.claude/workflow/orchestrator/domain-routing.md` (no Lens owner exists today).

## Non-Goals

- No blueprint file edits (leaf 05).
- No partner YAML shape changes (leaf 01).
- No new integration commands beyond the single read-only `partner` command decided in §1 — that amendment is explicit, minimal, and recorded; nothing else touches leaf 02's surface.
- No mockup editing (leaf 03 owns refine).
- No DNS automation of any kind, and no Cloudflare OAuth (series non-goal).
- No client-facing email/notification sending — the operator shares the review link.
- No composer/orchestrator subroutine and no second orchestration script layer over the ordered subroutine array.

## Deliverables

- `dev-lens-connector` skill folder: SKILL.md dispatch, five `connectors/*` subroutines, halt-code inventory, handoff + review-state schemas, deterministic scripts (gallery generator, host probe, review-state helpers).
- Read-only `partner` integration command (`integrations/lens/commands/partner.ts`) with README registration.
- Gallery index page generation contract (deterministic, links every variant, safe for serve-time widget injection).
- Operator DNS-prompt procedure with the exact record guidance format.
- Durable `_lens-review/` artifact model: `session.json`, `round-NNN/{publish,annotations,resolve}.json`, `review-link.latest.json`.
- Smoke fixtures for halt paths (missing partner YAML, malformed partner YAML, dead mockup_host, unprovisioned project, upload command unavailable, missing manifest, unconfirmed resolve, partial resolve failure).
- Verification gates if the skill emits gate-checkable artifacts (per `verification-gates.json` precedents).

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with operator-locked decisions.
- Sibling leaf briefs 01-03 (consumed contracts: partner YAML, runner commands, applied-annotations manifest) and leaf 06 (declared upload interface).
- Both planning consultant positions plus both rebuttal addendums and the operator-invoked second rebuttal round (`planning/claude.md`, `planning/codex.md`).
- Grounded surfaces under `## Grounding Anchors`.

## Findings

- The framework's external-connector precedent is exactly this shape: `dev-cf-workers-setup`/`dev-cf-workers-deploy` pair partitioned subroutines with schema-validated handoffs and typed halt codes — but they earned `prep/`/`validation/` partitions through browser automation and registry repair this skill does not have; size to five `connectors/*` files.
- The doctor contract had a missing primitive, found by both consultants: the runner exposes no read-only partner surface. `doctor.ts` checks only config/env/schema/session; the only commands that read the partner record (`ensure-mockup-host`, `ensure-domain`) are guarded writes. The partner YAML carries only `_schema_version` and `name` — no `mockup_host` — so without a read primitive doctor cannot even discover which host to probe. Resolved in §1.
- The skill-shape contract already provides ordered composition: a blueprint phase encodes `subroutines:` as an ordered array carried verbatim and executed in order, and subroutines must not dispatch siblings — so a composer subroutine is both illegal (if it dispatches siblings) and redundant (if it re-implements sequencing in a script). Resolved in §2.
- The runner refuses `resolve` without exactly one `--id` and `--confirmed-by-user true` per dispatch, so "batch resolve with one confirmation" is by construction a skill-side loop: one confirmation, N single-id dispatches, per-id outcomes.
- `pull` overwrites `.temp/integrations/lens/<project-id>/annotations.latest.{json,md}` in place on every run, so round N-1's snapshot is destroyed by round N unless copied out; leaf 03's refine takes `annotations_path` as a handoff input, so any durable residence works mechanically.
- The Mockups Worker injects the widget at serve time and returns 404 both for unknown host and missing object, so pre-upload liveness cannot prove Worker identity — full proof belongs after publish, when a known uploaded path is served.
- Review-link `start_url` must live inside `/<client_slug>/` for partner mockup hosts — the gallery index residence satisfies it by construction.
- `ensure-project` runs before `LENS_PROJECT_ID_PROD` exists and requires an operator paste step mid-provision; provision's contract must model that pause rather than pretending provisioning is one uninterrupted pass.
- CSP: the Lens README's CSP requirements apply to consumer pages embedding review mode; mockup-host serving is the Lens origin's own concern — publish must not add CSP meta tags to variants.

## Judge Synthesis

Both consultants agreed on the spine from their independent positions: runner-only Lens access with a grep-provable gate, deterministic gallery generation as code, durable review state outside `.temp`, two-tier liveness, one-confirmation/N-dispatch resolve, and reuse of the published partner-identity halt codes. The debate resolved three real forks:

- **Composer vs ordered array**: Codex proposed a `phases/client-review` composer routed through a `run-client-review.ts` script; Claude showed the contract's ordered `subroutines:` array already owns sequencing and that a script orchestrator forces operator-interaction points (id-paste pause, DNS wait, resolve confirmation) into TypeScript where they fit poorly. Codex withdrew the composer and `run-client-review.ts` in its rebuttal rounds. Decided: no composer.
- **Partition naming**: Claude proposed `phases/*`; Codex showed `connectors` is a recognized partition and these five targets are connector operations matching the operator-picked vocabulary. Claude conceded. Decided: `connectors/*`.
- **Doctor's partner-record read**: Claude found the missing primitive; Codex confirmed it against the same live files. Claude initially proposed a stale-artifact fallback; Codex rejected it and Claude conceded outright in the second round, strengthened by the verified fact that partner YAML carries no `mockup_host` at all, making the artifact read doctor's only possible source and the degraded mode structurally dishonest. Both consultants converged on adding the minimal read-only `partner` command as primary resolution, with honest non-verifiability as the fallback shape. Decided in §1.

Also merged from Codex: the `_lens-review/round-NNN/` artifact layout, the nine-code halt inventory (including `UPLOAD_COMMAND_UNAVAILABLE` while leaf 06 is blocked), and the fixture list. From Claude: scripts sized to deterministic transforms only, the provision id-paste pause contract, the continue-then-HALT partial-failure contract for resolve, and the identity round-trip check in publish. No open fork remains; no operator call is required beyond normal approval.

## Decision

**§1 — Doctor's partner-record read (boundary amendment).** Add one read-only runner command, `bun run integration lens partner`, mirroring `integrations/lens/commands/project.ts`: command-local partner-key exchange, scope `partner.read` (the scope the API already grants `ensure-domain` for exactly this read), registered in `integrations/lens/index.ts` and the README. This amends the brief's original "no new integration commands" non-goal — recorded explicitly in `## Non-Goals`. Fallback only if implementation constraints reject the amendment: `connectors/doctor` verifies local partner identity, runner health, and reachability of a handoff-supplied host only, and explicitly reports that the Lens partner record is not verifiable from the current runner surface; partner-record verification then occurs at provision time inside the guarded `ensure-*` writes. That fallback costs acceptance criterion 3 its pre-provision reachability (the DNS prompt fires only with a handoff-carried host or post-provision). The withdrawn stale-artifact read (`.temp/.../ensure-mockup-host.latest.json`) is not a permitted fallback.

**§2 — Partitioning (fork 1).** Five subroutines: `subroutines/connectors/{doctor,provision,publish,pull,resolve}.md`. No composer, no `phases/`, `prep/`, or `validation/` partitions. `data/lens-connector-handoff.schema.json` + `data/review-state.schema.json`. Scripts limited to deterministic, fixture-testable work: gallery-index generation, host reachability/served-path probe, typed review-state read/write helpers. Subroutine markdown owns sequencing, HALT/wait contracts, and operator interaction points.

**§3 — Blueprint composition (fork 2).** Leaf 05 encodes the client-review flow as `subroutines: [connectors/doctor, connectors/provision, connectors/publish]` in one blueprint phase; the orchestrator carries the array verbatim and the skill executes it in order. `pull`/`resolve` remain independently invocable for Direct mode and loop rounds. SKILL.md's local-planning block maps a client-review-shaped objective to the same ordered trio when `handoff.subroutines` is omitted; no `lens_action` discriminant beyond what local planning needs.

**§4 — Snapshot residence (fork 3).** `connectors/pull` copies `.temp/integrations/lens/<project-id>/annotations.latest.json` into `_lens-review/round-NNN/annotations.json` in the mockup deliverable folder and reports that path for refine's `annotations_path`. `.temp` stays the integration's own scratch surface.

**§5 — Doctor depth (fork 4).** Two-tier "live": doctor asserts reachability (HTTPS GET against `https://<mockup_host>/` succeeds at the TLS/HTTP layer, any status); publish asserts identity (fetch one uploaded URL post-upload and verify content round-trip). Whether the Worker's 404 carries an identifying header worth asserting in doctor is a named open item for implementation, requiring the `tamdoma-lens` Worker source.

**§6 — Loop bookkeeping (fork 5).** Durable `_lens-review/session.json` (project id, client slug, mockup host, review link id/url, active round, references to round artifacts), schema-backed, plus `round-NNN/{publish,annotations,resolve}.json` and `review-link.latest.json`. Each fact is written by the subroutine that owns it: publish records published set (paths + hashes), review-link URL, round number; pull records snapshot rounds and paths; resolve records the confirmed batch and per-id outcomes. The state file references leaf 03's `_applied-annotations.json` and never duplicates its dispositions. No secret values in any artifact.

**Cross-cutting contracts.** Frontmatter per the connector precedent: `context: fork`, `disable-model-invocation: true`, `user-invocable: true`, `allowed-tools` including Bash. Halt-code inventory (one place, per the `setup-halt-codes.ts` precedent): `INVALID_HANDOFF`, `MISSING_PARTNER_IDENTITY` (naming `/admin-activate-partner`), `INVALID_PARTNER_IDENTITY`, `LENS_DOCTOR_FAILED`, `MOCKUP_HOST_UNREACHABLE` (with the DNS-prompt wait state), `UPLOAD_COMMAND_UNAVAILABLE`, `MISSING_APPLIED_ANNOTATIONS`, `RESOLVE_CONFIRMATION_REQUIRED`, `LENS_RUNNER_COMMAND_FAILED`. Each halt carries the runner command, sanitized args, status/error output when available, and the next operator action; runner failures propagate `LensHttpError` context rather than being wrapped success-shaped.

## Dependencies

- Leaf 01 (partner YAML) and leaf 02 (runner commands): merged, consumed as-is except the §1 amendment.
- Leaf 03 (`_applied-annotations.json` manifest): merged; resolve consumes, never mutates.
- Leaf 06 (upload command): blocked on the Lens-side route; publish plans against its declared interface, live end-to-end acceptance owned by leaf 06.
- Leaf 05 (blueprints) consumes this skill's ordered-array composition; no blueprint edits here.

## Detailed Checklist

- [ ] Boundary amendment (§1)
  - [ ] `integrations/lens/commands/partner.ts` read-only command mirroring `project.ts`: command-local partner-key exchange, scope `partner.read`, artifact write to `.temp/integrations/lens/partner.latest.json` (unscoped partner-level residence).
  - [ ] Register in `integrations/lens/index.ts`; add the command row and scope-table row to `integrations/lens/README.md`.
  - [ ] If implementation rejects the amendment: encode the honest non-verifiability fallback in `connectors/doctor.md` exactly as §1 states, including the acceptance-criterion-3 cost note.
- [ ] Skill scaffold and contracts
  - [ ] SKILL.md: framework frontmatter (`context: fork`, `disable-model-invocation: true`, `user-invocable: true`, Bash in allowed-tools), dispatch table, `## Subroutines` catalog with the five `connectors/*` rows, local-planning block defaulting client-review-shaped objectives to the ordered doctor→provision→publish trio, halt-code inventory.
  - [ ] `data/lens-connector-handoff.schema.json` (`$schema: "handoff-v1"`, optional ordered `subroutines`, required inputs, `outputs.log_path`) + `data/review-state.schema.json`; fixtures for both.
  - [ ] Mode-independent dispatch: non-empty `handoff.subroutines` executes exact targets in order; omitted targets use local planning.
- [ ] `connectors/doctor.md`
  - [ ] Partner YAML gate reusing `MISSING_PARTNER_IDENTITY`/`INVALID_PARTNER_IDENTITY` verbatim from the leaf 01 consumer contract.
  - [ ] Runner doctor invocation; partner-record read via `partner` command per §1; reachability probe per §5.
  - [ ] Operator DNS prompt with exact records; explicit wait state (`MOCKUP_HOST_UNREACHABLE`); no automation.
- [ ] `connectors/provision.md`
  - [ ] `ensure-project` → operator id-paste pause (report id, wait for `LENS_PROJECT_ID_PROD`) → `ensure-mockup-host` → `ensure-domain` → `mint-key` lane; per-command env-precondition table; idempotent re-run assertions; typed HALTs on unresolvable states.
- [ ] `connectors/publish.md`
  - [ ] Gallery generator script: fixture-tested, links all variants, no widget markup, no CSP meta.
  - [ ] First-round variant upload and loop-round canon upload lanes against leaf 06's declared interface (`UPLOAD_COMMAND_UNAVAILABLE` while blocked); `ensure-review-link` with gallery `start_url` under `/<client_slug>/`.
  - [ ] Identity round-trip check post-upload; operator URL report; review-state write per §6.
- [ ] `connectors/pull.md`
  - [ ] Runner pull; copy into `_lens-review/round-NNN/annotations.json` per §4; report the path for refine's `annotations_path`; freshness + review-state write.
- [ ] `connectors/resolve.md`
  - [ ] Manifest consumption from leaf 03's `_applied-annotations.json` (read-only); single batch confirmation (`RESOLVE_CONFIRMATION_REQUIRED` without it); N single-id guarded dispatches; per-id outcomes in review state; continue-then-HALT partial-failure contract naming failed ids; idempotent re-run (verify runner's already-resolved 4xx behavior during implementation; open item).
- [ ] Verification and regression
  - [ ] Smoke fixtures: missing partner YAML, malformed partner YAML, dead mockup host, unprovisioned project, upload command unavailable, missing manifest, unconfirmed resolve, partial resolve failure.
  - [ ] Canonical spawn-lane invocation exercised with a fixture handoff.
  - [ ] Grep gate: no direct Lens API URL outside `integrations/lens/`.
  - [ ] Skill-shape scan passes; `bun run hooks:typecheck` / `bun run hooks:verify` pass.
  - [ ] Docs staging: reference-index rows per surface; `domain-routing.md` Development row for the Lens review domain without disturbing existing rows.

## Acceptance Criteria

Skill invocable through the canonical spawn lane with a handoff, every subroutine carries contracts and halt codes, and smoke fixtures cover the halt paths.

Individually checkable:

1. A fixture handoff through the canonical spawn lane reaches the skill and dispatches the requested subroutine; an ordered `subroutines` array executes exactly in order.
2. Missing partner YAML produces `MISSING_PARTNER_IDENTITY` naming `/admin-activate-partner`.
3. Dead `mockup_host` produces the operator DNS prompt with exact records and a wait state (under the §1 fallback, reachable only with a handoff-carried host or post-provision — this cost is accepted and documented).
4. Provision + publish on fixtures yields the gallery/variants upload calls and a review-link report artifact; pull copies the snapshot into `_lens-review/round-NNN/`.
5. Resolve consumes a fixture manifest, refuses without the single batch confirmation, and records per-id results with it.
6. The `partner` read command (when amended in) returns the partner record read-only with scope `partner.read` and never mutates.
7. Halt-path smoke fixtures pass; hooks verification and skill-shape scan pass.

## Constraints And Exclusions

No direct Lens API fetches bypassing the integration runner; no widget injection; no Workers deploy; consumes leaf 01 output as-is and leaf 02's surface as-is except the §1 read-only `partner` command.

Inherited bindings: operator gates the loop; one review link per project; prod-only Lens; write commands carry `--confirmed-by-user true`; `resolve` takes exactly one `--id` per dispatch; no secrets in YAML or artifacts.

## Done Means

The orchestrator can spawn one skill that takes a buildout from "audited variants on disk" to "client-ready review link," keeps the annotation loop moving with durable round artifacts, and closes it out with a confirmed batch resolve — with every Lens byte flowing through the integration runner.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator/domain-routing.md`
- `integrations/lens/README.md`
- `integrations/lens/index.ts`
- `integrations/lens/commands/doctor.ts`, `integrations/lens/commands/project.ts`, `integrations/lens/commands/ensure-mockup-host.ts`, `integrations/lens/commands/resolve.ts`
- `integrations/lens/shared.ts`
- `.claude/skills/admin-activate-partner/SKILL.md`
- `.claude/skills/dev-cf-workers-setup/`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`
- `issues/open/wire-lens-review.md` (parent seed)
- Sibling repo: `tamdoma-lens/docs/data-model.md`, `tamdoma-lens/workers/mockups/src/index.ts`

## Doc/Code Tensions

- The brief's original doctor contract ("read the partner record") had no legal mechanism: the runner exposes no read-only partner surface, `doctor.ts` checks only config/env/schema/session, the partner-record readers are guarded writes, and the partner YAML carries only `_schema_version` and `name`. Resolved by the §1 boundary amendment; both consultants confirmed the gap against the live files.
- The brief's `doctor/connect` naming diverged from the skill-shape contract's two-segment ID rule; resolved to `connectors/doctor` (recognized `connectors` partition).
- The operator's original brief assigned subdomain setup to "the Workers skills"; the grounded Lens architecture assigns it to the Lens-side Mockups Worker + DNS pointing, reducing this skill's infra role to probe-and-prompt. Recorded in the parent seed; this brief encodes the resolved shape.
- `.claude/workflow/orchestrator/domain-routing.md` currently lists no Lens owner — this leaf introduces the owner and must update routing without disturbing existing domain rows.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
- 2026-07-05: Operator-directed series restructure — the upload command moved from leaf 02 to new trailing leaf 06 (`04-upload-integration/06s-lens-upload-command/`). Publish's upload lane composes the leaf 06 command; its fixture-level acceptance here is unchanged, and its live end-to-end verification is owned by leaf 06.
- 2026-07-05: Planning synthesis — both independent positions, both rebuttals, and an operator-invoked second rebuttal round merged; all five forks resolved (no composer, `connectors/*` partition, round-stamped durable snapshots, two-tier liveness, `_lens-review` session state) and the §1 read-only `partner` command adopted as an explicit boundary amendment with the honest non-verifiability fallback.
