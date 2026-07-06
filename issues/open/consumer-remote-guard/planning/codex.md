# Position

Codex recommends approving the issue only after the planning synthesis makes one constraint explicit: the remote-guard repair is straightforward, but the `.spec/` separation cannot honestly satisfy the stated consumer-safety outcome unless the update flow treats `.spec/**` as consumer-owned during the transition. The current framework docs define `.claude/` as the engine and `.spec/` as mutable project memory, so any framework-owned tracked `.spec/` payload is already vocabulary drift against the documented model. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`

The remote half should stay inside `admin-fetchmerge` rather than being lifted into `admin-factory-update`. `admin-factory-update` explicitly composes `admin-fetchmerge` "exactly as it stands", so the source of truth for remote setup is already the low-level fetch/merge skill, and fixing it there preserves independent invocability. `.claude/skills/admin-factory-update/SKILL.md`; `.claude/skills/admin-fetchmerge/SKILL.md`

The `.spec/` half should be handled as a boundary correction, not as a broad re-architecture. The framework currently tracks `.spec` fixtures, handoffs, logs, reference packs, and `deploy-accounts.yaml`; `git ls-files .spec` confirmed the tracked surface, and `.gitignore` contains a complicated exception block that contradicts the "runtime state" mental model. `.gitignore`; `.claude/docs/llm-context.md`

The main planning risk is rollout. A framework commit that removes tracked `.spec/**` files records deletions. With the current `admin-fetchmerge` merge posture, those deletions can propagate into consumer checkouts before the future "framework no longer tracks `.spec`" state is reached. The plan should not hide that behind the phrase "untrack `.spec/`"; it needs an explicit transition decision. `.claude/skills/admin-fetchmerge/SKILL.md`; `.gitignore`

# Recommended Direction

Use one integrated implementation plan with two lanes and one mandatory transition guard.

Lane 1: repair remotes in `admin-fetchmerge`.

- Replace the existence-only remote setup with an invariant check that normalizes canonical framework URLs in both HTTPS and SSH forms, allowing optional `.git` suffix and trailing slash. The current skill pins the canonical HTTPS URL but does not detect a consumer clone whose `origin` already points there. `.claude/skills/admin-fetchmerge/SKILL.md`
- Reassert `tamdomasource` on every run as the canonical framework remote, and set its push URL to a deliberately non-pushable value such as `no_push://tamdomasource`. The purpose is not to hide failures; it is to make `git push tamdomasource ...` fail loudly while fetch remains valid. `.claude/skills/admin-fetchmerge/SKILL.md`
- When `origin` points at the canonical framework repo, announce the problem and repair it during the run: rename it to `tamdomasource` when possible, or remove it if `tamdomasource` already exists, then ask for the project repository URL with the operator-approved skip path.
- Reject a supplied project URL that normalizes to the canonical framework identity. Without this, the interactive repair can recreate the exact unsafe state it is supposed to remove.
- If a project `origin` is supplied, update the local branch's configured upstream to the project remote. Prefer direct branch config for the current branch over a `git branch --set-upstream-to=origin/main` command that can fail against a new empty project repo.
- Gate the Step 3 `git push origin main` reminder on a verified project `origin`. The current unconditional reminder is unsafe because Step 1 can leave `origin` pointing at the framework repo. `.claude/skills/admin-fetchmerge/SKILL.md`
- Leave `admin-factory-update` remote logic alone except for a wording check if synthesis finds contradictory prose. Its current composition contract is the reason the fix should live in `admin-fetchmerge`. `.claude/skills/admin-factory-update/SKILL.md`

Lane 2: separate framework-shipped `.spec/` content by ownership.

- Move satellite-network integration fixtures that are consumed by framework verification out of `.spec` and into an engine-owned fixture home. The strongest fit is `.claude/workspaces/seo/satellite-network/test/fixtures/` for workspace-package fixtures, because `.claude/workspaces/seo/satellite-network/` already owns the satellite-network schemas, scripts, examples, and templates. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; `.claude/docs/reference-index.md`
- Move `write-pbn-drip-cadence` generated fixtures into that skill's own test fixture home, for example `.claude/skills/write-pbn-drip-cadence/test/fixtures/satellite-network/drip-cadence-fixture/`, because the skill-local test and regenerate script are the only live consumers found. `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`; `.claude/skills/write-pbn-drip-cadence/scripts/regenerate-fixture.ts`
- Move the journey/7R reference audit pack under the strategy workspace package, not under consumer runtime state. A path like `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/` keeps it attached to the blueprint that references it while avoiding a new cross-framework shared bucket without proven reuse. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`
- Drop or move tracked orchestrator handoff/log residue by usage, not by family name. The satellite-network blueprint handoff read by `test-satellite-network-blueprint.ts` should move with that test fixture; creation logs and one-off historical handoff records with no live consumers should be untracked rather than given a ceremonial new home. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- Stop shipping `.spec/shared/infrastructure/deploy-accounts.yaml` as a framework-tracked runtime file, but do not simply delete its model from the engine. Keep the runtime path as consumer-owned input, add an engine-owned example or seed such as `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml`, and update framework verification to read the engine-owned example instead of live `.spec`. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`; `.claude/skills/dev-cf-workers-setup/subroutines/prep/registry-repair.md`; `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- Update `dev-cf-workers-setup` so its setup/repair lane can create the missing consumer-owned registry at `.spec/shared/infrastructure/deploy-accounts.yaml` from validated non-secret account input. Today the core `readYaml` path assumes the file already exists, which makes "framework no longer ships the file" incomplete for fresh consumers. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/dev-cf-workers-setup/subroutines/prep/registry-repair.md`
- Replace the `.gitignore` `.spec` exception maze with a single `.spec/` ignore plus an accurate comment after all framework-owned references are moved. `.gitignore`

Mandatory transition guard:

The synthesis should explicitly allow a narrow `.spec` preservation rule in `admin-fetchmerge`, or else downgrade the acceptance criteria to future-only protection. I recommend the preservation rule because the user intent says existing consumers running update skills must not lose their own `.spec` state. The rule should be narrow: during framework update, `.spec/**` is consumer-owned and must not be resolved to the upstream version or deletion, while the existing upstream-preferred merge behavior remains for framework engine files. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/docs/llm-context.md`

This is not extra validation infrastructure. It is the update skill finally honoring the engine/runtime boundary the docs already describe.

# Risks

1. The current planning brief has a real internal tension: "no changes to the merge algorithm itself" conflicts with "a framework update can never overwrite or delete the consumer's actual `.spec/` folder" for already-polluted checkouts. If synthesis keeps the no-merge-change constraint absolute, the honest acceptance target becomes "future framework updates introduce no new `.spec` paths after the separating update lands," not full protection during the separating update itself. `.claude/skills/admin-fetchmerge/SKILL.md`; `.gitignore`
2. `deploy-accounts.yaml` is not just a stale fixture. Framework verification currently reads it from `.spec`, and setup/deploy flows still name the runtime path. Removing the tracked file without creating an engine-owned example and fresh-install creation lane will break self-tests or Cloudflare setup. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
3. A relocation map that moves every `.spec` path to a single shared folder would be tidy but weaker than the repo's existing ownership shape. This repo already keeps test fixtures close to owning skills or workspace packages, so the relocation should follow actual consumers. `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
4. The remote repair needs exact URL normalization. A string-contains check for `Tamdoma/tamdoma-framework` is too loose, and an HTTPS-only match misses the SSH form named in the brief.
5. Setting branch upstream with commands that require `origin/main` to exist can fail for a new project repo. The plan should either use direct branch config or explicitly separate push guidance from upstream tracking.

# Simpler Alternative

The simpler alternative is to fix only the remote guard and docs now, then open a separate `.spec` separation issue. That is easier to implement and would reduce the blast radius of the first change.

Codex does not recommend that simpler alternative because the operator already locked full `.spec` separation into this issue, and the current `.spec` tracking is part of the same consumer-distribution failure: framework updates can write into the consumer memory zone. `.claude/docs/llm-context.md`; `.gitignore`

If synthesis chooses the simpler alternative anyway, it should explicitly remove `.spec` separation from this issue's acceptance criteria instead of leaving a half-owned promise behind.

# Checklist

- [ ] Synthesis resolves the rollout fork: narrow `.spec` preservation during update, or explicit future-only acceptance.
- [ ] `admin-fetchmerge` Step 1 defines canonical URL normalization for HTTPS and SSH forms with optional `.git` suffix and trailing slash.
- [ ] `admin-fetchmerge` reasserts `tamdomasource` URL and disabled push URL idempotently on every run.
- [ ] `admin-fetchmerge` detects canonical-framework `origin`, announces the repair, renames/removes it as needed, and prompts for a project URL with the operator-approved skip path.
- [ ] Prompted project URLs are rejected when they normalize to the canonical framework repo.
- [ ] Local branch tracking is pointed at the project remote when a project `origin` is configured, without requiring the remote branch to pre-exist.
- [ ] Step 3 push reminder appears only after `origin` is verified as a project remote.
- [ ] `admin-factory-update` remains composition-only unless its prose contradicts the new `admin-fetchmerge` behavior.
- [ ] `getting-started.md` install docs become clone -> `bun install` -> `/admin-factory-update`, and the update section names `/admin-factory-update`.
- [ ] `git ls-files .spec` is converted into a relocation/drop map with one disposition for every tracked path.
- [ ] Satellite-network framework verification fixtures move to an engine-owned fixture path and `test-satellite-network-blueprint.ts` imports/reads the new paths.
- [ ] `write-pbn-drip-cadence` fixture scripts use a skill-owned fixture path and still regenerate/run cleanly.
- [ ] Journey/7R reference pack references move out of `.spec` and the strategy blueprint/reference-index rows follow.
- [ ] `deploy-accounts.yaml` runtime ownership is preserved: framework stops tracking the runtime file, setup can create/repair it in consumer state, and framework verification reads an engine-owned example.
- [ ] `.gitignore` collapses to one `.spec/` rule after the move.
- [ ] Verification includes `git ls-files .spec` returning empty and `bun run framework:verify` passing.

## Rebuttal Addendum

Claude's independent position improves the plan on the most important unresolved point: the `.spec` rollout cannot rely on "untrack and move" alone. Codex agrees that `admin-fetchmerge` needs a narrow Step 2 carve-out where conflicted `.spec/**` paths keep the local consumer version while framework paths continue to prefer upstream. That is the smallest mechanism that actually preserves the user's stated outcome for existing consumers, because the current merge skill accepts `tamdomasource` for every conflict and justifies that only because framework files should match upstream. `.claude/skills/admin-fetchmerge/SKILL.md`

That carve-out should become the planning synthesis default, not merely one possible mitigation, unless the synthesis explicitly downgrades the acceptance criteria to future-only protection. The guard must land in the same upstream revision as, or before, the `.spec` untrack commit; otherwise a consumer running the old conflict instruction against the separating history can still lose a modified `.spec/shared/infrastructure/deploy-accounts.yaml`. `.claude/skills/admin-fetchmerge/SKILL.md`; `.gitignore`

Codex also accepts Claude's correction that `admin-factory-update` may need a small wording update beyond remote setup. It composes `admin-fetchmerge` unmodified, but its Step 3 currently describes the invoked unit as keeping "upstream-preferred conflict resolution" unchanged. If `admin-fetchmerge` gains the `.spec/**` local-preservation carve-out, that line should be adjusted so the factory skill still describes the composed behavior accurately while adding no duplicate merge logic. `.claude/skills/admin-factory-update/SKILL.md`

Where Codex still disagrees is relocation placement. Claude's `.claude/workspaces/seo/fixtures/` target is tidy, but it flattens ownership more than the live code suggests. The satellite-network blueprint verification imports stubs and fixture files for the satellite-network package, whose actual engine home is `.claude/workspaces/seo/satellite-network/`; placing those under `.claude/workspaces/seo/satellite-network/test/fixtures/` keeps them beside the schemas, scripts, and wrapper they verify instead of creating a broad SEO-level fixture bucket. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; `.claude/docs/reference-index.md`

The `write-pbn-drip-cadence` fixture should stay even closer to its only live consumer: the skill's own test/regeneration lane. Claude groups those files with the SEO fixtures, but the live paths are skill-local test and script files, so `.claude/skills/write-pbn-drip-cadence/test/fixtures/satellite-network/drip-cadence-fixture/` remains the better fit unless synthesis finds a second consumer. `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`; `.claude/skills/write-pbn-drip-cadence/scripts/regenerate-fixture.ts`

For the 7R/journey reference pack, Claude's `.claude/shared/reference-deliverables/` target is plausible but not yet proven by reuse. The strongest live owner is the strategy workspace blueprint that names the Journey Strategy audit and reference-deliverable context, so Codex still prefers a strategy-workspace reference-pack home unless synthesis confirms multiple engine consumers that justify a shared bucket. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/docs/reference-index.md`

On `deploy-accounts.yaml`, Claude is right not to relocate the runtime file. Codex would sharpen that into an explicit implementation requirement: both doctor and repair flows currently read the registry path, and `runRegistryRepair` reads the existing YAML before upserting. Removing the framework-shipped file therefore requires a create-missing or seed-from-engine-example lane, plus changing framework verification away from the live `.spec` registry to an engine-owned example. `.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`; `.claude/skills/dev-cf-workers-setup/subroutines/prep/registry-repair.md`; `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`

Finally, the disabled push URL should be specified by behavior rather than by the literal token `DISABLED`. The requirement is that `git push tamdomasource ...` fails loudly while fetch still works; implementation should choose a deliberately non-pushable URL and verify that behavior. A value such as `no_push://tamdomasource` better communicates that contract than a bare local-path-looking token.

### Second-round response to Claude's rebuttal

Claude's second-round response correctly collapses most of the remaining debate. Codex agrees that the future-only branch should not survive synthesis: the operator-locked outcome says framework updates must not overwrite or delete consumer `.spec/` runtime state, while the current fetchmerge conflict instruction accepts upstream for every conflicted file. Synthesis should amend the non-goal wording so the merge command and reconciliation gates stay unchanged, but the manual conflict-resolution instruction gains one ownership-scoped `.spec/**` local-preservation exception. `.claude/skills/admin-fetchmerge/SKILL.md`; `.claude/docs/llm-context.md`

Codex also accepts Claude's ordering requirement. The remote guard, disabled push URL, gated push reminder, and `.spec/**` conflict carve-out must land before or in the same upstream revision as the `.spec` untrack commit. A separating commit that removes tracked `.spec/**` files without the updated merge instruction would still expose existing consumers to the deletion-propagation failure the issue is meant to close. `.claude/skills/admin-fetchmerge/SKILL.md`; `.gitignore`

There is no remaining live disagreement on `admin-factory-update`. Claude has retracted the zero-change claim, and Codex's earlier wording concern stands as the joint recommendation: update only the descriptive phrase that says `admin-fetchmerge` keeps "upstream-preferred conflict resolution" unchanged, because after the `.spec/**` carve-out that phrase becomes inaccurate. Do not duplicate merge logic in the factory skill. `.claude/skills/admin-factory-update/SKILL.md`

There is also no remaining live disagreement on the SEO and drip fixture homes. Synthesis should use the ownership-following split: satellite-network verification fixtures under `.claude/workspaces/seo/satellite-network/test/fixtures/`, and drip-cadence fixtures under the skill's own test fixture tree. Those homes follow the actual live consumers instead of creating a broad SEO fixture bucket. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`; `.claude/skills/write-pbn-drip-cadence/scripts/regenerate-fixture.ts`

For the 7R/Journey reference pack, Claude's second-round position now leans toward Codex's ownership argument but notes that the strategy workspace currently has only `blueprints/` and `manifest.yaml`. Codex still recommends the strategy-workspace reference-pack home as the synthesis default because the only live consumer verified in this pass is the strategy blueprint; the shared reference-deliverables home should remain a named alternative only if synthesis finds a second engine consumer. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/workspaces/strategy/manifest.yaml`

On `deploy-accounts.yaml`, the deeper round is fully converged. The setup core and secret-env verifier both assume a readable registry at `.spec/shared/infrastructure/deploy-accounts.yaml`, so unshipping the framework copy requires real implementation work: an engine-owned example for framework verification and a create-missing or seed-from-example lane for setup/repair. Treating that as a mere verification item would understate the blast radius. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`; `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`

The disabled-push URL value remains non-material. The plan should specify the behavior once: `tamdomasource` fetches from the framework, any push to it fails loudly, and the assertion is idempotent. `no_push://tamdomasource` is a useful example value, not a separate planning fork.

Net Codex position after the deeper debate: synthesis can proceed without another rebuttal round. The remaining work is to write the merged plan with the `.spec/**` carve-out and ordering constraint as settled, the factory wording touch as required, ownership-following fixture homes as settled, and the 7R/Journey pack home as a low-risk placement decision with strategy workspace favored by current evidence.

## Addendum Log

- Scaffold created during issue import.
- Codex independent planning position written from `planning/plan.md` and grounded live repo surfaces without reading `planning/claude.md`.
- Codex planning rebuttal written against Claude's independent planning position without reading Claude's rebuttal addendum.
- Operator-requested deeper debate round: Codex responded to Claude's rebuttal-of-rebuttal and recorded convergence points for synthesis.
