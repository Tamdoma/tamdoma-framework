# Planning Brief

Seed: `issues/open/consumer-remote-guard.md`
Issue root: `issues/open/consumer-remote-guard/`

## User Intent Snapshot

- Requested change: Two coupled repairs to the framework's consumer-distribution contract. (1) Make the framework-update skills (`admin-fetchmerge`, composed behind `admin-factory-update`) detect and interactively repair a consumer checkout whose `origin` points at the canonical framework repo, make `tamdomasource` pull-only, and fix the documented consumer install path. (2) Fully separate framework-shipped content from `.spec/`: relocate everything the framework repo tracks under `.spec/` into engine-side homes, untrack `.spec/` entirely, and collapse the gitignore to one simple rule, so a framework update can never touch a consumer's `.spec/` state.
- Outcome sought: A consumer checkout can never push project work back to the canonical framework repository, and a framework update can never overwrite or delete the consumer's own `.spec/` runtime state. Framework changes flow down only, and only into engine surfaces.
- Why this matters now: The documented install path (`git clone` of the canonical repo) creates the misconfigured push target for every consumer, the update skill's own summary recommends the polluting `git push origin main`, and every update merge ships ~90 framework-tracked files into the consumer's `.spec/` where collisions resolve to the framework's version under `-X theirs`.
- Constraints and exclusions: No server-side enforcement, no git hooks or new validation infrastructure, no changes to the merge algorithm itself, no remediation of already-polluted checkouts or histories; the framework development checkout legitimately keeps `origin` = framework and is out of scope because the update skills are never run there.
- Decision trigger: Planning is approved when the detection rule, the re-point behavior, the pull-only mechanism, the doc-path changes, and the `.spec/` relocation map (every tracked path → its engine-side home or untrack disposition) are each settled with no open fork.

## Operator-Locked Decisions

- No-project-repo case: allow skipping. When `origin` is removed/renamed and the operator has no project repo yet, the update continues with no `origin`; the push reminder stays suppressed until a project `origin` exists. *(settled — grill round 1)*
- Fix posture: announce and fix. The skill explains what it found and repairs remotes as part of the run; the only interactive prompt is the project repo URL (skippable per above). No confirm gate before touching remotes. *(settled — grill round 1)*
- Install docs: the primary documented consumer path is clone, then run `/admin-factory-update` once, which interactively establishes correct remotes. No manual-command path documented as primary. *(settled — grill round 2)*
- Update docs: the "Updating The Framework" section gets a pointer to `/admin-factory-update` as the update command. *(settled — grill round 2)*
- `.spec/` depth: full separation, folded into this issue. Move all framework-shipped `.spec/` content to engine-side homes, untrack `.spec/` entirely, simplify the gitignore to remove confusion. The goal named by the operator: a framework update must never override the consumer's actual `.spec/` folder. *(settled — grill rounds 2–3)*

## Scope

- `admin-fetchmerge` Step 1 remote setup: replace existence checks with an invariant check (detect canonical-framework `origin` in HTTPS and SSH forms, announce-and-fix re-point, pull-only `tamdomasource`, skippable project-URL prompt).
- `admin-fetchmerge` Step 3 summary: gate the `git push origin main` reminder on a verified project `origin`.
- `admin-factory-update`: verification-only — it composes `admin-fetchmerge` unmodified and must inherit the guard with no wording contradiction.
- `getting-started.md`: install section routes consumers through `/admin-factory-update`; update section names `/admin-factory-update`.
- `.spec/` separation: relocate all framework-tracked `.spec/` content (test fixtures, reference deliverable packs, orchestrator handoff records, deploy-account registry template) to engine-side homes, update the ~12 engine files referencing those paths, untrack `.spec/` in the framework repo, and reduce the `.gitignore` `.spec/` block to a single ignore rule.

## Non-Goals

- Server-side enforcement (branch protection) — maintainer follow-up, nothing to implement here.
- Git `pre-push` hooks or any new validation script/infrastructure.
- Changes to the merge algorithm (upstream-preferred conflict resolution, delta scan, reconciliation gating stay as-is).
- Remediating already-polluted checkouts or repo history.
- Changing where consumer runtime state lives: `.spec/` remains the consumer runtime home; only framework-shipped content moves out of it.

## Deliverables

