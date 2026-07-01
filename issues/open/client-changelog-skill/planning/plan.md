# Planning Brief — client-changelog-skill

## User Intent Snapshot

- **Requested change:** Create a first-class, user-invocable broadcasting skill named `cast-draft-changelog` (via `meta-create-skill`) that turns a just-completed round of client work into a plain-English, client-facing changelog with an honesty + link-proofing + authenticity discipline baked into the skill instead of applied from memory.
- **Outcome sought:** After the operator finishes a change round with the agent, one invocation produces a consistent client-changelog deliverable: grouped by the user-visible area the change touched, written in plain client language, every claim traceable to a real change, and — when the change actually has a user-visible URL — proven by a production link, with a deploy-gate note when the site is not yet published.
- **Why this matters now:** The `cast` (broadcasting) domain is defined as the owner of external client communication, yet it carries only one skill (`cast-pbn-status-report`, a satellite-network status surface). The single most common client-communication artifact a service business hands a client ("here is what we changed, here is the proof") has no owning skill, so it degrades to unverified inline authoring on every fix round.
- **Constraints and exclusions:** No invented changes, statistics, or client details — every claim reconciles against the workspace's real modified files. Production links only (canonical domain, never localhost/preview). Sending stays an operator action. Client-facing only (not developer changelogs/release notes/git history). The skill is general (any change round, any workspace), not website-only; website link-proofing and deploy-gating are conditional features that engage only when the change targets a user-visible, deployable site.
- **Decision trigger:** Planning synthesis is complete and every fork is resolved (see Judge Synthesis / Decision). Approve planning to advance to implementation planning.

## Scope

In scope (systemic, framework-owned):

- A user-invocable `cast` skill `cast-draft-changelog`, authored through `meta-create-skill`, inheriting `principles-cast.md` and the `/.spec/broadcasting/` deliverables home.
- An **input contract** whose narrative is read from the live session by default, with an optional explicit `change_narrative` override for headless/orchestrated runs or deterministic re-generation (a directly-invoked skill can read the working chat; `context: fork` isolates only the orchestrated spawn-lane path from orchestrator context — `.claude/skills/_template/SKILL.md:33`, `.claude/workflow/orchestrator.md`). Alongside the narrative: a required `workspace_root`, and a required **discriminated `proof_source`** — `git-workspace` (the gate observes modified files/diffs from the target root) or `provided-file-list` (a changed-file locator the gate must re-verify against the real workspace) — plus an optional `canonical_domain` and optional per-change URL overrides consumed only on derivation failure. Proof always comes from real modified files, so honesty holds regardless of narrative source.
- A process that groups changes by user-visible area when the work maps to areas/pages, rewrites each change into plain client language reusing the shared `humanizer-validator` library, conditionally proofs each change that maps to a real user-visible URL with a canonical-domain production link, and renders a deploy-gate operator note when the target site is not yet published.
- A deliverable with a defined frontmatter shape and a fixed placement under the broadcasting deliverables home, following the naming convention (no new central registry, because none exists).
- An **in-skill self-verification gate** (the skill refuses to emit on failure) that hard-fails on any unsourced claim, any malformed/non-canonical cited link, or any humanizer anti-AI-smell failure.
- Landing through shared surfaces: `reference-index.md` registration and the `cast` roster, so every workspace inherits the skill with no per-project edits.

## Non-Goals

- No new `change_surface` state field, schema field, or workspace-state artifact (the seed assumed one that does not exist).
- No central "deliverable-type registry" is created or required (none exists; `deliverable_type` is only a free-form field on the batch-manifest schema).
- No live HTTP resolution of cited links at author time (links are frequently pre-deploy); liveness is carried by the deploy-gate note.
- No registered `verification-gates.json` posttool gate (the skill is invoked directly, not walked); verification is in-skill.
- No sending/publishing: emitting the changelog file is the skill's job; sending it to the client and deploying the site stay operator/other-skill concerns.
- No developer-facing changelog, release notes, or git-history rendering.
- **No external-system or no-file change coverage.** A client-visible change with no observable workspace file/deliverable evidence (an action taken through an external system) is out of scope for this skill; there is no asserted-proof lane. A future workflow that needs it must bring its own explicitly verifiable proof source.
- The single hand-authored one-off is not "the work" — it is ephemeral evidence and is not tracked or migrated.

## Deliverables

