# Planning Brief

Seed: `issues/open/consumer-remote-guard.md`
Issue root: `issues/open/consumer-remote-guard/`
Status: Synthesized — awaiting operator approval to advance to implementation planning.

## User Intent Snapshot

- Requested change: Two coupled repairs to the framework's consumer-distribution contract. (1) Make the framework-update skills (`admin-fetchmerge`, composed behind `admin-factory-update`) detect and interactively repair a consumer checkout whose `origin` points at the canonical framework repo, make `tamdomasource` pull-only, and fix the documented consumer install path. (2) Fully separate framework-shipped content from `.spec/`: relocate everything the framework repo tracks under `.spec/` into engine-side homes, untrack `.spec/` entirely, and collapse the gitignore to one simple rule, so a framework update can never touch a consumer's `.spec/` state.
- Outcome sought: A consumer checkout can never push project work back to the canonical framework repository, and a framework update can never overwrite or delete the consumer's own `.spec/` runtime state. Framework changes flow down only, and only into engine surfaces.
- Why this matters now: The documented install path (`git clone` of the canonical repo) creates the misconfigured push target for every consumer, the update skill's own summary recommends the polluting `git push origin main`, and every update merge ships ~90 framework-tracked files into the consumer's `.spec/` where collisions resolve to the framework's version under `-X theirs`.
- Constraints and exclusions: No server-side enforcement, no git hooks or new validation infrastructure, no remediation of already-polluted checkouts or histories; the merge *mechanics* (`-X theirs`, delta scan, reconciliation gating) stay as-is, while the conflict-resolution *instruction* gains one ownership-scoped exception for `.spec/` paths (see Decision). The framework development checkout legitimately keeps `origin` = framework and is out of scope because the update skills are never run there.
- Decision trigger: Planning is approved when the detection rule, the re-point behavior, the pull-only mechanism, the doc-path changes, and the `.spec/` relocation map (every tracked path → its engine-side home or untrack disposition) are each settled with no open fork. **All forks are now settled below.**

## Operator-Locked Decisions

- No-project-repo case: allow skipping. When `origin` is removed/renamed and the operator has no project repo yet, the update continues with no `origin`; the push reminder stays suppressed until a project `origin` exists. *(settled — grill round 1)*
- Fix posture: announce and fix. The skill explains what it found and repairs remotes as part of the run; the only interactive prompt is the project repo URL (skippable per above). No confirm gate before touching remotes. *(settled — grill round 1)*
- Install docs: the primary documented consumer path is clone, then run `/admin-factory-update` once, which interactively establishes correct remotes. No manual-command path documented as primary. *(settled — grill round 2)*
- Update docs: the "Updating The Framework" section gets a pointer to `/admin-factory-update` as the update command. *(settled — grill round 2)*
- `.spec/` depth: full separation, folded into this issue. Move all framework-shipped `.spec/` content to engine-side homes, untrack `.spec/` entirely, simplify the gitignore to remove confusion. The goal named by the operator: a framework update must never override the consumer's actual `.spec/` folder. *(settled — grill rounds 2–3)*

## Scope

- `admin-fetchmerge` Step 1 remote setup: replace existence checks with an invariant check (detect canonical-framework `origin` in HTTPS and SSH forms, announce-and-fix re-point, pull-only `tamdomasource`, skippable project-URL prompt).
- `admin-fetchmerge` Step 2 conflict instruction: one ownership-scoped exception — conflicted paths under `.spec/**` keep the local (consumer) version; every other path keeps the existing accept-`tamdomasource` rule.
- `admin-fetchmerge` Step 3 summary: gate the `git push origin main` reminder on a verified project `origin`.
- `admin-factory-update`: one descriptive-phrase touch — its Step 3 currently describes the composed unit as "upstream-preferred conflict resolution ... unchanged" (`SKILL.md:46-48`), which becomes inaccurate once the `.spec/` exception exists. Adjust the description; add no merge logic.
- `getting-started.md`: install section routes consumers through `/admin-factory-update`; update section names `/admin-factory-update`; `.spec/` wording rewritten to the post-separation contract.
- `.spec/` separation: relocate all framework-tracked `.spec/` content to the ownership-following engine homes fixed in the Decision, update the ~12 engine files referencing those paths, untrack `.spec/` in the framework repo, and reduce the `.gitignore` `.spec/` block to a single ignore rule.
- `deploy-accounts.yaml` engine work (TypeScript, not just markdown): an engine-owned example registry for framework verification, and a create-when-absent lane in `dev-cf-workers-setup` so fresh consumers can bootstrap the registry the framework no longer ships.