- Updated `.claude/skills/admin-fetchmerge/SKILL.md` (Step 1 invariant check + announce-and-fix re-point + pull-only `tamdomasource` + skippable URL prompt; Step 3 gated push reminder).
- Verified-unchanged `.claude/skills/admin-factory-update/SKILL.md` (or minimal wording touch only if its text contradicts the new setup step).
- Updated `.claude/docs/getting-started.md` (install path through `/admin-factory-update`; update section naming it).
- A relocation map covering every framework-tracked `.spec/` path with its new engine-side home or untrack-only disposition, executed: files moved, referencing engine files updated, `.spec/` fully untracked.
- Simplified `.gitignore`: the 38-line `.spec/` negation block replaced by a plain `.spec/` ignore with an accurate comment.
- Reference-index row updates where skill/doc purposes change materially.

## Inputs Reviewed

- Seed report: `issues/open/consumer-remote-guard.md` (also the lifecycle `seed_path`).
- `.claude/skills/admin-fetchmerge/SKILL.md` — confirmed existence-only remote checks (lines 15–21) and unconditional push reminder (line 41).
- `.claude/skills/admin-factory-update/SKILL.md` — confirmed Step 3 invokes `admin-fetchmerge` unmodified.
- `.claude/docs/getting-started.md` — confirmed direct-clone install path (lines 14–18) and an "Updating The Framework" section that never names the update command (lines 85–99).
- `.gitignore` — confirmed the distribution-model comment (line 2) and the 38-line `.spec/` negation block.
- `git ls-files .spec/` — enumerated the ~90 framework-tracked `.spec/` files (grill round 3 evidence).
- Reference scan over `.claude/` — 19 occurrences across 12 engine files reference tracked `.spec/` paths (blueprint integration test, cf-workers setup/deploy skills and docs, drip-cadence fixtures, `admin-activate-partner`, reference index).
- `.claude/docs/reference-index.md` (partial: Skills section rows for the update-skill family; remaining sections not consulted — not relevant to this issue).
- `.claude/docs/llm-context.md` — confirmed no consumer-distribution vocabulary exists.
- Operator grill answers, rounds 1–3 (recorded under `## Operator-Locked Decisions`).

## Findings

- `admin-fetchmerge` Step 1 checks only remote existence; a direct clone of the canonical repo passes setup with `origin` = framework. *(settled)*
- Step 3 unconditionally reminds `git push origin main`. *(settled)*
- `admin-factory-update` composes `admin-fetchmerge` unmodified (its Step 3), so it inherits any fix by composition; its own text contains no remote-setup wording to contradict. *(settled)*
- Canonical repo identity: `https://github.com/Tamdoma/tamdoma-framework.git` (pinned in `admin-fetchmerge` Step 1); SSH form `git@github.com:Tamdoma/tamdoma-framework.git`; matching must tolerate optional `.git` suffix and trailing slash. *(settled)*
- After a direct clone, local `main` tracks `origin/main`; renaming `origin` → `tamdomasource` carries the tracking reference with it, so a bare `git push` would target the framework — the disabled push URL covers this, and re-pointing upstream to the new project `origin` (when one is set) keeps bare `git push`/`git pull` sensible. *(settled)*
- Pull-only mechanism: `git remote set-url --push tamdomasource DISABLED` (or equivalent non-resolving push URL) makes any push to that remote fail loudly while fetch keeps working; no hook or infrastructure needed. *(settled)*
- The framework tracks ~90 files under `.spec/`, in four families: satellite-network/seo test fixtures (`.spec/workspaces/seo/fixtures/**`), reference deliverable packs (`.spec/shared/deliverables/audit/7r-audit/**`, `.spec/workspaces/strategy/deliverables/audit/7r-audit/promoted-to.txt`), orchestrator handoff records (`.spec/orchestrator/handoffs/*`, `.spec/meta/logs/**`), and the deploy-account registry (`.spec/shared/infrastructure/deploy-accounts.yaml`). Several tracked paths are not even covered by the gitignore negations (force-added or pre-rule). *(settled — `git ls-files`)*
- Because these files are tracked in framework history, every consumer `git merge tamdomasource/main` carries them into the consumer's `.spec/`; under `-X theirs` and the skill's accept-theirs conflict step, any collision with the consumer's own state resolves to the framework version. Ignore rules are irrelevant to tracked files — the gitignore comment alone cannot express or enforce the real contract. *(settled)*
- Engine references to tracked `.spec/` paths: `test-satellite-network-blueprint.ts` (5), `dev-cf-workers-setup` subroutines/kit (4), `dev-cf-workers-deploy` (2), `write-pbn-drip-cadence` test/scripts (4), `admin-activate-partner` (1), `secret-env-operator-setup.md` (1), `reference-index.md` (1), `journey-strategy-audit.md` blueprint (1). *(settled — grep count)*
- `deploy-accounts.yaml` is a consumer-runtime registry (env var names only) whose *path* is a live engine read target; full separation means the framework stops shipping a copy at that path while the engine keeps reading the consumer-owned file there. *(unverified-against-live-surface: whether the engine treats the shipped copy as a required template or tolerates absence — implementation planning must check `dev-cf-workers-setup`'s registry-repair path)*

## Decision Framing

All operator-level forks are settled (see `## Operator-Locked Decisions`). Remaining open items are consultant-level and carried into the positions:

1. Exact engine-side home for each relocated family (fixtures → skill-local `test/`/`kit/` homes vs a shared `.claude/workspaces/` fixture root; reference packs → a `.claude/shared/` reference home; handoff records → fixture home or plain untrack-and-drop). Constraint: follow existing placement conventions; the absence-of-primitive reason must be visible for any new location.
2. Untrack semantics and consumer rollout: a framework-side `git rm` propagates as a *deletion* into consumer checkouts on their next merge; where the consumer modified the file (their real `deploy-accounts.yaml`), that becomes a modify/delete conflict that the skill's accept-theirs step would resolve as deletion. The plan must choose a mitigation (e.g., the update skill's conflict step special-cases `.spec/` deletions to keep the consumer file, or the relocation commit sequencing avoids the collision) — named residual risk until settled.
3. Whether the URL-identity match belongs inline in skill prose or as one shared definition both steps cite (skill-idiom question, markdown-only constraint stands).

