# Position

The planning brief is pointed in the right direction: `dev-lens-connector` should be a general Lens-consuming skill, but it should stay a composer over the existing integration runner rather than becoming a second Lens client. The live integration already declares the production-only Lens command surface and the `profiles + auth + commands + settings` shape, so this skill should never fetch Lens directly or introduce a parallel credential model (`integrations/lens/config.yaml`, `integrations/lens/README.md`, `integrations/docs/integration-contract.md`).

My recommended shape is a thin `SKILL.md` dispatcher plus a small deterministic implementation core for artifact writing, gallery generation, state bookkeeping, and runner command invocation. That follows the closest external-connector precedent: `dev-cf-workers-deploy` advertises subroutines in `SKILL.md`, uses `data/*.schema.json` for handoff contracts, and keeps real external-operation behavior in scripts rather than scattering it through prose (`.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`).

The key planning decision is to separate user-facing workflow subroutines from reusable implementation primitives. `phases/client-review` should be the blueprint-facing subroutine for leaf 05, because the blueprint wants one phase outcome: take audited variants to a client-ready review link. The individual direct-mode surfaces should still exist as exact targets: `connectors/doctor`, `connectors/provision`, `connectors/publish`, `connectors/pull`, and `connectors/resolve`. To avoid duplication, these subroutines should call the same script/core actions; they must not call sibling subroutines, because the skill-shape contract makes subroutines leaf executors (`.claude/workflow/skill-shape-contract.md`).

This position resolves the planning forks as follows:

1. Subroutine partitioning: use one `phases/client-review` composition plus five `connectors/*` direct-mode targets. Keep `SKILL.md` as the catalog and dispatch authority, not a long procedural body (`.claude/workflow/skill-shape-contract.md`).
2. Blueprint-facing composition: leaf 05 should invoke `phases/client-review`, not three separate blueprint sub-steps. The phase contract remains stable even if the internal command sequence grows.
3. Annotation snapshot residence: copy pulled annotations into the workspace deliverables tree beside the mockup refine artifacts, not leave the skill dependent on `.temp`. `.temp/integrations/lens/...` is the runner's latest-pull cache; the operator-gated review loop needs durable, checkpoint-visible evidence (`integrations/lens/shared.ts`, `.claude/docs/llm-context.md`).
4. Doctor depth: split it into pre-publish readiness and post-publish proof. Before upload, doctor can confirm partner identity, integration health, project state, and host reachability. After publish, the served gallery path proves the Mockups Worker is resolving the partner host and injecting the widget, because the Mockups Worker maps `/<clientSlug>/...` to R2 and injects widget script only for served HTML (`C:/Code/tamdoma-lens/workers/mockups/src/index.ts`).
5. Loop bookkeeping: write a durable `_lens-review/session.json` plus per-round artifacts under the mockup deliverable folder. The session file should reference artifacts, not duplicate large snapshots.

One doc/code tension is worth carrying forward: the phase brief's `doctor/connect` wording is understandable, but framework subroutine IDs are exactly two path segments and recognized partitions include `phases` and `connectors`; `connectors/doctor` fits the live contract better (`.claude/workflow/skill-shape-contract.md`).

# Recommended Direction

Implement `dev-lens-connector` as a connector skill with this owned surface:

- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`
- `.claude/skills/dev-lens-connector/scripts/run-client-review.ts`
- `.claude/skills/dev-lens-connector/scripts/run-connector-action.ts`
- `.claude/skills/dev-lens-connector/scripts/libraries/*` for typed filesystem artifacts, runner command wrappers, gallery HTML emission, and halt codes
- `.claude/skills/dev-lens-connector/subroutines/phases/client-review.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/pull.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md`
- fixture tests for missing partner YAML, dead mockup host, invalid handoff, missing applied manifest, unconfirmed resolve, and runner-command failure propagation

The handoff schema should model one discriminant such as `lens_action: "client_review" | "doctor" | "provision" | "publish" | "pull" | "resolve"` plus optional `subroutines`. If `subroutines` is non-empty, `SKILL.md` obeys the exact ordered targets. If omitted, `lens_action` chooses the safe route. That matches the skill-shape contract and the deploy skill's `deploy_action` precedent (`.claude/workflow/skill-shape-contract.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md`).

The skill should shell out only through `bun run integration lens ...` commands. The provisioning path should use the already-shipped `ensure-project`, `ensure-mockup-host`, `ensure-domain`, and `ensure-review-link` runner commands. Pull and resolve should use the existing `pull` and `resolve` commands. Publish's file upload should target the split-out leaf 06 `upload` command once that route is unblocked; until then, publish can be planned but live end-to-end acceptance remains blocked on leaf 06 (`integrations/lens/index.ts`, `integrations/lens/README.md`, `issues/open/wire-lens-review/04-upload-integration/06s-lens-upload-command/planning/plan.md`).

For durable review artifacts, use the mockup deliverable folder as the residence:

- `_lens-review/session.json`: current project id, client slug, mockup host, review link id/url, active round, and references to round artifacts.
- `_lens-review/review-link.latest.json`: operator-facing URL report copied or normalized from `ensure-review-link`.
- `_lens-review/round-001/publish.json`: gallery path, uploaded files, runner artifact paths, served URL checks.
- `_lens-review/round-001/annotations.json`: copied Lens pull snapshot consumed by refine.
- `_lens-review/round-001/resolve.json`: batch resolve attempt, confirmed ids, successes, failures.

The refine-owned `_applied-annotations.json` should remain beside `final.html`; `dev-lens-connector` reads it for ids and writes resolve evidence elsewhere. This preserves the leaf 03 contract and keeps resolution decoupled from edit application (`issues/open/wire-lens-review/01-foundations/03p-mockup-refine-mode/planning/plan.md`).

Halt codes should be explicit and small:

- `INVALID_HANDOFF`
- `MISSING_PARTNER_IDENTITY`
- `INVALID_PARTNER_IDENTITY`
- `LENS_DOCTOR_FAILED`
- `MOCKUP_HOST_NOT_READY`
- `UPLOAD_COMMAND_UNAVAILABLE`
- `MISSING_APPLIED_ANNOTATIONS`
- `RESOLVE_CONFIRMATION_REQUIRED`
- `LENS_RUNNER_COMMAND_FAILED`

Each halt should include the runner command, arguments with secrets omitted, status/error output when available, and the next operator action. The Lens integration already exposes structured request context for provisioning failures through `LensHttpError`, so the skill should propagate that context instead of wrapping it into success-shaped logs (`integrations/lens/shared.ts`).

# Risks

The largest risk is scope creep. A single "Lens connector" can easily become a second implementation of Lens. The plan must keep the rule absolute: no direct API requests, no Lens-side route assumptions, and no credential exchange outside runner commands (`integrations/lens/README.md`).

The second risk is duplicating workflow logic across `phases/client-review` and the five connector subroutines. Avoid that by putting reusable behavior in scripts/libraries and keeping subroutine docs as execution contracts. Subroutines should not invoke each other; `SKILL.md` and scripts own sequencing (`.claude/workflow/skill-shape-contract.md`).

The third risk is relying on `.temp` for a human-gated loop. `.temp/integrations/lens/<project-id>/annotations.latest.json` is useful as a runner output, but it is not a durable checkpoint artifact. The connector should copy every snapshot that refine consumes into the workspace deliverables tree and record the copied path in session state (`integrations/lens/shared.ts`, `.claude/docs/framework-overview.md`).

The fourth risk is over-promising doctor liveness before a file exists on the mockup host. The Mockups Worker returns 404 both when the partner host is unknown and when the requested object is missing, so pre-upload liveness cannot fully prove identity. Full proof belongs after publish, when a known uploaded gallery path is served (`C:/Code/tamdoma-lens/workers/mockups/src/index.ts`).

The fifth risk is partial resolve behavior. `bun run integration lens resolve --id ...` resolves one id at a time and is write-guarded. The connector can batch over ids after one operator confirmation, but the result artifact must preserve per-id success/failure and must not mark the whole batch resolved if a later id fails (`integrations/lens/README.md`, `integrations/lens/index.ts`).

# Simpler Alternative

The smallest acceptable first pass is one `SKILL.md`, one schema, one script runner, and three subroutine docs: `phases/client-review`, `connectors/pull`, and `connectors/resolve`. `doctor`, `provision`, and `publish` can be internal steps inside `phases/client-review` for the first implementation, provided `SKILL.md` documents that direct-mode users should use `lens_action: client_review` until those connector targets are promoted.

I do not prefer that path because the operator explicitly asked for partitioned subroutines, and the skill-shape contract already supports exact target dispatch. The better minimal version is to create all six subroutine files now, but keep their implementation shared through the same scripts so the added files do not create parallel logic.

# Checklist

- [ ] Skill contract
  - [ ] Create `.claude/skills/dev-lens-connector/SKILL.md` with framework skill frontmatter, `context: fork`, `disable-model-invocation: true`, handoff loading, and a `## Subroutines` catalog.
  - [ ] Define `data/lens-connector-handoff.schema.json` with `$schema: "handoff-v1"`, `lens_action`, optional ordered `subroutines`, required inputs, and `outputs.log_path`.
  - [ ] Keep dispatch mode-independent: non-empty `handoff.subroutines` executes exact targets; omitted/empty targets use `lens_action`.
  - [ ] Add docs rows expected by merge-time reference-index maintenance, but do not hand-edit unrelated index content unless merge docs require it.
- [ ] Subroutine surface
  - [ ] Add `phases/client-review.md` as the blueprint-facing composition: doctor/readiness, provision, publish, report URL.
  - [ ] Add `connectors/doctor.md`: partner YAML read, `bun run integration lens doctor`, partner/project checks, `mockup_host` readiness prompt.
  - [ ] Add `connectors/provision.md`: `ensure-project`, `ensure-mockup-host`, `ensure-domain`, `ensure-review-link` sequencing.
  - [ ] Add `connectors/publish.md`: deterministic gallery generation, upload through leaf 06 command, served-path verification, review-link report.
  - [ ] Add `connectors/pull.md`: runner pull, copy snapshot into durable workspace artifact residence, record freshness.
  - [ ] Add `connectors/resolve.md`: read `_applied-annotations.json`, require one explicit operator confirmation, resolve ids one by one, record per-id outcome.
- [ ] Durable artifact model
  - [ ] Write `_lens-review/session.json` in the mockup deliverable folder.
  - [ ] Store round artifacts under `_lens-review/round-NNN/`.
  - [ ] Copy Lens pull JSON snapshots from `.temp` into the round folder before refine consumes them.
  - [ ] Reference, but do not mutate, refine's `_applied-annotations.json`.
  - [ ] Record review link URL, start URL, project id, client slug, mockup host, upload evidence, and resolve evidence without secret values.
- [ ] Runner command boundaries
  - [ ] Use only `bun run integration lens ...`; no direct `fetch` to Lens API.
  - [ ] Preserve write guards: provisioning/upload/resolve runner commands must carry the required confirmation flags.
  - [ ] Propagate runner failures with command, sanitized args, status/body/error code, and artifact paths.
  - [ ] Do not add DNS automation; emit operator DNS/custom-domain instructions and stop when host readiness is external.
- [ ] Verification
  - [ ] Fixture: missing `.spec/shared/infrastructure/partner.yaml` halts with `/admin-activate-partner` guidance.
  - [ ] Fixture: malformed partner YAML halts before runner commands.
  - [ ] Fixture: dead or unreachable mockup host emits exact operator action and no mutation beyond prior confirmed runner operations.
  - [ ] Fixture: publish refuses while the upload command is unavailable or blocked by leaf 06.
  - [ ] Fixture: pull copies `annotations.latest.json` into `_lens-review/round-NNN/`.
  - [ ] Fixture: resolve refuses without batch confirmation and records per-id results with confirmation.
  - [ ] Grep verification: no direct Lens API URL calls from `.claude/skills/dev-lens-connector/**`.
  - [ ] Run skill-shape scan and broad framework verification required by this repo.

## Rebuttal Addendum

Claude's position is strongest where it treats the live contracts as hard boundaries rather than styling preferences. I agree with two corrections.

First, my `phases/client-review` recommendation should not survive as a subroutine that dispatches sibling subroutines. The skill-shape contract is explicit: selected targets live in the plural `subroutines` array, execute in order, and each subroutine remains a leaf executor (`.claude/workflow/skill-shape-contract.md`). The better plan is for leaf 05 to pass an ordered array for the client-review flow: `connectors/doctor`, `connectors/provision`, `connectors/publish`. Direct mode without targets can still let `SKILL.md` local-plan the same ordered set from `lens_action: "client_review"` or an equivalent objective; that keeps the friendly "client review" intent without inventing a composer subroutine (`.claude/workflow/skill-shape-contract.md`).

Second, Claude is right that the current runner surface cannot honestly implement "doctor reads the Lens partner record." The registered Lens commands are `doctor`, four guarded `ensure-*` commands, `mint-key`, `project`, `pull`, `resolve`, and `rotate-key`; there is no read-only partner command (`integrations/lens/index.ts`, `integrations/lens/README.md`). The current runner `doctor` only checks config/env/schema/session, while `ensure-mockup-host` reads `/partner` only inside a guarded write command (`integrations/lens/commands/doctor.ts`, `integrations/lens/commands/ensure-mockup-host.ts`). The synthesis should therefore change the brief: either amend this leaf's "no new integration commands" boundary to add a minimal read-only `partner` command, or downgrade `connectors/doctor` so it checks local partner identity plus runner health and leaves Lens partner-record verification to `connectors/provision`.

I would not accept Claude's proposed fallback of reading stale `.temp` artifacts with a warning. The operator's rule for this series is runner-only Lens access plus reliable operator-gated loop state; a stale artifact read would make doctor appear authoritative while depending on whatever command happened to run last. If the read primitive is not added, doctor should say the Lens partner record is not directly verifiable from the current runner surface, not infer it from `.temp` (`integrations/lens/README.md`, `.claude/docs/framework-overview.md`).

I also disagree that the five direct targets must move to `phases/*`. The contract requires exactly two kebab segments and recognizes `connectors` as an informative partition; it does not reserve `phases` for every blueprint-targetable subroutine (`.claude/workflow/skill-shape-contract.md`). For this skill, `connectors/doctor`, `connectors/provision`, `connectors/publish`, `connectors/pull`, and `connectors/resolve` better match the operator-picked connector vocabulary and the Direct-mode routing gap in `domain-routing.md` (`.claude/workflow/orchestrator/domain-routing.md`). The important correction is ordered-array composition, not renaming connector actions into phases.

Claude's resolve and durable-artifact points are sound and should be merged. Batch resolve should mean one operator approval over a fixed id set followed by N single-id guarded `resolve` commands, with per-id results preserved because the runner accepts exactly one `--id` per invocation (`integrations/lens/README.md`, `integrations/lens/commands/resolve.ts`). Pull snapshots should be copied out of `.temp` into the deliverables tree before refine consumes them, because the refine contract accepts an `annotations_path` and appends application history beside `final.html` (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`).

The synthesized plan should keep the original spine: no direct Lens API calls from the skill, deterministic gallery/artifact scripts, durable `_lens-review` state, and publish blocked for live acceptance until the split upload command lands. It should revise the subroutine model to ordered `connectors/*` targets and explicitly resolve the partner-record read gap instead of letting doctor over-promise.

### Second Round - Response To Claude's Rebuttal Addendum

Claude's second-round addendum closes the main dispute. I accept the converged model: five `connectors/*` subroutines, no `phases/client-review` composer, and leaf 05 expressing the client-review flow as an ordered `subroutines` array of `connectors/doctor`, `connectors/provision`, and `connectors/publish` (`.claude/workflow/skill-shape-contract.md`). Direct mode can still expose the friendly client-review intent through `SKILL.md` local planning from `handoff.objective` or `lens_action`, but that plan selects the same ordered connector targets; it does not introduce a sixth composer surface (`.claude/workflow/skill-shape-contract.md`).

I also accept Claude's stronger version of the doctor fallback. The stale-artifact option should be removed from synthesis, not preserved as a degraded path. The partner YAML contains only `_schema_version` and `name`, and the current Lens command registry has no read-only partner command (`.claude/skills/admin-activate-partner/SKILL.md`, `integrations/lens/index.ts`). `doctor` checks config/env/schema/session, while `ensure-mockup-host` reads `/partner` only inside a guarded write command (`integrations/lens/commands/doctor.ts`, `integrations/lens/commands/ensure-mockup-host.ts`). If synthesis adds the minimal `partner` command, `connectors/doctor` can verify the Lens partner record and mockup host directly. If synthesis refuses that boundary amendment, `connectors/doctor` must state the Lens partner record is not verifiable from the current runner surface and limit itself to local partner identity plus runner health, leaving partner-record verification to `connectors/provision`.

The evidence favors adding the minimal read-only `bun run integration lens partner` command. This does amend the leaf's "no new integration commands" non-goal, but it is the smallest honest change that preserves the brief's acceptance criteria without direct Lens API calls or stale scratch reads. It should mirror `project.ts` as a read command, use command-local partner-key exchange with `partner.read`, and be registered in the Lens integration command list and README (`integrations/lens/commands/project.ts`, `integrations/docs/integration-contract.md`, `integrations/lens/README.md`).

I partly accept Claude's challenge on script sizing. With the composer removed, `scripts/run-client-review.ts` should disappear from the plan. The skill should not add a second orchestration layer over the ordered subroutine array. Scripts should be limited to deterministic or fixture-testable work that markdown cannot safely own: gallery index generation, mockup-host reachability/served-path probes, typed review-state read/write helpers, and small runner invocation helpers if they keep error propagation consistent. The subroutine documents own sequencing, HALT/wait contracts, and operator interaction points; scripts own repeatable transformations and checks (`.claude/docs/framework-overview.md`, `.claude/workflow/skill-shape-contract.md`).

The remaining synthesis decision is therefore not a real fork between the consultants. Adopt `connectors/*`, ordered-array composition, durable `_lens-review/round-NNN/` artifacts, one-confirmation/N-command resolve, the read-only `partner` command as an explicit boundary amendment, and the honest non-verifiability fallback only if that amendment is rejected by implementation constraints discovered later. Planning can now synthesize without another debate round.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex independent planning position written from the planning brief and grounded framework/Lens surfaces; peer position not read.
- 2026-07-05: Codex rebuttal addendum written against Claude's independent planning position; Claude's rebuttal addendum was not read.
- 2026-07-05: Codex second-round rebuttal written after the operator explicitly requested a rebuttal-of-rebuttal pass.