- New skill folder `.claude/skills/cast-draft-changelog/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, and any partitioned subroutines the shape needs, generated through `meta-create-skill`.
- The skill's input contract, process steps, deliverable frontmatter shape, and in-skill verification checklist.
- A registered row in `.claude/docs/reference-index.md` (Skills table) and presence in the `cast` roster.
- The emitted client-changelog artifact convention: `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md` (flat date-slug, mirroring the existing `discord/<date>-slug.md` pattern).

## Inputs Reviewed

- Seed report: `issues/open/client-changelog-skill.md` (imported as pre-planning source; see Doc/Code Tensions for re-resolution results).
- Operator grill answers (planning grill): source of truth = session context + real modified files; name = `cast-draft-changelog`; placement = flat date-slug; links = conditional + auto-derived; link check = structural only; gate = in-skill self-verification; reconcile against = real modified files; severity = hard-fail honesty + humanizer.
- Both consultant independent positions (`claude.md`, `codex.md`), both rebuttal addendums, and both operator-requested second-layer addendums — judged and merged this synthesis pass.
- Live codebase surfaces listed under Grounding Anchors.

## Findings

- **The `cast` gap is real.** `principles-cast.md` defines the domain as external communication; the orchestrator maps `cast → /.spec/broadcasting/`; the only `cast` skill is `cast-pbn-status-report`. A client-changelog skill is a legitimate, missing `cast` surface. (`.claude/skills/_principles/principles-cast.md`, `.claude/workflow/orchestrator.md:48`, `.claude/skills/cast-pbn-status-report/`)
- **`meta-create-skill` is the correct creation path, and this is enforced.** Both `meta-create-skill` and `admin-design-mini-blueprint` Step 1 state that a new framework skill folder must go through `meta-create-skill`. The operator's challenge resolves in the seed's favor. (`.claude/skills/meta-create-skill/SKILL.md`, `.claude/skills/admin-design-mini-blueprint/SKILL.md`)
- **`change_surface` does not exist.** A repo-wide grep finds `change_surface` only inside the seed. There is no workspace-state field enumerating modified/created files. The real post-launch change flow is `admin-design-mini-blueprint` → orchestrator walk → `targeted/apply-change`, producing per-phase logs + modified deliverables — not a consolidated change surface. The skill's record of "what changed" is therefore the **session context** (narrative) reconciled against **real modified files** (proof), per the operator. (grep; `.claude/workflow/orchestrator/mini-blueprint-plan.md`)
- **There is no deliverable-type registry.** `deliverable_type` is only a pattern-validated free-form string on `batch.schema.yaml` for `_batch.yaml` manifests, meaning "type folder name." "Register the type" resolves to: define the skill's `output-type`, a fixed deliverables path, and a frontmatter shape — not registering into a central table. (`.claude/schemas/batch.schema.yaml`)
- **The humanizer discipline is real and reusable.** `.claude/skills/_shared/libraries/humanizer-validator/` (with `run-validator.ts`) plus `humanizer-contract/` provide deterministic anti-AI-smell rules already used for site copy. The changelog rewrite reuses this, it does not reinvent it. Note: the authenticity discipline (no invented change) is a *separate* mechanism (source reconciliation), not something the humanizer provides. (`.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`)
- **In-skill self-verification is the established `cast` pattern.** `cast-pbn-status-report` renders then re-parses its own output (parse5 post-render) and refuses to write on failure. `cast-draft-changelog` follows the same self-contained verification shape rather than a walked posttool gate. (`.claude/skills/cast-pbn-status-report/subroutines/validation/post-render.md`)
- **Chat access depends on the invocation path; a real canonical-host source exists.** The `context: fork` runtime *"isolate[s] skill execution from orchestrator context"* (`.claude/skills/_template/SKILL.md:33`) — that isolation is against the orchestrator on the spawned-worker path (`.claude/workflow/orchestrator.md`), not a wall against the operator's own session. The `skill-shape-contract.md:50-52` leaf-executor rule governs a skill spawning *other* subagents, not reading the chat. So a directly-invoked `cast-draft-changelog` can read the live session for the narrative; an orchestrated invocation would use the explicit `change_narrative` input instead. Separately, `canonical_host` is a required deploy-config field (`.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json:33`) and the authoritative host used for sitemap-host verification in `deploy-core.ts`, so auto-deriving the canonical domain is grounded, not aspirational.

## Judge Synthesis

Both consultants independently reached the same architecture, and across one rebuttal round plus an operator-requested deeper round they converged with **no fork left for the operator**. Judged on host-codebase fit and the six planning lenses (QA, Systems, Security, Scale, Intent, DRY), authorship set aside, the merged decisions are:

1. **Session-context access — RESOLVED (operator-decided).** A directly-invoked skill can read the live working session, so the skill sources the "what changed" narrative from the chat by default and also accepts an optional explicit `change_narrative` input (for headless/orchestrated runs or deterministic re-generation). The `context: fork` isolation clause applies to the orchestrated spawn-lane path, not operator-direct invocation. Honesty does not depend on the narrative source: the skill always proves each claim against the workspace's real modified files. (Corrects the earlier synthesis, which wrongly asserted a forked skill "cannot" read the chat — that rested on a misread of the leaf-executor spawn rule.)
2. **Proof source — discriminated union with an observed-proof floor (was residual).** `git-workspace` mode observes modified files/diffs from the target root. `provided-file-list` mode accepts a changed-file list but treats it as a **locator, not proof**: the gate re-verifies each path against the real workspace (the file exists on disk, and where the workspace is under git it actually shows as modified) and rejects any list claiming changes the workspace does not show. The gate hard-fails if the selected proof source cannot observe the narrative; it never silently falls back from proof to narrative-only, nor from observed proof to asserted proof.
3. **Canonical domain — auto-derive-first with a guaranteed override.** The skill derives the canonical host from the workspace's deploy configuration first (`canonical_host` in `dev-cf-workers-deploy`, confirmed real), with the public `SITE` production-URL strategy as a secondary source, and accepts an operator-supplied `canonical_domain` only on explicit derivation failure. No link is emitted unless it is structurally valid and maps to an actually-changed page. Derivation *depth* (how many workspace shapes to support) is an implementation-planning call.
4. **Skill shape — testability-gated.** Whole-skill scaffold unless the verification/render logic warrants a partition; `meta-create-skill` supports both, and the deciding test is that the verification logic must be mechanically testable.
5. **Fixtures — expanded set.** Pass (including terse honest bullets that must clear the reused humanizer validator), unsourced-claim fail, malformed/non-canonical-link fail, no-link non-site work, unpublished-site deploy-gate output, and humanizer fail.
6. **External-system / no-file changes — out of scope (boundary note).** This skill covers client changelogs from real workspace changes. Summarizing external-system actions needs its own explicitly verifiable proof source and is deferred; the honesty guarantee is not widened until proof becomes negotiable.

## Decision

Build `cast-draft-changelog` as a first-class, user-invocable `cast` skill authored through `meta-create-skill` (`output-type: artifact`), general across change rounds, with website link-proofing and deploy-gating as conditional branches. The skill reads the live session for the "what changed" narrative and also accepts an optional explicit `change_narrative` override; alongside it takes `workspace_root`, a discriminated `proof_source`, and optional `canonical_domain` / per-change URL overrides. It reconciles every claim against observed workspace proof, structurally validates every cited link on the auto-derived (or operator-confirmed) canonical domain, runs the shared `humanizer-validator` for tone, and refuses to write on any hard-fail — mirroring `cast-pbn-status-report`'s render/validate/refuse posture. It emits to `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md` with defined frontmatter and registers only through `reference-index.md` and the generated catalog. No `change_surface` field, no deliverable-type registry, no posttool gate.

All planning forks are resolved; no user choice remains. The phase is awaiting operator approval to advance to implementation planning.

## Decision Framing

The operator grill and the consultation both settled every material fork. These are **settled, not re-opened**:

1. **What is the record of "what changed"?** → The live session context is the narrative source, read directly from the working chat by default with an optional explicit `change_narrative` override for headless/orchestrated runs; the workspace's real modified files are the proof source. No `change_surface` field. Every claim must map to a real modified file regardless of narrative source.
2. **Skill name?** → `cast-draft-changelog` (`draft` = the controlled verb for authoring content; verb-first, convention-compliant). The seed's `cast-client-changelog` is rejected (no controlled verb).
3. **Where does the deliverable land?** → Flat `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`. No new registry.
4. **How are production links handled?** → Conditional and auto-derived: only a change that maps to a real user-visible URL gets a proof link; the skill derives the canonical domain and per-change URL from the workspace, asking the operator only when it genuinely cannot. The skill is general — non-site work simply carries no links rather than fabricating them.
5. **Link check depth at author time?** → Structural only: well-formed + on the canonical domain + path maps to an actually-changed page. No live HTTP fetch. Liveness is carried by a deploy-gate note, itself conditional on the site being unpublished.
6. **Where does the verification gate live?** → In-skill self-verification; the skill refuses to write the deliverable on failure (mirrors `cast-pbn-status-report`).
7. **What does authenticity reconcile against?** → The real modified files in the workspace, so "no invention" is independently checkable.
8. **Severity posture?** → Hard-fail on both honesty (unsourced claim / malformed / non-canonical link) and humanizer (anti-AI-smell); both block emit.

Resolved during consultation (were residual, now settled — full detail in Judge Synthesis):

- **Session-context access mechanics** → operator decision: read the live chat by default, with an optional explicit `change_narrative` override for headless/orchestrated runs; the `context: fork` isolation clause binds only the orchestrated spawn-lane path (`.claude/skills/_template/SKILL.md:33`).
- **Modified-files derivation surface** → discriminated `proof_source` (`git-workspace` observes; `provided-file-list` is a locator re-verified against the real workspace); hard-fail rather than fall back to asserted proof.
- **Grouping heuristic** → group by user-visible area when the work maps to pages/areas; else group by logical work area (no flat undifferentiated list).

## Detailed Checklist

### Workstream A — Author the skill via `meta-create-skill`
- [ ] Invoke `meta-create-skill` with `name: cast-draft-changelog`, `output-type: artifact`, a 40–80 word discoverable description disambiguated from `cast-pbn-status-report` and `broadcast-issue`.
- [ ] Provide 5–10 process steps (Workstream C) and 3+ validation checks (Workstream E) as creation inputs.
- [ ] Confirm generated scaffold includes `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`; run the placeholder scan.
- [ ] Decide whole-skill vs partitioned shape (partition only if the verification/rendering logic warrants it); either way the verification logic must be mechanically testable.
- [ ] Include `targeted/apply-change` only if the skill will participate in mini-blueprint walks; otherwise omit (it authors a broadcasting artifact, not a code edit).

### Workstream B — Input contract (explicit resolved handoff inputs)
- [ ] Define the narrative source: read from the live session by default, with an optional explicit `change_narrative` input for headless/orchestrated runs or deterministic re-generation. Confirm the exact runtime behavior for direct vs orchestrated invocation during implementation.
- [ ] Define required `workspace_root`: the target root whose real files provide proof.
- [ ] Define required discriminated `proof_source`: `git-workspace` (gate observes modified files/diffs) or `provided-file-list` (a changed-file locator the gate re-verifies against the real workspace).
- [ ] Define the ordered canonical-domain auto-derivation: workspace deploy config `canonical_host` first (`dev-cf-workers-deploy`), then the public `SITE` production-URL strategy, before any override.
- [ ] Define optional inputs consumed only on explicit derivation failure: `canonical_domain` and a per-change link map.

### Workstream C — Process
- [ ] Group changes by user-visible area (page/section) when the work maps to areas; else group by logical work area (never a flat undifferentiated list).
- [ ] Rewrite each change into plain client language, running the `humanizer-validator` discipline (do not reinvent).
- [ ] For each change that maps to a real user-visible URL, derive its canonical-domain production link; changes without a natural URL carry no link (never fabricate one).
- [ ] Render a deploy-gate operator note when the target site is not yet published ("links go live on deploy").
- [ ] Run the authenticity reconciliation (Workstream E) before emitting.

### Workstream D — Deliverable shape
- [ ] Emit to `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`.
- [ ] Define frontmatter: at minimum `deliverable_type: client-changelog`, `created`, `canonical_domain` (when known), and a `status` field (e.g. `ready-to-send`) gated on deploy where relevant.
- [ ] Ensure name/shape follow `naming-convention.md`; no new registry surface is introduced.

### Workstream E — In-skill self-verification (hard-fail gate)
- [ ] Reconcile every listed change against observed workspace proof; hard-fail on any unsourced claim.
- [ ] In `git-workspace` mode, observe the changed files via git status/diff. In `provided-file-list` mode, re-verify every listed path against the real workspace (exists on disk; where the workspace is under git, actually shows as modified) and reject any list claiming changes the workspace does not show. Never fall back from observed proof to asserted proof; hard-fail (or treat the change as out of scope) when the proof source cannot observe the narrative.
- [ ] Structurally validate every cited link: well-formed + canonical-domain host + path maps to an actually-changed page; hard-fail otherwise. No live HTTP fetch.
- [ ] Run the `humanizer-validator` rules on the emitted prose; hard-fail on anti-AI-smell hard-fail rules.
- [ ] Refuse to write the deliverable file when any check fails (mirror `cast-pbn-status-report` post-render refuse-on-failure).

### Workstream F — Land through shared surfaces
- [ ] Add the skill row to `.claude/docs/reference-index.md` (Skills table) with Purpose + Related Docs.
- [ ] Confirm the skill appears in the `cast` roster / generated skill catalog (filesystem/frontmatter discovery, no new registry — `.claude/docs/semantic-routing.md`).
- [ ] Update `naming-convention.md` examples only if the reviewers judge it needed (the `cast` example currently lists only `cast-pbn-status-report`).

### Workstream G — Verification & regression
- [ ] Run the `meta-create-skill` two-trial self-test, then `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- [ ] Add fixtures for the in-skill gate: a passing changelog (including terse honest bullets that clear the humanizer validator), an unsourced-claim fail, a malformed/non-canonical-link fail, a no-link non-site-work case, an unpublished-site deploy-gate output case, and a humanizer fail.
- [ ] Preservation: do not alter `cast-pbn-status-report`, the batch schema, or the humanizer library contracts; reuse them.