## Detailed Checklist

### Workstream A — `admin-fetchmerge` Step 1 invariant check

- [ ] Replace the two existence checks with an invariant check.
- [ ] `tamdomasource`: add if missing; (re-)assert a disabled push URL on every run so the remote is pull-only (idempotent).
- [ ] `origin` missing → project-URL prompt (skippable: operator may proceed with no `origin`).
- [ ] `origin` present and URL matches canonical framework identity (HTTPS or SSH, tolerant of `.git`/trailing slash) → announce the misconfiguration, then rename to `tamdomasource` when that remote is absent, otherwise remove `origin`; then run the skippable project-URL prompt.
- [ ] Reject a prompted URL that itself matches the canonical framework identity; re-prompt.
- [ ] Any other `origin` URL is accepted as the project repo; healthy consumers pass with no writes (idempotence, except the pull-only re-assert).
- [ ] Re-point local branch upstream to the new `origin` when one is set (post-rename tracking otherwise targets `tamdomasource/main`).

### Workstream B — `admin-fetchmerge` Step 3 summary

- [ ] Gate the `git push origin main` reminder on `origin` existing and having passed the invariant check; suppressed when the operator skipped setting a project repo.
- [ ] Keep the `/admin-factory-update` non-binding reminder unchanged.

### Workstream C — `admin-factory-update` verification

- [ ] Verify Step 3 wording still holds ("Run `admin-fetchmerge` exactly as it stands") and nothing contradicts the new setup behavior.
- [ ] No new remote logic added.

### Workstream D — `getting-started.md`

- [ ] Install section: after clone + `bun install`, run `/admin-factory-update` once to establish correct consumer remotes interactively.
- [ ] "Updating The Framework" section: name `/admin-factory-update` as the update command.
- [ ] Reconcile the section's `.spec/` wording with the post-separation reality (consumer-owned, untouched by updates).

### Workstream E — `.spec/` full separation

