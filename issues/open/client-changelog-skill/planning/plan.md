# Planning Brief — client-changelog-skill

## User Intent Snapshot

- **Requested change:** Create a first-class, user-invocable broadcasting skill named `cast-draft-changelog` (via `meta-create-skill`) that turns a just-completed round of client work into a plain-English, client-facing changelog with an honesty + link-proofing + authenticity discipline baked into the skill instead of applied from memory.
- **Outcome sought:** After the operator finishes a change round with the agent, one invocation produces a consistent client-changelog deliverable: grouped by the user-visible area the change touched, written in plain client language, every claim traceable to a real change, and — when the change actually has a user-visible URL — proven by a production link, with a deploy-gate note when the site is not yet published.
- **Why this matters now:** The `cast` (broadcasting) domain is defined as the owner of external client communication, yet it carries only one skill (`cast-pbn-status-report`, a satellite-network status surface). The single most common client-communication artifact a service business hands a client ("here is what we changed, here is the proof") has no owning skill, so it degrades to unverified inline authoring on every fix round.
- **Constraints and exclusions:** No invented changes, statistics, or client details — every claim reconciles against the workspace's real modified files. Production links only (canonical domain, never localhost/preview). Sending stays an operator action. Client-facing only (not developer changelogs/release notes/git history). The skill is general (any change round, any workspace), not website-only; website link-proofing and deploy-gating are conditional features that engage only when the change targets a user-visible, deployable site.
- **Decision trigger:** Planning is settled enough to write consultant positions; the operator grilled the seed and locked the mechanism (see Decision Framing). Approve planning to advance to implementation planning once both consultants have positioned and rebutted.

## Scope

In scope (systemic, framework-owned):

- A user-invocable `cast` skill `cast-draft-changelog`, authored through `meta-create-skill`, inheriting `principles-cast.md` and the `/.spec/broadcasting/` deliverables home.
- An input contract whose **authoritative record of what changed is the live session context** (what the invoking agent actually did with the operator this session), **reconciled for proof against the workspace's real modified files** (git status / `dist` diff), plus a **canonical production domain the skill auto-derives** from the workspace, with an optional operator-supplied domain/link override used only when auto-derivation fails.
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
- The single hand-authored one-off is not "the work" — it is ephemeral evidence and is not tracked or migrated.

## Deliverables

- New skill folder `.claude/skills/cast-draft-changelog/` with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, and any partitioned subroutines the shape needs, generated through `meta-create-skill`.
- The skill's input contract, process steps, deliverable frontmatter shape, and in-skill verification checklist.
- A registered row in `.claude/docs/reference-index.md` (Skills table) and presence in the `cast` roster.
- The emitted client-changelog artifact convention: `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md` (flat date-slug, mirroring the existing `discord/<date>-slug.md` pattern).

## Inputs Reviewed

- Seed report: `issues/open/client-changelog-skill.md` (imported as pre-planning source; see Doc/Code Tensions for re-resolution results).
- Operator grill answers (this invocation): source of truth = session context + real modified files; name = `cast-draft-changelog`; placement = flat date-slug; links = conditional + auto-derived; link check = structural only; gate = in-skill self-verification; reconcile against = real modified files; severity = hard-fail honesty + humanizer.
- Live codebase surfaces listed under Grounding Anchors.

## Findings

- **The `cast` gap is real.** `principles-cast.md` defines the domain as external communication; the orchestrator maps `cast → /.spec/broadcasting/`; the only `cast` skill is `cast-pbn-status-report`. A client-changelog skill is a legitimate, missing `cast` surface. (`.claude/skills/_principles/principles-cast.md`, `.claude/workflow/orchestrator.md:48`, `.claude/skills/cast-pbn-status-report/`)
- **`meta-create-skill` is the correct creation path, and this is enforced.** Both `meta-create-skill` and `admin-design-mini-blueprint` Step 1 state that a new framework skill folder must go through `meta-create-skill`. The operator's challenge resolves in the seed's favor. (`.claude/skills/meta-create-skill/SKILL.md`, `.claude/skills/admin-design-mini-blueprint/SKILL.md`)
- **`change_surface` does not exist.** A repo-wide grep finds `change_surface` only inside the seed. There is no workspace-state field enumerating modified/created files. The real post-launch change flow is `admin-design-mini-blueprint` → orchestrator walk → `targeted/apply-change`, producing per-phase logs + modified deliverables — not a consolidated change surface. The skill's record of "what changed" is therefore the **session context** (narrative) reconciled against **real modified files** (proof), per the operator. (grep; `.claude/workflow/orchestrator/mini-blueprint-plan.md`)
- **There is no deliverable-type registry.** `deliverable_type` is only a pattern-validated free-form string on `batch.schema.yaml` for `_batch.yaml` manifests, meaning "type folder name." "Register the type" resolves to: define the skill's `output-type`, a fixed deliverables path, and a frontmatter shape — not registering into a central table. (`.claude/schemas/batch.schema.yaml`)
- **The humanizer discipline is real and reusable.** `.claude/skills/_shared/libraries/humanizer-validator/` (with `run-validator.ts`) plus `humanizer-contract/` provide deterministic anti-AI-smell rules already used for site copy. The changelog rewrite reuses this, it does not reinvent it. Note: the authenticity discipline (no invented change) is a *separate* mechanism (source reconciliation), not something the humanizer provides. (`.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`)
- **In-skill self-verification is the established `cast` pattern.** `cast-pbn-status-report` renders then re-parses its own output (parse5 post-render) and refuses to write on failure. `cast-draft-changelog` follows the same self-contained verification shape rather than a walked posttool gate. (`.claude/skills/cast-pbn-status-report/subroutines/validation/post-render.md`)