## Acceptance Criteria

- Invoking `cast-draft-changelog` after a change round produces a client-changelog deliverable grouped by user-visible area (when applicable), in plain client language, at `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`.
- The skill sources the narrative from the live session by default and accepts an optional explicit `change_narrative` override; it never invents a change — every claim reconciles against the workspace's real modified files regardless of where the narrative came from.
- Every listed change traces to observed workspace proof; the in-skill gate hard-fails the deliverable (refuses to write) if any change is unsourced. A `provided-file-list` is re-verified against the real workspace and never accepted as self-certifying proof.
- Every cited link is structurally valid: well-formed, on the auto-derived (or operator-confirmed) canonical domain, and mapped to an actually-changed page; the gate hard-fails on any malformed or non-canonical link. Changes without a natural URL carry no fabricated link.
- The emitted prose passes the `humanizer-validator` hard-fail rules; the gate hard-fails otherwise.
- When the target site is unpublished, the deliverable renders a deploy-gate operator note and never asserts links are live.
- The deliverable carries the defined frontmatter (including `deliverable_type: client-changelog` and a deploy-gated `status`), and the skill is registered in `reference-index.md` and the `cast` roster — no inline one-off authoring, no per-project duplication.
- No `change_surface` field, schema field, or central type registry is introduced.