## Non-Goals

- Server-side enforcement (branch protection) — maintainer follow-up, nothing to implement here.
- Git `pre-push` hooks or any new validation script/infrastructure.
- Changes to the merge *mechanics*: `-X theirs` strategy option, delta scan, and reconciliation gating stay as-is. (The former absolute "no changes to the merge algorithm" wording was amended during synthesis: it contradicted the operator-locked outcome that an update must never delete consumer `.spec/` state. The amendment is confined to one sentence in the skill's conflict-resolution instruction.)
- Remediating already-polluted checkouts or repo history.
- Changing where consumer runtime state lives: `.spec/` remains the consumer runtime home; only framework-shipped content moves out of it.

## Deliverables

- Updated `.claude/skills/admin-fetchmerge/SKILL.md`: Step 1 invariant check + announce-and-fix re-point + pull-only `tamdomasource` + skippable URL prompt; Step 2 `.spec/**` local-preservation sentence; Step 3 gated push reminder.
- Updated `.claude/skills/admin-factory-update/SKILL.md`: the Step 3 composed-behavior description adjusted (no logic changes).
- Updated `.claude/docs/getting-started.md`: install path through `/admin-factory-update`; update section naming it; `.spec/` bullets matching the post-separation contract.
- Executed relocation map covering every framework-tracked `.spec/` path (homes fixed in the Decision), with referencing engine files updated and `.spec/` fully untracked.
- `deploy-accounts.yaml` engine work: `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml` (beside the existing schema in that `data/` folder); `verify-secret-env-index.ts` re-pointed at the example; a create-when-absent/seed lane in `dev-cf-workers-setup` (`setup-core.ts` + registry-repair subroutine).
- Simplified `.gitignore`: the 38-line `.spec/` negation block replaced by a plain `.spec/` ignore with an accurate comment.
- Reference-index row updates where paths or skill/doc purposes change.

## Inputs Reviewed

- Seed report: `issues/open/consumer-remote-guard.md` (also the lifecycle `seed_path`).
- `.claude/skills/admin-fetchmerge/SKILL.md` — confirmed existence-only remote checks (lines 15–21), accept-`tamdomasource` conflict rule, unconditional push reminder (line 41).
- `.claude/skills/admin-factory-update/SKILL.md` — confirmed Step 3 invokes `admin-fetchmerge` unmodified *and* describes the composed unit as "upstream-preferred conflict resolution ... unchanged" (lines 46–48).
- `.claude/docs/getting-started.md` — confirmed direct-clone install path (lines 14–18) and an update section that never names the update command (lines 85–99).
- `.gitignore` — confirmed the distribution-model comment (line 2) and the 38-line `.spec/` negation block.
- `git ls-files .spec/` — enumerated the ~90 framework-tracked `.spec/` files (grill round 3 evidence).
- Reference scan over `.claude/` — 19 occurrences across 12 engine files reference tracked `.spec/` paths.
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` — confirmed hard `fs.readFileSync` of `.spec/shared/infrastructure/deploy-accounts.yaml` (both consultants verified).
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — confirmed `readYaml` (including `runRegistryRepair`) reads the registry with no absence handling.
- `.claude/workspaces/seo/satellite-network/`, `.claude/skills/write-pbn-drip-cadence/test/`, `.claude/workspaces/strategy/` — placement candidates inspected live.
- `.claude/docs/reference-index.md` (partial: Skills rows for the update-skill family), `.claude/docs/llm-context.md`.
- Both consultant files: independent positions, one rebuttal round each, plus one operator-requested deeper debate round in `claude.md`.

## Findings

- `admin-fetchmerge` Step 1 checks only remote existence; a direct clone of the canonical repo passes setup with `origin` = framework. *(settled)*
- Step 3 unconditionally reminds `git push origin main`. *(settled)*
- `admin-factory-update` composes `admin-fetchmerge` unmodified, but its Step 3 prose names "upstream-preferred conflict resolution" as unchanged — a one-phrase wording touch is required once the `.spec/` exception lands. *(settled — verified live during the debate round; supersedes the earlier "no wording to contradict" finding)*
- Canonical repo identity: `https://github.com/Tamdoma/tamdoma-framework` and `git@github.com:Tamdoma/tamdoma-framework`, matching tolerant of optional `.git` suffix and trailing slash. *(settled)*
- After a direct clone, local `main` tracks `origin/main`; renaming `origin` → `tamdomasource` carries the tracking reference, so a bare `git push` would target the framework. Re-point the branch upstream to the project remote when one is set, using direct branch config — `git branch --set-upstream-to=origin/main` fails against a new empty project repo. *(settled)*
- Pull-only mechanism specified by behavior: after remote setup, `git push tamdomasource <anything>` fails loudly while fetch keeps working, asserted idempotently on every run. Implementation picks the non-pushable push-URL token (e.g. `no_push://tamdomasource`). *(settled)*
- The framework tracks ~90 files under `.spec/` in four families: satellite-network/seo test fixtures, reference deliverable packs (7r-audit), orchestrator handoff/log residue, and `deploy-accounts.yaml`. Several tracked paths sit outside the gitignore negations. *(settled — `git ls-files`)*
- Tracked files travel through consumer merges regardless of ignore rules; under the accept-`tamdomasource` conflict step, collisions resolve to the framework version. A framework-side `git rm` arrives at consumers as a deletion; a consumer-modified file becomes a modify/delete conflict that the current rule resolves as deletion. *(settled — this is why the `.spec/` conflict exception is mandatory, not optional)*
- The engine does **not** tolerate registry absence: `verify-secret-env-index.ts` hard-reads the `.spec/` registry, and `setup-core.ts`'s `readYaml` — including the repair lane — cannot bootstrap a missing file. Unshipping `deploy-accounts.yaml` without the example + create-lane work breaks `framework:verify` and fresh-consumer Cloudflare setup. *(settled — resolves the brief's former unverified tag; both consultants verified)*
- Engine references to tracked `.spec/` paths: `test-satellite-network-blueprint.ts` (5), `dev-cf-workers-setup` (4), `dev-cf-workers-deploy` (2), `write-pbn-drip-cadence` test/scripts (4), `admin-activate-partner` (1), `secret-env-operator-setup.md` (1), `reference-index.md` (1), `journey-strategy-audit.md` (1). *(settled — grep count)*