## Decision Framing

The operator grill settled every material fork. These are **settled, not re-opened**:

1. **What is the record of "what changed"?** → The live session context is the narrative source; the workspace's real modified files (git status / `dist` diff) are the proof source. No `change_surface` field. Every claim must map to a real modified file.
2. **Skill name?** → `cast-draft-changelog` (`draft` = the controlled verb for authoring content; verb-first, convention-compliant). The seed's `cast-client-changelog` is rejected (no controlled verb).
3. **Where does the deliverable land?** → Flat `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`. No new registry.
4. **How are production links handled?** → Conditional and auto-derived: only a change that maps to a real user-visible URL gets a proof link; the skill derives the canonical domain and per-change URL from the workspace, asking the operator only when it genuinely cannot. The skill is general — non-site work simply carries no links rather than fabricating them.
5. **Link check depth at author time?** → Structural only: well-formed + on the canonical domain + path maps to an actually-changed page. No live HTTP fetch. Liveness is carried by a deploy-gate note, which itself is conditional on the site being unpublished.
6. **Where does the verification gate live?** → In-skill self-verification; the skill refuses to write the deliverable on failure (mirrors `cast-pbn-status-report`).
7. **What does authenticity reconcile against?** → The real modified files in the workspace, so "no invention" is independently checkable.
8. **Severity posture?** → Hard-fail on both honesty (unsourced claim / malformed / non-canonical link) and humanizer (anti-AI-smell); both block emit.

Residual open items for the consultants (not operator-blocking, resolve during planning/implementation positions):

- **Session-context access mechanics.** `meta-create-skill` scaffolds skills that may run forked. Decide whether the changelog narrative is (a) supplied to the skill as an input summary by the invoking agent, or (b) the skill runs in the operator's live context. Recommendation to be argued by consultants; leaning toward an explicit narrative input plus workspace modified-files reconciliation so the skill is deterministic and testable.
- **Modified-files derivation surface.** Whether proof reconciliation reads `git status`/`git diff --name-only` against the workspace, a `dist` diff, or both, and how that composes across non-git workspaces.
- **Grouping heuristic** when the change round is not a website (no pages) — group by logical work area vs a flat list.

## Detailed Checklist

### Workstream A — Author the skill via `meta-create-skill`
- [ ] Invoke `meta-create-skill` with `name: cast-draft-changelog`, `output-type: artifact`, a 40–80 word discoverable description disambiguated from `cast-pbn-status-report` and `broadcast-issue`.
- [ ] Provide 5–10 process steps (Workstream C) and 3+ validation checks (Workstream E) as creation inputs.
- [ ] Confirm generated scaffold includes `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`; run the placeholder scan.
- [ ] Decide whole-skill vs partitioned shape (partition only if the verification/rendering steps warrant it).
- [ ] Include `targeted/apply-change` only if the skill will participate in mini-blueprint walks; otherwise omit (it authors a broadcasting artifact, not a code edit).

### Workstream B — Input contract
- [ ] Define required input: the client-change narrative sourced from the session context (what the agent did with the operator).
- [ ] Define the workspace root whose modified files provide proof (git status / `dist` diff).
- [ ] Define auto-derivation of the canonical production domain from the workspace deploy/`SITE` config (as used by `dev-cf-workers-deploy` / sitemap canonical-host verification).
- [ ] Define optional operator overrides: canonical domain and a per-change link map, consumed only when auto-derivation cannot resolve.

### Workstream C — Process
- [ ] Group changes by user-visible area (page/section) when the work maps to areas; else group by logical work area.
- [ ] Rewrite each change into plain client language, running the `humanizer-validator` discipline (do not reinvent).
- [ ] For each change that maps to a real user-visible URL, derive its canonical-domain production link; changes without a natural URL carry no link (never fabricate one).
- [ ] Render a deploy-gate operator note when the target site is not yet published ("links go live on deploy").
- [ ] Run the authenticity reconciliation (Workstream E) before emitting.