## Done Means

The operator can run one `cast-draft-changelog` invocation after any change round and get a consistent, self-verified, honest client changelog — link-proofed and deploy-gated when the work is a site, plainly summarized otherwise — with the skill registered across shared surfaces so every workspace inherits it.

## Grounding Anchors

- `.claude/docs/reference-index.md` — framework skill/index roster the new skill registers into.
- `.claude/skills/_principles/principles-cast.md` — broadcasting domain definition and consistency/channel principles.
- `.claude/workflow/orchestrator.md` — Skill-Category Mapping (`cast → /.spec/broadcasting/`, `principles-cast.md`).
- `.claude/workflow/skill-shape-contract.md` — leaf-executor / spawn-lane contract (`context: fork`, `disable-model-invocation: true` at :51; `:50-52` governs a skill spawning *other* subagents, not chat readability).
- `.claude/skills/_template/SKILL.md` — documents `context: fork` as isolating skill execution *from orchestrator context* (:33); basis for the direct-vs-orchestrated chat-access distinction.
- `.claude/docs/semantic-routing.md` — catalog-only skill discovery via `SKILL.md` frontmatter; confirms no central registry is needed.
- `.claude/skills/meta-create-skill/SKILL.md` — the authoring surface and its "new skill folder → meta-create-skill" rule.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — the real post-launch change flow and its "prefer meta-create-skill for new skill folders" rule.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — how change rounds actually execute (no change-surface artifact).
- `.claude/skills/cast-pbn-status-report/` — the only existing `cast` skill and the in-skill self-verification (post-render) pattern.
- `.claude/docs/naming-convention.md` — verb-first naming rule that rejects `cast-client-changelog` and accepts `cast-draft-changelog`.
- `.claude/schemas/batch.schema.yaml` — the only `deliverable_type` surface (free-form field, not a registry).
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md` — reusable anti-AI-smell rewrite discipline.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `canonical_host` required deploy-config field; the primary canonical-domain auto-derivation source.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — authoritative `canonical_host` usage and sitemap-host verification.
- `.spec/broadcasting/deliverables/discord/2026-06-08-pr-research-build.md` — existing cast deliverable placement/frontmatter precedent.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` — bounded-edit wrapper (relevant only if the skill joins mini-blueprint walks).