## Decision

Both consultants converged after one rebuttal round plus one operator-requested deeper debate round; no fork requires an operator choice. The synthesized direction:

**Remote guard (in `admin-fetchmerge` only).** Step 1 becomes an invariant check with one canonical-identity definition (HTTPS + SSH forms, `.git`/trailing-slash tolerant). `tamdomasource` is added if missing and its non-pushable push URL re-asserted on every run (behavioral contract: push fails loudly, fetch works, idempotent). A canonical `origin` is announced and repaired in-run: rename to `tamdomasource` when absent, otherwise remove; then the skippable project-URL prompt, rejecting and re-prompting on a pasted URL that itself matches canonical identity. When a project `origin` is set, the current branch's upstream is re-pointed to it via direct branch config. Step 3's push reminder emits only when a verified non-canonical `origin` exists. `admin-factory-update` inherits everything by composition; its only change is the Step 3 descriptive phrase.

**`.spec/` preservation rule (the former fork, now settled).** `admin-fetchmerge` Step 2's conflict instruction gains one sentence: conflicted paths under `.spec/**` keep the local version; all other conflicts keep the existing accept-`tamdomasource` rule. Both consultants proposed this independently; it honors the engine/runtime boundary the docs already describe, and the alternative ("future-only protection") is foreclosed by the operator-locked outcome. **Sequencing constraint:** this sentence must ship in the same upstream revision as, or earlier than, the `.spec/` untrack commit — otherwise consumers running the old instruction against the new history can still lose modified `.spec/` files.

