# Position

Codex's implementation position is that the synthesized planning brief is ready to drive implementation, but the implementation brief on disk is still a scaffold and must be rewritten during implementation synthesis before `implement-issue` runs. The safe execution path is still clear: land the remote guard first, land the `.spec/**` conflict-preservation sentence no later than the `.spec/` untrack revision, then move tracked framework fixtures and reference packs into engine-owned homes while preserving consumer `.spec/` as runtime state only. The current `admin-fetchmerge` text checks only whether remotes exist, accepts `tamdomasource` for every conflict, and always reminds the operator to push `origin`, so it is the first and highest-risk surface to fix. `.claude/skills/admin-fetchmerge/SKILL.md`

The implementation should treat `.claude/` as framework engine and `.spec/` as project memory: framework-owned test fixtures and examples should live under `.claude/`, while consumer runtime state stays in `.spec/` and is no longer tracked by the framework repo. `.claude/docs/llm-context.md`

The current `implementation/plan.md` still says "Pending planning approval" in every execution section, so implementation synthesis must translate the planning decision into an execution-grade plan instead of letting `implement-issue` infer steps from the planning brief. `issues/open/consumer-remote-guard/implementation/plan.md`

# Recommended Direction

Start with a narrow documentation/skill-text patch, not broad tooling. `admin-fetchmerge` is a skill contract rather than an executable helper, so the implementation should revise the contract in-place: define canonical framework URL identity once, replace existence-only remote setup with an invariant check, make `tamdomasource` pull-only by reasserting a non-pushable push URL, repair canonical `origin` in-run, allow the project-origin prompt to be skipped, reject canonical URLs when the operator is prompted for a project repo, and gate the `git push origin main` reminder on a verified non-canonical `origin`. `.claude/skills/admin-fetchmerge/SKILL.md`

Update `admin-factory-update` only where its composed-behavior wording becomes inaccurate. It currently says `admin-fetchmerge` runs with "upstream-preferred conflict resolution" unchanged, so the implementation should adjust that phrase without copying or re-implementing merge logic in the factory skill. `.claude/skills/admin-factory-update/SKILL.md`

Update `getting-started.md` in the same first patch family: install remains clone plus `bun install`, but the documented consumer path must immediately run `/admin-factory-update` to repair remotes, and the update section must name `/admin-factory-update` as the normal update command. The current docs clone the canonical repo directly and never name the update command, which creates the bad remote shape this issue exists to fix. `.claude/docs/getting-started.md`

Before or in the same revision as any `.spec/` untracking, add the Step 2 conflict carve-out: conflicted `.spec/**` paths keep the local version, and all other conflicts keep the existing `tamdomasource` version. This is the consumer-data safety latch for both modified files and modify/delete conflicts during the untrack transition. `.claude/skills/admin-fetchmerge/SKILL.md`

Move framework-owned `.spec/` content by ownership, not by one big "fixtures" bucket. The satellite-network blueprint verifier imports its integration stubs and fixture files from `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture`, so those should move beside the satellite-network engine package under `.claude/workspaces/seo/satellite-network/test/fixtures/` with import/path updates in the verifier. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`

Keep the drip-cadence fixture inside the drip-cadence skill's own test lane. Both the smoke test and regenerator hard-code `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture`, and their only live owner is the skill test/regeneration loop. `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts` `.claude/skills/write-pbn-drip-cadence/scripts/regenerate-fixture.ts`

Move the 7R/Journey reference pack into the strategy workspace reference-pack home unless implementation discovers a second live engine consumer. The strategy blueprint is the live consumer that explains the journey-audit reference path, and the strategy workspace already exists as the owning package. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` `.claude/workspaces/strategy/manifest.yaml`

Treat `deploy-accounts.yaml` as a special case: do not merely move the live registry. The secret-env verifier hard-reads `.spec/shared/infrastructure/deploy-accounts.yaml`, and `dev-cf-workers-setup` reads the registry in `doctor`, `repair_registry`, and provisioning paths before it can write anything, so unshipping the file requires an engine-owned example plus a create-when-absent lane. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

# Risks