## Doc/Code Tensions

- **Chat access — earlier synthesis over-claimed.** The seed's "read the context of the chat" is honored for direct invocation: a user-invoked skill runs inline and can read the working session. The `context: fork` runtime *"isolate[s] skill execution from orchestrator context"* (`.claude/skills/_template/SKILL.md:33`) — that binds the orchestrated spawn-lane path, not operator-direct invocation, and `skill-shape-contract.md:50-52` is a leaf-executor (no spawning *other* subagents) rule, not a chat-readability rule. Resolved to: read the live chat by default, optional explicit `change_narrative` for headless/orchestrated runs; proof always from real files.
- **`change_surface` is asserted by the seed but does not exist.** Grep finds it only in the seed. The seed's central input and reconciliation anchor resolve to nothing on the live surface. Re-resolved to: session context (narrative) + real modified files (proof). The seed's `state.md` `change_surface`/`canonical_domain` anchors likewise do not resolve (`.spec/workspaces/website/orchestrator/state.md` is absent).
- **No deliverable-type registry exists.** The seed claims a registry the changelog must register in; `deliverable_type` is only a free-form field on `batch.schema.yaml`, and `naming-convention.md` does not register deliverable types. Re-resolved to: naming-convention + fixed deliverables path + defined frontmatter, no new registry.
- **Cast deliverables home mismatch.** The seed's evidence anchor `.spec/workspaces/website/deliverables/broadcasting/client-changelog-2026-07-01.md` does not resolve and does not match the real cast home `/.spec/broadcasting/deliverables/` (per `orchestrator.md:48`). The hand-authored evidence file is absent (ephemeral). Re-resolved to the real home.
- **Proposed skill name violates naming.** `cast-client-changelog` breaks the verb-first hard rule in `naming-convention.md`. Re-resolved to `cast-draft-changelog`.
- **Authenticity vs humanizer conflation.** The seed treats "no fabricated changes/statistics" and "plain-language rewrite" as one discipline; on the live surface they are two: source reconciliation (truth) and `humanizer-validator` (tone). Both are hard gates, kept distinct.