- [ ] Produce the relocation map: every `git ls-files .spec/` path → engine-side home or untrack-and-drop, with the absence-of-primitive reason for any new location.
- [ ] Relocate satellite-network/seo fixtures and update `test-satellite-network-blueprint.ts`, `write-pbn-drip-cadence` test/scripts references.
- [ ] Relocate or drop orchestrator handoff records and `meta/logs` residue.
- [ ] Resolve `deploy-accounts.yaml`: framework stops shipping it; verify `dev-cf-workers-setup`/`dev-cf-workers-deploy`/`admin-activate-partner`/`secret-env-operator-setup.md` treat the consumer-owned runtime path correctly when no shipped copy exists.
- [ ] Relocate reference deliverable packs (7r-audit) and update `journey-strategy-audit.md` blueprint reference.
- [ ] Untrack all remaining `.spec/` paths from the framework repo.
- [ ] Replace the `.gitignore` `.spec/` negation block with a single `.spec/` ignore and an accurate comment.
- [ ] Update `reference-index.md` rows pointing at old `.spec/` paths.
- [ ] Record the consumer-rollout deletion-propagation risk and its chosen mitigation.

### Workstream F — verification and regression

- [ ] Walk each acceptance criterion against the rewritten skill text and repo state.
- [ ] Regression: healthy consumer checkout (project `origin`, `tamdomasource` present) passes setup untouched.
- [ ] Regression: fresh clone scenario ends with `origin` = project repo (or absent, if skipped), `tamdomasource` = canonical, pull-only.
- [ ] Regression: merge steps (Step 2) and factory-update composition untouched.
- [ ] `bun run framework:verify` passes with relocated fixtures; `git ls-files .spec/` returns empty.
- [ ] Reference-index rows for touched skills/docs reviewed for description drift.

## Acceptance Criteria

- Running `admin-fetchmerge` in a checkout whose `origin` points at the canonical framework repo (either URL form) ends with `origin` = operator-provided project repo — or no `origin`, when the operator skips — and `tamdomasource` = canonical framework, without manual git surgery.
- `git push tamdomasource <anything>` fails loudly after any run of the remote-setup step.
- The skill never emits a push-to-origin reminder while `origin` points at the canonical framework repo or is absent.
- `admin-factory-update` behavior is corrected purely by composition; its skill text requires no new remote logic.
- The documented consumer install path (clone → `/admin-factory-update`) yields the correct remote state for a fresh consumer, and the update section names the update command.
- A checkout with a correctly configured project `origin` passes through remote setup untouched.
- `git ls-files .spec/` in the framework repo returns nothing; a framework update merge introduces no path under the consumer's `.spec/`.
- The `.gitignore` `.spec/` block is one ignore rule with a comment that matches the real contract.
- `bun run framework:verify` passes after fixture relocation.

## Done Means

A fresh consumer following the docs, or any existing consumer running the update skills, ends with a pull-only `tamdomasource`, a project-owned (or deliberately absent) `origin`, and a `.spec/` folder that framework updates can never write into — and the skills never recommend pushing to the framework.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/admin-fetchmerge/SKILL.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/docs/getting-started.md`
- `.gitignore`

## Doc/Code Tensions

- `getting-started.md:14-16` instructs a direct clone of the canonical framework repo while the distribution model (`.gitignore:2` comment) presumes consumer checkouts own their origin — confirmed live; the documented onboarding creates the exact state `admin-fetchmerge` fails to detect.
- `admin-fetchmerge` Step 3 (`SKILL.md:41`) reminds `git push origin main` while Step 1 (`SKILL.md:15-21`) can leave `origin` pointing at the canonical framework — confirmed live.
- `getting-started.md:85-99` ("Updating The Framework") never names `/admin-fetchmerge` or `/admin-factory-update` — the doc's update path does not reference the command family this fix lives in — confirmed live.
- `getting-started.md:99` says consumer `.spec/` "remains local and gitignored" while `.gitignore:2` says `.spec/` "is tracked in consumer projects" — diverged, and both are wrong in practice: `git ls-files` shows the *framework* repo itself tracks ~90 `.spec/` files, several outside the gitignore negations. Absorbed into scope per operator decision (grill rounds 2–3).
- `llm-context.md` carries no consumer-distribution vocabulary (`tamdomasource`, consumer checkout, pull-only invariant) — resolved by naming the invariant explicitly in this brief.

## Addendum Log

- Imported from seed `issues/open/consumer-remote-guard.md`; issue state created at `P-draft`.
- Grill round 1: operator locked skip-allowed no-repo handling and announce-and-fix posture.
- Grill round 2: operator locked skill-driven install docs, update-section pointer, and redirected the `.spec/` contradiction from separate-seed to investigate-now.
- Grill round 3: operator locked full `.spec/` separation into this issue after the tracked-file evidence.