### Workstream D — Deliverable shape
- [ ] Emit to `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`.
- [ ] Define frontmatter: at minimum `deliverable_type: client-changelog`, `created`, `canonical_domain` (when known), and a `status` field (e.g. `ready-to-send`) gated on deploy where relevant.
- [ ] Ensure name/shape follow `naming-convention.md`; no new registry surface is introduced.

### Workstream E — In-skill self-verification (hard-fail gate)
- [ ] Reconcile every listed change against a real modified file in the workspace; hard-fail on any unsourced claim.
- [ ] Structurally validate every cited link: well-formed + canonical-domain host + path maps to an actually-changed page; hard-fail otherwise. No live HTTP fetch.
- [ ] Run the `humanizer-validator` rules on the emitted prose; hard-fail on anti-AI-smell hard-fail rules.
- [ ] Refuse to write the deliverable file when any check fails (mirror `cast-pbn-status-report` post-render refuse-on-failure).

### Workstream F — Land through shared surfaces
- [ ] Add the skill row to `.claude/docs/reference-index.md` (Skills table) with Purpose + Related Docs.
- [ ] Confirm the skill appears in the `cast` roster / skill registry manifest.
- [ ] Update `naming-convention.md` examples only if the reviewers judge it needed (the `cast` example currently lists only `cast-pbn-status-report`).

### Workstream G — Verification & regression
- [ ] Run the `meta-create-skill` two-trial self-test, then `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- [ ] Add fixtures for the in-skill gate: a passing changelog, an unsourced-claim fail, a non-canonical/malformed-link fail, and a humanizer fail.
- [ ] Preservation: do not alter `cast-pbn-status-report`, the batch schema, or the humanizer library contracts; reuse them.

## Acceptance Criteria

- Invoking `cast-draft-changelog` after a change round produces a client-changelog deliverable grouped by user-visible area (when applicable), in plain client language, at `/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`.
- Every listed change traces to a real modified file in the workspace; the in-skill gate hard-fails the deliverable (refuses to write) if any change is unsourced.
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
- `.claude/skills/meta-create-skill/SKILL.md` — the authoring surface and its "new skill folder → meta-create-skill" rule.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — the real post-launch change flow and its "prefer meta-create-skill for new skill folders" rule.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — how change rounds actually execute (no change-surface artifact).
- `.claude/skills/cast-pbn-status-report/` — the only existing `cast` skill and the in-skill self-verification (post-render) pattern.
- `.claude/docs/naming-convention.md` — verb-first naming rule that rejects `cast-client-changelog` and accepts `cast-draft-changelog`.
- `.claude/schemas/batch.schema.yaml` — the only `deliverable_type` surface (free-form field, not a registry).
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md` — reusable anti-AI-smell rewrite discipline.
- `.spec/broadcasting/deliverables/discord/2026-06-08-pr-research-build.md` — existing cast deliverable placement/frontmatter precedent.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` — bounded-edit wrapper (relevant only if the skill joins mini-blueprint walks).

## Doc/Code Tensions

- **`change_surface` is asserted by the seed but does not exist.** Grep finds it only in the seed. The seed's central input and reconciliation anchor resolve to nothing on the live surface. Re-resolved to: session context (narrative) + real modified files (proof). The seed's `state.md` `change_surface`/`canonical_domain` anchors likewise do not resolve (`.spec/workspaces/website/orchestrator/state.md` is absent).
- **No deliverable-type registry exists.** The seed claims a registry the changelog must register in; `deliverable_type` is only a free-form field on `batch.schema.yaml`, and `naming-convention.md` does not register deliverable types. Re-resolved to: naming-convention + fixed deliverables path + defined frontmatter, no new registry.
- **Cast deliverables home mismatch.** The seed's evidence anchor `.spec/workspaces/website/deliverables/broadcasting/client-changelog-2026-07-01.md` does not resolve and does not match the real cast home `/.spec/broadcasting/deliverables/` (per `orchestrator.md:48`). The hand-authored evidence file is absent (ephemeral). Re-resolved to the real home.
- **Proposed skill name violates naming.** `cast-client-changelog` breaks the verb-first hard rule in `naming-convention.md`. Re-resolved to `cast-draft-changelog`.
- **Authenticity vs humanizer conflation.** The seed treats "no fabricated changes/statistics" and "plain-language rewrite" as one discipline; on the live surface they are two: source reconciliation (truth) and `humanizer-validator` (tone). Both are hard gates, kept distinct.

## Addendum Log

- 2026-07-01 — Issue imported from seed `issues/open/client-changelog-skill.md`; planning grill run against operator; five material forks resolved (source-of-truth, name, placement, link handling, verification/severity). Seed challenges recorded above; `change_surface`, deliverable-type registry, and evidence anchors flagged as non-resolving and re-resolved. Claude independent planning position written this pass at operator request; `codex.md` remains pending.