1. The implementation brief is stale. If synthesis does not rewrite `implementation/plan.md`, the executor will be forced to infer ordering from a planning brief, which is exactly where sequencing mistakes around `.spec/` untracking can happen. `issues/open/consumer-remote-guard/implementation/plan.md`
2. The `.spec/**` conflict sentence must precede or accompany the untrack commit. If it lands after the file removals, consumers can still resolve modify/delete conflicts by deleting their local `.spec` files under the old instruction. `.claude/skills/admin-fetchmerge/SKILL.md`
3. `framework:verify` currently includes the satellite-network blueprint verifier and the secret-env index verifier, both of which depend on tracked `.spec` content today. Moving files without updating these readers will fail verification. `package.json`
4. The deploy-account registry change has runtime implications, not only doc implications. `buildReadiness`, `runRegistryRepair`, and provisioning paths read the registry path before writing related outputs, so the create-missing lane has to be real TypeScript behavior. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`
5. The grep surface is broader than the obvious fixture imports. References remain in docs, quickrefs, setup/deploy skill docs, reference-index rows, and journey-strategy subroutines; implementation must separate consumer-runtime mentions that stay from framework-shipped-file mentions that move. `.claude/docs/reference-index.md`

# Simpler Alternative

The smallest viable implementation is two staged commits inside one issue. First, update `admin-fetchmerge`, `admin-factory-update`, and `getting-started.md`, including the `.spec/**` local-preservation sentence. Second, move only the currently tracked `.spec/` files, update the exact readers found by grep, add the deploy-account example/create lane, then collapse `.gitignore` and confirm `git ls-files .spec` is empty.

I would not split remote guard and `.spec` separation into separate issues now. The planning decision deliberately coupled them because the documented direct clone plus tracked `.spec` content creates one consumer-safety failure mode, and the `.spec/**` conflict carve-out must be in consumer hands before the untrack change is safe. `issues/open/consumer-remote-guard/planning/plan.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it inherits the planning decision and stops being a placeholder.
- [ ] Patch `.claude/skills/admin-fetchmerge/SKILL.md` Step 1 with canonical URL identity, announce-and-fix remote repair, pull-only `tamdomasource`, skippable project-origin prompt, canonical-URL rejection, and branch-upstream repair via direct config.
- [ ] Patch `.claude/skills/admin-fetchmerge/SKILL.md` Step 2 with the `.spec/**` local-preservation conflict sentence before or with `.spec/` untracking.
- [ ] Patch `.claude/skills/admin-fetchmerge/SKILL.md` Step 3 so the push reminder emits only for a verified non-canonical `origin`.
- [ ] Patch `.claude/skills/admin-factory-update/SKILL.md` only for the composed Step 3 wording drift.
- [ ] Patch `.claude/docs/getting-started.md` install/update docs and post-separation `.spec/` wording.
- [ ] Move satellite-network blueprint fixtures from `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` to `.claude/workspaces/seo/satellite-network/test/fixtures/` and update `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.
- [ ] Move drip-cadence fixtures from `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/` to `.claude/skills/write-pbn-drip-cadence/test/fixtures/satellite-network/drip-cadence-fixture/` and update its test and regenerator.
- [ ] Move the tracked strategy reference pack to `.claude/workspaces/strategy/reference-packs/journey-strategy-audit/7r-audit/` and update the strategy blueprint reference.
- [ ] Drop or relocate orchestrator handoff/log residue only after confirming whether a framework verifier consumes it.
- [ ] Add `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml`, point the secret-env index verifier at that example, and add create-when-absent registry seeding to `dev-cf-workers-setup`.
- [ ] Collapse the `.gitignore` `.spec/` block to one `.spec/` ignore rule after tracked framework-owned `.spec` files are moved or untracked.
- [ ] Update `.claude/docs/reference-index.md` rows whose old paths or descriptions changed.
- [ ] Verify with targeted greps for old `.spec` fixture/reference-pack paths.
- [ ] Verify `git ls-files .spec` returns no tracked files.
- [ ] Verify `bun run validators:verify-secret-env-index`, `bun run test:satellite-network-blueprint`, and then `bun run framework:verify` if the targeted checks pass.

## Rebuttal Addendum

Codex mostly accepts Claude's implementation refinements. The strongest correction is the deploy-account bootstrap shape: the repair lane already requires `inputs.account`, upserts by label, schema-validates before writing, and creates the parent directory through `writeYaml`, so bootstrapping a missing registry inside `runRegistryRepair` is lower complexity than adding a new setup action or copying a placeholder registry into consumer state. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

I also agree that `doctor` should not silently fabricate an empty registry. The current `doctor` path reads the registry for readiness and env-template output, so a fresh consumer without a registry should get a specific `SetupHalt` pointing at `repair_registry` as the bootstrap path, while `repair_registry` gets the only absence-tolerant registry read. That keeps the existing halt pattern and avoids a false "healthy" readiness report with no accounts. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`

Claude is right that the deploy-account example should preserve the current env-var names. The secret-env index verifier includes deploy-account names in the declared-name union before `assertConsumerCoverage`, and the current tracked registry stores env var names rather than secret values, so moving it verbatim to an engine-owned example is the least risky way to keep `framework:verify` coverage stable. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` `.spec/shared/infrastructure/deploy-accounts.yaml`

I accept the frontmatter point. My initial position named the `admin-fetchmerge` body surfaces, but the skill description itself also promises upstream-preferred conflicts and a push reminder. Because skill discovery consumes that description, the implementation plan should include a small accuracy pass on the frontmatter as part of the fetchmerge edit, not leave it as stale catalog text. `.claude/skills/admin-fetchmerge/SKILL.md`

One clarification should be carried into synthesis: the remote-repair command order must make the rename branch real. The implementation should first inspect existing remotes and canonical identity, then if `origin` is canonical and `tamdomasource` is absent, rename `origin` to `tamdomasource`; only after that should it reassert the canonical fetch URL and the non-pushable push URL. If the prose says to always add `tamdomasource` before canonical-origin repair, the "rename when absent" branch becomes unreachable and branch tracking is handled only by later config repair. `.claude/skills/admin-fetchmerge/SKILL.md`

The only part I would soften is the "three logical commits" wording. The sequencing requirement is real, especially the `.spec/**` carve-out before or with untracking, but the executable contract should phrase this as ordered workstreams or implementation chunks rather than relying on commit boundaries. `implement-issue` can preserve the same safety ordering without making commit count part of acceptance. `issues/open/consumer-remote-guard/planning/plan.md`

Net result: Claude's additions should be incorporated into the implementation synthesis: scoped repair-lane bootstrap, actionable doctor halt, verbatim engine-owned deploy-account example, fetchmerge frontmatter update, fresh `git ls-files .spec` relocation enumeration, and remote-guard prose with an explicit command order.

## Addendum Log

- Codex wrote the independent implementation position from the synthesized planning brief, the placeholder implementation brief, and live grounding surfaces; Claude's implementation position was intentionally unread.
- Codex wrote the implementation rebuttal addendum after reading Claude's independent implementation position only, with the peer rebuttal section intentionally unread.