## Addendum Log

- 2026-07-01 — Issue imported from seed `issues/open/client-changelog-skill.md`; planning grill run against operator; five material forks resolved (source-of-truth, name, placement, link handling, verification/severity). Seed challenges recorded above; `change_surface`, deliverable-type registry, and evidence anchors flagged as non-resolving and re-resolved. Claude independent planning position written this pass at operator request; `codex.md` remains pending.
- 2026-07-01 — Both consultants completed independent positions, one rebuttal round, and an operator-requested second-layer (rebuttal-of-rebuttal) round. State advanced to `P-synth`.
- 2026-07-01 — Planning synthesis: both consultant positions plus both rebuttal addendums and both second-layer addendums judged and merged into this brief. Merged decisions recorded — discriminated `proof_source` with observed-proof re-verification, auto-derive-first canonical domain with a guaranteed override, testability-gated skill shape, expanded fixture set, external/no-file changes out of scope. Confirmed the `canonical_host` derivation source in `dev-cf-workers-deploy`. State stays `P-synth` pending operator approval to advance to implementation planning.
- 2026-07-01 — Correction (operator challenge): the earlier synthesis wrongly claimed a forked skill cannot read the chat. A directly-invoked skill can read the live session; `context: fork` isolates only the orchestrated spawn-lane path (`.claude/skills/_template/SKILL.md:33`), and `skill-shape-contract.md:50-52` is a spawn-delegation rule, not a chat rule. Fork 1 reopened and re-decided by operator: read the live chat by default, optional explicit `change_narrative` override; proof still reconciles against real files. State stays `P-synth`.