**Relocation map (ownership-following homes — Codex's placements, adopted by both sides in rebuttal):**

- Satellite-network blueprint-verification fixtures → `.claude/workspaces/seo/satellite-network/test/fixtures/` (beside the schemas/scripts/examples they exercise); update `test-satellite-network-blueprint.ts` references, including any handoff record that test actually consumes.
- `write-pbn-drip-cadence` fixtures → `.claude/skills/write-pbn-drip-cadence/test/fixtures/satellite-network/drip-cadence-fixture/` (the skill's own `test/` lane is the only live consumer); update `test/run-fixture.ts` and `scripts/regenerate-fixture.ts`.
- 7r-audit / journey reference pack (incl. the strategy `promoted-to.txt` marker) → `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/`; update the `journey-strategy-audit.md` blueprint reference. Chosen over a `.claude/shared/reference-deliverables/` bucket because the strategy blueprint is the only live consumer; revisit only if a second engine consumer appears.
- Orchestrator handoff records and `meta/logs` residue: dispositioned per-file by usage — move with the fixture that consumes them, otherwise untrack-and-drop (no ceremonial new home).
- `deploy-accounts.yaml`: unshipped, not relocated. Engine-owned example at `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml`; `verify-secret-env-index.ts` reads the example; `dev-cf-workers-setup` gains a create-when-absent/seed lane so repair/doctor work on fresh consumers.
- `.gitignore`: negation block collapses to a single `.spec/` rule with a comment stating the real contract — consumer-owned runtime state; the framework ships nothing here and updates never write here.

**Ordering (Claude's constraint, unopposed):** land the remote guard + docs first, `.spec/` separation second, within this issue — the guard is in consumer hands while the tree moves.

## Detailed Checklist

### Workstream A — `admin-fetchmerge` Step 1 invariant check

- [ ] Replace the two existence checks with an invariant check built on one canonical-identity definition (HTTPS + SSH, `.git`/trailing-slash tolerant), stated once in the skill.
- [ ] `tamdomasource`: add if missing; (re-)assert the non-pushable push URL on every run (behavioral spec: push fails loudly, fetch works; token chosen at implementation, e.g. `no_push://tamdomasource`).
- [ ] `origin` missing → project-URL prompt (skippable: operator may proceed with no `origin`).
- [ ] `origin` canonical → announce, rename to `tamdomasource` when absent, otherwise remove; then the skippable project-URL prompt.
- [ ] Reject a prompted URL matching canonical identity; re-prompt.
- [ ] Any other `origin` URL accepted as the project repo; healthy consumers pass with no writes beyond the pull-only re-assert.
- [ ] Re-point the current branch's upstream to the new `origin` when one is set, via direct branch config (must not require the remote branch to pre-exist).

### Workstream B — `admin-fetchmerge` Steps 2–3

- [ ] Step 2 conflict instruction: one added sentence — conflicted paths under `.spec/**` keep the local version (`git checkout --ours`); everything else stays accept-`tamdomasource`.
- [ ] Step 3 push reminder gated on `origin` existing and non-canonical; suppressed when the operator skipped.
- [ ] Keep the `/admin-factory-update` non-binding reminder unchanged.

### Workstream C — `admin-factory-update` wording

- [ ] Adjust the Step 3 composed-behavior description (`SKILL.md:46-48`) so it no longer claims plain "upstream-preferred conflict resolution"; describe the composed behavior accurately, add no merge logic.
- [ ] Reference-index row for the update-skill family reviewed for description drift.

### Workstream D — `getting-started.md`

- [ ] Install section: clone + `bun install`, then run `/admin-factory-update` once to establish correct consumer remotes interactively.
- [ ] "Updating The Framework" section: name `/admin-factory-update` as the update command; one line noting that bare-git updates bypass the skill's `.spec/` protection.
- [ ] Rewrite the `.spec/` bullets to the post-separation contract (consumer-owned, tracked in the consumer's own repo if they choose, never touched by framework updates) — resolving the `getting-started.md:99` vs `.gitignore:2` contradiction.

### Workstream E — `.spec/` full separation

- [ ] Produce the file-by-file relocation map from `git ls-files .spec/` output before any move (homes per Decision; per-file disposition for handoffs/logs).
- [ ] Move satellite-network fixtures → `.claude/workspaces/seo/satellite-network/test/fixtures/`; update the 5 `test-satellite-network-blueprint.ts` references.
- [ ] Move drip-cadence fixtures → `.claude/skills/write-pbn-drip-cadence/test/fixtures/satellite-network/drip-cadence-fixture/`; update `run-fixture.ts` and `regenerate-fixture.ts`; regeneration still works.
- [ ] Move 7r-audit pack + `promoted-to.txt` → `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/`; update the blueprint reference.
- [ ] Disposition handoff/log residue per-file (move-with-consumer or untrack-and-drop).
- [ ] `deploy-accounts.yaml`: create `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml`; re-point `verify-secret-env-index.ts` to the example; add the create-when-absent/seed lane in `setup-core.ts` + registry-repair subroutine; check `dev-cf-workers-deploy`, `admin-activate-partner`, `secret-env-operator-setup.md` prose for shipped-copy assumptions.
- [ ] Untrack all remaining `.spec/` paths from the framework repo — in the same or a later revision than the Workstream B carve-out.
- [ ] Replace the `.gitignore` `.spec/` negation block with a single `.spec/` ignore and an accurate comment.
- [ ] Update `reference-index.md` rows pointing at old `.spec/` paths.

### Workstream F — verification and regression

- [ ] Walk each acceptance criterion against the rewritten skill text and repo state.
- [ ] Regression: healthy consumer checkout (project `origin`, `tamdomasource` present) passes setup untouched.
- [ ] Regression: fresh-clone scenario ends with `origin` = project repo (or absent if skipped), `tamdomasource` = canonical, pull-only.
- [ ] Regression: merge mechanics (`-X theirs`, delta scan, reconciliation gating) and factory-update composition untouched beyond the specified prose edits.
- [ ] `bun run framework:verify` passes with relocated fixtures and the example registry; `git ls-files .spec/` returns empty.
- [ ] Post-move greps for `.spec/workspaces/seo/fixtures`, `.spec/orchestrator/handoffs`, `.spec/shared/deliverables/audit` return only consumer-runtime (non-engine) mentions; `.spec/shared/infrastructure/deploy-accounts.yaml` mentions refer only to the consumer-owned runtime path.
- [ ] Reference-index rows for touched skills/docs reviewed for drift.

## Acceptance Criteria

- Running `admin-fetchmerge` in a checkout whose `origin` points at the canonical framework repo (either URL form) ends with `origin` = operator-provided project repo — or no `origin`, when skipped — and `tamdomasource` = canonical framework, without manual git surgery.
- `git push tamdomasource <anything>` fails loudly after any run of the remote-setup step.
- The skill never emits a push-to-origin reminder while `origin` points at the canonical framework repo or is absent.
- `admin-factory-update` behavior is corrected by composition; its only text change is the Step 3 composed-behavior description.
- The documented consumer install path (clone → `/admin-factory-update`) yields the correct remote state for a fresh consumer, and the update section names the update command.
- A checkout with a correctly configured project `origin` passes through remote setup untouched.
- During a framework update, a conflicted path under `.spec/**` resolves to the consumer's local version; all other conflicts resolve to `tamdomasource` as today.
- `git ls-files .spec/` in the framework repo returns nothing; a framework update merge introduces no path under the consumer's `.spec/`.
- The `.gitignore` `.spec/` block is one ignore rule with a comment matching the real contract.
- `bun run framework:verify` passes after fixture relocation and with the engine-owned example registry; `dev-cf-workers-setup` can bootstrap a missing consumer registry.

## Residual Risks

- **Bare-git updaters**: consumers who update with raw git commands instead of the skill get no `.spec/` conflict protection — mitigated only by the one-line doc note (Workstream D). Accepted.
- **Revision sequencing**: the Step 2 carve-out landing *after* the untrack commit re-opens the deletion window. The checklist encodes the ordering; check phase must verify the actual commit sequence.
- **URL-identity false negatives**: exotic URL forms (e.g. `ssh://git@github.com/...`) slip the match; the pull-only push URL is the backstop. Accepted.
- **Create-lane shape**: the exact create-when-absent flow in `dev-cf-workers-setup` (seed from example vs. build from validated input) is an implementation-phase decision; both consultants agree it must exist, neither fixed its final shape.
- **Fixture-path drift**: 19 references across 12 files; the Workstream F greps are the safety net.

## Done Means

A fresh consumer following the docs, or any existing consumer running the update skills, ends with a pull-only `tamdomasource`, a project-owned (or deliberately absent) `origin`, and a `.spec/` folder that framework updates can never write into or delete from — and the skills never recommend pushing to the framework.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/admin-fetchmerge/SKILL.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/docs/getting-started.md`
- `.gitignore`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
- `.claude/skills/dev-cf-workers-setup/subroutines/prep/registry-repair.md`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

## Doc/Code Tensions

- `getting-started.md:14-16` instructs a direct clone of the canonical framework repo while the distribution model (`.gitignore:2` comment) presumes consumer checkouts own their origin — confirmed live; the documented onboarding creates the exact state `admin-fetchmerge` fails to detect.
- `admin-fetchmerge` Step 3 (`SKILL.md:41`) reminds `git push origin main` while Step 1 (`SKILL.md:15-21`) can leave `origin` pointing at the canonical framework — confirmed live.
- `getting-started.md:85-99` ("Updating The Framework") never names the update command family — confirmed live.
- `getting-started.md:99` says consumer `.spec/` "remains local and gitignored" while `.gitignore:2` says `.spec/` "is tracked in consumer projects" — diverged, and both wrong in practice: the framework repo itself tracks ~90 `.spec/` files. Absorbed into scope per operator decision.
- `admin-factory-update/SKILL.md:46-48` describes the composed unit as "upstream-preferred conflict resolution ... unchanged" — becomes inaccurate once the `.spec/**` exception lands; wording touch scoped in Workstream C.
- `llm-context.md` carries no consumer-distribution vocabulary (`tamdomasource`, consumer checkout, pull-only invariant) — resolved by naming the invariant explicitly in this brief.

## Addendum Log

- Imported from seed `issues/open/consumer-remote-guard.md`; issue state created at `P-draft`.
- Grill round 1: operator locked skip-allowed no-repo handling and announce-and-fix posture.
- Grill round 2: operator locked skill-driven install docs, update-section pointer, and redirected the `.spec/` contradiction from separate-seed to investigate-now.
- Grill round 3: operator locked full `.spec/` separation into this issue after the tracked-file evidence.
- Both independent planning positions and both rebuttal addendums completed; one operator-requested deeper debate round in `claude.md`; issue advanced to `P-synth`.
- Planning synthesis: brief rewritten as the merged decision; all consultant forks resolved (carve-out settled, non-goal amended, ownership-following relocation homes, deploy-accounts engine work absorbed, factory-update wording touch added).
